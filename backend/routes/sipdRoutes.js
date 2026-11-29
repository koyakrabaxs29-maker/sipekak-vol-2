/**
 * Routing API Integrasi SIPD RI - Bidang SDA DPUPR Kab. Karimun
 * Mendukung Upload Multi-Format (.pdf, .xlsx, .xls) & Export Pengantar SPP
 * Developer ID / Signature: Oultra29
 */
const express = require('express');
const multer = require('multer');
const path = require('path');
const verifyToken = require('../middleware/verifyToken');
const sipdController = require('../controllers/sipdController');

const router = express.Router();
const { authorizeTiers } = require('../middleware/roleMiddleware');
router.use(verifyToken, authorizeTiers('ADMIN_KPA', 'PEJABAT_TEKNIS_KEUANGAN'));

const uploadDpa = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // Maksimal 20 MB
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const allowed = ['.pdf', '.xlsx', '.xls'];
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Format file tidak didukung. Gunakan file .pdf, .xlsx, atau .xls.'));
    }
  },
});

const handleUploadDpa = (req, res, next) => {
  uploadDpa.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || 'Gagal mengunggah file DPA/RKA.',
      });
    }
    next();
  });
};

// Master Data DPA / RKA
router.get('/dpa', verifyToken, sipdController.getDaftarDpa);
router.delete('/dpa/:id', verifyToken, sipdController.hapusItemDpa);

// Import DPA/RKA (PDF SIPD RI & Excel) + Template + Export SPP
router.post('/import/dpa', verifyToken, handleUploadDpa, sipdController.handleImportDpaExcel);
router.get('/template/dpa', verifyToken, sipdController.downloadTemplateDpa);
router.get('/export/spp-realisasi', verifyToken, sipdController.downloadRekapSppSipd);

// Sinkronisasi API & Log
router.post('/sync/dpa', verifyToken, sipdController.triggerSyncDpa);
router.post('/sync/sp2d', verifyToken, sipdController.triggerSyncSp2d);
router.post('/spp/:pembayaranId/kirim', verifyToken, sipdController.ajukanSppKeSipd);
router.get('/logs', verifyToken, sipdController.getSyncLogs);

module.exports = router;

