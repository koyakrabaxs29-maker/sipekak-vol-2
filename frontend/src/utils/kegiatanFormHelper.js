/**
 * Helper Normalisasi & Kalkulasi Formulir Kegiatan SDA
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

export const parseNominalInput = (val) => {
  if (val === null || val === undefined || val === "") return 0;
  if (typeof val === "number") return Number.isFinite(val) ? val : 0;
  const cleaned = String(val)
    .replace(/Rp\.?/gi, "")
    .replace(/\s+/g, "")
    .replace(/\.(?=\d{3}(?:\D|$))/g, "")
    .replace(",", ".");
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
};

export const formatRupiahKegiatan = (val) => {
  const num = Number(val || 0);
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
};

export const normalizeKategoriOption = (val) => {
  if (!val) return "Konstruksi";
  const lower = String(val).trim().toLowerCase();
  if (lower === "pengawasan") return "Pengawasan";
  if (lower === "perencanaan") return "Perencanaan";
  return "Konstruksi";
};

export const hitungTanggalSelesai = (tanggalSpk, jangkaWaktu) => {
  if (!tanggalSpk || !jangkaWaktu) return "";
  const parts = String(tanggalSpk).split("-");
  if (parts.length !== 3) return "";
  const start = new Date(
    Number(parts[0]),
    Number(parts[1]) - 1,
    Number(parts[2]),
  );
  if (isNaN(start.getTime())) return "";
  const days = parseInt(jangkaWaktu) || 0;
  start.setDate(start.getDate() + days);
  const y = start.getFullYear();
  const m = String(start.getMonth() + 1).padStart(2, "0");
  const d = String(start.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const createInitialKegiatanForm = () => ({
  sipd_dpa_id: "",
  nomor_dpa: "",
  kode_program: "",
  nama_program: "",
  kode_kegiatan: "",
  nama_kegiatan_dpa: "",
  kode_sub_kegiatan: "",
  nama_sub_kegiatan: "",
  kode_rekening: "",
  uraian_rekening: "",
  pagu_anggaran: 0,
  kategori: "Konstruksi",
  nama_kegiatan: "",
  sub_kegiatan: "",
  nama_pekerjaan: "",
  lokasi: "",
  nomor_kontrak: "",
  penyedia_jasa: "",
  nilai_kontrak: "",
  tahun_anggaran: "2026",
  sumber_dana: "APBD",
  tanggal_spk: "",
  jangka_waktu: "",
  nama_ppk: "",
  pptk: "",
});

export const mapDetailToKegiatanForm = (d) => {
  const extra = parseJsonSafe(d.extra_data);
  const rawTglSpk = d.tanggal_spk || d.tanggal_kontrak || "";
  const rawTglSelesai = d.tanggal_selesai || d.tanggal_selesai_kontrak || "";
  const cleanTglSpk = rawTglSpk ? String(rawTglSpk).split("T")[0] : "";
  const cleanTglSelesai = rawTglSelesai
    ? String(rawTglSelesai).split("T")[0]
    : "";

  let loadedJangkaWaktu = d.jangka_waktu || "";
  if (!loadedJangkaWaktu && cleanTglSpk && cleanTglSelesai) {
    const s = new Date(cleanTglSpk);
    const e = new Date(cleanTglSelesai);
    if (!isNaN(s.getTime()) && !isNaN(e.getTime())) {
      const diffDays = Math.round((e - s) / (1000 * 60 * 60 * 24));
      if (diffDays >= 0) loadedJangkaWaktu = diffDays;
    }
  }

  const loadedNominal = parseNominalInput(d.nilai_kontrak);
  const cleanedPekerjaan = cleanJudulPaket(
    d.pekerjaan || d.nama_pekerjaan || "",
  );

  return {
    sipd_dpa_id: d.sipd_dpa_id || extra.sipd_dpa_id || "",
    nomor_dpa: d.nomor_dpa || extra.nomor_dpa || "",
    kode_program: d.kode_program || extra.kode_program || "",
    nama_program: d.nama_program || extra.nama_program || "",
    kode_kegiatan: d.kode_kegiatan || extra.kode_kegiatan || "",
    nama_kegiatan_dpa: d.nama_kegiatan_dpa || extra.nama_kegiatan_dpa || "",
    kode_sub_kegiatan: d.kode_sub_kegiatan || extra.kode_sub_kegiatan || "",
    nama_sub_kegiatan: d.nama_sub_kegiatan || d.nama_kegiatan || "",
    kode_rekening: d.kode_rekening || extra.kode_rekening || "",
    uraian_rekening: d.uraian_rekening || extra.uraian_rekening || "",
    pagu_anggaran: Number(d.pagu_anggaran || extra.pagu_anggaran || 0),
    kategori: normalizeKategoriOption(d.kategori),
    nama_kegiatan: d.nama_kegiatan || "",
    sub_kegiatan: d.sub_kegiatan || "",
    nama_pekerjaan: cleanedPekerjaan,
    lokasi: d.lokasi || "",
    nomor_kontrak: d.nomor_kontrak || "",
    penyedia_jasa: d.penyedia_jasa || "",
    nilai_kontrak: loadedNominal > 0 ? String(loadedNominal) : "",
    tahun_anggaran: d.tahun_anggaran ? String(d.tahun_anggaran) : "2026",
    sumber_dana: d.sumber_dana || "APBD",
    tanggal_spk: cleanTglSpk,
    jangka_waktu: loadedJangkaWaktu,
    nama_ppk: d.nama_ppk || d.ppk_nama || "",
    pptk: d.pptk || d.pptk_nama || "",
  };
};