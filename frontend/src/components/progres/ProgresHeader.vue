<script setup>
/**
- Komponen Header Banner Monitoring Progres Keuangan SDA - SIPeKaK Bidang SDA DPUPR Kabupaten Karimun
- Tema Segar Sumber Daya Air (Full-Bleed Ocean Teal - Aqua Cyan, Zero Navy Blue)
- Developer ID / Signature: Oultra29
 */
import { useRouter } from "vue-router";

defineProps({
  onPrint: { type: Function, required: true },
  onTambah: { type: Function, required: true },
});

const router = useRouter();
const goToPembayaran = () => {
  router.push("/pembayaran");
};
</script>

<template>
  <section
    data-developer-id="Oultra29"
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
      <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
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
          <span
            class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-bold tracking-wider uppercase text-cyan-100"
          >
            Otomatis dari Data Pembayaran &bull; Progres Fisik Terpisah
          </span>
          <h2
            class="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight drop-shadow-sm"
          >
            Monitoring Progres Keuangan
          </h2>
          <p
            class="text-sm sm:text-base text-cyan-50/95 font-medium leading-relaxed"
          >
            Bidang Sumber Daya Air &bull; Dinas Pekerjaan Umum dan Penataan
            Ruang Kabupaten Karimun
          </p>
        </div>
      </div>

      <div class="relative z-10 flex flex-wrap items-center gap-3 shrink-0">
        <button
          type="button"
          @click="onPrint"
          title="Cetak Laporan Progres Keuangan"
          aria-label="Cetak Laporan Keuangan"
          class="group inline-flex items-center gap-2 px-3.5 py-3 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/30 text-white hover:text-amber-200 transition-all duration-300 cursor-pointer active:scale-95 focus:outline-none shadow-xs"
        >
          <svg
            class="w-5 h-5 transform group-hover:scale-110 transition-transform duration-300"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2.2"
              d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
            ></path>
          </svg>
          <span
            class="hidden md:inline text-xs font-extrabold uppercase tracking-wider"
          >
            Cetak
          </span>
        </button>

        <button
          type="button"
          @click="goToPembayaran"
          class="group relative overflow-hidden inline-flex items-center space-x-3 px-5 py-3 rounded-xl bg-gradient-to-r from-sky-600 via-cyan-600 to-teal-600 hover:from-sky-500 hover:via-cyan-500 hover:to-teal-500 text-white text-xs font-extrabold border border-cyan-300/60 shadow-[0_10px_25px_rgba(15,118,110,0.28)] transition-all duration-300 shrink-0 cursor-pointer active:scale-[0.97] tracking-wider uppercase"
        >
          <div
            class="w-6 h-6 rounded-lg bg-white/20 border border-white/35 text-white flex items-center justify-center transition-all duration-300 group-hover:rotate-90 shadow-sm"
          >
            <svg
              class="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.8"
                d="M12 4v16m8-8H4"
              ></path>
            </svg>
          </div>
          <span>Input Pembayaran</span>
        </button>
      </div>
    </div>
  </section>
</template>