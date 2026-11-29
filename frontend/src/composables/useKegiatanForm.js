/**
 * Composable Manajemen Form Input & Edit Kegiatan SDA
 * SIPeKaK Bidang SDA - Dinas Pekerjaan Umum dan Penataan Ruang Kabupaten Karimun
 * Developer ID / Signature: Oultra29
 */
import { ref, computed, onMounted } from "vue";
import { useRouter, useRoute } from "vue-router";
import api from "../services/api";
import {
  parseJsonSafe,
  cleanJudulPaket,
  parseNominalInput,
  normalizeKategoriOption,
  hitungTanggalSelesai,
  createInitialKegiatanForm,
  mapDetailToKegiatanForm,
} from "../utils/kegiatanFormHelper";

export function useKegiatanForm() {
  const router = useRouter();
  const route = useRoute();

  const saving = ref(false);
  const errorMessage = ref("");
  const squadList = ref([]);
  const dpaList = ref([]);
  const selectedPaketTitle = ref("");
  const form = ref(createInitialKegiatanForm());

  const isEdit = computed(() => !!route.params.id);

  const selectedDpa = computed(() => {
    if (!form.value.sipd_dpa_id) return null;
    return (
      dpaList.value.find(
        (d) => Number(d.id) === Number(form.value.sipd_dpa_id),
      ) || null
    );
  });

  const paketOptionsDpa = computed(() => {
    if (!selectedDpa.value) return [];
    const raw = parseJsonSafe(selectedDpa.value.raw_sipd_data);
    const list = Array.isArray(raw.paket_list) ? raw.paket_list : [];
    return list
      .map((p) => ({
        judul: cleanJudulPaket(p.judul_pekerjaan || p.pekerjaan || ""),
        pagu: Number(p.pagu_sesudah ?? p.pagu_anggaran ?? 0),
        kategori: p.kategori || "Konstruksi",
      }))
      .filter((p) => Boolean(p.judul));
  });

  const paguAktifPaket = computed(() => {
    if (Number(form.value.pagu_anggaran || 0) > 0) {
      return Number(form.value.pagu_anggaran);
    }
    return Number(selectedDpa.value?.pagu_aktif || 0);
  });

  const kontrakPaketLain = computed(() => {
    if (!selectedDpa.value) return 0;
    const currentId = isEdit.value ? Number(route.params.id) : null;
    const judulAktif = cleanJudulPaket(form.value.nama_pekerjaan).toLowerCase();

    if (paketOptionsDpa.value.length > 1 && judulAktif) {
      return (selectedDpa.value.kegiatan || [])
        .filter(
          (k) =>
            Number(k.id) !== currentId &&
            cleanJudulPaket(k.pekerjaan || "").toLowerCase() === judulAktif,
        )
        .reduce(
          (acc, k) => acc + Number(k.nilai_addendum ?? k.nilai_kontrak ?? 0),
          0,
        );
    }

    return (selectedDpa.value.kegiatan || [])
      .filter((k) => Number(k.id) !== currentId)
      .reduce(
        (acc, k) => acc + Number(k.nilai_addendum ?? k.nilai_kontrak ?? 0),
        0,
      );
  });

  const sisaPaguTersedia = computed(() => {
    if (!selectedDpa.value) return 0;
    const pagu = paguAktifPaket.value;
    const inputKontrak = parseNominalInput(form.value.nilai_kontrak);
    return pagu - kontrakPaketLain.value - inputKontrak;
  });

  const tanggalSelesai = computed(() =>
    hitungTanggalSelesai(form.value.tanggal_spk, form.value.jangka_waktu),
  );

  const handlePilihPaketStrip = () => {
    const found = paketOptionsDpa.value.find(
      (p) => p.judul === selectedPaketTitle.value,
    );
    if (!found) return;
    form.value.nama_pekerjaan = found.judul;
    form.value.pagu_anggaran = Number(found.pagu || 0);
    form.value.kategori = normalizeKategoriOption(found.kategori);
  };

  const handlePilihDpa = (preserveExplicitQuery = false) => {
    const dpa = selectedDpa.value;
    if (!dpa) return;

    form.value.nomor_dpa = dpa.nomor_dpa || "";
    form.value.kode_program = dpa.kode_program || "";
    form.value.nama_program = dpa.nama_program || "";
    form.value.kode_kegiatan = dpa.kode_kegiatan || "";
    form.value.nama_kegiatan_dpa = dpa.nama_kegiatan || "";
    form.value.kode_sub_kegiatan = dpa.kode_sub_kegiatan || "";
    form.value.nama_sub_kegiatan = dpa.nama_sub_kegiatan || "";
    form.value.kode_rekening = dpa.kode_rekening || "";
    form.value.uraian_rekening = dpa.uraian_rekening || "";
    form.value.nama_kegiatan = dpa.nama_sub_kegiatan || dpa.nama_kegiatan || "";
    form.value.sub_kegiatan = dpa.nama_sub_kegiatan || "";

    if (dpa.sumber_dana) {
      form.value.sumber_dana = dpa.sumber_dana;
    }
    if (dpa.tahun_anggaran) {
      form.value.tahun_anggaran = String(dpa.tahun_anggaran);
    }

    if (preserveExplicitQuery && form.value.nama_pekerjaan) {
      selectedPaketTitle.value = cleanJudulPaket(form.value.nama_pekerjaan);
      return;
    }

    if (paketOptionsDpa.value.length === 1) {
      const satuPaket = paketOptionsDpa.value[0];
      selectedPaketTitle.value = satuPaket.judul;
      form.value.nama_pekerjaan = satuPaket.judul;
      form.value.pagu_anggaran = Number(satuPaket.pagu || dpa.pagu_aktif || 0);
      form.value.kategori = normalizeKategoriOption(satuPaket.kategori);
    } else {
      selectedPaketTitle.value = "";
      form.value.pagu_anggaran = Number(dpa.pagu_aktif || 0);
      if (!form.value.nama_pekerjaan) {
        form.value.nama_pekerjaan =
          dpa.uraian_rekening || dpa.nama_sub_kegiatan || "";
      }
    }
  };

  const fetchDpaList = async () => {
    try {
      const res = await api.get("/sipd/dpa");
      dpaList.value = Array.isArray(res.data?.data) ? res.data.data : [];
    } catch (err) {
      console.warn("[Oultra29] Daftar DPA SIPD belum tersedia:", err.message);
    }
  };

  const fetchSquadList = async () => {
    try {
      const res = await api.get("/squad");
      const payload = res.data?.data ?? res.data;
      if (Array.isArray(payload)) {
        squadList.value = payload;
      }
    } catch (err) {
      console.error("[Oultra29] Gagal memuat daftar SDA Squad:", err);
    }
  };

  const loadEditData = async () => {
    try {
      const res = await api.get(`/kegiatan/${route.params.id}`);
      const detail = res.data?.data ?? res.data;
      if (detail && typeof detail === "object") {
        form.value = mapDetailToKegiatanForm(detail);
        selectedPaketTitle.value = form.value.nama_pekerjaan;
      } else {
        errorMessage.value =
          res.data?.message || "Gagal memuat data kegiatan untuk diedit.";
      }
    } catch (err) {
      console.error("[Oultra29] Fetch Kegiatan Detail Error:", err);
      errorMessage.value =
        err.response?.data?.message || "Terjadi kesalahan koneksi ke server.";
    }
  };

  const applyCreateQueryParams = () => {
    if (isEdit.value || !route.query.dpa_id) return;

    const queryJudul = cleanJudulPaket(route.query.judul_pekerjaan || "");
    const queryPagu = Number(route.query.pagu || 0);
    const queryKategori = route.query.kategori
      ? normalizeKategoriOption(route.query.kategori)
      : "";

    form.value.sipd_dpa_id = Number(route.query.dpa_id);
    if (queryJudul) form.value.nama_pekerjaan = queryJudul;
    if (queryPagu > 0) form.value.pagu_anggaran = queryPagu;
    if (queryKategori) form.value.kategori = queryKategori;

    handlePilihDpa(Boolean(queryJudul));

    if (queryJudul) form.value.nama_pekerjaan = queryJudul;
    if (queryPagu > 0) form.value.pagu_anggaran = queryPagu;
    if (queryKategori) form.value.kategori = queryKategori;
  };

  onMounted(async () => {
    await Promise.all([fetchDpaList(), fetchSquadList()]);
    applyCreateQueryParams();
    if (isEdit.value) {
      await loadEditData();
    }
  });

  const handleSubmit = async () => {
    try {
      saving.value = true;
      errorMessage.value = "";

      const selectedPpk = squadList.value.find(
        (p) => p.nama_lengkap === form.value.nama_ppk,
      );
      const selectedPptk = squadList.value.find(
        (p) => p.nama_lengkap === form.value.pptk,
      );
      const nominalBersih = parseNominalInput(form.value.nilai_kontrak);
      const judulClean = cleanJudulPaket(form.value.nama_pekerjaan);

      const payload = {
        ...form.value,
        sipd_dpa_id: form.value.sipd_dpa_id
          ? Number(form.value.sipd_dpa_id)
          : null,
        nama_pekerjaan: judulClean,
        pekerjaan: judulClean,
        pagu_anggaran: paguAktifPaket.value,
        nilai_kontrak: nominalBersih,
        jangka_waktu: Number(form.value.jangka_waktu) || 0,
        waktu_pelaksanaan: form.value.jangka_waktu
          ? `${form.value.jangka_waktu} Hari Kalender`
          : "",
        tanggal_kontrak: form.value.tanggal_spk || null,
        tanggal_selesai: tanggalSelesai.value || null,
        tanggal_selesai_kontrak: tanggalSelesai.value || null,
        ppk_nama: form.value.nama_ppk || "",
        ppk_nip: selectedPpk?.nip || "",
        pptk_nama: form.value.pptk || "",
        pptk_nip: selectedPptk?.nip || "",
      };

      const res = isEdit.value
        ? await api.put(`/kegiatan/${route.params.id}`, payload)
        : await api.post("/kegiatan", payload);

      const result = res.data;
      if (result?.success !== false) {
        const targetTab = String(form.value.kategori || "").toLowerCase();
        if (targetTab === "pengawasan") router.push("/kegiatan/pengawasan");
        else if (targetTab === "konstruksi") router.push("/kegiatan/konstruksi");
        else router.push("/kegiatan");
      } else {
        errorMessage.value = result?.message || "Gagal menyimpan kegiatan.";
      }
    } catch (err) {
      console.error("[Oultra29] Save Kegiatan Error:", err);
      errorMessage.value =
        err.response?.data?.message || "Terjadi kesalahan koneksi ke server.";
    } finally {
      saving.value = false;
    }
  };

  return {
    router,
    saving,
    errorMessage,
    dpaList,
    selectedPaketTitle,
    isEdit,
    form,
    selectedDpa,
    paketOptionsDpa,
    paguAktifPaket,
    kontrakPaketLain,
    sisaPaguTersedia,
    tanggalSelesai,
    handlePilihDpa,
    handlePilihPaketStrip,
    handleSubmit,
  };
}