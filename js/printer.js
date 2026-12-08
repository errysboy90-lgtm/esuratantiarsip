// ============================================================================
// printer.js — Modul Struk, Resi & Printer Thermal 58/80mm (gas-struk-resi-printer)
// Mendukung direktif ([C],[L],[R],[B],[2],[H],[LR],[-],[=],[BOX],[QR],[BAR],[LOGO],[FEED],[CUT]),
// Web Bluetooth ESC/POS, RawBT Android, Dialog Cetak Browser, PNG, & WhatsApp.
// ============================================================================

(function () {
  let _config = {
    templates: [],
    server: { lebarKertas: 58, autoCut: true, beep: false, hematKertas: false, rangkap: 1, metodeUtama: 'DIALOG' },
    appUrl: window.location.origin
  };

  function pasang(cfg) {
    _config = Object.assign(_config, cfg || {});
  }

  function formatTglIndo(v) {
    if (!v) return '-';
    const d = new Date(v);
    if (isNaN(d.getTime())) return String(v);
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function applyStrukModifier(val, mods) {
    let out = val === undefined || val === null ? '' : String(val);
    (mods || []).forEach(function (mod) {
      const m = String(mod || '').trim();
      if (!m) return;
      if (m === 'kosong0' && (out === '0' || out === '')) out = '';
      else if (m === 'rp' && out !== '') out = 'Rp ' + (Number(String(out).replace(/[^\d.-]/g, '')) || 0).toLocaleString('id-ID');
      else if (m === 'angka' && out !== '') out = (Number(String(out).replace(/[^\d.-]/g, '')) || 0).toLocaleString('id-ID');
      else if (m === 'kapital') out = out.toUpperCase();
      else if (m === 'kecil') out = out.toLowerCase();
      else if (m === 'tgl') out = formatTglIndo(out);
      else if (m === 'terbilang:rupiah' && window.DocEngine) {
        out = window.DocEngine.terbilang(Number(out) || 0) + ' Rupiah';
      }
    });
    return out;
  }

  /**
   * Parser Template Direktif (1 sumber render -> HTML, ESC/POS, PNG, WA)
   */
  function renderLines(templateText, data, cols) {
    cols = cols || 32;
    let src = String(templateText || '');

    // Blok perulangan {{#ITEM}}...{{/ITEM}}
    src = src.replace(/\{\{#(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, function (_, arrKey, inner) {
      const list = Array.isArray(data[arrKey]) ? data[arrKey] : [];
      return list.map(function (item) {
        return inner.replace(/\{\{([^}]+)\}\}/g, function (__, expr) {
          const parts = expr.split('|');
          const k = parts[0].trim();
          return applyStrukModifier(item[k] !== undefined ? item[k] : data[k], parts.slice(1));
        });
      }).join('\n');
    });

    // Blok kondisional {{?KUNCI}}...{{/KUNCI}}
    src = src.replace(/\{\{\?(\w+)\}\}([\s\S]*?)\{\{\/\1\}\}/g, function (_, condKey, inner) {
      const v = data[condKey];
      return v && String(v) !== '0' && String(v) !== 'false' ? inner : '';
    });

    // Substitusi variabel datar
    src = src.replace(/\{\{([^}]+)\}\}/g, function (_, expr) {
      const parts = expr.split('|');
      const k = parts[0].trim();
      return applyStrukModifier(data[k], parts.slice(1));
    });

    const lines = src.split(/\r?\n/);
    const parsed = [];

    lines.forEach(function (rawLine) {
      const line = rawLine.trimEnd();
      if (/^\s*\/\//.test(line)) return; // Komentar

      if (line === '[LOGO]') { parsed.push({ type: 'LOGO' }); return; }
      if (line === '[-]') { parsed.push({ type: 'HR', char: '-' }); return; }
      if (line === '[=]') { parsed.push({ type: 'HR', char: '=' }); return; }
      if (line.indexOf('[FEED]') > -1 || line.indexOf('[CUT]') > -1) {
        if (line.indexOf('[FEED]') > -1) parsed.push({ type: 'FEED' });
        if (line.indexOf('[CUT]') > -1) parsed.push({ type: 'CUT' });
        return;
      }

      const qrMatch = line.match(/^\[QR\](.*)$/);
      if (qrMatch) {
        parsed.push({ type: 'QR', value: qrMatch[1].trim() || data.URL_VERIFIKASI || data.NOTA });
        return;
      }

      const barMatch = line.match(/^\[BAR\](.*)$/);
      if (barMatch) {
        parsed.push({ type: 'BAR', value: barMatch[1].trim() || data.NOTA });
        return;
      }

      const boxMatch = line.match(/^\[BOX\](.*)$/);
      if (boxMatch) {
        parsed.push({ type: 'BOX', text: boxMatch[1].trim() });
        return;
      }

      let align = 'L';
      let bold = false;
      let size2x = false;
      let rest = line;

      while (/^\[(C|L|R|B|2|H)\]/.test(rest)) {
        const tag = rest.match(/^\[(C|L|R|B|2|H)\]/)[1];
        if (tag === 'C' || tag === 'L' || tag === 'R') align = tag;
        if (tag === 'B') bold = true;
        if (tag === '2' || tag === 'H') size2x = true;
        rest = rest.slice(tag.length + 2);
      }

      if (rest.indexOf('[LR]') === 0) {
        const lrParts = rest.slice(4).split('||');
        parsed.push({ type: 'LR', left: (lrParts[0] || '').trim(), right: (lrParts[1] || '').trim(), bold: bold });
        return;
      }

      parsed.push({ type: 'TEXT', text: rest, align: align, bold: bold, size2x: size2x });
    });

    return parsed;
  }

  function renderHtmlPreview(parsedLines, cols, logoText) {
    cols = cols || 32;
    return parsedLines.map(function (ln) {
      if (ln.type === 'LOGO') {
        return '<div class="thermal-line-center thermal-line-bold mb-1">[ ' + AppUI.esc(logoText || 'e-SURAT UMKM') + ' ]</div>';
      }
      if (ln.type === 'HR') {
        return '<div class="overflow-hidden whitespace-nowrap text-slate-500">' + ln.char.repeat(cols) + '</div>';
      }
      if (ln.type === 'BOX') {
        return '<div class="thermal-line-box">' + AppUI.esc(ln.text) + '</div>';
      }
      if (ln.type === 'LR') {
        return '<div class="thermal-line-lr' + (ln.bold ? ' thermal-line-bold' : '') + '"><span>' + AppUI.esc(ln.left) + '</span><span class="text-right">' + AppUI.esc(ln.right) + '</span></div>';
      }
      if (ln.type === 'QR') {
        const svg = window.DocEngine ? window.DocEngine.renderQrSvg(ln.value, 96) : '';
        return '<div class="flex justify-center my-2">' + svg + '</div>';
      }
      if (ln.type === 'BAR') {
        return '<div class="my-2 text-center">' + renderCode128Svg(ln.value) + '<div class="text-[10px] tracking-widest mt-0.5">' + AppUI.esc(ln.value) + '</div></div>';
      }
      if (ln.type === 'FEED') return '<div class="h-3"></div>';
      if (ln.type === 'CUT') return '<div class="border-t border-dashed border-slate-400 my-2 text-[9px] text-center text-slate-400">✂ POTONG KERTAS</div>';

      const cls = [
        ln.align === 'C' ? 'thermal-line-center' : (ln.align === 'R' ? 'thermal-line-right' : ''),
        ln.bold ? 'thermal-line-bold' : '',
        ln.size2x ? 'thermal-line-2x' : ''
      ].join(' ').trim();
      return '<div class="' + cls + '">' + AppUI.esc(ln.text || ' ') + '</div>';
    }).join('');
  }

  /**
   * Code128 visual barcode SVG ringan (deterministik)
   */
  function renderCode128Svg(text) {
    const str = String(text || '000');
    let bars = '';
    let x = 2;
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i);
      for (let b = 0; b < 4; b++) {
        const w = ((code >> b) & 1) ? 2 : 1;
        if (b % 2 === 0) bars += '<rect x="' + x + '" y="0" width="' + w + '" height="26" fill="#111827"/>';
        x += w + 1;
      }
    }
    return '<svg class="mx-auto" width="' + Math.max(120, x + 4) + '" height="28" viewBox="0 0 ' + (x + 4) + ' 28">' + bars + '</svg>';
  }

  /**
   * Pembangun byte ESC/POS untuk Web Bluetooth / RawBT
   */
  function buildEscPosBytes(parsedLines, cols, opts) {
    cols = cols || 32;
    opts = opts || {};
    const bytes = [0x1b, 0x40]; // ESC @ Init
    const pushStr = function (s) {
      for (let i = 0; i < s.length; i++) {
        const c = s.charCodeAt(i);
        bytes.push(c < 128 ? c : 0x3f);
      }
    };

    parsedLines.forEach(function (ln) {
      if (ln.type === 'HR') {
        bytes.push(0x1b, 0x61, 0x00);
        pushStr(ln.char.repeat(cols) + '\n');
      } else if (ln.type === 'BOX') {
        bytes.push(0x1b, 0x61, 0x01, 0x1b, 0x45, 0x01);
        pushStr('[ ' + ln.text + ' ]\n');
        bytes.push(0x1b, 0x45, 0x00);
      } else if (ln.type === 'LR') {
        bytes.push(0x1b, 0x61, 0x00);
        const space = Math.max(1, cols - ln.left.length - ln.right.length);
        pushStr((ln.left + ' '.repeat(space) + ln.right).slice(0, cols) + '\n');
      } else if (ln.type === 'QR') {
        bytes.push(0x1b, 0x61, 0x01);
        pushStr('QR: ' + ln.value + '\n');
      } else if (ln.type === 'BAR') {
        bytes.push(0x1b, 0x61, 0x01);
        pushStr('*' + ln.value + '*\n');
      } else if (ln.type === 'FEED') {
        pushStr('\n\n');
      } else if (ln.type === 'CUT') {
        if (opts.autoCut !== false) bytes.push(0x1d, 0x56, 0x42, 0x00);
      } else if (ln.type === 'TEXT') {
        const al = ln.align === 'C' ? 1 : (ln.align === 'R' ? 2 : 0);
        bytes.push(0x1b, 0x61, al);
        bytes.push(0x1b, 0x45, ln.bold ? 1 : 0);
        bytes.push(0x1d, 0x21, ln.size2x ? 0x11 : 0x00);
        pushStr((ln.text || '') + '\n');
        bytes.push(0x1b, 0x45, 0x00, 0x1d, 0x21, 0x00);
      }
    });
    if (opts.beep) bytes.push(0x1b, 0x42, 0x02, 0x02);
    return new Uint8Array(bytes);
  }

  function toPlainWhatsAppText(parsedLines) {
    return parsedLines.map(function (ln) {
      if (ln.type === 'HR') return ln.char.repeat(24);
      if (ln.type === 'BOX') return '*' + ln.text + '*';
      if (ln.type === 'LR') return ln.left + ': ' + ln.right;
      if (ln.type === 'QR') return 'Verifikasi QR: ' + ln.value;
      if (ln.type === 'BAR') return 'No. Dokumen: ' + ln.value;
      if (ln.type === 'TEXT') return ln.bold ? '*' + ln.text + '*' : ln.text;
      return '';
    }).filter(Boolean).join('\n');
  }

  /**
   * Pemetaan Data Surat Masuk -> Kamus Struk
   */
  function mapSuratMasuk(sm, comp) {
    comp = comp || {};
    return {
      TOKO_NAMA: comp.namaLengkap || 'e-SURAT UMKM',
      TOKO_ALAMAT: comp.alamat || '',
      NOTA: sm.nomorAgenda || sm.id,
      TANGGAL: sm.tanggalTerima || '',
      JAM: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      KASIR: sm.createdBy || 'Admin',
      PELANGGAN: sm.asal || '-',
      NO_ASAL: sm.nomorSuratAsal || '-',
      SIFAT: sm.sifat || 'Biasa',
      PERIHAL: sm.perihal || '-',
      DISPOSISI: sm.tujuanDisposisi || 'Belum Disposisi',
      STATUS: sm.status || 'DICATAT'
    };
  }

  /**
   * Pemetaan Data Surat Keluar -> Kamus Struk
   */
  function mapSuratKeluar(sk, comp) {
    comp = comp || {};
    const vUrl = window.location.origin + window.location.pathname + '?v=' + (sk.kodeVerifikasi || '');
    return {
      TOKO_NAMA: comp.namaLengkap || 'e-SURAT UMKM',
      TOKO_ALAMAT: comp.alamat || '',
      NOTA: sk.nomorSurat || sk.id,
      JENIS: sk.jenisNama || sk.kodeJenis || 'Surat Keluar',
      TANGGAL: sk.tanggalSurat || sk.createdAt,
      JAM: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      KASIR: sk.createdBy || 'Admin',
      PELANGGAN: sk.tujuan || '-',
      PEJABAT: sk.pejabatNama || '-',
      PERIHAL: sk.perihal || '-',
      STATUS: sk.status || 'TERBIT',
      KODE_VERIFIKASI: sk.kodeVerifikasi || '-',
      URL_VERIFIKASI: sk.kodeVerifikasi ? vUrl : '-'
    };
  }

  /**
   * Pemetaan Data Kontrak / BAST -> Kamus Struk
   */
  function mapKontrakOrBa(doc, comp) {
    comp = comp || {};
    const vUrl = window.location.origin + window.location.pathname + '?v=' + (doc.kodeVerifikasi || '');
    return {
      TOKO_NAMA: comp.namaLengkap || 'e-SURAT UMKM',
      TOKO_ALAMAT: comp.alamat || '',
      NOTA: doc.nomorKontrak || doc.nomorBA || doc.id,
      TANGGAL: doc.tanggalMulai || doc.tanggalKegiatan || doc.createdAt,
      PELANGGAN: doc.pihakKedua || doc.tempat || '-',
      TOTAL: doc.nilaiKontrak || 0,
      PERIHAL: doc.ruangLingkup || doc.agenda || '-',
      STATUS: doc.status || 'TERBIT',
      KODE_VERIFIKASI: doc.kodeVerifikasi || '-',
      URL_VERIFIKASI: doc.kodeVerifikasi ? vUrl : '-'
    };
  }

  async function cetakViaBluetooth(bytes) {
    if (!navigator.bluetooth) {
      throw new Error('Browser tidak mendukung Web Bluetooth. Beralih ke dialog cetak browser.');
    }
    const device = await navigator.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: ['000018f0-0000-1000-8000-00805f9b34fb']
    });
    const server = await device.gatt.connect();
    const service = await server.getPrimaryService('000018f0-0000-1000-8000-00805f9b34fb');
    const chars = await service.getCharacteristics();
    const writable = chars.find(function (c) { return c.properties.write || c.properties.writeWithoutResponse; });
    if (!writable) throw new Error('Karakteristik tulis printer Bluetooth tidak ditemukan.');

    for (let i = 0; i < bytes.length; i += 20) {
      await writable.writeValue(bytes.slice(i, i + 20));
    }
  }

  function cetakViaRawBT(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    const b64 = btoa(bin);
    window.location.href = 'rawbt:base64,' + b64;
  }

  function cetakViaBrowserDialog(htmlPaper, lebarMm) {
    const area = document.getElementById('thermal-print-area');
    if (!area) return;
    area.innerHTML = '<div style="width:' + (lebarMm === 80 ? '76mm' : '54mm') + ';font-family:Courier New,monospace;font-size:11px;line-height:1.35;margin:0 auto;color:#000;">' + htmlPaper + '</div>';
    document.body.classList.add('printing-thermal');
    window.print();
    setTimeout(function () {
      document.body.classList.remove('printing-thermal');
      area.innerHTML = '';
    }, 500);
  }

  /**
   * Jendela Pratinjau & Cetak Thermal 58/80mm
   */
  function pratinjau(opts) {
    opts = opts || {};
    const templates = _config.templates || [];
    const tpl = templates.find(function (t) { return t.kode === opts.jenis; }) || templates[0] || {
      nama: 'Resi Dokumen',
      lebar: 32,
      isi: '[C][B]{{TOKO_NAMA}}\n[=]\n[LR]Nomor||{{NOTA}}\n[LR]Tanggal||{{TANGGAL|tgl}}\n[L]{{PERIHAL}}\n[QR]{{URL_VERIFIKASI}}'
    };

    const localPref = JSON.parse(localStorage.getItem('esurat_printer_pref') || '{}');
    let lebarMm = Number(localPref.lebarKertas || _config.server?.lebarKertas || 58);
    let rangkap = Number(localPref.rangkap || _config.server?.rangkap || 1);

    const root = document.getElementById('modal-root');
    const buildModal = function () {
      const cols = lebarMm === 80 ? 48 : 32;
      const parsed = renderLines(tpl.isi, opts.data || {}, cols);
      const htmlPaper = renderHtmlPreview(parsed, cols, (opts.data || {}).TOKO_NAMA);

      root.innerHTML = [
        '<div id="struk-modal" class="fixed inset-0 z-[85] bg-surface-container-lowest/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">',
        '  <div class="w-full max-w-2xl glass-modal border border-outline-variant rounded-2xl overflow-hidden shadow-2xl my-auto">',
        '    <div class="px-6 py-4 border-b border-outline-variant flex items-center justify-between">',
        '      <div class="flex items-center gap-2.5">',
        '        <span class="material-symbols-outlined text-primary">receipt_long</span>',
        '        <div>',
        '          <h3 class="text-title-md text-on-surface font-semibold">Pratinjau Cetak Thermal (' + lebarMm + ' mm)</h3>',
        '          <p class="text-label-sm text-on-surface-variant">' + AppUI.esc(tpl.nama) + ' • ' + AppUI.esc(opts.nomor || '') + '</p>',
        '        </div>',
        '      </div>',
        '      <button id="btn-close-struk" class="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high cursor-pointer"><span class="material-symbols-outlined">close</span></button>',
        '    </div>',
        '    <div class="p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-start">',
        '      <div class="md:col-span-7 flex justify-center bg-surface-container-lowest/70 p-4 rounded-xl border border-outline-variant overflow-x-auto">',
        '        <div id="thermal-preview-box" class="thermal-paper ' + (lebarMm === 80 ? 'w-80' : 'w-58') + '">' + htmlPaper + '</div>',
        '      </div>',
        '      <div class="md:col-span-5 flex flex-col gap-3">',
        '        <div>',
        '          <label class="block text-label-sm text-on-surface-variant uppercase mb-1.5">Ukuran Kertas</label>',
        '          <div class="grid grid-cols-2 gap-2">',
        '            <button data-paper="58" class="btn-paper-size h-9 rounded-lg border text-label-md cursor-pointer ' + (lebarMm === 58 ? 'border-primary bg-primary/15 text-primary font-semibold' : 'border-outline-variant text-on-surface-variant') + '">58 mm (32 kol)</button>',
        '            <button data-paper="80" class="btn-paper-size h-9 rounded-lg border text-label-md cursor-pointer ' + (lebarMm === 80 ? 'border-primary bg-primary/15 text-primary font-semibold' : 'border-outline-variant text-on-surface-variant') + '">80 mm (48 kol)</button>',
        '          </div>',
        '        </div>',
        '        <div>',
        '          <label class="block text-label-sm text-on-surface-variant uppercase mb-1.5">Rangkap Cetak</label>',
        '          <select id="sel-rangkap" class="w-full h-9 px-3 rounded-lg bg-background border border-outline-variant text-on-surface text-body-sm">',
        '            <option value="1" ' + (rangkap === 1 ? 'selected' : '') + '>1 Rangkap</option>',
        '            <option value="2" ' + (rangkap === 2 ? 'selected' : '') + '>2 Rangkap</option>',
        '            <option value="3" ' + (rangkap === 3 ? 'selected' : '') + '>3 Rangkap</option>',
        '          </select>',
        '        </div>',
        '        <div class="border-t border-outline-variant/60 pt-3 flex flex-col gap-2">',
        '          <button id="btn-print-dialog" class="w-full h-10 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary flex items-center justify-center gap-2 text-label-lg cursor-pointer"><span class="material-symbols-outlined text-[18px]">print</span> Cetak Dialog Browser</button>',
        '          <button id="btn-print-bt" class="w-full h-10 rounded-lg border border-outline-variant bg-surface-container text-on-surface hover:border-primary hover:text-primary flex items-center justify-center gap-2 text-label-md cursor-pointer"><span class="material-symbols-outlined text-[18px]">bluetooth</span> Web Bluetooth ESC/POS</button>',
        '          <button id="btn-print-rawbt" class="w-full h-10 rounded-lg border border-outline-variant bg-surface-container text-on-surface hover:border-primary hover:text-primary flex items-center justify-center gap-2 text-label-md cursor-pointer"><span class="material-symbols-outlined text-[18px]">smartphone</span> RawBT Android</button>',
        '          <button id="btn-share-wa" class="w-full h-10 rounded-lg border border-tertiary/40 bg-tertiary/10 text-tertiary hover:bg-tertiary/20 flex items-center justify-center gap-2 text-label-md cursor-pointer"><span class="material-symbols-outlined text-[18px]">share</span> Kirim Ringkasan WhatsApp</button>',
        '        </div>',
        '      </div>',
        '    </div>',
        '  </div>',
        '</div>'
      ].join('');

      document.getElementById('btn-close-struk').onclick = function () { root.innerHTML = ''; };
      root.querySelectorAll('.btn-paper-size').forEach(function (btn) {
        btn.onclick = function () {
          lebarMm = Number(btn.getAttribute('data-paper'));
          localStorage.setItem('esurat_printer_pref', JSON.stringify({ lebarKertas: lebarMm, rangkap: rangkap }));
          buildModal();
        };
      });
      document.getElementById('sel-rangkap').onchange = function (e) {
        rangkap = Number(e.target.value) || 1;
        localStorage.setItem('esurat_printer_pref', JSON.stringify({ lebarKertas: lebarMm, rangkap: rangkap }));
      };
      document.getElementById('btn-print-dialog').onclick = function () {
        let multi = '';
        for (let r = 0; r < rangkap; r++) multi += (r > 0 ? '<div style="page-break-before:always;"></div>' : '') + htmlPaper;
        cetakViaBrowserDialog(multi, lebarMm);
      };
      document.getElementById('btn-print-bt').onclick = async function () {
        try {
          const bytes = buildEscPosBytes(parsed, cols, _config.server);
          await cetakViaBluetooth(bytes);
          AppUI.toast('Terkirim ke printer Bluetooth!', 'success');
        } catch (err) {
          AppUI.toast(err.message + ' Membuka dialog cetak...', 'warning');
          cetakViaBrowserDialog(htmlPaper, lebarMm);
        }
      };
      document.getElementById('btn-print-rawbt').onclick = function () {
        try {
          const bytes = buildEscPosBytes(parsed, cols, _config.server);
          cetakViaRawBT(bytes);
        } catch (err) {
          cetakViaBrowserDialog(htmlPaper, lebarMm);
        }
      };
      document.getElementById('btn-share-wa').onclick = function () {
        const txt = encodeURIComponent(toPlainWhatsAppText(parsed));
        const wa = opts.waNomor ? ('https://wa.me/' + opts.waNomor.replace(/[^\d]/g, '') + '?text=' + txt) : ('https://wa.me/?text=' + txt);
        window.open(wa, '_blank', 'noopener');
      };
    };

    buildModal();
  }

  window.StrukPrinter = {
    pasang: pasang,
    renderLines: renderLines,
    renderHtmlPreview: renderHtmlPreview,
    buildEscPosBytes: buildEscPosBytes
  };

  window.StrukUI = {
    pratinjau: pratinjau,
    mapSuratMasuk: mapSuratMasuk,
    mapSuratKeluar: mapSuratKeluar,
    mapKontrakOrBa: mapKontrakOrBa
  };
})();
