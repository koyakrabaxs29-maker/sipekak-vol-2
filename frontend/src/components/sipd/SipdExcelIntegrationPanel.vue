<!--
  Panel Import DPA / RKA SIPD RI (.pdf / .xlsx)
  Mendukung Deteksi Paket [ - ] Per-Paket, Pagu Kolom "Rincian Perhitungan Sesudah",
  serta Pemetaan Otomatis ke Pos Perencanaan, Pengawasan, dan Konstruksi.
  Bidang Sumber Daya Air - DPUPR Kabupaten Karimun
  Developer ID / Signature: Oultra29
-->
<template>
  <div
    data-developer-id="Oultra29"
    class="w-full rounded-2xl bg-white/95 text-teal-950 border border-cyan-200/90 shadow-[0_10px_30px_rgba(6,182,212,0.08)] backdrop-blur-xl overflow-hidden"
  >
    <!-- Header Panel -->
    <div
      class="px-5 sm:px-6 py-4 border-b border-cyan-200/80 bg-gradient-to-r from-teal-50/95 via-cyan-50/95 to-sky-50/95 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
    >
      <div class="flex items-center gap-2.5">
        <span class="w-2.5 h-2.5 rounded-full bg-teal-500"></span>
        <h2
          class="text-md sm:text-base font-bold text-teal-950 uppercase tracking-wide"
        >
          Import DPA/RKA (.pdf/.xlsx)
        </h2>
      </div>
    </div>

    <!-- Konten Utama: Import DPA/RKA -->
    <div class="p-5 sm:p-6">
      <div
        class="rounded-2xl bg-cyan-50/45 border border-cyan-200/80 p-4 sm:p-5 space-y-4"
      >
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              class="block text-xs font-extrabold text-teal-900 uppercase tracking-wider mb-1.5"
            >
              Tahun Anggaran
            </label>
            <input
              v-model.number="importForm.tahun_anggaran"
              type="number"
              min="2020"
              max="2099"
              class="w-full px-3.5 py-2.5 rounded-xl bg-white border border-cyan-200 text-sm font-mono font-bold text-teal-950 focus:border-teal-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              class="block text-xs font-extrabold text-teal-900 uppercase tracking-wider mb-1.5"
            >
              Jenis Dokumen
            </label>
            <select
              v-model="importForm.jenis_dokumen"
              class="w-full px-3.5 py-2.5 rounded-xl bg-white border border-cyan-200 text-sm font-semibold text-teal-950 focus:border-teal-600 focus:outline-none cursor-pointer"
            >
              <option value="DPA-MURNI">DPA-RKA Murni</option>
              <option value="DPA-PERGESERAN">DPPA Pergeseran</option>
              <option value="DPA-PERUBAHAN">DPPA Perubahan (APBD-P)</option>
            </select>
          </div>
        </div>

        <label
          class="flex items-center gap-2.5 text-xs text-teal-900 font-medium cursor-pointer select-none"
        >
          <input
            v-model="importForm.auto_create_kegiatan"
            type="checkbox"
            class="rounded border-teal-300 text-teal-600 focus:ring-teal-500 cursor-pointer"
          />
          <span>
            Otomatis Buat Pekerjaan Baru
            </span>
        </label>

        <!-- Dropzone Upload File -->
        <div
          @dragover.prevent="isDragging = true"
          @dragleave.prevent="isDragging = false"
          @drop.prevent="handleDropFile"
          :class="[
            isDragging
              ? 'border-teal-500 bg-teal-50/70'
              : 'border-cyan-300 hover:border-teal-500 bg-white/85',
            'border-2 border-dashed rounded-xl p-5 text-center transition',
          ]"
        >
          <input
            ref="fileInputRef"
            type="file"
            accept=".pdf,.xlsx,.xls,application/pdf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
            class="hidden"
            @change="handleSelectFile"
          />
          <p class="text-xs text-teal-800 font-medium">
            {{
              selectedFile
                ? `File siap: ${selectedFile.name}`
                : "Seret file PDF asli RKA/DPA SIPD (.pdf) atau Excel (.xlsx) ke sini, atau"
            }}
          </p>
          <div class="mt-2.5 flex items-center justify-center gap-2">
            <button
              type="button"
              @click="triggerFilePicker"
              class="px-4 py-1.5 rounded-xl text-xs font-extrabold bg-cyan-50 hover:bg-cyan-100 text-teal-900 border border-cyan-200 transition cursor-pointer"
            >
              Pilih File PDF/Excel SIPD
            </button>
            <button
              v-if="selectedFile"
              type="button"
              @click="clearSelectedFile"
              class="px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition cursor-pointer"
            >
              Batal
            </button>
          </div>
        </div>

        <div class="flex justify-end pt-1">
          <button
            type="button"
            :disabled="!selectedFile || isUploading"
            @click="submitImportDpa"
            class="w-full sm:w-auto sm:min-w-[280px] py-2.5 px-6 rounded-xl text-xs sm:text-sm font-extrabold bg-gradient-to-r from-teal-600 via-cyan-600 to-sky-600 hover:from-teal-500 hover:to-sky-500 disabled:opacity-45 text-white shadow-md shadow-teal-600/20 transition cursor-pointer"
          >
            {{
              isUploading
                ? "Memetakan Paket [ - ] & Pagu Sesudah..."
                : "Proses Import & Petakan ke Kegiatan"
            }}
          </button>
        </div>
      </div>
    </div>

    <!-- Pesan Error Detail jika Import Gagal -->
    <div v-if="importError" class="px-5 sm:px-6 pb-5">
      <div
        class="rounded-xl p-4 bg-rose-50 border border-rose-200 text-xs text-rose-800"
      >
        <p class="font-extrabold text-rose-900 mb-1">
          Gagal Memproses File DPA-RKA:
        </p>
        <p>{{ importError }}</p>
      </div>
    </div>

    <!-- Hasil Import & Peringatan Pergeseran Pagu -->
    <div v-if="importResult" class="px-5 sm:px-6 pb-5">
      <div
        class="rounded-xl p-4 bg-emerald-50 border border-emerald-200 text-xs space-y-3 text-emerald-900"
      >
        <div
          class="flex flex-col sm:flex-row sm:items-center justify-between gap-2"
        >
          <p class="font-extrabold text-emerald-800">
            {{
              importResult.log?.ringkasan || "Import DPA/RKA berhasil diproses."
            }}
          </p>

          <span
            v-if="detectedPaketSummary.length > 0"
            class="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white border border-emerald-300 text-[11px] font-extrabold text-teal-900"
          >
            {{ detectedPaketSummary.length }} Paket [ - ] Terpetakan
          </span>
        </div>

        <!-- Ringkasan Paket [ - ] Per-Paket yang Terbaca -->
        <div
          v-if="detectedPaketSummary.length > 0"
          class="rounded-xl bg-white/95 border border-cyan-200 overflow-hidden"
        >
          <div
            class="px-3.5 py-2 bg-cyan-50/80 border-b border-cyan-200 flex items-center justify-between"
          >
            <span class="font-extrabold text-teal-900 text-[11px] uppercase">
              Hasil Pembacaan Paket [ - ] &amp; Pagu Masing-Masing Paket
              (Sesudah)
            </span>
          </div>
          <div class="max-h-52 overflow-y-auto divide-y divide-cyan-100">
            <div
              v-for="(pkt, idx) in detectedPaketSummary"
              :key="idx"
              class="px-3.5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <span
                    class="px-1.5 py-0.5 rounded bg-teal-600 text-white font-mono text-[9.5px] font-extrabold shrink-0"
                  >
                    [ - ]
                  </span>
                  <span class="font-bold text-teal-950 truncate">
                    {{ pkt.judul_pekerjaan }}
                  </span>
                </div>
                <div class="text-[10.5px] text-teal-700 mt-0.5">
                  Rek:
                  <span class="font-mono">{{ pkt.kode_rekening || "-" }}</span>
                  &bull; Pos Tujuan:
                  <strong class="uppercase text-sky-800">{{
                    pkt.kategori
                  }}</strong>
                </div>
              </div>
              <div
                class="font-mono font-extrabold text-amber-700 whitespace-nowrap shrink-0"
              >
                Rp {{ Number(pkt.pagu_sesudah || 0).toLocaleString("id-ID") }}
              </div>
            </div>
          </div>
        </div>

        <!-- Peringatan Pergeseran Pagu < Nilai Kontrak -->
        <div
          v-if="
            importResult.peringatan_pagu &&
            importResult.peringatan_pagu.length > 0
          "
          class="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 space-y-1"
        >
          <p class="font-extrabold">
            Perhatian PPK/PPTK &mdash; Ditemukan Pagu Baru Lebih Kecil dari
            Nilai Kontrak:
          </p>
          <ul class="list-disc list-inside">
            <li
              v-for="(warn, wIdx) in importResult.peringatan_pagu"
              :key="warn.kegiatan_id || wIdx"
            >
              {{ warn.nama_kegiatan }} ({{ warn.kode_rekening }}) &mdash; Pagu
              Baru: Rp {{ Number(warn.pagu_baru || 0).toLocaleString("id-ID") }}
              &lt; Kontrak: Rp
              {{ Number(warn.nilai_kontrak || 0).toLocaleString("id-ID") }}
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from "vue";
import api from "../../services/api";

const emit = defineEmits(["imported"]);

const currentYear = new Date().getFullYear();
const fileInputRef = ref(null);
const selectedFile = ref(null);
const isDragging = ref(false);
const isUploading = ref(false);
const importResult = ref(null);
const importError = ref("");
const detectedPaketSummary = ref([]);

const importForm = reactive({
  tahun_anggaran: currentYear,
  jenis_dokumen: "DPA-MURNI",
  nomor_dpa: "",
  auto_create_kegiatan: true,
});

const triggerFilePicker = () => {
  if (fileInputRef.value) fileInputRef.value.click();
};

const clearSelectedFile = () => {
  selectedFile.value = null;
  if (fileInputRef.value) fileInputRef.value.value = "";
};

const handleSelectFile = (e) => {
  const file = e.target?.files?.[0];
  if (file) {
    selectedFile.value = file;
    importError.value = "";
  }
};

const handleDropFile = (e) => {
  isDragging.value = false;
  const file = e.dataTransfer?.files?.[0];
  const name = file?.name?.toLowerCase() || "";
  if (
    file &&
    (name.endsWith(".xlsx") || name.endsWith(".xls") || name.endsWith(".pdf"))
  ) {
    selectedFile.value = file;
    importError.value = "";
  } else if (file) {
    importError.value =
      "Format file tidak didukung. Gunakan file PDF (.pdf) atau Excel (.xlsx / .xls) dari SIPD-RI.";
  }
};

const parseJsonSafe = (val) => {
  if (!val) return {};
  if (typeof val === "object") return val;
  try {
    return JSON.parse(val);
  } catch {
    return {};
  }
};

const parseNominalIndo = (str) => {
  if (typeof str === "number")
    return Number.isFinite(str) ? Math.round(str) : 0;
  if (!str) return 0;
  const cleaned = String(str)
    .replace(/\./g, "")
    .replace(",", ".")
    .replace(/[^\d.-]/g, "");
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? Math.round(num) : 0;
};

const bersihkanJudulPaket = (judul) => {
  return String(judul || "")
    .replace(/^\[\s*-\s*\]\s*[-–]?\s*/, "")
    .replace(/\s+Beban\s+(?:Jasa|Belanja|Modal|Barang|Pegawai)\b.*$/i, "")
    .replace(
      /\s+REHABILITASI\s+SEAWAL\s+DAN\s+BANGUNAN\s+PENGAMAN\s+PANTAI\s+LAINNYA.*$/i,
      "",
    )
    .replace(/\s+Spesifikasi\s*[:\-]?.*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
};

const deteksiKategoriPos = (judulPekerjaan, uraianRekening, kodeRekening) => {
  const teks = `${judulPekerjaan || ""} ${uraianRekening || ""}`.toLowerCase();
  if (
    /\b(perencanaan|ded|detail engineering|survey investigasi|sid|feasibility|review desain)\b/i.test(
      teks,
    )
  ) {
    return "Perencanaan";
  }
  if (/\b(pengawasan|supervisi|manajemen konstruksi)\b/i.test(teks)) {
    return "Pengawasan";
  }
  if (/^5\.2\.(03|04\.01|04\.02)/.test(String(kodeRekening || "").trim())) {
    return "Konstruksi";
  }
  return "Konstruksi";
};

const muatRingkasanPaketSetelahImport = async (tahun) => {
  try {
    const resDpa = await api.get(`/sipd/dpa?tahun=${tahun}`);
    const listDpa = Array.isArray(resDpa.data?.data) ? resDpa.data.data : [];
    const ringkasan = [];

    for (const item of listDpa) {
      const rawData = parseJsonSafe(item.raw_sipd_data);
      const paketList = Array.isArray(rawData.paket_list)
        ? rawData.paket_list
        : [];

      if (paketList.length > 0) {
        for (const pkt of paketList) {
          const judulBersih = bersihkanJudulPaket(
            pkt.judul_pekerjaan || pkt.pekerjaan || "",
          );
          if (!judulBersih) continue;
          ringkasan.push({
            kode_rekening: item.kode_rekening,
            judul_pekerjaan: judulBersih,
            pagu_sesudah: parseNominalIndo(
              pkt.pagu_sesudah ?? pkt.pagu_anggaran ?? 0,
            ),
            kategori:
              pkt.kategori ||
              deteksiKategoriPos(
                judulBersih,
                item.uraian_rekening,
                item.kode_rekening,
              ),
          });
        }
      } else if (Array.isArray(item.kegiatan) && item.kegiatan.length > 0) {
        for (const keg of item.kegiatan) {
          const judulBersih = bersihkanJudulPaket(
            keg.pekerjaan || keg.nama_kegiatan || "",
          );
          ringkasan.push({
            kode_rekening: item.kode_rekening,
            judul_pekerjaan: judulBersih,
            pagu_sesudah: parseNominalIndo(keg.pagu_anggaran ?? 0),
            kategori:
              keg.kategori ||
              deteksiKategoriPos(
                judulBersih,
                item.uraian_rekening,
                item.kode_rekening,
              ),
          });
        }
      }
    }

    detectedPaketSummary.value = ringkasan;
  } catch (err) {
    console.warn("[Oultra29] Info ringkasan pasca-import:", err?.message);
  }
};

const submitImportDpa = async () => {
  if (!selectedFile.value) return;
  isUploading.value = true;
  importResult.value = null;
  importError.value = "";
  detectedPaketSummary.value = [];

  try {
    const formData = new FormData();
    formData.append("file", selectedFile.value);
    formData.append("tahun_anggaran", String(importForm.tahun_anggaran));
    formData.append("jenis_dokumen", importForm.jenis_dokumen);
    formData.append("nomor_dpa", importForm.nomor_dpa || "");
    formData.append(
      "auto_create_kegiatan",
      String(importForm.auto_create_kegiatan),
    );
    formData.append("extract_paket_strip", "true");
    formData.append("split_per_paket", "true");
    formData.append("pagu_column", "Rincian Perhitungan Sesudah");
    formData.append("developer_id", "Oultra29");

    const res = await api.post("/sipd/import/dpa", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    const rawPayload = res.data?.data || res.data || {};
    const detectedTahun =
      Number(rawPayload?.log?.tahun_anggaran) ||
      Number(importForm.tahun_anggaran) ||
      currentYear;

    importResult.value = {
      ...rawPayload,
      log: {
        tahun_anggaran: detectedTahun,
        ringkasan:
          rawPayload?.log?.ringkasan ||
          res.data?.message ||
          `File ${selectedFile.value.name} berhasil diproses untuk TA ${detectedTahun}.`,
      },
      peringatan_pagu: Array.isArray(rawPayload?.peringatan_pagu)
        ? rawPayload.peringatan_pagu
        : [],
    };

    importForm.tahun_anggaran = detectedTahun;
    clearSelectedFile();

    await muatRingkasanPaketSetelahImport(detectedTahun);

    emit("imported", { tahun: detectedTahun });
  } catch (err) {
    const msg =
      err.response?.data?.message ||
      (err.message
        ? `Koneksi/Server Error: ${err.message}`
        : "Gagal mengimpor file DPA/RKA.");
    importError.value = msg;
  } finally {
    isUploading.value = false;
  }
};
</script>
