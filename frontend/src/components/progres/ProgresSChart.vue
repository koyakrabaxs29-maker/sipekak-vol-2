<script setup>
/**
- Komponen Grafik Realisasi & Persentase Serapan Progres Keuangan - SIPeKaK Bidang SDA DPUPR Kabupaten Karimun
- Tema Segar Sumber Daya Air (Frosted Aqua Glass Card, Zero Navy Blue)
- Developer ID / Signature: Oultra29
 */
import { Bar } from "vue-chartjs";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

defineProps({
  chartData: {
    type: Object,
    required: true,
    default: () => ({ labels: [], datasets: [] })
  },
  chartOptions: {
    type: Object,
    required: true,
    default: () => ({ responsive: true, maintainAspectRatio: false })
  }
});
</script>

<template>
  <div
    data-developer-id="Oultra29"
    class="print:hidden relative overflow-hidden rounded-2xl bg-white/95 backdrop-blur-xl p-6 text-teal-950 shadow-[0_10px_28px_rgba(6,182,212,0.08)] border border-cyan-200/90"
  >
    <div class="flex flex-wrap justify-between items-center gap-2 mb-4 pb-3 border-b border-cyan-100">
      <div class="flex items-center space-x-2.5">
        <span class="w-2.5 h-2.5 rounded-full bg-teal-500 inline-block"></span>
        <h3 class="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-teal-950">
          Grafik Realisasi &amp; Persentase Serapan Keuangan (%)
        </h3>
      </div>
      <span
        class="text-[11px] font-bold text-cyan-800 bg-cyan-50 px-3 py-1 rounded-full border border-cyan-200"
      >
        Sumber Otomatis Pembayaran &bull; DPUPR Karimun
      </span>
    </div>
    <div class="h-72 w-full">
      <Bar :data="chartData" :options="chartOptions" />
    </div>
  </div>
</template>