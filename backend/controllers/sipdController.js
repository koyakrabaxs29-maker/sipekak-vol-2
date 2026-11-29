/**
 * Controller API Integrasi SIPD RI - Bidang SDA DPUPR Kab. Karimun
 * Developer ID / Signature: Oultra29
 */
const { PrismaClient } = require('@prisma/client');
const {
  syncDpaAnggaran,
  syncStatusSp2d,
  kirimDraftSppKeSipd,
} = require('../services/sipd/sipdSyncService');
const {
  importDpaFromExcel,
  generateTemplateDpaExcel,
  exportRekapRealisasiDanSppExcel,
} = require('../services/sipd/sipdExcelService');

const prisma = new PrismaClient();

// ============================================================================
// MASTER DATA DPA / RKA HASIL IMPORT SIPD
// ============================================================================

// GET /api/sipd/dpa
const getDaftarDpa = async (req, res) => {
  try {
    const tahun = req.query.tahun ? Number(req.query.tahun) : undefined;
    const search = String(req.query.search || '').trim();

    const whereClause = {
      ...(tahun ? { tahun_anggaran: tahun } : {}),
      ...(search
        ? {
            OR: [
              { kode_sub_kegiatan: { contains: search, mode: 'insensitive' } },
              { nama_sub_kegiatan: { contains: search, mode: 'insensitive' } },
              { kode_rekening: { contains: search, mode: 'insensitive' } },
              { uraian_rekening: { contains: search, mode: 'insensitive' } },
              { sumber_dana: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const items = await prisma.sipd_dpa.findMany({
      where: whereClause,
      include: {
        kegiatan: {
          select: {
            id: true,
            kategori: true,
            nama_kegiatan: true,
            sub_kegiatan: true,
            pekerjaan: true,
            penyedia_jasa: true,
            pagu_anggaran: true,
            nilai_kontrak: true,
            nilai_addendum: true,
            status_kegiatan: true,
          },
        },
      },
      orderBy: [{ kode_sub_kegiatan: 'asc' }, { kode_rekening: 'asc' }],
    });

    const mapped = items.map((dpa) => {
      const totalKontrak = (dpa.kegiatan || []).reduce(
        (acc, k) => acc + Number(k.nilai_addendum ?? k.nilai_kontrak ?? 0),
        0
      );
      const paguAktif = Number(dpa.pagu_aktif || 0);
      const sisaPaguKontrak = Math.max(0, paguAktif - totalKontrak);

      return {
        ...dpa,
        total_kontrak: totalKontrak,
        sisa_pagu_kontrak: sisaPaguKontrak,
        jumlah_paket: (dpa.kegiatan || []).length,
      };
    });

    return res.status(200).json({
      success: true,
      data: mapped,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal memuat daftar rincian DPA/RKA SIPD: ' + err.message,
    });
  }
};

// DELETE /api/sipd/dpa/:id
const hapusItemDpa = async (req, res) => {
  try {
    const id = Number(req.params.id);
    await prisma.sipd_dpa.delete({ where: { id } });
    return res.status(200).json({
      success: true,
      message: 'Rincian DPA/RKA berhasil dihapus.',
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: 'Gagal menghapus rincian DPA/RKA: ' + err.message,
    });
  }
};

// ============================================================================
// FASE 1: PERTUKARAN DATA EXCEL / PDF (.xlsx / .pdf)
// ============================================================================

// POST /api/sipd/import/dpa
const handleImportDpaExcel = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'File PDF (.pdf) atau Excel (.xlsx / .xls) DPA/RKA SIPD wajib diunggah.',
      });
    }

    const tahunAnggaran = Number(req.body?.tahun_anggaran || new Date().getFullYear());
    const jenisDokumen = req.body?.jenis_dokumen || 'DPA-MURNI';
    const nomorDpa = req.body?.nomor_dpa || null;
    const autoCreateKegiatan =
      String(req.body?.auto_create_kegiatan ?? 'false').toLowerCase() === 'true';

    const hasil = await importDpaFromExcel({
      buffer: req.file.buffer,
      originalName: req.file.originalname,
      tahunAnggaran,
      jenisDokumen,
      nomorDpa,
      autoCreateKegiatan,
      userId: req.user?.id || null,
    });

    return res.status(200).json({
      success: true,
      message: hasil.log.ringkasan,
      data: hasil,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
};

// GET /api/sipd/template/dpa
const downloadTemplateDpa = async (req, res) => {
  try {
    const tahun = Number(req.query?.tahun || new Date().getFullYear());
    const buffer = await generateTemplateDpaExcel(tahun);

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Template_Import_DPA_SDA_${tahun}.xlsx"`
    );
    return res.send(buffer);
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal membuat template Excel DPA: ' + err.message,
    });
  }
};

// GET /api/sipd/export/spp-realisasi
const downloadRekapSppSipd = async (req, res) => {
  try {
    const tahun = Number(req.query?.tahun || new Date().getFullYear());
    const statusSipd = req.query?.status_sipd || 'SEMUA';
    const buffer = await exportRekapRealisasiDanSppExcel({
      tahunAnggaran: tahun,
      statusSipd,
    });

    const suffixStatus = statusSipd !== 'SEMUA' ? `_${statusSipd.replace(/\s+/g, '_')}` : '';
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="Pengantar_SPP_&_Realisasi_SIPD_SDA_${tahun}${suffixStatus}.xlsx"`
    );
    return res.send(buffer);
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal mengekspor Excel Pengantar SPP SIPD: ' + err.message,
    });
  }
};

// ============================================================================
// FASE 2: INTEGRASI API OTOMATIS SIPD RI / SPLP
// ============================================================================

const triggerSyncDpa = async (req, res) => {
  try {
    const tahunAnggaran = Number(req.body?.tahun_anggaran || new Date().getFullYear());
    const log = await syncDpaAnggaran({
      tahunAnggaran,
      userId: req.user?.id || null,
      metode: 'API_SPLP',
    });

    return res.status(200).json({
      success: log.status !== 'GAGAL',
      message: log.ringkasan,
      data: log,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal menjalankan sinkronisasi DPA: ' + err.message,
    });
  }
};

const triggerSyncSp2d = async (req, res) => {
  try {
    const tahunAnggaran = Number(req.body?.tahun_anggaran || new Date().getFullYear());
    const log = await syncStatusSp2d({
      tahunAnggaran,
      userId: req.user?.id || null,
      metode: 'API_SPLP',
    });

    return res.status(200).json({
      success: log.status !== 'GAGAL',
      message: log.ringkasan,
      data: log,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal memeriksa status SP2D: ' + err.message,
    });
  }
};

const ajukanSppKeSipd = async (req, res) => {
  try {
    const { pembayaranId } = req.params;
    const ipAddress = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '';

    const updated = await kirimDraftSppKeSipd({
      pembayaranId,
      user: req.user,
      ipAddress,
    });

    return res.status(200).json({
      success: true,
      message: `Draf SPP (${updated.nomor_spp}) berhasil dikirim ke antrean SIPD.`,
      data: updated,
    });
  } catch (err) {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
};

const getSyncLogs = async (req, res) => {
  try {
    const tahun = req.query.tahun ? Number(req.query.tahun) : undefined;
    const logs = await prisma.sipd_sync_log.findMany({
      where: tahun ? { tahun_anggaran: tahun } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        user: {
          select: { nama_lengkap: true, nip: true },
        },
      },
    });

    return res.status(200).json({
      success: true,
      data: logs,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: 'Gagal memuat riwayat sinkronisasi SIPD: ' + err.message,
    });
  }
};

module.exports = {
  getDaftarDpa,
  hapusItemDpa,
  handleImportDpaExcel,
  downloadTemplateDpa,
  downloadRekapSppSipd,
  triggerSyncDpa,
  triggerSyncSp2d,
  ajukanSppKeSipd,
  getSyncLogs,
};