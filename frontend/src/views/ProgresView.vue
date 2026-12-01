<script setup>
/**
- Halaman Monitoring Capaian Progres - SIPeKaK Bidang SDA DPUPR Kabupaten Karimun
- Tema Segar Sumber Daya Air (Full-Bleed & Aqua Kurva-S, Zero Navy Blue)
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

const fetchProgres = async () => {
  try {
    loading.value = true;
    errorMessage.value = "";
    const response = await fetch("https://sipekak-vol-2.vercel.app/api/progres", {
      headers: { "X-Developer": "Oultra29", ...(localStorage.getItem("token") ? { Authorization: `Bearer ${localStorage.getItem("token")}` } : {}) }
    });
    const result = await response.json();
    if (result?.success && Array.isArray(result.data)) {
      progresList.value = result.data;
    } else if (Array.isArray(result)) {
      progresList.value = result;
    } else {
      progresList.value = [];
      errorMessage.value = result?.message || "Gagal memuat data progres.";
    }
  } catch (err) {
    console.error("[Oultra29] Fetch Progres Error:", err);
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

    const statusItem = item.status || "Dalam Proses";
    const cocokStatus =
      activeStatusTab.value === "Semua" || statusItem === activeStatusTab.value;

    const minggu = Number(item.minggu_ke || 1);
    const minM =
      filterMingguAwal.value !== "" ? Number(filterMingguAwal.value) : null;
    const maxM =
      filterMingguAkhir.value !== "" ? Number(filterMingguAkhir.value) : null;
    const cocokMin = minM === null || Number.isNaN(minM) || minggu >= minM;
    const cocokMax = maxM === null || Number.isNaN(maxM) || minggu <= maxM;

    return cocokCari && cocokStatus && cocokMin && cocokMax;
  });
});

// Data Grafik Kurva-S (Realisasi vs Target - Palet Segar Sumber Daya Air)
const chartData = computed(() => {
  const sorted = [...filteredProgresList.value].sort(
    (a, b) => Number(a.minggu_ke || 0) - Number(b.minggu_ke || 0)
  );
  const labels = sorted.map((item, idx) =>
    item.minggu_ke ? `Minggu ${item.minggu_ke}` : `Data ${idx + 1}`
  );
  const targetValues = sorted.map((item, idx) => {
    const minggu = Number(item.minggu_ke) || idx + 1;
    return Number(Math.min((minggu / 12) * 100, 100).toFixed(1));
  });
  const realisasiValues = sorted.map((item) =>
    Number(item.realisasi_fisik ?? item.progres_fisik ?? 0)
  );

  return {
    labels,
    datasets: [
      {
        label: "Target Rencana (%)",
        data: targetValues,
        borderColor: "#d97706",
        backgroundColor: "rgba(217, 119, 6, 0.12)",
        borderDash: [6, 4],
        borderWidth: 2.5,
        pointRadius: 4,
        pointBackgroundColor: "#d97706",
        tension: 0.3,
        fill: false
      },
      {
        label: "Realisasi Fisik (%)",
        data: realisasiValues,
        borderColor: "#0d9488",
        backgroundColor: "rgba(20, 184, 166, 0.16)",
        borderWidth: 3,
        pointRadius: 5,
        pointBackgroundColor: "#0d9488",
        tension: 0.3,
        fill: true
      }
    ]
  };
});

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: "index", intersect: false },
  plugins: {
    legend: {
      labels: { color: "#134e4a", font: { size: 11, weight: "bold" } }
    },
    tooltip: {
      backgroundColor: "#ffffff",
      titleColor: "#0f766e",
      bodyColor: "#134e4a",
      borderColor: "#a5f3fc",
      borderWidth: 1
    }
  },
  scales: {
    x: {
      ticks: { color: "#115e59", font: { size: 10, weight: "600" } },
      grid: { color: "rgba(13, 148, 136, 0.08)" }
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
  router.push("/progres/tambah");
};

const handleEditProgres = (id) => {
  router.push(`/progres/edit/${id}`);
};

const handleHapusProgres = async (item) => {
  const label = item?.pekerjaan || item?.nama_kegiatan || "data progres ini";
  if (!confirm(`Hapus laporan progres "${label}"?`)) return;

  try {
    errorMessage.value = "";
    const response = await fetch(`https://sipekak-vol-2.vercel.app/api/progres/${item.id}`, {
      method: "DELETE",
      headers: { "X-Developer": "Oultra29", ...(localStorage.getItem("token") ? { Authorization: `Bearer ${localStorage.getItem("token")}` } : {}) }
    });
    const result = await response.json();
    if (result?.success || response.ok) {
      successMessage.value = "Laporan progres berhasil dihapus.";
      await fetchProgres();
    } else {
      errorMessage.value = result?.message || "Gagal menghapus laporan progres.";
    }
  } catch (err) {
    console.error("[Oultra29] Delete Progres Error:", err);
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
