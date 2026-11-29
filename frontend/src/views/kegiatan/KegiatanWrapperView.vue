<script setup>
/**
- Halaman Rekapitulasi Kegiatan SDA (Perencanaan, Pengawasan, Konstruksi)
- Tema Segar Sumber Daya Air (Full-Bleed Banner & Tab, Zero Navy Blue)
- Developer ID / Signature: Oultra29
 */
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import PerencanaanView from './PerencanaanView.vue';
import PengawasanView from './PengawasanView.vue';
import KonstruksiView from './KonstruksiView.vue';

const router = useRouter();
const activeTab = ref('perencanaan');
const selectedYear = ref(2026);
const yearOptions = Array.from({ length: 16 }, (_, i) => 2025 + i);

const navigateToTambah = () => {
  router.push('/kegiatan/tambah');
};
</script>

<template>
  <div data-developer-id="Oultra29" class="w-full space-y-6 pb-12">
    <!-- Banner Full-Bleed Kiri ke Kanan -->
    <section
      class="sda-full-bleed relative overflow-hidden bg-gradient-to-r from-teal-700 via-cyan-600 to-sky-600 text-white shadow-[0_12px_32px_rgba(13,148,136,0.22)] border-b border-cyan-300/40"
    >
      <div class="sda-inner py-7 sm:py-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span class="inline-block px-2.5 py-0.5 rounded-full bg-white/15 border border-white/30 text-[10px] font-extrabold uppercase tracking-widest text-cyan-100 mb-1.5">
            Rekapitulasi Paket Pekerjaan
          </span>
          <h2 class="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            Rekapitulasi Kegiatan
          </h2>
          <p class="text-xs sm:text-sm font-medium text-cyan-50/95 mt-0.5">
            Bidang Sumber Daya Air &bull; Dinas Pekerjaan Umum dan Penataan Ruang Kabupaten Karimun
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <div class="flex items-center space-x-2 bg-white/15 backdrop-blur-md px-3.5 py-2.5 rounded-xl border border-white/30">
            <label class="text-xs font-extrabold text-cyan-100 uppercase">Tahun Anggaran</label>
            <select v-model="selectedYear" class="text-sm font-extrabold text-white bg-transparent focus:outline-none cursor-pointer">
              <option v-for="y in yearOptions" :key="y" :value="y" class="text-teal-950">{{ y }}</option>
            </select>
          </div>

          <button
            @click="navigateToTambah"
            class="bg-white hover:bg-amber-50 text-teal-800 font-extrabold text-xs uppercase tracking-wider px-5 py-3 rounded-xl shadow-md transition border border-amber-200 flex items-center space-x-1.5 cursor-pointer"
          >
            <span>+ Tambah Kegiatan</span>
          </button>
        </div>
      </div>
    </section>

    <!-- Tab Sub-Menu -->
    <div class="sda-inner">
      <div class="flex flex-wrap gap-2 border-b border-cyan-200/80 pb-2">
        <button
          @click="activeTab = 'perencanaan'"
          :class="[
            activeTab === 'perencanaan'
              ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white font-extrabold border-teal-500 shadow-xs'
              : 'bg-white text-teal-800 hover:bg-cyan-50 border-cyan-200 font-bold',
            'px-5 py-2.5 text-xs sm:text-sm border rounded-xl transition cursor-pointer'
          ]"
        >
          Perencanaan
        </button>
        <button
          @click="activeTab = 'pengawasan'"
          :class="[
            activeTab === 'pengawasan'
              ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white font-extrabold border-teal-500 shadow-xs'
              : 'bg-white text-teal-800 hover:bg-cyan-50 border-cyan-200 font-bold',
            'px-5 py-2.5 text-xs sm:text-sm border rounded-xl transition cursor-pointer'
          ]"
        >
          Pengawasan
        </button>
        <button
          @click="activeTab = 'konstruksi'"
          :class="[
            activeTab === 'konstruksi'
              ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white font-extrabold border-teal-500 shadow-xs'
              : 'bg-white text-teal-800 hover:bg-cyan-50 border-cyan-200 font-bold',
            'px-5 py-2.5 text-xs sm:text-sm border rounded-xl transition cursor-pointer'
          ]"
        >
          Konstruksi
        </button>
      </div>
    </div>

    <!-- Tampilan Sub-View -->
    <PerencanaanView v-if="activeTab === 'perencanaan'" :tahun="Number(selectedYear)" />
    <PengawasanView v-else-if="activeTab === 'pengawasan'" :tahun="Number(selectedYear)" />
    <KonstruksiView v-else-if="activeTab === 'konstruksi'" :tahun="Number(selectedYear)" />
  </div>
</template>