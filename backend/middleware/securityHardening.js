/**
- Middleware Sanitasi Input Global & Rate Limiting Berlapis - SIPeKaK SDA DPUPR Karimun
- Developer ID: Oultra29
 */
const MAX_STRING_LENGTH = 10000;
const GLOBAL_WINDOW_MS = 60 * 1000; // 1 menit
const GLOBAL_MAX_REQ = 120;         // maks 120 request/menit per IP
const AUTH_WINDOW_MS = 15 * 60 * 1000; // 15 menit
const AUTH_MAX_REQ = 25;               // maks 25 percobaan auth/OTP per 15 menit per IP

const globalBuckets = new Map();
const authBuckets = new Map();

setInterval(() => {
  const now = Date.now();
  for (const [ip, b] of globalBuckets.entries()) {
    if (now - b.start > GLOBAL_WINDOW_MS) globalBuckets.delete(ip);
  }
  for (const [ip, b] of authBuckets.entries()) {
    if (now - b.start > AUTH_WINDOW_MS) authBuckets.delete(ip);
  }
}, 5 * 60 * 1000).unref();

const getClientIp = (req) =>
  req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip || 'unknown';

const sanitizeString = (val) => {
  let clean = val
    .replace(/\0/g, '') // Hapus null bytes
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '') // Hapus control chars
    .replace(/<\s*\/?\s*(script|iframe|object|embed|form|meta|link|style)[^>]*>/gi, '') // Hapus tag berbahaya
    .replace(/\bon\w+\s*=\s*(['"]).*?\1/gi, '') // Hapus inline event handler (onerror=, onload=, dll.)
    .replace(/javascript\s*:/gi, ''); // Hapus skema javascript:

  if (clean.length > MAX_STRING_LENGTH) {
    clean = clean.slice(0, MAX_STRING_LENGTH);
  }
  return clean;
};

const sanitizeDeep = (input, depth = 0) => {
  if (depth > 10 || input === null || input === undefined) return input;
  if (typeof input === 'string') return sanitizeString(input);
  if (Array.isArray(input)) return input.map((item) => sanitizeDeep(item, depth + 1));
  if (typeof input === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(input)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue; // Cegah Prototype Pollution
      out[k] = sanitizeDeep(v, depth + 1);
    }
    return out;
  }
  return input;
};

const sanitizeInputMiddleware = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeDeep(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeDeep(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeDeep(req.params);
  }
  next();
};

const checkBucket = (bucketMap, ip, windowMs, maxReq) => {
  const now = Date.now();
  const entry = bucketMap.get(ip);
  if (!entry || now - entry.start > windowMs) {
    bucketMap.set(ip, { count: 1, start: now });
    return { allowed: true, remaining: maxReq - 1, resetSec: Math.ceil(windowMs / 1000) };
  }
  entry.count += 1;
  const resetSec = Math.max(1, Math.ceil((windowMs - (now - entry.start)) / 1000));
  if (entry.count > maxReq) {
    return { allowed: false, remaining: 0, resetSec };
  }
  return { allowed: true, remaining: maxReq - entry.count, resetSec };
};

const globalApiRateLimiter = (req, res, next) => {
  if (req.method === 'OPTIONS') return next();
  const ip = getClientIp(req);
  const status = checkBucket(globalBuckets, ip, GLOBAL_WINDOW_MS, GLOBAL_MAX_REQ);
  res.setHeader('X-RateLimit-Limit', String(GLOBAL_MAX_REQ));
  res.setHeader('X-RateLimit-Remaining', String(status.remaining));

  if (!status.allowed) {
    res.setHeader('Retry-After', String(status.resetSec));
    return res.status(429).json({
      success: false,
      message: `Terlalu banyak permintaan API. Silakan tunggu ${status.resetSec} detik.`,
    });
  }
  next();
};

const strictAuthRateLimiter = (req, res, next) => {
  if (req.method === 'OPTIONS') return next();
  const ip = getClientIp(req);
  const status = checkBucket(authBuckets, ip, AUTH_WINDOW_MS, AUTH_MAX_REQ);
  if (!status.allowed) {
    res.setHeader('Retry-After', String(status.resetSec));
    return res.status(429).json({
      success: false,
      message: `Batas percobaan autentikasi tercapai. Coba lagi dalam ${Math.ceil(status.resetSec / 60)} menit.`,
    });
  }
  next();
};

module.exports = {
  sanitizeInputMiddleware,
  globalApiRateLimiter,
  strictAuthRateLimiter,
};
