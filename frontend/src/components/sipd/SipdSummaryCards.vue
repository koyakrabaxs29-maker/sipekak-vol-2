<!--
  Kartu Ringkasan Anggaran DPA Bidang SDA
  SIPeKaK Bidang SDA - DPUPR Kabupaten Karimun
  Developer ID / Signature: Oultra29
-->
<script setup>
import { formatRupiahSipd } from "../../utils/sipdDpaHelper";

defineProps({
  tahun: { type: Number, required: true },
  totalRowsCount: { type: Number, required: true },
  ringkasan: { type: Object, required: true },
});
</script>

<template>
  <div data-developer-id="Oultra29" class="sda-inner">
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div
        class="rounded-2xl bg-white/95 border border-amber-200/90 p-5 shadow-[0_8px_24px_rgba(13,148,136,0.06)] backdrop-blur-xl"
      >
        <p
          class="text-[11px] font-extrabold uppercase tracking-wider text-teal-800/80"
        >
          Total Pagu DPA ({{ tahun }})
        </p>
        <p
          class="text-lg sm:text-xl font-mono font-extrabold text-amber-700 mt-1.5"
        >
          {{ formatRupiahSipd(ringkasan.totalPagu) }}
        </p>
        <p class="text-[11px] text-teal-700/80 mt-1 font-medium">
          {{ ringkasan.jumlahSubKegiatan }} Sub Kegiatan &bull;
          {{ totalRowsCount }} Paket [ - ]
        </p>
      </div>

      <div
        class="rounded-2xl bg-white/95 border border-cyan-200/90 p-5 shadow-[0_8px_24px_rgba(13,148,136,0.06)] backdrop-blur-xl"
      >
        <p
          class="text-[11px] font-extrabold uppercase tracking-wider text-teal-800/80"
        >
          Total Nilai Kontrak
        </p>
        <p
          class="text-lg sm:text-xl font-mono font-extrabold text-cyan-700 mt-1.5"
        >
          {{ formatRupiahSipd(ringkasan.totalKontrak) }}
        </p>
        <p class="text-[11px] text-teal-700/80 mt-1 font-medium">
          {{ ringkasan.totalPaket }} Kontrak Kegiatan Terdaftar
        </p>
      </div>

      <div
        class="rounded-2xl bg-white/95 border border-emerald-200/90 p-5 shadow-[0_8px_24px_rgba(13,148,136,0.06)] backdrop-blur-xl"
      >
        <p
          class="text-[11px] font-extrabold uppercase tracking-wider text-teal-800/80"
        >
          Sisa Pagu
        </p>
        <p
          class="text-lg sm:text-xl font-mono font-extrabold text-emerald-700 mt-1.5"
        >
          {{ formatRupiahSipd(ringkasan.sisaPagu) }}
        </p>
        <p class="text-[11px] text-teal-700/80 mt-1 font-medium">
          Serapan Kontrak: {{ ringkasan.persenKontrak }}%
        </p>
      </div>

      <div
        class="rounded-2xl bg-white/95 border border-sky-200/90 p-5 shadow-[0_8px_24px_rgba(13,148,136,0.06)] backdrop-blur-xl"
      >
        <p
          class="text-[11px] font-extrabold uppercase tracking-wider text-teal-800/80"
        >
          Status Tautan ke Kegiatan
        </p>
        <p class="text-lg sm:text-xl font-extrabold text-sky-800 mt-1.5">
          {{ ringkasan.paketTerkait }} / {{ totalRowsCount }} Paket
        </p>
        <p class="text-[11px] text-amber-700 font-semibold mt-1">
          {{ Math.max(0, totalRowsCount - ringkasan.paketTerkait) }}
          Paket belum dikirim ke Kegiatan
        </p>
      </div>
    </div>
  </div>
</template>