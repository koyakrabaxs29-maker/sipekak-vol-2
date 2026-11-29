<script setup>
/**
- Halaman Form Input / Edit Paket Kegiatan - SIPeKaK Bidang SDA DPUPR Kabupaten Karimun
- Tema Segar Sumber Daya Air (Frosted Aqua Glass, Zero Navy Blue)
- Developer ID / Signature: Oultra29
 */
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api from '../../services/api';

const route = useRoute();
const router = useRouter();

const isEdit = computed(() => !!route.params.id);
const loading = ref(false);
const submitting = ref(false);

const form = ref({
  kategori: 'perencanaan',
  sumber_dana: 'APBD',
  tahun: 2026,
  nama_kegiatan: 'Pengelolaan Sumber Daya Air (SDA)',
  pekerjaan: '',
  nilai_kontrak: 0,
  tanggal_kontrak: new Date().toISOString().split('T')[0],
  penyedia_jasa: '',
  nomor_kontrak: '',
  jangka_waktu: '',
  pptk: '',
  lokasi: '',
  keterangan: ''
});

onMounted(async () => {
  if (isEdit.value) {
    loading.value = true;
    try {
      const res = await api.get(`/kegiatan/${route.params.id}`);
      const data = res.data?.data || res.data;
      if (data) {
        form.value = {
          kategori: data.kategori || 'perencanaan',
          sumber_dana: data.sumber_dana || 'APBD',
          tahun: data.tahun || 2026,
          nama_kegiatan: data.nama_kegiatan || 'Pengelolaan Sumber Daya Air (SDA)',
          pekerjaan: data.pekerjaan || '',
          nilai_kontrak: data.nilai_kontrak || 0,
          tanggal_kontrak: data.tanggal_kontrak ? data.tanggal_kontrak.split('T')[0] : '',
          penyedia_jasa: data.penyedia_jasa || '',
          nomor_kontrak: data.nomor_kontrak || '',
          jangka_waktu: data.jangka_waktu || '',
          pptk: data.pptk || '',
          lokasi: data.lokasi || '',
          keterangan: data.keterangan || ''
        };
      }
    } catch {
      alert('Gagal mengambil data kegiatan dari server.');
      router.push('/kegiatan');
    } finally {
      loading.value = false;
    }
  }
});

const handleSubmit = async () => {
  submitting.value = true;
  try {
    const payload = {
      ...form.value,
      tahun: Number(form.value.tahun),
      nilai_kontrak: Number(form.value.nilai_kontrak)
    };

    if (isEdit.value) {
      await api.put(`/kegiatan/${route.params.id}`, payload);
    } else {
      await api.post('/kegiatan', payload);
    }
    
    router.push('/kegiatan');
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal menyimpan data kegiatan ke database PostgreSQL.');
  } finally {
    submitting.value = false;
  }
};
</script>

<template>
  <div data-developer-id="Oultra29" class="max-w-4xl mx-auto space-y-6 pb-12 text-teal-950">
    <!-- Header Halaman -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white/95 backdrop-blur-xl p-6 rounded-2xl border border-cyan-200/90 shadow-[0_8px_24px_rgba(6,182,212,0.08)]">
      <div>
        <h2 class="text-lg sm:text-xl font-extrabold text-teal-950">
          {{ isEdit ? 'Edit Data Paket Kegiatan SDA' : 'Form Input Paket Kegiatan Baru' }}
        </h2>
        <p class="text-xs text-teal-700/80 mt-1 font-medium">Lengkapi parameter teknis dan administrasi kegiatan Bidang SDA</p>
      </div>
      <button
        @click="router.push('/kegiatan')"
        class="px-4 py-2 bg-cyan-50 hover:bg-cyan-100 text-teal-900 border border-cyan-200 font-extrabold text-xs rounded-xl transition cursor-pointer"
      >
        &larr; Kembali ke Rekapitulasi
      </button>
    </div>

    <div v-if="loading" class="text-center py-12 text-teal-700 text-sm font-semibold">
      Memuat formulir kegiatan...
    </div>

    <!-- Form Utama -->
    <form v-else @submit.prevent="handleSubmit" class="bg-white/95 backdrop-blur-xl rounded-2xl border border-cyan-200/90 shadow-[0_12px_32px_rgba(6,182,212,0.08)] overflow-hidden">
      <div class="bg-gradient-to-r from-teal-700 via-cyan-600 to-sky-600 px-6 py-3.5 text-white flex justify-between items-center border-b border-cyan-300/40">
        <span class="text-xs font-extrabold uppercase tracking-wider text-white">Rincian Informasi Kegiatan</span>
        <span class="text-[10px] font-mono bg-white/15 border border-white/30 text-cyan-100 px-2.5 py-0.5 rounded-full">ID Signature: Oultra29</span>
      </div>

      <div class="p-6 sm:p-8 space-y-6 text-xs">
        <!-- Klasifikasi Utama -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 p-4 bg-cyan-50/55 rounded-2xl border border-cyan-200/80">
          <div>
            <label class="block font-extrabold text-teal-900 uppercase mb-1.5 text-[11px]">Kategori Sub-Menu</label>
            <select v-model="form.kategori" class="w-full px-3.5 py-2.5 bg-white border border-cyan-200 rounded-xl focus:border-teal-600 font-bold text-teal-950 cursor-pointer">
              <option value="perencanaan">Perencanaan</option>
              <option value="pengawasan">Pengawasan</option>
              <option value="konstruksi">Konstruksi</option>
            </select>
          </div>
          <div>
            <label class="block font-extrabold text-teal-900 uppercase mb-1.5 text-[11px]">Sumber Dana</label>
            <select v-model="form.sumber_dana" class="w-full px-3.5 py-2.5 bg-white border border-cyan-200 rounded-xl focus:border-teal-600 font-bold text-teal-950 cursor-pointer">
              <option value="APBD">APBD Murni</option>
              <option value="APBD-P">APBD Perubahan (APBD-P)</option>
            </select>
          </div>
          <div>
            <label class="block font-extrabold text-teal-900 uppercase mb-1.5 text-[11px]">Tahun Anggaran</label>
            <input v-model="form.tahun" type="number" min="2025" max="2040" required class="w-full px-3.5 py-2.5 bg-white border border-cyan-200 rounded-xl focus:border-teal-600 font-mono font-extrabold text-teal-950" />
          </div>
        </div>

        <!-- Detail Pekerjaan & Kontrak -->
        <div class="space-y-4">
          <h4 class="font-extrabold text-sm text-teal-950 border-b border-cyan-100 pb-2">Informasi Pekerjaan &amp; Penyedia Jasa</h4>
          
          <div>
            <label class="block font-extrabold text-teal-900 uppercase mb-1 text-[11px]">Kegiatan / Sub Kegiatan</label>
            <input
              v-model="form.nama_kegiatan"
              type="text"
              required
              placeholder="Cth: Pengelolaan SDA dan Bangunan Pengaman Pantai Pada Wilayah Sungai"
              class="w-full px-3.5 py-2.5 bg-white border border-cyan-200 rounded-xl focus:border-teal-600 font-semibold text-teal-950"
            />
          </div>

          <div>
            <label class="block font-extrabold text-teal-900 uppercase mb-1 text-[11px]">Nama Pekerjaan / Paket</label>
            <textarea v-model="form.pekerjaan" rows="2" required placeholder="Cth: DED / Pembangunan Tanggul Pengendali Banjir Sub-DAS" class="w-full px-3.5 py-2.5 bg-white border border-cyan-200 rounded-xl focus:border-teal-600 text-sm text-teal-950"></textarea>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block font-extrabold text-teal-900 uppercase mb-1 text-[11px]">Nilai Kontrak (Rp)</label>
              <input v-model="form.nilai_kontrak" type="number" required placeholder="150000000" class="w-full px-3.5 py-2.5 bg-white border border-cyan-200 rounded-xl focus:border-teal-600 font-mono font-extrabold text-amber-700" />
            </div>
            <div>
              <label class="block font-extrabold text-teal-900 uppercase mb-1 text-[11px]">Penyedia Jasa (Kontraktor / Konsultan)</label>
              <input v-model="form.penyedia_jasa" type="text" placeholder="Cth: PT. Water Teknik Engineering" class="w-full px-3.5 py-2.5 bg-white border border-cyan-200 rounded-xl focus:border-teal-600 text-teal-950" />
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block font-extrabold text-teal-900 uppercase mb-1 text-[11px]">Nomor Kontrak</label>
              <input v-model="form.nomor_kontrak" type="text" placeholder="Cth: 600/DPUPR-SDA/01/2026" class="w-full px-3.5 py-2.5 bg-white border border-cyan-200 rounded-xl focus:border-teal-600 text-teal-950" />
            </div>
            <div>
              <label class="block font-extrabold text-teal-900 uppercase mb-1 text-[11px]">Tanggal Kontrak</label>
              <input v-model="form.tanggal_kontrak" type="date" required class="w-full px-3.5 py-2.5 bg-white border border-cyan-200 rounded-xl focus:border-teal-600 font-mono text-teal-950 cursor-pointer" />
            </div>
          </div>
        </div>

        <!-- Parameter Lapangan & Pejabat -->
        <div class="space-y-4 pt-2">
          <h4 class="font-extrabold text-sm text-teal-950 border-b border-cyan-100 pb-2">Administrasi Lapangan &amp; Pejabat Pelaksana</h4>
          
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label class="block font-extrabold text-teal-900 uppercase mb-1 text-[11px]">Jangka Waktu Pelaksanaan</label>
              <input v-model="form.jangka_waktu" type="text" placeholder="Cth: 120 Hari Kalender" class="w-full px-3.5 py-2.5 bg-white border border-cyan-200 rounded-xl focus:border-teal-600 text-teal-950" />
            </div>
            <div>
              <label class="block font-extrabold text-teal-900 uppercase mb-1 text-[11px]">PPTK Penanggung Jawab</label>
              <input v-model="form.pptk" type="text" placeholder="Cth: Ir. Ahmad, S.T., M.T." class="w-full px-3.5 py-2.5 bg-white border border-cyan-200 rounded-xl focus:border-teal-600 text-teal-950" />
            </div>
            <div>
              <label class="block font-extrabold text-teal-900 uppercase mb-1 text-[11px]">Lokasi Pekerjaan</label>
              <input v-model="form.lokasi" type="text" placeholder="Cth: Kec. Karimun" class="w-full px-3.5 py-2.5 bg-white border border-cyan-200 rounded-xl focus:border-teal-600 text-teal-950" />
            </div>
          </div>

          <div>
            <label class="block font-extrabold text-teal-900 uppercase mb-1 text-[11px]">Catatan &amp; Keterangan Tambahan</label>
            <textarea v-model="form.keterangan" rows="3" placeholder="Masukkan ringkasan fisik, progres awal, atau keterangan khusus..." class="w-full px-3.5 py-2.5 bg-white border border-cyan-200 rounded-xl focus:border-teal-600 text-teal-950"></textarea>
          </div>
        </div>

        <!-- Action Buttons -->
        <div class="flex justify-end space-x-3 pt-6 border-t border-cyan-100">
          <button
            type="button"
            @click="router.push('/kegiatan')"
            class="px-5 py-2.5 rounded-xl bg-cyan-50 hover:bg-cyan-100 text-teal-900 border border-cyan-200 font-bold transition cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            :disabled="submitting"
            class="px-6 py-2.5 rounded-xl bg-gradient-to-r from-teal-600 via-cyan-600 to-sky-600 hover:from-teal-500 hover:to-sky-500 text-white font-extrabold transition shadow-md shadow-teal-600/20 cursor-pointer"
          >
            <span v-if="submitting">Menyimpan...</span>
            <span v-else>{{ isEdit ? 'Update Kegiatan' : 'Simpan Kegiatan' }}</span>
          </button>
        </div>
      </div>
    </form>
  </div>
</template>