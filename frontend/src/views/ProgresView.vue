<script setup>
/**
- Halaman Monitoring Progres Keuangan (Otomatis dari Pembayaran) - SIPeKaK Bidang SDA DPUPR Kabupaten Karimun
- Tema Segar Sumber Daya Air (Full-Bleed & Aqua Keuangan, Zero Navy Blue)
- Developer ID / Signature: Oultra29
 */
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import ProgresHeader from "../components/progres/ProgresHeader.vue";
import ProgresFilterBar from "../components/progres/ProgresFilterBar.vue";
import ProgresSChart from "../components/progres/ProgresSChart.vue";
import ProgresPrintArea from "../components/progres/ProgresPrintArea.vue";

const router = useRouter();
const progresList = ref([]);
const loading = ref(true);
const errorMessage = ref("");
const successMessage = ref("");

// State Filter
const searchQuery = ref("");
const activeStatusTab = ref("Semua");
const filterMingguAwal = ref("");
const filterMingguAkhir = ref("");

const formatRupiah = (val) => {
  const num = Number(val) || 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(num);
};

const fetchProgres = async () => {
  try {
    loading.value = true;
    errorMessage.value = "";
    const response = await fetch("https://sipekak-vol-2.vercel.app/api/progres", {
      headers: {
        "X-Developer": "Oultra29",
        ...(localStorage.getItem("token")
          ? { Authorization: `Bearer ${localStorage.getItem("token")}` }
          : {})
      }
    });
    const result = await response.json();
    if (result?.success && Array.isArray(result.data)) {
      progresList.value = result.data;
    } else if (Array.isArray(result)) {
      progresList.value = result;
    } else {
      progresList.value = [];
      errorMessage.value = result?.message || "Gagal memuat data progres keuangan.";
    }
  } catch (err) {
    console.error("[Oultra29] Fetch Progres Keuangan Error:", err);
    errorMessage.value = "Terjadi kesalahan koneksi ke server.";
  } finally {
    loading.value = false;
  }
};

const handleResetFilter = () => {
  searchQuery.value = "";
  activeStatusTab.value = "Semua";
  filterMingguAwal.value = "";
  filterMingguAkhir.value = "";
};

const filteredProgresList = computed(() => {
  const list = Array.isArray(progresList.value) ? progresList.value : [];
  return list.filter((item) => {
    const nama = (item.pekerjaan || item.nama_kegiatan || "").toLowerCase();
    const cocokCari =
      !searchQuery.value.trim() ||
      nama.includes(searchQuery.value.trim().toLowerCase());

    const statusItem = item.status || "Dalam Proses Bayar";
    const cocokStatus =
      activeStatusTab.value === "Semua" || statusItem === activeStatusTab.value;

    const urutan = Number(item.minggu_ke || item.jumlah_transaksi || 1);
    const minM =
      filterMingguAwal.value !== "" ? Number(filterMingguAwal.value) : null;
    const maxM =
      filterMingguAkhir.value !== "" ? Number(filterMingguAkhir.value) : null;
    const cocokMin = minM === null || Number.isNaN(minM) || urutan >= minM;
    const cocokMax = maxM === null || Number.isNaN(maxM) || urutan <= maxM;

    return cocokCari && cocokStatus && cocokMin && cocokMax;
  });
});

const ringkasanKeuangan = computed(() => {
  const rows = filteredProgresList.value;
  const totalPagu = rows.reduce((s, r) => s + (Number(r.pagu_anggaran) || 0), 0);
  const totalRealisasi = rows.reduce((s, r) => s + (Number(r.realisasi_keuangan) || 0), 0);
  const totalSisa = Math.max(0, totalPagu - totalRealisasi);
  const rataSerapan =
    totalPagu > 0
      ? Number(Math.min((totalRealisasi / totalPagu) * 100, 100).toFixed(2))
      : 0;
  return { totalPagu, totalRealisasi, totalSisa, rataSerapan };
});

const chartData = computed(() => {
  const rows = filteredProgresList.value.slice(0, 12);
  const labels = rows.map((item, idx) => {
    const label = item.pekerjaan || item.nama_kegiatan || `Paket ${idx + 1}`;
    return label.length > 26 ? `${label.slice(0, 26)}...` : label;
  });
  const serapanValues = rows.map((item) =>
    Number(item.persentase_keuangan ?? 0)
  );

  return {
    labels,
    datasets: [
      {
        label: "Serapan Keuangan (%)",
        data: serapanValues,
        backgroundColor: "rgba(13, 148, 136, 0.72)",
        borderColor: "#0f766e",
        borderWidth: 1.5,
        borderRadius: 8
      }
    ]
  };
});

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      labels: { color: "#134e4a", font: { size: 11, weight: "bold" } }
    },
    tooltip: {
      backgroundColor: "#ffffff",
      titleColor: "#0f766e",
      bodyColor: "#134e4a",
      borderColor: "#a5f3fc",
      borderWidth: 1,
      callbacks: {
        label: (ctx) => `Serapan: ${Number(ctx.parsed.y || 0).toFixed(2)}%`
      }
    }
  },
  scales: {
    x: {
      ticks: { color: "#115e59", font: { size: 10, weight: "600" } },
      grid: { display: false }
    },
    y: {
      min: 0,
      max: 100,
      ticks: {
        color: "#115e59",
        font: { size: 10, weight: "600" },
        callback: (v) => `${v}%`
      },
      grid: { color: "rgba(13, 148, 136, 0.1)" }
    }
  }
}));

const handlePrint = () => {
  window.print();
};

const handleTambah = () => {
  router.push("/pembayaran");
};

const handleEditProgres = (id) => {
  router.push(`/progres/edit/${id}`);
};

const handleHapusProgres = async (item) => {
  const label = item?.pekerjaan || item?.nama_kegiatan || "data progres keuangan ini";
  if (!confirm(`Hapus catatan progres keuangan "${label}"?`)) return;

  try {
    errorMessage.value = "";
    const response = await fetch(`https://sipekak-vol-2.vercel.app/api/progres/${item.id}`, {
      method: "DELETE",
      headers: {
        "X-Developer": "Oultra29",
        ...(localStorage.getItem("token")
          ? { Authorization: `Bearer ${localStorage.getItem("token")}` }
          : {})
      }
    });
    const result = await response.json();
    if (result?.success || response.ok) {
      successMessage.value = "Catatan progres keuangan berhasil dihapus.";
      await fetchProgres();
    } else {
      errorMessage.value = result?.message || "Gagal menghapus catatan progres keuangan.";
    }
  } catch (err) {
    console.error("[Oultra29] Delete Progres Keuangan Error:", err);
    errorMessage.value = "Terjadi kesalahan saat menghapus data.";
  }
};

const formatDate = (dateString) => {
  if (!dateString) return "-";
  try {
    return new Date(dateString).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  } catch {
    return dateString;
  }
};

onMounted(() => {
  fetchProgres();
});
</script>

<template>
  <div data-developer-id="Oultra29" class="w-full space-y-6 pt-[0.5cm] pb-12">
    <ProgresHeader :onPrint="handlePrint" :onTambah="handleTambah" />

    <div
      v-if="successMessage || errorMessage"
      class="sda-inner print:hidden space-y-3"
    >
      <div
        v-if="successMessage"
        class="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold shadow-xs flex justify-between items-center"
      >
        <span>{{ successMessage }}</span>
        <button
          type="button"
          @click="successMessage = ''"
          class="font-bold text-emerald-900 cursor-pointer"
        >
          &times;
        </button>
      </div>
      <div
        v-if="errorMessage"
        class="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold shadow-xs flex justify-between items-center"
      >
        <span>{{ errorMessage }}</span>
        <button
          type="button"
          @click="errorMessage = ''"
          class="font-bold text-rose-900 cursor-pointer"
        >
          &times;
        </button>
      </div>
    </div>

    <div class="sda-inner print:hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="rounded-2xl bg-white/95 border border-cyan-200/90 p-4 shadow-xs">
        <span class="text-[10px] font-extrabold uppercase tracking-wider text-teal-700">Total Pagu Terpantau</span>
        <p class="mt-1 text-base sm:text-lg font-mono font-extrabold text-teal-950">
          {{ formatRupiah(ringkasanKeuangan.totalPagu) }}
        </p>
      </div>
      <div class="rounded-2xl bg-white/95 border border-cyan-200/90 p-4 shadow-xs">
        <span class="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">Realisasi Keuangan</span>
        <p class="mt-1 text-base sm:text-lg font-mono font-extrabold text-emerald-700">
          {{ formatRupiah(ringkasanKeuangan.totalRealisasi) }}
        </p>
      </div>
      <div class="rounded-2xl bg-white/95 border border-cyan-200/90 p-4 shadow-xs">
        <span class="text-[10px] font-extrabold uppercase tracking-wider text-cyan-800">Persentase Serapan</span>
        <p class="mt-1 text-base sm:text-lg font-mono font-extrabold text-cyan-800">
          {{ ringkasanKeuangan.rataSerapan.toFixed(2) }}%
        </p>
      </div>
      <div class="rounded-2xl bg-white/95 border border-cyan-200/90 p-4 shadow-xs">
        <span class="text-[10px] font-extrabold uppercase tracking-wider text-amber-700">Sisa Anggaran</span>
        <p class="mt-1 text-base sm:text-lg font-mono font-extrabold text-amber-700">
          {{ formatRupiah(ringkasanKeuangan.totalSisa) }}
        </p>
      </div>
    </div>

    <div class="sda-inner">
      <ProgresFilterBar
        v-model:searchQuery="searchQuery"
        v-model:activeStatusTab="activeStatusTab"
        v-model:filterMingguAwal="filterMingguAwal"
        v-model:filterMingguAkhir="filterMingguAkhir"
        :totalCount="progresList.length"
        @reset="handleResetFilter"
      />
    </div>

    <div class="sda-inner">
      <ProgresSChart :chartData="chartData" :chartOptions="chartOptions" />
    </div>

    <ProgresPrintArea
      :loading="loading"
      :filteredProgresList="filteredProgresList"
      :formatDate="formatDate"
      :handleEditProgres="handleEditProgres"
      :handleHapusProgres="handleHapusProgres"
    />
  </div>
</template>