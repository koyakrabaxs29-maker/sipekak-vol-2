<script setup>
/**
- Wrapper Rekapitulasi Kegiatan SDA - DPUPR Kabupaten Karimun
- Tema Segar Sumber Daya Air (Full-Bleed Banner & Segmented Tabs, Zero Navy Blue)
- Developer ID / Signature: Oultra29
 */
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";

const route = useRoute();
const router = useRouter();

const activeTab = computed(() => {
  if (route.path.includes("/kegiatan/pengawasan")) return "pengawasan";
  if (route.path.includes("/kegiatan/konstruksi")) return "konstruksi";
  return "perencanaan";
});

const navigateTab = (tab) => {
  if (tab === "perencanaan") router.push("/kegiatan");
  if (tab === "pengawasan") router.push("/kegiatan/pengawasan");
  if (tab === "konstruksi") router.push("/kegiatan/konstruksi");
};

const handleTambahKegiatan = () => {
  router.push("/sipd");
};
</script>

<template>
  <div data-developer-id="Oultra29" class="w-full space-y-6 pt-[0.5cm] pb-12">
    <!-- Banner Utama -->
    <section
      class="sda-full-bleed print:hidden relative overflow-hidden bg-gradient-to-r from-teal-700 via-cyan-600 to-sky-600 text-white shadow-[0_12px_32px_rgba(13,148,136,0.22)] border-b border-cyan-300/40"
    >
      <!-- Overlay Gradien Air Segar -->
      <div
        class="absolute inset-0 bg-gradient-to-r from-teal-800/88 via-cyan-700/82 to-sky-700/78 pointer-events-none"
      ></div>

      <!-- Pendar Cahaya Aqua & Sunlit Gold -->
      <div
        class="absolute -top-24 right-1/4 w-96 h-96 rounded-full bg-cyan-300/20 blur-3xl pointer-events-none"
      ></div>
      <div
        class="absolute -bottom-24 left-10 w-80 h-80 rounded-full bg-emerald-300/20 blur-3xl pointer-events-none"
      ></div>

      <!-- Garis Sorot Glassmorphism Atas -->
      <span
        class="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent pointer-events-none"
      ></span>

      <!-- Dekorasi Grafis Tetesan Air Bidang SDA -->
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

      <!-- Konten -->
      <div
        class="sda-inner relative z-10 min-h-[168px] py-7 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6"
      >
        <div class="flex items-start gap-4 max-w-3xl">
          <div class="space-y-2">

            <h2
              class="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight drop-shadow-sm"
            >
              Rekapitulasi Kegiatan
            </h2>
            <p
              class="text-sm sm:text-base text-cyan-50/95 font-medium leading-relaxed"
            >
              Bidang Sumber Daya Air &bull; Dinas Pekerjaan Umum dan Penataan
              Ruang Kabupaten Karimun
            </p>
          </div>
        </div>

        <!-- Tombol Input Kegiatan -->
        <button
          type="button"
          @click="handleTambahKegiatan"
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
              />
            </svg>
          </div>

          <span>Input Kegiatan</span>
        </button>
      </div>
    </section>

    <!-- Navigasi Tab -->
    <div class="sda-inner">
      <div
        class="relative p-1.5 bg-white/95 backdrop-blur-xl rounded-2xl border border-cyan-200/90 shadow-[0_8px_24px_rgba(6,182,212,0.08)] flex flex-wrap sm:flex-nowrap gap-1.5"
      >
        <!-- Tab 1: Perencanaan -->
        <button
          type="button"
          @click="navigateTab('perencanaan')"
          :class="[
            'relative group flex-1 inline-flex items-center justify-center space-x-2.5 px-6 py-2.5 rounded-xl text-xs font-extrabold tracking-wide uppercase transition-all duration-300 cursor-pointer select-none active:scale-[0.98]',
            activeTab === 'perencanaan'
              ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white border border-teal-500 shadow-sm'
              : 'text-teal-800 hover:text-teal-950 hover:bg-cyan-50/80 border border-transparent',
          ]"
        >
          <div
            :class="[
              'w-6 h-6 rounded-lg flex items-center justify-center transition-transform duration-300 group-hover:scale-110',
              activeTab === 'perencanaan'
                ? 'bg-white/20 text-white border border-white/30'
                : 'bg-cyan-50 text-teal-700 border border-cyan-200',
            ]"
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
                stroke-width="2.2"
                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
              ></path>
            </svg>
          </div>
          <span>Perencanaan</span>
        </button>

        <!-- Tab 2: Pengawasan -->
        <button
          type="button"
          @click="navigateTab('pengawasan')"
          :class="[
            'relative group flex-1 inline-flex items-center justify-center space-x-2.5 px-6 py-2.5 rounded-xl text-xs font-extrabold tracking-wide uppercase transition-all duration-300 cursor-pointer select-none active:scale-[0.98]',
            activeTab === 'pengawasan'
              ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white border border-teal-500 shadow-sm'
              : 'text-teal-800 hover:text-teal-950 hover:bg-cyan-50/80 border border-transparent',
          ]"
        >
          <div
            :class="[
              'w-6 h-6 rounded-lg flex items-center justify-center transition-transform duration-300 group-hover:scale-110',
              activeTab === 'pengawasan'
                ? 'bg-white/20 text-white border border-white/30'
                : 'bg-cyan-50 text-teal-700 border border-cyan-200',
            ]"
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
                stroke-width="2.2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              ></path>
            </svg>
          </div>
          <span>Pengawasan</span>
        </button>

        <!-- Tab 3: Konstruksi -->
        <button
          type="button"
          @click="navigateTab('konstruksi')"
          :class="[
            'relative group flex-1 inline-flex items-center justify-center space-x-2.5 px-6 py-2.5 rounded-xl text-xs font-extrabold tracking-wide uppercase transition-all duration-300 cursor-pointer select-none active:scale-[0.98]',
            activeTab === 'konstruksi'
              ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white border border-teal-500 shadow-sm'
              : 'text-teal-800 hover:text-teal-950 hover:bg-cyan-50/80 border border-transparent',
          ]"
        >
          <div
            :class="[
              'w-6 h-6 rounded-lg flex items-center justify-center transition-transform duration-300 group-hover:scale-110',
              activeTab === 'konstruksi'
                ? 'bg-white/20 text-white border border-white/30'
                : 'bg-cyan-50 text-teal-700 border border-cyan-200',
            ]"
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
                stroke-width="2.2"
                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
              ></path>
            </svg>
          </div>
          <span>Konstruksi</span>
        </button>
      </div>
    </div>

    <!-- Render Sub-View -->
    <router-view />
  </div>
</template>

