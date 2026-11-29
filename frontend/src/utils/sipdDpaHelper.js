/**
 * Helper Parsing & Normalisasi Data Master DPA/RKA SIPD-RI
 * Susunan 9 Kolom & Ekstraksi Paket Bertanda [ - ]
 * SIPeKaK Bidang SDA - Dinas Pekerjaan Umum dan Penataan Ruang Kabupaten Karimun
 * Developer ID / Signature: Oultra29
 */

const REGEX_NOMINAL_SIPD = /-?\d{1,3}(?:\.\d{3})*,\d{2}/g;

export const parseJsonSafe = (val) => {
  if (!val) return {};
  if (typeof val === "object") return val;
  try {
    return JSON.parse(val);
  } catch {
    return {};
  }
};

export const parseNominalIndo = (str) => {
  if (typeof str === "number") return Number.isFinite(str) ? Math.round(str) : 0;
  if (!str) return 0;
  const cleaned = String(str)
    .replace(/\./g, "")
    .replace(",", ".")
    .replace(/[^\d.-]/g, "");
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? Math.round(num) : 0;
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

export const formatRupiahSipd = (val) => {
  const num = Number(val || 0);
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
};

export const formatDateTimeSipd = (val) => {
  if (!val) return "-";
  return new Date(val).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const deteksiKategoriPos = (
  judulPekerjaan,
  uraianRekening,
  kodeRekening,
) => {
  const teks = `${judulPekerjaan || ""} ${uraianRekening || ""}`.toLowerCase();
  if (
    /\b(perencanaan|ded|detail engineering|survey investigasi|sid|feasibility|review desain)\b/i.test(
      teks,
    )
  ) {
    return "Perencanaan";
  }
  if (/\b(pengawasan|supervisi|manajemen konstruksi)\b/i.test(teks)) {
    return "Pengawasan";
  }
  if (/^5\.2\.(03|04\.01|04\.02)/.test(String(kodeRekening || "").trim())) {
    return "Konstruksi";
  }
  return "Konstruksi";
};

export const extractPaketStripFromText = (rawText) => {
  if (!rawText || typeof rawText !== "string") return [];
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  const isPerubahan = /Rincian Perhitungan Sesudah/i.test(rawText);
  const hasil = [];
  let aktif = null;

  const tutupAktif = () => {
    if (!aktif) return;
    if (aktif.pagu_sesudah === 0 && aktif.sum_item_sesudah > 0) {
      aktif.pagu_sesudah = aktif.sum_item_sesudah;
    }
    aktif.judul_pekerjaan = cleanJudulPaket(aktif.judul_pekerjaan);
    hasil.push(aktif);
    aktif = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (
      /^(5\.\d+\.\d{2}|1\.03\.\d{2}|Jumlah Anggaran|Rincian Anggaran|SIPD-RI)/i.test(
        line,
      )
    ) {
      tutupAktif();
      continue;
    }

    const matchPaket = line.match(/^\[\s*-\s*\]\s*(.+)$/);
    if (matchPaket) {
      tutupAktif();
      let teks = matchPaket[1].trim();
      let nominals = teks.match(REGEX_NOMINAL_SIPD) || [];

      if (nominals.length === 0 && i + 1 < lines.length) {
        const nextLine = lines[i + 1];
        if (
          !/^(\[|5\.|1\.|Spesifikasi|Jumlah Anggaran|Beban\s+|REHABILITASI\s+SEAWAL)/i.test(
            nextLine,
          )
        ) {
          teks = `${teks} ${nextLine}`;
          nominals = teks.match(REGEX_NOMINAL_SIPD) || [];
          i++;
        }
      }

      const judulBersih =
        nominals.length > 0
          ? teks.slice(0, teks.indexOf(nominals[0])).trim()
          : teks.trim();

      let paguSesudah = 0;
      if (isPerubahan && nominals.length >= 2) {
        paguSesudah = parseNominalIndo(nominals[1]);
      } else if (nominals.length >= 1) {
        paguSesudah = parseNominalIndo(nominals[0]);
      }

      aktif = {
        judul_pekerjaan: cleanJudulPaket(judulBersih),
        pagu_sesudah: paguSesudah,
        sum_item_sesudah: 0,
        koefisien_sesudah: "",
      };
      continue;
    }

    if (aktif) {
      const nominals = line.match(REGEX_NOMINAL_SIPD) || [];
      if (nominals.length >= 2) {
        if (isPerubahan && nominals.length >= 4) {
          aktif.sum_item_sesudah += parseNominalIndo(nominals[3]);
        } else {
          aktif.sum_item_sesudah += parseNominalIndo(nominals[1]);
        }
      }
      const matchKoef = line.match(
        /(\d+(?:[.,]\d+)?\s*(?:M1|M2|M3|Ls|Paket|Unit|Titik))/gi,
      );
      if (matchKoef && matchKoef.length > 0) {
        aktif.koefisien_sesudah = matchKoef[matchKoef.length - 1];
      }
    }
  }

  tutupAktif();
  return hasil;
};

export const normalizeDpaList = (list) => {
  const rows = [];
  const safeList = Array.isArray(list) ? list : [];

  for (const item of safeList) {
    const extra = parseJsonSafe(item.raw_sipd_data || item.extra_data);

    const kodeSub = item.kode_sub_kegiatan || extra.kode_sub_kegiatan || "";
    const kodeKeg =
      item.kode_kegiatan ||
      extra.kode_kegiatan ||
      (kodeSub ? kodeSub.split(".").slice(0, 5).join(".") : "");
    const namaKeg =
      item.nama_kegiatan ||
      extra.nama_kegiatan ||
      item.nama_program ||
      extra.nama_program ||
      item.nama_sub_kegiatan ||
      "-";

    const semuaKegiatanTerkait = Array.isArray(item.kegiatan)
      ? item.kegiatan
      : [];

    const arrayPaket = [
      item.paket_list,
      item.daftar_paket,
      item.rincian_paket,
      extra.paket_list,
      extra.rincian_paket,
    ].find((arr) => Array.isArray(arr) && arr.length > 0);

    let daftarPaket = [];

    if (arrayPaket) {
      daftarPaket = arrayPaket
        .map((p) => {
          const rawTitle = String(
            p.judul_pekerjaan ||
              p.nama_paket ||
              p.nama_pekerjaan ||
              p.pekerjaan ||
              p.uraian ||
              "",
          ).trim();
          const cleaned = cleanJudulPaket(rawTitle);
          if (!cleaned) return null;
          return {
            judul_pekerjaan: cleaned,
            pagu_sesudah: parseNominalIndo(
              p.pagu_sesudah ??
                p.jumlah_sesudah ??
                p.pagu_anggaran ??
                p.pagu_aktif ??
                p.pagu_dpa ??
                0,
            ),
            koefisien_sesudah: p.koefisien_sesudah || p.koefisien || "",
            is_paket_strip: p.is_paket_strip !== false,
          };
        })
        .filter(Boolean);
    } else {
      const rawText =
        item.raw_text ||
        item.teks_dpa ||
        extra.raw_text ||
        extra.teks_dpa ||
        "";
      if (rawText && /\[\s*-\s*\]/.test(rawText)) {
        daftarPaket = extractPaketStripFromText(rawText).map((p) => ({
          ...p,
          is_paket_strip: true,
        }));
      }
    }

    if (daftarPaket.length > 0) {
      daftarPaket.forEach((pkt, pIdx) => {
        const targetLower = pkt.judul_pekerjaan.toLowerCase();
        const matchedKeg =
          daftarPaket.length === 1
            ? semuaKegiatanTerkait
            : semuaKegiatanTerkait.filter((k) => {
                const namaK = cleanJudulPaket(
                  k.pekerjaan || k.nama_pekerjaan || k.nama_kegiatan || "",
                ).toLowerCase();
                return (
                  namaK === targetLower ||
                  (targetLower.length >= 25 &&
                    namaK.startsWith(targetLower.slice(0, 35)))
                );
              });

        const totalKontrakPaket = matchedKeg.reduce(
          (sum, k) => sum + Number(k.nilai_addendum ?? k.nilai_kontrak ?? 0),
          0,
        );
        const paguSesudah = Number(pkt.pagu_sesudah || 0);

        rows.push({
          ...item,
          _rowKey: `${item.id}-pkt-${pIdx}`,
          kode_kegiatan: kodeKeg,
          nama_kegiatan: namaKeg,
          judul_pekerjaan: pkt.judul_pekerjaan,
          is_paket_strip: pkt.is_paket_strip,
          koefisien_sesudah: pkt.koefisien_sesudah || "",
          pagu_aktif_sesudah: paguSesudah,
          total_kontrak_paket: totalKontrakPaket,
          sisa_pagu_paket: paguSesudah - totalKontrakPaket,
          matched_kegiatan: matchedKeg,
          auto_kategori: deteksiKategoriPos(
            pkt.judul_pekerjaan,
            item.uraian_rekening,
            item.kode_rekening,
          ),
        });
      });
      continue;
    }

    const rawSingleTitle = String(
      item.judul_pekerjaan ||
        item.nama_paket ||
        extra.judul_pekerjaan ||
        extra.nama_paket ||
        item.nama_pekerjaan ||
        "",
    ).trim();

    const cleanedSingleTitle = cleanJudulPaket(rawSingleTitle);
    const hasExplicitPaketTitle =
      Boolean(cleanedSingleTitle) &&
      cleanedSingleTitle.toLowerCase() !==
        String(item.uraian_rekening || "").toLowerCase().trim();

    const judulTampil = hasExplicitPaketTitle
      ? cleanedSingleTitle
      : item.uraian_rekening || "-";

    const paguSesudah = parseNominalIndo(
      item.pagu_sesudah ??
        extra.pagu_sesudah ??
        item.pagu_aktif ??
        item.pagu_dpa ??
        0,
    );
    const totalKontrak = semuaKegiatanTerkait.reduce(
      (sum, k) => sum + Number(k.nilai_addendum ?? k.nilai_kontrak ?? 0),
      0,
    );

    rows.push({
      ...item,
      _rowKey: `${item.id}`,
      kode_kegiatan: kodeKeg,
      nama_kegiatan: namaKeg,
      judul_pekerjaan: judulTampil,
      is_paket_strip:
        hasExplicitPaketTitle || /^\[\s*-\s*\]/.test(rawSingleTitle),
      koefisien_sesudah: extra.koefisien_sesudah || "",
      pagu_aktif_sesudah: paguSesudah,
      total_kontrak_paket: totalKontrak,
      sisa_pagu_paket: paguSesudah - totalKontrak,
      matched_kegiatan: semuaKegiatanTerkait,
      auto_kategori: deteksiKategoriPos(
        judulTampil,
        item.uraian_rekening,
        item.kode_rekening,
      ),
    });
  }

  return rows;
};