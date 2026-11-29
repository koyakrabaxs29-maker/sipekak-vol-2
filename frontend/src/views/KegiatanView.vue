<script setup>
/**
 * View Rekapitulasi Tabel Kegiatan SDA (Terintegrasi DPA/RKA SIPD RI)
 * Susunan 9 Kolom: No. | Kode Rekening | Kegiatan | Sub Kegiatan | Judul Pekerjaan | Pagu Aktif DPA | Nilai Kontrak | Penyedia Jasa | Aksi
 * Tema Segar Sumber Daya Air (Full-Bleed Tabel Kiri-Kanan, Zero Navy Blue)
 * Developer ID / Signature: Oultra29
 */
import KegiatanRekapTable from "../components/kegiatan/KegiatanRekapTable.vue";
import { useKegiatanList } from "../composables/useKegiatanList";

const {
  kegiatanList,
  loading,
  selectedIds,
  isBulkDeleting,
  activeActionRowId,
  isAllSelected,
  isIndeterminate,
  toggleSelectAll,
  toggleActionMenu,
  closeActionMenu,
  handleEdit,
  handleDelete,
  handleBulkDelete,
} = useKegiatanList();
</script>

<template>
  <KegiatanRekapTable
    :kegiatanList="kegiatanList"
    :loading="loading"
    v-model:selectedIds="selectedIds"
    :isAllSelected="isAllSelected"
    :isIndeterminate="isIndeterminate"
    :isBulkDeleting="isBulkDeleting"
    :activeActionRowId="activeActionRowId"
    @toggle-select-all="toggleSelectAll"
    @bulk-delete="handleBulkDelete"
    @toggle-action-menu="toggleActionMenu"
    @close-action-menu="closeActionMenu"
    @edit="handleEdit"
    @delete="handleDelete"
  />
</template>