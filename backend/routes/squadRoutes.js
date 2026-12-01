/**
- SDA Squad Routes - SIPeKaK SDA DPUPR Karimun
- Pengurutan Otomatis:
- 1. Kepala Bidang (No. 1)
- 2. Maksimal 3 Orang Pejabat Fungsional (No. 2 - 4)
- 3. Personil Lainnya Tersusun Berdasarkan Abjad Nama Lengkap (No. 5 dst.)
- Developer ID: Oultra29
 */
const express = require('express');
const router = express.Router();
let bcrypt;
try {
  bcrypt = require('bcrypt');
} catch {
  bcrypt = require('bcryptjs');
}
const { PrismaClient } = require('@prisma/client');
const verifyToken = require('../middleware/verifyToken');
const { authorizeTiers } = require('../middleware/roleMiddleware');

const db = new PrismaClient();

const publicUserSelect = {
  id: true,
  nip: true,
  nama_lengkap: true,
  jabatan_struktural: true,
  jabatan_kegiatan: true,
  no_handphone: true,
  photo: true,
};

const isKepalaBidang = (jabatan = '') =>
  /kepala\s*bidang|\bkabid\b/i.test(String(jabatan || '').trim());

const isPejabatFungsional = (jabatan = '') => {
  const text = String(jabatan || '').trim();
  if (!text || isKepalaBidang(text)) return false;
  return /pejabat\s*fungsional|\bfungsional\b|ahli\s*(utama|madya|muda|pertama)/i.test(text);
};

const compareNamaAbjad = (a, b) =>
  String(a?.nama_lengkap || '')
    .trim()
    .localeCompare(String(b?.nama_lengkap || '').trim(), 'id', {
      sensitivity: 'base',
    });

const sortSdaSquad = (list = []) => {
  const kabid = [];
  const fungsional = [];
  const lainnya = [];

  for (const person of list) {
    const jab = person?.jabatan_struktural || '';
    if (isKepalaBidang(jab)) {
      kabid.push(person);
    } else if (isPejabatFungsional(jab)) {
      fungsional.push(person);
    } else {
      lainnya.push(person);
    }
  }

  kabid.sort(compareNamaAbjad);
  fungsional.sort(compareNamaAbjad);

  const top3Fungsional = fungsional.slice(0, 3);
  const sisaFungsional = fungsional.slice(3);
  const kelompokAbjad = [...lainnya, ...sisaFungsional].sort(compareNamaAbjad);

  return [...kabid, ...top3Fungsional, ...kelompokAbjad];
};

// GET: Semua pengguna terautentikasi dapat melihat daftar SDA Squad
router.get('/', verifyToken, async (req, res) => {
  try {
    const rawList = await db.user.findMany({
      orderBy: { id: 'asc' },
      select: publicUserSelect,
    });
    const squadList = sortSdaSquad(rawList);
    res.json({ success: true, developer: 'Oultra29', data: squadList });
  } catch (err) {
    console.error('[Oultra29] Get Squad Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET: Detail personil berdasarkan ID
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const user = await db.user.findUnique({
      where: { id: Number(id) },
      select: publicUserSelect,
    });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Personil tidak ditemukan.' });
    }
    res.json({ success: true, developer: 'Oultra29', data: user });
  } catch (err) {
    console.error('[Oultra29] Get Squad Detail Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST: Import massal personil SDA Squad dari file Excel/CSV
router.post('/bulk', verifyToken, authorizeTiers('ADMIN_KPA'), async (req, res) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    if (!items.length) {
      return res.status(400).json({
        success: false,
        message: 'Data personil yang diunggah kosong.',
      });
    }

    if (items.length > 200) {
      return res.status(400).json({
        success: false,
        message: 'Maksimal 200 personil per sekali unggah.',
      });
    }

    let inserted = 0;
    let updated = 0;
    let skipped = 0;

    for (const raw of items) {
      const cleanNip = String(raw?.nip || '').replace(/\s+/g, '').trim();
      const cleanNama = String(raw?.nama_lengkap || raw?.nama || '').trim();
      if (!cleanNip || !cleanNama) {
        skipped += 1;
        continue;
      }

      const jabStruktural = String(raw?.jabatan_struktural || '').trim();
      const jabKegiatan = String(raw?.jabatan_kegiatan || '').trim();
      const cleanHp = String(raw?.no_handphone || raw?.whatsapp || '').replace(/\s+/g, '').trim();
      const rawPass = String(raw?.password || '').trim();

      const existing = await db.user.findUnique({ where: { nip: cleanNip } });
      if (existing) {
        const updatePayload = {
          nama_lengkap: cleanNama,
          jabatan_struktural: jabStruktural || existing.jabatan_struktural,
          jabatan_kegiatan: jabKegiatan || existing.jabatan_kegiatan,
          no_handphone: cleanHp || existing.no_handphone,
        };
        if (rawPass) {
          updatePayload.password = await bcrypt.hash(rawPass, 10);
          updatePayload.is_activated = true;
        }
        await db.user.update({
          where: { nip: cleanNip },
          data: updatePayload,
        });
        updated += 1;
      } else {
        const hasPassword = rawPass.length > 0;
        const hashedPassword = hasPassword ? await bcrypt.hash(rawPass, 10) : null;
        await db.user.create({
          data: {
            nip: cleanNip,
            nama_lengkap: cleanNama,
            jabatan_struktural: jabStruktural,
            jabatan_kegiatan: jabKegiatan,
            no_handphone: cleanHp,
            password: hashedPassword,
            is_activated: hasPassword,
          },
        });
        inserted += 1;
      }
    }

    return res.status(201).json({
      success: true,
      developer: 'Oultra29',
      message: `Import selesai: ${inserted} personil baru ditambahkan, ${updated} diperbarui, ${skipped} dilewati.`,
      summary: { inserted, updated, skipped },
    });
  } catch (err) {
    console.error('[Oultra29] Bulk Import Squad Error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

// POST: Tambah personil baru
router.post('/', verifyToken, authorizeTiers('ADMIN_KPA'), async (req, res) => {
  try {
    const {
      nip,
      nama_lengkap,
      jabatan_struktural,
      jabatan_kegiatan,
      no_handphone,
      whatsapp,
      password,
    } = req.body;

    if (!nip || !nama_lengkap) {
      return res.status(400).json({
        success: false,
        message: 'NIP dan Nama Lengkap wajib diisi.',
      });
    }

    const cleanNip = String(nip).trim();
    const existing = await db.user.findUnique({ where: { nip: cleanNip } });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'NIP sudah terdaftar dalam sistem.',
      });
    }

    const hasPassword = Boolean(password && String(password).trim().length > 0);
    const hashedPassword = hasPassword ? await bcrypt.hash(String(password).trim(), 10) : null;

    const newUser = await db.user.create({
      data: {
        nip: cleanNip,
        nama_lengkap: String(nama_lengkap).trim(),
        jabatan_struktural: jabatan_struktural || '',
        jabatan_kegiatan: jabatan_kegiatan || '',
        no_handphone: String(no_handphone || whatsapp || '').trim(),
        password: hashedPassword,
        is_activated: hasPassword,
      },
      select: publicUserSelect,
    });

    res.status(201).json({
      success: true,
      message: hasPassword
        ? 'Personil berhasil disimpan.'
        : 'Personil berhasil didaftarkan! Pegawai dapat mengaktifkan akunnya secara mandiri di halaman login.',
      developer: 'Oultra29',
      data: newUser,
    });
  } catch (err) {
    console.error('[Oultra29] Create Squad Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT: Update personil berdasarkan ID
router.put('/:id', verifyToken, authorizeTiers('ADMIN_KPA'), async (req, res) => {
  try {
    const { id } = req.params;
    const {
      nip,
      nama_lengkap,
      jabatan_struktural,
      jabatan_kegiatan,
      no_handphone,
      whatsapp,
      password,
    } = req.body;

    const updateData = {
      nip: nip ? String(nip).trim() : undefined,
      nama_lengkap: nama_lengkap ? String(nama_lengkap).trim() : undefined,
      jabatan_struktural,
      jabatan_kegiatan,
      no_handphone: no_handphone !== undefined ? no_handphone : whatsapp,
    };

    if (password && String(password).trim() !== '') {
      updateData.password = await bcrypt.hash(String(password).trim(), 10);
    }

    const updated = await db.user.update({
      where: { id: Number(id) },
      data: updateData,
      select: publicUserSelect,
    });

    res.json({
      success: true,
      message: 'Personil berhasil diperbarui.',
      developer: 'Oultra29',
      data: updated,
    });
  } catch (err) {
    console.error('[Oultra29] Update Squad Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE: Hapus personil berdasarkan ID
router.delete('/:id', verifyToken, authorizeTiers('ADMIN_KPA'), async (req, res) => {
  try {
    const { id } = req.params;
    await db.user.delete({ where: { id: Number(id) } });
    res.json({
      success: true,
      message: 'Personil berhasil dihapus.',
      developer: 'Oultra29',
    });
  } catch (err) {
    console.error('[Oultra29] Delete Squad Error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;



