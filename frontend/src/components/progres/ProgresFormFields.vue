<script setup>
/**
- Komponen Input Fields Form Progres dengan Kalkulasi Deviasi Otomatis
- Tema Segar Sumber Daya Air (Frosted Aqua Card, Zero Navy Blue)
- Developer ID / Signature: Oultra29
 */
import { computed } from "vue";

const props = defineProps({
  form: { type: Object, required: true },
  daftarKegiatan: { type: Array, required: true, default: () => [] },
  saving: { type: Boolean, required: true, default: false },
  isEditMode: { type: Boolean, required: true, default: false }
});

const emit = defineEmits(["pilih-kegiatan", "simpan", "batal"]);

// Target rencana linear standar 12 minggu untuk analisis Kurva S SDA
const targetRencanaFisik = computed(() => {
  const minggu = Math.max(1, Number(props.form?.minggu_ke) || 1);
  const totalMingguStandar = 12;
  const target = (minggu / totalMingguStandar) * 100;
  return Number(Math.min(target, 100).toFixed(1));
});

// Kalkulasi deviasi (Realisasi Fisik - Target Rencana)
const nilaiDeviasi = computed(() => {
  const realisasi = Number(props.form?.realisasi_fisik) || 0;
  return Number((realisasi - targetRencanaFisik.value).toFixed(1));
});
</script>

<template>
  <form
    data-developer-id="Oultra29"
    @submit.prevent="emit('simpan')"
    class="lg:col-span-2 rounded-2xl bg-white/95 backdrop-blur-xl p-6 sm:p-8 border border-cyan-200/90 shadow-[0_12px_32px_rgba(6,182,212,0.08)] space-y-6 text-xs sm:text-sm text-teal-950"
  >
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
      <!-- Pilih Paket Kegiatan (Tersinkron Menu Kegiatan & DPA-RKA) -->
      <div class="sm:col-span-2">
        <label class="block font-extrabold text-teal-900 mb-2 uppercase text-[11px] tracking-wider">
          Nama Pekerjaan
        </label>
        <select
          v-model="form.kegiatan_id"
          @change="emit('pilih-kegiatan')"
          required
          class="w-full bg-white border border-cyan-200 rounded-xl px-4 py-3 font-semibold text-teal-950 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15 focus:outline-none transition-all cursor-pointer"
        >
          <option value="">-- Pilih Paket Pekerjaan --</option>
          <option v-for="item in daftarKegiatan" :key="item.id" :value="item.id">
            {{ item.pekerjaan || item.nama_kegiatan }} ({{ item.kategori || "SDA" }})
          </option>
        </select>
      </div>

      <!-- Minggu Ke- -->
      <div>
        <label class="block font-extrabold text-teal-900 mb-2 uppercase text-[11px] tracking-wider">
          Minggu Ke-
        </label>
        <input
          v-model.number="form.minggu_ke"
          type="number"
          min="1"
          required
          class="w-full bg-white border border-cyan-200 rounded-xl px-4 py-3 font-mono font-bold text-teal-950 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15 focus:outline-none transition-all"
        />
      </div>

      <!-- Realisasi Fisik (%) -->
      <div>
        <label class="block font-extrabold text-teal-900 mb-2 uppercase text-[11px] tracking-wider">
          Realisasi Fisik (%)
        </label>
        <div class="relative">
          <input
            v-model.number="form.realisasi_fisik"
            type="number"
            step="0.01"
            min="0"
            max="100"
            required
            class="w-full bg-white border border-cyan-200 rounded-xl px-4 py-3 pr-10 font-mono font-extrabold text-emerald-700 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15 focus:outline-none transition-all text-base"
          />
          <span class="absolute right-4 top-3.5 font-bold text-teal-600">%</span>
        </div>
      </div>

      <!-- Panel Informasi Kalkulasi Deviasi Otomatis (Tema Segar SDA) -->
      <div
        class="sm:col-span-2 bg-gradient-to-r from-teal-50 via-cyan-50 to-sky-50 p-4 rounded-xl border border-cyan-200 text-teal-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs"
      >
        <div>
          <span class="block text-[10px] uppercase font-extrabold text-teal-700 tracking-wider">
            Analisis Kurva-S Otomatis
          </span>
          <p class="text-xs text-teal-900 mt-0.5 font-medium">
            Target Rencana Minggu ke-{{ form.minggu_ke || 1 }}:
            <strong class="text-cyan-700 font-mono font-extrabold">{{ targetRencanaFisik }}%</strong>
          </p>
        </div>
        <div class="flex items-center space-x-2">
          <span class="text-xs font-extrabold text-teal-900">Deviasi:</span>
          <span
            class="px-3 py-1 rounded-lg font-mono font-extrabold text-xs border"
            :class="
              nilaiDeviasi >= 0
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
            "
          >
            {{
              nilaiDeviasi > 0
                ? `+${nilaiDeviasi}% (Surplus)`
                : nilaiDeviasi < 0
                ? `${nilaiDeviasi}% (Minus)`
                : "0.0% (Tepat)"
            }}
          </span>
        </div>
      </div>

      <!-- Periode Awal -->
      <div>
        <label class="block font-extrabold text-teal-900 mb-2 uppercase text-[11px] tracking-wider">
          Periode Awal
        </label>
        <input
          v-model="form.periode_awal"
          type="date"
          class="w-full bg-white border border-cyan-200 rounded-xl px-4 py-3 font-mono text-teal-950 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15 focus:outline-none transition-all cursor-pointer"
        />
      </div>

      <!-- Periode Akhir -->
      <div>
        <label class="block font-extrabold text-teal-900 mb-2 uppercase text-[11px] tracking-wider">
          Periode Akhir
        </label>
        <input
          v-model="form.periode_akhir"
          type="date"
          class="w-full bg-white border border-cyan-200 rounded-xl px-4 py-3 font-mono text-teal-950 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15 focus:outline-none transition-all cursor-pointer"
        />
      </div>

      <!-- Status -->
      <div class="sm:col-span-2">
        <label class="block font-extrabold text-teal-900 mb-2 uppercase text-[11px] tracking-wider">
          Status Pelaksanaan
        </label>
        <select
          v-model="form.status"
          class="w-full bg-white border border-cyan-200 rounded-xl px-4 py-3 font-semibold text-teal-950 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15 focus:outline-none transition-all cursor-pointer"
        >
          <option value="Dalam Proses">Dalam Proses</option>
          <option value="Selesai">Selesai (100%)</option>
          <option value="Terlambat">Terlambat / Deviasi Minus</option>
          <option value="Sesuai Target">Sesuai Target / Surplus</option>
        </select>
      </div>

      <!-- Keterangan -->
      <div class="sm:col-span-2">
        <label class="block font-extrabold text-teal-900 mb-2 uppercase text-[11px] tracking-wider">
          Keterangan Progres
        </label>
        <textarea
          v-model="form.keterangan"
          rows="3"
          placeholder="Contoh: Pekerjaan pasangan batu tebing mencapai target sesuai kurva S."
          class="w-full bg-white border border-cyan-200 rounded-xl p-4 font-medium text-teal-950 placeholder-teal-600/45 focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15 focus:outline-none transition-all"
        ></textarea>
      </div>
    </div>

    <!-- Tombol Aksi -->
    <div class="flex items-center justify-end space-x-3 pt-6 border-t border-cyan-100">
      <button
        type="button"
        @click="emit('batal')"
        :disabled="saving"
        class="sda-btn-aqua-soft px-6 py-3"
      >
        Batal
      </button>
      <button
        type="submit"
        :disabled="saving"
        class="sda-btn-cta px-7 py-3 disabled:opacity-60"
      >
        {{ saving ? "Menyimpan..." : isEditMode ? "Update Progres" : "Simpan Progres" }}
      </button>
    </div>
  </form>
</template>

