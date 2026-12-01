<template>
  <div data-developer-id="Oultra29" class="w-full space-y-6 pt-[0.5cm] pb-12">
    <!-- Banner SDA Squad -->
    <section
      class="sda-full-bleed relative overflow-hidden bg-gradient-to-r from-teal-700 via-cyan-600 to-sky-600 text-white shadow-[0_12px_32px_rgba(13,148,136,0.22)] border-b border-cyan-300/40"
    >
      <div
        class="absolute inset-0 bg-gradient-to-r from-teal-800/88 via-cyan-700/82 to-sky-700/78 pointer-events-none"
      ></div>
      <div
        class="absolute -top-24 right-1/4 w-96 h-96 rounded-full bg-cyan-300/20 blur-3xl pointer-events-none"
      ></div>
      <div
        class="absolute -bottom-24 left-10 w-80 h-80 rounded-full bg-emerald-300/20 blur-3xl pointer-events-none"
      ></div>
      <span
        class="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent pointer-events-none"
      ></span>

      <div
        class="absolute right-6 -bottom-14 w-72 h-72 opacity-20 pointer-events-none"
      >
        <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M100 20C100 20 40 100 40 140C40 173.137 66.8629 200 100 200C133.137 200 160 173.137 160 140C160 100 100 20 100 20"
            stroke="currentColor"
            stroke-width="8"
            class="text-amber-200"
          />
        </svg>
      </div>

      <!-- Konten Header -->
      <div
        class="sda-inner relative z-10 min-h-[168px] py-7 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6"
      >
        <div class="flex items-start gap-4 max-w-3xl">
          <div class="space-y-2">
            <h2
              class="text-2xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight drop-shadow-sm"
            >
              SDA Squad
            </h2>
            <p
              class="text-sm sm:text-base text-cyan-50/95 font-medium leading-relaxed"
            >
              Bidang Sumber Daya Air &bull; Dinas Pekerjaan Umum dan Penataan
              Ruang Kabupaten Karimun
            </p>
          </div>
        </div>

        <!-- Tombol Aksi: Upload Squad (Massal) & Tambah Squad (Satuan) -->
        <div class="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            @click="openUploadModal"
            class="group inline-flex items-center space-x-2.5 px-4 py-3 rounded-xl bg-white/95 hover:bg-amber-50 text-teal-900 text-xs font-extrabold border border-amber-200/90 shadow-[0_10px_25px_rgba(15,118,110,0.22)] transition-all duration-300 cursor-pointer active:scale-[0.97] tracking-wider uppercase"
          >
            <div
              class="w-6 h-6 rounded-lg bg-teal-600 text-white flex items-center justify-center transition-transform duration-300 group-hover:-translate-y-0.5 shadow-sm"
            >
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2.6"
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                />
              </svg>
            </div>
            <span>Upload Squad</span>
          </button>

          <button
            type="button"
            @click="router.push('/squad/tambah')"
            class="group relative overflow-hidden inline-flex items-center space-x-3 px-5 py-3 rounded-xl bg-gradient-to-r from-sky-600 via-cyan-600 to-teal-600 hover:from-sky-500 hover:via-cyan-500 hover:to-teal-500 text-white text-xs font-extrabold border border-cyan-300/60 shadow-[0_10px_25px_rgba(15,118,110,0.28)] transition-all duration-300 shrink-0 cursor-pointer active:scale-[0.97] tracking-wider uppercase"
          >
            <div
              class="w-6 h-6 rounded-lg bg-white/20 border border-white/35 text-white flex items-center justify-center transition-all duration-300 group-hover:rotate-90 shadow-sm"
            >
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2.8"
                  d="M12 4v16m8-8H4"
                />
              </svg>
            </div>
            <span>Tambah Squad</span>
          </button>
        </div>
      </div>
    </section>

    <!-- Alert Status -->
    <div v-if="successMessage || errorMessage" class="sda-inner space-y-3">
      <div
        v-if="successMessage"
        class="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold shadow-xs flex justify-between items-center"
      >
        <span>{{ successMessage }}</span>
        <button @click="successMessage = ''" class="font-bold text-emerald-900 cursor-pointer">&times;</button>
      </div>
      <div
        v-if="errorMessage"
        class="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold shadow-xs flex justify-between items-center"
      >
        <span>{{ errorMessage }}</span>
        <button @click="errorMessage = ''" class="font-bold text-rose-900 cursor-pointer">&times;</button>
      </div>
    </div>

    <!-- Tabel Personil Full-Bleed Kiri ke Kanan -->
    <section
      class="sda-full-bleed bg-white/95 backdrop-blur-xl border-y border-cyan-200/90 shadow-[0_10px_30px_rgba(6,182,212,0.08)]"
    >
      <div
        class="bg-gradient-to-r from-teal-50/95 via-cyan-50/95 to-sky-50/95 border-b border-cyan-200/80"
      >
        <div
          class="sda-inner py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div class="flex items-center gap-2.5">
            <span class="text-xs font-extrabold uppercase tracking-wider text-teal-900">
              Daftar Personil Bidang Sumber Daya Air
            </span>
            <span
              class="px-2.5 py-0.5 rounded-full bg-cyan-600/10 border border-cyan-500/30 text-[10.5px] font-extrabold text-cyan-800"
            >
              {{ filteredSquadList.length }} Personil
            </span>
          </div>

          <input
            v-model="searchQuery"
            type="text"
            placeholder="Cari nama, NIP, atau jabatan..."
            class="w-full sm:w-72 px-3.5 py-2 rounded-xl bg-white border border-cyan-200 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15 text-xs text-teal-950 placeholder-teal-600/50 focus:outline-none transition shadow-xs"
          />
        </div>
      </div>

      <div class="sda-inner py-2">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr
                class="bg-cyan-50/60 text-teal-900 text-[11px] uppercase tracking-wider border-b-2 border-cyan-200/80 font-extrabold"
              >
                <th class="py-3.5 px-4 text-center w-14">No</th>
                <th class="py-3.5 px-5">Nama Lengkap</th>
                <th class="py-3.5 px-5">NIP</th>
                <th class="py-3.5 px-5">Jabatan Struktural</th>
                <th class="py-3.5 px-5">Jabatan Dalam Kegiatan</th>
                <th class="py-3.5 px-5">No Handphone</th>
                <th class="py-3.5 px-4 text-center w-24">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-cyan-100 text-xs sm:text-sm text-teal-950 font-medium">
              <tr v-if="loading">
                <td colspan="7" class="text-center py-12 text-teal-700/75 italic">
                  Memuat data SDA Squad...
                </td>
              </tr>
              <tr v-else-if="filteredSquadList.length === 0">
                <td colspan="7" class="text-center py-12 text-teal-700/75 italic">
                  Belum ada data personil SDA Squad yang sesuai.
                </td>
              </tr>
              <tr
                v-for="(item, index) in filteredSquadList"
                :key="item.id"
                class="hover:bg-cyan-50/50 transition-colors"
              >
                <td class="py-3.5 px-4 text-center">
                  <span
                    class="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-teal-50 border border-teal-200/80 text-teal-800 text-xs font-extrabold"
                  >
                    {{ index + 1 }}
                  </span>
                </td>
                <td class="py-3.5 px-5 font-extrabold text-teal-950">
                  {{ item.nama_lengkap }}
                </td>
                <td class="py-3.5 px-5 font-mono text-xs text-sky-700 font-bold">
                  {{ item.nip }}
                </td>
                <td class="py-3.5 px-5 text-teal-800">
                  {{ item.jabatan_struktural || "-" }}
                </td>
                <td class="py-3.5 px-5">
                  <span class="inline-flex items-center px-3 py-1 text-cyan-800 text-xs font-bold">
                    {{ item.jabatan_kegiatan || "Staf / Anggota" }}
                  </span>
                </td>
                <td class="py-3.5 px-5 font-mono text-xs text-teal-800">
                  {{ item.no_handphone || "-" }}
                </td>
                <td class="py-3.5 px-4 text-center">
                  <div class="inline-flex items-center justify-center space-x-1.5">
                    <button
                      type="button"
                      @click="router.push(`/squad/edit/${item.id}`)"
                      title="Edit Personil"
                      aria-label="Edit Personil"
                      class="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 transition cursor-pointer active:scale-95"
                    >
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      @click="handleDelete(item.id, item.nama_lengkap)"
                      title="Hapus Personil"
                      aria-label="Hapus Personil"
                      class="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition cursor-pointer active:scale-95"
                    >
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- Modal Upload / Import Massal SDA Squad -->
    <div
      v-if="showUploadModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
    >
      <div
        class="w-full max-w-3xl rounded-3xl bg-white border border-cyan-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div
          class="px-6 py-4 bg-gradient-to-r from-teal-700 via-cyan-600 to-sky-600 text-white flex items-center justify-between"
        >
          <div>
            <h3 class="text-base font-extrabold tracking-wide">
              Upload / Import Massal SDA Squad
            </h3>
            <p class="text-xs text-cyan-100">
              Unggah file Excel (.xlsx, .xls) atau CSV berisi daftar personil sekaligus
            </p>
          </div>
          <button
            type="button"
            @click="closeUploadModal"
            class="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold cursor-pointer"
          >
            &times;
          </button>
        </div>

        <div class="p-6 space-y-4 overflow-y-auto">
          <div
            class="p-4 rounded-2xl bg-cyan-50/80 border border-cyan-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div class="text-xs text-teal-900 space-y-1">
              <p class="font-extrabold">Format Kolom Wajib &amp; Opsional:</p>
              <p class="text-teal-700">
                <span class="font-mono font-bold">nip</span> (wajib),
                <span class="font-mono font-bold">nama_lengkap</span> (wajib),
                <span class="font-mono font-bold">jabatan_struktural</span>,
                <span class="font-mono font-bold">jabatan_kegiatan</span>,
                <span class="font-mono font-bold">no_handphone</span>
              </p>
            </div>
            <button
              type="button"
              @click="downloadSampleTemplate"
              class="px-3.5 py-2 rounded-xl bg-white hover:bg-amber-50 text-teal-800 border border-teal-300 text-xs font-extrabold uppercase tracking-wider shrink-0 cursor-pointer"
            >
              Unduh Contoh Format (.xlsx)
            </button>
          </div>

          <div class="space-y-1.5">
            <label class="block text-xs font-extrabold uppercase tracking-wider text-teal-900">
              Pilih File Excel / CSV
            </label>
            <input
              ref="fileInputRef"
              type="file"
              accept=".xlsx,.xls,.csv"
              @change="handleFileSelect"
              class="w-full text-xs text-teal-900 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-extrabold file:uppercase file:bg-teal-600 file:text-white hover:file:bg-teal-500 border border-cyan-200 rounded-xl p-1.5 bg-white cursor-pointer"
            />
          </div>

          <div
            v-if="uploadError"
            class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold"
          >
            {{ uploadError }}
          </div>

          <!-- Pratinjau Data yang Akan Diimport -->
          <div v-if="parsedUploadRows.length > 0" class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-extrabold text-teal-900">
                Pratinjau Data Siap Simpan ({{ parsedUploadRows.length }} Personil)
              </span>
              <span class="text-[11px] text-teal-600">
                NIP yang sudah ada akan otomatis diperbarui
              </span>
            </div>
            <div class="max-h-60 overflow-auto border border-cyan-200 rounded-xl">
              <table class="w-full text-left border-collapse text-xs">
                <thead class="bg-cyan-50 text-teal-900 font-extrabold sticky top-0">
                  <tr>
                    <th class="py-2 px-3">No</th>
                    <th class="py-2 px-3">NIP</th>
                    <th class="py-2 px-3">Nama Lengkap</th>
                    <th class="py-2 px-3">Jabatan Struktural</th>
                    <th class="py-2 px-3">Jabatan Kegiatan</th>
                    <th class="py-2 px-3">No. HP</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-cyan-100">
                  <tr v-for="(row, idx) in parsedUploadRows" :key="idx">
                    <td class="py-2 px-3">{{ idx + 1 }}</td>
                    <td class="py-2 px-3 font-mono text-sky-700 font-bold">{{ row.nip }}</td>
                    <td class="py-2 px-3 font-bold text-teal-950">{{ row.nama_lengkap }}</td>
                    <td class="py-2 px-3">{{ row.jabatan_struktural || "-" }}</td>
                    <td class="py-2 px-3">{{ row.jabatan_kegiatan || "-" }}</td>
                    <td class="py-2 px-3 font-mono">{{ row.no_handphone || "-" }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div
          class="px-6 py-4 bg-slate-50 border-t border-cyan-200 flex items-center justify-end gap-3"
        >
          <button
            type="button"
            @click="closeUploadModal"
            class="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 text-xs font-extrabold uppercase tracking-wider cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            @click="submitBulkUpload"
            :disabled="uploading || parsedUploadRows.length === 0"
            class="px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 via-cyan-600 to-sky-600 hover:from-teal-500 hover:to-sky-500 disabled:opacity-50 text-white text-xs font-extrabold uppercase tracking-wider shadow-md cursor-pointer"
          >
            {{ uploading ? "Mengunggah..." : `Simpan ${parsedUploadRows.length} Personil` }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
/**
- Halaman Tabel Personil SDA Squad - DPUPR Kabupaten Karimun
- Fitur: Urutan Otomatis Hierarkis, Upload/Import Massal Excel & CSV, serta Tambah Squad Satuan
- Developer ID / Signature: Oultra29
 */
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import * as XLSX from "xlsx";

const router = useRouter();
const squadList = ref([]);
const loading = ref(true);
const errorMessage = ref("");
const successMessage = ref("");
const searchQuery = ref("");

// State Upload Massal
const showUploadModal = ref(false);
const fileInputRef = ref(null);
const parsedUploadRows = ref([]);
const uploadError = ref("");
const uploading = ref(false);

const isKepalaBidang = (jabatan = "") =>
  /kepala\s*bidang|\bkabid\b/i.test(String(jabatan || "").trim());

const isPejabatFungsional = (jabatan = "") => {
  const text = String(jabatan || "").trim();
  if (!text || isKepalaBidang(text)) return false;
  return /pejabat\s*fungsional|\bfungsional\b|ahli\s*(utama|madya|muda|pertama)/i.test(
    text,
  );
};

const compareNamaAbjad = (a, b) =>
  String(a?.nama_lengkap || "")
    .trim()
    .localeCompare(String(b?.nama_lengkap || "").trim(), "id", {
      sensitivity: "base",
    });

const sortedSquadList = computed(() => {
  const kabid = [];
  const fungsional = [];
  const lainnya = [];

  for (const person of squadList.value) {
    const jab = person?.jabatan_struktural || "";
    if (isKepalaBidang(jab)) {
      kabid.push(person);
    } else if (isPejabatFungsional(jab)) {
      fungsional.push(person);
    } else {
      lainnya.push(person);
    }
  }

  kabid.sort(compareNamaAbjad);
  fungsional.sort(compareNamaAbjad);

  const top3Fungsional = fungsional.slice(0, 3);
  const sisaFungsional = fungsional.slice(3);
  const kelompokAbjad = [...lainnya, ...sisaFungsional].sort(compareNamaAbjad);

  return [...kabid, ...top3Fungsional, ...kelompokAbjad];
});

const filteredSquadList = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  if (!q) return sortedSquadList.value;
  return sortedSquadList.value.filter(
    (item) =>
      String(item.nama_lengkap || "")
        .toLowerCase()
        .includes(q) ||
      String(item.nip || "")
        .toLowerCase()
        .includes(q) ||
      String(item.jabatan_struktural || "")
        .toLowerCase()
        .includes(q) ||
      String(item.jabatan_kegiatan || "")
        .toLowerCase()
        .includes(q),
  );
});

const openUploadModal = () => {
  uploadError.value = "";
  parsedUploadRows.value = [];
  showUploadModal.value = true;
};

const closeUploadModal = () => {
  showUploadModal.value = false;
  parsedUploadRows.value = [];
  uploadError.value = "";
  if (fileInputRef.value) fileInputRef.value.value = "";
};

const downloadSampleTemplate = () => {
  const sampleData = [
    {
      nip: "198504122010011009",
      nama_lengkap: "Budi Santoso, S.T.",
      jabatan_struktural: "Pejabat Fungsional Teknik Pengairan Ahli Muda",
      jabatan_kegiatan: "Pejabat Pelaksana Teknis Kegiatan (PPTK)",
      no_handphone: "081270001111",
    },
    {
      nip: "199008172015032004",
      nama_lengkap: "Siti Aminah, S.T.",
      jabatan_struktural: "Penelaah Teknis Kebijakan",
      jabatan_kegiatan: "Direksi Lapangan / Pengawas",
      no_handphone: "081270002222",
    },
  ];
  const ws = XLSX.utils.json_to_sheet(sampleData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Template_SDA_Squad");
  XLSX.writeFile(wb, "Template_Upload_SDA_Squad.xlsx");
};

const handleFileSelect = async (event) => {
  uploadError.value = "";
  parsedUploadRows.value = [];
  const file = event.target?.files?.[0];
  if (!file) return;

  try {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array", raw: false });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rawRows = XLSX.utils.sheet_to_json(firstSheet, { defval: "" });

    const normalized = rawRows
      .map((r) => {
        const lowerMap = {};
        for (const [k, v] of Object.entries(r)) {
          lowerMap[String(k).trim().toLowerCase().replace(/\s+/g, "_")] = String(v ?? "").trim();
        }
        return {
          nip: (lowerMap.nip || lowerMap.nomor_induk_pegawai || "").replace(/\s+/g, ""),
          nama_lengkap: lowerMap.nama_lengkap || lowerMap.nama || "",
          jabatan_struktural: lowerMap.jabatan_struktural || lowerMap.jabatan || "",
          jabatan_kegiatan: lowerMap.jabatan_kegiatan || lowerMap.jabatan_dalam_kegiatan || "",
          no_handphone: (lowerMap.no_handphone || lowerMap.no_hp || lowerMap.whatsapp || "").replace(/\s+/g, ""),
        };
      })
      .filter((item) => item.nip && item.nama_lengkap);

    if (!normalized.length) {
      uploadError.value =
        "Tidak ditemukan baris valid. Pastikan file memiliki kolom 'nip' dan 'nama_lengkap'.";
      return;
    }

    parsedUploadRows.value = normalized;
  } catch (err) {
    console.error("[Oultra29] Parse File Squad Error:", err);
    uploadError.value = "Gagal membaca file. Gunakan format .xlsx, .xls, atau .csv yang valid.";
  }
};

const submitBulkUpload = async () => {
  if (!parsedUploadRows.value.length) return;
  try {
    uploading.value = true;
    uploadError.value = "";
    const response = await fetch("https://sipekak-vol-2.vercel.app/api/squad/bulk", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-Developer": "Oultra29",
        ...(localStorage.getItem("token")
          ? { Authorization: `Bearer ${localStorage.getItem("token")}` }
          : {}),
      },
      body: JSON.stringify({ items: parsedUploadRows.value }),
    });
    const result = await response.json();
    if (result.success) {
      successMessage.value = result.message;
      closeUploadModal();
      fetchSquad();
    } else {
      uploadError.value = result.message || "Gagal mengunggah data SDA Squad.";
    }
  } catch (err) {
    console.error("[Oultra29] Bulk Upload Error:", err);
    uploadError.value = "Terjadi kesalahan koneksi saat mengunggah data.";
  } finally {
    uploading.value = false;
  }
};

const fetchSquad = async () => {
  try {
    loading.value = true;
    const response = await fetch("https://sipekak-vol-2.vercel.app/api/squad", {
      credentials: "include",
      headers: {
        "X-Developer": "Oultra29",
        ...(localStorage.getItem("token")
          ? { Authorization: `Bearer ${localStorage.getItem("token")}` }
          : {}),
      },
    });
    const result = await response.json();
    if (result.success) {
      squadList.value = result.data;
    } else {
      errorMessage.value = result.message || "Gagal memuat data squad.";
    }
  } catch (err) {
    console.error("[Oultra29] Fetch Squad Error:", err);
    errorMessage.value = "Terjadi kesalahan koneksi ke server.";
  } finally {
    loading.value = false;
  }
};

const handleDelete = async (id, nama) => {
  if (!confirm(`Apakah Anda yakin ingin menghapus personil "${nama}"?`)) return;
  try {
    const response = await fetch(
      `https://sipekak-vol-2.vercel.app/api/squad/${id}`,
      {
        method: "DELETE",
        credentials: "include",
        headers: {
          "X-Developer": "Oultra29",
          ...(localStorage.getItem("token")
            ? { Authorization: `Bearer ${localStorage.getItem("token")}` }
            : {}),
        },
      },
    );
    const result = await response.json();
    if (result.success) {
      successMessage.value = `Personil "${nama}" berhasil dihapus.`;
      fetchSquad();
    } else {
      errorMessage.value = result.message || "Gagal menghapus personil.";
    }
  } catch (err) {
    console.error("[Oultra29] Delete Squad Error:", err);
    errorMessage.value = "Terjadi kesalahan koneksi ke server.";
  }
};

onMounted(() => {
  fetchSquad();
});
</script>
