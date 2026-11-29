<!--
  Tabel Riwayat Import & Sinkronisasi SIPD
  SIPeKaK Bidang SDA - DPUPR Kabupaten Karimun
  Developer ID / Signature: Oultra29
-->
<script setup>
import { formatDateTimeSipd } from "../../utils/sipdDpaHelper";

defineProps({
  syncLogs: { type: Array, required: true },
});
</script>

<template>
  <div data-developer-id="Oultra29" class="sda-inner py-2">
    <div class="overflow-x-auto">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr
            class="bg-cyan-50/60 border-b-2 border-cyan-200/80 text-[11px] font-extrabold text-teal-900 uppercase tracking-wider"
          >
            <th class="px-5 py-3.5">Waktu</th>
            <th class="px-5 py-3.5">Metode/File Sumber</th>
            <th class="px-5 py-3.5 text-center">Hasil Baris</th>
            <th class="px-5 py-3.5 text-center">Status</th>
            <th class="px-5 py-3.5">Ringkasan Proses</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-cyan-100 text-xs text-teal-950">
          <tr v-if="syncLogs.length === 0">
            <td
              colspan="5"
              class="px-6 py-10 text-center text-teal-700/75 italic"
            >
              Belum ada riwayat import atau sinkronisasi SIPD.
            </td>
          </tr>
          <tr
            v-for="log in syncLogs"
            :key="log.id"
            class="hover:bg-cyan-50/50"
          >
            <td class="px-5 py-4 font-mono text-teal-800 whitespace-nowrap">
              {{ formatDateTimeSipd(log.createdAt) }}
            </td>
            <td class="px-5 py-4">
              <span class="font-extrabold text-teal-950">{{
                log.metode
              }}</span>
              <p class="text-[11px] text-teal-700/80">
                {{ log.nama_file_sumber || "-" }}
              </p>
            </td>
            <td class="px-5 py-4 text-center font-mono">
              <span class="text-emerald-700 font-extrabold">{{
                log.berhasil
              }}</span>
              / {{ log.total_baris }}
            </td>
            <td class="px-5 py-4 text-center">
              <span
                :class="
                  log.status === 'SUKSES'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                "
                class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border"
              >
                {{ log.status }}
              </span>
            </td>
            <td class="px-5 py-4 text-teal-900">
              {{ log.ringkasan }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>