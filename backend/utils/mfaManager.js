/**
- Manajemen Verifikasi Multifaktor (MFA / OTP 2 Langkah) & Aktivasi SDA Squad
- Developer ID / Signature: Oultra29
 */
const crypto = require('crypto');

const OTP_TTL_MS = 5 * 60 * 1000; // Berlaku 5 menit
const MAX_OTP_ATTEMPTS = 3;
const pendingChallenges = new Map();

setInterval(() => {
  const now = Date.now();
  for (const [id, item] of pendingChallenges.entries()) {
    if (now > item.expiresAt) {
      pendingChallenges.delete(id);
    }
  }
}, 5 * 60 * 1000).unref();

const isMfaRequiredForTier = (tier) => {
  const mode = String(process.env.ENABLE_MFA || 'true').trim().toLowerCase();
  if (mode === 'false' || mode === '0' || mode === 'off') return false;
  if (mode === 'all') return true;
  return tier === 'ADMIN_KPA' || tier === 'PEJABAT_TEKNIS_KEUANGAN';
};

const normalizePhone = (phone = '') => {
  let clean = String(phone).replace(/\D/g, '');
  if (clean.startsWith('0')) clean = '62' + clean.slice(1);
  return clean;
};

const maskPhone = (phone = '') => {
  const clean = normalizePhone(phone);
  if (clean.length < 6) return 'Nomor Terdaftar';
  return `${clean.slice(0, 4)}****${clean.slice(-3)}`;
};

const dispatchOtpNotification = async (user, otpCode, purpose = 'LOGIN') => {
  const phone = normalizePhone(user.no_handphone);
  const waGatewayUrl = String(process.env.WA_GATEWAY_URL || 'https://api.fonnte.com/send').trim();
  const waToken = String(process.env.FONNTE_TOKEN || process.env.WA_GATEWAY_TOKEN || '').trim();

  console.log(
    `[Oultra29][MFA][${purpose}] Kode OTP untuk ${user.nama_lengkap} (NIP: ${user.nip}): ${otpCode} -> Target: ${phone || 'KOSONG'}`
  );

  if (!waToken || !phone) {
    console.warn('[Oultra29][MFA] FONNTE_TOKEN atau no_handphone kosong, OTP tidak dikirim ke WA.');
    return { sent: false, reason: 'Konfigurasi token Fonnte atau nomor tujuan belum tersedia' };
  }

  const label = purpose === 'ACTIVATE' ? 'Aktivasi Akun / Atur Kata Sandi' : 'Login Sistem';
  const messageText = `*SIPeKaK Bidang SDA DPUPR Karimun*\nKode Verifikasi (OTP) ${label} Anda: *${otpCode}*\nBerlaku 5 menit. Jangan berikan kode ini kepada siapa pun.`;

  try {
    const isFonnte = waGatewayUrl.includes('fonnte.com');
    const response = await fetch(waGatewayUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: isFonnte ? waToken : `Bearer ${waToken}`,
      },
      body: JSON.stringify({
        target: phone,
        message: messageText,
        countryCode: '62',
      }),
    });

    const result = await response.json().catch(() => ({}));
    console.log('[Oultra29][MFA] Respons Fonnte:', JSON.stringify(result));
    return { sent: Boolean(result.status ?? response.ok), detail: result };
  } catch (err) {
    console.warn('[Oultra29][MFA] Gagal mengirim OTP ke Fonnte:', err.message);
    return { sent: false, reason: err.message };
  }
};

const createMfaChallenge = async (user, tier, purpose = 'LOGIN') => {
  const challengeId = crypto.randomUUID();
  const otpCode = String(crypto.randomInt(100000, 999999));

  pendingChallenges.set(challengeId, {
    userId: user.id,
    nip: user.nip,
    tier,
    purpose,
    otpCode,
    attempts: 0,
    expiresAt: Date.now() + OTP_TTL_MS,
  });

  const waResult = await dispatchOtpNotification(user, otpCode, purpose);

  return {
    mfa_required: true,
    challenge_id: challengeId,
    destination: maskPhone(user.no_handphone),
    expires_in_seconds: 300,
    wa_sent: waResult.sent,
  };
};

const verifyMfaChallenge = (challengeId, inputOtp, expectedPurpose = null) => {
  const entry = pendingChallenges.get(String(challengeId || '').trim());
  if (!entry) {
    return { valid: false, message: 'Sesi verifikasi OTP tidak ditemukan atau sudah kedaluwarsa. Silakan ulangi proses.' };
  }

  if (expectedPurpose && entry.purpose !== expectedPurpose) {
    return { valid: false, message: 'Jenis sesi OTP tidak sesuai.' };
  }

  if (Date.now() > entry.expiresAt) {
    pendingChallenges.delete(challengeId);
    return { valid: false, message: 'Kode OTP telah kedaluwarsa (melebihi 5 menit). Silakan minta kode baru.' };
  }

  const cleanOtp = String(inputOtp || '').trim();
  if (entry.otpCode !== cleanOtp) {
    entry.attempts += 1;
    if (entry.attempts >= MAX_OTP_ATTEMPTS) {
      pendingChallenges.delete(challengeId);
      return { valid: false, message: 'Terlalu banyak percobaan OTP salah (3x). Silakan minta kode baru.' };
    }
    pendingChallenges.set(challengeId, entry);
    return {
      valid: false,
      message: `Kode OTP tidak sesuai. Sisa percobaan: ${MAX_OTP_ATTEMPTS - entry.attempts}x.`,
    };
  }

  pendingChallenges.delete(challengeId);
  return { valid: true, userId: entry.userId, nip: entry.nip, tier: entry.tier };
};

module.exports = {
  isMfaRequiredForTier,
  createMfaChallenge,
  verifyMfaChallenge,
};
