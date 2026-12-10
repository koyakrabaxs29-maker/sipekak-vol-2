<script setup>
/**
- Tabel Rekap Judul Pekerjaan yang Sudah Dibayar - Dashboard Utama SIPeKaK SDA DPUPR Karimun
- Developer ID / Signature: Oultra29
 */
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";

const router = useRouter();
const items = ref([]);
const loading = ref(true);
const errorMsg = ref("");
const searchQuery = ref("");
const activeFilter = ref("Semua"); // "Semua" | "Lunas"

const formatRupiah = (val) => {
  const num = Number(val) || 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(num);
};

const formatDate = (dateStr) => {
  if (!dateStr) return "-";
  try {
    return new Date(dateStr).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  } catch {
    return dateStr;
  }
};

const fetchRekapTerbayar = async () => {
  try {
    loading.value = true;
    errorMsg.value = "";
    const res = await fetch("https://sipekak-vol-2.vercel.app/api/pembayaran/rekap-terbayar", {
      headers: {
        "X-Developer": "Oultra29",
        ...(localStorage.getItem("token")
          ? { Authorization: `Bearer ${localStorage.getItem("token")}` }
          : {})
      }
    });
    const json = await res.json();
    if (json?.success && Array.isArray(json.data)) {
      items.value = json.data;
    } else {
      items.value = [];
      errorMsg.value = json?.message || "Gagal memuat rekap pekerjaan terbayar.";
    }
  } catch (err) {
    console.error("[Oultra29] Fetch Rekap Terbayar Error:", err);
    errorMsg.value = "Terjadi kesalahan koneksi saat memuat rekap pembayaran.";
  } finally {
    loading.value = false;
  }
};

const filteredItems = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return (items.value || []).filter((row) => {
    if (activeFilter.value === "Lunas" && !row.is_lunas) return false;
    if (!q) return true;
    const judul = String(row.judul_pekerjaan || "").toLowerCase();
    const kegiatan = String(row.nama_kegiatan || "").toLowerCase();
    const penyedia = String(row.penyedia_jasa || "").toLowerCase();
    return judul.includes(q) || kegiatan.includes(q) || penyedia.includes(q);
  });
});

const totalTerbayarFiltered = computed(() =>
  filteredItems.value.reduce((acc, r) => acc + (Number(r.total_terbayar) || 0), 0)
);

onMounted(() => {
  fetchRekapTerbayar();
});
</script>

<template>
  <section
    data-developer-id="Oultra29"
    class="sda-full-bleed bg-white/95 backdrop-blur-xl text-teal-950 border-y border-cyan-200/90 shadow-[0_10px_30px_rgba(6,182,212,0.08)]"
  >
    <div class="sda-inner py-6 space-y-5">
      <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-cyan-100 pb-4">
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
            <h3 class="text-sm sm:text-base font-extrabold uppercase tracking-wider text-teal-950">
              Rekap Pekerjaan yang Sudah Dibayar
            </h3>
          </div>
          <p class="text-xs text-teal-700/85 font-medium">
            Judul pekerjaan otomatis masuk ke Dashboard setelah transaksi pembayaran tercatat di menu Pembayaran.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <span class="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold">
            {{ filteredItems.length }} Pekerjaan
          </span>
          <span class="px-3 py-1.5 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-900 font-mono text-xs font-extrabold">
            Total: {{ formatRupiah(totalTerbayarFiltered) }}
          </span>
          <button
            type="button"
            @click="router.push('/pembayaran')"
            class="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-extrabold uppercase tracking-wider transition cursor-pointer"
          >
            Buka Menu Pembayaran
          </button>
        </div>
      </div>

      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div class="inline-flex rounded-xl bg-cyan-50/90 p-1 border border-cyan-200/80 w-fit">
          <button
            type="button"
            @click="activeFilter = 'Semua'"
            class="px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer"
            :class="activeFilter === 'Semua' ? 'bg-teal-700 text-white shadow-xs' : 'text-teal-800 hover:bg-white/70'"
          >
            Semua Terbayar ({{ items.length }})
          </button>
          <button
            type="button"
            @click="activeFilter = 'Lunas'"
            class="px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer"
            :class="activeFilter === 'Lunas' ? 'bg-emerald-600 text-white shadow-xs' : 'text-teal-800 hover:bg-white/70'"
          >
            Lunas ({{ items.filter((i) => i.is_lunas).length }})
          </button>
        </div>

        <input
          v-model="searchQuery"
          type="text"
          placeholder="Cari judul pekerjaan atau penyedia jasa..."
          class="w-full sm:w-80 px-4 py-2 rounded-xl bg-white border border-cyan-200 text-xs font-medium text-teal-950 placeholder:text-teal-600/50 focus:outline-none focus:ring-2 focus:ring-teal-500"
        />
      </div>

      <div v-if="errorMsg" class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
        {{ errorMsg }}
      </div>

      <div class="overflow-x-auto rounded-xl border border-cyan-200/80">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-cyan-50/80 border-b border-cyan-200 text-[11px] font-extrabold text-teal-900 uppercase tracking-wider">
              <th class="px-4 py-3.5 text-center w-12">No</th>
              <th class="px-5 py-3.5 min-w-[260px]">Judul Pekerjaan</th>
              <th class="px-5 py-3.5 min-w-[170px]">Penyedia Jasa</th>
              <th class="px-5 py-3.5 text-right whitespace-nowrap">Total Dibayar</th>
              <th class="px-5 py-3.5 text-center whitespace-nowrap">Termin / Bayar</th>
              <th class="px-5 py-3.5 text-center whitespace-nowrap">Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-cyan-100 text-xs sm:text-sm font-medium text-teal-950">
            <tr v-if="loading">
              <td colspan="6" class="px-6 py-8 text-center text-teal-700/75 italic">
                Memuat rekap pekerjaan yang sudah dibayar...
              </td>
            </tr>
            <tr v-else-if="filteredItems.length === 0">
              <td colspan="6" class="px-6 py-8 text-center text-teal-700/75 italic">
                Belum ada pekerjaan yang tercatat pembayarannya.
              </td>
            </tr>
            <tr
              v-else
              v-for="(row, idx) in filteredItems"
              :key="row.id || idx"
              class="hover:bg-cyan-50/50 transition"
            >
              <td class="px-4 py-3.5 text-center font-extrabold text-teal-800">
                {{ idx + 1 }}
              </td>
              <td class="px-5 py-3.5">
                <div class="font-bold text-teal-950 leading-snug">
                  {{ row.judul_pekerjaan }}
                </div>
                <div class="text-[11px] text-teal-700/80 mt-0.5">
                  {{ row.nama_kegiatan }}
                </div>
              </td>
              <td class="px-5 py-3.5 text-xs text-teal-900">
                {{ row.penyedia_jasa }}
              </td>
              <td class="px-5 py-3.5 text-right font-mono font-extrabold text-emerald-700 whitespace-nowrap">
                {{ formatRupiah(row.total_terbayar) }}
              </td>
              <td class="px-5 py-3.5 text-center text-xs whitespace-nowrap">
                <div class="font-bold text-teal-900">{{ row.termin_terakhir }}</div>
                <div class="text-[11px] text-teal-700/75">
                  {{ formatDate(row.tanggal_bayar_terakhir) }} &bull; {{ row.jumlah_transaksi }}x
                </div>
              </td>
              <td class="px-5 py-3.5 text-center whitespace-nowrap">
                <span
                  class="px-2.5 py-1 rounded-full text-[11px] font-extrabold border"
                  :class="
                    row.is_lunas
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-cyan-50 text-cyan-800 border-cyan-200'
                  "
                >
                  {{ row.status_bayar }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
</template>