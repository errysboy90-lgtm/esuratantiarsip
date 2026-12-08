// ============================================================================
// doc-engine.js — Modul Surat Menyurat Terintegrasi (gas-doc-engine)
// Pemindai {{placeholder}}, Form Builder dinamis, Modifier Engine,
// & Pratinjau Surat Resmi A4 (sesuai desain surat_keluar_print_preview_a4).
// ============================================================================

(function () {
  const SYSTEM_KEYS = [
    'NOMOR', 'TANGGAL', 'TAHUN', 'BULAN_ROMAWI',
    'INSTITUSI_NAMA', 'INSTITUSI_ALAMAT', 'LOGO',
    'QR', 'KODE_VERIFIKASI', 'URL_VERIFIKASI',
    'TUJUAN', 'PERIHAL', 'LAMPIRAN', 'TEMBUSAN'
  ];

  function labelDariKey(key) {
    return String(key).toLowerCase().split('_').map(function (w) {
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(' ');
  }

  function inferTipe(key, mods) {
    if (/^(ISI|RINGKASAN|KETERANGAN|ALAMAT|RUANG_LINGKUP)/.test(key)) return 'textarea';
    if (/(TANGGAL|TGL)/.test(key) || mods.some(function (m) { return m.indexOf('tanggal') === 0; })) return 'date';
    if (/(NILAI|HARGA|TOTAL|NOMINAL|JUMLAH|BIAYA|ANGGARAN)/.test(key) || mods.some(function (m) { return /rupiah|ribuan|terbilang/.test(m); })) return 'number';
    if (/EMAIL/.test(key)) return 'email';
    return 'text';
  }

  function scanText(teks) {
    const re = /\{\{\s*([^}]+?)\s*\}\}/g;
    const seen = {};
    const bidang = [];
    const slotMap = {};
    let m;

    while ((m = re.exec(String(teks || ''))) !== null) {
      const raw = m[1].trim();
      if (/^[#/]/.test(raw)) continue;
      const clean = raw.replace(/^\?/, '').trim();
      const parts = clean.split('|').map(function (p) { return p.trim(); });
      const key = parts[0].toUpperCase();
      const mods = parts.slice(1);

      const ttdMatch = key.match(/^(NAMA_PEJABAT|JABATAN|NIP|TTD|QR)_(\d+)$/);
      if (ttdMatch) {
        slotMap[Number(ttdMatch[2])] = true;
        continue;
      }
      if (SYSTEM_KEYS.indexOf(key) > -1 || seen[key]) continue;
      seen[key] = true;

      bidang.push({
        key: key,
        label: labelDariKey(key),
        tipe: inferTipe(key, mods),
        modifier: mods.join('|'),
        wajib: !mods.some(function (md) { return md.indexOf('bawaan:') === 0; })
      });
    }

    const slotTtd = Object.keys(slotMap).map(Number).sort(function (a, b) { return a - b; });
    if (!slotTtd.length) slotTtd.push(1);
    return { bidang: bidang, slotTtd: slotTtd };
  }

  function terbilang(angka) {
    const satuan = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas'];
    angka = Math.floor(Number(angka) || 0);
    if (angka === 0) return 'Nol';
    if (angka < 12) return satuan[angka];
    if (angka < 20) return terbilang(angka - 10) + ' Belas';
    if (angka < 100) return terbilang(Math.floor(angka / 10)) + ' Puluh' + (angka % 10 ? ' ' + terbilang(angka % 10) : '');
    if (angka < 200) return 'Seratus' + (angka % 100 ? ' ' + terbilang(angka % 100) : '');
    if (angka < 1000) return terbilang(Math.floor(angka / 100)) + ' Ratus' + (angka % 100 ? ' ' + terbilang(angka % 100) : '');
    if (angka < 2000) return 'Seribu' + (angka % 1000 ? ' ' + terbilang(angka % 1000) : '');
    if (angka < 1000000) return terbilang(Math.floor(angka / 1000)) + ' Ribu' + (angka % 1000 ? ' ' + terbilang(angka % 1000) : '');
    if (angka < 1000000000) return terbilang(Math.floor(angka / 1000000)) + ' Juta' + (angka % 1000000 ? ' ' + terbilang(angka % 1000000) : '');
    return terbilang(Math.floor(angka / 1000000000)) + ' Miliar' + (angka % 1000000000 ? ' ' + terbilang(angka % 1000000000) : '');
  }

  function applyMods(val, mods) {
    let out = val === undefined || val === null ? '' : String(val);
    (mods || []).forEach(function (mod) {
      const m = String(mod || '').trim();
      if (!m) return;
      if (m.indexOf('bawaan:') === 0 && !out) out = m.slice(7);
      else if (m === 'kapital') out = out.toUpperCase();
      else if (m === 'kecil') out = out.toLowerCase();
      else if (m === 'judul') out = out.replace(/\w\S*/g, function (t) { return t.charAt(0).toUpperCase() + t.substr(1).toLowerCase(); });
      else if (m === 'rupiah') {
        const n = Number(String(out).replace(/[^\d.-]/g, '')) || 0;
        out = 'Rp' + n.toLocaleString('id-ID');
      } else if (m === 'ribuan') {
        const n = Number(String(out).replace(/[^\d.-]/g, '')) || 0;
        out = n.toLocaleString('id-ID');
      } else if (m === 'terbilang' || m === 'terbilang:rupiah') {
        const n = Math.floor(Number(String(out).replace(/[^\d.-]/g, '')) || 0);
        out = terbilang(n) + (m === 'terbilang:rupiah' ? ' Rupiah' : '');
      } else if (m.indexOf('tanggal') === 0 && out) {
        const d = new Date(out);
        if (!isNaN(d.getTime())) {
          out = ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear();
        }
      }
    });
    return out;
  }

  function renderText(templateStr, kamus) {
    return String(templateStr || '').replace(/\{\{\s*([^}]+?)\s*\}\}/g, function (_, expr) {
      const clean = expr.replace(/^\?/, '').trim();
      const parts = clean.split('|').map(function (p) { return p.trim(); });
      const key = parts[0].toUpperCase();
      const mods = parts.slice(1);
      const val = kamus[key] !== undefined ? kamus[key] : '';
      return applyMods(val, mods);
    });
  }

  function renderQrSvg(urlText, sizePx) {
    sizePx = sizePx || 72;
    try {
      if (typeof window.qrcode === 'function') {
        const qr = window.qrcode(0, 'M');
        qr.addData(urlText || 'https://esurat-umkm.com/?v=K8M2P9X4RT');
        qr.make();
        return qr.createSvgTag({ cellSize: Math.max(2, Math.floor(sizePx / qr.getModuleCount())), margin: 2 });
      }
    } catch (e) {}
    return '<div class="w-16 h-16 bg-white border border-slate-300 flex items-center justify-center text-[10px] text-slate-800 font-mono">QR</div>';
  }

  /**
   * Pratinjau Cetak Surat Resmi A4 (sesuai desain surat_keluar_print_preview_a4)
   */
  function openA4PrintPreview(doc, boot) {
    const comp = (boot && boot.perusahaan) || {};
    const pejabatList = (boot && boot.pejabat) || [];
    const pjb = pejabatList.find(function (p) { return p.id === doc.pejabatId; }) || {
      nama: doc.pejabatNama || 'Pejabat Penandatangan',
      jabatan: doc.pejabatJabatan || 'Direktur',
      fileTtdUrl: ''
    };
    const kodeV = doc.kodeVerifikasi || 'DRAF-BELUM-TERBIT';
    const verifyUrl = window.location.origin + window.location.pathname + '?v=' + kodeV;
    const tglStr = doc.tanggalSurat
      ? new Date(doc.tanggalSurat).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
      : new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
    const paragraf = String(doc.isi || '').split(/\n\n+/).map(function (p) {
      return '<p class="whitespace-pre-line">' + AppUI.esc(p) + '</p>';
    }).join('');

    const logoHtml = comp.logoUrl
      ? '<img src="' + AppUI.esc(comp.logoUrl) + '" alt="Logo" class="w-[60px] h-[60px] object-contain rounded" />'
      : '<div class="w-[60px] h-[60px] rounded-lg bg-[#0b1326] text-[#4cd7f6] flex items-center justify-center font-bold text-lg">' + AppUI.esc((comp.namaSingkat || 'KM').slice(0, 3)) + '</div>';

    const ttdHtml = pjb.fileTtdUrl
      ? '<img src="' + AppUI.esc(pjb.fileTtdUrl) + '" alt="TTD" class="w-[150px] h-[72px] object-contain mx-auto" />'
      : '<div class="w-[150px] h-[72px] mx-auto border border-dashed border-slate-300 rounded flex items-center justify-center text-[11px] text-slate-400 italic">Spesimen TTD Resmi</div>';

    const root = document.getElementById('modal-root');
    root.innerHTML = [
      '<div id="a4-preview-overlay" class="fixed inset-0 z-[80] bg-surface-container-lowest/95 overflow-y-auto">',
      '  <header class="no-print sticky top-0 z-10 w-full bg-surface-container-low/90 backdrop-blur-md border-b border-outline-variant">',
      '    <div class="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">',
      '      <div class="flex items-center gap-3 min-w-0">',
      '        <button id="btn-close-a4" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high text-label-lg cursor-pointer">← Kembali</button>',
      '        <span class="hidden sm:inline-block text-outline-variant">|</span>',
      '        <span class="hidden sm:inline-flex items-center gap-2 text-title-md text-on-surface font-semibold truncate">Pratinjau Cetak A4</span>',
      '        <span class="font-mono-doc text-xs text-primary bg-primary-container/15 border border-primary/30 px-2.5 py-0.5 rounded truncate">' + AppUI.esc(doc.nomorSurat || 'DRAF') + '</span>',
      '      </div>',
      '      <div class="flex items-center gap-2 shrink-0">',
      '        <button id="btn-print-thermal-from-a4" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-outline-variant bg-surface-container text-on-surface hover:border-primary hover:text-primary text-label-md cursor-pointer">',
      '          <span class="material-symbols-outlined text-[18px]">receipt_long</span><span class="hidden sm:inline">Cetak Resi Thermal</span>',
      '        </button>',
      '        <button id="btn-exec-a4-print" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary-container text-on-primary-fixed font-semibold hover:bg-primary text-label-lg cursor-pointer">',
      '          <span class="material-symbols-outlined text-[18px]">print</span><span>Cetak / PDF</span>',
      '        </button>',
      '      </div>',
      '    </div>',
      '  </header>',
      '  <main class="py-8 px-4 flex justify-center overflow-x-auto">',
      '    <article class="a4-paper w-[210mm] min-h-[297mm] bg-white text-[#0f172a] shadow-2xl rounded-sm p-[20mm] flex flex-col justify-between shrink-0">',
      '      <div>',
      '        <header class="flex items-center justify-between pb-4 border-b-4 border-double border-[#0f172a]">',
      '          <div class="w-[60px] shrink-0">' + logoHtml + '</div>',
      '          <div class="flex-1 text-center px-4">',
      '            <h1 class="text-xl font-bold tracking-tight uppercase text-[#0f172a]">' + AppUI.esc(comp.namaLengkap || 'PT. Karya Mandiri Sejahtera') + '</h1>',
      '            <p class="text-xs text-slate-600 mt-0.5">NPWP: ' + AppUI.esc(comp.npwp || '-') + '</p>',
      '            <p class="text-xs text-slate-600">' + AppUI.esc(comp.alamat || '') + '</p>',
      '            <p class="text-xs text-slate-600">Telp: ' + AppUI.esc(comp.telepon || '-') + ' | Email: ' + AppUI.esc(comp.email || '-') + '</p>',
      '          </div>',
      '          <div class="w-[60px] shrink-0"></div>',
      '        </header>',
      '        <section class="mt-6 flex flex-col sm:flex-row justify-between items-start gap-6">',
      '          <div class="text-sm space-y-0.5">',
      '            <p class="font-semibold">Kepada Yth.</p>',
      '            <p class="font-semibold">' + AppUI.esc(doc.tujuan || '-') + '</p>',
      '            <p class="text-slate-600">Di Tempat</p>',
      '          </div>',
      '          <div class="text-right text-xs space-y-1">',
      '            <p><span class="text-slate-500">Nomor:</span> <span class="font-mono font-semibold">' + AppUI.esc(doc.nomorSurat || '[DRAF - BELUM TERBIT]') + '</span></p>',
      '            <p><span class="text-slate-500">Lampiran:</span> <span class="font-medium">' + AppUI.esc(doc.lampiran || '-') + '</span></p>',
      '            <p><span class="text-slate-500">Perihal:</span> <span class="font-semibold">' + AppUI.esc(doc.perihal || '-') + '</span></p>',
      '          </div>',
      '        </section>',
      '        <section class="mt-8 text-sm space-y-4 leading-relaxed text-justify text-[#0f172a]">' + paragraf + '</section>',
      '        <section class="mt-10 flex justify-end">',
      '          <div class="w-[230px] text-center text-sm">',
      '            <p>' + AppUI.esc(comp.kota || 'Jakarta') + ', ' + AppUI.esc(tglStr) + '</p>',
      '            <p class="mt-1 font-medium">Hormat kami,</p>',
      '            <div class="my-3">' + ttdHtml + '</div>',
      '            <p class="font-semibold underline underline-offset-4">' + AppUI.esc(pjb.nama) + '</p>',
      '            <p class="text-xs text-slate-600 mt-0.5">' + AppUI.esc(pjb.jabatan) + '</p>',
      '          </div>',
      '        </section>',
      '      </div>',
      '      <footer class="mt-12 pt-4 border-t border-slate-200 flex items-center justify-between">',
      '        <div class="flex items-center gap-3">',
      '          <div class="w-[62px] h-[62px] border border-slate-200 p-1 rounded bg-white flex items-center justify-center">' + renderQrSvg(verifyUrl, 54) + '</div>',
      '          <div>',
      '            <p class="text-[10px] font-semibold uppercase text-slate-500">Scan untuk verifikasi</p>',
      '            <p class="font-mono text-xs font-bold text-[#0f172a] mt-0.5">' + AppUI.esc(kodeV) + '</p>',
      '          </div>',
      '        </div>',
      '        <div class="text-right text-[10px] text-slate-500">',
      '          <p>Dokumen ini terverifikasi secara digital</p>',
      '          <p>e-SURAT UMKM v2.0 Digital Archive</p>',
      '        </div>',
      '      </footer>',
      '    </article>',
      '  </main>',
      '</div>'
    ].join('');

    document.getElementById('btn-close-a4').onclick = function () {
      root.innerHTML = '';
    };
    document.getElementById('btn-exec-a4-print').onclick = function () {
      document.body.classList.remove('printing-thermal');
      window.print();
    };
    document.getElementById('btn-print-thermal-from-a4').onclick = function () {
      root.innerHTML = '';
      if (window.StrukUI) {
        StrukUI.pratinjau({
          jenis: 'RESI_SURAT_KELUAR',
          data: StrukUI.mapSuratKeluar(doc, comp),
          nomor: doc.nomorSurat || doc.id
        });
      }
    };
  }

  window.DocEngine = {
    scanText: scanText,
    renderText: renderText,
    applyMods: applyMods,
    terbilang: terbilang,
    renderQrSvg: renderQrSvg,
    openA4PrintPreview: openA4PrintPreview
  };
})();
