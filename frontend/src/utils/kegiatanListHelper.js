/**
 * Helper Normalisasi & Pemformatan 9 Kolom Rekapitulasi Kegiatan SDA
 * SIPeKaK Bidang SDA - Dinas Pekerjaan Umum dan Penataan Ruang Kabupaten Karimun
 * Developer ID / Signature: Oultra29
 */

export const parseJsonSafe = (val) => {
  if (!val) return {};
  if (typeof val === "object") return val;
  try {
    return JSON.parse(val);
  } catch {
    return {};
  }
};

export const cleanJudulPaket = (raw) => {
  return String(raw || "")
    .replace(/^\[\s*-\s*\]\s*[-–]?\s*/, "")
    .replace(/\s+Beban\s+(?:Jasa|Belanja|Modal|Barang|Pegawai)\b.*$/i, "")
    .replace(
      /\s+REHABILITASI\s+SEAWAL\s+DAN\s+BANGUNAN\s+PENGAMAN\s+PANTAI\s+LAINNYA.*$/i,
      "",
    )
    .replace(/\s+Spesifikasi\s*[:\-]?.*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
};

export const getExtra = (item) => parseJsonSafe(item.extra_data);
export const getDpaRaw = (item) => parseJsonSafe(item.sipd_dpa?.raw_sipd_data);

export const getKodeRek = (item) =>
  item.kode_rekening ||
  item.sipd_dpa?.kode_rekening ||
  getExtra(item).kode_rekening ||
  "-";

export const getUraianRek = (item) =>
  item.uraian_rekening ||
  item.sipd_dpa?.uraian_rekening ||
  getExtra(item).uraian_rekening ||
  "-";

export const getKodeSub = (item) =>
  item.kode_sub_kegiatan ||
  item.sipd_dpa?.kode_sub_kegiatan ||
  getExtra(item).kode_sub_kegiatan ||
  "";

export const getKodeKeg = (item) => {
  const direct =
    item.kode_kegiatan ||
    item.sipd_dpa?.kode_kegiatan ||
    getExtra(item).kode_kegiatan ||
    getDpaRaw(item).kode_kegiatan ||
    "";
  if (direct) return direct;
  const sub = getKodeSub(item);
  return sub ? sub.split(".").slice(0, 5).join(".") : "";
};

export const getNamaKeg = (item) =>
  item.sipd_dpa?.nama_kegiatan ||
  getDpaRaw(item).nama_kegiatan ||
  getExtra(item).nama_kegiatan_dpa ||
  item.nama_kegiatan ||
  "-";

export const getNamaSub = (item) => {
  const rawSub =
    item.sipd_dpa?.nama_sub_kegiatan ||
    item.sub_kegiatan ||
    item.nama_kegiatan ||
    "-";
  const kodeSub = getKodeSub(item);
  if (kodeSub && rawSub.startsWith(`${kodeSub} - `)) {
    return rawSub.slice(`${kodeSub} - `.length).trim();
  }
  return rawSub;
};

export const getJudulPekerjaan = (item) => {
  const raw =
    item.pekerjaan ||
    item.judul_pekerjaan ||
    item.nama_pekerjaan ||
    getExtra(item).judul_pekerjaan ||
    "-";
  return cleanJudulPaket(raw) || "-";
};

export const getPaguAktifDpa = (item) => {
  const directPagu = Number(
    item.pagu_anggaran ??
      item.pagu_dpa ??
      getExtra(item).pagu_anggaran ??
      0,
  );
  if (directPagu > 0) return directPagu;

  const rawDpa = getDpaRaw(item);
  const paketList = Array.isArray(rawDpa.paket_list) ? rawDpa.paket_list : [];
  if (paketList.length > 0) {
    const judulLower = getJudulPekerjaan(item).toLowerCase();
    const matched = paketList.find(
      (p) =>
        cleanJudulPaket(p.judul_pekerjaan || p.pekerjaan || "").toLowerCase() ===
        judulLower,
    );
    if (matched) {
      return Number(matched.pagu_sesudah ?? matched.pagu_anggaran ?? 0);
    }
  }

  return Number(item.sipd_dpa?.pagu_aktif ?? 0);
};

export const getNilaiKontrak = (item) =>
  Number(item.nilai_addendum ?? item.nilai_kontrak ?? item.anggaran ?? 0);

export const formatRupiahList = (val) => {
  const num = Number(val || 0);
  if (!Number.isFinite(num)) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
};

export const formatDateShort = (dateStr) => {
  if (!dateStr) return "-";
  const str = String(dateStr).trim();

  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const d = new Date(
      Number(isoMatch[1]),
      Number(isoMatch[2]) - 1,
      Number(isoMatch[3]),
    );
    return d.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  const d = new Date(str);
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};