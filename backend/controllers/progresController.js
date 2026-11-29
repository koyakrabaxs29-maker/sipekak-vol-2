// D:\Belajar\SIPeKaK\backend\controllers\progresController.js
// Developer ID: Oultra29
const { PrismaClient } = require('@prisma/client');
const { pool } = require('../config/db');

const prisma = new PrismaClient();

// Pastikan kolom tambahan tersedia di PostgreSQL
const ensureProgresColumns = async () => {
  try {
    await pool.query(`
      ALTER TABLE progres
        ALTER COLUMN kegiatan_id DROP NOT NULL,
        ADD COLUMN IF NOT EXISTS minggu_ke INTEGER DEFAULT 1,
        ADD COLUMN IF NOT EXISTS realisasi_fisik DOUBLE PRECISION DEFAULT 0,
        ADD COLUMN IF NOT EXISTS target_rencana DOUBLE PRECISION DEFAULT 0,
        ADD COLUMN IF NOT EXISTS deviasi DOUBLE PRECISION DEFAULT 0,
        ADD COLUMN IF NOT EXISTS periode_awal VARCHAR(50),
        ADD COLUMN IF NOT EXISTS periode_akhir VARCHAR(50);
    `);
  } catch (err) {
    console.warn('[Oultra29] Peringatan migrasi kolom progres:', err.message);
  }
};

ensureProgresColumns();

const parseAngka = (val, fallback = 0) => {
  if (val === null || val === undefined || val === '') return fallback;
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
  const cleaned = String(val).replace(/,/g, '.').replace(/[^0-9.-]/g, '');
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : fallback;
};

const normalizeProgresRow = (row) => {
  const realisasi = parseAngka(row.realisasi_fisik ?? row.progres_fisik, 0);
  const minggu = parseInt(row.minggu_ke, 10) || 1;
  return {
    ...row,
    minggu_ke: minggu,
    realisasi_fisik: realisasi,
    progres_fisik: realisasi,
    periode_awal: row.periode_awal || row.tanggal_laporan || '',
    periode_akhir: row.periode_akhir || '',
    keterangan: row.keterangan || row.uraian_pekerjaan || '',
  };
};

// GET /api/progres
exports.getAllProgres = async (req, res) => {
  try {
    const list = await prisma.progres.findMany({
      include: { kegiatan: true },
      orderBy: [{ minggu_ke: 'asc' }, { id: 'desc' }],
    });
    res.json(list.map(normalizeProgresRow));
  } catch (error) {
    console.error('[Oultra29] Error getAllProgres:', error);
    res.status(500).json({ message: 'Gagal memuat data progres', error: error.message });
  }
};

// GET /api/progres/:id
exports.getProgresById = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ message: 'ID progres tidak valid' });
    }
    const item = await prisma.progres.findUnique({
      where: { id },
      include: { kegiatan: true },
    });
    if (!item) {
      return res.status(404).json({ message: 'Data progres tidak ditemukan' });
    }
    res.json(normalizeProgresRow(item));
  } catch (error) {
    console.error('[Oultra29] Error getProgresById:', error);
    res.status(500).json({ message: 'Gagal mengambil detail progres', error: error.message });
  }
};

// POST /api/progres
exports.createProgres = async (req, res) => {
  try {
    const body = req.body || {};
    const kegiatanIdRaw = body.kegiatan_id ?? body.kegiatanId;
    const kegiatanId = kegiatanIdRaw ? parseInt(kegiatanIdRaw, 10) : null;

    const mingguKe = parseInt(body.minggu_ke ?? body.minggu, 10) || 1;
    const realisasiFisik = parseAngka(body.realisasi_fisik ?? body.progres_fisik ?? body.realisasi, 0);
    const targetRencana = parseAngka(body.target_rencana ?? body.target, 0);
    const deviasi = parseAngka(body.deviasi, Number((realisasiFisik - targetRencana).toFixed(2)));
    const periodeAwal = body.periode_awal || body.periodeAwal || body.tanggal_laporan || null;
    const periodeAkhir = body.periode_akhir || body.periodeAkhir || null;
    const pekerjaan = (body.pekerjaan || body.nama_pekerjaan || '').trim();
    const status = body.status || body.status_pelaksanaan || 'Dalam Proses';
    const keterangan = body.keterangan || body.uraian_pekerjaan || '';

    const created = await prisma.progres.create({
      data: {
        kegiatan_id: Number.isFinite(kegiatanId) ? kegiatanId : null,
        pekerjaan,
        minggu_ke: mingguKe,
        termin: `Minggu ${mingguKe}`,
        realisasi_fisik: realisasiFisik,
        progres_fisik: realisasiFisik,
        target_rencana: targetRencana,
        deviasi,
        periode_awal: periodeAwal,
        periode_akhir: periodeAkhir,
        tanggal_laporan: periodeAwal,
        status,
        keterangan,
        uraian_pekerjaan: keterangan,
      },
    });

    // Sinkronkan capaian fisik terbaru ke tabel kegiatan jika terhubung
    if (Number.isFinite(kegiatanId) && kegiatanId > 0) {
      await pool.query(
        `UPDATE kegiatan SET persentase_fisik = $1, status_kegiatan = $2 WHERE id = $3`,
        [realisasiFisik, status.includes('Selesai') ? 'Selesai' : 'Berjalan', kegiatanId]
      );
    }

    res.status(201).json({
      success: true,
      message: 'Laporan progres berhasil disimpan',
      data: normalizeProgresRow(created),
    });
  } catch (error) {
    console.error('[Oultra29] Error createProgres:', error);
    res.status(500).json({ message: 'Gagal menyimpan laporan progres', error: error.message });
  }
};

// PUT /api/progres/:id
exports.updateProgres = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ message: 'ID progres tidak valid' });
    }

    const body = req.body || {};
    const kegiatanIdRaw = body.kegiatan_id ?? body.kegiatanId;
    const kegiatanId = kegiatanIdRaw ? parseInt(kegiatanIdRaw, 10) : null;

    const mingguKe = parseInt(body.minggu_ke ?? body.minggu, 10) || 1;
    const realisasiFisik = parseAngka(body.realisasi_fisik ?? body.progres_fisik ?? body.realisasi, 0);
    const targetRencana = parseAngka(body.target_rencana ?? body.target, 0);
    const deviasi = parseAngka(body.deviasi, Number((realisasiFisik - targetRencana).toFixed(2)));
    const periodeAwal = body.periode_awal || body.periodeAwal || body.tanggal_laporan || null;
    const periodeAkhir = body.periode_akhir || body.periodeAkhir || null;
    const pekerjaan = (body.pekerjaan || body.nama_pekerjaan || '').trim();
    const status = body.status || body.status_pelaksanaan || 'Dalam Proses';
    const keterangan = body.keterangan || body.uraian_pekerjaan || '';

    const updated = await prisma.progres.update({
      where: { id },
      data: {
        kegiatan_id: Number.isFinite(kegiatanId) ? kegiatanId : null,
        pekerjaan,
        minggu_ke: mingguKe,
        termin: `Minggu ${mingguKe}`,
        realisasi_fisik: realisasiFisik,
        progres_fisik: realisasiFisik,
        target_rencana: targetRencana,
        deviasi,
        periode_awal: periodeAwal,
        periode_akhir: periodeAkhir,
        tanggal_laporan: periodeAwal,
        status,
        keterangan,
        uraian_pekerjaan: keterangan,
      },
    });

    res.json({
      success: true,
      message: 'Laporan progres berhasil diperbarui',
      data: normalizeProgresRow(updated),
    });
  } catch (error) {
    console.error('[Oultra29] Error updateProgres:', error);
    res.status(500).json({ message: 'Gagal memperbarui laporan progres', error: error.message });
  }
};

// DELETE /api/progres/:id
exports.deleteProgres = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (Number.isNaN(id)) {
      return res.status(400).json({ message: 'ID progres tidak valid untuk dihapus' });
    }

    const result = await pool.query('DELETE FROM progres WHERE id = $1 RETURNING id', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Data progres sudah tidak ada atau tidak ditemukan' });
    }

    res.json({
      success: true,
      message: 'Data progres berhasil dihapus',
      id,
    });
  } catch (error) {
    console.error('[Oultra29] Error deleteProgres:', error);
    res.status(500).json({ message: 'Terjadi kesalahan saat menghapus data progres', error: error.message });
  }
};