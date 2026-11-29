<script setup>
/**
- Komponen Pemilih Judul Pekerjaan (Full-Bleed Tema Segar SDA)
- SIPeKaK Bidang SDA DPUPR Kabupaten Karimun
- Developer ID / Signature: Oultra29
 */
import { computed, watch } from "vue";
import { cleanSubKegiatanText, cleanNamaPekerjaanText } from "../../utils/cleanDpaText";

const props = defineProps({
  modelValue: { type: [String, Number], default: "" },
  daftarKegiatan: { type: Array, required: true, default: () => [] },
  formData: { type: Object, default: () => ({}) },
  pembayaranId: { type: [String, Number, null], default: null },
  loadingInit: { type: Boolean, default: false },
});

const emit = defineEmits(["update:modelValue", "change"]);

const syncFormDataFromKegiatan = (item) => {
  if (!item || !props.formData || typeof props.formData !== "object") return;

  const kodeSub = item.kode_sub_kegiatan || "";
  const namaSub = item.nama_sub_kegiatan || "";
  const subKegiatanText = cleanSubKegiatanText(
    item.sub_kegiatan ||
    namaSub || item.sub_kegiatan || "");

  const judulKegiatanText =
    item.judul_kegiatan || item.nama_kegiatan_dpa || item.nama_kegiatan || "";

  const namaPekerjaanText = cleanNamaPekerjaanText(
    item.nama_pekerjaan || item.pekerjaan || item.uraian_rekening || "");

  const lokasiText = item.lokasi_pekerjaan || item.lokasi || "";

  if (judulKegiatanText) {
    props.formData.judul_kegiatan = judulKegiatanText;
    props.formData.nama_kegiatan = judulKegiatanText;
  }
  if (subKegiatanText) {
    props.formData.sub_kegiatan = subKegiatanText;
  }
  if (namaPekerjaanText) {
    props.formData.nama_pekerjaan = namaPekerjaanText;
    props.formData.pekerjaan = namaPekerjaanText;
  }
  if (lokasiText) {
    props.formData.lokasi_pekerjaan = lokasiText;
    props.formData.lokasi = lokasiText;
  }
  if (item.nomor_dppa || item.nomor_dpa) {
    props.formData.nomor_dppa = item.nomor_dppa || item.nomor_dpa;
    props.formData.nomor_dpa = item.nomor_dpa || item.nomor_dppa;
  }
  if (item.kode_bidang) props.formData.kode_bidang = item.kode_bidang;
  if (item.kode_kegiatan) props.formData.kode_kegiatan = item.kode_kegiatan;
  if (kodeSub) props.formData.kode_sub_kegiatan = kodeSub;
  if (item.kode_rekening) props.formData.kode_rekening = item.kode_rekening;
  if (Number(item.pagu_anggaran || 0) > 0) {
    props.formData.pagu_anggaran = Number(item.pagu_anggaran);
  }
};

const onSelectChange = (e) => {
  const val = e.target.value;
  const item =
    props.daftarKegiatan.find((k) => String(k.id) === String(val)) || null;

  syncFormDataFromKegiatan(item);
  emit("update:modelValue", val);
  emit("change", item);
};

watch(
  [() => props.modelValue, () => props.daftarKegiatan],
  ([newVal, list]) => {
    if (!newVal || !Array.isArray(list) || list.length === 0) return;
    const item = list.find((k) => String(k.id) === String(newVal));
    if (item) {
      syncFormDataFromKegiatan(item);
    }
  },
  { immediate: true, flush: "post" },
);

const selectedItem = computed(
  () =>
    props.daftarKegiatan.find(
      (k) => String(k.id) === String(props.modelValue),
    ) || null,
);

const formatRupiah = (val) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(val || 0));
</script>

<template>
  <section
    class="sda-full-bleed print:hidden bg-gradient-to-r from-cyan-50 via-teal-50/90 to-sky-50 border-y border-cyan-200/90 shadow-[0_8px_24px_rgba(6,182,212,0.08)]"
  >
    <div class="sda-inner py-3 sm:py-3.5 space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label
            class="block font-extrabold text-teal-950 text-sm sm:text-base mt-0.5"
          >
            Pilih Judul Pekerjaan
          </label>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <span
            v-if="pembayaranId"
            class="px-3 py-1 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300"
          >
            Data Pembayaran Tersimpan (ID #{{ pembayaranId }})
          </span>
        </div>
      </div>

      <!-- Dropdown Pilih Judul Pekerjaan -->
      <div>
        <select
          :value="modelValue"
          @change="onSelectChange"
          :disabled="loadingInit"
          class="w-full bg-white border-2 border-cyan-300 rounded-xl px-3 py-2 text-xs font-bold text-teal-950 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20 focus:outline-none cursor-pointer shadow-xs"
        >
          <option value="" disabled>
            {{
              loadingInit
                ? "Memuat daftar judul pekerjaan & data SIPD..."
                : "-- Pilih Judul Pekerjaan (Otomatis Isi DPA, Rekening, Kegiatan & Kontrak) --"
            }}
          </option>
          <option
            v-for="item in daftarKegiatan"
            :key="item.id"
            :value="item.id"
          >
            {{ item.pekerjaan || item.nama_pekerjaan || item.nama_kegiatan }}
            {{ item.kode_rekening ? ` • [Rek: ${item.kode_rekening}]` : "" }}
            {{
              item.penyedia_jasa && item.penyedia_jasa !== "-"
                ? ` — ${item.penyedia_jasa}`
                : ""
            }}
          </option>
        </select>
      </div>

      <!-- Ringkasan Data Otomatis dari SIPD & Kontrak -->
      <div
        v-if="selectedItem"
        class="rounded-2xl bg-white/95 border border-cyan-200 p-3 space-y-2 text-xs shadow-xs"
      >
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div
            class="p-2 rounded-lg bg-amber-50/70 border border-amber-200/70"
          >
            <span class="text-[10px] font-bold uppercase text-amber-800 block"
              >Nomor DPA / DPPA</span
            >
            <span class="font-mono font-extrabold text-amber-900">
              {{
                formData.nomor_dppa ||
                selectedItem.nomor_dpa ||
                "Belum ditautkan ke DPA"
              }}
            </span>
          </div>
          <div class="p-2 rounded-lg bg-sky-50/70 border border-sky-200/70">
            <span class="text-[10px] font-bold uppercase text-sky-800 block"
              >Rek. Bidang / Kegiatan</span
            >
            <span class="font-mono font-extrabold text-sky-900">
              {{ formData.kode_bidang || "1.03" }} /
              {{ formData.kode_kegiatan || "-" }}
            </span>
          </div>
          <div class="p-2 rounded-lg bg-cyan-50/70 border border-cyan-200/70">
            <span class="text-[10px] font-bold uppercase text-cyan-800 block"
              >Rek. Sub Kegiatan</span
            >
            <span class="font-mono font-extrabold text-cyan-900">
              {{ formData.kode_sub_kegiatan || "-" }}
            </span>
          </div>
          <div
            class="p-2 rounded-lg bg-emerald-50/70 border border-emerald-200/70"
          >
            <span class="text-[10px] font-bold uppercase text-emerald-800 block"
              >No. Rekening Pekerjaan</span
            >
            <span class="font-mono font-extrabold text-emerald-900">
              {{ formData.kode_rekening || "-" }}
            </span>
          </div>
        </div>

        <div
          class="pt-2 border-t border-cyan-100 grid grid-cols-1 sm:grid-cols-3 gap-2.5"
        >
          <div>
            <span class="text-[10px] uppercase text-teal-700/75 block"
              >Pagu Anggaran DPA</span
            >
            <span class="font-mono font-extrabold text-amber-700">
              {{
                formatRupiah(
                  formData.pagu_anggaran || selectedItem.pagu_anggaran,
                )
              }}
            </span>
          </div>
          <div>
            <span class="text-[10px] uppercase text-teal-700/75 block"
              >Nilai Kontrak / SPK</span
            >
            <span class="font-mono font-extrabold text-teal-950">
              {{
                formatRupiah(
                  formData.nilai_kontrak || selectedItem.nilai_kontrak,
                )
              }}
            </span>
          </div>
          <div>
            <span class="text-[10px] uppercase text-teal-700/75 block"
              >Penyedia Jasa</span
            >
            <span class="font-bold text-teal-900">
              {{
                formData.nama_perusahaan || selectedItem.penyedia_jasa || "-"
              }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>


