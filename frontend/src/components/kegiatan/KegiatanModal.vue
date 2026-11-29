<script setup>
/**
- Modal Tambah / Edit Paket Kegiatan - SIPeKaK Bidang SDA DPUPR Kabupaten Karimun
- Tema Segar Sumber Daya Air (Frosted Aqua Glass, Zero Navy Blue)
- Developer ID / Signature: Oultra29
 */
import { ref, watch } from 'vue';

const props = defineProps({
  isOpen: Boolean,
  isEdit: Boolean,
  initialData: Object,
  kategori: String
});

const emit = defineEmits(['close', 'save']);

const form = ref({
  pekerjaan: '',
  sumberDana: 'APBD',
  nilaiKontrak: 0,
  tanggalKontrak: '',
  penyediaJasa: '',
  keterangan: ''
});

watch(() => props.initialData, (newVal) => {
  if (newVal) {
    form.value = { ...newVal };
  } else {
    form.value = {
      pekerjaan: '',
      sumberDana: 'APBD',
      nilaiKontrak: 0,
      tanggalKontrak: new Date().toISOString().split('T')[0],
      penyediaJasa: '',
      keterangan: ''
    };
  }
}, { immediate: true });

const handleSubmit = () => {
  emit('save', { ...form.value, nilaiKontrak: Number(form.value.nilaiKontrak) });
};
</script>

<template>
  <div
    v-if="isOpen"
    data-developer-id="Oultra29"
    class="fixed inset-0 z-50 bg-teal-950/40 backdrop-blur-sm flex items-center justify-center p-4"
  >
    <div class="bg-white/95 backdrop-blur-xl max-w-lg w-full rounded-2xl shadow-[0_20px_50px_rgba(13,148,136,0.24)] overflow-hidden border border-cyan-200/90 text-teal-950">
      <div class="bg-gradient-to-r from-teal-700 via-cyan-600 to-sky-600 px-6 py-4 text-white flex justify-between items-center border-b border-cyan-300/40">
        <h3 class="font-extrabold text-sm tracking-wide">
          {{ isEdit ? 'Edit Paket Kegiatan' : 'Tambah Paket Kegiatan Baru' }} ({{ (kategori || 'SDA').toUpperCase() }})
        </h3>
        <button @click="emit('close')" class="text-cyan-100 hover:text-white font-bold text-lg cursor-pointer">&times;</button>
      </div>

      <form @submit.prevent="handleSubmit" class="p-6 space-y-4 text-xs">
        <div>
          <label class="block font-extrabold text-teal-900 uppercase mb-1.5 text-[11px]">Nama Pekerjaan / Paket</label>
          <input
            v-model="form.pekerjaan"
            type="text"
            required
            placeholder="Cth: DED / Pembangunan Tanggul Pengendali Banjir"
            class="w-full px-3.5 py-2.5 bg-white border border-cyan-200 rounded-xl focus:border-teal-600 focus:ring-2 focus:ring-teal-500/15 focus:outline-none text-teal-950 font-medium"
          />
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block font-extrabold text-teal-900 uppercase mb-1.5 text-[11px]">Sumber Dana</label>
            <select
              v-model="form.sumberDana"
              class="w-full px-3.5 py-2.5 bg-white border border-cyan-200 rounded-xl focus:border-teal-600 focus:outline-none text-teal-950 font-semibold cursor-pointer"
            >
              <option value="APBD">APBD</option>
              <option value="APBD-P">APBD-P</option>
            </select>
          </div>
          <div>
            <label class="block font-extrabold text-teal-900 uppercase mb-1.5 text-[11px]">Nilai Kontrak (Rp)</label>
            <input
              v-model="form.nilaiKontrak"
              type="number"
              required
              placeholder="Cth: 150000000"
              class="w-full px-3.5 py-2.5 bg-white border border-cyan-200 rounded-xl focus:border-teal-600 focus:outline-none font-mono font-bold text-amber-700"
            />
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <div>
            <label class="block font-extrabold text-teal-900 uppercase mb-1.5 text-[11px]">Tanggal Kontrak</label>
            <input
              v-model="form.tanggalKontrak"
              type="date"
              required
              class="w-full px-3.5 py-2.5 bg-white border border-cyan-200 rounded-xl focus:border-teal-600 focus:outline-none font-mono text-teal-950 cursor-pointer"
            />
          </div>
          <div>
            <label class="block font-extrabold text-teal-900 uppercase mb-1.5 text-[11px]">Penyedia Jasa</label>
            <input
              v-model="form.penyediaJasa"
              type="text"
              placeholder="Cth: PT. Cipta Karya"
              class="w-full px-3.5 py-2.5 bg-white border border-cyan-200 rounded-xl focus:border-teal-600 focus:outline-none text-teal-950"
            />
          </div>
        </div>

        <div>
          <label class="block font-extrabold text-teal-900 uppercase mb-1.5 text-[11px]">Keterangan</label>
          <textarea
            v-model="form.keterangan"
            rows="2"
            placeholder="Catatan tambahan pekerjaan"
            class="w-full px-3.5 py-2.5 bg-white border border-cyan-200 rounded-xl focus:border-teal-600 focus:outline-none text-teal-950"
          ></textarea>
        </div>

        <div class="flex justify-end space-x-2.5 pt-3 border-t border-cyan-100">
          <button
            type="button"
            @click="emit('close')"
            class="px-4 py-2 rounded-xl bg-cyan-50 hover:bg-cyan-100 text-teal-900 border border-cyan-200 font-bold transition cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            class="px-5 py-2 rounded-xl bg-gradient-to-r from-teal-600 to-cyan-600 hover:from-teal-500 hover:to-cyan-500 text-white font-extrabold shadow-xs transition cursor-pointer"
          >
            {{ isEdit ? 'Simpan Perubahan' : 'Tambah Kegiatan' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>