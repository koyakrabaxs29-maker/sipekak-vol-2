<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import api from '../../services/api';
import KegiatanTable from '../../components/kegiatan/KegiatanTable.vue';
import KegiatanModal from '../../components/kegiatan/KegiatanModal.vue';

const props = defineProps({ tahun: { type: Number, required: true } });

const dataList = ref([]);
const loading = ref(false);

const fetchKegiatan = async () => {
  loading.value = true;
  try {
    const response = await api.get('/kegiatan', { params: { kategori: 'perencanaan', tahun: props.tahun } });
    dataList.value = response.data?.data || [];
  } catch (err) {
    console.error('Gagal memuat data Perencanaan:', err);
  } finally {
    loading.value = false;
  }
};

onMounted(fetchKegiatan);
watch(() => props.tahun, fetchKegiatan);

const listAPBD = computed(() => dataList.value.filter(i => i.sumber_dana === 'APBD'));
const listAPBDP = computed(() => dataList.value.filter(i => i.sumber_dana === 'APBD-P'));

const showModal = ref(false);
const isEdit = ref(false);
const selectedItem = ref(null);

const handleOpenAdd = () => { isEdit.value = false; selectedItem.value = null; showModal.value = true; };
const handleOpenEdit = (item) => {
  isEdit.value = true;
  selectedItem.value = {
    id: item.id,
    pekerjaan: item.pekerjaan,
    sumberDana: item.sumber_dana,
    nilaiKontrak: item.nilai_kontrak,
    tanggalKontrak: item.tanggal_kontrak ? item.tanggal_kontrak.split('T')[0] : '',
    penyediaJasa: item.penyedia_jasa,
    keterangan: item.keterangan
  };
  showModal.value = true;
};

const handleSave = async (formData) => {
  try {
    const payload = {
      kategori: 'perencanaan',
      sumber_dana: formData.sumberDana,
      tahun: props.tahun,
      pekerjaan: formData.pekerjaan,
      nilai_kontrak: formData.nilaiKontrak,
      tanggal_kontrak: formData.tanggalKontrak,
      penyedia_jasa: formData.penyediaJasa,
      keterangan: formData.keterangan
    };

    if (isEdit.value && selectedItem.value?.id) {
      await api.put(`/kegiatan/${selectedItem.value.id}`, payload);
    } else {
      await api.post('/kegiatan', payload);
    }
    showModal.value = false;
    await fetchKegiatan();
  } catch (err) {
    alert(err.response?.data?.message || 'Gagal menyimpan data ke server PostgreSQL.');
  }
};

const handleDelete = async (id) => {
  if (confirm('Apakah Anda yakin ingin menghapus kegiatan Perencanaan ini?')) {
    try {
      await api.delete(`/kegiatan/${id}`);
      await fetchKegiatan();
    } catch (err) {
      alert('Gagal menghapus data dari server PostgreSQL.');
    }
  }
};

defineExpose({ handleOpenAdd });
</script>

<template>
  <div class="space-y-6">
    <div v-if="loading" class="text-center py-6 text-slate-500 font-semibold text-xs">Memuat data Perencanaan...</div>
    <template v-else>
      <KegiatanTable title="Perencanaan — APBD" badgeColor="amber" :dataList="listAPBD" :tahun="tahun" @edit="handleOpenEdit" @delete="handleDelete" />
      <KegiatanTable title="Perencanaan — APBD-P" badgeColor="emerald" :dataList="listAPBDP" :tahun="tahun" @edit="handleOpenEdit" @delete="handleDelete" />
    </template>
    <KegiatanModal :isOpen="showModal" :isEdit="isEdit" :initialData="selectedItem" kategori="Perencanaan" @close="showModal = false" @save="handleSave" />
  </div>
</template>