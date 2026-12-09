// ============================================================================
// pages-admin.js — Modul Administrasi & Sistem (Dashboard, Rekap, Doc Engine,
// Master Penomoran, Pejabat, Pengguna, Perusahaan, Log Aktivitas, & Struk)
// ============================================================================

(function () {
  // --------------------------------------------------------------------------
  // W-05: DASHBOARD UTAMA
  // --------------------------------------------------------------------------
  function renderDashboard(container) {
    const boot = API.getCached('boot', 3600000) || {};
    const user = Auth.getUser() || {};

    container.innerHTML = [
      '<div class="space-y-6">',
      '  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">',
      '    <div>',
      '      <h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Dashboard Operasional</h1>',
      '      <p class="text-body-sm text-on-surface-variant">Selamat datang, <strong class="text-on-surface">' + AppUI.esc(user.nama || user.username || 'Pengguna') + '</strong> (' + AppUI.esc(user.role || '-') + ') — ' + AppUI.esc((boot.perusahaan && boot.perusahaan.namaLengkap) || 'Sistem Arsip &amp; Persuratan') + '</p>',
      '    </div>',
      '    <div class="flex flex-wrap items-center gap-2">',
      '      <a href="#/surat-masuk?new=1" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold text-label-md hover:bg-primary transition-all"><span class="material-symbols-outlined text-[17px]">move_to_inbox</span><span>+ Surat Masuk</span></a>',
      Auth.isAdmin() ? '<a href="#/surat-keluar?new=1" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-primary/50 bg-primary/10 text-primary font-semibold text-label-md hover:bg-primary hover:text-on-primary transition-all"><span class="material-symbols-outlined text-[17px]">outbox</span><span>+ Surat Keluar</span></a>' : '',
      '    </div>',
      '  </div>',

      '  <div id="dash-kpis" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">' + [0, 1, 2, 3].map(function () {
        return '<div class="rounded-xl bg-surface-container border border-outline-variant p-5 h-28 animate-pulse"></div>';
      }).join('') + '</div>',

      '  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">',
      '    <div class="lg:col-span-7 rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
      '      <div class="flex items-center justify-between"><h2 class="text-title-md text-on-surface font-semibold">Surat Keluar Terbaru</h2><a href="#/surat-keluar" class="text-label-md text-primary hover:underline">Lihat Semua</a></div>',
      '      <div id="dash-recent-sk" class="divide-y divide-outline-variant/60 text-body-sm text-on-surface-variant">Memuat data...</div>',
      '    </div>',
      '    <div class="lg:col-span-5 rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
      '      <div class="flex items-center justify-between"><h2 class="text-title-md text-on-surface font-semibold">Disposisi &amp; Surat Masuk</h2><a href="#/surat-masuk" class="text-label-md text-primary hover:underline">Lihat Semua</a></div>',
      '      <div id="dash-recent-sm" class="divide-y divide-outline-variant/60 text-body-sm text-on-surface-variant">Memuat data...</div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');

    API.swr('dashboard_stats', function () { return API.call('getDashboardStats', {}); }, function (stats) {
      if (!stats) return;
      const cards = [
        { label: 'Total Surat Masuk', val: stats.totalSuratMasuk || 0, sub: (stats.belumDisposisi || 0) + ' menunggu disposisi', icon: 'move_to_inbox', tone: 'text-primary' },
        { label: 'Surat Keluar Terbit', val: stats.totalSuratKeluar || 0, sub: (stats.drafSuratKeluar || 0) + ' draf tersimpan', icon: 'outbox', tone: 'text-tertiary' },
        { label: 'Kontrak Aktif', val: stats.kontrakAktif || 0, sub: (stats.kontrakAkanBerakhir || 0) + ' akan berakhir (30 hr)', icon: 'contract', tone: 'text-secondary' },
        { label: 'Berita Acara &amp; Arsip', val: (stats.totalBeritaAcara || 0) + (stats.totalArsip || 0), sub: (stats.totalBeritaAcara || 0) + ' BA · ' + (stats.totalArsip || 0) + ' Arsip', icon: 'folder_special', tone: 'text-amber-400' }
      ];

      document.getElementById('dash-kpis').innerHTML = cards.map(function (c) {
        return [
          '<div class="rounded-xl bg-surface-container border border-outline-variant p-5 flex items-start justify-between gap-3">',
          '  <div>',
          '    <span class="text-label-sm text-on-surface-variant uppercase tracking-wider">' + c.label + '</span>',
          '    <div class="text-2xl md:text-3xl font-bold text-on-surface mt-1.5 tabular-nums">' + Number(c.val).toLocaleString('id-ID') + '</div>',
          '    <div class="text-xs text-on-surface-variant mt-1">' + c.sub + '</div>',
          '  </div>',
          '  <div class="w-10 h-10 rounded-lg bg-surface-container-high border border-outline-variant flex items-center justify-center ' + c.tone + ' shrink-0"><span class="material-symbols-outlined">' + c.icon + '</span></div>',
          '</div>'
        ].join('');
      }).join('');

      const recentSk = Array.isArray(stats.recentSuratKeluar) ? stats.recentSuratKeluar : [];
      document.getElementById('dash-recent-sk').innerHTML = recentSk.length ? recentSk.map(function (r) {
        return [
          '<div class="py-3 flex items-center justify-between gap-3">',
          '  <div class="min-w-0"><div class="font-mono-doc text-xs text-primary truncate">' + AppUI.esc(r.nomorSurat || '[DRAF]') + '</div><div class="text-on-surface font-medium truncate">' + AppUI.esc(r.perihal) + '</div><div class="text-xs text-on-surface-variant truncate">Kepada: ' + AppUI.esc(r.tujuan) + '</div></div>',
          '  <div class="shrink-0 text-right">' + AppUI.statusBadge(r.status) + '<div class="text-[11px] text-on-surface-variant mt-1">' + AppUI.fmtDate(r.tanggalSurat) + '</div></div>',
          '</div>'
        ].join('');
      }).join('') : '<div class="py-6 text-center text-on-surface-variant">Belum ada surat keluar.</div>';

      const recentSm = Array.isArray(stats.recentSuratMasuk) ? stats.recentSuratMasuk : [];
      document.getElementById('dash-recent-sm').innerHTML = recentSm.length ? recentSm.map(function (r) {
        return [
          '<div class="py-3 flex items-center justify-between gap-3">',
          '  <div class="min-w-0"><a href="#/surat-masuk?detail=' + encodeURIComponent(r.id) + '" class="font-mono-doc text-xs text-primary hover:underline truncate block">' + AppUI.esc(r.nomorAgenda) + '</a><div class="text-on-surface font-medium truncate">' + AppUI.esc(r.perihal) + '</div><div class="text-xs text-on-surface-variant truncate">Dari: ' + AppUI.esc(r.asal) + '</div></div>',
          '  <div class="shrink-0 text-right">' + AppUI.statusBadge(r.status) + '<div class="text-[11px] text-on-surface-variant mt-1">' + AppUI.fmtDate(r.tanggalTerima) + '</div></div>',
          '</div>'
        ].join('');
      }).join('') : '<div class="py-6 text-center text-on-surface-variant">Belum ada surat masuk.</div>';
    }, 180000);
  }

  // --------------------------------------------------------------------------
  // W-16: REKAP & LAPORAN ARSIP
  // --------------------------------------------------------------------------
  function renderRekap(container) {
    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10);
    const today = now.toISOString().slice(0, 10);

    container.innerHTML = [
      '<div class="space-y-6">',
      '  <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Rekap &amp; Laporan Arsip</h1><p class="text-body-sm text-on-surface-variant">Rekapitulasi Surat Masuk, Surat Keluar, Kontrak, &amp; Berita Acara</p></div>',
      '  <div class="rounded-xl bg-surface-container border border-outline-variant p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">',
      '    <div><label class="block text-label-md text-on-surface-variant mb-1">Dari Tanggal</label><input id="rk-start" type="date" value="' + firstOfMonth + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface text-body-sm" /></div>',
      '    <div><label class="block text-label-md text-on-surface-variant mb-1">Sampai Tanggal</label><input id="rk-end" type="date" value="' + today + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface text-body-sm" /></div>',
      '    <div><label class="block text-label-md text-on-surface-variant mb-1">Kategori Dokumen</label><select id="rk-kat" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface text-body-sm"><option value="ALL">Semua Modul</option><option value="SM">Surat Masuk</option><option value="SK">Surat Keluar</option><option value="KTR">Kontrak</option><option value="BA">Berita Acara</option></select></div>',
      '    <div class="flex items-center gap-2">',
      '      <button type="button" id="btn-rk-filter" class="flex-1 h-10 px-4 rounded-lg bg-primary-container text-on-primary font-semibold text-body-sm hover:bg-primary cursor-pointer">Terapkan</button>',
      '      <button type="button" id="btn-rk-csv" class="h-10 px-3 rounded-lg border border-outline-variant bg-surface-container-high text-on-surface text-body-sm hover:border-primary cursor-pointer" title="Unduh CSV"><span class="material-symbols-outlined text-[18px]">download</span></button>',
      '    </div>',
      '  </div>',
      '  <div id="rk-summary" class="grid grid-cols-2 lg:grid-cols-4 gap-4"></div>',
      '  <div id="rk-table-wrap" class="rounded-xl bg-surface-container border border-outline-variant overflow-hidden"><div class="p-8 text-center text-on-surface-variant">Memuat rekap arsip...</div></div>',
      '</div>'
    ].join('');

    let lastRows = [];

    const loadRekap = async function () {
      const start = document.getElementById('rk-start').value;
      const end = document.getElementById('rk-end').value;
      const kat = document.getElementById('rk-kat').value;

      const [smRes, skRes, ktrRes, baRes] = await Promise.all([
        API.call('getSuratMasukList', {}),
        API.call('getSuratKeluarList', {}),
        API.call('getKontrakList', {}),
        API.call('getBeritaAcaraList', {})
      ]);

      const toArr = function (r) { return Array.isArray(r && r.data) ? r.data : (Array.isArray(r) ? r : []); };
      const inRange = function (d) {
        if (!d) return true;
        const s = String(d).slice(0, 10);
        if (start && s < start) return false;
        if (end && s > end) return false;
        return true;
      };

      const smList = toArr(smRes).filter(function (x) { return inRange(x.tanggalTerima || x.tanggalSurat); }).map(function (x) {
        return { modul: 'SM', nomor: x.nomorAgenda || '-', tanggal: x.tanggalTerima || x.tanggalSurat || '', pihak: x.asal || '-', perihal: x.perihal || '-', status: x.status || '-' };
      });
      const skList = toArr(skRes).filter(function (x) { return inRange(x.tanggalSurat); }).map(function (x) {
        return { modul: 'SK', nomor: x.nomorSurat || '[DRAF]', tanggal: x.tanggalSurat || '', pihak: x.tujuan || '-', perihal: x.perihal || '-', status: x.status || '-' };
      });
      const ktrList = toArr(ktrRes).filter(function (x) { return inRange(x.tanggalMulai); }).map(function (x) {
        return { modul: 'KTR', nomor: x.nomorKontrak || '[DRAF]', tanggal: x.tanggalMulai || '', pihak: x.pihakKedua || '-', perihal: x.ruangLingkup || x.kodeJenis || '-', status: x.statusDinamis || x.status || '-' };
      });
      const baList = toArr(baRes).filter(function (x) { return inRange(x.tanggalKegiatan); }).map(function (x) {
        return { modul: 'BA', nomor: x.nomorBA || '[DRAF]', tanggal: x.tanggalKegiatan || '', pihak: x.tempat || '-', perihal: x.agenda || '-', status: x.status || '-' };
      });

      document.getElementById('rk-summary').innerHTML = [
        { label: 'Surat Masuk', count: smList.length, tone: 'text-primary' },
        { label: 'Surat Keluar', count: skList.length, tone: 'text-tertiary' },
        { label: 'Kontrak', count: ktrList.length, tone: 'text-secondary' },
        { label: 'Berita Acara', count: baList.length, tone: 'text-amber-400' }
      ].map(function (s) {
        return '<div class="rounded-xl bg-surface-container border border-outline-variant p-4"><span class="text-label-sm text-on-surface-variant uppercase">' + s.label + '</span><div class="text-2xl font-bold ' + s.tone + ' mt-1 tabular-nums">' + s.count + '</div></div>';
      }).join('');

      let merged = [];
      if (kat === 'ALL' || kat === 'SM') merged = merged.concat(smList);
      if (kat === 'ALL' || kat === 'SK') merged = merged.concat(skList);
      if (kat === 'ALL' || kat === 'KTR') merged = merged.concat(ktrList);
      if (kat === 'ALL' || kat === 'BA') merged = merged.concat(baList);

      merged.sort(function (a, b) { return String(b.tanggal || '').localeCompare(String(a.tanggal || '')); });
      lastRows = merged;

      document.getElementById('rk-table-wrap').innerHTML = [
        '<div class="overflow-x-auto"><table class="w-full text-left border-collapse">',
        '  <thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant"><th class="py-3 px-4">Modul</th><th class="py-3 px-4">Nomor / Agenda</th><th class="py-3 px-4">Tanggal</th><th class="py-3 px-4">Pihak / Lokasi</th><th class="py-3 px-4">Perihal / Agenda</th><th class="py-3 px-4">Status</th></tr></thead>',
        '  <tbody class="divide-y divide-outline-variant/60 text-body-sm">' + (merged.length ? merged.map(function (r) {
          return '<tr class="hover:bg-primary/5"><td class="py-3 px-4 font-mono-doc text-xs font-bold text-primary">' + AppUI.esc(r.modul) + '</td><td class="py-3 px-4 font-mono-doc text-on-surface whitespace-nowrap">' + AppUI.esc(r.nomor) + '</td><td class="py-3 px-4 text-on-surface-variant whitespace-nowrap">' + AppUI.fmtDate(r.tanggal) + '</td><td class="py-3 px-4 text-on-surface">' + AppUI.esc(r.pihak) + '</td><td class="py-3 px-4 text-on-surface-variant max-w-xs truncate">' + AppUI.esc(r.perihal) + '</td><td class="py-3 px-4">' + AppUI.statusBadge(r.status) + '</td></tr>';
        }).join('') : '<tr><td colspan="6" class="py-10 text-center text-on-surface-variant">Tidak ada data pada rentang tanggal ini.</td></tr>') + '</tbody>',
        '</table></div>'
      ].join('');
    };

    document.getElementById('btn-rk-filter').onclick = loadRekap;
    document.getElementById('btn-rk-csv').onclick = function () {
      if (!lastRows.length) { AppUI.toast('Tidak ada data untuk diekspor.', 'info'); return; }
      const headers = ['Modul', 'Nomor', 'Tanggal', 'Pihak/Lokasi', 'Perihal/Agenda', 'Status'];
      const csvLines = [headers.join(',')].concat(lastRows.map(function (r) {
        return [r.modul, r.nomor, r.tanggal, r.pihak, r.perihal, r.status].map(function (v) {
          return '"' + String(v || '').replace(/"/g, '""') + '"';
        }).join(',');
      }));
      const blob = new Blob(['﻿' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Rekap_Arsip_' + today + '.csv';
      a.click();
      URL.revokeObjectURL(url);
      AppUI.toast('File CSV berhasil diunduh.', 'success');
    };

    loadRekap();
  }

  // --------------------------------------------------------------------------
  // W-17: DOC ENGINE (Template Manager & Scanner {{...}})
  // --------------------------------------------------------------------------
  function renderDocEngine(container) {
    if (!Auth.isAdmin()) {
      container.innerHTML = '<div class="rounded-xl bg-surface-container border border-error/40 p-8 text-center text-error">Akses ditolak. Modul Doc Engine hanya untuk Admin &amp; Super Admin.</div>';
      return;
    }

    const boot = API.getCached('boot', 3600000) || {};
    const templates = (boot.docEngine && boot.docEngine.templates) || [];

    container.innerHTML = [
      '<div class="space-y-6">',
      '  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">',
      '    <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Doc Engine &amp; Template Surat</h1><p class="text-body-sm text-on-surface-variant">Pemindai Placeholder <code class="font-mono-doc text-primary">{{FIELD|MODIFIER}}</code> &amp; Pustaka Template Dokumen</p></div>',
      '    <button type="button" id="btn-de-new" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer"><span class="material-symbols-outlined text-[18px]">add</span><span>+ Template Baru</span></button>',
      '  </div>',

      '  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">',
      '    <div class="lg:col-span-5 rounded-xl bg-surface-container border border-outline-variant p-5 space-y-3">',
      '      <h2 class="text-title-md text-on-surface font-semibold">Daftar Template Tersedia (' + templates.length + ')</h2>',
      '      <div id="de-tpl-list" class="space-y-2.5">' + (templates.length ? templates.map(function (t) {
        return [
          '<button type="button" data-de-pick="' + AppUI.esc(t.id) + '" class="w-full text-left p-3.5 rounded-xl bg-surface-container-low border border-outline-variant hover:border-primary transition-all cursor-pointer">',
          '  <div class="flex items-center justify-between gap-2"><span class="font-mono-doc text-xs text-primary font-bold">' + AppUI.esc(t.kode) + '</span><span class="text-[11px] text-on-surface-variant">' + AppUI.esc(t.id) + '</span></div>',
          '  <div class="text-body-md text-on-surface font-semibold mt-1">' + AppUI.esc(t.nama) + '</div>',
          '</button>'
        ].join('');
      }).join('') : '<div class="p-6 text-center text-on-surface-variant text-body-sm">Belum ada template tersimpan. Gunakan simulator di samping untuk menguji placeholder.</div>') + '</div>',
      '    </div>',

      '    <div class="lg:col-span-7 rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
      '      <div class="flex items-center justify-between"><h2 class="text-title-md text-on-surface font-semibold">Editor &amp; Scanner Placeholder</h2><span id="de-scan-count" class="px-2.5 py-0.5 rounded-full bg-primary/15 text-primary font-mono-doc text-xs">0 variabel</span></div>',
      '      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1">Kode Jenis</label><input id="de-kode" value="SPH" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface font-mono-doc text-body-sm" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1">Nama Template</label><input id="de-nama" value="Surat Penawaran Harga" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface text-body-sm" /></div>',
      '      </div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Naskah Template ({{NAMA_FIELD|rupiah / tanggal / upper}})</label><textarea id="de-editor" rows="8" class="w-full p-3.5 rounded-lg bg-background border border-outline-variant text-on-surface font-mono-doc text-xs leading-relaxed">Kepada Yth.\n{{TUJUAN}}\n\nSehubungan dengan perihal {{PERIHAL}} pada tanggal {{TANGGAL|tanggal}}, bersama ini kami sampaikan penawaran sebesar {{NILAI_PENAWARAN|rupiah}}.\n\n{{ISI}}</textarea></div>',\n      '      <div id="de-scan-preview" class="p-3.5 rounded-lg bg-surface-container-low border border-outline-variant text-xs text-on-surface-variant space-y-2"></div>',\n      '      <div class="flex justify-end gap-2">',\n      '        <button type="button" id="btn-de-scan" class="px-4 py-2 rounded-lg border border-outline-variant text-on-surface text-body-sm hover:border-primary cursor-pointer">Pindai Variabel</button>',\n      '        <button type="button" id="btn-de-save" class="px-5 py-2 rounded-lg bg-primary-container text-on-primary font-semibold text-body-sm hover:bg-primary cursor-pointer">Simpan Template</button>',\n      '      </div>',\n      '    </div>',\n      '  </div>',\n      '</div>'\n    ].join('');\n\n    const editor = document.getElementById('de-editor');\n    const scanBox = document.getElementById('de-scan-preview');\n    const scanCount = document.getElementById('de-scan-count');\n\n    const runScan = function () {\n      if (!window.DocEngine || !DocEngine.scanText) {\n        scanBox.textContent = 'DocEngine scanner belum termuat.';\n        return;\n      }\n      const res = DocEngine.scanText(editor.value || '');\n      scanCount.textContent = res.bidang.length + ' variabel';\n      scanBox.innerHTML = '<div class="font-semibold text-on-surface">Variabel Terdeteksi:</div>' + (res.bidang.length\n        ? '<div class="flex flex-wrap gap-1.5">' + res.bidang.map(function (b) {\n            return '<span class="px-2 py-0.5 rounded bg-primary/15 text-primary font-mono-doc">' + AppUI.esc(b.key) + (b.modifier ? '|' + AppUI.esc(b.modifier) : '') + '</span>';\n          }).join('') + '</div>'\n        : '<div class="italic">Tidak ada placeholder {{...}} pada naskah.</div>');\n    };\n\n    editor.oninput = runScan;\n    document.getElementById('btn-de-scan').onclick = runScan;\n\n    container.querySelectorAll('[data-de-pick]').forEach(function (btn) {\n      btn.onclick = function () {\n        const tpl = templates.find(function (x) { return x.id === btn.getAttribute('data-de-pick'); });\n        if (!tpl) return;\n        document.getElementById('de-kode').value = tpl.kode || '';\n        document.getElementById('de-nama').value = tpl.nama || '';\n        editor.value = tpl.isiTemplate || '';\n        runScan();\n      };\n    });\n\n    document.getElementById('btn-de-new').onclick = function () {\n      document.getElementById('de-kode').value = '';\n      document.getElementById('de-nama').value = '';\n      editor.value = '';\n      runScan();\n    };\n\n    document.getElementById('btn-de-save').onclick = async function () {\n      const payload = {\n        kode: document.getElementById('de-kode').value.trim(),\n        nama: document.getElementById('de-nama').value.trim(),\n        isiTemplate: editor.value\n      };\n      if (!payload.kode || !payload.nama) {\n        AppUI.toast('Kode dan nama template wajib diisi.', 'error');\n        return;\n      }\n      const res = await API.call('saveDocTemplate', payload);\n      if (res && res.success) {\n        API.clearCache('boot');\n        AppUI.toast(res.message || 'Template disimpan.', 'success');\n      } else {\n        AppUI.toast((res && res.message) || 'Gagal menyimpan template.', 'error');\n      }\n    };\n\n    runScan();\n  }\n\n  // --------------------------------------------------------------------------\n  // W-18: MASTER PENOMORAN (19 Jenis Surat & Konter Nomor Global)\n  // --------------------------------------------------------------------------\n  function renderMasterPenomoran(container) {\n    if (!Auth.isAdmin()) {\n      container.innerHTML = '<div class="rounded-xl bg-surface-container border border-error/40 p-8 text-center text-error">Akses ditolak. Modul Master Penomoran hanya untuk Admin &amp; Super Admin.</div>';\n      return;\n    }\n\n    const boot = API.getCached('boot', 3600000) || {};\n    const jenisList = Array.isArray(boot.jenisSurat) ? boot.jenisSurat : [];\n    const konterList = Array.isArray(boot.konterNomor) ? boot.konterNomor : [];\n\n    container.innerHTML = [\n      '<div class="space-y-6">',\n      '  <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Master Penomoran</h1><p class="text-body-sm text-on-surface-variant">Konfigurasi 19 Jenis Dokumen &amp; Pemantauan Konter Nomor Urut Global</p></div>',\n\n      '  <div class="rounded-xl bg-surface-container border border-outline-variant overflow-hidden">',\n      '    <div class="px-5 py-4 border-b border-outline-variant flex items-center justify-between"><h2 class="text-title-md text-on-surface font-semibold">Daftar Jenis Surat (' + jenisList.length + ')</h2><span class="text-xs text-on-surface-variant">Sumber: Boot Cache</span></div>',\n      '    <div class="overflow-x-auto"><table class="w-full text-left border-collapse">',\n      '      <thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant"><th class="py-3 px-5">Kode</th><th class="py-3 px-4">Nama Jenis Dokumen</th><th class="py-3 px-4">Format Nomor</th><th class="py-3 px-4">Status</th></tr></thead>',\n      '      <tbody class="divide-y divide-outline-variant/60 text-body-sm">' + (jenisList.length ? jenisList.map(function (j) {\n        const aktif = j.aktif !== false && String(j.aktif) !== 'false';\n        return '<tr class="hover:bg-primary/5"><td class="py-3 px-5 font-mono-doc text-primary font-bold">' + AppUI.esc(j.kode) + '</td><td class="py-3 px-4 text-on-surface">' + AppUI.esc(j.nama) + '</td><td class="py-3 px-4 font-mono-doc text-xs text-on-surface-variant">' + AppUI.esc(j.formatNomor || '{NO}/{KODE}/{BULAN_ROMawi}/{TAHUN}') + '</td><td class="py-3 px-4">' + (aktif ? '<span class="px-2 py-0.5 rounded-full bg-tertiary/15 text-tertiary text-xs">AKTIF</span>' : '<span class="px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant text-xs">NONAKTIF</span>') + '</td></tr>';\n      }).join('') : '<tr><td colspan="4" class="py-8 text-center text-on-surface-variant">Data jenis surat belum tersedia.</td></tr>') + '</tbody>',\n      '    </table></div>',\n      '  </div>',\n\n      '  <div class="rounded-xl bg-surface-container border border-outline-variant overflow-hidden">',\n      '    <div class="px-5 py-4 border-b border-outline-variant"><h2 class="text-title-md text-on-surface font-semibold">Konter Nomor Global</h2></div>',\n      '    <div class="overflow-x-auto"><table class="w-full text-left border-collapse">',\n      '      <thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant"><th class="py-3 px-5">Kunci Konter</th><th class="py-3 px-4">Tahun</th><th class="py-3 px-4">Nomor Terakhir</th></tr></thead>',\n      '      <tbody class="divide-y divide-outline-variant/60 text-body-sm">' + (konterList.length ? konterList.map(function (k) {\n        return '<tr><td class="py-3 px-5 font-mono-doc text-primary">' + AppUI.esc(k.key || k.kode || '-') + '</td><td class="py-3 px-4 text-on-surface-variant">' + AppUI.esc(k.tahun || '-') + '</td><td class="py-3 px-4 font-mono-doc font-bold text-on-surface">' + Number(k.nomorTerakhir || k.lastNumber || 0) + '</td></tr>';\n      }).join('') : '<tr><td colspan="3" class="py-8 text-center text-on-surface-variant">Belum ada riwayat konter nomor.</td></tr>') + '</tbody>',\n      '    </table></div>',\n      '  </div>',\n      '</div>'\n    ].join('');\n  }\n\n  // --------------------------------------------------------------------------\n  // W-19: PEJABAT PENANDATANGAN\n  // --------------------------------------------------------------------------\n  function renderPejabat(container) {\n    if (!Auth.isAdmin()) {\n      container.innerHTML = '<div class="rounded-xl bg-surface-container border border-error/40 p-8 text-center text-error">Akses ditolak. Modul Pejabat hanya untuk Admin &amp; Super Admin.</div>';\n      return;\n    }\n\n    let listData = [];\n\n    const draw = function () {\n      container.innerHTML = [\n        '<div class="space-y-6">',\n        '  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">',\n        '    <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Pejabat Penandatangan</h1><p class="text-body-sm text-on-surface-variant">Kelola Daftar Pejabat Resmi untuk Dokumen &amp; Berita Acara</p></div>',\n        '    <button type="button" id="btn-new-pejabat" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer"><span class="material-symbols-outlined text-[18px]">person_add</span><span>+ Tambah Pejabat</span></button>',\n        '  </div>',\n        '  <div class="rounded-xl bg-surface-container border border-outline-variant overflow-hidden">',\n        '    <div class="overflow-x-auto"><table class="w-full text-left border-collapse">',\n        '      <thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant"><th class="py-3.5 px-5">Nama Lengkap</th><th class="py-3.5 px-4">Jabatan</th><th class="py-3.5 px-4">NIP / ID</th><th class="py-3.5 px-4">Status</th><th class="py-3.5 px-5 text-right">Aksi</th></tr></thead>',\n        '      <tbody class="divide-y divide-outline-variant/60 text-body-sm">' + (listData.length ? listData.map(function (p) {\n          const aktif = p.aktif !== false && String(p.aktif) !== 'false';\n          return [\n            '<tr class="hover:bg-primary/5">',\n            '  <td class="py-3.5 px-5 text-on-surface font-semibold">' + AppUI.esc(p.nama) + '</td>',\n            '  <td class="py-3.5 px-4 text-on-surface-variant">' + AppUI.esc(p.jabatan) + '</td>',\n            '  <td class="py-3.5 px-4 font-mono-doc text-xs text-on-surface-variant">' + AppUI.esc(p.nip || p.id || '-') + '</td>',\n            '  <td class="py-3.5 px-4">' + (aktif ? '<span class="px-2.5 py-0.5 rounded-full bg-tertiary/15 text-tertiary text-xs">AKTIF</span>' : '<span class="px-2.5 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant text-xs">NONAKTIF</span>') + '</td>',\n            '  <td class="py-3.5 px-5 text-right whitespace-nowrap"><button type="button" data-pjb-edit="' + AppUI.esc(p.id) + '" class="p-1.5 rounded-lg text-on-surface-variant hover:text-primary cursor-pointer" title="Edit Pejabat"><span class="material-symbols-outlined text-[18px]">edit</span></button></td>',\n            '</tr>'\n          ].join('');\n        }).join('') : '<tr><td colspan="5" class="py-10 text-center text-on-surface-variant">Belum ada data pejabat.</td></tr>') + '</tbody>',\n        '    </table></div>',\n        '  </div>',\n        '</div>'\n      ].join('');\n\n      document.getElementById('btn-new-pejabat').onclick = function () { openPejabatModal(null, function () { renderPejabat(container); }); };\n      container.querySelectorAll('[data-pjb-edit]').forEach(function (b) {\n        b.onclick = function () {\n          const item = listData.find(function (x) { return x.id === b.getAttribute('data-pjb-edit'); });\n          if (item) openPejabatModal(item, function () { renderPejabat(container); });\n        };\n      });\n    };\n\n    API.swr('pejabat_list', function () { return API.call('getPejabatList', {}); }, function (data) {\n      if (Array.isArray(data) && data.length) {\n        listData = data;\n      } else {\n        const boot = API.getCached('boot', 3600000) || {};\n        listData = Array.isArray(boot.pejabat) ? boot.pejabat : [];\n      }\n      draw();\n    }, 300000);\n  }\n\n  function openPejabatModal(item, onDone) {\n    const root = document.getElementById('modal-root');\n    const isEdit = !!item;\n    root.innerHTML = [\n      '<div class="fixed inset-0 z-[80] bg-surface-container-lowest/80 backdrop-blur-md flex items-center justify-center p-4">',\n      '  <div class="w-full max-w-md glass-modal border border-outline-variant rounded-2xl p-6 space-y-4">',\n      '    <div class="flex items-center justify-between"><h3 class="text-title-md text-on-surface font-semibold">' + (isEdit ? 'Edit Pejabat' : 'Tambah Pejabat Baru') + '</h3><button type="button" id="close-pjb" class="text-on-surface-variant hover:text-on-surface cursor-pointer"><span class="material-symbols-outlined">close</span></button></div>',\n      '    <form id="form-pjb" class="space-y-3">',\n      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Nama Lengkap *</label><input name="nama" required value="' + AppUI.esc(item ? item.nama : '') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',\n      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Jabatan *</label><input name="jabatan" required value="' + AppUI.esc(item ? item.jabatan : '') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',\n      '      <div><label class="block text-label-md text-on-surface-variant mb-1">NIP / Nomor Pegawai</label><input name="nip" value="' + AppUI.esc(item ? (item.nip || '') : '') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface font-mono-doc" /></div>',\n      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Status</label><select name="aktif" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface"><option value="true" ' + (!item || item.aktif !== false ? 'selected' : '') + '>AKTIF</option><option value="false" ' + (item && item.aktif === false ? 'selected' : '') + '>NONAKTIF</option></select></div>',\n      '      <div class="flex justify-end gap-2 pt-2"><button type="button" id="cancel-pjb" class="px-4 py-2 rounded-lg border border-outline-variant text-on-surface cursor-pointer">Batal</button><button type="submit" class="px-5 py-2 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer">Simpan</button></div>',\n      '    </form>',\n      '  </div>',\n      '</div>'\n    ].join('');\n\n    const close = function () { root.innerHTML = ''; };\n    document.getElementById('close-pjb').onclick = close;\n    document.getElementById('cancel-pjb').onclick = close;\n    document.getElementById('form-pjb').onsubmit = async function (e) {\n      e.preventDefault();\n      const payload = Object.fromEntries(new FormData(e.target).entries());\n      payload.aktif = payload.aktif === 'true';\n      if (isEdit) payload.id = item.id;\n      const r = await API.call('savePejabat', payload);\n      if (r && r.success) { API.clearCache('boot'); AppUI.toast(r.message || 'Pejabat disimpan.', 'success'); close(); onDone(); }\n      else AppUI.toast((r && r.message) || 'Gagal menyimpan pejabat.', 'error');\n    };\n  }\n\n  // --------------------------------------------------------------------------\n  // W-20: MANAJEMEN PENGGUNA (Super Admin)\n  // --------------------------------------------------------------------------\n  function renderPengguna(container) {\n    if (!Auth.isSuperAdmin()) {\n      container.innerHTML = '<div class="rounded-xl bg-surface-container border border-error/40 p-8 text-center text-error">Akses ditolak. Manajemen Pengguna khusus Super Admin.</div>';\n      return;\n    }\n\n    let listData = [];\n\n    const draw = function () {\n      container.innerHTML = [\n        '<div class="space-y-6">',\n        '  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">',\n        '    <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Manajemen Pengguna</h1><p class="text-body-sm text-on-surface-variant">Kelola Akun, Role (SUPER_ADMIN / ADMIN / STAFF), &amp; Status Aktif</p></div>',\n        '    <button type="button" id="btn-new-user" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer"><span class="material-symbols-outlined text-[18px]">person_add</span><span>+ Tambah Pengguna</span></button>',\n        '  </div>',\n        '  <div class="rounded-xl bg-surface-container border border-outline-variant overflow-hidden">',\n        '    <div class="overflow-x-auto"><table class="w-full text-left border-collapse">',\n        '      <thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant"><th class="py-3.5 px-5">Username</th><th class="py-3.5 px-4">Nama Lengkap</th><th class="py-3.5 px-4">Role</th><th class="py-3.5 px-4">Status</th><th class="py-3.5 px-5 text-right">Aksi</th></tr></thead>',\n        '      <tbody class="divide-y divide-outline-variant/60 text-body-sm">' + (listData.length ? listData.map(function (u) {\n          const aktif = u.aktif !== false && String(u.aktif) !== 'false' && u.status !== 'NONAKTIF';\n          return [\n            '<tr class="hover:bg-primary/5">',\n            '  <td class="py-3.5 px-5 font-mono-doc text-primary">' + AppUI.esc(u.username) + '</td>',\n            '  <td class="py-3.5 px-4 text-on-surface font-medium">' + AppUI.esc(u.nama) + '</td>',\n            '  <td class="py-3.5 px-4"><span class="px-2.5 py-0.5 rounded bg-secondary/15 text-secondary font-mono-doc text-xs">' + AppUI.esc(u.role) + '</span></td>',\n            '  <td class="py-3.5 px-4">' + (aktif ? '<span class="px-2.5 py-0.5 rounded-full bg-tertiary/15 text-tertiary text-xs">AKTIF</span>' : '<span class="px-2.5 py-0.5 rounded-full bg-error-container/50 text-error text-xs">NONAKTIF</span>') + '</td>',\n            '  <td class="py-3.5 px-5 text-right whitespace-nowrap"><button type="button" data-usr-edit="' + AppUI.esc(u.username) + '" class="p-1.5 rounded-lg text-on-surface-variant hover:text-primary cursor-pointer" title="Edit Pengguna"><span class="material-symbols-outlined text-[18px]">edit</span></button></td>',\n            '</tr>'\n          ].join('');\n        }).join('') : '<tr><td colspan="5" class="py-10 text-center text-on-surface-variant">Belum ada data pengguna.</td></tr>') + '</tbody>',\n        '    </table></div>',\n        '  </div>',\n        '</div>'\n      ].join('');\n\n      document.getElementById('btn-new-user').onclick = function () { openUserModal(null, function () { renderPengguna(container); }); };\n      container.querySelectorAll('[data-usr-edit]').forEach(function (b) {\n        b.onclick = function () {\n          const item = listData.find(function (x) { return x.username === b.getAttribute('data-usr-edit'); });\n          if (item) openUserModal(item, function () { renderPengguna(container); });\n        };\n      });\n    };\n\n    API.swr('users_list', function () { return API.call('getUsersList', {}); }, function (data) {\n      listData = Array.isArray(data) ? data : [];\n      draw();\n    }, 300000);\n  }\n\n  function openUserModal(item, onDone) {\n    const root = document.getElementById('modal-root');\n    const isEdit = !!item;\n    root.innerHTML = [\n      '<div class="fixed inset-0 z-[80] bg-surface-container-lowest/80 backdrop-blur-md flex items-center justify-center p-4">',\n      '  <div class="w-full max-w-md glass-modal border border-outline-variant rounded-2xl p-6 space-y-4">',\n      '    <div class="flex items-center justify-between"><h3 class="text-title-md text-on-surface font-semibold">' + (isEdit ? 'Edit Pengguna' : 'Tambah Pengguna Baru') + '</h3><button type="button" id="close-usr" class="text-on-surface-variant hover:text-on-surface cursor-pointer"><span class="material-symbols-outlined">close</span></button></div>',\n      '    <form id="form-usr" class="space-y-3">',\n      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Username *</label><input name="username" required ' + (isEdit ? 'readonly' : '') + ' value="' + AppUI.esc(item ? item.username : '') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface font-mono-doc" /></div>',\n      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Nama Lengkap *</label><input name="nama" required value="' + AppUI.esc(item ? item.nama : '') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',\n      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Password ' + (isEdit ? '(Kosongkan jika tidak diubah)' : '*') + '</label><input name="password" type="password" ' + (isEdit ? '' : 'required') + ' class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',\n      '      <div class="grid grid-cols-2 gap-3">',\n      '        <div><label class="block text-label-md text-on-surface-variant mb-1">Role</label><select name="role" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface"><option value="STAFF" ' + (item && item.role === 'STAFF' ? 'selected' : '') + '>STAFF</option><option value="ADMIN" ' + (item && item.role === 'ADMIN' ? 'selected' : '') + '>ADMIN</option><option value="SUPER_ADMIN" ' + (item && item.role === 'SUPER_ADMIN' ? 'selected' : '') + '>SUPER_ADMIN</option></select></div>',\n      '        <div><label class="block text-label-md text-on-surface-variant mb-1">Status</label><select name="aktif" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface"><option value="true" ' + (!item || item.aktif !== false ? 'selected' : '') + '>AKTIF</option><option value="false" ' + (item && item.aktif === false ? 'selected' : '') + '>NONAKTIF</option></select></div>',\n      '      </div>',\n      '      <div class="flex justify-end gap-2 pt-2"><button type="button" id="cancel-usr" class="px-4 py-2 rounded-lg border border-outline-variant text-on-surface cursor-pointer">Batal</button><button type="submit" class="px-5 py-2 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer">Simpan</button></div>',\n      '    </form>',\n      '  </div>',\n      '</div>'\n    ].join('');\n\n    const close = function () { root.innerHTML = ''; };\n    document.getElementById('close-usr').onclick = close;\n    document.getElementById('cancel-usr').onclick = close;\n    document.getElementById('form-usr').onsubmit = async function (e) {\n      e.preventDefault();\n      const payload = Object.fromEntries(new FormData(e.target).entries());\n      payload.aktif = payload.aktif === 'true';\n      if (isEdit && !payload.password) delete payload.password;\n      const r = await API.call('saveUser', payload);\n      if (r && r.success) { AppUI.toast(r.message || 'Pengguna disimpan.', 'success'); close(); onDone(); }\n      else AppUI.toast((r && r.message) || 'Gagal menyimpan pengguna.', 'error');\n    };\n  }\n\n  // --------------------------------------------------------------------------\n  // W-21: PROFIL PERUSAHAAN (Super Admin)\n  // --------------------------------------------------------------------------\n  function renderPerusahaan(container) {\n    if (!Auth.isSuperAdmin()) {\n      container.innerHTML = '<div class="rounded-xl bg-surface-container border border-error/40 p-8 text-center text-error">Akses ditolak. Pengaturan Profil Perusahaan khusus Super Admin.</div>';\n      return;\n    }\n\n    const boot = API.getCached('boot', 3600000) || {};\n    const p = boot.perusahaan || {};\n\n    container.innerHTML = [\n      '<div class="max-w-4xl mx-auto space-y-6">',\n      '  <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Profil Perusahaan &amp; Kop Surat</h1><p class="text-body-sm text-on-surface-variant">Identitas Instansi, Kota Terbit, &amp; Informasi Kontak untuk Dokumen Resmi</p></div>',\n      '  <form id="form-perusahaan" class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',\n      '    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">',\n      '      <div><label class="block text-label-md text-on-surface-variant mb-1.5">Nama Lengkap Perusahaan *</label><input name="namaLengkap" required value="' + AppUI.esc(p.namaLengkap || '') + '" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',\n      '      <div><label class="block text-label-md text-on-surface-variant mb-1.5">Nama Singkat / Brand</label><input name="namaSingkat" value="' + AppUI.esc(p.namaSingkat || '') + '" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',\n      '      <div><label class="block text-label-md text-on-surface-variant mb-1.5">Kota / Tempat Terbit *</label><input name="kota" required value="' + AppUI.esc(p.kota || '') + '" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',\n      '      <div><label class="block text-label-md text-on-surface-variant mb-1.5">Telepon / WhatsApp</label><input name="telepon" value="' + AppUI.esc(p.telepon || '') + '" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',\n      '      <div><label class="block text-label-md text-on-surface-variant mb-1.5">Email Resmi</label><input name="email" type="email" value="' + AppUI.esc(p.email || '') + '" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',\n      '      <div><label class="block text-label-md text-on-surface-variant mb-1.5">Website</label><input name="website" value="' + AppUI.esc(p.website || '') + '" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',\n      '      <div class="md:col-span-2"><label class="block text-label-md text-on-surface-variant mb-1.5">Alamat Lengkap *</label><textarea name="alamat" rows="2" required class="w-full p-3 rounded-lg bg-background border border-outline-variant text-on-surface">' + AppUI.esc(p.alamat || '') + '</textarea></div>',\n      '      <div class="md:col-span-2"><label class="block text-label-md text-on-surface-variant mb-1.5">URL Logo (Opsional)</label><input name="logoUrl" value="' + AppUI.esc(p.logoUrl || '') + '" placeholder="https://..." class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface font-mono-doc text-xs" /></div>',\n      '    </div>',\n      '    <div class="flex justify-end pt-2"><button type="submit" id="btn-save-p" class="px-6 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer">Simpan Profil Perusahaan</button></div>',\n      '  </form>',\n      '</div>'\n    ].join('');\n\n    document.getElementById('form-perusahaan').onsubmit = async function (e) {\n      e.preventDefault();\n      const btn = document.getElementById('btn-save-p');\n      btn.disabled = true;\n      btn.textContent = 'Menyimpan...';\n      const payload = Object.fromEntries(new FormData(e.target).entries());\n      const r = await API.call('savePerusahaan', payload);\n      if (r && r.success) {\n        API.clearCache('boot');\n        AppUI.toast(r.message || 'Profil perusahaan diperbarui.', 'success');\n      } else {\n        AppUI.toast((r && r.message) || 'Gagal menyimpan profil perusahaan.', 'error');\n      }\n      btn.disabled = false;\n      btn.textContent = 'Simpan Profil Perusahaan';\n    };\n  }\n\n  // --------------------------------------------------------------------------\n  // W-22: LOG AKTIVITAS (Super Admin)\n  // --------------------------------------------------------------------------\n  function renderLogAktivitas(container) {\n    if (!Auth.isSuperAdmin()) {\n      container.innerHTML = '<div class="rounded-xl bg-surface-container border border-error/40 p-8 text-center text-error">Akses ditolak. Log Aktivitas khusus Super Admin.</div>';\n      return;\n    }\n\n    let listData = [];\n    let filterQ = '';\n\n    const draw = function () {\n      const filtered = listData.filter(function (l) {\n        const hay = [l.username || '', l.aksi || '', l.detail || '', l.targetId || ''].join(' ').toLowerCase();\n        return !filterQ || hay.indexOf(filterQ.toLowerCase()) > -1;\n      });\n\n      container.innerHTML = [\n        '<div class="space-y-6">',\n        '  <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Log Aktivitas Sistem</h1><p class="text-body-sm text-on-surface-variant">Jejak Audit Penerbitan, Perubahan, &amp; Penarikan Dokumen</p></div>',\n        '  <div class="rounded-xl bg-surface-container border border-outline-variant p-4"><input id="log-search" value="' + AppUI.esc(filterQ) + '" placeholder="Cari pengguna, aksi, atau detail log..." class="w-full h-10 px-4 rounded-lg bg-background border border-outline-variant text-body-sm text-on-surface" /></div>',\n        '  <div class="rounded-xl bg-surface-container border border-outline-variant overflow-hidden">',\n        '    <div class="overflow-x-auto"><table class="w-full text-left border-collapse">',\n        '      <thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant"><th class="py-3 px-5">Waktu</th><th class="py-3 px-4">Pengguna</th><th class="py-3 px-4">Aksi</th><th class="py-3 px-5">Detail</th></tr></thead>',\n        '      <tbody class="divide-y divide-outline-variant/60 text-body-sm">' + (filtered.length ? filtered.map(function (l) {\n          return '<tr class="hover:bg-primary/5"><td class="py-3 px-5 font-mono-doc text-xs text-on-surface-variant whitespace-nowrap">' + AppUI.fmtDateTime(l.timestamp || l.createdAt) + '</td><td class="py-3 px-4 font-mono-doc text-xs text-primary">' + AppUI.esc(l.username || '-') + '</td><td class="py-3 px-4 font-semibold text-on-surface">' + AppUI.esc(l.aksi || '-') + '</td><td class="py-3 px-5 text-on-surface-variant">' + AppUI.esc(l.detail || l.targetId || '-') + '</td></tr>';\n        }).join('') : '<tr><td colspan="4" class="py-10 text-center text-on-surface-variant">Belum ada log aktivitas.</td></tr>') + '</tbody>',\n        '    </table></div>',\n        '  </div>',\n        '</div>'\n      ].join('');\n\n      document.getElementById('log-search').oninput = function (e) { filterQ = e.target.value; draw(); };\n    };\n\n    API.swr('activity_logs', function () { return API.call('getActivityLogs', {}); }, function (data) {\n      listData = Array.isArray(data) ? data : [];\n      draw();\n    }, 120000);\n  }\n\n  // --------------------------------------------------------------------------\n  // W-23: PENGATURAN STRUK THERMAL (58mm / 80mm)\n  // --------------------------------------------------------------------------\n  function renderPengaturanStruk(container) {\n    const boot = API.getCached('boot', 3600000) || {};\n    const saved = (boot.strukConfig) || { lebar: '80mm', tampilkanQr: true, catatanKaki: 'Dokumen sah terverifikasi sistem.' };\n\n    container.innerHTML = [\n      '<div class="max-w-3xl mx-auto space-y-6">',\n      '  <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Pengaturan Struk Thermal</h1><p class="text-body-sm text-on-surface-variant">Konfigurasi Lebar Kertas Thermal (58mm / 80mm), QR, &amp; Catatan Kaki</p></div>',\n      '  <form id="form-struk-cfg" class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',\n      '    <div><label class="block text-label-md text-on-surface-variant mb-1.5">Lebar Kertas Printer Thermal</label><select name="lebar" class="w-full h-11 px-3 rounded-lg bg-background border border-outline-variant text-on-surface"><option value="58mm" ' + (saved.lebar === '58mm' ? 'selected' : '') + '>58mm (Kecil)</option><option value="80mm" ' + (saved.lebar !== '58mm' ? 'selected' : '') + '>80mm (Standar)</option></select></div>',\n      '    <div><label class="inline-flex items-center gap-2 text-body-sm text-on-surface cursor-pointer"><input type="checkbox" name="tampilkanQr" ' + (saved.tampilkanQr !== false ? 'checked' : '') + ' class="rounded border-outline-variant bg-background text-primary-container" /><span>Tampilkan QR Code Verifikasi pada Resi Thermal</span></label></div>',\n      '    <div><label class="block text-label-md text-on-surface-variant mb-1.5">Catatan Kaki Struk</label><textarea name="catatanKaki" rows="3" class="w-full p-3 rounded-lg bg-background border border-outline-variant text-on-surface">' + AppUI.esc(saved.catatanKaki || '') + '</textarea></div>',\n      '    <div class="flex justify-end gap-3 pt-2">',\n      '      <button type="button" id="btn-test-struk" class="px-4 py-2.5 rounded-lg border border-outline-variant text-on-surface hover:border-primary cursor-pointer">Pratinjau Resi Uji</button>',\n      '      <button type="submit" class="px-6 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer">Simpan Pengaturan</button>',\n      '    </div>',\n      '  </form>',\n      '</div>'\n    ].join('');\n\n    document.getElementById('btn-test-struk').onclick = function () {\n      if (window.StrukUI) {\n        StrukUI.pratinjau({\n          jenis: 'RESI_SURAT_KELUAR',\n          data: StrukUI.mapSuratKeluar({\n            nomorSurat: '001/SPH/XII/2026',\n            kodeJenis: 'SPH',\n            tujuan: 'PT. Contoh Mitra Utama',\n            perihal: 'Uji Cetak Resi Thermal',\n            status: 'TERBIT',\n            kodeVerifikasi: 'DEMO-VERIF-001'\n          }, boot.perusahaan),\n          nomor: '001/SPH/XII/2026'\n        });\n      } else {\n        AppUI.toast('Komponen StrukUI belum tersedia.', 'info');\n      }\n    };\n\n    document.getElementById('form-struk-cfg').onsubmit = async function (e) {\n      e.preventDefault();\n      const fd = new FormData(e.target);\n      const payload = {\n        lebar: fd.get('lebar'),\n        tampilkanQr: !!fd.get('tampilkanQr'),\n        catatanKaki: fd.get('catatanKaki')\n      };\n      const r = await API.call('saveStrukConfig', payload);\n      if (r && r.success) {\n        API.clearCache('boot');\n        AppUI.toast(r.message || 'Pengaturan struk disimpan.', 'success');\n      } else {\n        AppUI.toast((r && r.message) || 'Gagal menyimpan pengaturan struk.', 'error');\n      }\n    };\n  }\n\n
  async function renderCrm(container, query) {
    container.innerHTML =
      '<div class="space-y-4">' +
      '  <div class="flex flex-wrap items-center justify-between gap-3 bg-surface-container-low border border-outline-variant rounded-xl p-5">' +
      '    <div>' +
      '      <h2 class="text-title-lg font-bold text-on-surface">Buku Alamat &amp; CRM Instansi</h2>' +
      '      <p class="text-body-sm text-on-surface-variant">Daftar instansi, tujuan surat, dan riwayat korespondensi' + (query ? ' (Filter: ' + AppUI.esc(query) + ')' : '') + '</p>' +
      '    </div>' +
      '    <button type="button" id="btn-crm-refresh" class="px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold text-body-sm hover:bg-primary cursor-pointer">Muat Ulang</button>' +
      '  </div>' +
      '  <div id="crm-list-wrap" class="bg-surface-container-low border border-outline-variant rounded-xl p-5 text-body-sm text-on-surface-variant">Memuat data instansi...</div>' +
      '</div>';
    const wrap = container.querySelector('#crm-list-wrap');
    const loadData = async () => {
      try {
        const res = await API.call('listInstansi', { q: query || '' });
        const rows = (res && (res.items || res.data || res.rows)) || [];
        if (!Array.isArray(rows) || rows.length === 0) {
          wrap.innerHTML = '<div class="text-on-surface-variant">Belum ada data instansi yang tercatat.</div>';
          return;
        }
        wrap.innerHTML =
          '<div class="overflow-x-auto"><table class="w-full text-left border-collapse text-body-sm">' +
          '<thead><tr class="border-b border-outline-variant text-on-surface-variant">' +
          '<th class="py-2.5 px-3">Instansi</th><th class="py-2.5 px-3">Kota / Alamat</th><th class="py-2.5 px-3">Kontak / PIC</th><th class="py-2.5 px-3">Jumlah Surat</th>' +
          '</tr></thead><tbody>' +
          rows.map((r) =>
            '<tr class="border-b border-outline-variant/50">' +
            '<td class="py-2.5 px-3 font-semibold text-on-surface">' + AppUI.esc(r.nama || r.instansi || '-') + '</td>' +
            '<td class="py-2.5 px-3">' + AppUI.esc(r.kota || r.alamat || '-') + '</td>' +
            '<td class="py-2.5 px-3">' + AppUI.esc(r.pic || r.kontak || '-') + '</td>' +
            '<td class="py-2.5 px-3 font-mono-doc">' + AppUI.esc(String(r.jumlahSurat || r.total || 0)) + '</td>' +
            '</tr>'
          ).join('') +
          '</tbody></table></div>';
      } catch (err) {
        wrap.innerHTML = '<div class="text-error">Gagal memuat CRM: ' + AppUI.esc(err && err.message ? err.message : 'Kesalahan tidak diketahui') + '</div>';
      }
    };
    const btn = container.querySelector('#btn-crm-refresh');
    if (btn) btn.addEventListener('click', loadData);
    await loadData();
  }

  async function renderLaporan(container) {
    container.innerHTML =
      '<div class="space-y-4">' +
      '  <div class="flex flex-wrap items-center justify-between gap-3 bg-surface-container-low border border-outline-variant rounded-xl p-5">' +
      '    <div>' +
      '      <h2 class="text-title-lg font-bold text-on-surface">Laporan &amp; Rekapitulasi</h2>' +
      '      <p class="text-body-sm text-on-surface-variant">Rekapitulasi surat masuk, surat keluar, dan ekspor data</p>' +
      '    </div>' +
      '    <button type="button" id="btn-buka-rekap" class="px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold text-body-sm hover:bg-primary cursor-pointer">Buka Rekap Lengkap</button>' +
      '  </div>' +
      '  <div id="laporan-rekap-host"></div>' +
      '</div>';
    const btn = container.querySelector('#btn-buka-rekap');
    if (btn) btn.addEventListener('click', () => { window.location.hash = '#/rekap'; });
    const host = container.querySelector('#laporan-rekap-host');
    await renderRekap(host);
  }

  async function renderPengaturan(container, subRoute) {
    const active = (subRoute || 'perusahaan').toLowerCase();
    container.innerHTML =
      '<div class="space-y-4">' +
      '  <div class="flex flex-wrap items-center justify-between gap-3 bg-surface-container-low border border-outline-variant rounded-xl p-5">' +
      '    <div>' +
      '      <h2 class="text-title-lg font-bold text-on-surface">Pengaturan Sistem</h2>' +
      '      <p class="text-body-sm text-on-surface-variant">Kelola profil instansi, format penomoran, pejabat, pengguna, struk, dan log</p>' +
      '    </div>' +
      '    <div id="pengaturan-nav" class="flex flex-wrap gap-2">' +
      '      <button type="button" data-sub="perusahaan" class="px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold cursor-pointer">Perusahaan</button>' +
      '      <button type="button" data-sub="penomoran" class="px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold cursor-pointer">Penomoran</button>' +
      '      <button type="button" data-sub="pejabat" class="px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold cursor-pointer">Pejabat</button>' +
      '      <button type="button" data-sub="pengguna" class="px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold cursor-pointer">Pengguna</button>' +
      '      <button type="button" data-sub="struk" class="px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold cursor-pointer">Struk</button>' +
      '      <button type="button" data-sub="log" class="px-3 py-1.5 rounded-lg border border-outline-variant text-xs font-semibold cursor-pointer">Log</button>' +
      '    </div>' +
      '  </div>' +
      '  <div id="pengaturan-panel"></div>' +
      '</div>';
    const panel = container.querySelector('#pengaturan-panel');
    const switchSub = async (sub) => {
      container.querySelectorAll('#pengaturan-nav button').forEach((b) => {
        const isSel = b.getAttribute('data-sub') === sub;
        b.classList.toggle('bg-primary-container', isSel);
        b.classList.toggle('text-on-primary', isSel);
      });
      panel.innerHTML = '';
      switch (sub) {
        case 'penomoran':
          await renderMasterPenomoran(panel);
          break;
        case 'pejabat':
          await renderPejabat(panel);
          break;
        case 'pengguna':
          await renderPengguna(panel);
          break;
        case 'struk':
          await renderPengaturanStruk(panel);
          break;
        case 'log':
          await renderLogAktivitas(panel);
          break;
        case 'perusahaan':
        default:
          await renderPerusahaan(panel);
          break;
      }
    };
    container.querySelectorAll('#pengaturan-nav button').forEach((b) => {
      b.addEventListener('click', () => {
        const next = b.getAttribute('data-sub');
        window.location.hash = '#/pengaturan/' + next;
        switchSub(next);
      });
    });
    await switchSub(active);
  }

  async function renderProfil(container) {
    const user = (typeof Auth !== 'undefined' && Auth && typeof Auth.getUser === 'function') ? (Auth.getUser() || {}) : {};
    container.innerHTML =
      '<div class="bg-surface-container-low border border-outline-variant rounded-xl p-6 space-y-4 max-w-2xl">' +
      '  <div>' +
      '    <h2 class="text-title-lg font-bold text-on-surface">Profil Pengguna</h2>' +
      '    <p class="text-body-sm text-on-surface-variant">Detail akun yang sedang masuk</p>' +
      '  </div>' +
      '  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-body-sm">' +
      '    <div><div class="text-on-surface-variant text-xs mb-1">Nama</div><div class="font-semibold text-on-surface">' + AppUI.esc(user.nama || user.name || '-') + '</div></div>' +
      '    <div><div class="text-on-surface-variant text-xs mb-1">Username / Email</div><div class="font-semibold text-on-surface">' + AppUI.esc(user.username || user.email || '-') + '</div></div>' +
      '    <div><div class="text-on-surface-variant text-xs mb-1">Role</div><div class="font-semibold text-on-surface">' + AppUI.esc(user.role || '-') + '</div></div>' +
      '    <div><div class="text-on-surface-variant text-xs mb-1">Jabatan / Unit</div><div class="font-semibold text-on-surface">' + AppUI.esc(user.jabatan || user.unit || '-') + '</div></div>' +
      '  </div>' +
      '</div>';
  }

  window.PagesAdmin = {
    renderCrm: renderCrm,
    renderLaporan: renderLaporan,
    renderPengaturan: renderPengaturan,
    renderProfil: renderProfil,\n    renderDashboard: renderDashboard,\n    renderRekap: renderRekap,\n    renderDocEngine: renderDocEngine,\n    renderMasterPenomoran: renderMasterPenomoran,\n    renderPejabat: renderPejabat,\n    renderPengguna: renderPengguna,\n    renderPerusahaan: renderPerusahaan,\n    renderLogAktivitas: renderLogAktivitas,\n    renderPengaturanStruk: renderPengaturanStruk\n  };\n})();
