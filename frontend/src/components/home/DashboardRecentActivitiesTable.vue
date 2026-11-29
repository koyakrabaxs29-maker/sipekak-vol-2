<!--
  Tabel Rekapitulasi Ringkas Kegiatan Full-Bleed - Dashboard Beranda SIPeKaK
  Bidang Sumber Daya Air - DPUPR Kabupaten Karimun
  Developer ID / Signature: Oultra29
-->
<script setup>
import {
  formatRupiahDashboard,
  getStatusBadgeClass,
} from "../../utils/dashboardHelper";

const props = defineProps({
  loading: { type: Boolean, default: true },
  recentActivities: { type: Array, required: true },
  selectedIds: { type: Array, default: () => [] },
  isAllSelected: { type: Boolean, default: false },
  isIndeterminate: { type: Boolean, default: false },
  isBulkDeleting: { type: Boolean, default: false },
  activeActionRowId: { type: [String, Number, null], default: null },
});

const emit = defineEmits([
  "update:selectedIds",
  "toggle-select-all",
  "bulk-delete",
  "toggle-action-menu",
  "close-action-menu",
  "edit",
  "delete",
]);

const toggleRowSelection = (id, checked) => {
  if (checked) {
    emit("update:selectedIds", Array.from(new Set([...props.selectedIds, id])));
  } else {
    emit(
      "update:selectedIds",
      props.selectedIds.filter((existingId) => existingId !== id),
    );
  }
};
</script>

<template>
  <section
    data-developer-id="Oultra29"
    class="sda-full-bleed bg-white/95 backdrop-blur-xl border-y border-cyan-200/90 shadow-[0_10px_30px_rgba(6,182,212,0.08)]"
  >
    <div
      class="bg-gradient-to-r from-teal-50/95 via-cyan-50/95 to-sky-50/95 border-b border-cyan-200/80"
    >
      <div
        class="sda-inner py-4 flex flex-wrap justify-between items-center gap-3"
      >
        <div class="flex items-center space-x-3">
          <div
            class="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-600 to-cyan-500 text-white flex items-center justify-center shrink-0 shadow-xs"
          >
            <svg
              class="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.2"
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
              />
            </svg>
          </div>
          <div>
            <h3
              class="text-base sm:text-lg font-extrabold text-teal-950 tracking-tight"
            >
              Rekapitulasi Ringkas Kegiatan
            </h3>
          </div>
        </div>

        <router-link
          to="/kegiatan"
          class="px-4 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 text-white text-xs font-extrabold shadow-xs transition duration-200"
        >
          Lihat Semua &rarr;
        </router-link>
      </div>
    </div>

    <div
      v-if="selectedIds.length > 0"
      class="bg-rose-50 border-b border-rose-200"
    >
      <div
        class="sda-inner py-3 flex flex-wrap items-center justify-between gap-3"
      >
        <div class="flex items-center gap-2.5 text-xs">
          <span
            class="px-2.5 py-1 rounded-lg bg-rose-100 border border-rose-300 font-extrabold text-rose-800"
          >
            {{ selectedIds.length }} Paket Dipilih
          </span>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="emit('update:selectedIds', [])"
            class="px-3 py-1.5 rounded-lg bg-white hover:bg-rose-100/70 text-rose-800 border border-rose-200 text-xs font-bold transition cursor-pointer"
          >
            Batal Pilih
          </button>
          <button
            type="button"
            :disabled="isBulkDeleting"
            @click="emit('bulk-delete')"
            class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold shadow-xs transition cursor-pointer"
          >
            <span>
              {{
                isBulkDeleting
                  ? "Menghapus..."
                  : `Hapus Terpilih (${selectedIds.length})`
              }}
            </span>
          </button>
        </div>
      </div>
    </div>

    <div class="sda-inner py-2">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr
              class="bg-cyan-50/60 border-b-2 border-cyan-200/80 text-[11px] font-extrabold text-teal-900 uppercase tracking-wider"
            >
              <th class="px-4 py-3.5 text-center w-11">
                <input
                  type="checkbox"
                  :checked="isAllSelected"
                  :indeterminate="isIndeterminate"
                  @change="emit('toggle-select-all', $event)"
                  title="Pilih Semua Kegiatan"
                  class="w-4 h-4 rounded border-teal-300 text-teal-600 focus:ring-teal-500 cursor-pointer"
                />
              </th>
              <th class="px-4 py-3.5 min-w-[230px]">Kegiatan / Sub Kegiatan</th>
              <th class="px-4 py-3.5 min-w-[250px]">Pekerjaan</th>
              <th class="px-4 py-3.5 text-right whitespace-nowrap">Pagu</th>
              <th class="px-4 py-3.5 text-center whitespace-nowrap">Fisik</th>
              <th class="px-4 py-3.5 text-center whitespace-nowrap">
                Keuangan
              </th>
              <th class="px-4 py-3.5 text-center whitespace-nowrap">Status</th>
              <th class="px-3 py-3.5 text-center w-11" title="Opsi">&#8942;</th>
            </tr>
          </thead>
          <tbody
            class="divide-y divide-cyan-100 text-xs sm:text-sm font-medium text-teal-950"
          >
            <tr v-if="loading">
              <td
                colspan="8"
                class="px-6 py-8 text-center text-teal-700/75 italic"
              >
                Mengintegrasikan dan memuat data kegiatan...
              </td>
            </tr>
            <tr v-else-if="recentActivities.length === 0">
              <td
                colspan="8"
                class="px-6 py-8 text-center text-teal-700/75 italic"
              >
                Belum ada data paket kegiatan yang tersimpan.
              </td>
            </tr>
            <tr
              v-else
              v-for="item in recentActivities"
              :key="item.id"
              :class="[
                selectedIds.includes(item.id)
                  ? 'bg-rose-50/80'
                  : 'hover:bg-cyan-50/50',
                'transition duration-150',
              ]"
            >
              <td class="px-4 py-4 text-center" @click.stop>
                <input
                  type="checkbox"
                  :checked="selectedIds.includes(item.id)"
                  @change="toggleRowSelection(item.id, $event.target.checked)"
                  class="w-4 h-4 rounded border-teal-300 text-teal-600 focus:ring-teal-500 cursor-pointer"
                />
              </td>

              

              

              <td
                class="px-4 py-4 text-right font-mono font-extrabold text-amber-700 whitespace-nowrap"
              >
                {{ formatRupiahDashboard(item.anggaran) }}
              </td>

              <td
                class="px-4 py-4 text-center font-extrabold text-emerald-700 font-mono whitespace-nowrap"
              >
                {{ item.fisik }}%
              </td>

              <td
                class="px-4 py-4 text-center font-extrabold text-sky-700 font-mono whitespace-nowrap"
              >
                {{ item.keuangan }}%
              </td>

              <td class="px-4 py-4 text-center whitespace-nowrap">
                <span
                  :class="getStatusBadgeClass(item.status)"
                  class="inline-flex items-center px-2.5 py-1 rounded-full border text-[11px] font-extrabold"
                >
                  {{ item.status }}
                </span>
              </td>

              
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>

