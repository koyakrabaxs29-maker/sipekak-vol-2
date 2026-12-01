/**
- Controller Auth & SDA Squad Whitelist Activation - SIPeKaK SDA DPUPR Karimun
- Developer ID / Signature: Oultra29
 */
const { PrismaClient } = require('@prisma/client');
let bcrypt;
try {
  bcrypt = require('bcrypt');
} catch {
  bcrypt = require('bcryptjs');
}
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const {
  checkLoginRateLimit,
  recordFailedLogin,
  clearFailedLogin,
  revokeToken,
} = require('../utils/sessionSecurity');
const { resolveUserTier } = require('../middleware/roleMiddleware');
const {
  isMfaRequiredForTier,
  createMfaChallenge,
  verifyMfaChallenge,
} = require('../utils/mfaManager');

const prisma = new PrismaClient();
const { JWT_SECRET } = require('../config/jwtConfig');

const formatUserResponse = (user) => {
  const role_tier = resolveUserTier(user);
  return {
    id: user.id,
    nama_lengkap: user.nama_lengkap,
    nip: user.nip,
    whatsapp: user.no_handphone || '',
    no_handphone: user.no_handphone || '',
    jabatan_struktural: user.jabatan_struktural || '',
    jabatan_kegiatan: user.jabatan_kegiatan || '',
    role: user.jabatan_kegiatan || 'admin',
    role_tier,
    is_activated: Boolean(user.password),
    photo: user.photo || '',
  };
};

const issueSessionToken = (user, userData) => {
  return jwt.sign(
    {
      id: user.id,
      nip: user.nip,
      nama_lengkap: user.nama_lengkap,
      jabatan_kegiatan: user.jabatan_kegiatan || '',
      jabatan_struktural: user.jabatan_struktural || '',
      role: userData.role,
      role_tier: userData.role_tier,
    },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
};

const removeOldPhotoFile = (oldPhotoUrl) => {
  if (!oldPhotoUrl || !oldPhotoUrl.startsWith('/uploads/profiles/')) return;
  const fullPath = path.join(__dirname, '..', oldPhotoUrl);
  if (fs.existsSync(fullPath)) {
    try {
      fs.unlinkSync(fullPath);
    } catch (e) {
      console.warn('[Oultra29] Gagal menghapus file foto lama:', e.message);
    }
  }
};

// 1. Login User Menggunakan NIP & Password (+ MFA 2 Langkah)
const login = async (req, res) => {
  try {
    const { nip, password } = req.body;
    const cleanNip = String(nip || '').trim();
    console.log('[Oultra29] Menerima request login untuk NIP:', cleanNip.replace(/[\r\n]/g, '').slice(0, 32));

    const rateCheck = checkLoginRateLimit(req, cleanNip);
    if (rateCheck.blocked) {
      return res.status(429).json({
        success: false,
        message: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${rateCheck.remainingMin} menit.`,
      });
    }

    if (!cleanNip || !password) {
      return res.status(400).json({
        success: false,
        message: 'NIP dan password wajib diisi!',
      });
    }

    const user = await prisma.user.findUnique({
      where: { nip: cleanNip },
    });

    if (!user) {
      recordFailedLogin(req, cleanNip);
      return res.status(401).json({
        success: false,
        message: 'NIP atau password salah!',
      });
    }

    // Jika akun sudah didaftarkan di SDA Squad namun belum aktivasi password
    if (!user.password) {
      return res.status(403).json({
        success: false,
        needs_activation: true,
        message: 'Akun Anda terdaftar di SDA Squad namun belum diaktivasi. Silakan klik menu Aktivasi Akun / Buat Password dengan OTP WhatsApp.',
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      recordFailedLogin(req, cleanNip);
      return res.status(401).json({
        success: false,
        message: 'NIP atau password salah!',
      });
    }

    clearFailedLogin(req, cleanNip);
    const userData = formatUserResponse(user);

    if (isMfaRequiredForTier(userData.role_tier)) {
      const challenge = await createMfaChallenge(user, userData.role_tier, 'LOGIN');

      // Fallback darurat khusus Operator Sistem utama jika gateway WA sedang offline/tidak terkirim
      if (!challenge.wa_sent && user.nip === '198007292007011008') {
        const emergencyToken = issueSessionToken(user, userData);
        console.warn('[Oultra29][MFA] Fallback otorisasi langsung untuk Administrator Sistem utama karena WA tidak terkirim.');
        return res.status(200).json({
          success: true,
          message: 'Login Administrator Sistem berhasil (Mode Otorisasi Langsung).',
          token: emergencyToken,
          data: userData,
        });
      }

      return res.status(200).json({
        success: true,
        mfa_required: true,
        challenge_id: challenge.challenge_id,
        destination: challenge.destination,
        expires_in_seconds: challenge.expires_in_seconds,
        message: 'Password terverifikasi. Masukkan 6 digit kode OTP yang dikirim ke WhatsApp Anda.',
      });
    }

    const token = issueSessionToken(user, userData);
    return res.status(200).json({
      success: true,
      message: 'Login berhasil!',
      token,
      data: userData,
    });
  } catch (err) {
    console.error('[Oultra29] ERROR LOGIN EXCEPTION:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat login: ' + err.message,
    });
  }
};

// 2. Verifikasi OTP Langkah ke-2 (MFA Login)
const verifyOtp = async (req, res) => {
  try {
    const { challenge_id, otp } = req.body;
    if (!challenge_id || !otp) {
      return res.status(400).json({
        success: false,
        message: 'ID tantangan dan kode OTP 6 digit wajib diisi.',
      });
    }

    const check = verifyMfaChallenge(challenge_id, otp, 'LOGIN');
    if (!check.valid) {
      return res.status(401).json({
        success: false,
        message: check.message,
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: Number(check.userId) },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Akun pengguna tidak ditemukan.',
      });
    }

    const userData = formatUserResponse(user);
    const token = issueSessionToken(user, userData);
    return res.status(200).json({
      success: true,
      message: 'Verifikasi 2 langkah berhasil!',
      token,
      data: userData,
    });
  } catch (err) {
    console.error('[Oultra29][MFA] ERROR VERIFY OTP:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Gagal memverifikasi kode OTP: ' + err.message,
    });
  }
};

// 3. Minta Kode OTP Aktivasi Akun / Reset Password (SDA Squad Whitelist)
const requestActivationOtp = async (req, res) => {
  try {
    const cleanNip = String(req.body.nip || '').trim();
    if (!cleanNip) {
      return res.status(400).json({
        success: false,
        message: 'Masukkan NIP Anda yang telah didaftarkan oleh Admin di SDA Squad.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { nip: cleanNip },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'NIP belum terdaftar dalam daftar pegawai SDA Squad. Hubungi Operator Sistem.',
      });
    }

    if (!user.no_handphone || String(user.no_handphone).trim().length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Nomor WhatsApp belum terdaftar pada data SDA Squad Anda. Hubungi Operator Sistem.',
      });
    }

    const userData = formatUserResponse(user);
    const challenge = await createMfaChallenge(user, userData.role_tier, 'ACTIVATE');

    return res.status(200).json({
      success: true,
      challenge_id: challenge.challenge_id,
      destination: challenge.destination,
      nama_lengkap: user.nama_lengkap,
      expires_in_seconds: challenge.expires_in_seconds,
      message: `Kode OTP aktivasi telah dikirim ke WhatsApp ${challenge.destination}.`,
    });
  } catch (err) {
    console.error('[Oultra29][ACTIVATE] ERROR REQUEST OTP:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengirim OTP aktivasi: ' + err.message,
    });
  }
};

// 4. Verifikasi OTP Aktivasi & Set Password Baru Pegawai
const completeActivation = async (req, res) => {
  try {
    const { challenge_id, otp, password_baru, password } = req.body;
    const nextPass = String(password_baru || password || '').trim();

    if (!challenge_id || !otp || !nextPass) {
      return res.status(400).json({
        success: false,
        message: 'Kode OTP dan kata sandi baru wajib diisi.',
      });
    }

    if (nextPass.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Kata sandi baru minimal 6 karakter.',
      });
    }

    const check = verifyMfaChallenge(challenge_id, otp, 'ACTIVATE');
    if (!check.valid) {
      return res.status(401).json({
        success: false,
        message: check.message,
      });
    }

    const hashedPassword = await bcrypt.hash(nextPass, 10);
    const updatedUser = await prisma.user.update({
      where: { id: Number(check.userId) },
      data: {
        password: hashedPassword,
        is_activated: true,
      },
    });

    const userData = formatUserResponse(updatedUser);
    const token = issueSessionToken(updatedUser, userData);

    return res.status(200).json({
      success: true,
      message: 'Aktivasi akun dan pembuatan kata sandi berhasil! Selamat datang di SIPeKaK.',
      token,
      data: userData,
    });
  } catch (err) {
    console.error('[Oultra29][ACTIVATE] ERROR COMPLETE ACTIVATION:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Gagal menyelesaikan aktivasi akun: ' + err.message,
    });
  }
};

// 5. Pendaftaran Pegawai di SDA Squad (Admin mendaftarkan NIP & WA tanpa wajib password awal)
const register = async (req, res) => {
  try {
    const {
      nama_lengkap,
      nip,
      whatsapp,
      no_handphone,
      jabatan_struktural,
      jabatan_kegiatan,
      password,
      role,
    } = req.body;

    if (!nama_lengkap || !nip) {
      return res.status(400).json({
        success: false,
        message: 'Nama lengkap dan NIP wajib diisi!',
      });
    }

    const cleanNip = String(nip).trim();
    const userExist = await prisma.user.findUnique({
      where: { nip: cleanNip },
    });

    if (userExist) {
      return res.status(400).json({
        success: false,
        message: 'NIP sudah terdaftar di SDA Squad.',
      });
    }

    const hasInitialPassword = Boolean(password && String(password).trim().length > 0);
    const hashedPassword = hasInitialPassword ? await bcrypt.hash(String(password).trim(), 10) : null;

    const created = await prisma.user.create({
      data: {
        nama_lengkap: String(nama_lengkap).trim(),
        nip: cleanNip,
        no_handphone: String(whatsapp || no_handphone || '').trim(),
        jabatan_struktural: jabatan_struktural || null,
        jabatan_kegiatan: jabatan_kegiatan || role || 'Staf Teknis',
        password: hashedPassword,
        is_activated: hasInitialPassword,
      },
    });

    console.log('[Oultra29] Berhasil mendaftarkan pegawai SDA Squad ID:', created.id);

    return res.status(201).json({
      success: true,
      message: hasInitialPassword
        ? 'Pegawai berhasil didaftarkan!'
        : 'Pegawai berhasil didaftarkan ke SDA Squad! Pegawai dapat mengaktifkan akun via OTP WhatsApp.',
      data: formatUserResponse(created),
    });
  } catch (err) {
    console.error('[Oultra29] ERROR REGISTER:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server: ' + err.message,
    });
  }
};

// 6. Upload & Simpan Foto Profil Pengguna
const updatePhoto = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'File foto tidak ditemukan.',
      });
    }

    const userId = Number(req.user.id);
    const oldUser = await prisma.user.findUnique({ where: { id: userId } });
    if (oldUser) {
      removeOldPhotoFile(oldUser.photo);
    }

    const photoPath = `/uploads/profiles/${req.file.filename}`;
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { photo: photoPath },
    });

    const formatted = formatUserResponse(updated);
    return res.status(200).json({
      success: true,
      message: 'Foto profil berhasil diperbarui!',
      photo: photoPath,
      data: formatted,
      user: formatted,
    });
  } catch (err) {
    console.error('[Oultra29] ERROR UPDATE PHOTO:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Gagal menyimpan foto profil: ' + err.message,
    });
  }
};

// 7. Update Biodata & Hapus Foto Profil
const updateProfile = async (req, res) => {
  try {
    const userId = Number(req.user.id);
    const {
      nama_lengkap,
      nip,
      whatsapp,
      no_wa,
      no_handphone,
      jabatan_struktural,
      jabatan_kegiatan,
      photo,
      foto,
    } = req.body;

    const current = await prisma.user.findUnique({ where: { id: userId } });
    if (!current) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }

    const nextNama = nama_lengkap !== undefined ? nama_lengkap : current.nama_lengkap;
    const nextNip = nip !== undefined ? String(nip).trim() : current.nip;
    const nextWa =
      whatsapp !== undefined
        ? whatsapp
        : no_wa !== undefined
        ? no_wa
        : no_handphone !== undefined
        ? no_handphone
        : current.no_handphone;

    let nextPhoto = current.photo || '';
    if (photo !== undefined || foto !== undefined) {
      const incomingPhoto = photo !== undefined ? photo : foto;
      if (incomingPhoto === '' && current.photo) {
        removeOldPhotoFile(current.photo);
      }
      nextPhoto = incomingPhoto;
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        nama_lengkap: nextNama,
        nip: nextNip,
        no_handphone: nextWa,
        jabatan_struktural:
          jabatan_struktural !== undefined ? jabatan_struktural : current.jabatan_struktural,
        jabatan_kegiatan:
          jabatan_kegiatan !== undefined ? jabatan_kegiatan : current.jabatan_kegiatan,
        photo: nextPhoto,
      },
    });

    const formatted = formatUserResponse(updated);
    return res.status(200).json({
      success: true,
      message: 'Profil berhasil diperbarui!',
      data: formatted,
      user: formatted,
    });
  } catch (err) {
    console.error('[Oultra29] ERROR UPDATE PROFILE:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui profil: ' + err.message,
    });
  }
};

// 8. Ubah Kata Sandi Pengguna
const changePassword = async (req, res) => {
  try {
    const userId = Number(req.user.id);
    const { passwordLama, passwordBaru, oldPassword, newPassword } = req.body;
    const lama = passwordLama || oldPassword;
    const baru = passwordBaru || newPassword;

    if (!lama || !baru) {
      return res.status(400).json({
        success: false,
        message: 'Password lama dan password baru wajib diisi.',
      });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.password) {
      return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });
    }

    const isValid = await bcrypt.compare(lama, user.password);
    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: 'Password lama tidak sesuai.',
      });
    }

    const hashed = await bcrypt.hash(baru, 10);
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashed, is_activated: true },
    });

    if (req.token) {
      revokeToken(req.token, req.user?.exp);
    }

    return res.status(200).json({
      success: true,
      message: 'Kata sandi berhasil diperbarui! Silakan login ulang dengan kata sandi baru.',
    });
  } catch (err) {
    console.error('[Oultra29] ERROR CHANGE PASSWORD:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengubah kata sandi: ' + err.message,
    });
  }
};

// 9. Logout & Cabut Token Aktif
const logout = async (req, res) => {
  try {
    if (req.token) {
      revokeToken(req.token, req.user?.exp);
    }
    return res.status(200).json({
      success: true,
      message: 'Logout berhasil. Sesi Anda telah diamankan.',
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal memproses logout: ' + err.message,
    });
  }
};

module.exports = {
  login,
  verifyOtp,
  requestActivationOtp,
  completeActivation,
  logout,
  register,
  updatePhoto,
  updateProfile,
  changePassword,
};
