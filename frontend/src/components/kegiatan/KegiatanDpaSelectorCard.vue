<!--
  Blok Pilihan Rincian DPA / RKA (SIPD RI) & Status Pagu Paket
  SIPeKaK Bidang SDA - DPUPR Kabupaten Karimun
  Developer ID / Signature: Oultra29
-->
<script setup>
import { formatRupiahKegiatan } from "../../utils/kegiatanFormHelper";

defineProps({
  sipdDpaId: { type: [String, Number], default: "" },
  dpaList: { type: Array, required: true },
  selectedDpa: { type: Object, default: null },
  paketOptionsDpa: { type: Array, default: () => [] },
  selectedPaketTitle: { type: String, default: "" },
  paguAktifPaket: { type: Number, default: 0 },
  kontrakPaketLain: { type: Number, default: 0 },
  sisaPaguTersedia: { type: Number, default: 0 },
});

const emit = defineEmits([
  "update:sipdDpaId",
  "update:selectedPaketTitle",
  "pilih-dpa",
  "pilih-paket-strip",
]);

const onDpaChange = (event) => {
  const rawVal = event.target.value;
  emit("update:sipdDpaId", rawVal === "" ? "" : Number(rawVal));
  emit("pilih-dpa");
};

const onPaketChange = (event) => {
  emit("update:selectedPaketTitle", event.target.value);
  emit("pilih-paket-strip");
};
</script>

<template>
  <div data-developer-id="Oultra29" class="space-y-6">
    <div
      class="p-5 rounded-2xl bg-gradient-to-br from-teal-50/90 via-cyan-50/85 to-sky-50/90 border border-cyan-200 shadow-xs space-y-4"
    >
      <div
        class="flex flex-col sm:flex-row sm:items-center justify-between gap-2"
      >
        <div>
          <span
            class="text-[10px] font-extrabold uppercase tracking-wider text-teal-700"
          >
            I. Sumber Anggaran DPA / RKA (SIPD RI)
          </span>
          <h3 class="text-sm font-extrabold text-teal-950">
            Pilih Rincian Sub Kegiatan &amp; Rekening Belanja dari DPA/RKA
          </h3>
        </div>
        <router-link
          to="/sipd"
          class="text-xs font-extrabold text-cyan-700 hover:text-teal-800 underline"
        >
          Kelola Master DPA SIPD &rarr;
        </router-link>
      </div>

      <select
        :value="sipdDpaId"
        @change="onDpaChange"
        class="w-full rounded-xl bg-white border border-cyan-300 px-4 py-3 text-xs font-semibold text-teal-950 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15 focus:outline-none shadow-xs"
      >
        <option value="">
          -- Pilih Rincian DPA/RKA SIPD (atau Kosongkan untuk Input Manual) --
        </option>
        <option v-for="dpa in dpaList" :key="dpa.id" :value="dpa.id">
          [{{ dpa.kode_sub_kegiatan }} | {{ dpa.kode_rekening }}]
          {{ dpa.nama_sub_kegiatan }} — {{ dpa.uraian_rekening }} (Pagu:
          {{ formatRupiahKegiatan(dpa.pagu_aktif) }})
        </option>
      </select>

      <div v-if="selectedDpa && paketOptionsDpa.length > 0" class="space-y-1.5">
        <label
          class="block text-[10.5px] font-extrabold uppercase tracking-wider text-teal-800"
        >
          Pilih Paket Pekerjaan [ - ] dari Rincian DPA
        </label>
        <select
          :value="selectedPaketTitle"
          @change="onPaketChange"
          class="w-full rounded-xl bg-white border border-teal-300 px-4 py-2.5 text-xs font-bold text-teal-950 focus:border-teal-600 focus:outline-none"
        >
          <option value="">
            -- Pilih Judul Paket [ - ] (atau ketik manual di bawah) --
          </option>
          <option
            v-for="(pkt, pIdx) in paketOptionsDpa"
            :key="pIdx"
            :value="pkt.judul"
          >
            [ - ] {{ pkt.judul }} (Pagu Paket:
            {{ formatRupiahKegiatan(pkt.pagu) }})
          </option>
        </select>
      </div>

      <div
        v-if="selectedDpa"
        class="rounded-xl bg-white/95 border border-cyan-200 p-4 space-y-3 text-xs shadow-2xs"
      >
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <span class="text-[10px] uppercase font-bold text-teal-700/75 block"
              >Kode Kegiatan</span
            >
            <span class="font-mono font-bold text-teal-950">{{
              selectedDpa.kode_kegiatan || "-"
            }}</span>
          </div>
          <div>
            <span class="text-[10px] uppercase font-bold text-teal-700/75 block"
              >Kode Sub Kegiatan</span
            >
            <span class="font-mono font-extrabold text-cyan-700">{{
              selectedDpa.kode_sub_kegiatan
            }}</span>
          </div>
          <div>
            <span class="text-[10px] uppercase font-bold text-teal-700/75 block"
              >Kode Rekening</span
            >
            <span class="font-mono font-extrabold text-amber-700">{{
              selectedDpa.kode_rekening
            }}</span>
          </div>
          <div>
            <span class="text-[10px] uppercase font-bold text-teal-700/75 block"
              >Dokumen &amp; Sumber Dana</span
            >
            <span class="font-bold text-teal-950"
              >{{ selectedDpa.jenis_dokumen }} &bull;
              {{ selectedDpa.sumber_dana || "APBD" }}</span
            >
          </div>
        </div>

        <div
          class="pt-3 border-t border-cyan-100 grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          <div
            class="px-3.5 py-2.5 rounded-xl bg-amber-50/80 border border-amber-200"
          >
            <span class="text-[10px] font-bold text-amber-800 block"
              >Pagu Aktif Paket DPA</span
            >
            <span class="font-mono font-extrabold text-amber-700">{{
              formatRupiahKegiatan(paguAktifPaket)
            }}</span>
          </div>
          <div
            class="px-3.5 py-2.5 rounded-xl bg-cyan-50/80 border border-cyan-200"
          >
            <span class="text-[10px] font-bold text-cyan-800 block"
              >Kontrak Terikat Lainnya</span
            >
            <span class="font-mono font-extrabold text-cyan-700">{{
              formatRupiahKegiatan(kontrakPaketLain)
            }}</span>
          </div>
          <div
            class="px-3.5 py-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200"
          >
            <span class="text-[10px] font-bold text-emerald-800 block"
              >Sisa Pagu Tersedia</span
            >
            <span
              :class="
                sisaPaguTersedia < 0 ? 'text-rose-600' : 'text-emerald-700'
              "
              class="font-mono font-extrabold"
            >
              {{ formatRupiahKegiatan(sisaPaguTersedia) }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="selectedDpa && sisaPaguTersedia < 0"
      class="p-4 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 text-xs font-semibold flex items-center gap-2.5"
    >
      <span
        class="px-2 py-0.5 rounded bg-rose-600 text-white font-extrabold uppercase text-[10px]"
      >
        Peringatan Pagu
      </span>
      <span>
        Nilai kontrak melebihi sisa pagu paket DPA sebesar
        {{ formatRupiahKegiatan(Math.abs(sisaPaguTersedia)) }}. Pastikan nilai
        kontrak sesuai anggaran DPA/RKA.
      </span>
    </div>
  </div>
</template>