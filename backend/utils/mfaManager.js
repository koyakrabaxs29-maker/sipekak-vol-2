/**
- Manajemen Verifikasi Multifaktor Mandiri (TOTP RFC 6238) - SIPeKaK SDA DPUPR Karimun
- 100% Mandiri di Backend tanpa API Pihak Ketiga (Zero Fonnte/WA/SMTP)
- Developer ID / Signature: Oultra29
 */
const crypto = require('crypto');

const OTP_TTL_MS = 5 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const pendingChallenges = new Map();

setInterval(() => {
  const now = Date.now();
  for (const [id, item] of pendingChallenges.entries()) {
    if (now > item.expiresAt) pendingChallenges.delete(id);
  }
}, 5 * 60 * 1000).unref();

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

const generateTotpSecret = (bytesLength = 20) => {
  const buffer = crypto.randomBytes(bytesLength);
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
};

const base32ToBuffer = (base32) => {
  const clean = String(base32 || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
};

const generateTotpCode = (secret, counterOffset = 0) => {
  const key = base32ToBuffer(secret);
  const counter = Math.floor(Date.now() / 1000 / 30) + counterOffset;
  const counterBuf = Buffer.alloc(8);
  counterBuf.writeBigUInt64BE(BigInt(counter));

  const hmac = crypto.createHmac('sha1', key).update(counterBuf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return String(binary % 1000000).padStart(6, '0');
};

const verifyTotpToken = (secret, inputCode) => {
  const clean = String(inputCode || '').replace(/\D/g, '');
  if (clean.length !== 6 || !secret) return false;
  // Toleransi +-1 jendela waktu (30 detik) untuk selisih jam perangkat
  for (let offset = -1; offset <= 1; offset++) {
    if (generateTotpCode(secret, offset) === clean) return true;
  }
  return false;
};

const buildOtpAuthUri = (user, secret) => {
  const issuer = encodeURIComponent('SIPeKaK SDA Karimun');
  const label = encodeURIComponent(`SIPeKaK:${user.nip}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
};

const isMfaRequiredForTier = (tier) => {
  const mode = String(process.env.ENABLE_MFA || 'true').trim().toLowerCase();
  if (mode === 'false' || mode === '0' || mode === 'off') return false;
  if (mode === 'all') return true;
  return tier === 'ADMIN_KPA' || tier === 'PEJABAT_TEKNIS_KEUANGAN';
};

const createMfaChallenge = (user, tier, purpose = 'LOGIN', tempSecret = null) => {
  const challengeId = crypto.randomUUID();
  const secretToUse = tempSecret || user.totp_secret;
  const isSetupRequired = !user.totp_secret;

  pendingChallenges.set(challengeId, {
    userId: user.id,
    nip: user.nip,
    tier,
    purpose,
    totpSecret: secretToUse,
    isSetupRequired,
    attempts: 0,
    expiresAt: Date.now() + OTP_TTL_MS,
  });

  return {
    mfa_required: true,
    setup_required: isSetupRequired,
    challenge_id: challengeId,
    totp_secret: isSetupRequired ? secretToUse : undefined,
    otpauth_uri: isSetupRequired ? buildOtpAuthUri(user, secretToUse) : undefined,
    destination: 'Aplikasi Authenticator (6 Digit)',
    expires_in_seconds: 300,
  };
};

const verifyMfaChallenge = (challengeId, inputOtp, expectedPurpose = null) => {
  const entry = pendingChallenges.get(String(challengeId || '').trim());
  if (!entry) {
    return { valid: false, message: 'Sesi verifikasi tidak ditemukan atau kedaluwarsa. Silakan ulangi proses.' };
  }

  if (expectedPurpose && entry.purpose !== expectedPurpose) {
    return { valid: false, message: 'Jenis sesi verifikasi tidak sesuai.' };
  }

  if (Date.now() > entry.expiresAt) {
    pendingChallenges.delete(challengeId);
    return { valid: false, message: 'Sesi verifikasi kedaluwarsa (melebihi 5 menit). Silakan ulangi.' };
  }

  if (!verifyTotpToken(entry.totpSecret, inputOtp)) {
    entry.attempts += 1;
    if (entry.attempts >= MAX_OTP_ATTEMPTS) {
      pendingChallenges.delete(challengeId);
      return { valid: false, message: 'Terlalu banyak percobaan kode salah (5x). Silakan mulai ulang.' };
    }
    pendingChallenges.set(challengeId, entry);
    return {
      valid: false,
      message: `Kode OTP 6 digit tidak cocok. Pastikan jam HP otomatis & coba lagi (sisa ${MAX_OTP_ATTEMPTS - entry.attempts}x).`,
    };
  }

  pendingChallenges.delete(challengeId);
  return {
    valid: true,
    userId: entry.userId,
    nip: entry.nip,
    tier: entry.tier,
    totpSecret: entry.totpSecret,
    isSetupRequired: entry.isSetupRequired,
  };
};

module.exports = {
  generateTotpSecret,
  isMfaRequiredForTier,
  createMfaChallenge,
  verifyMfaChallenge,
};
