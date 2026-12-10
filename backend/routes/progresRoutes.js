/**
- Progres Keuangan Routes (Terdata Otomatis dari Pembayaran & DPA SIPD)
- Developer ID: Oultra29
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

const parseAngka = (val, fallback = 0) => {
  if (val === null || val === undefined || val === '') return fallback;
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
  const cleaned = String(val).replace(/,/g, '.').replace(/[^0-9.-]/g, '');
  const parsed = parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const parseMetaKeuangan = (raw) => {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

// Bangun ringkasan keuangan dari kegiatan + pembayaran terkait
const buildKeuanganSummary = (item, pembayaranList = []) => {
  const keg = item.kegiatan || {};
  const dpa = keg.sipd_dpa || {};
  const meta = parseMetaKeuangan(item.uraian_pekerjaan);

  const listBayar = Array.isArray(pembayaranList) ? pembayaranList : [];
  const totalDariPembayaran = listBayar.reduce((sum, row) => {
    const nominal = parseAngka(row.nilai_pembayaran ?? row.nilai_bruto ?? row.nilai_netto, 0);
    return sum + nominal;
  }, 0);

  const realisasiKeuangan =
    listBayar.length > 0
      ? totalDariPembayaran
      : parseAngka(meta.realisasi_keuangan ?? item.realisasi_keuangan, 0);

  const paguAnggaran = parseAngka(
    dpa.pagu_aktif ?? keg.pagu_anggaran ?? keg.nilai_kontrak ?? item.target_rencana ?? meta.pagu_anggaran,
    0
  );

  const sisaAnggaran = Math.max(0, paguAnggaran - realisasiKeuangan);
  const persentaseKeuangan =
    paguAnggaran > 0
      ? Number(Math.min((realisasiKeuangan / paguAnggaran) * 100, 999.99).toFixed(2))
      : 0;

  const mingguKe = parseInt(item.minggu_ke, 10) || (listBayar.length > 0 ? listBayar.length : 1);
  const latestBayar = listBayar[0] || null;
  const namaPekerjaan =
    item.pekerjaan || keg.pekerjaan || keg.nama_kegiatan || dpa.uraian_rekening || '-';

  return {
    ...item,
    pekerjaan: namaPekerjaan,
    nama_kegiatan: keg.nama_kegiatan || namaPekerjaan,
    penyedia_jasa: keg.penyedia_jasa || '-',
    nomor_dpa: dpa.nomor_dpa || '-',
    minggu_ke: mingguKe,
    termin: item.termin || latestBayar?.termin || `Pembayaran (${listBayar.length}x)`,
    pagu_anggaran: paguAnggaran,
    nilai_kontrak: parseAngka(keg.nilai_kontrak, 0),
    realisasi_keuangan: realisasiKeuangan,
    sisa_anggaran: sisaAnggaran,
    persentase_keuangan: persentaseKeuangan,
    jumlah_transaksi: listBayar.length || parseInt(meta.jumlah_transaksi, 10) || 0,
    sumber_data: meta.source || 'PEMBAYARAN_OTOMATIS',
    periode_awal: item.periode_awal || latestBayar?.tanggal_bayar || item.tanggal_laporan || '',
    periode_akhir: item.periode_akhir || latestBayar?.tanggal_bayar || '',
    keterangan:
      item.keterangan ||
      `Serapan keuangan ${persentaseKeuangan}% dari pagu Rp ${paguAnggaran.toLocaleString('id-ID')}`,
  };
};

// GET: Ambil semua data progres keuangan (diselaraskan dengan data pembayaran)
router.get('/', async (req, res) => {
  try {
    const [progresList, semuaPembayaran] = await Promise.all([
      db.progres.findMany({
        include: {
          kegiatan: {
            include: { sipd_dpa: true },
          },
        },
        orderBy: [{ id: 'desc' }],
      }),
      db.pembayaran.findMany({
        orderBy: { id: 'desc' },
      }),
    ]);

    const bayarByKegiatan = new Map();
    for (const bayar of semuaPembayaran) {
      if (!bayar.kegiatan_id) continue;
      if (!bayarByKegiatan.has(bayar.kegiatan_id)) {
        bayarByKegiatan.set(bayar.kegiatan_id, []);
      }
      bayarByKegiatan.get(bayar.kegiatan_id).push(bayar);
    }

    const formatted = progresList.map((item) =>
      buildKeuanganSummary(item, item.kegiatan_id ? bayarByKegiatan.get(item.kegiatan_id) : [])
    );

    res.json({
      success: true,
      mode: 'KEUANGAN_ONLY',
      developer: 'Oultra29',
      data: formatted,
    });
  } catch (err) {
    console.error('[Oultra29] Get Progres Keuangan Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET: Ambil detail progres keuangan berdasarkan ID
router.get('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ success: false, message: 'ID progres tidak valid.' });
    }

    const progres = await db.progres.findUnique({
      where: { id },
      include: {
        kegiatan: {
          include: { sipd_dpa: true },
        },
      },
    });
    if (!progres) {
      return res.status(404).json({ success: false, message: 'Data progres tidak ditemukan.' });
    }

    const pembayaranList = progres.kegiatan_id
      ? await db.pembayaran.findMany({
          where: { kegiatan_id: progres.kegiatan_id },
          orderBy: { id: 'desc' },
        })
      : [];

    res.json({
      success: true,
      mode: 'KEUANGAN_ONLY',
      developer: 'Oultra29',
      data: buildKeuanganSummary(progres, pembayaranList),
    });
  } catch (err) {
    console.error('[Oultra29] Get Detail Progres Keuangan Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT: Perbarui catatan/keterangan atau status progres keuangan
router.put('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ success: false, message: 'ID progres tidak valid.' });
    }

    const existing = await db.progres.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Data progres tidak ditemukan.' });
    }

    const body = req.body || {};
    const keterangan = body.keterangan ?? existing.keterangan ?? '';
    const status = body.status ?? existing.status ?? 'Dalam Proses Bayar';

    const updated = await db.progres.update({
      where: { id },
      data: {
        ...(body.pekerjaan ? { pekerjaan: body.pekerjaan } : {}),
        ...(body.termin ? { termin: body.termin } : {}),
        ...(body.periode_awal ? { periode_awal: body.periode_awal } : {}),
        ...(body.periode_akhir ? { periode_akhir: body.periode_akhir } : {}),
        status,
        keterangan,
      },
      include: {
        kegiatan: {
          include: { sipd_dpa: true },
        },
      },
    });

    const pembayaranList = updated.kegiatan_id
      ? await db.pembayaran.findMany({
          where: { kegiatan_id: updated.kegiatan_id },
          orderBy: { id: 'desc' },
        })
      : [];

    res.json({
      success: true,
      message: 'Catatan progres keuangan berhasil diperbarui.',
      developer: 'Oultra29',
      data: buildKeuanganSummary(updated, pembayaranList),
    });
  } catch (err) {
    console.error('[Oultra29] Update Progres Keuangan Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE: Hapus catatan progres keuangan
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
      message: 'Data progres keuangan berhasil dihapus.',
      developer: 'Oultra29',
    });
  } catch (err) {
    console.error('[Oultra29] Delete Progres Keuangan Error:', err);
    if (err.code === 'P2025') {
      return res.status(404).json({ success: false, message: 'Data progres sudah tidak ditemukan.' });
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;