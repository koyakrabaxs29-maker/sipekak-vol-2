<script setup>
/**
- Komponen Filter Bar Progres - SIPeKaK Bidang SDA DPUPR Kabupaten Karimun
- Tema Segar Sumber Daya Air (Frosted Aqua Card, Zero Navy Blue)
- Developer ID / Signature: Oultra29
 */
defineProps({
  searchQuery: { type: String, required: true, default: "" },
  activeStatusTab: { type: String, required: true, default: "Semua" },
  filterMingguAwal: { type: [String, Number], required: true, default: "" },
  filterMingguAkhir: { type: [String, Number], required: true, default: "" },
  totalCount: { type: Number, required: true, default: 0 }
});

const emit = defineEmits([
  "update:searchQuery",
  "update:activeStatusTab",
  "update:filterMingguAwal",
  "update:filterMingguAkhir",
  "reset"
]);
</script>

<template>
  <div
    data-developer-id="Oultra29"
    class="print:hidden rounded-2xl bg-white/95 backdrop-blur-xl p-5 border border-cyan-200/90 shadow-[0_8px_24px_rgba(6,182,212,0.08)] space-y-4 text-teal-950"
  >
    <!-- Status Tabs -->
    <div class="flex flex-wrap items-center gap-2 border-b border-cyan-100 pb-3.5">
      <span class="text-xs font-extrabold uppercase tracking-wider text-teal-800 mr-2">
        Status:
      </span>
      <button
        type="button"
        @click="emit('update:activeStatusTab', 'Semua')"
        :class="
          activeStatusTab === 'Semua'
            ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-xs border-teal-500'
            : 'bg-cyan-50/70 text-teal-800 hover:bg-cyan-100/80 border-cyan-200/80'
        "
        class="px-4 py-2 text-xs font-extrabold rounded-xl border transition cursor-pointer"
      >
        Semua ({{ totalCount }})
      </button>
      <button
        type="button"
        @click="emit('update:activeStatusTab', 'Dalam Proses')"
        :class="
          activeStatusTab === 'Dalam Proses'
            ? 'bg-gradient-to-r from-sky-600 to-cyan-600 text-white shadow-xs border-sky-500'
            : 'bg-cyan-50/70 text-teal-800 hover:bg-cyan-100/80 border-cyan-200/80'
        "
        class="px-4 py-2 text-xs font-extrabold rounded-xl border transition cursor-pointer"
      >
        Dalam Proses
      </button>
      <button
        type="button"
        @click="emit('update:activeStatusTab', 'Selesai')"
        :class="
          activeStatusTab === 'Selesai'
            ? 'bg-emerald-600 text-white shadow-xs border-emerald-500'
            : 'bg-cyan-50/70 text-teal-800 hover:bg-cyan-100/80 border-cyan-200/80'
        "
        class="px-4 py-2 text-xs font-extrabold rounded-xl border transition cursor-pointer"
      >
        Selesai (100%)
      </button>
      <button
        type="button"
        @click="emit('update:activeStatusTab', 'Terlambat')"
        :class="
          activeStatusTab === 'Terlambat'
            ? 'bg-rose-600 text-white shadow-xs border-rose-500'
            : 'bg-cyan-50/70 text-teal-800 hover:bg-cyan-100/80 border-cyan-200/80'
        "
        class="px-4 py-2 text-xs font-extrabold rounded-xl border transition cursor-pointer"
      >
        Terlambat
      </button>
    </div>

    <!-- Search & Range -->
    <div class="flex flex-col lg:flex-row items-center justify-between gap-4 pt-0.5">
      <div class="w-full lg:w-1/3 relative">
        <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-teal-600">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2.5"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </span>
        <input
          :value="searchQuery"
          @input="emit('update:searchQuery', $event.target.value)"
          type="text"
          placeholder="Cari nama paket / pekerjaan..."
          class="w-full bg-white border border-cyan-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-teal-950 placeholder-teal-600/45 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15 transition font-medium"
        />
      </div>

      <div class="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-end">
        <div class="flex items-center space-x-2">
          <span class="text-xs text-teal-800 font-bold">Minggu:</span>
          <input
            :value="filterMingguAwal"
            @input="emit('update:filterMingguAwal', $event.target.value)"
            type="number"
            min="1"
            placeholder="Min"
            class="w-20 bg-white border border-cyan-200 rounded-xl px-3 py-2 font-mono font-bold text-xs text-center text-amber-700 placeholder-teal-600/40 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15"
          />
        </div>

        <div class="flex items-center space-x-2">
          <span class="text-xs text-teal-800 font-bold">s/d</span>
          <input
            :value="filterMingguAkhir"
            @input="emit('update:filterMingguAkhir', $event.target.value)"
            type="number"
            min="1"
            placeholder="Max"
            class="w-20 bg-white border border-cyan-200 rounded-xl px-3 py-2 font-mono font-bold text-xs text-center text-amber-700 placeholder-teal-600/40 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15"
          />
        </div>

        <button
          type="button"
          @click="emit('reset')"
          class="px-4 py-2.5 bg-cyan-50/80 hover:bg-cyan-100 text-teal-900 text-xs font-extrabold rounded-xl border border-cyan-200 transition cursor-pointer active:scale-95"
        >
          Reset Filter
        </button>
      </div>
    </div>
  </div>
</template>