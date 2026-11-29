/**
- Service Hybrid Parser DPA/RKA (PDF SIPD RI RKA Rincian & Rekap + Excel Matriks/Standar)
- serta Generator Template DPA & Export Pengantar SPP Penatausahaan
- Bidang SDA - DPUPR Kabupaten Karimun
- Developer ID / Signature: Oultra29
 */
const ExcelJS = require('exceljs');
const path = require('path');

const extractCellPrimitive = (val) => {
  if (val === null || val === undefined) return '';
  if (typeof val === 'object') {
    if (val instanceof Date) return val.toISOString().slice(0, 10);
    if (Array.isArray(val.richText)) return val.richText.map((r) => r.text || '').join('');
    if (val.result !== undefined) return extractCellPrimitive(val.result);
    if (val.text !== undefined) return String(val.text);
    return '';
  }
  return val;
};
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Helper konversi angka format Indonesia ("1.664.758.900,00") maupun Excel/EN
const parseNominal = (val) => {
  if (val === null || val === undefined || val === '' || val === '-') return 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;

  let str = String(val)
    .replace(/Rp\.?/gi, '')
    .replace(/\s+/g, '')
    .trim();

  if (!str || str === '-' || str === '0') return 0;

  // Format Indonesia: titik pemisah ribuan, koma desimal (contoh: 1.250.000,00)
  if (/^\-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(str)) {
    str = str.replace(/\./g, '').replace(',', '.');
  } else if (/^\-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(str)) {
    // Format Inggris: koma pemisah ribuan, titik desimal (contoh: 1,250,000.00)
    str = str.replace(/,/g, '');
  } else if (str.includes(',') && !str.includes('.')) {
    str = str.replace(',', '.');
  } else {
    str = str.replace(/[^\d.\-]/g, '');
  }

  const num = parseFloat(str);
  return Number.isFinite(num) ? num : 0;
};

// Ekstrak seluruh nilai nominal format rupiah Indonesia dalam satu baris teks
const extractMoneyList = (text = '') => {
  const matches = [...String(text).matchAll(/(?:Rp\.?\s*)?(\d{1,3}(?:\.\d{3})+(?:,\d{2})|\d+,\d{2})/g)];
  return matches.map((m) => parseNominal(m[1]));
};

// Hapus deretan nominal & label tabel dari teks uraian
const stripMoneyAndTableNoise = (text = '') => {
  return String(text)
    .replace(/(?:Rp\.?\s*)?\(?\d{1,3}(?:\.\d{3})+(?:,\d{2})?\)?/g, ' ')
    .replace(/\b\d+,\d{2}\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

// Deteksi otomatis kategori kegiatan SDA dari uraian rekening / nama paket
const deteksiKategoriKegiatan = (kodeRekening = '', uraian = '') => {
  const teks = `${kodeRekening} ${uraian}`.toLowerCase();
  if (
    teks.includes('perencanaan') ||
    teks.includes('ded') ||
    teks.includes('desain rekayasa') ||
    teks.includes('dokumen lingkungan') ||
    teks.includes('studi kelayakan')
  ) {
    return 'Perencanaan';
  }
  if (teks.includes('pengawasan') || teks.includes('pengawas')) {
    return 'Pengawasan';
  }
  if (
    String(kodeRekening).startsWith('5.2.') ||
    teks.includes('konstruksi') ||
    teks.includes('pembangunan') ||
    teks.includes('rehabilitasi') ||
    teks.includes('normalisasi') ||
    teks.includes('perkuatan tebing') ||
    teks.includes('pelindung pantai') ||
    teks.includes('irigasi')
  ) {
    return 'Konstruksi';
  }
  return 'Konstruksi';
};

// ============================================================================
// 1. PARSER PDF SIPD RI (MENDUKUNG RKA/DPA RINCIAN BELANJA & REKAP SKPD)
// ============================================================================
const parseDpaFromPdfBuffer = async (buffer, defaultTahun, jenisDokumen = 'DPA-MURNI') => {
  let pdfParse;
  try {
    pdfParse = require('pdf-parse');
  } catch (e) {
    throw new Error(
      'Modul pembaca PDF (pdf-parse) belum terpasang di backend. Jalankan: npm install pdf-parse@1.1.1'
    );
  }

  const parsed = await pdfParse(buffer);
  const rawText = parsed.text || '';
  const rawLines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean);

  if (rawLines.length === 0) {
    throw new Error(
      'Teks di dalam file PDF tidak dapat dibaca (kemungkinan hasil scan gambar). Gunakan PDF asli unduhan SIPD RI atau format Excel (.xlsx).'
    );
  }

  // Gabungkan potongan baris kode kolom yang terpecah vertikal oleh pdf-parse
  const lines = [];
  let pendingCodePrefix = '';
  const reCodeOnlyFragment =
    /^(?:[1-9]|[1-9]\s*\d{2}|\d{2}|\d+\.\d{2}|\d{4}|[1-9]\s*\d{2}\s*\d{2}(?:\s*\d+\.\d{2})?)$/;

  for (const l of rawLines) {
    if (reCodeOnlyFragment.test(l)) {
      pendingCodePrefix = pendingCodePrefix ? `${pendingCodePrefix} ${l}` : l;
    } else if (pendingCodePrefix) {
      lines.push(`${pendingCodePrefix} ${l}`);
      pendingCodePrefix = '';
    } else {
      lines.push(l);
    }
  }
  if (pendingCodePrefix) lines.push(pendingCodePrefix);

  let detectedNomorDpa = null;
  const matchNomor = rawText.match(/(?:DPA|DPPA|RKA)\/[A-Z0-9.\-\/]+/i);
  if (matchNomor) detectedNomorDpa = matchNomor[0].trim();

  let detectedTahun = defaultTahun;
  const matchTahun = rawText.match(/Tahun\s+Anggaran\s*[:\-]?\s*(20\d{2})/i);
  if (matchTahun) detectedTahun = Number(matchTahun[1]);

  let currentProgram = { kode: '1.03.02', nama: 'Program Pengelolaan Sumber Daya Air (SDA)' };
  let currentKegiatan = { kode: '1.03.02.2.01', nama: 'Pengelolaan SDA dan Bangunan Pengaman Pantai' };
  let currentSubKegiatan = {
    kode: '1.03.02.2.01.0001',
    nama: 'Sub Kegiatan Bidang Sumber Daya Air (Import PDF SIPD)',
  };
  let defaultSumberDanaHeader = 'APBD';

  const recordsMap = new Map();
  let activeLeafKey = null;
  let leafState = 'NONE'; // 'HEADER' | 'HASH' | 'MINUS' | 'ITEMS'
  let activeMinusObj = null;

  // Regex hierarki Program, Kegiatan, Sub Kegiatan, dan Kode Rekening Belanja SIPD RI (5.x.xx.xx.xxx.xxxxx)
  const reSubKegiatan = /^(?:Sub\s+Kegiatan\s*[:\-]?\s*)?([1-9]\.\d{2}\.\d{2}\.\d+\.\d{2}\.\d{4})\s+(.+)$/i;
  const reKegiatan = /^(?:Kegiatan\s*[:\-]?\s*)?([1-9]\.\d{2}\.\d{2}\.\d+\.\d{2})\s+(.+)$/i;
  const reProgram = /^(?:Program\s*[:\-]?\s*)?([1-9]\.\d{2}\.\d{2})\s+(.+)$/i;
  const reLeafRekening = /^(5\.[1-4]\.\d{2}\.\d{2}\.\d{2,3}\.\d{4,5})\s*(.*)$/;
  const reParentRekening = /^5\.[1-4](?:\.\d{2,3}){0,3}(?:\s+.*)?$/;

  const finalizeActiveMinus = (rec) => {
    if (!rec || !activeMinusObj) return;
    const rawName = activeMinusObj.lines
      .join(' ')
      .replace(/Spesifikasi\s*[:\-]?.*/i, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (rawName && rawName !== '-' && rawName !== '--') {
      const sebelum = activeMinusObj.amounts[0] || 0;
      const sesudah =
        activeMinusObj.amounts.length >= 2 ? activeMinusObj.amounts[1] : sebelum;
      rec._minusCandidates.push({
        pekerjaan: rawName,
        pagu_anggaran: sesudah,
      });
    }
    activeMinusObj = null;
  };

  // MODE A: Parsing RKA / DPA Rincian Belanja Sub Kegiatan (format asli SIPD RI)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Abaikan header/footer halaman PDF
    if (
      /^(?:Rincian Anggaran Belanja|Satuan Kerja Perangkat Daerah|Kode Rekening|Uraian|Koefisien|Rincian Perhitungan|Harga \(Rp\)|Jumlah \(Rp\)|Bertambah \/|\(Berkurang\)|Formulir|RKA-BELANJA|DPA-BELANJA|Pembahasan|Tanggal|Catatan|Tim Anggaran|Pemerintahan Daerah|No Nama NIP)/i.test(
        line
      )
    ) {
      continue;
    }

    // Deteksi Sumber Dana (baik di header dokumen maupun di bawah [#] per rekening)
    const sdMatch = line.match(/^Sumber\s+(?:Dana|Pendanaan)\s*[:\-]?\s*(.+)$/i);
    if (sdMatch) {
      const sdVal = sdMatch[1].trim();
      if (activeLeafKey && recordsMap.has(activeLeafKey)) {
        recordsMap.get(activeLeafKey).sumber_dana = sdVal;
      } else {
        defaultSumberDanaHeader = sdVal;
      }
      continue;
    }

    const mSub = line.match(reSubKegiatan);
    if (mSub) {
      if (activeLeafKey && recordsMap.has(activeLeafKey)) {
        finalizeActiveMinus(recordsMap.get(activeLeafKey));
      }
      currentSubKegiatan = {
        kode: mSub[1].trim(),
        nama: stripMoneyAndTableNoise(mSub[2]),
      };
      activeLeafKey = null;
      leafState = 'NONE';
      continue;
    }

    const mKeg = line.match(reKegiatan);
    if (mKeg) {
      currentKegiatan = {
        kode: mKeg[1].trim(),
        nama: stripMoneyAndTableNoise(mKeg[2]),
      };
      continue;
    }

    const mProg = line.match(reProgram);
    if (mProg) {
      currentProgram = {
        kode: mProg[1].trim(),
        nama: stripMoneyAndTableNoise(mProg[2]),
      };
      continue;
    }

    // Baris Kode Rekening Belanja Detail (6 segmen: 5.1.02.01.001.00024 / 5.2.04.02.004.00005)
    const mRek = line.match(reLeafRekening);
    if (mRek) {
      if (activeLeafKey && recordsMap.has(activeLeafKey)) {
        finalizeActiveMinus(recordsMap.get(activeLeafKey));
      }

      const kodeRek = mRek[1].trim();
      const restText = mRek[2].trim();
      const moneyVals = extractMoneyList(restText);
      const cleanUraian = stripMoneyAndTableNoise(restText);

      const sebelum = moneyVals[0] || 0;
      const sesudah = moneyVals.length >= 2 ? moneyVals[1] : sebelum;

      const key = `${currentSubKegiatan.kode}__${kodeRek}`;
      activeLeafKey = key;
      leafState = 'HEADER';

      if (!recordsMap.has(key)) {
        recordsMap.set(key, {
          kode_program: currentProgram.kode,
          nama_program: currentProgram.nama,
          kode_kegiatan: currentKegiatan.kode,
          nama_kegiatan: currentKegiatan.nama,
          kode_sub_kegiatan: currentSubKegiatan.kode,
          nama_sub_kegiatan: currentSubKegiatan.nama,
          kode_rekening: kodeRek,
          uraian_rekening: cleanUraian,
          sumber_dana: defaultSumberDanaHeader,
          pagu_murni: sebelum,
          pagu_pergeseran: jenisDokumen === 'DPA-PERGESERAN' ? sesudah : null,
          pagu_perubahan: jenisDokumen === 'DPA-PERUBAHAN' ? sesudah : null,
          pagu_aktif: sesudah,
          paket_list: [],
          _hashTitle: '',
          _minusCandidates: [],
        });
      } else if (sesudah > 0) {
        const existing = recordsMap.get(key);
        existing.pagu_murni = sebelum;
        existing.pagu_aktif = sesudah;
      }
      continue;
    }

    // Baris Rekening Induk (5.1, 5.1.02, 5.1.02.01, 5.1.02.01.001, 5.2, dll.)
    if (reParentRekening.test(line)) {
      if (activeLeafKey && recordsMap.has(activeLeafKey)) {
        finalizeActiveMinus(recordsMap.get(activeLeafKey));
      }
      activeLeafKey = null;
      leafState = 'NONE';
      continue;
    }

    // Baris di dalam blok Kode Rekening Belanja Detail aktif
    if (activeLeafKey && recordsMap.has(activeLeafKey)) {
      const rec = recordsMap.get(activeLeafKey);

      // Baris kelompok [#]
      if (/^\[\s*#\s*\]/.test(line)) {
        finalizeActiveMinus(rec);
        leafState = 'HASH';
        const hashRaw = line.replace(/^\[\s*#\s*\]\s*/, '');
        const hashClean = stripMoneyAndTableNoise(hashRaw);
        if (hashClean && hashClean !== '-') {
          rec._hashTitle = hashClean;
        }
        continue;
      }

      // Baris sub-paket [-]
      if (/^\[\s*\-\s*\]/.test(line)) {
        finalizeActiveMinus(rec);
        leafState = 'MINUS';
        const minusRaw = line.replace(/^\[\s*\-\s*\]\s*[-–]?\s*/, '');
        const moneyVals = extractMoneyList(minusRaw);
        const minusClean = stripMoneyAndTableNoise(minusRaw);
        activeMinusObj = {
          lines: minusClean && minusClean !== '-' ? [minusClean] : [],
          amounts: moneyVals,
        };
        continue;
      }

      // Lanjutan baris judul/nominal rekening sebelum muncul [#] (contoh: teks uraian 2 baris di PDF)
      if (leafState === 'HEADER') {
        const moneyVals = extractMoneyList(line);
        const extraText = stripMoneyAndTableNoise(line);
        if (extraText) {
          rec.uraian_rekening = `${rec.uraian_rekening} ${extraText}`.trim();
        }
        if (moneyVals.length > 0 && rec.pagu_aktif === 0) {
          const sebelum = moneyVals[0] || 0;
          const sesudah = moneyVals.length >= 2 ? moneyVals[1] : sebelum;
          rec.pagu_murni = sebelum;
          rec.pagu_aktif = sesudah;
          if (jenisDokumen === 'DPA-PERGESERAN') rec.pagu_pergeseran = sesudah;
          if (jenisDokumen === 'DPA-PERUBAHAN') rec.pagu_perubahan = sesudah;
        }
        continue;
      }

      // Lanjutan baris di dalam blok [-] sebelum masuk rincian satuan/koefisien
      if (leafState === 'MINUS' && activeMinusObj) {
        if (
          /^(?:Spesifikasi|Koefisien|\d+\s+(?:Kotak|Buah|Dos|Rim|Lembar|Orang|Kegiatan|M1|M2|M3|Paket|Unit|Set|Ls)\b)/i.test(
            line
          )
        ) {
          finalizeActiveMinus(rec);
          leafState = 'ITEMS';
          continue;
        }
        const moneyVals = extractMoneyList(line);
        const extraText = stripMoneyAndTableNoise(line);
        if (moneyVals.length > 0 && activeMinusObj.amounts.length === 0) {
          activeMinusObj.amounts = moneyVals;
        }
        if (extraText && extraText !== '-') {
          activeMinusObj.lines.push(extraText);
        }
      }
    }
  }

  if (activeLeafKey && recordsMap.has(activeLeafKey)) {
    finalizeActiveMinus(recordsMap.get(activeLeafKey));
  }

  // MODE B: Parsing Dokumen "REKAPITULASI RKA/DPA-BELANJA SKPD" (Kolom Kode Terpisah / Tanpa Spasi)
  if (recordsMap.size === 0) {
    const reRekapSub =
      /^([1-9])\s*(\d{2})\s*(?:(\d{2})\s*(\d+\.\d{2})|(\d+\.\d{2})\s*(\d{2}))\s*(\d{4})\s*(.*)$/;
    const reRekapKeg =
      /^([1-9])\s*(\d{2})\s*(?:(\d{2})\s*(\d+\.\d{2})|(\d+\.\d{2})\s*(\d{2}))\s*([A-Za-z].+)$/;
    const reRekapProg = /^([1-9])\s*(\d{2})\s*(\d{2})\s*([A-Za-z].+)$/;
    const reRp = /Rp\.?\s*(\d{1,3}(?:\.\d{3})+(?:,\d{2})?)/gi;

    let pendingSubs = [];
    let bufferLines = [];

    const extractTuplesForSubs = (moneyArr, count) => {
      const tuples = [];
      let idx = 0;
      for (let s = 0; s < count; s++) {
        if (idx >= moneyArr.length) {
          tuples.push({ op: 0, mod: 0 });
          continue;
        }
        if (
          idx + 3 < moneyArr.length &&
          Math.abs(moneyArr[idx] + moneyArr[idx + 1] - moneyArr[idx + 2]) <= 1
        ) {
          tuples.push({ op: moneyArr[idx], mod: moneyArr[idx + 1] });
          idx += 4;
        } else if (
          idx + 2 < moneyArr.length &&
          Math.abs(moneyArr[idx] - moneyArr[idx + 1]) <= 1
        ) {
          tuples.push({ single: moneyArr[idx] });
          idx += 3;
        } else if (
          idx + 1 < moneyArr.length &&
          Math.abs(moneyArr[idx] - moneyArr[idx + 1]) <= 1
        ) {
          tuples.push({ single: moneyArr[idx] });
          idx += 2;
        } else {
          tuples.push({ single: moneyArr[idx] });
          idx += 1;
        }
      }
      return tuples;
    };

    const flushRekapBlock = () => {
      if (pendingSubs.length === 0) return;

      const joined = bufferLines.join(' ');
      const moneyMatches = [...joined.matchAll(reRp)].map((m) => parseNominal(m[1]));

      let sumberDana = 'APBD';
      if (/Dana Alokasi Khusus/i.test(joined)) sumberDana = 'Dana Alokasi Khusus (DAK)';
      else if (/Dana Alokasi Umum/i.test(joined)) sumberDana = 'Dana Alokasi Umum (DAU)';
      else if (/Dana Bagi Hasil/i.test(joined)) sumberDana = 'Dana Bagi Hasil (DBH)';
      else if (/PENDAPATAN ASLI DAERAH/i.test(joined)) sumberDana = 'PENDAPATAN ASLI DAERAH (PAD)';

      const cleanBlockText = joined
        .replace(/Rp\.?\s*\d{1,3}(?:\.\d{3})+(?:,\d{2})?\.?/gi, '')
        .replace(/PENDAPATAN\s+ASLI\s+DAERAH\s*\(PAD\)/gi, '')
        .replace(/Dana\s+Alokasi\s+(?:Umum|Khusus)\s*\([A-Z]+\)/gi, '')
        .replace(/DAU\s+Tambahan[^.]*/gi, '')
        .replace(/(?:Semua\s+Kota\/Kab|Kota\s+[A-Za-z]+|Kab\.\s*[A-Za-z]+)[^A-Z0-9]*/gi, '')
        .replace(/\s+/g, ' ')
        .trim();

      const tuples = extractTuplesForSubs(moneyMatches, pendingSubs.length);

      pendingSubs.forEach((subItem, idx) => {
        const inlineClean = (subItem.inlineText || '')
          .replace(/Rp\.?\s*\d{1,3}(?:\.\d{3})+(?:,\d{2})?\.?/gi, '')
          .replace(/PENDAPATAN\s+ASLI\s+DAERAH\s*\(PAD\)/gi, '')
          .replace(/\s+/g, ' ')
          .trim();

        const namaSub =
          inlineClean ||
          (pendingSubs.length === 1 ? cleanBlockText : '') ||
          `Sub Kegiatan ${subItem.kode}`;

        const t = tuples[idx] || { op: 0, mod: 0 };
        let belanjaOperasi = t.op || 0;
        let belanjaModal = t.mod || 0;

        if (t.single && t.single > 0) {
          const isModal = /pengadaan|pembangunan|rehabilitasi|perkuatan|irigasi|pantai|sarana dan prasarana/i.test(
            namaSub
          );
          if (isModal) belanjaModal = t.single;
          else belanjaOperasi = t.single;
        }

        if (belanjaOperasi > 0) {
          const kodeRekOp = '5.1.00.00.000.00000';
          recordsMap.set(`${subItem.kode}__${kodeRekOp}`, {
            kode_program: currentProgram.kode,
            nama_program: currentProgram.nama,
            kode_kegiatan: currentKegiatan.kode,
            nama_kegiatan: currentKegiatan.nama,
            kode_sub_kegiatan: subItem.kode,
            nama_sub_kegiatan: namaSub,
            kode_rekening: kodeRekOp,
            uraian_rekening: `Rekap Belanja Operasi - ${namaSub}`,
            sumber_dana: sumberDana,
            pagu_murni: belanjaOperasi,
            pagu_pergeseran: null,
            pagu_perubahan: null,
            pagu_aktif: belanjaOperasi,
            paket_list: [],
          });
        }

        if (belanjaModal > 0) {
          const kodeRekMod = '5.2.00.00.000.00000';
          recordsMap.set(`${subItem.kode}__${kodeRekMod}`, {
            kode_program: currentProgram.kode,
            nama_program: currentProgram.nama,
            kode_kegiatan: currentKegiatan.kode,
            nama_kegiatan: currentKegiatan.nama,
            kode_sub_kegiatan: subItem.kode,
            nama_sub_kegiatan: namaSub,
            kode_rekening: kodeRekMod,
            uraian_rekening: `Rekap Belanja Modal - ${namaSub}`,
            sumber_dana: sumberDana,
            pagu_murni: belanjaModal,
            pagu_pergeseran: null,
            pagu_perubahan: null,
            pagu_aktif: belanjaModal,
            paket_list: [],
          });
        }
      });

      pendingSubs = [];
      bufferLines = [];
    };

    for (const line of lines) {
      const mSub = line.match(reRekapSub);
      if (mSub) {
        if (pendingSubs.length > 0 && /Rp\.?\s*\d/i.test(bufferLines.join(' '))) {
          flushRekapBlock();
        }
        const progPart = mSub[3] || mSub[6];
        const kegPart = mSub[4] || mSub[5];
        const kodeSub = `${mSub[1]}.${mSub[2]}.${progPart}.${kegPart}.${mSub[7]}`;
        const rest = (mSub[8] || '').trim();
        pendingSubs.push({ kode: kodeSub, inlineText: rest });
        if (rest) bufferLines.push(rest);
        continue;
      }

      const mKeg = line.match(reRekapKeg);
      if (mKeg) {
        flushRekapBlock();
        const progPart = mKeg[3] || mKeg[6];
        const kegPart = mKeg[4] || mKeg[5];
        currentKegiatan = {
          kode: `${mKeg[1]}.${mKeg[2]}.${progPart}.${kegPart}`,
          nama: mKeg[7].trim(),
        };
        continue;
      }

      const mProg = line.match(reRekapProg);
      if (mProg) {
        flushRekapBlock();
        currentProgram = {
          kode: `${mProg[1]}.${mProg[2]}.${mProg[3]}`,
          nama: mProg[4].trim(),
        };
        continue;
      }

      if (pendingSubs.length > 0) {
        if (/^(?:Kode|Uraian|Sumber Dana|Jumlah|RENCANA KERJA|DOKUMEN PELAKSANAAN)/i.test(line)) {
          continue;
        }
        bufferLines.push(line);
      }
    }
    flushRekapBlock();
  }

  // Finalisasi paket_list & bersihkan properti internal parser
  const items = Array.from(recordsMap.values()).map((rec) => {
    const minusList = Array.isArray(rec._minusCandidates) ? rec._minusCandidates : [];
    const activeMinus = minusList.filter((m) => Number(m.pagu_anggaran || 0) > 0);
    const chosenMinus = activeMinus.length > 0 ? activeMinus : minusList;

    if (chosenMinus.length > 0) {
      rec.paket_list = chosenMinus.map((m) => ({
        pekerjaan: m.pekerjaan,
        lokasi: 'Kabupaten Karimun',
        pagu_anggaran: Number(m.pagu_anggaran || 0) > 0 ? Number(m.pagu_anggaran) : rec.pagu_aktif,
        kategori: deteksiKategoriKegiatan(rec.kode_rekening, `${rec.uraian_rekening} ${m.pekerjaan}`),
      }));
    } else if (rec._hashTitle) {
      rec.paket_list = [
        {
          pekerjaan: rec._hashTitle,
          lokasi: 'Kabupaten Karimun',
          pagu_anggaran: rec.pagu_aktif,
          kategori: deteksiKategoriKegiatan(rec.kode_rekening, `${rec.uraian_rekening} ${rec._hashTitle}`),
        },
      ];
    }

    if (!rec.uraian_rekening) {
      rec.uraian_rekening = rec._hashTitle || `Rekening ${rec.kode_rekening}`;
    }

    delete rec._hashTitle;
    delete rec._minusCandidates;
    return rec;
  });

  if (items.length === 0) {
    throw new Error(
      'Tidak ditemukan baris Kode Rekening Belanja maupun Rekap Sub Kegiatan di dalam file PDF tersebut.'
    );
  }

  return {
    items,
    detectedNomorDpa,
    detectedTahun,
    metode: 'IMPORT_PDF',
  };
};

// ============================================================================
// 2. PARSER EXCEL (MENDUKUNG MATRIKS BIDANG SDA & EKSPOR/TEMPLATE SIPD RI)
// ============================================================================
const parseDpaFromExcelBuffer = async (buffer, defaultTahun, jenisDokumen) => {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) {
    throw new Error('File Excel kosong dan tidak memiliki lembar kerja (sheet).');
  }

  const rows = [];
  sheet.eachRow({ includeEmpty: true }, (row, rowNumber) => {
    const arr = [];
    const colCount = Math.max(row.cellCount, sheet.columnCount || 0);
    for (let c = 1; c <= colCount; c++) {
      arr.push(extractCellPrimitive(row.getCell(c).value));
    }
    rows[rowNumber - 1] = arr;
  });
  for (let i = 0; i < rows.length; i++) {
    if (!rows[i]) rows[i] = [];
  }

  let headerRowIdx = -1;
  const colMap = {
    kode: -1,
    no: -1,
    uraian: -1,
    lokasi: -1,
    kodeSub: -1,
    namaSub: -1,
    sumberDana: -1,
    paguSingle: -1,
    apbdMurni: -1,
    pergeseran: -1,
    apbdP: -1,
  };

  for (let r = 0; r < Math.min(rows.length, 60); r++) {
    const row = rows[r].map((c) => String(c || '').replace(/\s+/g, ' ').trim());
    const upperRow = row.map((c) => c.toUpperCase());

    const idxKode = upperRow.findIndex(
      (c) =>
        c === 'KODE' ||
        c === 'KODE REKENING' ||
        c === 'NO. REKENING' ||
        c.includes('KODE PROGRAM')
    );
    const idxUraian = upperRow.findIndex(
      (c) =>
        c === 'URAIAN' ||
        c === 'URAIAN REKENING' ||
        c === 'PROGRAM / KEGIATAN' ||
        c === 'PROGRAM/KEGIATAN' ||
        c.includes('URAIAN BELANJA')
    );

    if (idxKode !== -1 && idxUraian !== -1) {
      headerRowIdx = r;
      colMap.kode = idxKode;
      colMap.uraian = idxUraian;
      colMap.no = upperRow.findIndex((c) => c === 'NO' || c === 'NO.');
      colMap.lokasi = upperRow.findIndex((c) => c.includes('LOKASI'));
      colMap.kodeSub = upperRow.findIndex((c) => c.includes('KODE SUB'));
      colMap.namaSub = upperRow.findIndex((c) => c.includes('NAMA SUB'));
      colMap.sumberDana = upperRow.findIndex((c) => c === 'SUMBER DANA');
      colMap.paguSingle = upperRow.findIndex(
        (c) => c === 'PAGU' || c === 'JUMLAH' || c === 'ANGGARAN' || c === 'PAGU ANGGARAN'
      );

      const subHeaderUpper = (rows[r + 1] || []).map((c) =>
        String(c || '').replace(/\s+/g, ' ').trim().toUpperCase()
      );

      const findTierCol = (keyword) => {
        const i1 = upperRow.findIndex((c) => c.includes(keyword));
        if (i1 !== -1) return i1;
        return subHeaderUpper.findIndex((c) => c.includes(keyword));
      };

      colMap.apbdMurni = findTierCol('APBD MURNI');
      colMap.pergeseran = findTierCol('PERGESERAN');
      colMap.apbdP = findTierCol('APBD-P');
      break;
    }
  }

  const hasPaguCol =
    colMap.paguSingle !== -1 ||
    colMap.apbdMurni !== -1 ||
    colMap.pergeseran !== -1 ||
    colMap.apbdP !== -1;

  if (headerRowIdx === -1 || !hasPaguCol) {
    throw new Error(
      'Struktur header tabel DPA/RKA tidak dikenali. Pastikan file memiliki kolom Kode / Kode Rekening, Uraian / Program & Kegiatan, dan Jumlah / Pagu / APBD MURNI.'
    );
  }

  const isMatrixMode = colMap.apbdMurni !== -1 || colMap.pergeseran !== -1 || colMap.apbdP !== -1;
  const startRow = isMatrixMode ? headerRowIdx + 2 : headerRowIdx + 1;

  let currentProgram = { kode: '1.03.02', nama: 'Program Pengelolaan Sumber Daya Air (SDA)' };
  let currentKegiatan = { kode: '1.03.02.2.01', nama: 'Pengelolaan SDA dan Bangunan Pengaman Pantai' };
  let currentSubKegiatan = {
    kode: '1.03.02.2.01.0001',
    nama: 'Sub Kegiatan Bidang Sumber Daya Air',
  };

  const recordsMap = new Map();
  let activeLeafKey = null;

  for (let r = startRow; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.every((cell) => String(cell || '').trim() === '')) continue;

    // Mode 1: Template Datar
    if (colMap.kodeSub !== -1 && colMap.kode !== colMap.kodeSub) {
      const kodeSub = String(row[colMap.kodeSub] || '').trim();
      const namaSub =
        colMap.namaSub !== -1 ? String(row[colMap.namaSub] || '').trim() : kodeSub;
      const kodeRek = String(row[colMap.kode] || '').trim();
      const uraian = String(row[colMap.uraian] || '').trim();
      const sumber =
        colMap.sumberDana !== -1 ? String(row[colMap.sumberDana] || 'APBD').trim() : 'APBD';
      const pagu = parseNominal(row[colMap.paguSingle]);

      if (!kodeSub || !kodeRek) continue;
      const key = `${kodeSub}__${kodeRek}`;

      recordsMap.set(key, {
        kode_program: kodeSub.split('.').slice(0, 3).join('.'),
        nama_program: currentProgram.nama,
        kode_kegiatan: kodeSub.split('.').slice(0, 5).join('.'),
        nama_kegiatan: currentKegiatan.nama,
        kode_sub_kegiatan: kodeSub,
        nama_sub_kegiatan: namaSub,
        kode_rekening: kodeRek,
        uraian_rekening: uraian,
        sumber_dana: sumber || 'APBD',
        pagu_murni: pagu,
        pagu_pergeseran: jenisDokumen === 'DPA-PERGESERAN' ? pagu : null,
        pagu_perubahan: jenisDokumen === 'DPA-PERUBAHAN' ? pagu : null,
        pagu_aktif: pagu,
        paket_list: [
          {
            pekerjaan: uraian,
            lokasi:
              colMap.lokasi !== -1
                ? String(row[colMap.lokasi] || 'Kabupaten Karimun').trim()
                : 'Kabupaten Karimun',
            pagu_anggaran: pagu,
            kategori: deteksiKategoriKegiatan(kodeRek, uraian),
          },
        ],
      });
      continue;
    }

    // Mode 2: Matriks Anggaran Bidang SDA & Ekspor Hierarki SIPD RI
    const rawKode = String(row[colMap.kode] || '').replace(/\s+/g, '').trim();
    const rawNo = colMap.no !== -1 ? String(row[colMap.no] || '').trim() : '';
    const uraian = String(row[colMap.uraian] || '').replace(/\s+/g, ' ').trim();
    const lokasi =
      colMap.lokasi !== -1
        ? String(row[colMap.lokasi] || '').replace(/\s+/g, ' ').trim()
        : 'Kabupaten Karimun';

    if (rawKode === '1' && uraian === '3') continue;

    if (/^[1-9]\.\d{2}\.\d{2}$/.test(rawKode)) {
      currentProgram = { kode: rawKode, nama: uraian };
      activeLeafKey = null;
      continue;
    }

    if (/^[1-9]\.\d{2}\.\d{2}\.\d+\.\d{2}$/.test(rawKode)) {
      currentKegiatan = { kode: rawKode, nama: uraian };
      activeLeafKey = null;
      continue;
    }

    if (/^[1-9]\.\d{2}\.\d{2}\.\d+\.\d{2}\.\d{4}$/.test(rawKode)) {
      currentSubKegiatan = {
        kode: rawKode,
        nama: uraian.replace(/^Sub\s+Kegiatan\s+/i, '').trim(),
      };
      activeLeafKey = null;
      continue;
    }

    // Mendukung 6 segmen baik format 2+4 digit maupun 3+5 digit SIPD RI
    if (/^5\.[1-4]\.\d{2}\.\d{2}\.\d{2,3}\.\d{4,5}$/.test(rawKode)) {
      const key = `${currentSubKegiatan.kode}__${rawKode}`;
      activeLeafKey = key;

      const murniVal =
        colMap.apbdMurni !== -1
          ? parseNominal(row[colMap.apbdMurni])
          : colMap.paguSingle !== -1
          ? parseNominal(row[colMap.paguSingle])
          : 0;
      const geserVal = colMap.pergeseran !== -1 ? parseNominal(row[colMap.pergeseran]) : 0;
      const ubahVal = colMap.apbdP !== -1 ? parseNominal(row[colMap.apbdP]) : 0;

      if (!recordsMap.has(key)) {
        recordsMap.set(key, {
          kode_program: currentProgram.kode,
          nama_program: currentProgram.nama,
          kode_kegiatan: currentKegiatan.kode,
          nama_kegiatan: currentKegiatan.nama,
          kode_sub_kegiatan: currentSubKegiatan.kode,
          nama_sub_kegiatan: currentSubKegiatan.nama,
          kode_rekening: rawKode,
          uraian_rekening: uraian || `Rekening ${rawKode}`,
          sumber_dana: 'APBD',
          pagu_murni: murniVal,
          pagu_pergeseran: geserVal > 0 ? geserVal : null,
          pagu_perubahan: ubahVal > 0 ? ubahVal : null,
          pagu_aktif: murniVal,
          paket_list: [],
          _hasHeaderAmount: murniVal > 0 || geserVal > 0 || ubahVal > 0,
        });
      }
      continue;
    }

    if (/^5\.[1-4](?:\.\d{2,3}){1,3}$/.test(rawKode)) {
      activeLeafKey = null;
      continue;
    }

    if (!rawKode && activeLeafKey && uraian && recordsMap.has(activeLeafKey)) {
      const rec = recordsMap.get(activeLeafKey);
      const murniRow =
        colMap.apbdMurni !== -1
          ? parseNominal(row[colMap.apbdMurni])
          : colMap.paguSingle !== -1
          ? parseNominal(row[colMap.paguSingle])
          : 0;
      const geserRow = colMap.pergeseran !== -1 ? parseNominal(row[colMap.pergeseran]) : 0;
      const ubahRow = colMap.apbdP !== -1 ? parseNominal(row[colMap.apbdP]) : 0;

      if (murniRow > 0 || geserRow > 0 || ubahRow > 0 || /^\d+$/.test(rawNo)) {
        if (!rec._hasHeaderAmount) {
          rec.pagu_murni += murniRow;
          if (colMap.pergeseran !== -1) {
            rec.pagu_pergeseran = (rec.pagu_pergeseran || 0) + geserRow;
          }
          if (colMap.apbdP !== -1) {
            rec.pagu_perubahan = (rec.pagu_perubahan || 0) + ubahRow;
          }
        }

        let paguBarisAktif = murniRow;
        if (jenisDokumen === 'DPA-PERUBAHAN') {
          paguBarisAktif = ubahRow > 0 ? ubahRow : geserRow > 0 ? geserRow : murniRow;
        } else if (jenisDokumen === 'DPA-PERGESERAN') {
          paguBarisAktif = geserRow > 0 ? geserRow : murniRow;
        } else {
          paguBarisAktif = murniRow > 0 ? murniRow : geserRow;
        }

        if (paguBarisAktif > 0) {
          rec.paket_list.push({
            pekerjaan: uraian,
            lokasi: lokasi || 'Kabupaten Karimun',
            pagu_anggaran: paguBarisAktif,
            kategori: deteksiKategoriKegiatan(rec.kode_rekening, `${rec.uraian_rekening} ${uraian}`),
          });
        }
      }
    }
  }

  const items = Array.from(recordsMap.values()).map((rec) => {
    delete rec._hasHeaderAmount;
    const m = Number(rec.pagu_murni || 0);
    const g = Number(rec.pagu_pergeseran || 0);
    const p = Number(rec.pagu_perubahan || 0);

    if (jenisDokumen === 'DPA-PERUBAHAN') {
      rec.pagu_aktif = p > 0 ? p : g > 0 ? g : m;
    } else if (jenisDokumen === 'DPA-PERGESERAN') {
      rec.pagu_aktif = g > 0 ? g : m;
    } else {
      rec.pagu_aktif = m > 0 ? m : g > 0 ? g : p;
    }

    return rec;
  });

  if (items.length === 0) {
    throw new Error(
      'Tidak ditemukan baris Kode Rekening Belanja (6 segmen seperti 5.2.04.02.004.00005) di dalam sheet Excel.'
    );
  }

  return {
    items,
    detectedNomorDpa: null,
    detectedTahun: defaultTahun,
    metode: 'IMPORT_EXCEL',
  };
};

// ============================================================================
// 3. FUNGSI UTAMA IMPORT & SINKRONISASI KE DATABASE PRISMA
// ============================================================================
const importDpaFromExcel = async ({
  buffer,
  originalName = '',
  tahunAnggaran,
  jenisDokumen = 'DPA-MURNI',
  nomorDpa = null,
  autoCreateKegiatan = false,
  userId = null,
}) => {
  const ext = path.extname(originalName).toLowerCase();
  const parsedResult =
    ext === '.pdf'
      ? await parseDpaFromPdfBuffer(buffer, tahunAnggaran, jenisDokumen)
      : await parseDpaFromExcelBuffer(buffer, tahunAnggaran, jenisDokumen);

  const finalTahun = Number(parsedResult.detectedTahun || tahunAnggaran || new Date().getFullYear());
  const finalNomorDpa = nomorDpa || parsedResult.detectedNomorDpa || null;

  let berhasil = 0;
  let gagal = 0;
  let paketDibuat = 0;
  const detailError = [];
  const peringatanPagu = [];

  for (const item of parsedResult.items) {
    try {
      const existingDpa = await prisma.sipd_dpa.findUnique({
        where: {
          tahun_anggaran_kode_sub_kegiatan_kode_rekening: {
            tahun_anggaran: finalTahun,
            kode_sub_kegiatan: item.kode_sub_kegiatan,
            kode_rekening: item.kode_rekening,
          },
        },
        include: { kegiatan: true },
      });

      const realisasiLama = Number(existingDpa?.realisasi_sipd || 0);
      const sisaPaguBaru = Math.max(0, Number(item.pagu_aktif || 0) - realisasiLama);

      const savedDpa = await prisma.sipd_dpa.upsert({
        where: {
          tahun_anggaran_kode_sub_kegiatan_kode_rekening: {
            tahun_anggaran: finalTahun,
            kode_sub_kegiatan: item.kode_sub_kegiatan,
            kode_rekening: item.kode_rekening,
          },
        },
        update: {
          jenis_dokumen: jenisDokumen,
          ...(finalNomorDpa ? { nomor_dpa: finalNomorDpa } : {}),
          kode_program: item.kode_program,
          nama_program: item.nama_program,
          kode_kegiatan: item.kode_kegiatan,
          nama_kegiatan: item.nama_kegiatan,
          nama_sub_kegiatan: item.nama_sub_kegiatan,
          uraian_rekening: item.uraian_rekening,
          sumber_dana: item.sumber_dana || existingDpa?.sumber_dana || 'APBD',
          ...(jenisDokumen === 'DPA-MURNI' ? { pagu_murni: item.pagu_murni } : {}),
          ...(item.pagu_pergeseran !== null ? { pagu_pergeseran: item.pagu_pergeseran } : {}),
          ...(item.pagu_perubahan !== null ? { pagu_perubahan: item.pagu_perubahan } : {}),
          pagu_aktif: item.pagu_aktif,
          sisa_pagu: sisaPaguBaru,
          status_sinkron: 'TERVERIFIKASI',
          last_synced_at: new Date(),
          raw_sipd_data: item,
        },
        create: {
          tahun_anggaran: finalTahun,
          jenis_dokumen: jenisDokumen,
          nomor_dpa: finalNomorDpa,
          kode_program: item.kode_program,
          nama_program: item.nama_program,
          kode_kegiatan: item.kode_kegiatan,
          nama_kegiatan: item.nama_kegiatan,
          kode_sub_kegiatan: item.kode_sub_kegiatan,
          nama_sub_kegiatan: item.nama_sub_kegiatan,
          kode_rekening: item.kode_rekening,
          uraian_rekening: item.uraian_rekening,
          sumber_dana: item.sumber_dana || 'APBD',
          pagu_murni: item.pagu_murni,
          pagu_pergeseran: item.pagu_pergeseran,
          pagu_perubahan: item.pagu_perubahan,
          pagu_aktif: item.pagu_aktif,
          realisasi_sipd: 0,
          sisa_pagu: item.pagu_aktif,
          status_sinkron: 'TERVERIFIKASI',
          last_synced_at: new Date(),
          raw_sipd_data: item,
          created_by: 'Oultra29',
        },
      });

      if (existingDpa?.kegiatan?.length > 0) {
        const totalKontrak = existingDpa.kegiatan.reduce(
          (acc, k) => acc + Number(k.nilai_addendum ?? k.nilai_kontrak ?? 0),
          0
        );
        if (totalKontrak > item.pagu_aktif) {
          peringatanPagu.push({
            kegiatan_id: existingDpa.kegiatan[0].id,
            nama_kegiatan: item.nama_sub_kegiatan,
            kode_rekening: item.kode_rekening,
            pagu_baru: item.pagu_aktif,
            nilai_kontrak: totalKontrak,
          });
        }
      }

      if (autoCreateKegiatan) {
        const daftarPaket =
          item.paket_list && item.paket_list.length > 0
            ? item.paket_list
            : [
                {
                  pekerjaan: item.uraian_rekening,
                  lokasi: 'Kabupaten Karimun',
                  pagu_anggaran: item.pagu_aktif,
                  kategori: deteksiKategoriKegiatan(item.kode_rekening, item.uraian_rekening),
                },
              ];

        for (const pkt of daftarPaket) {
          const sudahAda = await prisma.kegiatan.findFirst({
            where: {
              tahun_anggaran: finalTahun,
              kode_rekening: item.kode_rekening,
              pekerjaan: pkt.pekerjaan,
            },
          });

          if (!sudahAda) {
            await prisma.kegiatan.create({
              data: {
                sipd_dpa_id: savedDpa.id,
                kategori: pkt.kategori,
                kode_sub_kegiatan: item.kode_sub_kegiatan,
                kode_rekening: item.kode_rekening,
                nama_kegiatan: item.nama_sub_kegiatan,
                sub_kegiatan: item.nama_sub_kegiatan,
                pekerjaan: pkt.pekerjaan,
                pagu_anggaran: pkt.pagu_anggaran,
                tahun_anggaran: finalTahun,
                sumber_dana: item.sumber_dana || 'APBD',
                lokasi: pkt.lokasi || 'Kabupaten Karimun',
                status_kegiatan: 'Berjalan',
                created_by: 'Oultra29',
              },
            });
            paketDibuat++;
          }
        }
      }

      berhasil++;
    } catch (rowErr) {
      gagal++;
      detailError.push({
        kode_rekening: item.kode_rekening,
        error: rowErr.message,
      });
    }
  }

  const ringkasan = `Import ${ext === '.pdf' ? 'PDF SIPD' : 'Excel'} TA ${finalTahun} (${jenisDokumen}) selesai: ${berhasil} rekening tersimpan${
    paketDibuat > 0 ? `, ${paketDibuat} paket kegiatan baru dibuat` : ''
  }${gagal > 0 ? `, ${gagal} baris gagal` : ''}.`;

  const log = await prisma.sipd_sync_log.create({
    data: {
      tahun_anggaran: finalTahun,
      jenis_sinkronisasi: `IMPORT_${jenisDokumen}`,
      metode: parsedResult.metode,
      nama_file_sumber: originalName,
      total_baris: parsedResult.items.length,
      berhasil,
      gagal,
      status: gagal === 0 ? 'SUKSES' : 'SEBAGIAN',
      ringkasan,
      detail_error: detailError.length > 0 ? detailError : undefined,
      user_id: userId ? Number(userId) : null,
      developer_id: 'Oultra29',
    },
  });

  return {
    log,
    peringatan_pagu: peringatanPagu,
  };
};

// ============================================================================
// 4. GENERATOR TEMPLATE EXCEL DPA STANDAR BIDANG SDA
// ============================================================================
const generateTemplateDpaExcel = async (tahun) => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(`DPA_SDA_${tahun}`);
  const rows = [
    [
      'Kode Sub Kegiatan',
      'Nama Sub Kegiatan',
      'Kode Rekening',
      'Uraian Rekening',
      'Lokasi Kegiatan',
      'Sumber Dana',
      'Pagu',
    ],
    [
      '1.03.02.2.01.0105',
      'Rehabilitasi Seawall dan Bangunan Pengaman Pantai Lainnya',
      '5.1.02.02.008.00008',
      'Belanja Jasa Konsultansi Perencanaan Rekayasa-Jasa Desain Rekayasa untuk Pekerjaan Teknik Sipil Air',
      'Kabupaten Karimun',
      'PENDAPATAN ASLI DAERAH (PAD)',
      72574000,
    ],
    [
      '1.03.02.2.01.0105',
      'Rehabilitasi Seawall dan Bangunan Pengaman Pantai Lainnya',
      '5.1.02.02.008.00021',
      'Belanja Jasa Konsultansi Pengawasan Rekayasa-Jasa Pengawas Pekerjaan Konstruksi Teknik Sipil Air',
      'Kabupaten Karimun',
      'PENDAPATAN ASLI DAERAH (PAD)',
      48525000,
    ],
    [
      '1.03.02.2.01.0105',
      'Rehabilitasi Seawall dan Bangunan Pengaman Pantai Lainnya',
      '5.2.04.02.004.00005',
      'Belanja Modal Bangunan Pengaman Sungai/Pantai',
      'Kecamatan Meral',
      'Dana Bagi Hasil (DBH)',
      1489020000,
    ],
  ];

  ws.addRows(rows);
  ws.getRow(1).font = { bold: true };
  ws.columns = [
    { width: 22 },
    { width: 46 },
    { width: 24 },
    { width: 55 },
    { width: 24 },
    { width: 28 },
    { width: 18 },
  ];

  const outBuf = await wb.xlsx.writeBuffer();
  return Buffer.from(outBuf);
};

// ============================================================================
// 5. EXPORT EXCEL PENGANTAR INPUT SPP & REKAP REALISASI DPA
// ============================================================================
const exportRekapRealisasiDanSppExcel = async ({ tahunAnggaran, statusSipd = 'SEMUA' }) => {
  const wb = new ExcelJS.Workbook();

  const pembayaranList = await prisma.pembayaran.findMany({
    where: {
      ...(statusSipd && statusSipd !== 'SEMUA' ? { status_sipd: statusSipd } : {}),
      kegiatan: {
        tahun_anggaran: Number(tahunAnggaran),
      },
    },
    include: {
      kegiatan: true,
    },
    orderBy: { id: 'asc' },
  });

  const sppRows = [
    [
      'No',
      'Kode Sub Kegiatan',
      'Sub Kegiatan',
      'Kode Rekening',
      'Nama Paket Pekerjaan',
      'Penyedia Jasa / Rekanan',
      'Termin',
      'Nomor BAP',
      'Tanggal BAP',
      'Nilai Bruto (Rp)',
      'Potongan PPN (Rp)',
      'Potongan PPh (Rp)',
      'Nilai Netto Transfer (Rp)',
      'Status Penatausahaan SIPD',
      'Nomor SPP',
      'Nomor SP2D',
    ],
  ];

  pembayaranList.forEach((p, idx) => {
    const bruto = Number(p.nilai_bruto ?? p.nilai_pembayaran ?? 0);
    const ppn = Number(p.potongan_ppn ?? 0);
    const pph = Number(p.potongan_pph ?? 0);
    const netto = Number(p.nilai_netto ?? Math.max(0, bruto - ppn - pph));

    sppRows.push([
      idx + 1,
      p.kegiatan?.kode_sub_kegiatan || '-',
      p.kegiatan?.sub_kegiatan || p.kegiatan?.nama_kegiatan || '-',
      p.kegiatan?.kode_rekening || '-',
      p.kegiatan?.pekerjaan || p.kegiatan?.nama_kegiatan || '-',
      p.kegiatan?.penyedia_jasa || '-',
      p.termin || '-',
      p.nomor_bap || '-',
      p.tanggal_bap || '-',
      bruto,
      ppn,
      pph,
      netto,
      p.status_sipd || 'Belum Input SIPD',
      p.nomor_spp || '-',
      p.nomor_sp2d || '-',
    ]);
  });

  const wsSpp = wb.addWorksheet('Pengantar_SPP_SIPD');
  wsSpp.addRows(sppRows);
  wsSpp.getRow(1).font = { bold: true };

  const dpaList = await prisma.sipd_dpa.findMany({
    where: { tahun_anggaran: Number(tahunAnggaran) },
    include: {
      kegiatan: {
        include: { pembayaran: true },
      },
    },
    orderBy: [{ kode_sub_kegiatan: 'asc' }, { kode_rekening: 'asc' }],
  });

  const rekapRows = [
    [
      'No',
      'Kode Sub Kegiatan',
      'Nama Sub Kegiatan',
      'Kode Rekening',
      'Uraian Rekening',
      'Sumber Dana',
      'Pagu Aktif DPA (Rp)',
      'Total Kontrak Terikat (Rp)',
      'Realisasi SP2D Cair (Rp)',
      'Sisa Pagu Anggaran (Rp)',
    ],
  ];

  dpaList.forEach((dpa, idx) => {
    const pagu = Number(dpa.pagu_aktif || 0);
    const totalKontrak = (dpa.kegiatan || []).reduce(
      (s, k) => s + Number(k.nilai_addendum ?? k.nilai_kontrak ?? 0),
      0
    );
    const sp2dCair = (dpa.kegiatan || []).reduce((s, k) => {
      const cairKeg = (k.pembayaran || [])
        .filter((b) => b.status_sipd === 'SP2D Cair' || b.status_bayar === 'Lunas')
        .reduce((sb, b) => sb + Number(b.nilai_sp2d ?? b.nilai_bruto ?? b.nilai_pembayaran ?? 0), 0);
      return s + cairKeg;
    }, 0);

    rekapRows.push([
      idx + 1,
      dpa.kode_sub_kegiatan,
      dpa.nama_sub_kegiatan,
      dpa.kode_rekening,
      dpa.uraian_rekening,
      dpa.sumber_dana || 'APBD',
      pagu,
      totalKontrak,
      sp2dCair,
      Math.max(0, pagu - sp2dCair),
    ]);
  });

  const wsRekap = wb.addWorksheet('Rekap_Realisasi_DPA');
  wsRekap.addRows(rekapRows);
  wsRekap.getRow(1).font = { bold: true };

  const outBuf = await wb.xlsx.writeBuffer();
  return Buffer.from(outBuf);
};

module.exports = {
  importDpaFromExcel,
  generateTemplateDpaExcel,
  exportRekapRealisasiDanSppExcel,
};

