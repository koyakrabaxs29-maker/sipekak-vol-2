<!--
  Tabel Master Rincian DPA / RKA (9 Kolom Terstruktur) & Bar Aksi Massal
  SIPeKaK Bidang SDA - DPUPR Kabupaten Karimun
  Developer ID / Signature: Oultra29
-->
<script setup>
import { formatRupiahSipd } from "../../utils/sipdDpaHelper";

const props = defineProps({
  loading: { type: Boolean, default: false },
  filteredDpaList: { type: Array, required: true },
  selectedDpaIds: { type: Array, default: () => [] },
  isAllDpaSelected: { type: Boolean, default: false },
  isDpaIndeterminate: { type: Boolean, default: false },
  isBulkDeletingDpa: { type: Boolean, default: false },
  activePaketMenuId: { type: [String, Number, null], default: null },
});

const emit = defineEmits([
  "update:selectedDpaIds",
  "toggle-select-all",
  "bulk-delete",
  "toggle-paket-menu",
  "close-menus",
  "buat-paket",
  "edit-paket",
  "hapus-paket",
  "hapus-dpa",
]);

const toggleRowSelection = (id, checked) => {
  if (checked) {
    emit(
      "update:selectedDpaIds",
      Array.from(new Set([...props.selectedDpaIds, id])),
    );
  } else {
    emit(
      "update:selectedDpaIds",
      props.selectedDpaIds.filter((existingId) => existingId !== id),
    );
  }
};
</script>

<template>
  <div data-developer-id="Oultra29">
    <div
      v-if="selectedDpaIds.length > 0"
      class="bg-rose-50 border-b border-rose-200"
    >
      <div
        class="sda-inner py-3 flex flex-wrap items-center justify-between gap-3"
      >
        <div class="flex items-center gap-2.5 text-xs">
          <span
            class="px-2.5 py-1 rounded-lg bg-rose-100 border border-rose-300 font-extrabold text-rose-800"
          >
            {{ selectedDpaIds.length }} Rincian DPA Dipilih
          </span>
          <span class="text-rose-800/85 hidden sm:inline font-medium">
            Siap dihapus sekaligus dari master DPA/RKA.
          </span>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="emit('update:selectedDpaIds', [])"
            class="px-3 py-1.5 rounded-lg bg-white hover:bg-rose-100/70 text-rose-800 border border-rose-200 text-xs font-bold transition cursor-pointer"
          >
            Batal Pilih
          </button>
          <button
            type="button"
            :disabled="isBulkDeletingDpa"
            @click="emit('bulk-delete')"
            class="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-bold shadow-xs transition cursor-pointer"
          >
            {{
              isBulkDeletingDpa
                ? "Menghapus..."
                : `Hapus Terpilih (${selectedDpaIds.length})`
            }}
          </button>
        </div>
      </div>
    </div>

    <div class="sda-inner py-2">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr
              class="bg-cyan-50/60 border-b-2 border-cyan-200/80 text-[11px] font-extrabold text-teal-900 uppercase tracking-wider"
            >
              <th class="px-3 py-3.5 text-center w-10">
                <input
                  type="checkbox"
                  :checked="isAllDpaSelected"
                  :indeterminate="isDpaIndeterminate"
                  @change="emit('toggle-select-all', $event)"
                  title="Pilih Semua Rincian DPA"
                  class="w-4 h-4 rounded border-teal-300 text-teal-600 focus:ring-teal-500 cursor-pointer"
                />
              </th>
              <th class="px-2.5 py-3.5 text-center w-12">No.</th>
              <th class="px-3.5 py-3.5 min-w-[175px]">Kode Rekening</th>
              <th class="px-3.5 py-3.5 min-w-[190px]">Kegiatan</th>
              <th class="px-3.5 py-3.5 min-w-[210px]">Sub Kegiatan</th>
              <th class="px-3.5 py-3.5 min-w-[250px]">Pekerjaan</th>
              <th class="px-3.5 py-3.5 text-right whitespace-nowrap">
                Pagu DPA
              </th>
              <th class="px-3.5 py-3.5 text-right whitespace-nowrap">
                Nilai Kontrak
              </th>
              <th class="px-3.5 py-3.5 text-right whitespace-nowrap">
                Sisa Pagu
              </th>
              <th
                class="px-3.5 py-3.5 text-center whitespace-nowrap min-w-[115px]"
              >
                Aksi
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-cyan-100 text-xs text-teal-950">
            <tr v-if="loading">
              <td
                colspan="10"
                class="px-6 py-10 text-center text-teal-700/75 italic"
              >
                Memuat Rincian DPA/RKA dari SIPD...
              </td>
            </tr>
            <tr v-else-if="filteredDpaList.length === 0">
              <td
                colspan="10"
                class="px-6 py-10 text-center text-teal-700/75 italic"
              >
                Belum ada rincian DPA/RKA untuk tahun anggaran ini. Silakan
                unggah file PDF atau Excel DPA SIPD di panel atas.
              </td>
            </tr>
            <tr
              v-else
              v-for="(item, idx) in filteredDpaList"
              :key="item._rowKey"
              :class="[
                selectedDpaIds.includes(item.id)
                  ? 'bg-rose-50/80'
                  : 'hover:bg-cyan-50/50',
                'transition',
              ]"
            >
              <td class="px-3 py-4 text-center align-top" @click.stop>
                <input
                  type="checkbox"
                  :checked="selectedDpaIds.includes(item.id)"
                  @change="toggleRowSelection(item.id, $event.target.checked)"
                  class="w-4 h-4 rounded border-teal-300 text-teal-600 focus:ring-teal-500 cursor-pointer"
                />
              </td>

              <td class="px-2.5 py-4 text-center align-top">
                <span
                  class="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-teal-50 border border-teal-200/80 text-teal-800 text-[11px] font-extrabold"
                >
                  {{ idx + 1 }}
                </span>
              </td>

              <td class="px-3.5 py-4 align-top">
                <span
                  class="inline-block px-2 py-0.5 rounded bg-amber-50 border border-amber-200 font-mono text-[10px] font-extrabold text-amber-800 mb-1"
                >
                  {{ item.kode_rekening || "-" }}
                </span>
                <p
                  class="text-[11px] text-teal-900/90 font-medium leading-snug"
                >
                  {{ item.uraian_rekening || "-" }}
                </p>
              </td>

              <td class="px-3.5 py-4 align-top">
                <span
                  v-if="item.kode_kegiatan"
                  class="inline-block px-2 py-0.5 rounded bg-teal-50 border border-teal-200 font-mono text-[10px] font-extrabold text-teal-800 mb-1"
                >
                  {{ item.kode_kegiatan }}
                </span>
                <p
                  class="font-semibold text-teal-950 leading-snug text-[11.5px]"
                >
                  {{ item.nama_kegiatan || "-" }}
                </p>
              </td>

              <td class="px-3.5 py-4 align-top">
                <span
                  v-if="item.kode_sub_kegiatan"
                  class="inline-block px-2 py-0.5 rounded bg-cyan-50 border border-cyan-200 font-mono text-[10px] font-extrabold text-cyan-800 mb-1"
                >
                  {{ item.kode_sub_kegiatan }}
                </span>
                <p class="font-bold text-teal-950 leading-snug text-[11.5px]">
                  {{ item.nama_sub_kegiatan || "-" }}
                </p>
                <p class="text-[10.5px] text-teal-700/80 mt-0.5">
                  {{ item.jenis_dokumen || "DPA" }} &bull;
                  {{ item.sumber_dana || "APBD" }}
                </p>
              </td>

              <td class="px-3.5 py-4 align-top" @click.stop>
                <div class="flex items-start gap-1.5">
                  <span
                    v-if="item.is_paket_strip"
                    class="shrink-0 px-1.5 py-0.5 rounded bg-teal-600 text-white font-mono text-[9.5px] font-extrabold mt-0.5"
                    title="Terdeteksi dari baris [ - ] pada dokumen DPA/DPPA"
                  >
                    [ - ]
                  </span>
                  <span
                    v-else
                    class="shrink-0 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300 font-mono text-[9px] font-bold mt-0.5"
                    title="Baris [ - ] belum terdeteksi — silakan re-import PDF/Excel atau klik + Paket"
                  >
                    Rek
                  </span>

                  <p class="font-bold text-teal-950 leading-snug text-[12px]">
                    {{ item.judul_pekerjaan }}
                  </p>
                </div>

                <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span
                    class="px-2 py-0.5 rounded text-[9.5px] font-extrabold uppercase bg-sky-50 text-sky-800 border border-sky-200"
                  >
                    Pos: {{ item.auto_kategori }}
                  </span>
                  <span
                    v-if="item.koefisien_sesudah"
                    class="px-2 py-0.5 rounded bg-cyan-50 border border-cyan-200 text-[9.5px] font-mono font-semibold text-cyan-800"
                  >
                    Vol: {{ item.koefisien_sesudah }}
                  </span>
                </div>

                <div
                  v-if="
                    item.matched_kegiatan && item.matched_kegiatan.length > 0
                  "
                  class="mt-2 space-y-1.5"
                >
                  <div
                    v-for="keg in item.matched_kegiatan"
                    :key="keg.id"
                    class="p-2 rounded-xl bg-teal-50/75 border border-cyan-200/80"
                  >
                    <div class="flex items-center justify-between gap-1">
                      <span
                        class="text-[9.5px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200"
                      >
                        Terkait: {{ keg.kategori || item.auto_kategori }}
                      </span>
                      <button
                        type="button"
                        @click="emit('toggle-paket-menu', keg.id)"
                        class="text-[10px] font-bold text-cyan-700 hover:underline cursor-pointer"
                      >
                        Kelola
                      </button>
                    </div>

                    <button
                      type="button"
                      @click="emit('toggle-paket-menu', keg.id)"
                      class="block w-full text-left text-[11px] font-bold text-teal-950 hover:text-cyan-700 mt-1 transition cursor-pointer focus:outline-none"
                    >
                      <span
                        class="underline decoration-dotted decoration-teal-400 hover:decoration-cyan-600 underline-offset-4"
                      >
                        {{
                          keg.pekerjaan ||
                          keg.nama_pekerjaan ||
                          keg.nama_kegiatan
                        }}
                      </span>
                    </button>

                    <div
                      v-if="activePaketMenuId === keg.id"
                      class="mt-1.5 inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-white border border-cyan-200 shadow-md"
                    >
                      <button
                        type="button"
                        @click="emit('edit-paket', keg.id)"
                        class="px-2.5 py-0.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-bold cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        @click="emit('hapus-paket', keg)"
                        class="px-2.5 py-0.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-bold cursor-pointer"
                      >
                        Hapus
                      </button>
                      <button
                        type="button"
                        @click="emit('close-menus')"
                        class="px-1.5 py-0.5 text-teal-600 hover:bg-teal-50 rounded text-[10px] font-bold cursor-pointer"
                      >
                        &times;
                      </button>
                    </div>
                  </div>
                </div>
              </td>

              <td
                class="px-3.5 py-4 text-right align-top font-mono font-extrabold text-amber-700 whitespace-nowrap"
                title="Nilai dari kolom Rincian Perhitungan Sesudah"
              >
                {{ formatRupiahSipd(item.pagu_aktif_sesudah) }}
              </td>

              <td
                class="px-3.5 py-4 text-right align-top font-mono font-bold text-cyan-700 whitespace-nowrap"
              >
                {{ formatRupiahSipd(item.total_kontrak_paket) }}
              </td>

              <td
                class="px-3.5 py-4 text-right align-top font-mono font-extrabold whitespace-nowrap"
                :class="
                  item.sisa_pagu_paket < 0
                    ? 'text-rose-600'
                    : 'text-emerald-700'
                "
              >
                {{ formatRupiahSipd(item.sisa_pagu_paket) }}
              </td>

              <td
                class="px-3.5 py-4 text-center align-top whitespace-nowrap"
                @click.stop
              >
                <div class="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    @click="emit('buat-paket', item)"
                    title="Kirim Paket [ - ] ke Kegiatan (Perencanaan / Pengawasan / Konstruksi)"
                    class="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-extrabold transition cursor-pointer"
                  >
                    + Paket
                  </button>
                  <button
                    type="button"
                    @click="emit('hapus-dpa', item)"
                    title="Hapus Rincian DPA"
                    class="w-7 h-7 inline-flex items-center justify-center rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 transition cursor-pointer font-bold"
                  >
                    &times;
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
