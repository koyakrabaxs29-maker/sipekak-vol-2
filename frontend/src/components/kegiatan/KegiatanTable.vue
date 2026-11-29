<script setup>
/**
- Komponen Tabel Rekapitulasi Kegiatan SDA (Full-Bleed Kiri ke Kanan)
- Tema Segar Sumber Daya Air (Zero Navy Blue)
- Developer ID / Signature: Oultra29
 */
defineProps({
  title: { type: String, required: true },
  badgeColor: { type: String, default: 'teal' },
  dataList: { type: Array, default: () => [] },
  tahun: { type: Number, required: true }
});

defineEmits(['edit', 'delete']);

const formatRupiah = (val) => {
  if (!val) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(val);
};

const formatDate = (dateStr) => {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
};
</script>

<template>
  <section
    data-developer-id="Oultra29"
    class="sda-full-bleed bg-white/95 backdrop-blur-xl text-teal-950 border-y border-cyan-200/90 shadow-[0_10px_30px_rgba(6,182,212,0.08)]"
  >
    <!-- Header Tabel per Kategori/Sumber Dana -->
    <div class="bg-gradient-to-r from-teal-50/95 via-cyan-50/95 to-sky-50/95 border-b border-cyan-200/80">
      <div class="sda-inner py-4 flex flex-wrap justify-between items-center gap-3">
        <div class="flex items-center space-x-2.5">
          <div class="w-2.5 h-2.5 rounded-full bg-teal-500"></div>
          <h3 class="text-xs sm:text-sm font-extrabold text-teal-950 tracking-wide uppercase">
            {{ title }} &mdash; Tahun Anggaran {{ tahun }}
          </h3>
        </div>
        <span class="text-xs font-mono font-extrabold bg-cyan-600/10 text-cyan-800 px-3 py-1 rounded-full border border-cyan-500/30">
          Total: {{ dataList.length }} Paket
        </span>
      </div>
    </div>

    <!-- Kontainer Tabel -->
    <div class="sda-inner py-2">
      <div class="overflow-x-auto w-full">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-cyan-50/60 border-b-2 border-cyan-200/80 text-[11px] font-extrabold text-teal-900 uppercase tracking-wider">
              <th class="px-5 py-4 text-center w-14">No</th>
              <th class="px-5 py-4 min-w-[260px]">Pekerjaan / Paket</th>
              <th class="px-5 py-4 min-w-[200px]">Penyedia Jasa</th>
              <th class="px-5 py-4 min-w-[160px] whitespace-nowrap text-right">Nilai Kontrak</th>
              <th class="px-5 py-4 text-center whitespace-nowrap">Tgl Kontrak</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-cyan-100 text-xs sm:text-sm font-medium text-teal-950">
            <tr v-if="dataList.length === 0">
              <td colspan="5" class="px-6 py-12 text-center text-teal-700/75 italic">
                Belum ada data paket kegiatan tersimpan pada kategori ini. Silakan klik tombol "+ Tambah Kegiatan" di atas.
              </td>
            </tr>
            <tr v-else v-for="(item, index) in dataList" :key="item.id || index" class="hover:bg-cyan-50/50 transition duration-150">
              <td class="px-5 py-4 text-center">
                <span class="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-teal-50 border border-teal-200/80 text-teal-800 text-xs font-extrabold">
                  {{ index + 1 }}
                </span>
              </td>
              <td class="px-5 py-4 font-bold text-teal-950">
                {{ item.pekerjaan || item.nama_kegiatan || "-" }}
                <div v-if="item.keterangan" class="text-[11px] font-normal text-teal-700/80 mt-0.5">
                  {{ item.keterangan }}
                </div>
              </td>
              <td class="px-5 py-4 text-teal-800">
                {{ item.penyedia_jasa || "-" }}
              </td>
              <td class="px-5 py-4 font-mono font-extrabold text-amber-700 whitespace-nowrap text-right">
                {{ formatRupiah(item.nilai_kontrak || item.anggaran) }}
              </td>
              <td class="px-5 py-4 text-center font-mono text-xs text-teal-800 whitespace-nowrap">
                {{ formatDate(item.tanggal_kontrak) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>
