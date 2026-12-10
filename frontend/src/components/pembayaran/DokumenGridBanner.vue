<!--
  Grid Pemilih 10 Dokumen Administrasi & Berita Acara - SIPeKaK SDA DPUPR Karimun
  Tema Segar Sumber Daya Air (Frosted Aqua Glass, Zero Navy Blue) - Compact & Uniform Grid
  Developer ID / Signature: Oultra29
-->
<script setup>
defineProps({
  dokumenList: {
    type: Array,
    default: () => [],
  },
  activeDocId: {
    type: [String, Number],
    default: "",
  },
});

const emit = defineEmits(["update:activeDocId"]);

const isAktif = (doc, activeId) => {
  return String(doc?.id ?? "") === String(activeId ?? "");
};
</script>

<template>
  <div
    data-developer-id="Oultra29"
    class="w-full grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-5 gap-2"
  >
    <button
      v-for="(doc, index) in dokumenList"
      :key="doc.id ?? index"
      type="button"
      @click="emit('update:activeDocId', doc.id)"
      :aria-pressed="isAktif(doc, activeDocId)"
      :title="`${doc.title || doc.nama || doc.id}${doc.description ? ' — ' + doc.description : ''}`"
      :class="[
        'group relative flex flex-col justify-between gap-1.5 text-left rounded-xl px-2.5 py-2 border transition-all duration-200 cursor-pointer min-h-[62px] w-full overflow-hidden',
        isAktif(doc, activeDocId)
          ? 'bg-white text-teal-950 border-amber-300 ring-2 ring-amber-300/75 shadow-[0_6px_14px_rgba(13,148,136,0.25)]'
          : 'bg-white/15 hover:bg-white/25 text-white border-white/25 hover:border-white/50 backdrop-blur-md',
      ]"
    >
      <div class="flex items-center justify-between gap-1.5 w-full">
        <span
          :class="[
            'px-1.5 py-0.5 rounded text-[9px] font-mono font-medium uppercase tracking-normal truncate',
            isAktif(doc, activeDocId)
              ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white'
              : 'bg-teal-900/35 text-cyan-100 border border-white/20',
          ]"
        >
          {{ String(index + 1).padStart(2, "0") }} &bull; {{ doc.kode || doc.id }}
        </span>

        <span
          v-if="doc.kondisional"
          :class="[
            'px-1.5 py-0.5 rounded text-[8px] font-medium uppercase tracking-normal shrink-0',
            isAktif(doc, activeDocId)
              ? 'bg-amber-100 text-amber-800 border border-amber-300'
              : 'bg-amber-300/20 text-amber-200 border border-amber-200/40',
          ]"
        >
          Kondisional
        </span>
      </div>

      <div class="w-full min-w-0">
        <p
          :class="[
            'text-[11px] font-medium leading-snug truncate',
            isAktif(doc, activeDocId) ? 'text-teal-950' : 'text-white',
          ]"
        >
          {{ doc.title || doc.nama || doc.id }}
        </p>
      </div>
    </button>
  </div>
</template>