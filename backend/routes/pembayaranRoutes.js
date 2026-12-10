/**
- Pembayaran Routes (Terintegrasi Kegiatan, Master DPA SIPD & Progres Keuangan Otomatis)
- Developer ID: Oultra29
 */
const express = require('express');
const router = express.Router();
const { authorizeWriteTiers } = require('../middleware/roleMiddleware');
router.use(authorizeWriteTiers('ADMIN_KPA', 'PEJABAT_TEKNIS_KEUANGAN'));
const verifyToken = require('../middleware/verifyToken');
const { validateBusinessPayload } = require('../middleware/businessValidationMiddleware');
router.use(verifyToken);
router.use(validateBusinessPayload);
const { PrismaClient } = require('@prisma/client');
const db = new PrismaClient();

const toNumber = (val, fallback = 0) => {
  if (val === null || val === undefined || val === '') return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
};

const formatPembayaranRow = (row) => {
  if (!row) return row;
  const dok =
    row.dokumen_data && typeof row.dokumen_data === 'object' ? row.dokumen_data : {};
  const keg = row.kegiatan || {};
  const dpa = keg.sipd_dpa || {};

  const pekerjaanVal =
    keg.pekerjaan || dok.nama_pekerjaan || dok.pekerjaan || dpa.uraian_rekening || '-';
  const penyediaVal =
    keg.penyedia_jasa || dok.nama_perusahaan || dok.penyedia_jasa || '-';

  return {
    ...dok,
    ...row,
    detail_data: dok,
    dokumen_data: dok,
    pekerjaan: pekerjaanVal,
    nama_pekerjaan: pekerjaanVal,
    nama_kegiatan: keg.nama_kegiatan || dok.nama_kegiatan || '-',
    sub_kegiatan: keg.sub_kegiatan || dok.sub_kegiatan || '-',
    penyedia_jasa: penyediaVal,
    nama_perusahaan: penyediaVal,
    nilai_kontrak: toNumber(keg.nilai_kontrak ?? dok.nilai_kontrak, 0),
    pagu_anggaran: toNumber(dpa.pagu_aktif ?? keg.pagu_anggaran ?? dok.pagu_anggaran, 0),
    nomor_kontrak: keg.nomor_kontrak || dok.nomor_kontrak || dok.nomor_spk || '',
    tanggal_kontrak: keg.tanggal_kontrak || dok.tanggal_kontrak || dok.tanggal_spk || '',
    lokasi: keg.lokasi || dok.lokasi || dok.lokasi_pekerjaan || '',
    jumlah_pembayaran: toNumber(
      row.nilai_pembayaran ?? row.nilai_bruto ?? dok.jumlah_pembayaran,
      0
    ),
    persentase: toNumber(dok.persentase, 100),
    nomor_bakp: dok.nomor_bakp || '',
    nomor_bast: dok.nomor_bast || '',
    nomor_dpa: dpa.nomor_dpa || dok.nomor_dpa || dok.nomor_dppa || '',
    kode_sub_kegiatan:
      keg.kode_sub_kegiatan || dpa.kode_sub_kegiatan || dok.kode_sub_kegiatan || '',
    kode_rekening:
      keg.kode_rekening || dpa.kode_rekening || dok.kode_rekening || '',
    uraian_rekening: dpa.uraian_rekening || dok.uraian_rekening || '',
    sumber_dana: dpa.sumber_dana || keg.sumber_dana || dok.sumber_dana || 'APBD',
    tahun_anggaran: dpa.tahun_anggaran || keg.tahun_anggaran || dok.tahun_anggaran || 2026,
  };
};

// Sinkronisasi otomatis realisasi pembayaran ke tabel progres (khusus Progres Keuangan)
const syncProgresKeuanganFromPembayaran = async (kegiatanId) => {
  const idNum = Number(kegiatanId);
  if (!Number.isInteger(idNum) || idNum <= 0) return null;

  const keg = await db.kegiatan.findUnique({
    where: { id: idNum },
    include: { sipd_dpa: true },
  });
  if (!keg) return null;

  const listBayar = await db.pembayaran.findMany({
    where: { kegiatan_id: idNum },
    orderBy: { id: 'desc' },
  });

  const totalRealisasiKeuangan = listBayar.reduce((acc, row) => {
    const nominal = toNumber(row.nilai_pembayaran ?? row.nilai_bruto ?? row.nilai_netto, 0);
    return acc + nominal;
  }, 0);

  const paguAcuan = toNumber(
    keg.sipd_dpa?.pagu_aktif ?? keg.pagu_anggaran ?? keg.nilai_kontrak,
    0
  );
  const persenSerapan =
    paguAcuan > 0
      ? Number(Math.min((totalRealisasiKeuangan / paguAcuan) * 100, 999.99).toFixed(2))
      : 0;

  const latestBayar = listBayar[0] || null;
  const namaPekerjaan = keg.pekerjaan || keg.nama_kegiatan || 'Paket Pekerjaan SDA';
  const tanggalLaporan =
    latestBayar?.tanggal_bayar ||
    latestBayar?.tanggal_bap ||
    new Date().toISOString().split('T')[0];

  const adaLunas = listBayar.some((r) =>
    String(r.status_bayar || '').toLowerCase().includes('lunas')
  );
  const statusKeuangan =
    listBayar.length === 0
      ? 'Belum Ada Pembayaran'
      : adaLunas || persenSerapan >= 100
      ? 'Terealisasi / Lunas'
      : 'Dalam Proses Bayar';

  const terminLabel =
    latestBayar?.termin ||
    (listBayar.length > 0 ? `Pembayaran (${listBayar.length}x)` : '-');
  const keteranganKeuangan =
    listBayar.length === 0
      ? 'Belum terdapat data pembayaran untuk paket ini.'
      : `Otomatis dari Pembayaran (${listBayar.length} transaksi) • ${terminLabel} • Serapan ${persenSerapan}%`;

  const existing = await db.progres.findFirst({
    where: { kegiatan_id: idNum },
    orderBy: { id: 'asc' },
  });

  const progresData = {
    kegiatan_id: idNum,
    pekerjaan: namaPekerjaan,
    minggu_ke: listBayar.length > 0 ? listBayar.length : 1,
    termin: terminLabel,
    target_rencana: paguAcuan,
    periode_awal: tanggalLaporan,
    periode_akhir: tanggalLaporan,
    tanggal_laporan: tanggalLaporan,
    status: statusKeuangan,
    keterangan: keteranganKeuangan,
    uraian_pekerjaan: JSON.stringify({
      source: 'PEMBAYARAN_OTOMATIS',
      pagu_anggaran: paguAcuan,
      realisasi_keuangan: totalRealisasiKeuangan,
      persentase_keuangan: persenSerapan,
      jumlah_transaksi: listBayar.length,
      status_bayar_terakhir: latestBayar?.status_bayar || '-',
      developer_id: 'Oultra29',
    }),
  };

  if (existing) {
    return db.progres.update({
      where: { id: existing.id },
      data: progresData,
    });
  }

  return db.progres.create({
    data: progresData,
  });
};

// GET: Rekap judul pekerjaan yang sudah dibayar untuk ditampilkan otomatis di Dashboard Utama
router.get('/rekap-terbayar', async (req, res) => {
  try {
    const pembayaranList = await db.pembayaran.findMany({
      where: {
        kegiatan: {
          sipd_dpa_id: {
            not: null,
          },
        },
      },
      include: {
        kegiatan: {
          include: {
            sipd_dpa: true,
          },
        },
      },
      orderBy: { id: 'desc' },
    });

    const groupedMap = new Map();

    for (const row of pembayaranList) {
      const formatted = formatPembayaranRow(row);
      const nominal = toNumber(
        row.nilai_pembayaran ?? row.nilai_bruto ?? row.nilai_netto ?? formatted.jumlah_pembayaran,
        0
      );
      if (nominal <= 0) continue;

      const key = row.kegiatan_id ? `keg-${row.kegiatan_id}` : `bayar-${row.id}`;
      const statusStr = String(row.status_bayar || 'Belum Lunas');
      const isLunasRow = statusStr.toLowerCase().includes('lunas') && !statusStr.toLowerCase().includes('belum');

      if (!groupedMap.has(key)) {
        groupedMap.set(key, {
          id: row.id,
          kegiatan_id: row.kegiatan_id,
          judul_pekerjaan: formatted.pekerjaan || formatted.nama_pekerjaan || '-',
          nama_kegiatan: formatted.nama_kegiatan || '-',
          penyedia_jasa: formatted.penyedia_jasa || '-',
          pagu_anggaran: toNumber(formatted.pagu_anggaran, 0),
          total_terbayar: nominal,
          jumlah_transaksi: 1,
          termin_terakhir: row.termin || '-',
          tanggal_bayar_terakhir: row.tanggal_bayar || row.tanggal_bap || '',
          status_bayar: isLunasRow ? 'Lunas' : (row.status_bayar || 'Dalam Proses Bayar'),
          is_lunas: isLunasRow,
        });
      } else {
        const curr = groupedMap.get(key);
        curr.total_terbayar += nominal;
        curr.jumlah_transaksi += 1;
        if (isLunasRow) {
          curr.is_lunas = true;
          curr.status_bayar = 'Lunas';
        }
      }
    }

    const rekapList = Array.from(groupedMap.values());
    const totalNominalTerbayar = rekapList.reduce((acc, item) => acc + item.total_terbayar, 0);
    const jumlahLunas = rekapList.filter((item) => item.is_lunas).length;

    res.json({
      success: true,
      developer: 'Oultra29',
      summary: {
        total_pekerjaan_terbayar: rekapList.length,
        jumlah_lunas: jumlahLunas,
        total_nominal_terbayar: totalNominalTerbayar,
      },
      data: rekapList,
    });
  } catch (err) {
    console.error('[Oultra29] Get Rekap Terbayar Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET: Ambil hanya data pembayaran yang paket kegiatannya masih aktif & tertaut DPA SIPD
router.get('/', async (req, res) => {
  try {
    const pembayaranList = await db.pembayaran.findMany({
      where: {
        kegiatan: {
          sipd_dpa_id: {
            not: null,
          },
        },
      },
      include: {
        kegiatan: {
          include: {
            sipd_dpa: true,
          },
        },
      },
      orderBy: { id: 'desc' },
    });

    res.json({
      success: true,
      developer: 'Oultra29',
      data: pembayaranList.map(formatPembayaranRow),
    });
  } catch (err) {
    console.error('[Oultra29] Get Pembayaran Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST: Tambah data pembayaran lengkap dengan dokumen_data & sinkron Progres Keuangan
router.post('/', async (req, res) => {
  try {
    const b = req.body || {};
    const kegiatanId = Number(b.kegiatan_id);
    if (!kegiatanId) {
      return res.status(400).json({
        success: false,
        message: 'Paket Kegiatan wajib dipilih sebelum menyimpan pembayaran.',
      });
    }

    const nilaiBayar = toNumber(b.jumlah_pembayaran ?? b.nilai_pembayaran ?? b.nilai_bruto, 0);
    const potonganPpn = toNumber(b.potongan_ppn, 0);
    const potonganPph = toNumber(b.potongan_pph, 0);
    const nilaiNetto = toNumber(b.nilai_netto, Math.max(0, nilaiBayar - potonganPpn - potonganPph));
    const detailData = b.detail_data || b.dokumen_data || b;

    const newPembayaran = await db.pembayaran.create({
      data: {
        kegiatan_id: kegiatanId,
        termin: b.termin || (b.persentase ? `Termin (${b.persentase}%)` : 'Termin 100%'),
        nomor_bap: b.nomor_bap || null,
        tanggal_bap: b.tanggal_bap || null,
        nilai_pembayaran: nilaiBayar,
        nilai_bruto: nilaiBayar,
        potongan_ppn: potonganPpn,
        potongan_pph: potonganPph,
        jenis_pph: b.jenis_pph || null,
        nilai_netto: nilaiNetto,
        tanggal_bayar: b.tanggal_bayar || b.tanggal_bap || null,
        status_bayar: b.status_bayar || 'Belum Lunas',
        keterangan: b.keterangan || b.nama_pekerjaan || null,
        dokumen_data: detailData,
      },
      include: {
        kegiatan: {
          include: { sipd_dpa: true },
        },
      },
    });

    await syncProgresKeuanganFromPembayaran(kegiatanId);

    res.status(201).json({
      success: true,
      message: 'Data pembayaran berhasil disimpan dan progres keuangan otomatis diperbarui.',
      developer: 'Oultra29',
      data: formatPembayaranRow(newPembayaran),
    });
  } catch (err) {
    console.error('[Oultra29] Create Pembayaran Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT: Perbarui data pembayaran & sinkron Progres Keuangan
router.put('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const b = req.body || {};

    const existingBayar = await db.pembayaran.findUnique({ where: { id } });
    if (!existingBayar) {
      return res.status(404).json({ success: false, message: 'Data pembayaran tidak ditemukan.' });
    }

    const targetKegiatanId = b.kegiatan_id ? Number(b.kegiatan_id) : existingBayar.kegiatan_id;
    const nilaiBayar = toNumber(b.jumlah_pembayaran ?? b.nilai_pembayaran ?? b.nilai_bruto, 0);
    const potonganPpn = toNumber(b.potongan_ppn, 0);
    const potonganPph = toNumber(b.potongan_pph, 0);
    const nilaiNetto = toNumber(b.nilai_netto, Math.max(0, nilaiBayar - potonganPpn - potonganPph));
    const detailData = b.detail_data || b.dokumen_data || b;

    const updated = await db.pembayaran.update({
      where: { id },
      data: {
        ...(b.kegiatan_id ? { kegiatan_id: targetKegiatanId } : {}),
        termin: b.termin || (b.persentase ? `Termin (${b.persentase}%)` : 'Termin 100%'),
        nomor_bap: b.nomor_bap || null,
        tanggal_bap: b.tanggal_bap || null,
        nilai_pembayaran: nilaiBayar,
        nilai_bruto: nilaiBayar,
        potongan_ppn: potonganPpn,
        potongan_pph: potonganPph,
        jenis_pph: b.jenis_pph || null,
        nilai_netto: nilaiNetto,
        tanggal_bayar: b.tanggal_bayar || b.tanggal_bap || null,
        status_bayar: b.status_bayar || 'Belum Lunas',
        keterangan: b.keterangan || b.nama_pekerjaan || null,
        dokumen_data: detailData,
      },
      include: {
        kegiatan: {
          include: { sipd_dpa: true },
        },
      },
    });

    await syncProgresKeuanganFromPembayaran(targetKegiatanId);
    if (existingBayar.kegiatan_id && existingBayar.kegiatan_id !== targetKegiatanId) {
      await syncProgresKeuanganFromPembayaran(existingBayar.kegiatan_id);
    }

    res.json({
      success: true,
      message: 'Data pembayaran diperbarui dan progres keuangan otomatis disinkronkan.',
      developer: 'Oultra29',
      data: formatPembayaranRow(updated),
    });
  } catch (err) {
    console.error('[Oultra29] Update Pembayaran Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE: Hapus data pembayaran & sinkron ulang Progres Keuangan
router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existingBayar = await db.pembayaran.findUnique({ where: { id } });
    await db.pembayaran.delete({ where: { id } });

    if (existingBayar?.kegiatan_id) {
      await syncProgresKeuanganFromPembayaran(existingBayar.kegiatan_id);
    }

    res.json({
      success: true,
      message: 'Data pembayaran dihapus dan progres keuangan otomatis diperbarui.',
      developer: 'Oultra29',
    });
  } catch (err) {
    if (err.code === 'P2025') {
      return res.json({
        success: true,
        message: 'Data pembayaran sudah dihapus sebelumnya.',
        developer: 'Oultra29',
      });
    }
    console.error('[Oultra29] Delete Pembayaran Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;