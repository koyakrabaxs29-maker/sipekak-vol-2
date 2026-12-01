/**
 * Progres Kegiatan Routes - SIPeKaK SDA DPUPR Karimun
 * Developer ID: Oultra29
 */
const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/verifyToken');
const { authorizeWriteTiers } = require('../middleware/roleMiddleware');
const { validateBusinessPayload } = require('../middleware/businessValidationMiddleware');
router.use(verifyToken);
router.use(authorizeWriteTiers('ADMIN_KPA', 'PEJABAT_TEKNIS_KEUANGAN', 'PENGAWAS_STAF'));
router.use(validateBusinessPayload);
const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();

// Helper parsing angka aman
const parseAngka = (val, fallback = 0) => {
  if (val === null || val === undefined || val === '') return fallback;
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
  const cleaned = String(val).replace(/,/g, '.').replace(/[^0-9.-]/g, '');
  const parsed = parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
};

// Helper normalisasi respons agar kompatibel dengan tabel & grafik Kurva S
const formatProgresData = (item) => {
  const mingguKe = parseInt(item.minggu_ke, 10) || 1;
  const realisasi = parseAngka(item.realisasi_fisik ?? item.progres_fisik, 0);
  const target = parseAngka(item.target_rencana, 0);
  const deviasi = parseAngka(item.deviasi, Number((realisasi - target).toFixed(2)));

  return {
    ...item,
    minggu_ke: mingguKe,
    termin: item.termin || `Minggu ${mingguKe}`,
    realisasi_fisik: realisasi,
    progres_fisik: realisasi,
    target_rencana: target,
    deviasi,
    periode_awal: item.periode_awal || item.tanggal_laporan || '',
    periode_akhir: item.periode_akhir || '',
    keterangan: item.keterangan || item.uraian_pekerjaan || '',
  };
};

// GET: Ambil semua data progres
router.get('/', async (req, res) => {
  try {
    const progresList = await db.progres.findMany({
      include: { kegiatan: true },
      orderBy: [{ minggu_ke: 'asc' }, { id: 'desc' }],
    });
    res.json({
      success: true,
      developer: 'Oultra29',
      data: progresList.map(formatProgresData),
    });
  } catch (err) {
    console.error('[Oultra29] Get Progres Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET: Ambil detail progres berdasarkan ID
router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ success: false, message: 'ID progres tidak valid.' });
    }

    const progres = await db.progres.findUnique({
      where: { id },
      include: { kegiatan: true },
    });
    if (!progres) {
      return res.status(404).json({ success: false, message: 'Data progres tidak ditemukan.' });
    }

    res.json({
      success: true,
      developer: 'Oultra29',
      data: formatProgresData(progres),
    });
  } catch (err) {
    console.error('[Oultra29] Get Detail Progres Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST: Tambah laporan progres baru
router.post('/', async (req, res) => {
  try {
    const body = req.body || {};
    const parsedKegiatanId = Number(body.kegiatan_id);
    const kegiatanId = Number.isInteger(parsedKegiatanId) && parsedKegiatanId > 0 ? parsedKegiatanId : null;

    const mingguKe = parseInt(body.minggu_ke ?? body.minggu, 10) || 1;
    const realisasiFisik = parseAngka(body.realisasi_fisik ?? body.progres_fisik ?? body.realisasi, 0);
    const targetRencana = parseAngka(body.target_rencana ?? body.target, 0);
    const deviasi = parseAngka(body.deviasi, Number((realisasiFisik - targetRencana).toFixed(2)));
    const periodeAwal = body.periode_awal || body.tanggal_laporan || new Date().toISOString().split('T')[0];
    const periodeAkhir = body.periode_akhir || '';
    const keterangan = body.keterangan || body.uraian_pekerjaan || '';
    const status = body.status || 'Dalam Proses';

    const newProgres = await db.progres.create({
      data: {
        kegiatan_id: kegiatanId,
        pekerjaan: body.pekerjaan || '',
        minggu_ke: mingguKe,
        termin: body.termin || `Minggu ${mingguKe}`,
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

    // Perbarui capaian fisik pada tabel kegiatan jika terhubung
    if (kegiatanId) {
      await db.kegiatan.updateMany({
        where: { id: kegiatanId },
        data: {
          persentase_fisik: realisasiFisik,
          status_kegiatan: status.includes('Selesai') ? 'Selesai' : 'Berjalan',
        },
      });
    }

    res.status(201).json({
      success: true,
      message: 'Laporan progres berhasil ditambahkan.',
      developer: 'Oultra29',
      data: formatProgresData(newProgres),
    });
  } catch (err) {
    console.error('[Oultra29] Create Progres Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT: Update laporan progres
router.put('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ success: false, message: 'ID progres tidak valid.' });
    }

    const body = req.body || {};
    const parsedKegiatanId = Number(body.kegiatan_id);
    const kegiatanId = Number.isInteger(parsedKegiatanId) && parsedKegiatanId > 0 ? parsedKegiatanId : null;

    const mingguKe = parseInt(body.minggu_ke ?? body.minggu, 10) || 1;
    const realisasiFisik = parseAngka(body.realisasi_fisik ?? body.progres_fisik ?? body.realisasi, 0);
    const targetRencana = parseAngka(body.target_rencana ?? body.target, 0);
    const deviasi = parseAngka(body.deviasi, Number((realisasiFisik - targetRencana).toFixed(2)));
    const periodeAwal = body.periode_awal || body.tanggal_laporan || '';
    const periodeAkhir = body.periode_akhir || '';
    const keterangan = body.keterangan || body.uraian_pekerjaan || '';
    const status = body.status || 'Dalam Proses';

    const updated = await db.progres.update({
      where: { id },
      data: {
        kegiatan_id: kegiatanId,
        pekerjaan: body.pekerjaan || '',
        minggu_ke: mingguKe,
        termin: body.termin || `Minggu ${mingguKe}`,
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

    if (kegiatanId) {
      await db.kegiatan.updateMany({
        where: { id: kegiatanId },
        data: {
          persentase_fisik: realisasiFisik,
          status_kegiatan: status.includes('Selesai') ? 'Selesai' : 'Berjalan',
        },
      });
    }

    res.json({
      success: true,
      message: 'Laporan progres berhasil diperbarui.',
      developer: 'Oultra29',
      data: formatProgresData(updated),
    });
  } catch (err) {
    console.error('[Oultra29] Update Progres Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE: Hapus laporan progres
router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ success: false, message: 'ID progres tidak valid.' });
    }

    await db.progres.delete({
      where: { id },
    });

    res.json({
      success: true,
      message: 'Data progres berhasil dihapus.',
      developer: 'Oultra29',
    });
  } catch (err) {
    console.error('[Oultra29] Delete Progres Error:', err);
    if (err.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Data progres sudah tidak ditemukan.' });
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;




