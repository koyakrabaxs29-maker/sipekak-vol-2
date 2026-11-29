/**
 * Pembersih Teks Sub Kegiatan (tanpa kode angka) & Nama Pekerjaan (tanpa ekor rekening/volume SIPD)
 * Developer ID / Signature: Oultra29
 */
export function cleanSubKegiatanText(val) {
  if (!val) return "";
  return String(val)
    .replace(/^\s*\d+(?:\.\d+){2,}\s*[-–—:]?\s*/g, "")
    .trim();
}

export function cleanNamaPekerjaanText(val) {
  if (!val) return "";
  return String(val)
    .replace(/^\[\s*-\s*\]\s*[-–]?\s*/g, "")
    .replace(/\s+Belanja\s+(?:Modal|Jasa|Barang|Pegawai|Operasi)\b.*$/i, "")
    .replace(/\s+Beban\s+(?:Jasa|Belanja|Modal|Barang|Pegawai)\b.*$/i, "")
    .replace(/\s+\d+(?:[.,]\d+)?\s*(?:M2|M3|M'|Meter|Unit|Paket|Ls|Bulan|Hari|Tahun)(?:M2|M3)?\s*[-–\s]*$/i, "")
    .replace(/(\s*-\s*)+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}
