/**
- Middleware Autentikasi & Validasi Sesi Ketat - SIPeKaK SDA DPUPR Karimun
- Developer ID: Oultra29
 */
const { JWT_SECRET } = require('../config/jwtConfig');
const { isTokenRevoked } = require('../utils/sessionSecurity');
const jwt = require('jsonwebtoken');

const extractCookieToken = (req) => {
  const rawCookie = req.headers?.cookie || '';
  const match = rawCookie.match(/(?:^|;\s*)sipekak_session=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
};

const verifyInternalStaff = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const bearerToken = authHeader && authHeader.split(' ')[1];
  const token = extractCookieToken(req) || bearerToken;

  if (!token) {
    return res.status(401).json({
      success: false,
      status: 'error',
      message: 'Akses ditolak. Sesi autentikasi tidak ditemukan.',
    });
  }

  if (isTokenRevoked(token)) {
    return res.status(401).json({
      success: false,
      status: 'error',
      message: 'Sesi telah diakhiri (logout). Silakan login kembali.',
    });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(401).json({
        success: false,
        status: 'error',
        message: 'Sesi tidak valid atau telah kedaluwarsa. Silakan login kembali.',
      });
    }
    req.token = token;
    req.user = user;
    next();
  });
};

module.exports = { verifyInternalStaff };
