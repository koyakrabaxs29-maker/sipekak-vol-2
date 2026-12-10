<script setup>
/**
- Komponen Area Tabel Rekapitulasi & Lembar Cetak Progres Keuangan - SIPeKaK Bidang SDA DPUPR Kabupaten Karimun
- Tema Segar Sumber Daya Air (Full-Bleed Tabel Kiri-Kanan, Zero Navy Blue)
- Developer ID / Signature: Oultra29
 */
import { ref, computed, watch, onMounted, onBeforeUnmount } from "vue";

const props = defineProps({
  loading: { type: Boolean, default: false },
  filteredProgresList: { type: Array, default: () => [] },
  formatDate: { type: Function, required: true },
  handleEditProgres: { type: Function, required: true },
  handleHapusProgres: { type: Function, required: true }
});

const emit = defineEmits(["refresh"]);

const selectedIds = ref([]);
const isBulkDeleting = ref(false);
const activeActionRowId = ref(null);

const formatRupiah = (val) => {
  const num = Number(val) || 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(num);
};

watch(
  () => props.filteredProgresList,
  (newList) => {
    const validIds = new Set((newList || []).map((item) => item.id));
    selectedIds.value = selectedIds.value.filter((id) => validIds.has(id));
    if (activeActionRowId.value && !validIds.has(activeActionRowId.value)) {
      activeActionRowId.value = null;
    }
  }
);

const isAllSelected = computed(() => {
  return (
    props.filteredProgresList.length > 0 &&
    selectedIds.value.length === props.filteredProgresList.length
  );
});

const isIndeterminate = computed(() => {
  return (
    selectedIds.value.length > 0 &&
    selectedIds.value.length < props.filteredProgresList.length
  );
});

const toggleSelectAll = (event) => {
  if (event.target.checked) {
    selectedIds.value = props.filteredProgresList.map((item) => item.id);
  } else {
    selectedIds.value = [];
  }
};

const toggleActionMenu = (id) => {
  activeActionRowId.value = activeActionRowId.value === id ? null : id;
};

const closeActionMenu = () => {
  activeActionRowId.value = null;
};

const handleKeydown = (e) => {
  if (e.key === "Escape") closeActionMenu();
};

onMounted(() => {
  window.addEventListener("click", closeActionMenu);
  window.addEventListener("keydown", handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener("click", closeActionMenu);
  window.removeEventListener("keydown", handleKeydown);
});

const onDeleteClick = async (item) => {
  closeActionMenu();
  await props.handleHapusProgres(item);
};

const handleBulkDelete = async () => {
  if (selectedIds.value.length === 0) return;
  if (
    !confirm(
      `Hapus ${selectedIds.value.length} catatan progres keuangan yang dipilih secara permanen?`
    )
  ) {
    return;
  }

  isBulkDeleting.value = true;
  try {
    await Promise.all(
      selectedIds.value.map((id) =>
        fetch(`https://sipekak-vol-2.vercel.app/api/progres/${id}`, {
          method: "DELETE",
          headers: {
            "X-Developer": "Oultra29",
            ...(localStorage.getItem("token")
              ? { Authorization: `Bearer ${localStorage.getItem("token")}` }
              : {})
          }
        })
      )
    );
    selectedIds.value = [];
    emit("refresh");
  } catch (err) {
    console.error("[Oultra29] Bulk Delete Progres Keuangan Error:", err);
    alert("Sebagian atau seluruh data progres keuangan gagal dihapus.");
  } finally {
    isBulkDeleting.value = false;
  }
};
</script>

<template>
  <div class="print-area" data-developer-id="Oultra29">
    <div class="hidden print:block text-center border-b-2 border-black pb-4 mb-6">
      <h3 class="text-base font-bold uppercase tracking-wide text-black">
        PEMERINTAH KABUPATEN KARIMUN
      </h3>
      <h2 class="text-lg font-extrabold uppercase tracking-wide text-black">
        DINAS PEKERJAAN UMUM DAN PENATAAN RUANG
      </h2>
      <p class="text-xs italic text-black">
        Jalan Jenderal Sudirman Komplek Perkantoran Gedung Gunung Jantan Lantai 2, Tanjung Balai Karimun
      </p>
      <h4 class="text-xs font-bold uppercase mt-4 underline text-black">
        LAPORAN CAPAIAN PROGRES KEUANGAN BIDANG SUMBER DAYA AIR
      </h4>
    </div>

    <section
      class="sda-full-bleed bg-white/95 backdrop-blur-xl text-teal-950 border-y border-cyan-200/90 shadow-[0_10px_30px_rgba(6,182,212,0.08)] print:w-full print:max-w-none print:static print:left-0 print:translate-x-0 print:border-none print:shadow-none print:bg-white print:text-black"
    >
      <div
        v-if="selectedIds.length > 0"
        class="print:hidden bg-rose-50 border-b border-rose-200"
      >
        <div
          class="sda-inner py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div class="flex items-center gap-2.5 text-xs">
            <span
              class="px-2.5 py-1 rounded-lg bg-rose-100 border border-rose-300 font-extrabold text-rose-800"
            >
              {{ selectedIds.length }} Data Dipilih
            </span>
            <span class="text-rose-800/85 hidden sm:inline font-medium">
              Siap dihapus sekaligus dari daftar capaian progres keuangan.
            </span>
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="selectedIds = []"
              class="px-3 py-1.5 rounded-lg bg-white hover:bg-rose-100/70 text-rose-800 border border-rose-200 text-xs font-bold transition cursor-pointer"
            >
              Batal Pilih
            </button>
            <button
              type="button"
              :disabled="isBulkDeleting"
              @click="handleBulkDelete"
              class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold shadow-xs transition cursor-pointer"
            >
              <span>
                {{
                  isBulkDeleting
                    ? "Menghapus..."
                    : `Hapus Terpilih (${selectedIds.length})`
                }}
              </span>
            </button>
          </div>
        </div>
      </div>

      <div class="sda-inner py-2 print:p-0 print:max-w-none">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse print:text-xs">
            <thead>
              <tr
                class="bg-cyan-50/70 border-b-2 border-cyan-200/80 text-[11px] font-extrabold text-teal-900 uppercase tracking-wider print:bg-gray-100 print:text-black"
              >
                <th class="px-4 py-4 text-center w-11 print:hidden">
                  <input
                    type="checkbox"
                    :checked="isAllSelected"
                    :indeterminate="isIndeterminate"
                    @change="toggleSelectAll"
                    title="Pilih Semua Progres Keuangan"
                    class="w-4 h-4 rounded border-teal-300 text-teal-600 focus:ring-teal-500 cursor-pointer"
                  />
                </th>
                <th class="px-4 py-4 text-center w-12">No</th>
                <th class="px-5 py-4 min-w-[240px]">Nama Pekerjaan / Paket</th>
                <th class="px-5 py-4 text-right whitespace-nowrap">Pagu Anggaran</th>
                <th class="px-5 py-4 text-right whitespace-nowrap">Realisasi Keuangan</th>
                <th class="px-5 py-4 text-center font-extrabold whitespace-nowrap">% Serapan</th>
                <th class="px-5 py-4 text-center whitespace-nowrap">Termin / Update</th>
                <th class="px-5 py-4 min-w-[200px]">Keterangan Keuangan</th>
                <th class="px-5 py-4 text-center whitespace-nowrap">Status</th>
                <th class="px-3 py-4 text-center w-11 print:hidden" title="Opsi">
                  &#8942;
                </th>
              </tr>
            </thead>
            <tbody
              class="divide-y divide-cyan-100 print:divide-gray-400 text-xs sm:text-sm font-medium text-teal-950"
            >
              <tr v-if="loading">
                <td
                  colspan="10"
                  class="px-6 py-10 text-center text-teal-700/75 italic print:text-black"
                >
                  Memuat data progres keuangan...
                </td>
              </tr>
              <tr v-else-if="filteredProgresList.length === 0">
                <td
                  colspan="10"
                  class="px-6 py-10 text-center text-teal-700/75 italic print:text-black"
                >
                  Belum ada catatan progres keuangan atau tidak cocok dengan filter.
                </td>
              </tr>
              <tr
                v-else
                v-for="(item, index) in filteredProgresList"
                :key="item.id || index"
                :class="[
                  selectedIds.includes(item.id)
                    ? 'bg-rose-50/80'
                    : 'hover:bg-cyan-50/50',
                  'transition duration-150'
                ]"
              >
                <td class="px-4 py-4 text-center print:hidden" @click.stop>
                  <input
                    type="checkbox"
                    :value="item.id"
                    v-model="selectedIds"
                    class="w-4 h-4 rounded border-teal-300 text-teal-600 focus:ring-teal-500 cursor-pointer"
                  />
                </td>

                <td class="px-4 py-4 text-center print:text-black">
                  <span
                    class="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-teal-50 border border-teal-200/80 text-teal-800 text-xs font-extrabold print:border-none print:bg-transparent print:text-black"
                  >
                    {{ index + 1 }}
                  </span>
                </td>

                <td
                  class="px-5 py-4 font-bold text-teal-950 print:text-black"
                  @click.stop
                >
                  <button
                    type="button"
                    @click="toggleActionMenu(item.id)"
                    class="group/pkg text-left font-bold text-teal-950 hover:text-cyan-700 transition cursor-pointer focus:outline-none print:text-black print:cursor-default"
                    title="Klik untuk opsi data progres keuangan"
                  >
                    <span
                      class="underline decoration-dotted decoration-teal-400 group-hover/pkg:decoration-cyan-600 underline-offset-4 leading-snug print:no-underline"
                    >
                      {{ item.pekerjaan || item.nama_kegiatan || "-" }}
                    </span>
                  </button>

                  <div
                    v-if="activeActionRowId === item.id"
                    class="print:hidden mt-2 inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-white border border-cyan-200 shadow-lg z-30"
                  >
                    <button
                      type="button"
                      @click="onDeleteClick(item)"
                      class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold transition cursor-pointer"
                    >
                      <span>Hapus</span>
                    </button>
                  </div>
                </td>

                <td class="px-5 py-4 text-right font-mono font-bold text-teal-900 whitespace-nowrap">
                  {{ formatRupiah(item.pagu_anggaran) }}
                </td>

                <td class="px-5 py-4 text-right font-mono font-extrabold text-emerald-700 whitespace-nowrap">
                  {{ formatRupiah(item.realisasi_keuangan) }}
                </td>

                <td class="px-5 py-4 text-center font-mono font-extrabold text-cyan-800 whitespace-nowrap">
                  {{ Number(item.persentase_keuangan ?? 0).toFixed(2) }}%
                </td>

                <td class="px-5 py-4 text-center text-xs whitespace-nowrap">
                  <div class="font-bold text-teal-900">{{ item.termin || "-" }}</div>
                  <div class="text-[11px] text-teal-700/80">
                    {{ formatDate(item.periode_awal || item.tanggal_laporan) }}
                  </div>
                </td>

                <td class="px-5 py-4 text-xs text-teal-900">
                  {{ item.keterangan || "-" }}
                </td>

                <td class="px-5 py-4 text-center whitespace-nowrap">
                  <span
                    class="px-2.5 py-1 rounded-full text-[11px] font-extrabold border"
                    :class="
                      String(item.status || '').includes('Lunas') || Number(item.persentase_keuangan || 0) >= 100
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-cyan-50 text-cyan-800 border-cyan-200'
                    "
                  >
                    {{ item.status || "Dalam Proses Bayar" }}
                  </span>
                </td>

                <td class="px-3 py-4 text-center print:hidden" @click.stop>
                  <button
                    type="button"
                    @click="toggleActionMenu(item.id)"
                    class="p-1.5 rounded-lg hover:bg-cyan-100/70 text-teal-800 cursor-pointer"
                    title="Opsi baris"
                  >
                    &#8942;
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  </div>
</template>