/**
 * Helper Agregasi & Pemformatan Data Dashboard Beranda
 * SIPeKaK Bidang SDA - Dinas Pekerjaan Umum dan Penataan Ruang Kabupaten Karimun
 * Developer ID / Signature: Oultra29
 */

export const extractApiArray = (settledResult) => {
  if (settledResult?.status !== "fulfilled") return [];
  const data = settledResult.value?.data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data)) return data;
  return [];
};

export const getFisikValue = (item) => {
  const raw =
    item?.realisasi_fisik ??
    item?.progres_fisik ??
    item?.fisik ??
    item?.persentase_fisik ??
    0;
  const num = Number(raw);
  return Number.isFinite(num) ? num : 0;
};

export const formatKategori = (kategori) => {
  if (!kategori) return "";
  const mapKategori = {
    perencanaan: "Perencanaan",
    pengawasan: "Pengawasan",
    konstruksi: "Konstruksi",
  };
  const key = String(kategori).trim().toLowerCase();
  return mapKategori[key] || key.charAt(0).toUpperCase() + key.slice(1);
};

export const formatRupiahDashboard = (val) => {
  if (!val) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(val);
};

export const getStatusBadgeClass = (status) => {
  const s = String(status || "").toLowerCase();
  if (
    s.includes("selesai") ||
    s.includes("lunas") ||
    s.includes("konstruksi")
  ) {
    return "bg-emerald-50 border-emerald-200 text-emerald-800";
  }
  if (s.includes("pengawasan") || s.includes("berjalan")) {
    return "bg-cyan-50 border-cyan-200 text-cyan-800";
  }
  return "bg-amber-50 border-amber-200 text-amber-800";
};

export const computeDashboardData = (
  rawKegiatan,
  dataProgres,
  dataPembayaran,
) => {
  const dataKegiatan = rawKegiatan.filter((item) => Boolean(item.sipd_dpa_id));

  const totalPagu = dataKegiatan.reduce(
    (sum, item) => sum + (Number(item.nilai_kontrak ?? item.anggaran) || 0),
    0,
  );

  const progresFisikAvg =
    dataProgres.length > 0
      ? (
          dataProgres.reduce((sum, item) => sum + getFisikValue(item), 0) /
          dataProgres.length
        ).toFixed(1)
      : "0.0";

  const totalRealisasiKeuanganRp = dataPembayaran.reduce(
    (sum, item) =>
      sum +
      (Number(item.jumlah_pembayaran ?? item.nilai_bayar ?? item.nominal) || 0),
    0,
  );

  const progresKeuanganAvg =
    totalPagu > 0
      ? ((totalRealisasiKeuanganRp / totalPagu) * 100).toFixed(1)
      : "0.0";

  const recentActivities = dataKegiatan.slice(0, 5).map((keg) => {
    const kegNama = String(
      keg.pekerjaan || keg.nama_pekerjaan || keg.nama_kegiatan || "",
    )
      .trim()
      .toLowerCase();

    const matchedProgres = dataProgres.filter(
      (p) =>
        (p.kegiatan_id != null &&
          keg.id != null &&
          String(p.kegiatan_id) === String(keg.id)) ||
        (kegNama &&
          String(p.pekerjaan || p.nama_kegiatan || "")
            .trim()
            .toLowerCase() === kegNama),
    );
    const prog =
      matchedProgres.length > 0
        ? [...matchedProgres].sort(
            (a, b) => Number(b.minggu_ke || 0) - Number(a.minggu_ke || 0),
          )[0]
        : null;

    const pemb = dataPembayaran.find(
      (b) =>
        (b.kegiatan_id != null &&
          keg.id != null &&
          String(b.kegiatan_id) === String(keg.id)) ||
        (kegNama &&
          String(b.pekerjaan || b.nama_kegiatan || "")
            .trim()
            .toLowerCase() === kegNama),
    );

    const paguItem = Number(keg.nilai_kontrak ?? keg.anggaran) || 0;
    const statusKategori = formatKategori(keg.kategori);
    const nilaiBayarItem = Number(
      pemb?.jumlah_pembayaran ?? pemb?.nilai_bayar ?? pemb?.nominal ?? 0,
    );

    return {
      id: keg.id,
      kegiatan: keg.nama_kegiatan || keg.sub_kegiatan || "Pengelolaan SDA",
      pekerjaan: keg.pekerjaan || keg.nama_pekerjaan || "-",
      anggaran: paguItem,
      fisik: prog ? getFisikValue(prog).toFixed(1) : "0.0",
      keuangan:
        pemb && paguItem > 0
          ? ((nilaiBayarItem / paguItem) * 100).toFixed(1)
          : "0.0",
      status:
        pemb?.status ||
        prog?.status ||
        statusKategori ||
        keg.status ||
        "Perencanaan",
    };
  });

  return {
    summary: {
      totalKegiatan: dataKegiatan.length,
      totalAnggaran: totalPagu,
      progresFisikAvg,
      progresKeuanganAvg,
    },
    recentActivities,
  };
};