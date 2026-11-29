/**
 * Parser Akurat DPA / DPPA SIPD-RI (PDF & Excel) - Per-Paket [ - ]
 * - Mengabaikan header Kode Rekening (5.x.xx) & kelompok [ # ] sebagai item paket
 * - Membaca Judul Pekerjaan hanya dari baris [ - ] dan berhenti sebelum komponen SSH/SBU ("Beban ...", "Spesifikasi :", dll.)
 * - Mengambil nilai Pagu Aktif dari kolom "Rincian Perhitungan Sesudah" milik masing-masing paket [ - ]
 * - Memetakan otomatis ke pos: Perencanaan, Pengawasan, atau Konstruksi
 * SIPeKaK Bidang SDA - DPUPR Kabupaten Karimun
 * Developer ID / Signature: Oultra29
 */

const REGEX_NOMINAL_SIPD = /-?\d{1,3}(?:\.\d{3})*,\d{2}/g;
const REGEX_SATUAN_KOMPONEN =
  /\b(\d+(?:[.,]\d+)?\s*(?:Kegiatan|M1|M2|M3|M'|Ls|Paket|Unit|Titik|Org|Hari|Bln))\b/i;

export const parseNominalIndo = (val) => {
  if (typeof val === "number") return Number.isFinite(val) ? Math.round(val) : 0;
  if (!val) return 0;
  const cleaned = String(val)
    .replace(/\./g, "")
    .replace(",", ".")
    .replace(/[^\d.-]/g, "");
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? Math.round(num) : 0;
};

/**
 * Membersihkan judul paket [ - ] agar tidak membawa teks komponen SSH/SBU di bawahnya
 */
export const bersihkanJudulPaketStrip = (rawTitle) => {
  return String(rawTitle || "")
    .replace(/^\[\s*-\s*\]\s*/, "")
    .replace(/\s+Beban\s+Jasa\s+Konsultansi.*$/i, "")
    .replace(/\s+Beban\s+Belanja.*$/i, "")
    .replace(/\s+REHABILITASI\s+SEAWAL\s+DAN\s+BANGUNAN\s+PENGAMAN\s+PANTAI\s+LAINNYA.*$/i, "")
    .replace(/\s+Spesifikasi\s*:.*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
};

/**
 * Klasifikasi otomatis paket [ - ] ke pos Perencanaan, Pengawasan, atau Konstruksi
 */
export const deteksiKategoriPos = (judulPaket, uraianRekening, kodeRekening) => {
  const teks = `${judulPaket || ""} ${uraianRekening || ""}`.toLowerCase();
  if (
    /\b(perencanaan|ded|detail engineering|survey investigasi|sid|feasibility|review desain)\b/i.test(
      teks
    )
  ) {
    return "perencanaan";
  }
  if (/\b(pengawasan|supervisi|manajemen konstruksi)\b/i.test(teks)) {
    return "pengawasan";
  }
  if (/^5\.2\.(03|04\.01|04\.02)/.test(String(kodeRekening || "").trim())) {
    return "konstruksi";
  }
  return "konstruksi";
};

/**
 * Mengekstrak seluruh paket [ - ] dari teks PDF / Excel SIPD-RI
 * @param {string} rawText - Teks mentah hasil ekstraksi dokumen DPA/DPPA
 * @param {number} tahunAnggaran - Tahun anggaran aktif
 * @returns {Array<Object>} Daftar paket [ - ] terstruktur
 */
export function parseSipdDpaPackages(rawText, tahunAnggaran = 2026) {
  const lines = String(rawText || "")
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const isPerubahan = /Rincian Perhitungan Sesudah/i.test(rawText);

  let curKodeKegiatan = "";
  let curNamaKegiatan = "";
  let curKodeSub = "";
  let curNamaSub = "";
  let curKodeRek = "";
  let curUraianRek = "";
  let curSumberDana = "";
  let aktifPaket = null;

  const hasilPaket = [];

  const simpanPaketAktif = () => {
    if (!aktifPaket) return;

    // Jika baris header [ - ] tidak memuat nominal karena line-wrap PDF,
    // jumlahkan nilai kolom "Rincian Perhitungan Sesudah" dari komponen SSH/SBU di bawah paket ini saja.
    if (!aktifPaket.has_header_nominal && aktifPaket.rincian_items.length > 0) {
      aktifPaket.pagu_sebelum = aktifPaket.rincian_items.reduce(
        (sum, item) => sum + item.jumlah_sebelum,
        0
      );
      aktifPaket.pagu_sesudah = aktifPaket.rincian_items.reduce(
        (sum, item) => sum + item.jumlah_sesudah,
        0
      );
    }

    const judulClean = bersihkanJudulPaketStrip(aktifPaket.judul_pekerjaan);
    const kategoriPos = deteksiKategoriPos(
      judulClean,
      aktifPaket.uraian_rekening,
      aktifPaket.kode_rekening
    );

    hasilPaket.push({
      developer_id: "Oultra29",
      tahun_anggaran: Number(tahunAnggaran) || 2026,
      kode_kegiatan: aktifPaket.kode_kegiatan,
      nama_kegiatan: aktifPaket.nama_kegiatan,
      kode_sub_kegiatan: aktifPaket.kode_sub_kegiatan,
      nama_sub_kegiatan: aktifPaket.nama_sub_kegiatan,
      kode_rekening: aktifPaket.kode_rekening,
      uraian_rekening: aktifPaket.uraian_rekening,
      sumber_dana: aktifPaket.sumber_dana,
      judul_pekerjaan: judulClean,
      nama_paket: judulClean,
      kategori: kategoriPos,
      pagu_sebelum: aktifPaket.pagu_sebelum,
      pagu_sesudah: aktifPaket.pagu_sesudah,
      pagu_aktif: aktifPaket.pagu_sesudah, // Nilai dari kolom Rincian Perhitungan Sesudah
      pagu_dpa: aktifPaket.pagu_sesudah,
      selisih_perubahan: aktifPaket.pagu_sesudah - aktifPaket.pagu_sebelum,
      rincian_items: aktifPaket.rincian_items,
    });

    aktifPaket = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Abaikan header tabel berulang saat pergantian halaman PDF
    if (
      /^(Rincian Anggaran Belanja Sub Kegiatan|Satuan Kerja Perangkat Daerah|Rincian Perhitungan Sebelum|Rincian Perhitungan Sesudah|Koefisien Satuan|SIPD-RI:)/i.test(
        line
      )
    ) {
      continue;
    }

    // 1. Deteksi Kegiatan (contoh: 1.03.02.2.01 ...)
    const mKeg = line.match(/^(1\.03\.\d{2}\.\d+\.\d{2})\s+(.+)$/);
    if (mKeg) {
      simpanPaketAktif();
      curKodeKegiatan = mKeg[1];
      curNamaKegiatan = mKeg[2].trim();
      continue;
    }

    // 2. Deteksi Sub Kegiatan (contoh: 1.03.02.2.01.0101 ...)
    const mSub = line.match(/^(1\.03\.\d{2}\.\d+\.\d{2}\.\d{4})\s+(.+)$/);
    if (mSub) {
      simpanPaketAktif();
      curKodeSub = mSub[1];
      curNamaSub = mSub[2].trim();
      if (!curKodeKegiatan) {
        curKodeKegiatan = curKodeSub.split(".").slice(0, 5).join(".");
      }
      continue;
    }

    // 3. Deteksi Kode Rekening (contoh: 5.1.02.02.008.00021 atau 5.2.04.02.004.00005)
    // HANYA menyimpan konteks rekening, TIDAK dijadikan paket pekerjaan dan TIDAK mengambil pagu induknya
    const mRek = line.match(/^(5\.\d+\.\d{2}\.\d{2}\.\d{3}\.\d{5})\s+(.+)$/);
    if (mRek) {
      simpanPaketAktif();
      curKodeRek = mRek[1];
      const sisa = mRek[2];
      const nominals = sisa.match(REGEX_NOMINAL_SIPD) || [];
      curUraianRek =
        nominals.length > 0 ? sisa.slice(0, sisa.indexOf(nominals[0])).trim() : sisa.trim();

      // Jika uraian rekening terpotong ke baris berikutnya (misal kata "Air" di 2.jpg)
      if (nominals.length === 0 && i + 1 < lines.length) {
        const nextLine = lines[i + 1];
        if (!/^(\[|5\.|1\.)/.test(nextLine)) {
          const nextNom = nextLine.match(REGEX_NOMINAL_SIPD) || [];
          const tambahan =
            nextNom.length > 0
              ? nextLine.slice(0, nextLine.indexOf(nextNom[0])).trim()
              : nextLine.trim();
          curUraianRek = `${curUraianRek} ${tambahan}`.trim();
          i++;
        }
      }
      continue;
    }

    // 4. Deteksi Sumber Dana pada blok [ # ]
    if (/^\[\s*#\s*\]/.test(line)) {
      simpanPaketAktif();
      const mSumberInline = line.match(/Sumber Dana\s*:\s*([^0-9-]+?)(?=\s+-?\d|$)/i);
      if (mSumberInline) {
        curSumberDana = mSumberInline[1].trim();
      }
      continue;
    }

    const mSumber = line.match(/^Sumber Dana\s*:\s*([^0-9-]+?)(?=\s+-?\d|$)/i);
    if (mSumber) {
      curSumberDana = mSumber[1].trim();
      continue;
    }

    // 5. Deteksi Baris Paket Pekerjaan bertanda [ - ]
    const mPaket = line.match(/^\[\s*-\s*\]\s*(.+)$/);
    if (mPaket) {
      simpanPaketAktif();

      let teksHeader = mPaket[1].trim();
      let nominals = teksHeader.match(REGEX_NOMINAL_SIPD) || [];

      // Gabungkan baris lanjutan judul [ - ] HANYA jika nominal paket belum muncul
      // dan baris berikutnya BUKAN komponen SSH/SBU ("Beban ...", "REHABILITASI SEAWAL...", "Spesifikasi :", dll.)
      while (nominals.length === 0 && i + 1 < lines.length) {
        const nextLine = lines[i + 1];
        const isBoundary =
          /^(\[|5\.|1\.|Spesifikasi|Jumlah Anggaran|Rincian Anggaran|SIPD-RI|Kode Rekening)/i.test(
            nextLine
          );
        const isKomponenSSH =
          /^(Beban\s+|REHABILITASI\s+SEAWAL)/i.test(nextLine) ||
          REGEX_SATUAN_KOMPONEN.test(nextLine);

        if (isBoundary || isKomponenSSH) break;

        teksHeader = `${teksHeader} ${nextLine}`;
        nominals = teksHeader.match(REGEX_NOMINAL_SIPD) || [];
        i++;
      }

      const judulPaket =
        nominals.length > 0
          ? teksHeader.slice(0, teksHeader.indexOf(nominals[0])).trim()
          : teksHeader.trim();

      let paguSebelum = 0;
      let paguSesudah = 0;
      const hasHeaderNominal = nominals.length > 0;

      if (isPerubahan && nominals.length >= 2) {
        // Kolom [0] = Jumlah Sebelum (69.126.900,00), Kolom [1] = Jumlah Sesudah (69.126.900,00)
        paguSebelum = parseNominalIndo(nominals[0]);
        paguSesudah = parseNominalIndo(nominals[1]);
      } else if (nominals.length >= 1) {
        paguSebelum = parseNominalIndo(nominals[0]);
        paguSesudah = paguSebelum;
      }

      aktifPaket = {
        kode_kegiatan: curKodeKegiatan,
        nama_kegiatan: curNamaKegiatan || curNamaSub,
        kode_sub_kegiatan: curKodeSub,
        nama_sub_kegiatan: curNamaSub,
        kode_rekening: curKodeRek,
        uraian_rekening: curUraianRek,
        sumber_dana: curSumberDana,
        judul_pekerjaan: bersihkanJudulPaketStrip(judulPaket),
        has_header_nominal: hasHeaderNominal,
        pagu_sebelum: paguSebelum,
        pagu_sesudah: paguSesudah,
        rincian_items: [],
      };
      continue;
    }

    // 6. Deteksi Baris Komponen SSH/SBU di bawah paket [ - ] aktif
    if (
      aktifPaket &&
      !/^(Jumlah Anggaran|Rincian Anggaran|Kode Rekening|SIPD-RI|Spesifikasi)/i.test(line)
    ) {
      const nominals = line.match(REGEX_NOMINAL_SIPD) || [];
      if (nominals.length >= 2) {
        let jmlSebelum = 0;
        let jmlSesudah = 0;

        if (isPerubahan && nominals.length >= 4) {
          // Format DPPA Perubahan: [0]=Harga Sebelum, [1]=Jumlah Sebelum, [2]=Harga Sesudah, [3]=Jumlah Sesudah
          jmlSebelum = parseNominalIndo(nominals[1]);
          jmlSesudah = parseNominalIndo(nominals[3]);
        } else {
          // Format DPA Murni: [0]=Harga, [1]=Jumlah
          jmlSebelum = parseNominalIndo(nominals[1]);
          jmlSesudah = jmlSebelum;
        }

        aktifPaket.rincian_items.push({
          uraian: line.slice(0, line.indexOf(nominals[0])).trim(),
          jumlah_sebelum: jmlSebelum,
          jumlah_sesudah: jmlSesudah,
        });
      }
    }
  }

  simpanPaketAktif();
  return hasilPaket;
}