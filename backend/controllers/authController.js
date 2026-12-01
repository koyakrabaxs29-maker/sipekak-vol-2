/**
- Controller Auth Mandiri (TOTP + SDA Squad Whitelist Activation) - SIPeKaK SDA DPUPR Karimun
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
const crypto = require('crypto');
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
  generateTotpSecret,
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
    mfa_configured: Boolean(user.totp_secret),
    photo: user.photo || '',
  };
};

const setSessionCookie = (res, token) => {
  if (!res || typeof res.cookie !== 'function') return;
  res.cookie('sipekak_session', token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    path: '/',
    maxAge: 8 * 60 * 60 * 1000, // Absolute timeout 8 jam
  });
};

const clearSessionCookie = (res) => {
  if (!res || typeof res.clearCookie !== 'function') return;
  res.clearCookie('sipekak_session', {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    path: '/',
  });
};

const issueSessionToken = (user, userData, res = null) => {
  const token = jwt.sign(
    {
      jti: crypto.randomBytes(16).toString('hex'),
      id: user.id,
      nip: user.nip,
      nama_lengkap: user.nama_lengkap,
      jabatan_kegiatan: user.jabatan_kegiatan || '',
      jabatan_struktural: user.jabatan_struktural || '',
      role: userData.role,
      role_tier: userData.role_tier,
    },
    JWT_SECRET,
    { expiresIn: '8h' }
  );
  if (res) setSessionCookie(res, token);
  return token;
};

const removeOldPhotoFile = (oldPhotoUrl) => {
  if (!oldPhotoUrl || !oldPhotoUrl.startsWith('/uploads/profiles/')) return;
  const fullPath = path.join(__dirname, '..', oldPhotoUrl);
  if (fs.existsSync(fullPath)) {
    try { fs.unlinkSync(fullPath); } catch (e) { console.warn('[Oultra29] Gagal hapus foto lama:', e.message); }
  }
};

// 1. Login User Menggunakan NIP & Password (+ TOTP Authenticator Mandiri)
const login = async (req, res) => {
  try {
    const { nip, password } = req.body;
    const cleanNip = String(nip || '').trim();

    const rateCheck = checkLoginRateLimit(req, cleanNip);
    if (rateCheck.blocked) {
      return res.status(429).json({
        success: false,
        message: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${rateCheck.remainingMin} menit.`,
      });
    }

    if (!cleanNip || !password) {
      return res.status(400).json({ success: false, message: 'NIP dan password wajib diisi!' });
    }

    const user = await prisma.user.findUnique({ where: { nip: cleanNip } });
    if (!user) {
      recordFailedLogin(req, cleanNip);
      return res.status(401).json({ success: false, message: 'NIP atau password salah!' });
    }

    if (!user.password) {
      return res.status(403).json({
        success: false,
        needs_activation: true,
        message: 'Akun Anda terdaftar di SDA Squad namun belum diaktivasi. Silakan aktivasi akun dan buat kata sandi.',
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      recordFailedLogin(req, cleanNip);
      return res.status(401).json({ success: false, message: 'NIP atau password salah!' });
    }

    clearFailedLogin(req, cleanNip);
    const userData = formatUserResponse(user);

    if (isMfaRequiredForTier(userData.role_tier)) {
      const secretForSetup = user.totp_secret || generateTotpSecret();
      const challenge = createMfaChallenge(user, userData.role_tier, 'LOGIN', secretForSetup);

      return res.status(200).json({
        success: true,
        mfa_required: true,
        setup_required: challenge.setup_required,
        challenge_id: challenge.challenge_id,
        totp_secret: challenge.totp_secret,
        otpauth_uri: challenge.otpauth_uri,
        destination: challenge.destination,
        expires_in_seconds: challenge.expires_in_seconds,
        message: challenge.setup_required
          ? 'Pindai QR / masukkan kode kunci ke aplikasi Google Authenticator Anda, lalu ketik 6 digit OTP.'
          : 'Masukkan 6 digit kode dari aplikasi Authenticator Anda.',
      });
    }

    const token = issueSessionToken(user, userData, res);
    return res.status(200).json({ success: true, message: 'Login berhasil!', token, data: userData });
  } catch (err) {
    console.error('[Oultra29] ERROR LOGIN EXCEPTION:', err.message);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server saat login: ' + err.message });
  }
};

// 2. Verifikasi OTP TOTP Langkah ke-2 (Sekaligus Simpan Secret Permanen jika Setup Pertama)
const verifyOtp = async (req, res) => {
  try {
    const { challenge_id, otp } = req.body;
    if (!challenge_id || !otp) {
      return res.status(400).json({ success: false, message: 'ID tantangan dan kode OTP 6 digit wajib diisi.' });
    }

    const check = verifyMfaChallenge(challenge_id, otp, 'LOGIN');
    if (!check.valid) {
      return res.status(401).json({ success: false, message: check.message });
    }

    let user = await prisma.user.findUnique({ where: { id: Number(check.userId) } });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Akun pengguna tidak ditemukan.' });
    }

    if (check.isSetupRequired && check.totpSecret) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { totp_secret: check.totpSecret },
      });
    }

    const userData = formatUserResponse(user);
    const token = issueSessionToken(user, userData, res);
    return res.status(200).json({
      success: true,
      message: 'Verifikasi Authenticator berhasil!',
      token,
      data: userData,
    });
  } catch (err) {
    console.error('[Oultra29][MFA] ERROR VERIFY OTP:', err.message);
    return res.status(500).json({ success: false, message: 'Gagal memverifikasi kode OTP: ' + err.message });
  }
};

// 3. Mulai Aktivasi Mandiri SDA Squad (Verifikasi NIP + 4 Digit Akhir No. HP Terdaftar)
const requestActivationOtp = async (req, res) => {
  try {
    const cleanNip = String(req.body.nip || '').trim();
    const phoneLast4 = String(req.body.phone_last4 || '').replace(/\D/g, '');

    if (!cleanNip) {
      return res.status(400).json({ success: false, message: 'Masukkan NIP Anda yang terdaftar di SDA Squad.' });
    }

    const user = await prisma.user.findUnique({ where: { nip: cleanNip } });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'NIP belum terdaftar dalam daftar personil SDA Squad. Hubungi Operator Sistem.',
      });
    }

    const cleanRegisteredPhone = String(user.no_handphone || '').replace(/\D/g, '');
    if (cleanRegisteredPhone.length >= 4) {
      if (phoneLast4.length !== 4 || !cleanRegisteredPhone.endsWith(phoneLast4)) {
        return res.status(401).json({
          success: false,
          message: '4 digit terakhir Nomor HP tidak cocok dengan data SDA Squad Anda.',
        });
      }
    }

    const userData = formatUserResponse(user);
    const secretForSetup = user.totp_secret || generateTotpSecret();
    const challenge = createMfaChallenge(user, userData.role_tier, 'ACTIVATE', secretForSetup);

    return res.status(200).json({
      success: true,
      challenge_id: challenge.challenge_id,
      setup_required: challenge.setup_required,
      totp_secret: secretForSetup,
      otpauth_uri: challenge.otpauth_uri || `otpauth://totp/SIPeKaK:${user.nip}?secret=${secretForSetup}&issuer=SIPeKaK`,
      nama_lengkap: user.nama_lengkap,
      destination: 'Aplikasi Authenticator (6 Digit)',
      expires_in_seconds: challenge.expires_in_seconds,
      message: 'Identitas cocok! Pindai QR / masukkan kunci ke aplikasi Authenticator Anda untuk mengatur kata sandi.',
    });
  } catch (err) {
    console.error('[Oultra29][ACTIVATE] ERROR REQUEST:', err.message);
    return res.status(500).json({ success: false, message: 'Gagal memulai aktivasi akun: ' + err.message });
  }
};

// 4. Selesaikan Aktivasi Akun & Simpan Kata Sandi Baru + Kunci Authenticator
const completeActivation = async (req, res) => {
  try {
    const { challenge_id, otp, password_baru, password } = req.body;
    const nextPass = String(password_baru || password || '').trim();

    if (!challenge_id || !otp || !nextPass) {
      return res.status(400).json({ success: false, message: 'Kode OTP 6 digit dan kata sandi baru wajib diisi.' });
    }

    if (nextPass.length < 6) {
      return res.status(400).json({ success: false, message: 'Kata sandi baru minimal 6 karakter.' });
    }

    const check = verifyMfaChallenge(challenge_id, otp, 'ACTIVATE');
    if (!check.valid) {
      return res.status(401).json({ success: false, message: check.message });
    }

    const hashedPassword = await bcrypt.hash(nextPass, 10);
    const updatedUser = await prisma.user.update({
      where: { id: Number(check.userId) },
      data: {
        password: hashedPassword,
        is_activated: true,
        totp_secret: check.totpSecret,
      },
    });

    const userData = formatUserResponse(updatedUser);
    const token = issueSessionToken(updatedUser, userData, res);

    return res.status(200).json({
      success: true,
      message: 'Aktivasi akun dan pengaturan Authenticator berhasil! Selamat datang di SIPeKaK.',
      token,
      data: userData,
    });
  } catch (err) {
    console.error('[Oultra29][ACTIVATE] ERROR COMPLETE:', err.message);
    return res.status(500).json({ success: false, message: 'Gagal menyelesaikan aktivasi akun: ' + err.message });
  }
};

// 5. Pendaftaran Pegawai di SDA Squad
const register = async (req, res) => {
  try {
    const { nama_lengkap, nip, whatsapp, no_handphone, jabatan_struktural, jabatan_kegiatan, password, role } = req.body;
    if (!nama_lengkap || !nip) {
      return res.status(400).json({ success: false, message: 'Nama lengkap dan NIP wajib diisi!' });
    }

    const cleanNip = String(nip).trim();
    const userExist = await prisma.user.findUnique({ where: { nip: cleanNip } });
    if (userExist) {
      return res.status(400).json({ success: false, message: 'NIP sudah terdaftar di SDA Squad.' });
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

    return res.status(201).json({
      success: true,
      message: hasInitialPassword
        ? 'Pegawai berhasil didaftarkan!'
        : 'Pegawai berhasil didaftarkan ke SDA Squad! Pegawai dapat mengaktifkan akunnya secara mandiri.',
      data: formatUserResponse(created),
    });
  } catch (err) {
    console.error('[Oultra29] ERROR REGISTER:', err.message);
    return res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server: ' + err.message });
  }
};

// 6. Upload Foto Profil
const updatePhoto = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'File foto tidak ditemukan.' });
    const userId = Number(req.user.id);
    const oldUser = await prisma.user.findUnique({ where: { id: userId } });
    if (oldUser) removeOldPhotoFile(oldUser.photo);

    const photoPath = `/uploads/profiles/${req.file.filename}`;
    const updated = await prisma.user.update({ where: { id: userId }, data: { photo: photoPath } });
    const formatted = formatUserResponse(updated);
    return res.status(200).json({ success: true, message: 'Foto profil berhasil diperbarui!', photo: photoPath, data: formatted, user: formatted });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Gagal menyimpan foto profil: ' + err.message });
  }
};

// 7. Update Biodata
const updateProfile = async (req, res) => {
  try {
    const userId = Number(req.user.id);
    const { nama_lengkap, nip, whatsapp, no_wa, no_handphone, jabatan_struktural, jabatan_kegiatan, photo, foto } = req.body;
    const current = await prisma.user.findUnique({ where: { id: userId } });
    if (!current) return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });

    const nextWa = whatsapp !== undefined ? whatsapp : no_wa !== undefined ? no_wa : no_handphone !== undefined ? no_handphone : current.no_handphone;
    let nextPhoto = current.photo || '';
    if (photo !== undefined || foto !== undefined) {
      const incomingPhoto = photo !== undefined ? photo : foto;
      if (incomingPhoto === '' && current.photo) removeOldPhotoFile(current.photo);
      nextPhoto = incomingPhoto;
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        nama_lengkap: nama_lengkap !== undefined ? nama_lengkap : current.nama_lengkap,
        nip: nip !== undefined ? String(nip).trim() : current.nip,
        no_handphone: nextWa,
        jabatan_struktural: jabatan_struktural !== undefined ? jabatan_struktural : current.jabatan_struktural,
        jabatan_kegiatan: jabatan_kegiatan !== undefined ? jabatan_kegiatan : current.jabatan_kegiatan,
        photo: nextPhoto,
      },
    });
    const formatted = formatUserResponse(updated);
    return res.status(200).json({ success: true, message: 'Profil berhasil diperbarui!', data: formatted, user: formatted });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Gagal memperbarui profil: ' + err.message });
  }
};

// 8. Ubah Kata Sandi
const changePassword = async (req, res) => {
  try {
    const userId = Number(req.user.id);
    const lama = req.body.passwordLama || req.body.oldPassword;
    const baru = req.body.passwordBaru || req.body.newPassword;
    if (!lama || !baru) return res.status(400).json({ success: false, message: 'Password lama dan baru wajib diisi.' });

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.password) return res.status(404).json({ success: false, message: 'Pengguna tidak ditemukan.' });

    const isValid = await bcrypt.compare(lama, user.password);
    if (!isValid) return res.status(401).json({ success: false, message: 'Password lama tidak sesuai.' });

    const hashed = await bcrypt.hash(baru, 10);
    await prisma.user.update({ where: { id: userId }, data: { password: hashed, is_activated: true } });
    if (req.token) revokeToken(req.token, req.user?.exp);
    clearSessionCookie(res);

    return res.status(200).json({ success: true, message: 'Kata sandi berhasil diperbarui! Silakan login ulang.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Gagal mengubah kata sandi: ' + err.message });
  }
};

// 9. Logout
const logout = async (req, res) => {
  try {
    if (req.token) revokeToken(req.token, req.user?.exp);
    clearSessionCookie(res);
    return res.status(200).json({ success: true, message: 'Logout berhasil. Sesi Anda telah diamankan.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Gagal memproses logout: ' + err.message });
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

