/**
- Pembayaran Routes (Terintegrasi Kegiatan & Master DPA SIPD) - SIPeKaK SDA DPUPR Karimun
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
    nilai_kontrak: Number(keg.nilai_kontrak ?? dok.nilai_kontrak ?? 0),
    pagu_anggaran: Number(dpa.pagu_aktif ?? keg.pagu_anggaran ?? dok.pagu_anggaran ?? 0),
    nomor_kontrak: keg.nomor_kontrak || dok.nomor_kontrak || dok.nomor_spk || '',
    tanggal_kontrak: keg.tanggal_kontrak || dok.tanggal_kontrak || dok.tanggal_spk || '',
    lokasi: keg.lokasi || dok.lokasi || dok.lokasi_pekerjaan || '',
    jumlah_pembayaran: Number(
      row.nilai_pembayaran ?? row.nilai_bruto ?? dok.jumlah_pembayaran ?? 0
    ),
    persentase: Number(dok.persentase ?? 100),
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

// POST: Tambah data pembayaran lengkap dengan dokumen_data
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

    const nilaiBayar = Number(b.jumlah_pembayaran ?? b.nilai_pembayaran ?? b.nilai_bruto ?? 0);
    const potonganPpn = Number(b.potongan_ppn ?? 0);
    const potonganPph = Number(b.potongan_pph ?? 0);
    const nilaiNetto = Number(b.nilai_netto ?? Math.max(0, nilaiBayar - potonganPpn - potonganPph));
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

    res.status(201).json({
      success: true,
      message: 'Data pembayaran berhasil disimpan dan disinkronkan dengan DPA/RKA.',
      developer: 'Oultra29',
      data: formatPembayaranRow(newPembayaran),
    });
  } catch (err) {
    console.error('[Oultra29] Create Pembayaran Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT: Perbarui data pembayaran
router.put('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const b = req.body || {};

    const nilaiBayar = Number(b.jumlah_pembayaran ?? b.nilai_pembayaran ?? b.nilai_bruto ?? 0);
    const potonganPpn = Number(b.potongan_ppn ?? 0);
    const potonganPph = Number(b.potongan_pph ?? 0);
    const nilaiNetto = Number(b.nilai_netto ?? Math.max(0, nilaiBayar - potonganPpn - potonganPph));
    const detailData = b.detail_data || b.dokumen_data || b;

    const updated = await db.pembayaran.update({
      where: { id },
      data: {
        ...(b.kegiatan_id ? { kegiatan_id: Number(b.kegiatan_id) } : {}),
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

    res.json({
      success: true,
      message: 'Data pembayaran berhasil diperbarui.',
      developer: 'Oultra29',
      data: formatPembayaranRow(updated),
    });
  } catch (err) {
    console.error('[Oultra29] Update Pembayaran Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE: Hapus data pembayaran
router.delete('/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.pembayaran.delete({ where: { id } });
    res.json({
      success: true,
      message: 'Data pembayaran berhasil dihapus.',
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



