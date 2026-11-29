<script setup>
/**
- Komponen Pratinjau Langsung Form Progres - SIPeKaK Bidang SDA DPUPR Kabupaten Karimun
- Tema Segar Sumber Daya Air (Frosted Aqua Glass Card, Zero Navy Blue)
- Developer ID / Signature: Oultra29
 */
defineProps({
  form: { type: Object, required: true, default: () => ({}) },
  targetRencanaFisik: { type: Number, required: true, default: 0 },
  nilaiDeviasi: { type: Number, required: true, default: 0 }
});
</script>

<template>
  <div
    data-developer-id="Oultra29"
    class="bg-white/95 backdrop-blur-xl p-6 rounded-2xl shadow-[0_12px_32px_rgba(6,182,212,0.08)] border border-cyan-200/90 space-y-5 sticky top-6"
  >
    <div class="border-b border-cyan-100 pb-3 flex items-center gap-2">
      <span class="w-2 h-2 rounded-full bg-teal-500"></span>
      <h4 class="text-xs font-extrabold uppercase tracking-wider text-teal-900">
        Pratinjau Laporan Progres
      </h4>
    </div>

    <div class="space-y-4 bg-cyan-50/40 p-5 rounded-2xl border border-cyan-200/80">
      <div>
        <span class="text-[10px] uppercase font-bold text-teal-700/75">
          Nama Pekerjaan
        </span>
        <h4 class="text-sm font-extrabold text-teal-950 mt-0.5 leading-snug">
          {{ form?.pekerjaan || "Belum diisi..." }}
        </h4>
      </div>

      <div class="grid grid-cols-2 gap-3 text-xs">
        <div>
          <span class="text-[10px] uppercase font-bold text-teal-700/75">
            Minggu Ke-
          </span>
          <p class="font-mono font-extrabold text-amber-700 mt-0.5">
            Minggu {{ form?.minggu_ke || 1 }}
          </p>
        </div>
        <div>
          <span class="text-[10px] uppercase font-bold text-teal-700/75">
            Status
          </span>
          <p class="font-extrabold text-cyan-700 mt-0.5">
            {{ form?.status || "Dalam Proses" }}
          </p>
        </div>
      </div>

      <div>
        <div class="flex justify-between text-xs font-extrabold mb-1.5">
          <span class="text-teal-900">Realisasi Fisik</span>
          <span class="font-mono text-emerald-700">
            {{ Number(form?.realisasi_fisik || 0).toFixed(1) }}%
          </span>
        </div>
        <div class="w-full bg-cyan-100 rounded-full h-2.5 overflow-hidden border border-cyan-200/70">
          <div
            class="bg-gradient-to-r from-teal-500 to-emerald-500 h-2.5 rounded-full transition-all duration-300"
            :style="{ width: `${Math.min(Math.max(Number(form?.realisasi_fisik || 0), 0), 100)}%` }"
          ></div>
        </div>
        <p class="text-[11px] text-teal-800 mt-2 font-mono font-semibold">
          Target: {{ targetRencanaFisik }}% &bull; Deviasi:
          <span :class="nilaiDeviasi >= 0 ? 'text-emerald-700 font-bold' : 'text-rose-600 font-bold'">
            {{ nilaiDeviasi > 0 ? `+${nilaiDeviasi}%` : `${nilaiDeviasi}%` }}
          </span>
        </p>
      </div>

      <div>
        <span class="text-[10px] uppercase font-bold text-teal-700/75">
          Keterangan
        </span>
        <p class="text-xs text-teal-900 mt-1 bg-white p-3 rounded-xl border border-cyan-200/80 leading-relaxed">
          {{ form?.keterangan || "Belum ada catatan keterangan..." }}
        </p>
      </div>
    </div>
  </div>
</template>