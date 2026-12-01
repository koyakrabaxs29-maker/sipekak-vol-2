/**
 * Server Utama Backend - SIPeKaK Bidang SDA DPUPR Kabupaten Karimun
 * Developer ID: Oultra29
 */
require('dotenv').config();
require('./config/jwtConfig');

const express = require('express');
const cors = require('cors');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const ensureDefaultUser = require('./config/ensureDefaultUser');
const { sanitizeInputMiddleware, globalApiRateLimiter, strictAuthRateLimiter } = require('./middleware/securityHardening');

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 5001;
const isProduction = String(process.env.NODE_ENV || '').trim().toLowerCase() === 'production';

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(self), camera=(), microphone=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  if (isProduction || req.secure || req.headers['x-forwarded-proto'] === 'https') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
});

const defaultOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://frontend-rho-two-91.vercel.app',
  'https://frontend-git-main-oultra-tech.vercel.app',
  'https://sipekak-vol-2.vercel.app',
  'https://sipekakv2.vercel.app',
];
const envOrigins = String(process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
const allowedOrigins = Array.from(new Set([...defaultOrigins, ...envOrigins]));

const isAllowedVercelPreview = (origin = '') =>
  /^https:\/\/frontend(-[a-z0-9-]+)?-oultra-tech\.vercel\.app$/i.test(origin) ||
  /^https:\/\/sipekak(-vol-2|v2)(-[a-z0-9-]+)?\.vercel\.app$/i.test(origin);

const corsConfig = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin) || isAllowedVercelPreview(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`Origin tidak diizinkan oleh kebijakan CORS SIPeKaK: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Developer', 'X-Developer-Id', 'x-developer', 'X-Developer-Id', 'X-Requested-With'],
  optionsSuccessStatus: 204,
};

app.use(cors(corsConfig));
app.options('*', cors(corsConfig));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(sanitizeInputMiddleware);
app.use('/api', globalApiRateLimiter);
app.use('/api/auth', strictAuthRateLimiter);

app.use((req, res, next) => {
  if (!isProduction || req.method !== 'GET') {
    console.log(`[Oultra29 API] ${req.method} ${req.url}`);
  }
  next();
});

// Pastikan inisialisasi akun default & kolom photo selesai sebelum route diakses (aman untuk Vercel serverless)
let initPromise = null;
function initDatabase() {
  if (!initPromise) {
    initPromise = (async () => {
      await ensureDefaultUser(prisma);
      await prisma.$executeRawUnsafe(`
        DO $$
        BEGIN
          IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'user') THEN
            ALTER TABLE "user" ADD COLUMN IF NOT EXISTS photo TEXT; ALTER TABLE "user" ADD COLUMN IF NOT EXISTS totp_secret TEXT; ALTER TABLE "user" ADD COLUMN IF NOT EXISTS is_activated BOOLEAN DEFAULT TRUE;
          END IF;
          IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'users') THEN
            ALTER TABLE "users" ADD COLUMN IF NOT EXISTS photo TEXT;
          END IF;
        END $$;
      `);
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

app.use(async (req, res, next) => {
  try {
    await initDatabase();
    next();
  } catch (err) {
    console.error('[Oultra29 DB Init Error]', err.message);
    next();
  }
});

const verifyToken = require('./middleware/verifyToken');
const authRoutes = require('./routes/authRoutes');
const squadRoutes = require('./routes/squadRoutes');
const kegiatanRoutes = require('./routes/kegiatanRoutes');
const progresRoutes = require('./routes/progresRoutes');
const pembayaranRoutes = require('./routes/pembayaranRoutes');
const sipdRoutes = require('./routes/sipdRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/squad', verifyToken, squadRoutes);
app.use('/api/kegiatan', verifyToken, kegiatanRoutes);
app.use('/api/progres', verifyToken, progresRoutes);
app.use('/api/pembayaran', verifyToken, pembayaranRoutes);
app.use('/api/sipd', verifyToken, sipdRoutes);
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'), {
    dotfiles: 'deny',
    index: false,
  })
);

app.get('/api/health', async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'ok',
      database: 'connected',
      port: PORT,
      developer: 'Oultra29',
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(503).json({
      status: 'error',
      database: 'disconnected',
      message: isProduction ? 'Layanan basis data tidak tersedia.' : err.message,
      developer: 'Oultra29',
    });
  }
});

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'API SIPeKaK Bidang SDA DPUPR Karimun Running',
    developer: 'Oultra29',
  });
});

app.use((err, req, res, next) => {
  if (err) {
    console.error('[Oultra29 Middleware Error]', err.message);
    const isClientError =
      err.name === 'MulterError' ||
      err.message?.includes('Format file') ||
      err.message?.includes('CORS');
    const statusCode = isClientError ? 400 : err.status || 500;
    return res.status(statusCode).json({
      success: false,
      message:
        isProduction && statusCode >= 500
          ? 'Terjadi kesalahan internal pada server.'
          : err.message || 'Terjadi kesalahan pada permintaan.',
      developer: 'Oultra29',
    });
  }
  next();
});

async function startServer() {
  try {
    await initDatabase();
    if (process.env.VERCEL !== '1') {
      app.listen(PORT, () => {
        console.log(`[Oultra29] Server backend berjalan aman di port ${PORT} (mode: ${isProduction ? 'production' : 'development'})`);
      });
    }
  } catch (err) {
    console.error('[Oultra29] Gagal menjalankan server:', err.message);
    if (process.env.VERCEL !== '1') {
      process.exit(1);
    }
  }
}

startServer();

module.exports = app;






