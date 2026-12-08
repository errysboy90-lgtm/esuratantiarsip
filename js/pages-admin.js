// ============================================================================
// pages-admin.js — CRM Kontak, Laporan Rekap, Pengaturan Master & Keamanan,
// Editor Doc Engine & Struk Thermal, Migrasi Database, & Profil Saya.
// ============================================================================

(function () {
  // --------------------------------------------------------------------------
  // W-16, W-17: CRM KONTAK (Grid/Table toggle, Category pills, Detail, vCard)
  // --------------------------------------------------------------------------
  function renderCrm(container, query) {
    if (!Auth.isAdmin()) {
      container.innerHTML = '<div class="rounded-xl bg-surface-container border border-error/40 p-8 text-center text-error">Akses ditolak. CRM Kontak hanya untuk Admin &amp; Super Admin.</div>';
      return;
    }
    if (query && query.get('detail')) {
      renderCrmDetail(container, query.get('detail'));
      return;
    }

    let listData = [];
    let filterQ = '';
    let filterCat = 'Semua';
    let viewMode = 'grid';
    const cats = ['Semua', 'Vendor', 'Klien', 'Mitra', 'Pemerintah', 'Bank'];

    const draw = function () {
      const filtered = listData.filter(function (c) {
        const hay = (c.nama + ' ' + c.perusahaan + ' ' + c.email + ' ' + c.tag).toLowerCase();
        if (filterQ && hay.indexOf(filterQ.toLowerCase()) === -1) return false;
        if (filterCat !== 'Semua' && c.kategori !== filterCat) return false;
        return true;
      });

      container.innerHTML = [
        '<div class="space-y-6">',
        '  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">',
        '    <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">CRM Kontak</h1><p class="text-body-sm text-on-surface-variant">Direktori Mitra, Vendor, Klien, &amp; Instansi</p></div>',
        '    <button id="btn-new-crm" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer">+ Tambah Kontak Baru</button>',
        '  </div>',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">',
        '    <div class="relative flex-1"><span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">search</span><input id="crm-search" value="' + AppUI.esc(filterQ) + '" placeholder="Cari nama atau perusahaan..." class="w-full h-10 pl-9 pr-4 rounded-lg bg-background border border-outline-variant text-body-sm text-on-surface" /></div>',
        '    <div class="flex flex-wrap items-center gap-2">' + cats.map(function (c) {
          return '<button data-crm-cat="' + c + '" class="px-3 py-1.5 rounded-full text-label-md border cursor-pointer ' + (filterCat === c ? 'bg-primary/15 border-primary text-primary font-semibold' : 'border-outline-variant text-on-surface-variant hover:border-primary') + '">' + c + '</button>';
        }).join('') + '</div>',
        '    <div class="flex items-center gap-1 border border-outline-variant rounded-lg p-1 bg-background self-end">',
        '      <button id="crm-view-grid" class="p-1.5 rounded cursor-pointer ' + (viewMode === 'grid' ? 'bg-primary/20 text-primary' : 'text-on-surface-variant') + '"><span class="material-symbols-outlined text-[18px]">grid_view</span></button>',
        '      <button id="crm-view-table" class="p-1.5 rounded cursor-pointer ' + (viewMode === 'table' ? 'bg-primary/20 text-primary' : 'text-on-surface-variant') + '"><span class="material-symbols-outlined text-[18px]">view_list</span></button>',
        '    </div>',
        '  </div>',
        viewMode === 'grid'
          ? '<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">' + (filtered.length ? filtered.map(function (c) {
              const ini = String(c.nama || 'K').split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase();
              const tags = String(c.tag || '').split(',').filter(Boolean);
              return [
                '<div class="glow-card rounded-xl bg-surface-container border border-outline-variant p-5 flex flex-col justify-between gap-4">',
                '  <div class="flex items-start gap-3.5">',
                '    <div class="w-11 h-11 rounded-full bg-primary/15 border border-primary/40 text-primary font-bold flex items-center justify-center shrink-0">' + AppUI.esc(ini) + '</div>',
                '    <div class="min-w-0 flex-1">',
                '      <a href="#/crm?detail=' + encodeURIComponent(c.id) + '" class="text-title-md text-on-surface font-semibold hover:text-primary block truncate">' + AppUI.esc(c.nama) + '</a>',
                '      <p class="text-body-sm text-on-surface-variant truncate">' + AppUI.esc(c.perusahaan) + '</p>',
                '      <p class="text-xs text-outline italic truncate">' + AppUI.esc(c.jabatan || '-') + '</p>',
                '    </div>',
                '  </div>',
                '  <div class="space-y-1.5 text-body-sm text-on-surface-variant border-t border-outline-variant/50 pt-3">',
                '    <div class="flex items-center gap-2 truncate"><span class="material-symbols-outlined text-[16px]">mail</span><span class="truncate">' + AppUI.esc(c.email || '-') + '</span></div>',
                '    <div class="flex items-center gap-2"><span class="material-symbols-outlined text-[16px]">call</span><span>' + AppUI.esc(c.noHp || '-') + '</span></div>',
                '  </div>',
                '  <div class="flex flex-wrap gap-1.5">' + '<span class="px-2.5 py-0.5 rounded-full bg-primary/15 border border-primary/30 text-primary text-label-sm">' + AppUI.esc(c.kategori) + '</span>' + tags.map(function (t) { return '<span class="px-2.5 py-0.5 rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant text-label-sm">' + AppUI.esc(t.trim()) + '</span>'; }).join('') + '</div>',
                '  <div class="flex items-center justify-between pt-2 border-t border-outline-variant/50 text-body-sm">',
                '    <span class="text-on-surface-variant">Jumlah Interaksi: <strong class="text-on-surface">' + (c.jumlahInteraksi || 0) + '</strong></span>',
                '    <a href="#/crm?detail=' + encodeURIComponent(c.id) + '" class="text-primary hover:underline text-label-md">Detail →</a>',
                '  </div>',
                '</div>'
              ].join('');
            }).join('') : '<div class="col-span-full py-10 text-center text-on-surface-variant">Kontak tidak ditemukan.</div>') + '</div>'
          : '<div class="rounded-xl bg-surface-container border border-outline-variant overflow-x-auto"><table class="w-full text-left border-collapse"><thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant"><th class="py-3 px-5">Nama</th><th class="py-3 px-4">Perusahaan</th><th class="py-3 px-4">Kategori</th><th class="py-3 px-4">No. HP / Email</th><th class="py-3 px-4">Interaksi</th><th class="py-3 px-5 text-right">Aksi</th></tr></thead><tbody class="divide-y divide-outline-variant/60 text-body-sm">' + filtered.map(function (c) {
              return '<tr><td class="py-3 px-5 font-medium text-on-surface"><a href="#/crm?detail=' + encodeURIComponent(c.id) + '" class="text-primary hover:underline">' + AppUI.esc(c.nama) + '</a></td><td class="py-3 px-4 text-on-surface-variant">' + AppUI.esc(c.perusahaan) + '</td><td class="py-3 px-4">' + AppUI.esc(c.kategori) + '</td><td class="py-3 px-4 text-on-surface-variant">' + AppUI.esc(c.noHp + ' / ' + c.email) + '</td><td class="py-3 px-4">' + (c.jumlahInteraksi || 0) + '</td><td class="py-3 px-5 text-right"><a href="#/crm?detail=' + encodeURIComponent(c.id) + '" class="text-primary hover:underline">Detail</a></td></tr>';
            }).join('') + '</tbody></table></div>',
        '</div>'
      ].join('');

      document.getElementById('crm-search').oninput = function (e) { filterQ = e.target.value; draw(); };
      container.querySelectorAll('[data-crm-cat]').forEach(function (b) {
        b.onclick = function () { filterCat = b.getAttribute('data-crm-cat'); draw(); };
      });
      document.getElementById('crm-view-grid').onclick = function () { viewMode = 'grid'; draw(); };
      document.getElementById('crm-view-table').onclick = function () { viewMode = 'table'; draw(); };
      document.getElementById('btn-new-crm').onclick = function () { openCrmModal(null, function () { renderCrm(container); }); };
    };

    API.swr('crm_list', function () { return API.call('getCrmList', {}); }, function (data) {
      listData = Array.isArray(data) ? data : [];
      draw();
    }, 300000);
  }

  async function renderCrmDetail(container, id) {
    const res = await API.call('getCrmDetail', { id: id });
    if (!res || !res.success) {
      container.innerHTML = '<div class="p-8 text-center text-on-surface-variant">Kontak tidak ditemukan. <a href="#/crm" class="text-primary underline">Kembali</a></div>';
      return;
    }
    const c = res.data.kontak;
    const inter = res.data.interaksi || [];
    const ini = String(c.nama || 'K').split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase();

    container.innerHTML = [
      '<div class="space-y-6">',
      '  <div class="flex items-center justify-between"><div class="text-label-md text-on-surface-variant"><a href="#/crm" class="hover:text-primary">CRM Kontak</a> / Detail Kontak</div><a href="#/crm" class="text-label-md text-primary hover:underline">← Kembali ke Daftar Kontak</a></div>',
      '  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">',
      '    <div class="lg:col-span-5 space-y-4">',
      '      <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
      '        <div class="flex items-center gap-4">',
      '          <div class="w-16 h-16 rounded-full bg-primary/15 border-2 border-primary/50 text-primary text-xl font-bold flex items-center justify-center">' + AppUI.esc(ini) + '</div>',
      '          <div><h1 class="text-headline-sm text-on-surface font-bold">' + AppUI.esc(c.nama) + '</h1><p class="text-body-sm text-on-surface-variant">' + AppUI.esc(c.jabatan) + ' • ' + AppUI.esc(c.perusahaan) + '</p></div>',
      '        </div>',
      '        <div class="flex flex-wrap gap-2">',
      '          <button id="btn-crm-edit" class="px-3.5 py-2 rounded-lg bg-primary-container text-on-primary text-label-md font-semibold cursor-pointer">Edit</button>',
      '          <button id="btn-crm-vcard" class="px-3.5 py-2 rounded-lg border border-outline-variant text-on-surface text-label-md hover:border-primary cursor-pointer">Export vCard</button>',
      '          <button id="btn-crm-del" class="px-3.5 py-2 rounded-lg bg-error-container/40 border border-error/40 text-error text-label-md cursor-pointer">Hapus</button>',
      '        </div>',
      '        <div class="space-y-3 pt-2 border-t border-outline-variant/60 text-body-sm">',
      '          <div class="p-3 rounded-lg bg-surface-container-low border border-outline-variant"><span class="block text-xs text-outline">Email</span><span class="text-on-surface">' + AppUI.esc(c.email || '-') + '</span></div>',
      '          <div class="p-3 rounded-lg bg-surface-container-low border border-outline-variant"><span class="block text-xs text-outline">No. HP / WhatsApp</span><span class="text-on-surface">' + AppUI.esc(c.noHp || '-') + '</span></div>',
      '          <div class="p-3 rounded-lg bg-surface-container-low border border-outline-variant"><span class="block text-xs text-outline">Alamat Kantor</span><span class="text-on-surface">' + AppUI.esc(c.alamat || '-') + '</span></div>',
      '        </div>',
      '      </div>',
      '    </div>',
      '    <div class="lg:col-span-7 rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
      '      <div><h2 class="text-title-md text-on-surface font-semibold">Riwayat Interaksi</h2><p class="text-body-sm text-on-surface-variant">Jejak korespondensi dan dokumen terkait</p></div>',
      '      <div class="space-y-3">' + (inter.length ? inter.map(function (i) {
        return '<div class="p-4 rounded-xl bg-surface-container-low border border-outline-variant space-y-1"><div class="flex items-center justify-between"><span class="px-2.5 py-0.5 rounded-full bg-primary/15 text-primary text-label-sm">' + AppUI.esc(i.kanal) + '</span><span class="font-mono-doc text-xs text-outline">' + AppUI.fmtDateTime(i.tanggal) + '</span></div><p class="text-body-sm text-on-surface pt-1">' + AppUI.esc(i.ringkasan) + '</p></div>';
      }).join('') : '<p class="text-body-sm text-on-surface-variant">Belum ada riwayat interaksi tercatat.</p>') + '</div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');

    document.getElementById('btn-crm-edit').onclick = function () { openCrmModal(c, function () { renderCrmDetail(container, id); }); };
    document.getElementById('btn-crm-del').onclick = async function () {
      if (!confirm('Hapus kontak ' + c.nama + '?')) return;
      const r = await API.call('deleteCrmKontak', { id: c.id });
      if (r && r.success) { AppUI.toast(r.message, 'success'); window.location.hash = '#/crm'; }
    };
    document.getElementById('btn-crm-vcard').onclick = function () {
      const vcf = ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + c.nama, 'ORG:' + c.perusahaan, 'TITLE:' + c.jabatan, 'TEL:' + c.noHp, 'EMAIL:' + c.email, 'END:VCARD'].join('\n');
      AppUI.downloadBlob(vcf, (c.nama || 'kontak').replace(/\s+/g, '_') + '.vcf', 'text/vcard');
    };
  }

  function openCrmModal(existing, onDone) {
    const root = document.getElementById('modal-root');
    const c = existing || {};
    root.innerHTML = [
      '<div class="fixed inset-0 z-[80] bg-surface-container-lowest/80 backdrop-blur-md flex items-center justify-center p-4">',
      '  <div class="w-full max-w-lg glass-modal border border-outline-variant rounded-2xl p-6 space-y-4">',
      '    <div class="flex items-center justify-between"><h3 class="text-title-md text-on-surface font-semibold">' + (c.id ? 'Edit Kontak CRM' : 'Tambah Kontak CRM') + '</h3><button id="close-crm" class="text-on-surface-variant hover:text-on-surface cursor-pointer"><span class="material-symbols-outlined">close</span></button></div>',
      '    <form id="form-crm" class="space-y-3">',
      '      <div class="grid grid-cols-2 gap-3">',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1">Nama PIC *</label><input name="nama" required value="' + AppUI.esc(c.nama || '') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1">Perusahaan *</label><input name="perusahaan" required value="' + AppUI.esc(c.perusahaan || '') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1">Jabatan</label><input name="jabatan" value="' + AppUI.esc(c.jabatan || '') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1">Kategori</label><select name="kategori" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface">' + ['Vendor', 'Klien', 'Mitra', 'Pemerintah', 'Bank', 'Lainnya'].map(function (k) { return '<option ' + (c.kategori === k ? 'selected' : '') + '>' + k + '</option>'; }).join('') + '</select></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1">Email</label><input name="email" type="email" value="' + AppUI.esc(c.email || '') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1">No. HP / WA</label><input name="noHp" value="' + AppUI.esc(c.noHp || '') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '      </div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Alamat</label><input name="alamat" value="' + AppUI.esc(c.alamat || '') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Tag (pisahkan koma)</label><input name="tag" value="' + AppUI.esc(c.tag || '') + '" placeholder="Logistik,Prioritas" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '      <div class="flex justify-end gap-2 pt-2"><button type="button" id="cancel-crm" class="px-4 py-2 rounded-lg border border-outline-variant text-on-surface cursor-pointer">Batal</button><button type="submit" class="px-5 py-2 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer">Simpan Kontak</button></div>',
      '    </form>',
      '  </div>',
      '</div>'
    ].join('');

    const close = function () { root.innerHTML = ''; };
    document.getElementById('close-crm').onclick = close;
    document.getElementById('cancel-crm').onclick = close;
    document.getElementById('form-crm').onsubmit = async function (e) {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(e.target).entries());
      if (c.id) payload.id = c.id;
      const r = await API.call('saveCrmKontak', payload);
      if (r && r.success) { AppUI.toast(r.message, 'success'); close(); onDone(); }
      else AppUI.toast((r && r.message) || 'Gagal menyimpan kontak.', 'error');
    };
  }

  // --------------------------------------------------------------------------
  // W-18: LAPORAN & EKSPOR (CSV Anti-Formula Injection & Print PDF)
  // --------------------------------------------------------------------------
  function renderLaporan(container) {
    let activeMod = 'surat_keluar';
    let rows = [];

    const tabs = [
      { id: 'surat_masuk', label: 'Surat Masuk' },
      { id: 'surat_keluar', label: 'Surat Keluar' },
      { id: 'kontrak', label: 'Kontrak', adminOnly: true },
      { id: 'arsip', label: 'Arsip Penting', adminOnly: true },
      { id: 'log', label: 'Log Aktivitas', adminOnly: true }
    ].filter(function (t) { return !t.adminOnly || Auth.isAdmin(); });

    const loadData = async function () {
      const dari = document.getElementById('lap-dari') ? document.getElementById('lap-dari').value : '';
      const sampai = document.getElementById('lap-sampai') ? document.getElementById('lap-sampai').value : '';
      const res = await API.call('getLaporanRekap', { modul: activeMod, dari: dari, sampai: sampai });
      rows = (res && res.data) || [];
      drawTable();
    };

    const drawShell = function () {
      container.innerHTML = [
        '<div class="space-y-6">',
        '  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">',
        '    <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Laporan &amp; Rekapitulasi</h1><p class="text-body-sm text-on-surface-variant">Filter multi-parameter dan ekspor dokumen resmi (CSV &amp; PDF)</p></div>',
        '    <div class="flex items-center gap-2">',
        '      <button id="btn-exp-csv" class="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-outline-variant bg-surface-container text-on-surface hover:border-tertiary hover:text-tertiary text-label-lg cursor-pointer"><span class="material-symbols-outlined text-[18px]">table_view</span>Export CSV</button>',
        '      <button id="btn-exp-pdf" class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary text-label-lg cursor-pointer"><span class="material-symbols-outlined text-[18px]">print</span>Cetak PDF</button>',
        '    </div>',
        '  </div>',
        '  <div class="flex flex-wrap gap-2 border-b border-outline-variant pb-2">' + tabs.map(function (t) {
          return '<button data-lap-tab="' + t.id + '" class="px-4 py-2 rounded-lg text-label-lg cursor-pointer ' + (activeMod === t.id ? 'bg-primary/15 text-primary border border-primary/40 font-semibold' : 'text-on-surface-variant hover:text-on-surface') + '">' + t.label + '</button>';
        }).join('') + '</div>',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">',
        '    <div><label class="block text-label-sm text-on-surface-variant uppercase mb-1">Dari Tanggal</label><input id="lap-dari" type="date" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface text-body-sm" /></div>',
        '    <div><label class="block text-label-sm text-on-surface-variant uppercase mb-1">Sampai Tanggal</label><input id="lap-sampai" type="date" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface text-body-sm" /></div>',
        '    <button id="btn-lap-filter" class="h-10 px-5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer">Terapkan Filter</button>',
        '  </div>',
        '  <div id="lap-table-box" class="rounded-xl bg-surface-container border border-outline-variant overflow-hidden"></div>',
        '</div>'
      ].join('');

      container.querySelectorAll('[data-lap-tab]').forEach(function (b) {
        b.onclick = function () { activeMod = b.getAttribute('data-lap-tab'); drawShell(); loadData(); };
      });
      document.getElementById('btn-lap-filter').onclick = loadData;
      document.getElementById('btn-exp-csv').onclick = function () { exportSafeCsv(rows, 'laporan_' + activeMod + '.csv'); };
      document.getElementById('btn-exp-pdf').onclick = function () { window.print(); };
    };

    const drawTable = function () {
      const box = document.getElementById('lap-table-box');
      if (!box) return;
      if (!rows.length) {
        box.innerHTML = '<div class="py-12 text-center text-on-surface-variant">Tidak ada data pada rentang filter ini.</div>';
        return;
      }
      const cols = Object.keys(rows[0]).filter(function (k) { return k !== '_row' && !/Base64|Hash|Salt/i.test(k); }).slice(0, 6);
      box.innerHTML = [
        '<div class="overflow-x-auto"><table class="w-full text-left border-collapse">',
        '  <thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant">' + cols.map(function (c) { return '<th class="py-3 px-4">' + AppUI.esc(c) + '</th>'; }).join('') + '</tr></thead>',
        '  <tbody class="divide-y divide-outline-variant/60 text-body-sm">' + rows.slice(0, 100).map(function (r) {
          return '<tr class="hover:bg-primary/5">' + cols.map(function (c) { return '<td class="py-3 px-4 text-on-surface-variant max-w-xs truncate">' + AppUI.esc(r[c]) + '</td>'; }).join('') + '</tr>';
        }).join('') + '</tbody>',
        '</table></div>',
        '<div class="px-5 py-3 border-t border-outline-variant text-body-sm text-on-surface-variant">Total baris: ' + rows.length + '</div>'
      ].join('');
    };

    drawShell();
    loadData();
  }

  /**
   * Sanitasi CSV Formula Injection (PRD 5.8: awalan =, +, -, @ diawali kutip tunggal)
   */
  function exportSafeCsv(rows, filename) {
    if (!rows || !rows.length) { AppUI.toast('Tidak ada data untuk diekspor.', 'warning'); return; }
    const cols = Object.keys(rows[0]).filter(function (k) { return k !== '_row'; });
    const safeCell = function (val) {
      let s = String(val === null || val === undefined ? '' : val);
      if (/^[=+\-@]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const csv = [cols.map(safeCell).join(',')].concat(rows.map(function (r) {
      return cols.map(function (c) { return safeCell(r[c]); }).join(',');
    })).join('\n');
    AppUI.downloadBlob('\uFEFF' + csv, filename, 'text/csv;charset=utf-8;');
    AppUI.toast('File CSV berhasil diekspor.', 'success');
  }

  // --------------------------------------------------------------------------
  // W-19..W-22: PENGATURAN (Master Data, Doc Engine, Printer, Rahasia, Migrasi)
  // --------------------------------------------------------------------------
  function renderPengaturan(container, subRoute) {
    const activeTab = subRoute || (Auth.isSuperAdmin() ? 'perusahaan' : 'log');
    const navItems = [
      { id: 'perusahaan', label: 'Master Perusahaan', icon: 'business', sa: true },
      { id: 'pejabat', label: 'Pejabat TTD', icon: 'draw', sa: true },
      { id: 'jenis', label: 'Master 19 Jenis Surat', icon: 'list_alt', sa: true },
      { id: 'pengguna', label: 'Manajemen Pengguna', icon: 'group', sa: true },
      { id: 'branding', label: 'Branding Aplikasi', icon: 'palette', sa: true },
      { id: 'doc-engine', label: 'Template Doc Engine', icon: 'auto_awesome', sa: false },
      { id: 'printer', label: 'Template & Printer Thermal', icon: 'receipt_long', sa: true },
      { id: 'rahasia', label: 'Keamanan Script Properties', icon: 'vpn_key', sa: true },
      { id: 'migrasi', label: 'Migrasi Database', icon: 'sync_alt', sa: true },
      { id: 'log', label: 'Log Aktivitas (Audit)', icon: 'history', sa: false }
    ].filter(function (n) { return !n.sa || Auth.isSuperAdmin(); });

    container.innerHTML = [
      '<div class="space-y-6">',
      '  <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Pengaturan &amp; Konfigurasi</h1><p class="text-body-sm text-on-surface-variant">Master data, keamanan Script Properties, Doc Engine, Printer Thermal, dan Audit Trail</p></div>',
      '  <div class="flex flex-wrap gap-2 border-b border-outline-variant pb-3">' + navItems.map(function (n) {
        return '<a href="#/pengaturan/' + n.id + '" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-label-md border transition-colors ' + (activeTab === n.id ? 'bg-primary/15 border-primary text-primary font-semibold' : 'border-outline-variant text-on-surface-variant hover:border-primary') + '"><span class="material-symbols-outlined text-[16px]">' + n.icon + '</span><span>' + n.label + '</span></a>';
      }).join('') + '</div>',
      '  <div id="pengaturan-panel"></div>',
      '</div>'
    ].join('');

    const panel = document.getElementById('pengaturan-panel');
    if (activeTab === 'perusahaan') renderSetPerusahaan(panel);
    else if (activeTab === 'pejabat') renderSetPejabat(panel);
    else if (activeTab === 'jenis') renderSetJenisSurat(panel);
    else if (activeTab === 'pengguna') renderSetPengguna(panel);
    else if (activeTab === 'branding') renderSetBranding(panel);
    else if (activeTab === 'doc-engine') renderSetDocEngine(panel);
    else if (activeTab === 'printer') renderSetPrinter(panel);
    else if (activeTab === 'rahasia') renderSetRahasia(panel);
    else if (activeTab === 'migrasi') renderSetMigrasi(panel);
    else renderSetLog(panel);
  }

  async function renderSetPerusahaan(panel) {
    const res = await API.call('getMasterPerusahaan', {});
    const c = (res && res.data) || {};
    panel.innerHTML = [
      '<form id="form-perusahaan" class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-5 max-w-4xl">',
      '  <h2 class="text-title-md text-on-surface font-semibold">Identitas Perusahaan &amp; Kop Surat</h2>',
      '  <div class="grid grid-cols-1 md:grid-cols-2 gap-4">',
      '    <div><label class="block text-label-md text-on-surface-variant mb-1">Nama Lengkap Perusahaan *</label><input name="namaLengkap" required value="' + AppUI.esc(c.namaLengkap || '') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '    <div><label class="block text-label-md text-on-surface-variant mb-1">Nama Singkat (untuk Nomor Surat) *</label><input name="namaSingkat" required value="' + AppUI.esc(c.namaSingkat || '') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-primary font-mono-doc" /></div>',
      '    <div><label class="block text-label-md text-on-surface-variant mb-1">NPWP</label><input name="npwp" value="' + AppUI.esc(c.npwp || '') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface font-mono-doc" /></div>',
      '    <div><label class="block text-label-md text-on-surface-variant mb-1">Kota</label><input name="kota" value="' + AppUI.esc(c.kota || '') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '    <div class="md:col-span-2"><label class="block text-label-md text-on-surface-variant mb-1">Alamat Lengkap</label><input name="alamat" value="' + AppUI.esc(c.alamat || '') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '    <div><label class="block text-label-md text-on-surface-variant mb-1">Telepon</label><input name="telepon" value="' + AppUI.esc(c.telepon || '') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '    <div><label class="block text-label-md text-on-surface-variant mb-1">Email</label><input name="email" value="' + AppUI.esc(c.email || '') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '    <div class="md:col-span-2"><label class="block text-label-md text-on-surface-variant mb-1">Unggah Logo Perusahaan (PNG/JPG/SVG maks 2MB)</label><input id="comp-logo" type="file" accept="image/*" class="text-body-sm text-on-surface-variant" /></div>',
      '  </div>',
      '  <div class="flex justify-end"><button type="submit" class="px-5 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer">Simpan Perubahan</button></div>',
      '</form>'
    ].join('');

    document.getElementById('form-perusahaan').onsubmit = async function (e) {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(e.target).entries());
      const fInput = document.getElementById('comp-logo');
      if (fInput && fInput.files && fInput.files[0]) {
        payload.logoBase64 = await AppUI.fileToBase64(fInput.files[0]);
        payload.logoMime = fInput.files[0].type;
      }
      const r = await API.call('savePerusahaan', payload);
      if (r && r.success) { AppUI.toast(r.message, 'success'); API.call('bootstrapAdmin', {}).then(function (b) { if (b.success) API.setCached('boot', b.data); }); }
      else AppUI.toast((r && r.message) || 'Gagal menyimpan.', 'error');
    };
  }

  async function renderSetPejabat(panel) {
    const res = await API.call('getMasterPejabat', {});
    const rows = (res && res.data) || [];
    panel.innerHTML = [
      '<div class="space-y-4 max-w-4xl">',
      '  <div class="flex items-center justify-between"><h2 class="text-title-md text-on-surface font-semibold">Master Pejabat Penandatangan</h2><button id="btn-add-pjb" class="px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer">+ Tambah Pejabat</button></div>',
      '  <div class="space-y-3">' + rows.map(function (p) {
        return '<div class="rounded-xl bg-surface-container border border-outline-variant p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div><p class="text-title-md text-on-surface font-semibold">' + AppUI.esc(p.nama) + ' <span class="text-body-sm text-on-surface-variant font-normal">• ' + AppUI.esc(p.jabatan) + '</span></p><p class="font-mono-doc text-xs text-outline mt-0.5">NIK: ' + AppUI.esc(p.nik || '-') + '</p></div><div class="flex items-center gap-3"><span class="px-2.5 py-0.5 rounded-full bg-primary/15 border border-primary/30 text-primary text-label-sm">Prioritas: ' + (p.urutan || 1) + '</span>' + AppUI.statusBadge(p.aktif ? 'AKTIF' : 'NONAKTIF') + '</div></div>';
      }).join('') + '</div>',
      '</div>'
    ].join('');

    document.getElementById('btn-add-pjb').onclick = function () {
      const root = document.getElementById('modal-root');
      root.innerHTML = [
        '<div class="fixed inset-0 z-[80] bg-surface-container-lowest/80 backdrop-blur-md flex items-center justify-center p-4">',
        '  <div class="w-full max-w-md glass-modal border border-outline-variant rounded-2xl p-6 space-y-4">',
        '    <h3 class="text-title-md text-on-surface font-semibold">Tambah Pejabat Penandatangan</h3>',
        '    <form id="form-pjb" class="space-y-3">',
        '      <input name="nama" required placeholder="Nama Lengkap &amp; Gelar" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" />',
        '      <input name="jabatan" required placeholder="Jabatan" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" />',
        '      <input name="nik" placeholder="NIK" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface font-mono-doc" />',
        '      <div><label class="block text-xs text-on-surface-variant mb-1">Spesimen TTD (PNG transparan maks 500KB)</label><input id="pjb-ttd" type="file" accept="image/png,image/*" class="text-xs text-on-surface-variant" /></div>',
        '      <div class="flex justify-end gap-2"><button type="button" onclick="document.getElementById(\'modal-root\').innerHTML=\'\'" class="px-4 py-2 rounded-lg border border-outline-variant text-on-surface cursor-pointer">Batal</button><button type="submit" class="px-5 py-2 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer">Simpan</button></div>',
        '    </form>',
        '  </div>',
        '</div>'
      ].join('');
      document.getElementById('form-pjb').onsubmit = async function (e) {
        e.preventDefault();
        const payload = Object.fromEntries(new FormData(e.target).entries());
        const f = document.getElementById('pjb-ttd').files[0];
        if (f) { payload.fileBase64 = await AppUI.fileToBase64(f); payload.fileMime = f.type; }
        const r = await API.call('savePejabat', payload);
        if (r && r.success) { AppUI.toast(r.message, 'success'); root.innerHTML = ''; renderSetPejabat(panel); }
      };
    };
  }

  async function renderSetJenisSurat(panel) {
    const res = await API.call('getMasterJenisSurat', {});
    const rows = (res && res.data) || [];
    panel.innerHTML = [
      '<div class="rounded-xl bg-surface-container border border-outline-variant overflow-hidden">',
      '  <div class="p-4 border-b border-outline-variant flex justify-between items-center"><h2 class="text-title-md text-on-surface font-semibold">Katalog 19 Jenis Dokumen Resmi</h2></div>',
      '  <div class="overflow-x-auto"><table class="w-full text-left border-collapse"><thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant"><th class="py-3 px-4">Urutan</th><th class="py-3 px-4">Kode</th><th class="py-3 px-4">Nama Jenis Dokumen</th><th class="py-3 px-4">Modul</th><th class="py-3 px-4">Status</th></tr></thead><tbody class="divide-y divide-outline-variant/60 text-body-sm">' + rows.map(function (j) {
        return '<tr><td class="py-3 px-4">' + j.urutanMenu + '</td><td class="py-3 px-4"><span class="px-2 py-0.5 rounded bg-primary/15 text-primary font-mono-doc">' + AppUI.esc(j.kode) + '</span></td><td class="py-3 px-4 text-on-surface font-medium">' + AppUI.esc(j.nama) + '</td><td class="py-3 px-4 text-on-surface-variant">' + AppUI.esc(j.modul) + '</td><td class="py-3 px-4">' + AppUI.statusBadge(j.aktif !== false && String(j.aktif) !== 'false' ? 'AKTIF' : 'NONAKTIF') + '</td></tr>';
      }).join('') + '</tbody></table></div>',
      '</div>'
    ].join('');
  }

  async function renderSetPengguna(panel) {
    const res = await API.call('getMasterPengguna', {});
    const rows = (res && res.data) || [];
    panel.innerHTML = [
      '<div class="space-y-4">',
      '  <div class="flex items-center justify-between"><h2 class="text-title-md text-on-surface font-semibold">Manajemen Pengguna (RBAC)</h2><button id="btn-add-user" class="px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer">+ Tambah Pengguna</button></div>',
      '  <div class="rounded-xl bg-surface-container border border-outline-variant overflow-x-auto"><table class="w-full text-left border-collapse"><thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant"><th class="py-3 px-4">Username</th><th class="py-3 px-4">Nama Lengkap</th><th class="py-3 px-4">Email</th><th class="py-3 px-4">Peran</th><th class="py-3 px-4">Status</th></tr></thead><tbody class="divide-y divide-outline-variant/60 text-body-sm">' + rows.map(function (u) {
        return '<tr><td class="py-3 px-4 font-mono-doc text-primary">' + AppUI.esc(u.username) + '</td><td class="py-3 px-4 text-on-surface font-medium">' + AppUI.esc(u.nama) + '</td><td class="py-3 px-4 text-on-surface-variant">' + AppUI.esc(u.email) + '</td><td class="py-3 px-4"><span class="px-2.5 py-0.5 rounded-full bg-secondary/15 border border-secondary/30 text-secondary text-label-sm">' + AppUI.esc(u.peran) + '</span></td><td class="py-3 px-4">' + AppUI.statusBadge(u.aktif !== false ? 'AKTIF' : 'NONAKTIF') + '</td></tr>';
      }).join('') + '</tbody></table></div>',
      '</div>'
    ].join('');

    document.getElementById('btn-add-user').onclick = function () {
      const root = document.getElementById('modal-root');
      root.innerHTML = [
        '<div class="fixed inset-0 z-[80] bg-surface-container-lowest/80 backdrop-blur-md flex items-center justify-center p-4">',
        '  <div class="w-full max-w-md glass-modal border border-outline-variant rounded-2xl p-6 space-y-4">',
        '    <h3 class="text-title-md text-on-surface font-semibold">Tambah Pengguna Baru</h3>',
        '    <form id="form-new-user" class="space-y-3">',
        '      <input name="username" required placeholder="Username (4-24 karakter)" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" />',
        '      <input name="nama" required placeholder="Nama Lengkap" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" />',
        '      <input name="email" type="email" required placeholder="Email" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" />',
        '      <select name="peran" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface"><option value="ADMIN">ADMIN</option><option value="STAFF">STAFF</option><option value="SUPER_ADMIN">SUPER_ADMIN</option></select>',
        '      <input name="password" type="password" required minlength="8" placeholder="Password Awal (min 8 karakter)" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" />',
        '      <div class="flex justify-end gap-2"><button type="button" onclick="document.getElementById(\'modal-root\').innerHTML=\'\'" class="px-4 py-2 rounded-lg border border-outline-variant text-on-surface cursor-pointer">Batal</button><button type="submit" class="px-5 py-2 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer">Simpan</button></div>',
        '    </form>',
        '  </div>',
        '</div>'
      ].join('');
      document.getElementById('form-new-user').onsubmit = async function (e) {
        e.preventDefault();
        const r = await API.call('savePengguna', Object.fromEntries(new FormData(e.target).entries()));
        if (r && r.success) { AppUI.toast(r.message, 'success'); root.innerHTML = ''; renderSetPengguna(panel); }
        else AppUI.toast((r && r.message) || 'Gagal menambah pengguna.', 'error');
      };
    };
  }

  function renderSetBranding(panel) {
    const boot = API.getCached('boot', 3600000) || {};
    const b = boot.branding || {};
    panel.innerHTML = [
      '<form id="form-branding" class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4 max-w-2xl">',
      '  <h2 class="text-title-md text-on-surface font-semibold">Identitas Portal &amp; Tema</h2>',
      '  <div><label class="block text-label-md text-on-surface-variant mb-1">Nama Aplikasi / Portal</label><input name="appName" value="' + AppUI.esc(b.appName || 'e-SURAT UMKM v2.0') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '  <div><label class="block text-label-md text-on-surface-variant mb-1">Tagline Aplikasi</label><input name="appTagline" value="' + AppUI.esc(b.appTagline || '') + '" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '  <div class="grid grid-cols-2 gap-4">',
      '    <div><label class="block text-label-md text-on-surface-variant mb-1">Warna Primer</label><input name="primaryColor" type="color" value="' + AppUI.esc(b.primaryColor || '#06b6d4') + '" class="w-full h-10 rounded-lg bg-background border border-outline-variant" /></div>',
      '    <div><label class="block text-label-md text-on-surface-variant mb-1">Warna Aksen</label><input name="accentColor" type="color" value="' + AppUI.esc(b.accentColor || '#0d9488') + '" class="w-full h-10 rounded-lg bg-background border border-outline-variant" /></div>',
      '  </div>',
      '  <div class="flex justify-end"><button type="submit" class="px-5 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer">Simpan Branding</button></div>',
      '</form>'
    ].join('');

    document.getElementById('form-branding').onsubmit = async function (e) {
      e.preventDefault();
      const r = await API.call('saveBrandingApp', Object.fromEntries(new FormData(e.target).entries()));
      if (r && r.success) AppUI.toast(r.message, 'success');
    };
  }

  /**
   * Pengaturan Doc Engine — Template Scanner & Editor (gas-doc-engine)
   */
  async function renderSetDocEngine(panel) {
    const res = await API.call('de.template.list', {});
    const list = (res && res.data) || [];
    let selected = list[0] || { id: '', kode: 'SK', nama: 'Template Baru', isiTemplate: 'Dengan hormat,\n\n{{ISI}}' };

    const draw = function () {
      const scan = DocEngine.scanText(selected.isiTemplate || '');
      panel.innerHTML = [
        '<div class="grid grid-cols-1 lg:grid-cols-12 gap-6">',
        '  <div class="lg:col-span-4 rounded-xl bg-surface-container border border-outline-variant p-4 space-y-2">',
        '    <div class="flex items-center justify-between pb-2 border-b border-outline-variant"><h3 class="text-title-md text-on-surface font-semibold">Template Doc Engine</h3><button id="de-new-btn" class="text-xs px-2.5 py-1 rounded bg-primary-container text-on-primary font-semibold cursor-pointer">+ Baru</button></div>',
        list.map(function (t) {
          return '<button data-de-sel="' + AppUI.esc(t.id) + '" class="w-full text-left p-3 rounded-lg border cursor-pointer ' + (t.id === selected.id ? 'bg-primary/15 border-primary text-primary' : 'bg-background border-outline-variant text-on-surface hover:border-primary') + '"><div class="font-semibold text-sm">' + AppUI.esc(t.nama) + '</div><div class="font-mono-doc text-xs opacity-80">' + AppUI.esc(t.kode) + ' • v' + (t.versi || 1) + '</div></button>';
        }).join(''),
        '  </div>',
        '  <div class="lg:col-span-8 rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
        '    <h3 class="text-title-md text-on-surface font-semibold">Editor &amp; Pemindai Placeholder {{...}}</h3>',
        '    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">',
        '      <input id="de-ed-nama" value="' + AppUI.esc(selected.nama) + '" placeholder="Nama Template" class="h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" />',
        '      <input id="de-ed-kode" value="' + AppUI.esc(selected.kode) + '" placeholder="Kode Jenis (SPN/SK)" class="h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface font-mono-doc" />',
        '    </div>',
        '    <input id="de-ed-fileid" value="' + AppUI.esc(selected.fileId || '') + '" placeholder="Opsional: Google Docs/Sheets/Slides File ID Drive" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface text-body-sm font-mono-doc" />',
        '    <textarea id="de-ed-isi" rows="8" class="w-full p-3 rounded-lg bg-background border border-outline-variant text-on-surface font-mono-doc text-xs">' + AppUI.esc(selected.isiTemplate || '') + '</textarea>',
        '    <div class="p-3 rounded-lg bg-surface-container-low border border-outline-variant text-xs text-on-surface-variant"><strong>Field Terdeteksi:</strong> ' + (scan.bidang.length ? scan.bidang.map(function (b) { return '<span class="inline-block px-2 py-0.5 mr-1 mb-1 rounded bg-primary/15 text-primary font-mono">' + AppUI.esc(b.key) + ' (' + b.tipe + ')</span>'; }).join('') : 'Hanya placeholder sistem.') + '</div>',
        '    <div class="flex justify-end"><button id="de-save-btn" class="px-5 py-2 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer">Simpan Template</button></div>',
        '  </div>',
        '</div>'
      ].join('');

      panel.querySelectorAll('[data-de-sel]').forEach(function (b) {
        b.onclick = function () { selected = list.find(function (x) { return x.id === b.getAttribute('data-de-sel'); }); draw(); };
      });
      document.getElementById('de-new-btn').onclick = function () {
        selected = { id: '', kode: 'SK', nama: 'Template Kustom Baru', isiTemplate: 'Dengan hormat,\n\nKepada {{TUJUAN}},\n{{ISI}}\nNilai: {{NOMINAL|rupiah}}' };
        draw();
      };
      document.getElementById('de-save-btn').onclick = async function () {
        const r = await API.call('de.template.save', {
          id: selected.id || undefined,
          nama: document.getElementById('de-ed-nama').value,
          kode: document.getElementById('de-ed-kode').value,
          fileId: document.getElementById('de-ed-fileid').value.trim(),
          isiTemplate: document.getElementById('de-ed-isi').value
        });
        if (r && r.success) { AppUI.toast(r.message, 'success'); renderSetDocEngine(panel); }
        else AppUI.toast((r && r.message) || 'Gagal menyimpan template.', 'error');
      };
    };
    draw();
  }

  /**
   * Pengaturan Printer & Editor Template Struk Thermal (gas-struk-resi-printer)
   */
  async function renderSetPrinter(panel) {
    const resList = await API.call('struk.semua', {});
    const resCfg = await API.call('printer.get', {});
    const tpls = (resList && resList.data) || [];
    const cfg = (resCfg && resCfg.data) || { lebarKertas: 58, autoCut: true, rangkap: 1 };
    let selected = tpls[0] || { id: '', kode: 'RESI_SURAT_KELUAR', nama: 'Resi Surat', lebar: 32, isi: '' };

    const draw = function () {
      const sampleData = { TOKO_NAMA: 'PT. KARYA MANDIRI', TOKO_ALAMAT: 'Jakarta Selatan', NOTA: '001/SPN/PT-KMS/XII/2026', TANGGAL: '2026-12-06', JAM: '10:15', KASIR: 'Admin', PELANGGAN: 'PT. Solusi Teknologi', NO_ASAL: '518/1420', SIFAT: 'Penting', JENIS: 'Surat Penawaran', PEJABAT: 'Budi Santoso, S.T.', PERIHAL: 'Penawaran Pengadaan Perangkat IT', DISPOSISI: 'Divisi Operasional', STATUS: 'TERBIT', TOTAL: 25000000, KODE_VERIFIKASI: 'K8M2P9X4RT', URL_VERIFIKASI: window.location.origin + '/?v=K8M2P9X4RT' };
      const parsed = StrukPrinter.renderLines(selected.isi, sampleData, Number(selected.lebar) || 32);
      const htmlPrev = StrukPrinter.renderHtmlPreview(parsed, Number(selected.lebar) || 32, sampleData.TOKO_NAMA);

      panel.innerHTML = [
        '<div class="space-y-6">',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant p-5 flex flex-wrap items-end gap-4">',
        '    <div><label class="block text-label-sm text-on-surface-variant uppercase mb-1">Lebar Kertas Default</label><select id="pr-lebar" class="h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface"><option value="58" ' + (cfg.lebarKertas === 58 ? 'selected' : '') + '>58 mm (32 kolom)</option><option value="80" ' + (cfg.lebarKertas === 80 ? 'selected' : '') + '>80 mm (48 kolom)</option></select></div>',
        '    <div><label class="block text-label-sm text-on-surface-variant uppercase mb-1">Rangkap Default</label><select id="pr-rangkap" class="h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface"><option value="1" ' + (cfg.rangkap === 1 ? 'selected' : '') + '>1</option><option value="2" ' + (cfg.rangkap === 2 ? 'selected' : '') + '>2</option><option value="3" ' + (cfg.rangkap === 3 ? 'selected' : '') + '>3</option></select></div>',
        '    <label class="inline-flex items-center gap-2 h-10 text-body-sm text-on-surface"><input id="pr-autocut" type="checkbox" ' + (cfg.autoCut ? 'checked' : '') + ' /> Auto-Cut ESC/POS</label>',
        '    <button id="pr-save-cfg" class="h-10 px-4 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer">Simpan Config Printer</button>',
        '  </div>',
        '  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">',
        '    <div class="lg:col-span-7 rounded-xl bg-surface-container border border-outline-variant p-5 space-y-3">',
        '      <div class="flex flex-wrap gap-2">' + tpls.map(function (t) {
          return '<button data-st-sel="' + AppUI.esc(t.id) + '" class="px-3 py-1.5 rounded-lg text-xs border cursor-pointer ' + (t.id === selected.id ? 'bg-primary/15 border-primary text-primary font-semibold' : 'border-outline-variant text-on-surface-variant') + '">' + AppUI.esc(t.nama) + '</button>';
        }).join('') + '</div>',
        '      <textarea id="st-ed-isi" rows="12" class="w-full p-3 rounded-lg bg-background border border-outline-variant text-on-surface font-mono-doc text-xs">' + AppUI.esc(selected.isi) + '</textarea>',
        '      <div class="flex justify-between items-center"><span class="text-xs text-outline">Direktif: [C] [L] [R] [B] [LR]kiri||kanan [-] [=] [BOX] [QR] [BAR] [CUT]</span><button id="st-save-tpl" class="px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer">Simpan Template</button></div>',
        '    </div>',
        '    <div class="lg:col-span-5 rounded-xl bg-surface-container-lowest border border-outline-variant p-5 flex flex-col items-center">',
        '      <span class="text-label-sm text-primary uppercase mb-3">Live Preview Struk/Resi</span>',
        '      <div id="st-live-prev" class="thermal-paper ' + (Number(selected.lebar) === 48 ? 'w-80' : 'w-58') + '">' + htmlPrev + '</div>',
        '    </div>',
        '  </div>',
        '</div>'
      ].join('');

      panel.querySelectorAll('[data-st-sel]').forEach(function (b) {
        b.onclick = function () { selected = tpls.find(function (x) { return x.id === b.getAttribute('data-st-sel'); }); draw(); };
      });
      document.getElementById('st-ed-isi').oninput = function (e) {
        selected.isi = e.target.value;
        const p = StrukPrinter.renderLines(selected.isi, sampleData, Number(selected.lebar) || 32);
        document.getElementById('st-live-prev').innerHTML = StrukPrinter.renderHtmlPreview(p, Number(selected.lebar) || 32, sampleData.TOKO_NAMA);
      };
      document.getElementById('st-save-tpl').onclick = async function () {
        const r = await API.call('struk.simpan', { id: selected.id, kode: selected.kode, isi: selected.isi, lebar: selected.lebar });
        if (r && r.success) AppUI.toast(r.message, 'success');
      };
      document.getElementById('pr-save-cfg').onclick = async function () {
        const r = await API.call('printer.simpan', {
          lebarKertas: Number(document.getElementById('pr-lebar').value),
          rangkap: Number(document.getElementById('pr-rangkap').value),
          autoCut: document.getElementById('pr-autocut').checked
        });
        if (r && r.success) AppUI.toast(r.message, 'success');
      };
    };
    draw();
  }

  /**
   * Keamanan Script Properties (gas-rahasia-script-properties R5 & R6)
   */
  async function renderSetRahasia(panel) {
    const res = await API.call('getStatusRahasia', {});
    const items = (res && res.data) || [];
    panel.innerHTML = [
      '<form id="form-rahasia" class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4 max-w-3xl">',
      '  <div><h2 class="text-title-md text-on-surface font-semibold">Penyimpanan Rahasia Script Properties</h2><p class="text-body-sm text-on-surface-variant">Nilai rahasia tersimpan eksklusif di PropertiesService Google Apps Script. Kosongkan input bila tidak ingin mengubah; ketik <code class="text-error">__HAPUS__</code> untuk menghapus.</p></div>',
      '  <div class="space-y-3">' + items.map(function (it) {
        return '<div class="p-3.5 rounded-lg bg-surface-container-low border border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div><div class="font-mono-doc text-sm text-primary">' + AppUI.esc(it.key) + '</div><div class="text-xs text-on-surface-variant">' + (it.ada ? 'Tersimpan: <span class="font-mono-doc text-tertiary">' + AppUI.esc(it.nilaiTersamar) + '</span>' : '<span class="text-outline">Belum diatur</span>') + '</div></div><input name="' + AppUI.esc(it.key) + '" type="' + (it.publik ? 'text' : 'password') + '" placeholder="Masukkan nilai baru..." class="sm:w-72 h-9 px-3 rounded-lg bg-background border border-outline-variant text-on-surface text-body-sm" /></div>';
      }).join('') + '</div>',
      '  <div class="flex justify-end"><button type="submit" class="px-5 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer">Simpan ke Script Properties</button></div>',
      '</form>'
    ].join('');

    document.getElementById('form-rahasia').onsubmit = async function (e) {
      e.preventDefault();
      const itemsPayload = Object.fromEntries(new FormData(e.target).entries());
      const r = await API.call('simpanRahasia', { items: itemsPayload });
      if (r && r.success) { AppUI.toast(r.message, 'success'); renderSetRahasia(panel); }
      else AppUI.toast((r && r.message) || 'Gagal menyimpan rahasia.', 'error');
    };
  }

  /**
   * Utilitas Migrasi & Delta-Sync Database (gas-migrasi-database)
   */
  function renderSetMigrasi(panel) {
    panel.innerHTML = [
      '<div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-5 max-w-3xl">',
      '  <div><h2 class="text-title-md text-on-surface font-semibold">Migrasi &amp; Delta-Sync Spreadsheet Lama</h2><p class="text-body-sm text-on-surface-variant">Spreadsheet sumber hanya dibaca (read-only), dicocokkan berdasarkan nama header kolom, dan diproses secara idempoten.</p></div>',
      '  <div><label class="block text-label-md text-on-surface-variant mb-1.5">ID atau URL Google Spreadsheet Sumber (Versi Lama) *</label><input id="mig-source" placeholder="https://docs.google.com/spreadsheets/d/1ABC... atau Spreadsheet ID" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface font-mono-doc text-sm" /></div>',
      '  <div class="flex flex-wrap gap-3">',
      '    <button id="btn-mig-scan" class="px-5 py-2.5 rounded-lg border border-primary bg-primary/15 text-primary font-semibold cursor-pointer">1. Pindai Simulasi (Dry-Run)</button>',
      '    <button id="btn-mig-run" class="px-5 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer">2. Eksekusi Migrasi / Delta-Sync</button>',
      '  </div>',
      '  <div id="mig-result"></div>',
      '</div>'
    ].join('');

    const run = async function (actionName) {
      const sourceId = document.getElementById('mig-source').value.trim();
      if (!sourceId) { AppUI.toast('Masukkan ID atau URL Spreadsheet sumber.', 'warning'); return; }
      const r = await API.call(actionName, { sourceId: sourceId });
      const box = document.getElementById('mig-result');
      if (!r || !r.success) { AppUI.toast((r && r.message) || 'Gagal memindai.', 'error'); return; }
      AppUI.toast(r.message, 'success');
      box.innerHTML = '<div class="rounded-lg bg-surface-container-low border border-outline-variant p-4 space-y-2"><p class="text-label-md text-primary font-semibold">' + (r.data.dryRun ? 'Hasil Simulasi (Dry-Run)' : 'Hasil Eksekusi Migrasi') + '</p>' + (r.data.results || []).map(function (it) {
        return '<div class="flex items-center justify-between text-body-sm border-b border-outline-variant/40 py-1.5"><span class="font-mono-doc text-on-surface">' + AppUI.esc(it.sheet) + '</span><span class="text-on-surface-variant">Tambah: <strong class="text-tertiary">' + it.inserted + '</strong> • Update: <strong class="text-primary">' + it.updated + '</strong> • Lewati: ' + it.skipped + '</span></div>';
      }).join('') + '</div>';
    };

    document.getElementById('btn-mig-scan').onclick = function () { run('migrasiScan'); };
    document.getElementById('btn-mig-run').onclick = function () {
      if (confirm('Jalankan migrasi data nyata ke spreadsheet saat ini?')) run('migrasiEksekusi');
    };
  }

  async function renderSetLog(panel) {
    const res = await API.call('getLogAktivitas', {});
    const rows = (res && res.data) || [];
    panel.innerHTML = [
      '<div class="rounded-xl bg-surface-container border border-outline-variant overflow-hidden">',
      '  <div class="p-4 border-b border-outline-variant flex justify-between items-center"><h2 class="text-title-md text-on-surface font-semibold">Log Aktivitas (Audit Trail)</h2><span class="text-xs text-outline">Total ' + rows.length + ' entri</span></div>',
      '  <div class="overflow-x-auto"><table class="w-full text-left border-collapse"><thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant"><th class="py-3 px-4">Waktu</th><th class="py-3 px-4">Username</th><th class="py-3 px-4">Peran</th><th class="py-3 px-4">Aksi</th><th class="py-3 px-4">Modul</th><th class="py-3 px-4">Detail</th></tr></thead><tbody class="divide-y divide-outline-variant/60 text-body-sm">' + rows.slice(0, 100).map(function (l) {
        return '<tr><td class="py-3 px-4 font-mono-doc text-xs text-on-surface-variant whitespace-nowrap">' + AppUI.fmtDateTime(l.waktu) + '</td><td class="py-3 px-4 font-mono-doc text-primary">' + AppUI.esc(l.username) + '</td><td class="py-3 px-4">' + AppUI.esc(l.peran) + '</td><td class="py-3 px-4 font-semibold text-on-surface">' + AppUI.esc(l.aksi) + '</td><td class="py-3 px-4 text-on-surface-variant">' + AppUI.esc(l.modul) + '</td><td class="py-3 px-4 text-on-surface-variant max-w-md truncate">' + AppUI.esc(l.detail) + '</td></tr>';
      }).join('') + '</tbody></table></div>',
      '</div>'
    ].join('');
  }

  // --------------------------------------------------------------------------
  // W-23: PROFIL SAYA & UBAH PASSWORD
  // --------------------------------------------------------------------------
  function renderProfil(container) {
    const u = Auth.getUser() || {};
    container.innerHTML = [
      '<div class="max-w-3xl mx-auto space-y-6">',
      '  <div><h1 class="text-headline-md text-on-surface font-bold">Profil Saya</h1><p class="text-body-sm text-on-surface-variant">Informasi akun pengguna dan keamanan kata sandi</p></div>',
      '  <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
      '    <div class="flex flex-col items-center text-center pb-4 border-b border-outline-variant/60">',
      '      <div class="w-16 h-16 rounded-full bg-primary/20 border-2 border-primary text-primary text-xl font-bold flex items-center justify-center mb-3">' + AppUI.esc((u.nama || u.username || 'U').slice(0, 2).toUpperCase()) + '</div>',
      '      <h2 class="text-headline-sm text-on-surface font-bold">' + AppUI.esc(u.nama || u.username) + '</h2>',
      '      <div class="flex items-center gap-2 mt-1"><span class="px-2.5 py-0.5 rounded-full bg-secondary/15 border border-secondary/30 text-secondary text-label-sm">' + AppUI.esc(u.peran || Auth.role()) + '</span><span class="text-xs text-tertiary">● Aktif</span></div>',
      '    </div>',
      '    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-body-sm">',
      '      <div><span class="block text-label-sm text-outline uppercase">Username</span><span class="font-mono-doc text-on-surface">' + AppUI.esc(u.username) + '</span></div>',
      '      <div><span class="block text-label-sm text-outline uppercase">Email</span><span class="text-on-surface">' + AppUI.esc(u.email || '-') + '</span></div>',
      '    </div>',
      '  </div>',
      '  <form id="form-ubah-pass" class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
      '    <h3 class="text-title-md text-on-surface font-semibold">Ubah Password</h3>',
      '    <div><label class="block text-label-md text-on-surface-variant mb-1">Password Saat Ini</label><input id="pw-cur" type="password" required class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '    <div><label class="block text-label-md text-on-surface-variant mb-1">Password Baru</label><input id="pw-new" type="password" required minlength="8" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /><div class="mt-2 h-1.5 w-full bg-surface-container-highest rounded-full overflow-hidden"><div id="pw-bar" class="h-full w-0 bg-tertiary transition-all"></div></div></div>',
      '    <div><label class="block text-label-md text-on-surface-variant mb-1">Konfirmasi Password Baru</label><input id="pw-cnf" type="password" required class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '    <div class="text-xs text-on-surface-variant space-y-1 bg-surface-container-low p-3 rounded-lg border border-outline-variant"><p>✓ Minimal 8 karakter</p><p>✓ Mengandung kombinasi huruf dan angka</p></div>',
      '    <div class="flex justify-end"><button type="submit" class="px-5 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer">Ubah Password</button></div>',
      '  </form>',
      '</div>'
    ].join('');

    document.getElementById('pw-new').oninput = function (e) {
      const v = e.target.value;
      let score = 0;
      if (v.length >= 8) score += 40;
      if (/[A-Za-z]/.test(v) && /\d/.test(v)) score += 40;
      if (/[^A-Za-z0-9]/.test(v)) score += 20;
      document.getElementById('pw-bar').style.width = score + '%';
    };

    document.getElementById('form-ubah-pass').onsubmit = async function (e) {
      e.preventDefault();
      const cur = document.getElementById('pw-cur').value;
      const nw = document.getElementById('pw-new').value;
      const cnf = document.getElementById('pw-cnf').value;
      if (nw !== cnf) { AppUI.toast('Konfirmasi password tidak cocok.', 'error'); return; }
      const r = await API.call('changePassword', { currentPassword: cur, newPassword: nw });
      if (r && r.success) { AppUI.toast(r.message, 'success'); e.target.reset(); }
      else AppUI.toast((r && r.message) || 'Gagal mengubah password.', 'error');
    };
  }

  window.PagesAdmin = {
    renderCrm: renderCrm,
    renderLaporan: renderLaporan,
    renderPengaturan: renderPengaturan,
    renderProfil: renderProfil
  };
})();
