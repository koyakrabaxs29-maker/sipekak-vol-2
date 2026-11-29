/**
 * Composable State & Operasi Master DPA/RKA SIPD-RI
 * SIPeKaK Bidang SDA - Dinas Pekerjaan Umum dan Penataan Ruang Kabupaten Karimun
 * Developer ID / Signature: Oultra29
 */
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import { useRouter } from "vue-router";
import api from "../services/api";
import { normalizeDpaList } from "../utils/sipdDpaHelper";

export function useSipdDpa() {
  const router = useRouter();

  const loading = ref(true);
  const activeTab = ref("dpa");
  const filterTahun = ref(new Date().getFullYear());
  const filterStatusPaket = ref("SEMUA");
  const searchQuery = ref("");

  const dpaList = ref([]);
  const syncLogs = ref([]);

  const selectedDpaIds = ref([]);
  const isBulkDeletingDpa = ref(false);
  const activePaketMenuId = ref(null);

  const normalizedDpaRows = computed(() => normalizeDpaList(dpaList.value));

  const fetchAllData = async () => {
    loading.value = true;
    selectedDpaIds.value = [];
    activePaketMenuId.value = null;
    try {
      const [resDpa, resLogs] = await Promise.all([
        api.get(`/sipd/dpa?tahun=${filterTahun.value}`),
        api.get(`/sipd/logs?tahun=${filterTahun.value}`),
      ]);
      dpaList.value = Array.isArray(resDpa.data?.data) ? resDpa.data.data : [];
      syncLogs.value = Array.isArray(resLogs.data?.data)
        ? resLogs.data.data
        : [];
    } catch (err) {
      console.error("[Oultra29] Gagal memuat data SIPD:", err);
    } finally {
      loading.value = false;
    }
  };

  const filteredDpaList = computed(() => {
    const q = searchQuery.value.toLowerCase().trim();
    return normalizedDpaRows.value.filter((item) => {
      const hasPaket = (item.matched_kegiatan || []).length > 0;
      if (filterStatusPaket.value === "BELUM" && hasPaket) return false;
      if (filterStatusPaket.value === "SUDAH" && !hasPaket) return false;

      if (!q) return true;
      return (
        String(item.judul_pekerjaan || "")
          .toLowerCase()
          .includes(q) ||
        String(item.kode_kegiatan || "")
          .toLowerCase()
          .includes(q) ||
        String(item.nama_kegiatan || "")
          .toLowerCase()
          .includes(q) ||
        String(item.kode_sub_kegiatan || "")
          .toLowerCase()
          .includes(q) ||
        String(item.nama_sub_kegiatan || "")
          .toLowerCase()
          .includes(q) ||
        String(item.kode_rekening || "")
          .toLowerCase()
          .includes(q) ||
        String(item.uraian_rekening || "")
          .toLowerCase()
          .includes(q) ||
        String(item.sumber_dana || "")
          .toLowerCase()
          .includes(q)
      );
    });
  });

  const uniqueFilteredDpaIds = computed(() =>
    Array.from(new Set(filteredDpaList.value.map((d) => d.id))),
  );

  const isAllDpaSelected = computed(() => {
    return (
      uniqueFilteredDpaIds.value.length > 0 &&
      uniqueFilteredDpaIds.value.every((id) =>
        selectedDpaIds.value.includes(id),
      )
    );
  });

  const isDpaIndeterminate = computed(() => {
    const count = uniqueFilteredDpaIds.value.filter((id) =>
      selectedDpaIds.value.includes(id),
    ).length;
    return count > 0 && count < uniqueFilteredDpaIds.value.length;
  });

  const toggleSelectAllDpa = (e) => {
    if (e.target.checked) {
      selectedDpaIds.value = [...uniqueFilteredDpaIds.value];
    } else {
      selectedDpaIds.value = [];
    }
  };

  const togglePaketMenu = (id) => {
    activePaketMenuId.value = activePaketMenuId.value === id ? null : id;
  };

  const closeMenus = () => {
    activePaketMenuId.value = null;
  };

  const ringkasan = computed(() => {
    const subSet = new Set();
    let totalPagu = 0;
    let totalKontrak = 0;
    let totalPaket = 0;
    let paketTerkait = 0;

    normalizedDpaRows.value.forEach((item) => {
      if (item.kode_sub_kegiatan) subSet.add(item.kode_sub_kegiatan);
      totalPagu += Number(item.pagu_aktif_sesudah || 0);
      totalKontrak += Number(item.total_kontrak_paket || 0);
      const jml = (item.matched_kegiatan || []).length;
      totalPaket += jml;
      if (jml > 0) paketTerkait++;
    });

    const sisaPagu = Math.max(0, totalPagu - totalKontrak);
    const persenKontrak =
      totalPagu > 0 ? ((totalKontrak / totalPagu) * 100).toFixed(1) : "0.0";

    return {
      jumlahSubKegiatan: subSet.size,
      totalPagu,
      totalKontrak,
      sisaPagu,
      totalPaket,
      paketTerkait,
      persenKontrak,
    };
  });

  const buatPaketDariDpa = (dpaItem) => {
    router.push({
      path: "/kegiatan/tambah",
      query: {
        dpa_id: dpaItem.id,
        judul_pekerjaan: dpaItem.judul_pekerjaan,
        pagu: dpaItem.pagu_aktif_sesudah,
        kategori: dpaItem.auto_kategori,
        kode_rekening: dpaItem.kode_rekening,
        kode_kegiatan: dpaItem.kode_kegiatan,
        nama_kegiatan: dpaItem.nama_kegiatan,
        kode_sub_kegiatan: dpaItem.kode_sub_kegiatan,
        nama_sub_kegiatan: dpaItem.nama_sub_kegiatan,
        sumber_dana: dpaItem.sumber_dana,
      },
    });
  };

  const editPaketKegiatan = (kegId) => {
    router.push(`/kegiatan/edit/${kegId}`);
  };

  const hapusPaketKegiatan = async (keg) => {
    activePaketMenuId.value = null;
    const nama = keg.pekerjaan || keg.nama_kegiatan || "paket ini";
    if (!confirm(`Hapus paket kegiatan "${nama}"?`)) return;
    try {
      await api.delete(`/kegiatan/${keg.id}`);
      fetchAllData();
    } catch (err) {
      alert(
        "Gagal menghapus paket kegiatan: " +
          (err.response?.data?.message || err.message),
      );
    }
  };

  const hapusItemDpa = async (item) => {
    if (
      !confirm(
        `Hapus rincian paket "[ - ] ${item.judul_pekerjaan}" (${item.kode_rekening}) dari master DPA?`,
      )
    ) {
      return;
    }
    try {
      await api.delete(`/sipd/dpa/${item.id}`);
      fetchAllData();
    } catch (err) {
      alert(
        "Gagal menghapus rincian DPA: " +
          (err.response?.data?.message || err.message),
      );
    }
  };

  const handleBulkDeleteDpa = async () => {
    if (selectedDpaIds.value.length === 0) return;
    if (
      !confirm(
        `Hapus ${selectedDpaIds.value.length} rincian DPA/RKA yang dipilih secara permanen?`,
      )
    ) {
      return;
    }

    isBulkDeletingDpa.value = true;
    try {
      await Promise.all(
        selectedDpaIds.value.map((id) => api.delete(`/sipd/dpa/${id}`)),
      );
      selectedDpaIds.value = [];
      await fetchAllData();
    } catch (err) {
      alert(
        "Gagal menghapus rincian DPA terpilih: " +
          (err.response?.data?.message || err.message),
      );
    } finally {
      isBulkDeletingDpa.value = false;
    }
  };

  const handleImportedDpa = (payload) => {
    if (payload?.tahun) {
      filterTahun.value = Number(payload.tahun);
    }
    fetchAllData();
  };

  onMounted(() => {
    fetchAllData();
    window.addEventListener("click", closeMenus);
  });

  onBeforeUnmount(() => {
    window.removeEventListener("click", closeMenus);
  });

  return {
    loading,
    activeTab,
    filterTahun,
    filterStatusPaket,
    searchQuery,
    syncLogs,
    selectedDpaIds,
    isBulkDeletingDpa,
    activePaketMenuId,
    normalizedDpaRows,
    filteredDpaList,
    isAllDpaSelected,
    isDpaIndeterminate,
    ringkasan,
    fetchAllData,
    toggleSelectAllDpa,
    togglePaketMenu,
    closeMenus,
    buatPaketDariDpa,
    editPaketKegiatan,
    hapusPaketKegiatan,
    hapusItemDpa,
    handleBulkDeleteDpa,
    handleImportedDpa,
  };
}