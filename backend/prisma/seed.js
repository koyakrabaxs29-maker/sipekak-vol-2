/**
- Prisma Seed - Data Master Personil SDA Squad DPUPR Kab. Karimun
- Developer ID / Signature: Oultra29
 */
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
let bcrypt;
try {
  bcrypt = require('bcrypt');
} catch {
  bcrypt = require('bcryptjs');
}

async function main() {
  console.log('[Oultra29] Memulai seeding data personil SDA Squad ke Neon PostgreSQL...');

  const daftarPegawai = [
    {
      nip: '197211072006041011',
      nama_lengkap: 'Mohamad Almansa Fitra, S.T., M.M.',
      jabatan_struktural: 'Kepala Bidang Sumber Daya Air',
      jabatan_kegiatan: 'Kuasa Pengguna Anggaran (KPA)',
      no_handphone: '62811695409',
    },
    {
      nip: '198007292007011008',
      nama_lengkap: 'Heri Oultrasari',
      jabatan_struktural: 'Pengelola Teknis Kegiatan',
      jabatan_kegiatan: 'Administrator Sistem',
      no_handphone: '6282172187633',
    },
  ];

  for (const pegawai of daftarPegawai) {
    const defaultPassword = await bcrypt.hash('Karimun2026!', 10);

    const saved = await prisma.user.upsert({
      where: { nip: pegawai.nip },
      update: {
        nama_lengkap: pegawai.nama_lengkap,
        jabatan_struktural: pegawai.jabatan_struktural,
        jabatan_kegiatan: pegawai.jabatan_kegiatan,
        no_handphone: pegawai.no_handphone,
      },
      create: {
        nip: pegawai.nip,
        nama_lengkap: pegawai.nama_lengkap,
        jabatan_struktural: pegawai.jabatan_struktural,
        jabatan_kegiatan: pegawai.jabatan_kegiatan,
        no_handphone: pegawai.no_handphone,
        password: defaultPassword,
      },
    });

    console.log(`[Oultra29] Tersimpan: ${saved.nama_lengkap} (${saved.nip})`);
  }

  console.log('[Oultra29] Seeding data personil SDA Squad selesai!');
}

main()
  .catch((e) => {
    console.error('[Oultra29] Error saat seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
