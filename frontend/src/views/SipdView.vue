<!--
  Halaman Integrasi SIPD RI (Master DPA/RKA, Import Excel/PDF & Export Pengantar SPP)
  Susunan 9 Kolom: No. | Kode Rekening | Kegiatan | Sub Kegiatan | Judul Pekerjaan [ - ] | Pagu Aktif DPA | Kontrak Terikat | Sisa Pagu | Aksi
  Tema Segar Sumber Daya Air (Full-Bleed Banner & Tabel, Zero Navy Blue)
  Bidang Sumber Daya Air - DPUPR Kabupaten Karimun
  Developer ID / Signature: Oultra29
-->
<script setup>
import { useRouter } from "vue-router";
import SipdExcelIntegrationPanel from "../components/sipd/SipdExcelIntegrationPanel.vue";
import SipdSummaryCards from "../components/sipd/SipdSummaryCards.vue";
import SipdDpaTable from "../components/sipd/SipdDpaTable.vue";
import SipdSyncLogsTable from "../components/sipd/SipdSyncLogsTable.vue";
import { useSipdDpa } from "../composables/useSipdDpa";

const router = useRouter();

const {
  loading,
  activeTab,
  filterTahun,
  filterStatusPaket,
  searchQuery,
  syncLogs,
  selectedDpaIds,
  isBulkDeletingDpa,
  activePaketMenuId,
  normalizedDpaRows,
  filteredDpaList,
  isAllDpaSelected,
  isDpaIndeterminate,
  ringkasan,
  fetchAllData,
  toggleSelectAllDpa,
  togglePaketMenu,
  closeMenus,
  buatPaketDariDpa,
  editPaketKegiatan,
  hapusPaketKegiatan,
  hapusItemDpa,
  handleBulkDeleteDpa,
  handleImportedDpa,
} = useSipdDpa();
</script>

<template>
  <div data-developer-id="Oultra29" class="w-full space-y-6 pt-[0.5cm] pb-12">
    <section
      class="sda-full-bleed print:hidden relative overflow-hidden bg-gradient-to-r from-teal-700 via-cyan-600 to-sky-600 text-white shadow-[0_12px_32px_rgba(13,148,136,0.22)] border-b border-cyan-300/40"
    >
      <div
        class="absolute inset-0 bg-gradient-to-r from-teal-800/88 via-cyan-700/82 to-sky-700/78 pointer-events-none"
      ></div>
      <div
        class="absolute -top-24 right-1/4 w-96 h-96 rounded-full bg-cyan-300/20 blur-3xl pointer-events-none"
      ></div>
      <div
        class="absolute -bottom-24 left-10 w-80 h-80 rounded-full bg-emerald-300/20 blur-3xl pointer-events-none"
      ></div>
      <span
        class="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent pointer-events-none"
      ></span>

      <div
        class="absolute right-6 -bottom-14 w-72 h-72 opacity-20 pointer-events-none"
      >
        <svg
          viewBox="0 0 200 200"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M100 20C100 20 40 100 40 140C40 173.137 66.8629 200 100 200C133.137 200 160 173.137 160 140C160 100 100 20 100 20"
            stroke="currentColor"
            stroke-width="8"
            class="text-amber-200"
          />
        </svg>
      </div>

      <div
        class="sda-inner relative z-10 min-h-[168px] py-7 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6"
      >
        <div class="flex items-start gap-4 max-w-3xl">
          <div class="space-y-2">
            <h2
              class="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight drop-shadow-sm"
            >
              Rekap DPA/RKA
            </h2>
            <p
              class="text-sm sm:text-base text-cyan-50/95 font-medium leading-relaxed"
            >
              Bidang Sumber Daya Air &bull; Dinas Pekerjaan Umum dan Penataan
              Ruang Kabupaten Karimun
            </p>
          </div>
        </div>

        <button
          type="button"
          @click="router.push('/kegiatan')"
          class="group relative overflow-hidden inline-flex items-center space-x-3 px-5 py-3 rounded-xl bg-gradient-to-r from-sky-600 via-cyan-600 to-teal-600 hover:from-sky-500 hover:via-cyan-500 hover:to-teal-500 text-white text-xs font-extrabold border border-cyan-300/60 shadow-[0_10px_25px_rgba(15,118,110,0.28)] transition-all duration-300 shrink-0 cursor-pointer active:scale-[0.97] tracking-wider uppercase"
        >
          <span>Daftar Kegiatan</span>
          <div
            class="w-6 h-6 rounded-lg bg-white/20 border border-white/35 text-white flex items-center justify-center transition-all duration-300 group-hover:translate-x-0.5 shadow-sm"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="w-3.5 h-3.5"
            >
              <path d="M5 12h14" />
              <path d="M12 5l7 7-7 7" />
            </svg>
          </div>
        </button>
      </div>
    </section>

    <div class="sda-inner">
      <SipdExcelIntegrationPanel @imported="handleImportedDpa" />
    </div>

    <SipdSummaryCards
      :tahun="filterTahun"
      :totalRowsCount="normalizedDpaRows.length"
      :ringkasan="ringkasan"
    />

    <section
      class="sda-full-bleed bg-white/95 backdrop-blur-xl border-y border-cyan-200/90 shadow-[0_10px_30px_rgba(6,182,212,0.08)]"
    >
      <div
        class="bg-gradient-to-r from-teal-50/95 via-cyan-50/95 to-sky-50/95 border-b border-cyan-200/80"
      >
        <div
          class="sda-inner py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              @click="activeTab = 'dpa'"
              :class="
                activeTab === 'dpa'
                  ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white font-extrabold shadow-xs border-teal-500'
                  : 'bg-white text-teal-800 hover:bg-cyan-50 border-cyan-200 font-bold'
              "
              class="px-4 py-2 rounded-xl text-xs border transition cursor-pointer"
            >
              Rincian DPA / RKA ({{ filteredDpaList.length }})
            </button>

            <button
              type="button"
              @click="activeTab = 'logs'"
              :class="
                activeTab === 'logs'
                  ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white font-extrabold shadow-xs border-teal-500'
                  : 'bg-white text-teal-800 hover:bg-cyan-50 border-cyan-200 font-bold'
              "
              class="px-4 py-2 rounded-xl text-xs border transition cursor-pointer"
            >
              Riwayat Import &amp; Sinkronisasi ({{ syncLogs.length }})
            </button>
          </div>

          <div
            v-if="activeTab === 'dpa'"
            class="flex flex-wrap items-center gap-2.5"
          >
            <select
              v-model="filterTahun"
              @change="fetchAllData"
              class="rounded-xl bg-white border border-cyan-200 px-3 py-2 text-xs font-extrabold text-teal-950 focus:border-teal-500 focus:outline-none shadow-xs"
            >
              <option :value="2026">TA 2026</option>
              <option :value="2025">TA 2025</option>
              <option :value="2027">TA 2027</option>
            </select>

            <select
              v-model="filterStatusPaket"
              class="rounded-xl bg-white border border-cyan-200 px-3 py-2 text-xs font-bold text-teal-900 focus:border-teal-500 focus:outline-none shadow-xs"
            >
              <option value="SEMUA">Semua Status Paket</option>
              <option value="BELUM">Belum Dipaketkan</option>
              <option value="SUDAH">Sudah Terkait Paket</option>
            </select>

            <input
              v-model="searchQuery"
              type="text"
              placeholder="Cari judul [ - ] / sub kegiatan / kode rekening..."
              class="w-full sm:w-72 rounded-xl bg-white border border-cyan-200 px-3.5 py-2 text-xs text-teal-950 placeholder-teal-600/50 focus:border-teal-500 focus:outline-none shadow-xs"
            />
          </div>
        </div>
      </div>

      <SipdDpaTable
        v-if="activeTab === 'dpa'"
        :loading="loading"
        :filteredDpaList="filteredDpaList"
        v-model:selectedDpaIds="selectedDpaIds"
        :isAllDpaSelected="isAllDpaSelected"
        :isDpaIndeterminate="isDpaIndeterminate"
        :isBulkDeletingDpa="isBulkDeletingDpa"
        :activePaketMenuId="activePaketMenuId"
        @toggle-select-all="toggleSelectAllDpa"
        @bulk-delete="handleBulkDeleteDpa"
        @toggle-paket-menu="togglePaketMenu"
        @close-menus="closeMenus"
        @buat-paket="buatPaketDariDpa"
        @edit-paket="editPaketKegiatan"
        @hapus-paket="hapusPaketKegiatan"
        @hapus-dpa="hapusItemDpa"
      />

      <SipdSyncLogsTable v-else :syncLogs="syncLogs" />
    </section>
  </div>
</template>
