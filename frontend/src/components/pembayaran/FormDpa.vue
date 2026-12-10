<script setup>
defineProps({ formData: { type: Object, required: true } });

const formatRupiah = (val) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(val || 0));
</script>

<template>
  <div
    data-developer-id="Oultra29"
    class="rounded-2xl bg-white/95 p-4 sm:p-5 border border-emerald-200/80 shadow-xs space-y-3"
  >
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-100 pb-2">
      <h3 class="text-xs sm:text-sm font-medium text-teal-900 uppercase tracking-wide">
        II. Data DPA/RKA &amp; Kode Rekening
      </h3>
      <div class="flex flex-wrap items-center gap-2 text-[11px] bg-teal-700 text-white px-3 py-1 rounded-lg">
        <span class="font-normal truncate max-w-[320px]">{{ formData.uraian_rekening || formData.nama_pekerjaan || "-" }}</span>
        <span class="text-cyan-200">|</span>
        <span class="font-mono font-medium text-amber-200">
          Pagu ({{ formData.sumber_dana || "APBD" }} {{ formData.tahun_anggaran }}): {{ formatRupiah(formData.pagu_anggaran) }}
        </span>
      </div>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      <div>
        <label class="block font-normal text-teal-900 mb-1 uppercase text-[10.5px]">Nomor DPA/DPPA</label>
        <input
          v-model="formData.nomor_dppa"
          type="text"
          placeholder="Nomor DPA/DPPA"
          class="w-full bg-emerald-50/40 border border-emerald-300 rounded-lg px-2.5 py-1.5 text-xs font-mono text-teal-950 focus:border-teal-600 focus:outline-none"
        />
      </div>

      <div>
        <label class="block font-normal text-teal-900 mb-1 uppercase text-[10.5px]">
          Tanggal DPA/DPPA <span class="text-amber-600 font-normal normal-case">(Manual)</span>
        </label>
        <input
          v-model="formData.tanggal_dppa"
          type="text"
          placeholder="Contoh: 07 Januari 2026"
          class="w-full bg-white border border-cyan-200 rounded-lg px-2.5 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
        />
      </div>

      <div>
        <label class="block font-normal text-teal-900 mb-1 uppercase text-[10.5px]">
          Nomor SPD <span class="text-amber-600 font-normal normal-case">(Manual)</span>
        </label>
        <input
          v-model="formData.nomor_spd"
          type="text"
          placeholder="Diisi manual dari dokumen SPD..."
          class="w-full bg-white border border-cyan-200 rounded-lg px-2.5 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
        />
      </div>

      <div>
        <label class="block font-normal text-teal-900 mb-1 uppercase text-[10.5px]">
          Tanggal SPD <span class="text-amber-600 font-normal normal-case">(Manual)</span>
        </label>
        <input
          v-model="formData.tanggal_spd"
          type="text"
          placeholder="Contoh: 15 Januari 2026"
          class="w-full bg-white border border-cyan-200 rounded-lg px-2.5 py-1.5 text-xs focus:border-teal-600 focus:outline-none"
        />
      </div>

      <div>
        <label class="block font-normal text-teal-900 mb-1 uppercase text-[10.5px]">1. No. Rekening Bidang</label>
        <input
          v-model="formData.kode_bidang"
          type="text"
          placeholder="1.03"
          class="w-full bg-emerald-50/40 border border-emerald-300 rounded-lg px-2.5 py-1.5 text-xs font-mono font-normal text-teal-950 focus:border-teal-600 focus:outline-none"
        />
      </div>

      <div>
        <label class="block font-normal text-teal-900 mb-1 uppercase text-[10.5px]">2. No. Rekening Kegiatan</label>
        <input
          v-model="formData.no_rekening_pekerjaan_3"
          type="text"
          placeholder="1.03.02.2.01"
          class="w-full bg-emerald-50/40 border border-emerald-300 rounded-lg px-2.5 py-1.5 text-xs font-mono font-normal text-teal-950 focus:border-teal-600 focus:outline-none"
        />
      </div>

      <div>
        <label class="block font-normal text-teal-900 mb-1 uppercase text-[10.5px]">3. No. Rekening Sub Kegiatan</label>
        <input
          v-model="formData.no_rekening_pekerjaan_2"
          type="text"
          placeholder="1.03.02.2.01.0005"
          class="w-full bg-emerald-50/40 border border-emerald-300 rounded-lg px-2.5 py-1.5 text-xs font-mono font-normal text-teal-950 focus:border-teal-600 focus:outline-none"
        />
      </div>

      <div>
        <label class="block font-normal text-teal-900 mb-1 uppercase text-[10.5px]">4. No. Rekening Pekerjaan</label>
        <input
          v-model="formData.no_rekening_pekerjaan_1"
          type="text"
          placeholder="5.2.04.01.01.0003"
          class="w-full bg-emerald-50/40 border border-emerald-300 rounded-lg px-2.5 py-1.5 text-xs font-mono font-normal text-teal-950 focus:border-teal-600 focus:outline-none"
        />
      </div>
    </div>
  </div>
</template>
