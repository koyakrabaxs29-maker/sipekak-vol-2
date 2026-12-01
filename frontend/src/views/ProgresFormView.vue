<script setup>
/**
- Halaman Input / Edit Laporan Progres - SIPeKaK Bidang SDA DPUPR Kabupaten Karimun
- Tema Segar Sumber Daya Air (Full-Bleed Header & Aqua Glass Form, Zero Navy Blue)
- Developer ID / Signature: Oultra29
 */
import { ref, computed, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import FormHeader from "../components/progres/FormHeader.vue";
import ProgresFormFields from "../components/progres/ProgresFormFields.vue";
import ProgresLivePreview from "../components/progres/ProgresLivePreview.vue";

const route = useRoute();
const router = useRouter();

const isEditMode = ref(false);
const saving = ref(false);
const successMessage = ref("");
const errorMessage = ref("");
const daftarKegiatan = ref([]);

const form = ref({
  kegiatan_id: "",
  pekerjaan: "",
  minggu_ke: 1,
  realisasi_fisik: 0,
  periode_awal: new Date().toISOString().split("T")[0],
  periode_akhir: new Date().toISOString().split("T")[0],
  status: "Dalam Proses",
  keterangan: ""
});

const targetRencanaFisik = computed(() => {
  const minggu = Math.max(1, Number(form.value.minggu_ke) || 1);
  return Number(Math.min((minggu / 12) * 100, 100).toFixed(1));
});

const nilaiDeviasi = computed(() => {
  const realisasi = Number(form.value.realisasi_fisik) || 0;
  return Number((realisasi - targetRencanaFisik.value).toFixed(1));
});

const fetchDaftarKegiatan = async () => {
  try {
    const headers = {
      "X-Developer": "Oultra29",
      ...(localStorage.getItem("token")
        ? { Authorization: `Bearer ${localStorage.getItem("token")}` }
        : {})
    };
    // Ambil seluruh paket aktif dari 3 kategori menu Kegiatan (Perencanaan, Pengawasan, Konstruksi) + DPA aktif
    const [resPerencanaan, resPengawasan, resKonstruksi, resDpa] =
      await Promise.all([
        fetch("https://sipekak-vol-2.vercel.app/api/kegiatan?kategori=perencanaan", { headers }).then((r) => r.json()).catch(() => ({ data: [] })),
        fetch("https://sipekak-vol-2.vercel.app/api/kegiatan?kategori=pengawasan", { headers }).then((r) => r.json()).catch(() => ({ data: [] })),
        fetch("https://sipekak-vol-2.vercel.app/api/kegiatan?kategori=konstruksi", { headers }).then((r) => r.json()).catch(() => ({ data: [] })),
        fetch("https://sipekak-vol-2.vercel.app/api/sipd-dpa", { headers }).then((r) => r.json()).catch(() => ({ data: [] }))
      ]);

    const listDpa = Array.isArray(resDpa?.data)
      ? resDpa.data
      : Array.isArray(resDpa)
      ? resDpa
      : [];
    const activeDpaIds = new Set(listDpa.map((d) => String(d.id)));

    const gabungan = [
      ...(resPerencanaan?.data || []),
      ...(resPengawasan?.data || []),
      ...(resKonstruksi?.data || [])
    ];

    // Hanya tampilkan paket aktif tahun berjalan yang masih terdaftar di DPA-RKA & tidak duplikat
    const seenIds = new Set();
    daftarKegiatan.value = gabungan.filter((item) => {
      if (!item || seenIds.has(String(item.id))) return false;
      seenIds.add(String(item.id));

      const tahunItem = Number(item.tahun_anggaran || tahunAktif);
      if (tahunItem !== tahunAktif) return false;

      if (activeDpaIds.size > 0) {
        return item.sipd_dpa_id && activeDpaIds.has(String(item.sipd_dpa_id));
      }
      return Boolean(item.sipd_dpa_id && item.sipd_dpa);
    });
  } catch (err) {
    console.error("[Oultra29] Fetch Kegiatan Terintegrasi DPA Error:", err);
  }
};

const handlePilihKegiatan = () => {
  const selected = daftarKegiatan.value.find(
    (k) => String(k.id) === String(form.value.kegiatan_id)
  );
  if (selected) {
    form.value.pekerjaan = selected.pekerjaan || selected.nama_kegiatan || "";
  }
};

const handleBatal = () => {
  router.push("/progres");
};

const handleSimpan = async () => {
  try {
    saving.value = true;
    errorMessage.value = "";
    successMessage.value = "";

    const id = route.params.id;
    const method = id ? "PUT" : "POST";
    const url = id ? `/api/progres/${id}` : "/api/progres";

    const payload = {
      ...form.value,
      minggu_ke: Number(form.value.minggu_ke || 1),
      realisasi_fisik: Number(form.value.realisasi_fisik || 0),
      developer_id: "Oultra29"
    };

    const response = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        "X-Developer": "Oultra29", ...(localStorage.getItem("token") ? { Authorization: `Bearer ${localStorage.getItem("token")}` } : {})
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();
    if (result?.success || response.ok) {
      successMessage.value = "Laporan progres berhasil disimpan!";
      setTimeout(() => {
        router.push("/progres");
      }, 1000);
    } else {
      errorMessage.value = result?.message || "Gagal menyimpan laporan.";
    }
  } catch (err) {
    console.error("[Oultra29] Save Progres Error:", err);
    errorMessage.value = "Terjadi kesalahan koneksi ke server.";
  } finally {
    saving.value = false;
  }
};

onMounted(async () => {
  await fetchDaftarKegiatan();
  const id = route.params.id;
  if (id) {
    isEditMode.value = true;
    try {
      const res = await fetch(`https://sipekak-vol-2.vercel.app/api/progres/${id}`, {
        headers: { "X-Developer": "Oultra29", ...(localStorage.getItem("token") ? { Authorization: `Bearer ${localStorage.getItem("token")}` } : {}) }
      });
      const json = await res.json();
      const data = json?.data || json;
      if (data && typeof data === "object") {
        form.value = {
          kegiatan_id: data.kegiatan_id ?? "",
          pekerjaan: data.pekerjaan || data.nama_kegiatan || "",
          minggu_ke: Number(data.minggu_ke || 1),
          realisasi_fisik: Number(data.realisasi_fisik ?? data.progres_fisik ?? 0),
          periode_awal: data.periode_awal
            ? String(data.periode_awal).split("T")[0]
            : "",
          periode_akhir: data.periode_akhir
            ? String(data.periode_akhir).split("T")[0]
            : "",
          status: data.status || "Dalam Proses",
          keterangan: data.keterangan || ""
        };
      }
    } catch (err) {
      console.error("[Oultra29] Fetch Detail Progres Error:", err);
    }
  }
});
</script>

<template>
  <div data-developer-id="Oultra29" class="w-full space-y-6 pb-12">
    <FormHeader :isEditMode="isEditMode" :onKembali="handleBatal" />

    <div v-if="successMessage || errorMessage" class="sda-inner space-y-3">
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
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <ProgresFormFields
          :form="form"
          :daftarKegiatan="daftarKegiatan"
          :saving="saving"
          :isEditMode="isEditMode"
          @pilih-kegiatan="handlePilihKegiatan"
          @simpan="handleSimpan"
          @batal="handleBatal"
        />

        <ProgresLivePreview
          :form="form"
          :targetRencanaFisik="targetRencanaFisik"
          :nilaiDeviasi="nilaiDeviasi"
        />
      </div>
    </div>
  </div>
</template>



