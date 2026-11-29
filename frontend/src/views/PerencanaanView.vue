<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import api from '../services/api';
import KegiatanTable from '../components/kegiatan/KegiatanTable.vue';

const router = useRouter();
const kegiatanList = ref([]);
const loading = ref(true);

const fetchKegiatan = async () => {
  loading.value = true;
  try {
    const res = await api.get('/kegiatan?kategori=perencanaan&tahun=2026');
    kegiatanList.value = res.data?.data || [];
  } catch (err) {
    console.error('[Oultra29] Gagal memuat data Perencanaan:', err);
  } finally {
    loading.value = false;
  }
};

onMounted(fetchKegiatan);

const handleEdit = (id) => {
  router.push(`/kegiatan/edit/${id}`);
};

const handleDelete = async (id) => {
  if (confirm('Apakah Anda yakin ingin menghapus data kegiatan perencanaan ini?')) {
    try {
      await api.delete(`/kegiatan/${id}`);
      alert('Kegiatan perencanaan berhasil dihapus');
      fetchKegiatan();
    } catch (err) {
      alert('Gagal menghapus kegiatan: ' + (err.response?.data?.message || err.message));
    }
  }
};
</script>

<template>
  <div class="space-y-4">
    <KegiatanTable 
      :data="kegiatanList" 
      :loading="loading" 
      @edit="handleEdit" 
      @delete="handleDelete" 
    />
  </div>
</template>