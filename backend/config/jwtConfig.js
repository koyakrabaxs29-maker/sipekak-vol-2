/**
- Konfigurasi JWT Deterministik & Aman Serverless - SIPeKaK SDA DPUPR Karimun
- Developer ID: Oultra29
 */
const crypto = require('crypto');

const rawSecret = String(process.env.JWT_SECRET || '').trim();
const fallbackSeed = String(process.env.DATABASE_URL || 'SIPeKaK-SDA-DPUPR-Karimun-2026-Oultra29');
const JWT_SECRET =
  rawSecret.length >= 16
    ? rawSecret
    : crypto.createHash('sha256').update(`sipekak-jwt:${fallbackSeed}`).digest('hex');

module.exports = { JWT_SECRET };
