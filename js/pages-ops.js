// ============================================================================
// pages-ops.js — Modul Operasional (Surat Masuk, Surat Keluar + Doc Engine,
// Kontrak, Berita Acara, & Arsip Surat Penting) sesuai desain Stitch.
// ============================================================================

(function () {
  // --------------------------------------------------------------------------
  // W-06, W-07, W-08: SURAT MASUK (List, Catat Baru, Detail, Disposisi, Thermal)
  // --------------------------------------------------------------------------
  function renderSuratMasuk(container, query) {
    if (query && query.get('new') === '1') {
      renderSuratMasukForm(container);
      return;
    }
    if (query && query.get('detail')) {
      renderSuratMasukDetail(container, query.get('detail'));
      return;
    }

    let filterQ = '';
    let filterSifat = '';
    let filterStatus = '';
    let listData = [];

    const draw = function () {
      const filtered = listData.filter(function (r) {
        const hay = (r.nomorAgenda + ' ' + r.asal + ' ' + r.perihal + ' ' + r.nomorSuratAsal).toLowerCase();
        if (filterQ && hay.indexOf(filterQ.toLowerCase()) === -1) return false;
        if (filterSifat && r.sifat !== filterSifat) return false;
        if (filterStatus && r.status !== filterStatus) return false;
        return true;
      });

      container.innerHTML = [
        '<div class="space-y-6">',
        '  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">',
        '    <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Surat Masuk</h1><p class="text-body-sm text-on-surface-variant">Daftar Surat Masuk &amp; Disposisi Digital</p></div>',
        '    <button id="btn-new-sm" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary transition-all cursor-pointer"><span class="material-symbols-outlined text-[18px]">add</span><span>+ Catat Surat Masuk</span></button>',
        '  </div>',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant p-4 flex flex-col lg:flex-row gap-3">',
        '    <div class="relative flex-1">',
        '      <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">search</span>',
        '      <input id="sm-search" value="' + AppUI.esc(filterQ) + '" placeholder="Cari No. Agenda, Asal/Pengirim, atau Perihal..." class="w-full h-10 pl-9 pr-4 rounded-lg bg-background border border-outline-variant text-body-sm text-on-surface focus:outline-none focus:border-primary" />',
        '    </div>',
        '    <select id="sm-sifat" class="h-10 px-3 rounded-lg bg-background border border-outline-variant text-body-sm text-on-surface">',
        '      <option value="">Semua Sifat</option><option value="Biasa" ' + (filterSifat === 'Biasa' ? 'selected' : '') + '>Biasa</option><option value="Penting" ' + (filterSifat === 'Penting' ? 'selected' : '') + '>Penting</option><option value="Segera" ' + (filterSifat === 'Segera' ? 'selected' : '') + '>Segera</option><option value="Rahasia" ' + (filterSifat === 'Rahasia' ? 'selected' : '') + '>Rahasia</option>',
        '    </select>',
        '    <select id="sm-status" class="h-10 px-3 rounded-lg bg-background border border-outline-variant text-body-sm text-on-surface">',
        '      <option value="">Semua Status</option><option value="DICATAT" ' + (filterStatus === 'DICATAT' ? 'selected' : '') + '>DICATAT</option><option value="DIDISPOSISI" ' + (filterStatus === 'DIDISPOSISI' ? 'selected' : '') + '>DIDISPOSISI</option><option value="SELESAI" ' + (filterStatus === 'SELESAI' ? 'selected' : '') + '>SELESAI</option>',
        '    </select>',
        '  </div>',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant overflow-hidden">',
        '    <div class="overflow-x-auto">',
        '      <table class="w-full text-left border-collapse">',
        '        <thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant">',
        '          <th class="py-3.5 px-5">No. Agenda</th><th class="py-3.5 px-4">Tanggal Terima</th><th class="py-3.5 px-4">Asal / Pengirim</th><th class="py-3.5 px-4">Perihal</th><th class="py-3.5 px-4">Sifat</th><th class="py-3.5 px-4">Status</th><th class="py-3.5 px-5 text-right">Aksi</th>',
        '        </tr></thead>',
        '        <tbody class="divide-y divide-outline-variant/60 text-body-sm">' + (filtered.length ? filtered.map(function (r) {
          return [
            '<tr class="hover:bg-primary/5 transition-colors">',
            '  <td class="py-3.5 px-5 font-mono-doc text-primary whitespace-nowrap"><a href="#/surat-masuk?detail=' + encodeURIComponent(r.id) + '" class="hover:underline">' + AppUI.esc(r.nomorAgenda) + '</a></td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant whitespace-nowrap">' + AppUI.fmtDate(r.tanggalTerima) + '</td>',
            '  <td class="py-3.5 px-4 text-on-surface font-medium">' + AppUI.esc(r.asal) + '</td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant max-w-xs truncate">' + AppUI.esc(r.perihal) + '</td>',
            '  <td class="py-3.5 px-4">' + AppUI.sifatBadge(r.sifat) + '</td>',
            '  <td class="py-3.5 px-4">' + AppUI.statusBadge(r.status) + '</td>',
            '  <td class="py-3.5 px-5 text-right whitespace-nowrap">',
            '    <button data-sm-print="' + AppUI.esc(r.id) + '" title="Cetak Resi Tanda Terima" class="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-high cursor-pointer"><span class="material-symbols-outlined text-[18px]">receipt_long</span></button>',
            '    <a href="#/surat-masuk?detail=' + encodeURIComponent(r.id) + '" title="Detail & Disposisi" class="inline-flex p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-high"><span class="material-symbols-outlined text-[18px]">visibility</span></a>',
            '  </td>',
            '</tr>'
          ].join('');
        }).join('') : '<tr><td colspan="7" class="py-10 text-center text-on-surface-variant">Belum ada data surat masuk yang cocok.</td></tr>') + '</tbody>',
        '      </table>',
        '    </div>',
        '    <div class="px-5 py-3 border-t border-outline-variant text-body-sm text-on-surface-variant">Menampilkan ' + filtered.length + ' dari ' + listData.length + ' surat masuk</div>',
        '  </div>',
        '</div>'
      ].join('');

      document.getElementById('btn-new-sm').onclick = function () { window.location.hash = '#/surat-masuk?new=1'; };
      document.getElementById('sm-search').oninput = function (e) { filterQ = e.target.value; draw(); };
      document.getElementById('sm-sifat').onchange = function (e) { filterSifat = e.target.value; draw(); };
      document.getElementById('sm-status').onchange = function (e) { filterStatus = e.target.value; draw(); };
      container.querySelectorAll('[data-sm-print]').forEach(function (btn) {
        btn.onclick = function () {
          const item = listData.find(function (x) { return x.id === btn.getAttribute('data-sm-print'); });
          const boot = API.getCached('boot', 3600000) || {};
          if (item && window.StrukUI) {
            StrukUI.pratinjau({
              jenis: 'TANDA_TERIMA_SURAT',
              data: StrukUI.mapSuratMasuk(item, boot.perusahaan),
              nomor: item.nomorAgenda
            });
          }
        };
      });
    };

    API.swr('surat_masuk_list', function () { return API.call('getSuratMasukList', {}); }, function (data) {
      listData = Array.isArray(data) ? data : [];
      draw();
    }, 300000);
  }

  function renderSuratMasukForm(container) {
    const today = new Date().toISOString().slice(0, 10);
    container.innerHTML = [
      '<div class="max-w-4xl mx-auto space-y-6">',
      '  <div class="flex items-center justify-between">',
      '    <div><div class="text-label-md text-on-surface-variant mb-1"><a href="#/surat-masuk" class="hover:text-primary">Surat Masuk</a> / Catat Surat Baru</div><h1 class="text-headline-md text-on-surface font-bold">Catat Surat Masuk Baru</h1></div>',
      '    <span class="px-3 py-1 rounded-full bg-tertiary/15 border border-tertiary/30 text-tertiary text-label-sm">Tahun Buku: ' + new Date().getFullYear() + '</span>',
      '  </div>',
      '  <form id="form-surat-masuk" class="space-y-5">',
      '    <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
      '      <h2 class="text-title-md text-on-surface font-semibold flex items-center gap-2"><span class="w-6 h-6 rounded-md bg-primary/20 text-primary text-xs font-bold flex items-center justify-center">1</span> Informasi Dasar</h2>',
      '      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">No. Agenda (Otomatis)</label><input type="text" readonly value="SM-XXX/XII/2026 (Otomatis Server)" class="w-full h-11 px-4 rounded-lg bg-surface-container-low border border-outline-variant font-mono-doc text-primary" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Nomor Surat Asal *</label><input name="nomorSuratAsal" required placeholder="Contoh: 045/DISKOP-UMKM/XII/2026" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface focus:border-primary" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Tanggal Terima *</label><input name="tanggalTerima" type="date" value="' + today + '" required class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface focus:border-primary" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Tanggal Surat Asal *</label><input name="tanggalSurat" type="date" value="' + today + '" required class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface focus:border-primary" /></div>',
      '        <div class="md:col-span-2"><label class="block text-label-md text-on-surface-variant mb-1.5">Asal / Instansi Pengirim *</label><input name="asal" required placeholder="Ketik nama instansi, dinas, atau mitra UMKM..." class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface focus:border-primary" /></div>',
      '      </div>',
      '    </div>',
      '    <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
      '      <h2 class="text-title-md text-on-surface font-semibold flex items-center gap-2"><span class="w-6 h-6 rounded-md bg-primary/20 text-primary text-xs font-bold flex items-center justify-center">2</span> Detail &amp; Sifat Surat</h2>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1.5">Perihal Surat *</label><input name="perihal" required placeholder="Contoh: Undangan Sosialisasi Sertifikasi Halal UMKM 2026" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface focus:border-primary" /></div>',
      '      <div>',
      '        <label class="block text-label-md text-on-surface-variant mb-2">Sifat Surat *</label>',
      '        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">',
      ['Biasa', 'Penting', 'Segera', 'Rahasia'].map(function (s, idx) {
        return '<label class="flex items-center gap-2.5 p-3 rounded-lg border border-outline-variant bg-background cursor-pointer hover:border-primary"><input type="radio" name="sifat" value="' + s + '" ' + (idx === 0 ? 'checked' : '') + ' class="text-primary-container focus:ring-primary" /><span class="text-body-sm text-on-surface font-medium">' + s + '</span></label>';
      }).join(''),
      '        </div>',
      '      </div>',
      '    </div>',
      '    <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
      '      <h2 class="text-title-md text-on-surface font-semibold flex items-center gap-2"><span class="w-6 h-6 rounded-md bg-primary/20 text-primary text-xs font-bold flex items-center justify-center">3</span> Disposisi Awal &amp; Pindaian</h2>',
      '      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Tujuan Disposisi</label><select name="tujuanDisposisi" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface"><option value="">-- Belum Didisposisi --</option><option>Direktur Operasional</option><option>Kepala Divisi Keuangan</option><option>Manajer Legal &amp; Kepatuhan</option><option>Bagian Pengadaan &amp; Logistik</option></select></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Unggah Scan Surat (PDF/JPG maks 5MB)</label><input id="sm-file" type="file" accept=".pdf,image/*" class="w-full text-body-sm text-on-surface-variant file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-primary-container/20 file:text-primary" /></div>',
      '      </div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1.5">Catatan Disposisi</label><textarea name="catatanDisposisi" rows="3" placeholder="Tuliskan instruksi atau catatan singkat untuk penerima disposisi..." class="w-full p-3 rounded-lg bg-background border border-outline-variant text-on-surface focus:border-primary"></textarea></div>',
      '    </div>',
      '    <div class="flex items-center justify-end gap-3">',
      '      <a href="#/surat-masuk" class="px-5 py-2.5 rounded-lg border border-outline-variant text-on-surface hover:border-primary">Batal</a>',
      '      <button type="submit" id="btn-save-sm" class="px-6 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer">Simpan &amp; Catat</button>',
      '    </div>',
      '  </form>',
      '</div>'
    ].join('');

    document.getElementById('form-surat-masuk').onsubmit = async function (e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = Object.fromEntries(fd.entries());
      const fileInput = document.getElementById('sm-file');
      if (fileInput && fileInput.files && fileInput.files[0]) {
        const f = fileInput.files[0];
        if (f.size > 5 * 1024 * 1024) { AppUI.toast('Ukuran file maksimal 5 MB.', 'error'); return; }
        payload.fileBase64 = await AppUI.fileToBase64(f);
        payload.fileName = f.name;
        payload.fileMime = f.type;
      }
      const btn = document.getElementById('btn-save-sm');
      btn.disabled = true;
      btn.textContent = 'Menyimpan...';
      const res = await API.call('saveSuratMasuk', payload);
      if (res && res.success) {
        AppUI.toast(res.message, 'success');
        window.location.hash = '#/surat-masuk';
      } else {
        AppUI.toast((res && res.message) || 'Gagal mencatat surat masuk.', 'error');
        btn.disabled = false;
        btn.textContent = 'Simpan & Catat';
      }
    };
  }

  async function renderSuratMasukDetail(container, id) {
    const res = await API.call('getSuratMasukList', {});
    const item = (res.data || []).find(function (x) { return x.id === id; });
    if (!item) {
      container.innerHTML = '<div class="p-8 text-center text-on-surface-variant">Surat masuk tidak ditemukan. <a href="#/surat-masuk" class="text-primary underline">Kembali</a></div>';
      return;
    }

    container.innerHTML = [
      '<div class="space-y-6">',
      '  <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">',
      '    <div>',
      '      <div class="text-label-md text-on-surface-variant mb-1"><a href="#/surat-masuk" class="hover:text-primary">Surat Masuk</a> / Detail / <span class="text-primary font-mono-doc">' + AppUI.esc(item.nomorAgenda) + '</span></div>',
      '      <div class="flex flex-wrap items-center gap-2.5 mb-2">' + AppUI.statusBadge(item.status) + ' <span class="px-2.5 py-0.5 rounded bg-surface-container-high font-mono-doc text-xs text-on-surface">' + AppUI.esc(item.nomorAgenda) + '</span></div>',
      '      <h1 class="text-headline-md text-on-surface font-bold">' + AppUI.esc(item.perihal) + '</h1>',
      '    </div>',
      '    <div class="flex flex-wrap items-center gap-2 shrink-0">',
      Auth.isAdmin() ? '<button id="btn-sm-disposisi" class="px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer">Ubah Status / Disposisi</button>' : '',
      '      <button id="btn-sm-print-resi" class="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container text-on-surface hover:border-primary cursor-pointer">Cetak Tanda Terima</button>',
      Auth.isAdmin() ? '<button id="btn-sm-delete" class="px-4 py-2 rounded-lg bg-error-container/40 border border-error/40 text-error hover:bg-error-container cursor-pointer">Hapus</button>' : '',
      '    </div>',
      '  </div>',
      '  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">',
      '    <div class="lg:col-span-8 space-y-5">',
      '      <div class="rounded-xl bg-surface-container border border-outline-variant p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">',
      '        <div><span class="block text-label-sm text-on-surface-variant uppercase mb-1">No. Agenda</span><span class="font-mono-doc text-primary">' + AppUI.esc(item.nomorAgenda) + '</span></div>',
      '        <div><span class="block text-label-sm text-on-surface-variant uppercase mb-1">Nomor Surat Asal</span><span class="font-mono-doc text-on-surface">' + AppUI.esc(item.nomorSuratAsal) + '</span></div>',
      '        <div><span class="block text-label-sm text-on-surface-variant uppercase mb-1">Tanggal Terima</span><span class="text-body-md text-on-surface">' + AppUI.fmtDate(item.tanggalTerima) + '</span></div>',
      '        <div><span class="block text-label-sm text-on-surface-variant uppercase mb-1">Tanggal Surat</span><span class="text-body-md text-on-surface">' + AppUI.fmtDate(item.tanggalSurat) + '</span></div>',
      '        <div><span class="block text-label-sm text-on-surface-variant uppercase mb-1">Asal / Pengirim</span><span class="text-body-md text-primary font-medium">' + AppUI.esc(item.asal) + '</span></div>',
      '        <div><span class="block text-label-sm text-on-surface-variant uppercase mb-1">Sifat Surat</span>' + AppUI.sifatBadge(item.sifat) + '</div>',
      '      </div>',
      '      <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-3">',
      '        <h2 class="text-title-md text-on-surface font-semibold">Disposisi Pimpinan</h2>',
      '        <div class="p-4 rounded-lg bg-surface-container-low border border-outline-variant space-y-2">',
      '          <p class="text-label-sm text-on-surface-variant uppercase">Tujuan Disposisi</p>',
      '          <p class="text-body-md text-on-surface font-semibold">' + AppUI.esc(item.tujuanDisposisi || 'Belum ditentukan') + '</p>',
      '          <p class="text-label-sm text-on-surface-variant uppercase pt-2">Catatan Disposisi</p>',
      '          <p class="text-body-sm text-on-surface-variant">' + AppUI.esc(item.catatanDisposisi || 'Tidak ada catatan.') + '</p>',
      '        </div>',
      '      </div>',
      '    </div>',
      '    <div class="lg:col-span-4 space-y-5">',
      '      <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-3">',
      '        <h2 class="text-title-md text-on-surface font-semibold">Metadata &amp; Pindaian</h2>',
      '        <p class="text-body-sm text-on-surface-variant">Dicatat oleh: <strong class="text-on-surface">' + AppUI.esc(item.createdBy) + '</strong></p>',
      '        <p class="text-body-sm text-on-surface-variant">Waktu: <span class="font-mono-doc">' + AppUI.fmtDateTime(item.createdAt) + '</span></p>',
      item.fileScanUrl ? '<a href="' + AppUI.esc(item.fileScanUrl) + '" target="_blank" rel="noopener" class="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-container/20 border border-primary/40 text-primary text-label-md">Lihat Lampiran Scan</a>' : '<p class="text-label-md text-outline italic">Belum ada lampiran scan digital.</p>',
      '      </div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');

    document.getElementById('btn-sm-print-resi').onclick = function () {
      const boot = API.getCached('boot', 3600000) || {};
      StrukUI.pratinjau({ jenis: 'TANDA_TERIMA_SURAT', data: StrukUI.mapSuratMasuk(item, boot.perusahaan), nomor: item.nomorAgenda });
    };

    if (document.getElementById('btn-sm-disposisi')) {
      document.getElementById('btn-sm-disposisi').onclick = function () {
        openDisposisiModal(item, function () { renderSuratMasukDetail(container, id); });
      };
    }

    if (document.getElementById('btn-sm-delete')) {
      document.getElementById('btn-sm-delete').onclick = async function () {
        if (!confirm('Hapus surat masuk ' + item.nomorAgenda + '?')) return;
        const r = await API.call('deleteSuratMasuk', { id: item.id });
        if (r && r.success) { AppUI.toast(r.message, 'success'); window.location.hash = '#/surat-masuk'; }
      };
    }
  }

  function openDisposisiModal(item, onDone) {
    const root = document.getElementById('modal-root');
    root.innerHTML = [
      '<div class="fixed inset-0 z-[80] bg-surface-container-lowest/80 backdrop-blur-md flex items-center justify-center p-4">',
      '  <div class="w-full max-w-md glass-modal border border-outline-variant rounded-2xl p-6 space-y-4">',
      '    <div class="flex items-center justify-between"><h3 class="text-title-md text-on-surface font-semibold">Disposisi &amp; Status Surat</h3><button id="close-disp" class="text-on-surface-variant hover:text-on-surface cursor-pointer"><span class="material-symbols-outlined">close</span></button></div>',
      '    <form id="form-disp" class="space-y-3">',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Status</label><select name="status" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface"><option value="DICATAT" ' + (item.status === 'DICATAT' ? 'selected' : '') + '>DICATAT</option><option value="DIDISPOSISI" ' + (item.status === 'DIDISPOSISI' ? 'selected' : '') + '>DIDISPOSISI</option><option value="SELESAI" ' + (item.status === 'SELESAI' ? 'selected' : '') + '>SELESAI</option></select></div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Tujuan Disposisi</label><input name="tujuanDisposisi" value="' + AppUI.esc(item.tujuanDisposisi) + '" required class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Catatan</label><textarea name="catatanDisposisi" rows="3" class="w-full p-3 rounded-lg bg-background border border-outline-variant text-on-surface">' + AppUI.esc(item.catatanDisposisi) + '</textarea></div>',
      '      <div class="flex justify-end gap-2 pt-2"><button type="button" id="cancel-disp" class="px-4 py-2 rounded-lg border border-outline-variant text-on-surface cursor-pointer">Batal</button><button type="submit" class="px-5 py-2 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer">Simpan Disposisi</button></div>',
      '    </form>',
      '  </div>',
      '</div>'
    ].join('');

    const close = function () { root.innerHTML = ''; };
    document.getElementById('close-disp').onclick = close;
    document.getElementById('cancel-disp').onclick = close;
    document.getElementById('form-disp').onsubmit = async function (e) {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target).entries());
      fd.id = item.id;
      const r = await API.call('updateSuratMasuk', fd);
      if (r && r.success) { AppUI.toast('Disposisi diperbarui.', 'success'); close(); onDone(); }
      else AppUI.toast((r && r.message) || 'Gagal memperbarui disposisi.', 'error');
    };
  }

  // --------------------------------------------------------------------------
  // W-09, W-10, W-11: SURAT KELUAR (19 Jenis + Doc Engine + A4 & Thermal)
  // --------------------------------------------------------------------------
  function renderSuratKeluar(container, query) {
    if (query && query.get('new') === '1') {
      renderSuratKeluarForm(container, query.get('edit'));
      return;
    }

    let filterQ = '';
    let filterJenis = '';
    let filterStatus = '';
    let listData = [];
    const boot = API.getCached('boot', 3600000) || {};
    const jenisList = (boot.jenisSurat || []).filter(function (j) { return j.aktif !== false && String(j.aktif) !== 'false'; });

    const draw = function () {
      const filtered = listData.filter(function (r) {
        const hay = (r.nomorSurat + ' ' + r.tujuan + ' ' + r.perihal + ' ' + r.kodeJenis).toLowerCase();
        if (filterQ && hay.indexOf(filterQ.toLowerCase()) === -1) return false;
        if (filterJenis && r.kodeJenis !== filterJenis) return false;
        if (filterStatus && r.status !== filterStatus) return false;
        return true;
      });

      container.innerHTML = [
        '<div class="space-y-6">',
        '  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">',
        '    <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Surat Keluar</h1><p class="text-body-sm text-on-surface-variant">Register Surat Keluar, Doc Engine 19 Jenis, &amp; Penomoran Global</p></div>',
        Auth.isAdmin() ? '<button id="btn-new-sk" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary transition-all cursor-pointer"><span class="material-symbols-outlined text-[18px]">add</span><span>+ Buat Surat Keluar Baru</span></button>' : '',
        '  </div>',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant p-4 grid grid-cols-1 md:grid-cols-12 gap-3">',
        '    <div class="md:col-span-5 relative"><span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">search</span><input id="sk-search" value="' + AppUI.esc(filterQ) + '" placeholder="Cari No. Surat, Tujuan, atau Perihal..." class="w-full h-10 pl-9 pr-4 rounded-lg bg-background border border-outline-variant text-body-sm text-on-surface focus:border-primary" /></div>',
        '    <div class="md:col-span-4"><select id="sk-jenis" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-body-sm text-on-surface"><option value="">Semua Jenis Dokumen (' + jenisList.length + ')</option>' + jenisList.map(function (j) { return '<option value="' + AppUI.esc(j.kode) + '" ' + (filterJenis === j.kode ? 'selected' : '') + '>' + AppUI.esc(j.kode + ' — ' + j.nama) + '</option>'; }).join('') + '</select></div>',
        '    <div class="md:col-span-3"><select id="sk-status" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-body-sm text-on-surface"><option value="">Semua Status</option><option value="TERBIT" ' + (filterStatus === 'TERBIT' ? 'selected' : '') + '>TERBIT</option><option value="DRAF" ' + (filterStatus === 'DRAF' ? 'selected' : '') + '>DRAF</option><option value="DITARIK" ' + (filterStatus === 'DITARIK' ? 'selected' : '') + '>DITARIK</option></select></div>',
        '  </div>',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant overflow-hidden">',
        '    <div class="overflow-x-auto">',
        '      <table class="w-full text-left border-collapse">',
        '        <thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant">',
        '          <th class="py-3.5 px-5">No. Surat</th><th class="py-3.5 px-3">Jenis</th><th class="py-3.5 px-4">Tanggal Terbit</th><th class="py-3.5 px-4">Tujuan</th><th class="py-3.5 px-4">Perihal</th><th class="py-3.5 px-4">Status</th><th class="py-3.5 px-5 text-right">Aksi</th>',
        '        </tr></thead>',
        '        <tbody class="divide-y divide-outline-variant/60 text-body-sm">' + (filtered.length ? filtered.map(function (r) {
          return [
            '<tr class="hover:bg-primary/5 transition-colors">',
            '  <td class="py-3.5 px-5 font-mono-doc text-primary whitespace-nowrap">' + AppUI.esc(r.nomorSurat || '[DRAF]') + '</td>',
            '  <td class="py-3.5 px-3"><span class="px-2 py-0.5 rounded bg-primary/15 border border-primary/30 text-primary font-mono-doc text-xs">' + AppUI.esc(r.kodeJenis) + '</span></td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant whitespace-nowrap">' + AppUI.fmtDate(r.tanggalSurat) + '</td>',
            '  <td class="py-3.5 px-4 text-on-surface font-medium">' + AppUI.esc(r.tujuan) + '</td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant max-w-xs truncate">' + AppUI.esc(r.perihal) + '</td>',
            '  <td class="py-3.5 px-4">' + AppUI.statusBadge(r.status) + '</td>',
            '  <td class="py-3.5 px-5 text-right whitespace-nowrap">',
            '    <button data-sk-a4="' + AppUI.esc(r.id) + '" title="Pratinjau & Cetak A4" class="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-high cursor-pointer"><span class="material-symbols-outlined text-[18px]">print</span></button>',
            '    <button data-sk-resi="' + AppUI.esc(r.id) + '" title="Cetak Resi Thermal 58/80mm" class="p-1.5 rounded-lg text-on-surface-variant hover:text-tertiary hover:bg-surface-container-high cursor-pointer"><span class="material-symbols-outlined text-[18px]">receipt_long</span></button>',
            r.kodeVerifikasi ? '<a href="?v=' + encodeURIComponent(r.kodeVerifikasi) + '" target="_blank" title="Cek Halaman Verifikasi QR" class="inline-flex p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-high"><span class="material-symbols-outlined text-[18px]">qr_code_2</span></a>' : '',
            (Auth.isAdmin() && r.status === 'DRAF') ? '<button data-sk-edit="' + AppUI.esc(r.id) + '" title="Edit Draf" class="p-1.5 rounded-lg text-on-surface-variant hover:text-primary cursor-pointer"><span class="material-symbols-outlined text-[18px]">edit</span></button>' : '',
            (Auth.isAdmin() && r.status === 'TERBIT') ? '<button data-sk-tarik="' + AppUI.esc(r.id) + '" title="Tarik / Batalkan Surat" class="p-1.5 rounded-lg text-on-surface-variant hover:text-error cursor-pointer"><span class="material-symbols-outlined text-[18px]">cancel</span></button>' : '',
            '  </td>',
            '</tr>'
          ].join('');
        }).join('') : '<tr><td colspan="7" class="py-10 text-center text-on-surface-variant">Belum ada data surat keluar.</td></tr>') + '</tbody>',
        '      </table>',
        '    </div>',
        '    <div class="px-5 py-3 border-t border-outline-variant text-body-sm text-on-surface-variant">Menampilkan ' + filtered.length + ' dari ' + listData.length + ' surat keluar</div>',
        '  </div>',
        '</div>'
      ].join('');

      if (document.getElementById('btn-new-sk')) {
        document.getElementById('btn-new-sk').onclick = function () { window.location.hash = '#/surat-keluar?new=1'; };
      }
      document.getElementById('sk-search').oninput = function (e) { filterQ = e.target.value; draw(); };
      document.getElementById('sk-jenis').onchange = function (e) { filterJenis = e.target.value; draw(); };
      document.getElementById('sk-status').onchange = function (e) { filterStatus = e.target.value; draw(); };

      container.querySelectorAll('[data-sk-a4]').forEach(function (b) {
        b.onclick = function () {
          const item = listData.find(function (x) { return x.id === b.getAttribute('data-sk-a4'); });
          if (item) DocEngine.openA4PrintPreview(item, boot);
        };
      });
      container.querySelectorAll('[data-sk-resi]').forEach(function (b) {
        b.onclick = function () {
          const item = listData.find(function (x) { return x.id === b.getAttribute('data-sk-resi'); });
          if (item && window.StrukUI) {
            StrukUI.pratinjau({ jenis: 'RESI_SURAT_KELUAR', data: StrukUI.mapSuratKeluar(item, boot.perusahaan), nomor: item.nomorSurat || item.id });
          }
        };
      });
      container.querySelectorAll('[data-sk-edit]').forEach(function (b) {
        b.onclick = function () { window.location.hash = '#/surat-keluar?new=1&edit=' + encodeURIComponent(b.getAttribute('data-sk-edit')); };
      });
      container.querySelectorAll('[data-sk-tarik]').forEach(function (b) {
        b.onclick = function () {
          const item = listData.find(function (x) { return x.id === b.getAttribute('data-sk-tarik'); });
          if (item) openTarikSuratModal(item, function () { renderSuratKeluar(container); });
        };
      });
    };

    API.swr('surat_keluar_list', function () { return API.call('getSuratKeluarList', {}); }, function (data) {
      listData = Array.isArray(data) ? data : [];
      draw();
    }, 300000);
  }

  /**
   * Form Buat Surat Keluar + Doc Engine Template Scanner & Dynamic Form Builder
   */
  async function renderSuratKeluarForm(container, editId) {
    const boot = API.getCached('boot', 3600000) || {};
    const jenisList = (boot.jenisSurat || []).filter(function (j) { return j.aktif !== false && String(j.aktif) !== 'false'; });
    const pejabatList = (boot.pejabat || []).filter(function (p) { return p.aktif !== false; });
    const templates = (boot.docEngine && boot.docEngine.templates) || [];

    let editDoc = null;
    if (editId) {
      const resList = await API.call('getSuratKeluarList', {});
      editDoc = (resList.data || []).find(function (x) { return x.id === editId; }) || null;
    }

    container.innerHTML = [
      '<div class="max-w-5xl mx-auto space-y-6">',
      '  <div class="flex items-center justify-between">',
      '    <div><div class="text-label-md text-on-surface-variant mb-1"><a href="#/surat-keluar" class="hover:text-primary">Surat Keluar</a> / ' + (editDoc ? 'Edit Draf' : 'Buat Surat Baru (Doc Engine)') + '</div><h1 class="text-headline-md text-on-surface font-bold">Penerbitan Surat Keluar &amp; Doc Engine</h1></div>',
      '    <span class="px-3 py-1 rounded-full bg-primary/15 border border-primary/30 text-primary text-label-sm">Nomor Global Otomatis</span>',
      '  </div>',
      '  <form id="form-surat-keluar" class="space-y-5">',
      '    <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
      '      <h2 class="text-title-md text-on-surface font-semibold">1. Klasifikasi Dokumen &amp; Template Doc Engine</h2>',
      '      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Jenis Surat (19 Jenis) *</label><select id="sk-kode-jenis" name="kodeJenis" class="w-full h-11 px-3 rounded-lg bg-background border border-outline-variant text-on-surface">' + jenisList.map(function (j) { return '<option value="' + AppUI.esc(j.kode) + '" ' + ((editDoc && editDoc.kodeJenis === j.kode) ? 'selected' : '') + '>' + AppUI.esc(j.kode + ' — ' + j.nama) + '</option>'; }).join('') + '</select></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Template Doc Engine (Auto-Scan {{...}})</label><select id="sk-de-template" class="w-full h-11 px-3 rounded-lg bg-background border border-outline-variant text-on-surface"><option value="">-- Tulis Naskah Bebas --</option>' + templates.map(function (t) { return '<option value="' + AppUI.esc(t.id) + '">' + AppUI.esc(t.kode + ' — ' + t.nama) + '</option>'; }).join('') + '</select></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Tujuan / Mitra Penerima *</label><input id="sk-tujuan" name="tujuan" required value="' + AppUI.esc(editDoc ? editDoc.tujuan : '') + '" placeholder="Contoh: PT. Solusi Teknologi Nusantara" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Pejabat Penandatangan *</label><select name="pejabatId" class="w-full h-11 px-3 rounded-lg bg-background border border-outline-variant text-on-surface">' + pejabatList.map(function (p) { return '<option value="' + AppUI.esc(p.id) + '" ' + ((editDoc && editDoc.pejabatId === p.id) ? 'selected' : '') + '>' + AppUI.esc(p.nama + ' — ' + p.jabatan) + '</option>'; }).join('') + '</select></div>',
      '        <div class="md:col-span-2"><label class="block text-label-md text-on-surface-variant mb-1.5">Perihal Surat *</label><input id="sk-perihal" name="perihal" required value="' + AppUI.esc(editDoc ? editDoc.perihal : '') + '" placeholder="Contoh: Penawaran Pengadaan Perangkat IT" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Lampiran</label><input name="lampiran" value="' + AppUI.esc(editDoc ? editDoc.lampiran : '1 (Satu) Berkas') + '" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div class="flex items-end pb-2"><label class="inline-flex items-center gap-2 text-body-sm text-on-surface-variant cursor-pointer"><input type="checkbox" name="rahasia" class="rounded border-outline-variant bg-background text-primary-container" /><span>Sembunyikan Perihal di Halaman Verifikasi QR ([RAHASIA])</span></label></div>',
      '      </div>',
      '    </div>',
      '    <div id="de-dynamic-fields-box" class="hidden rounded-xl bg-surface-container border border-primary/40 p-6 space-y-4"></div>',
      '    <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-3">',
      '      <div class="flex items-center justify-between"><h2 class="text-title-md text-on-surface font-semibold">2. Isi Naskah Surat</h2><button type="button" id="btn-apply-de" class="hidden text-label-md text-primary hover:underline cursor-pointer">Terapkan Nilai Form ke Naskah</button></div>',
      '      <textarea id="sk-isi" name="isi" rows="9" required placeholder="Tuliskan isi surat resmi..." class="w-full p-4 rounded-lg bg-background border border-outline-variant text-on-surface text-body-md leading-relaxed focus:border-primary">' + AppUI.esc(editDoc ? editDoc.isi : '') + '</textarea>',
      '    </div>',
      '    <div class="flex flex-wrap items-center justify-between gap-3">',
      '      <a href="#/surat-keluar" class="px-5 py-2.5 rounded-lg border border-outline-variant text-on-surface hover:border-primary">Batal</a>',
      '      <div class="flex items-center gap-3">',
      '        <button type="button" id="btn-save-sk-draf" class="px-5 py-2.5 rounded-lg border border-outline-variant bg-surface-container text-on-surface hover:border-primary cursor-pointer">Simpan Draf</button>',
      '        <button type="button" id="btn-publish-sk" class="px-6 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer">Terbitkan &amp; Cetak</button>',
      '      </div>',
      '    </div>',
      '  </form>',
      '</div>'
    ].join('');

    const tplSelect = document.getElementById('sk-de-template');
    const dynBox = document.getElementById('de-dynamic-fields-box');
    const isiEl = document.getElementById('sk-isi');
    const btnApply = document.getElementById('btn-apply-de');

    const loadTemplateFields = function (tplId) {
      const tpl = templates.find(function (t) { return t.id === tplId; });
      if (!tpl) {
        dynBox.classList.add('hidden');
        btnApply.classList.add('hidden');
        return;
      }
      const scan = DocEngine.scanText(tpl.isiTemplate || '');
      const customFields = scan.bidang.filter(function (b) { return b.key !== 'ISI'; });
      dynBox.classList.remove('hidden');
      btnApply.classList.remove('hidden');
      dynBox.innerHTML = [
        '<div class="flex items-center justify-between"><h3 class="text-title-md text-primary font-semibold flex items-center gap-2"><span class="material-symbols-outlined">auto_awesome</span> Form Dinamis Doc Engine (' + AppUI.esc(tpl.nama) + ')</h3><span class="text-label-sm text-on-surface-variant">' + scan.bidang.length + ' placeholder terdeteksi</span></div>',
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' + (customFields.length ? customFields.map(function (f) {
          return '<div><label class="block text-label-md text-on-surface-variant mb-1">' + AppUI.esc(f.label) + (f.modifier ? ' <span class="text-[10px] font-mono text-primary">|' + AppUI.esc(f.modifier) + '</span>' : '') + '</label><input data-de-key="' + AppUI.esc(f.key) + '" type="' + (f.tipe === 'number' ? 'number' : (f.tipe === 'date' ? 'date' : 'text')) + '" class="de-dyn-input w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface text-body-sm" /></div>';
        }).join('') : '<p class="text-body-sm text-on-surface-variant">Template ini menggunakan placeholder standar surat.</p>') + '</div>'
      ].join('');

      const rebuildIsi = function () {
        const comp = boot.perusahaan || {};
        const kamus = {
          INSTITUSI_NAMA: comp.namaLengkap || 'PT. Karya Mandiri Sejahtera',
          TUJUAN: document.getElementById('sk-tujuan').value || '[Tujuan]',
          PERIHAL: document.getElementById('sk-perihal').value || '[Perihal]',
          TANGGAL: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }),
          NOMOR: '[OTOMATIS SAAT TERBIT]',
          ISI: isiEl.dataset.rawIsi || 'Detail pelaksanaan dan rincian item pengadaan terlampir.'
        };
        dynBox.querySelectorAll('.de-dyn-input').forEach(function (inp) {
          kamus[inp.getAttribute('data-de-key')] = inp.value;
        });
        isiEl.value = DocEngine.renderText(tpl.isiTemplate, kamus);
      };
      btnApply.onclick = rebuildIsi;
      rebuildIsi();
    };

    tplSelect.onchange = function () { loadTemplateFields(tplSelect.value); };
    document.getElementById('sk-kode-jenis').onchange = function (e) {
      const match = templates.find(function (t) { return t.kode === e.target.value; });
      if (match) { tplSelect.value = match.id; loadTemplateFields(match.id); }
    };

    const submitSk = async function (mode) {
      const form = document.getElementById('form-surat-keluar');
      if (!form.reportValidity()) return;
      const fd = new FormData(form);
      const payload = Object.fromEntries(fd.entries());
      payload.rahasia = form.querySelector('[name="rahasia"]').checked;
      payload.mode = mode;
      if (editDoc) payload.id = editDoc.id;

      const res = await API.call('saveSuratKeluar', payload);
      if (res && res.success) {
        AppUI.toast(res.message, 'success');
        if (mode === 'TERBIT' && res.data) {
          DocEngine.openA4PrintPreview(res.data, boot);
        }
        window.location.hash = '#/surat-keluar';
      } else {
        AppUI.toast((res && res.message) || 'Gagal menyimpan surat keluar.', 'error');
      }
    };

    document.getElementById('btn-save-sk-draf').onclick = function () { submitSk('DRAF'); };
    document.getElementById('btn-publish-sk').onclick = function () { submitSk('TERBIT'); };
  }

  function openTarikSuratModal(item, onDone) {
    const root = document.getElementById('modal-root');
    root.innerHTML = [
      '<div class="fixed inset-0 z-[80] bg-surface-container-lowest/80 backdrop-blur-md flex items-center justify-center p-4">',
      '  <div class="w-full max-w-md glass-modal border border-error/40 rounded-2xl p-6 space-y-4">',
      '    <div class="flex items-center gap-3 text-error"><span class="material-symbols-outlined text-3xl">warning</span><div><h3 class="text-title-md font-bold">Tarik / Batalkan Surat Resmi</h3><p class="text-xs font-mono-doc">' + AppUI.esc(item.nomorSurat) + '</p></div></div>',
      '    <p class="text-body-sm text-on-surface-variant">Nomor surat tidak dihapus demi menjaga integritas urutan global, namun status akan berubah menjadi <strong class="text-error">DITARIK</strong> pada verifikasi QR publik.</p>',
      '    <form id="form-tarik" class="space-y-3">',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Alasan Penarikan (min. 10 karakter) *</label><textarea id="alasan-tarik" required minlength="10" rows="3" placeholder="Jelaskan alasan pembatalan surat..." class="w-full p-3 rounded-lg bg-background border border-outline-variant text-on-surface"></textarea></div>',
      '      <div class="flex justify-end gap-2"><button type="button" id="cancel-tarik" class="px-4 py-2 rounded-lg border border-outline-variant text-on-surface cursor-pointer">Batal</button><button type="submit" class="px-5 py-2 rounded-lg bg-error text-on-error font-semibold cursor-pointer">Konfirmasi Tarik Surat</button></div>',
      '    </form>',
      '  </div>',
      '</div>'
    ].join('');

    document.getElementById('cancel-tarik').onclick = function () { root.innerHTML = ''; };
    document.getElementById('form-tarik').onsubmit = async function (e) {
      e.preventDefault();
      const alasan = document.getElementById('alasan-tarik').value.trim();
      const r = await API.call('tarikSuratKeluar', { id: item.id, alasanTarik: alasan });
      if (r && r.success) { AppUI.toast(r.message, 'success'); root.innerHTML = ''; onDone(); }
      else AppUI.toast((r && r.message) || 'Gagal menarik surat.', 'error');
    };
  }

  // --------------------------------------------------------------------------
  // W-12, W-13: KONTRAK (PO, SPK, KTR, ADD)
  // --------------------------------------------------------------------------
  function renderKontrak(container, query) {
    if (query && query.get('new') === '1') {
      renderKontrakForm(container);
      return;
    }

    let listData = [];
    let filterQ = '';
    const boot = API.getCached('boot', 3600000) || {};

    const draw = function () {
      const filtered = listData.filter(function (k) {
        const hay = (k.nomorKontrak + ' ' + k.pihakKedua + ' ' + k.kodeJenis).toLowerCase();
        return !filterQ || hay.indexOf(filterQ.toLowerCase()) > -1;
      });
      const totalNilai = listData.filter(function (k) { return k.statusDinamis !== 'BERAKHIR'; }).reduce(function (a, b) { return a + (Number(b.nilaiKontrak) || 0); }, 0);
      const aktifCount = listData.filter(function (k) { return k.statusDinamis === 'AKTIF' || k.statusDinamis === 'AKAN BERAKHIR'; }).length;
      const expSoonCount = listData.filter(function (k) { return k.statusDinamis === 'AKAN BERAKHIR'; }).length;

      container.innerHTML = [
        '<div class="space-y-6">',
        '  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">',
        '    <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Kontrak &amp; Perjanjian</h1><p class="text-body-sm text-on-surface-variant">Manajemen PO, SPK, Kontrak, dan Addendum</p></div>',
        Auth.isAdmin() ? '<button id="btn-new-ktr" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer"><span class="material-symbols-outlined text-[18px]">add</span><span>+ Buat Kontrak Baru</span></button>' : '',
        '  </div>',
        '  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">',
        '    <div class="rounded-xl bg-surface-container border border-outline-variant p-5"><span class="text-label-sm text-on-surface-variant uppercase">Total Nilai Kontrak Aktif</span><div class="text-2xl font-bold text-on-surface mt-1 tabular-nums">Rp ' + totalNilai.toLocaleString('id-ID') + '</div></div>',
        '    <div class="rounded-xl bg-surface-container border border-outline-variant p-5"><span class="text-label-sm text-on-surface-variant uppercase">Kontrak Aktif</span><div class="text-2xl font-bold text-tertiary mt-1 tabular-nums">' + aktifCount + ' Dokumen</div></div>',
        '    <div class="rounded-xl bg-surface-container border border-outline-variant p-5"><span class="text-label-sm text-on-surface-variant uppercase">Akan Berakhir (30 Hari)</span><div class="text-2xl font-bold text-amber-400 mt-1 tabular-nums">' + expSoonCount + ' Kontrak</div></div>',
        '  </div>',
        expSoonCount > 0 ? '<div class="rounded-xl bg-amber-500/10 border border-amber-500/30 px-5 py-3 flex items-center gap-3 text-amber-300 text-body-sm"><span class="material-symbols-outlined">warning</span><span><strong>' + expSoonCount + ' kontrak akan berakhir dalam 30 hari</strong> — Segera lakukan evaluasi atau penerbitan addendum perpanjangan.</span></div>' : '',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant p-4"><input id="ktr-search" value="' + AppUI.esc(filterQ) + '" placeholder="Cari No. Kontrak atau Pihak Kedua..." class="w-full h-10 px-4 rounded-lg bg-background border border-outline-variant text-body-sm text-on-surface" /></div>',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant overflow-hidden">',
        '    <div class="overflow-x-auto">',
        '      <table class="w-full text-left border-collapse">',
        '        <thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant">',
        '          <th class="py-3.5 px-5">No. Kontrak</th><th class="py-3.5 px-3">Jenis</th><th class="py-3.5 px-4">Pihak Kedua</th><th class="py-3.5 px-4">Nilai Kontrak</th><th class="py-3.5 px-4">Periode Berlaku</th><th class="py-3.5 px-4">Status</th><th class="py-3.5 px-5 text-right">Aksi</th>',
        '        </tr></thead>',
        '        <tbody class="divide-y divide-outline-variant/60 text-body-sm">' + (filtered.length ? filtered.map(function (k) {
          return [
            '<tr class="hover:bg-primary/5">',
            '  <td class="py-3.5 px-5 font-mono-doc text-primary whitespace-nowrap">' + AppUI.esc(k.nomorKontrak || '[DRAF]') + '</td>',
            '  <td class="py-3.5 px-3"><span class="px-2 py-0.5 rounded bg-secondary/15 border border-secondary/30 text-secondary font-mono-doc text-xs">' + AppUI.esc(k.kodeJenis) + '</span></td>',
            '  <td class="py-3.5 px-4 text-on-surface font-medium">' + AppUI.esc(k.pihakKedua) + '</td>',
            '  <td class="py-3.5 px-4 font-mono-doc text-on-surface tabular-nums whitespace-nowrap">Rp ' + (Number(k.nilaiKontrak) || 0).toLocaleString('id-ID') + '</td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant whitespace-nowrap">' + AppUI.fmtDate(k.tanggalMulai) + ' - ' + AppUI.fmtDate(k.tanggalBerakhir) + '</td>',
            '  <td class="py-3.5 px-4">' + AppUI.statusBadge(k.statusDinamis || k.status) + '</td>',
            '  <td class="py-3.5 px-5 text-right whitespace-nowrap">',
            '    <button data-ktr-resi="' + AppUI.esc(k.id) + '" title="Cetak Resi Kontrak" class="p-1.5 rounded-lg text-on-surface-variant hover:text-primary cursor-pointer"><span class="material-symbols-outlined text-[18px]">receipt_long</span></button>',
            k.kodeVerifikasi ? '<a href="?v=' + encodeURIComponent(k.kodeVerifikasi) + '" target="_blank" class="inline-flex p-1.5 rounded-lg text-on-surface-variant hover:text-primary"><span class="material-symbols-outlined text-[18px]">qr_code_2</span></a>' : '',
            '  </td>',
            '</tr>'
          ].join('');
        }).join('') : '<tr><td colspan="7" class="py-10 text-center text-on-surface-variant">Belum ada data kontrak.</td></tr>') + '</tbody>',
        '      </table>',
        '    </div>',
        '  </div>',
        '</div>'
      ].join('');

      if (document.getElementById('btn-new-ktr')) document.getElementById('btn-new-ktr').onclick = function () { window.location.hash = '#/kontrak?new=1'; };
      document.getElementById('ktr-search').oninput = function (e) { filterQ = e.target.value; draw(); };
      container.querySelectorAll('[data-ktr-resi]').forEach(function (b) {
        b.onclick = function () {
          const item = listData.find(function (x) { return x.id === b.getAttribute('data-ktr-resi'); });
          if (item && window.StrukUI) {
            StrukUI.pratinjau({ jenis: 'RESI_BAST', data: StrukUI.mapKontrakOrBa(item, boot.perusahaan), nomor: item.nomorKontrak || item.id });
          }
        };
      });
    };

    API.swr('kontrak_list', function () { return API.call('getKontrakList', {}); }, function (data) {
      listData = Array.isArray(data) ? data : [];
      draw();
    }, 300000);
  }

  function renderKontrakForm(container) {
    const boot = API.getCached('boot', 3600000) || {};
    const pejabatList = (boot.pejabat || []).filter(function (p) { return p.aktif !== false; });
    const today = new Date().toISOString().slice(0, 10);

    container.innerHTML = [
      '<div class="max-w-4xl mx-auto space-y-6">',
      '  <div><div class="text-label-md text-on-surface-variant mb-1"><a href="#/kontrak" class="hover:text-primary">Kontrak</a> / Buat Kontrak Baru</div><h1 class="text-headline-md text-on-surface font-bold">Buat Kontrak Baru</h1></div>',
      '  <form id="form-kontrak" class="space-y-5">',
      '    <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
      '      <h2 class="text-title-md text-on-surface font-semibold">1. Jenis &amp; Pihak Terkait</h2>',
      '      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">',
      [['PO', 'Purchase Order'], ['SPK', 'Surat Perintah Kerja'], ['KTR', 'Kontrak/Perjanjian'], ['ADD', 'Addendum Kontrak']].map(function (it, idx) {
        return '<label class="p-3 rounded-lg border border-outline-variant bg-background cursor-pointer hover:border-primary"><input type="radio" name="kodeJenis" value="' + it[0] + '" ' + (idx === 1 ? 'checked' : '') + ' class="mr-2 text-primary-container" /><span class="font-semibold text-on-surface">' + it[0] + '</span><span class="block text-xs text-on-surface-variant mt-0.5">' + it[1] + '</span></label>';
      }).join(''),
      '      </div>',
      '      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Pihak Kedua (Mitra/Vendor) *</label><input name="pihakKedua" required placeholder="Nama perusahaan mitra..." class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Nilai Kontrak (Rp) *</label><input name="nilaiKontrak" type="number" min="0" required placeholder="245000000" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface font-mono-doc" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Tanggal Mulai *</label><input name="tanggalMulai" type="date" value="' + today + '" required class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Tanggal Berakhir *</label><input name="tanggalBerakhir" type="date" required class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '      </div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1.5">Pejabat Penandatangan *</label><select name="pejabatId" class="w-full h-11 px-3 rounded-lg bg-background border border-outline-variant text-on-surface">' + pejabatList.map(function (p) { return '<option value="' + AppUI.esc(p.id) + '">' + AppUI.esc(p.nama + ' — ' + p.jabatan) + '</option>'; }).join('') + '</select></div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1.5">Ruang Lingkup Pekerjaan *</label><textarea name="ruangLingkup" rows="4" required class="w-full p-3 rounded-lg bg-background border border-outline-variant text-on-surface"></textarea></div>',
      '    </div>',
      '    <div class="flex justify-end gap-3"><a href="#/kontrak" class="px-5 py-2.5 rounded-lg border border-outline-variant text-on-surface">Batal</a><button type="submit" class="px-6 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer">Terbitkan Kontrak</button></div>',
      '  </form>',
      '</div>'
    ].join('');

    document.getElementById('form-kontrak').onsubmit = async function (e) {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(e.target).entries());
      payload.mode = 'TERBIT';
      const r = await API.call('saveKontrak', payload);
      if (r && r.success) { AppUI.toast(r.message, 'success'); window.location.hash = '#/kontrak'; }
      else AppUI.toast((r && r.message) || 'Gagal menyimpan kontrak.', 'error');
    };
  }

  // --------------------------------------------------------------------------
  // W-14: BERITA ACARA (BAP / BAST — Retroaktif + Penandatangan Majemuk)
  // --------------------------------------------------------------------------
  function renderBeritaAcara(container, query) {
    if (query && query.get('new') === '1') {
      renderBeritaAcaraForm(container);
      return;
    }

    let listData = [];
    const boot = API.getCached('boot', 3600000) || {};
    const draw = function () {
      container.innerHTML = [
        '<div class="space-y-6">',
        '  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">',
        '    <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Berita Acara (BAP / BAST)</h1><p class="text-body-sm text-on-surface-variant">Pencatatan Berita Acara Pemeriksaan &amp; Serah Terima (Mendukung Tanggal Retroaktif)</p></div>',
        Auth.isAdmin() ? '<button id="btn-new-ba" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer"><span class="material-symbols-outlined text-[18px]">add</span><span>+ Buat Berita Acara</span></button>' : '',
        '  </div>',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant overflow-hidden">',
        '    <div class="overflow-x-auto">',
        '      <table class="w-full text-left border-collapse">',
        '        <thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant"><th class="py-3.5 px-5">No. BA</th><th class="py-3.5 px-3">Jenis</th><th class="py-3.5 px-4">Tgl Kegiatan</th><th class="py-3.5 px-4">Tempat</th><th class="py-3.5 px-4">Agenda</th><th class="py-3.5 px-4">Status</th><th class="py-3.5 px-5 text-right">Aksi</th></tr></thead>',
        '        <tbody class="divide-y divide-outline-variant/60 text-body-sm">' + (listData.length ? listData.map(function (b) {
          return [
            '<tr class="hover:bg-primary/5">',
            '  <td class="py-3.5 px-5 font-mono-doc text-primary whitespace-nowrap">' + AppUI.esc(b.nomorBA || '[DRAF]') + '</td>',
            '  <td class="py-3.5 px-3"><span class="px-2 py-0.5 rounded bg-tertiary/15 border border-tertiary/30 text-tertiary font-mono-doc text-xs">' + AppUI.esc(b.kodeJenis) + '</span></td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant whitespace-nowrap">' + AppUI.fmtDate(b.tanggalKegiatan) + ' ' + AppUI.esc(b.jam || '') + '</td>',
            '  <td class="py-3.5 px-4 text-on-surface">' + AppUI.esc(b.tempat) + '</td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant max-w-xs truncate">' + AppUI.esc(b.agenda) + '</td>',
            '  <td class="py-3.5 px-4">' + AppUI.statusBadge(b.status) + '</td>',
            '  <td class="py-3.5 px-5 text-right whitespace-nowrap">',
            '    <button data-ba-resi="' + AppUI.esc(b.id) + '" title="Cetak Resi BAST" class="p-1.5 rounded-lg text-on-surface-variant hover:text-primary cursor-pointer"><span class="material-symbols-outlined text-[18px]">receipt_long</span></button>',
            b.kodeVerifikasi ? '<a href="?v=' + encodeURIComponent(b.kodeVerifikasi) + '" target="_blank" class="inline-flex p-1.5 rounded-lg text-on-surface-variant hover:text-primary"><span class="material-symbols-outlined text-[18px]">qr_code_2</span></a>' : '',
            '  </td>',
            '</tr>'
          ].join('');
        }).join('') : '<tr><td colspan="7" class="py-10 text-center text-on-surface-variant">Belum ada Berita Acara.</td></tr>') + '</tbody>',
        '      </table>',
        '    </div>',
        '  </div>',
        '</div>'
      ].join('');

      if (document.getElementById('btn-new-ba')) document.getElementById('btn-new-ba').onclick = function () { window.location.hash = '#/berita-acara?new=1'; };
      container.querySelectorAll('[data-ba-resi]').forEach(function (btn) {
        btn.onclick = function () {
          const item = listData.find(function (x) { return x.id === btn.getAttribute('data-ba-resi'); });
          if (item && window.StrukUI) StrukUI.pratinjau({ jenis: 'RESI_BAST', data: StrukUI.mapKontrakOrBa(item, boot.perusahaan), nomor: item.nomorBA || item.id });
        };
      });
    };

    API.swr('berita_acara_list', function () { return API.call('getBeritaAcaraList', {}); }, function (data) {
      listData = Array.isArray(data) ? data : [];
      draw();
    }, 300000);
  }

  function renderBeritaAcaraForm(container) {
    const boot = API.getCached('boot', 3600000) || {};
    const pejabatList = (boot.pejabat || []).filter(function (p) { return p.aktif !== false; });
    const today = new Date().toISOString().slice(0, 10);

    container.innerHTML = [
      '<div class="max-w-4xl mx-auto space-y-6">',
      '  <div><div class="text-label-md text-on-surface-variant mb-1"><a href="#/berita-acara" class="hover:text-primary">Berita Acara</a> / Buat Baru</div><h1 class="text-headline-md text-on-surface font-bold">Buat Berita Acara (BAP / BAST)</h1></div>',
      '  <form id="form-ba" class="space-y-5">',
      '    <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
      '      <div class="p-3.5 rounded-lg bg-secondary-container/20 border border-secondary/30 text-body-sm text-secondary"><strong>Dukungan Tanggal Kegiatan Retroaktif:</strong> Bulan Romawi &amp; Tahun pada nomor BA mengikuti Tanggal Kegiatan yang dipilih.</div>',
      '      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">',
      '        <label class="p-3.5 rounded-lg border border-outline-variant bg-background cursor-pointer"><input type="radio" name="kodeJenis" value="BAP" class="mr-2" /><span class="font-semibold text-on-surface">BAP - Berita Acara Pemeriksaan</span></label>',
      '        <label class="p-3.5 rounded-lg border border-primary bg-primary/10 cursor-pointer"><input type="radio" name="kodeJenis" value="BAST" checked class="mr-2" /><span class="font-semibold text-on-surface">BAST - Berita Acara Serah Terima</span></label>',
      '      </div>',
      '      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Tanggal Kegiatan *</label><input name="tanggalKegiatan" type="date" value="' + today + '" required class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Jam Pelaksanaan *</label><input name="jam" type="time" value="09:30" required class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div class="md:col-span-2"><label class="block text-label-md text-on-surface-variant mb-1.5">Tempat / Lokasi *</label><input name="tempat" required placeholder="Contoh: Ruang Rapat Utama Lt. 2" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div class="md:col-span-2"><label class="block text-label-md text-on-surface-variant mb-1.5">Agenda *</label><input name="agenda" required placeholder="Contoh: Serah Terima Pengadaan Perangkat IT" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div class="md:col-span-2"><label class="block text-label-md text-on-surface-variant mb-1.5">Daftar Peserta *</label><input name="peserta" required placeholder="Contoh: Budi Santoso, Siti Aminah, Andi Wijaya" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div class="md:col-span-2"><label class="block text-label-md text-on-surface-variant mb-1.5">Ringkasan Hasil *</label><textarea name="ringkasan" rows="4" required class="w-full p-3 rounded-lg bg-background border border-outline-variant text-on-surface"></textarea></div>',
      '      </div>',
      '      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Ketua *</label><select name="ketuaId" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface">' + pejabatList.map(function (p) { return '<option value="' + AppUI.esc(p.id) + '">' + AppUI.esc(p.nama) + '</option>'; }).join('') + '</select></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Anggota 1</label><select name="anggota1Id" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface"><option value="">-- Opsional --</option>' + pejabatList.map(function (p) { return '<option value="' + AppUI.esc(p.id) + '">' + AppUI.esc(p.nama) + '</option>'; }).join('') + '</select></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Anggota 2</label><select name="anggota2Id" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface"><option value="">-- Opsional --</option>' + pejabatList.map(function (p) { return '<option value="' + AppUI.esc(p.id) + '">' + AppUI.esc(p.nama) + '</option>'; }).join('') + '</select></div>',
      '      </div>',
      '    </div>',
      '    <div class="flex justify-end gap-3"><a href="#/berita-acara" class="px-5 py-2.5 rounded-lg border border-outline-variant text-on-surface">Batal</a><button type="submit" class="px-6 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer">Terbitkan &amp; Cetak</button></div>',
      '  </form>',
      '</div>'
    ].join('');

    document.getElementById('form-ba').onsubmit = async function (e) {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(e.target).entries());
      payload.mode = 'TERBIT';
      const r = await API.call('saveBeritaAcara', payload);
      if (r && r.success) { AppUI.toast(r.message, 'success'); window.location.hash = '#/berita-acara'; }
      else AppUI.toast((r && r.message) || 'Gagal menerbitkan Berita Acara.', 'error');
    };
  }

  // --------------------------------------------------------------------------
  // W-15: ARSIP SURAT PENTING (PUBLIK / INTERNAL / RAHASIA)
  // --------------------------------------------------------------------------
  function renderArsip(container) {
    if (!Auth.isAdmin()) {
      container.innerHTML = '<div class="rounded-xl bg-surface-container border border-error/40 p-8 text-center text-error">Akses ditolak. Modul Arsip Penting hanya untuk Admin &amp; Super Admin.</div>';
      return;
    }

    let listData = [];
    let filterQ = '';

    const draw = function () {
      const filtered = listData.filter(function (a) {
        const hay = (a.kodeArsip + ' ' + a.namaDokumen + ' ' + a.lembagaPenerbit + ' ' + a.kategori).toLowerCase();
        return !filterQ || hay.indexOf(filterQ.toLowerCase()) > -1;
      });
      container.innerHTML = [
        '<div class="space-y-6">',
        '  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">',
        '    <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Arsip Surat Penting</h1><p class="text-body-sm text-on-surface-variant">Dokumen Legal, Sertifikat, &amp; Izin Usaha Perusahaan</p></div>',
        '    <button id="btn-new-arsip" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer">+ Tambah Arsip Baru</button>',
        '  </div>',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant p-4"><input id="arsip-search" value="' + AppUI.esc(filterQ) + '" placeholder="Cari nama dokumen atau kode arsip (misal: AKT-001)..." class="w-full h-10 px-4 rounded-lg bg-background border border-outline-variant text-body-sm text-on-surface" /></div>',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant overflow-hidden">',
        '    <div class="overflow-x-auto">',
        '      <table class="w-full text-left border-collapse">',
        '        <thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant"><th class="py-3.5 px-5">Kode Arsip</th><th class="py-3.5 px-4">Nama Dokumen &amp; Penerbit</th><th class="py-3.5 px-4">Kategori</th><th class="py-3.5 px-4">Tahun</th><th class="py-3.5 px-4">Masa Berlaku</th><th class="py-3.5 px-4">Klasifikasi</th><th class="py-3.5 px-5 text-right">Aksi</th></tr></thead>',
        '        <tbody class="divide-y divide-outline-variant/60 text-body-sm">' + (filtered.length ? filtered.map(function (a) {
          const klasBadge = a.klasifikasiAkses === 'RAHASIA'
            ? '<span class="px-2.5 py-0.5 rounded-full bg-error-container/50 border border-error/40 text-error text-label-sm">🔒 RAHASIA</span>'
            : (a.klasifikasiAkses === 'PUBLIK' ? '<span class="px-2.5 py-0.5 rounded-full bg-tertiary/15 border border-tertiary/30 text-tertiary text-label-sm">PUBLIK</span>' : '<span class="px-2.5 py-0.5 rounded-full bg-secondary/15 border border-secondary/30 text-secondary text-label-sm">INTERNAL</span>');
          return [
            '<tr class="hover:bg-primary/5">',
            '  <td class="py-3.5 px-5 font-mono-doc text-primary whitespace-nowrap">' + AppUI.esc(a.kodeArsip) + '</td>',
            '  <td class="py-3.5 px-4"><div class="text-on-surface font-medium">' + AppUI.esc(a.namaDokumen) + '</div><div class="text-xs text-on-surface-variant">' + AppUI.esc(a.lembagaPenerbit) + '</div></td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant">' + AppUI.esc(a.kategori) + '</td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant">' + AppUI.esc(a.tahunTerbit) + '</td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant">' + (a.masaBerlaku ? AppUI.fmtDate(a.masaBerlaku) : '<span class="italic">Permanen</span>') + '</td>',
            '  <td class="py-3.5 px-4">' + klasBadge + '</td>',
            '  <td class="py-3.5 px-5 text-right whitespace-nowrap">',
            a.fileUrl ? '<a href="' + AppUI.esc(a.fileUrl) + '" target="_blank" class="inline-flex p-1.5 rounded-lg text-on-surface-variant hover:text-primary"><span class="material-symbols-outlined text-[18px]">open_in_new</span></a>' : '',
            '    <button data-arsip-del="' + AppUI.esc(a.id) + '" class="p-1.5 rounded-lg text-on-surface-variant hover:text-error cursor-pointer"><span class="material-symbols-outlined text-[18px]">delete</span></button>',
            '  </td>',
            '</tr>'
          ].join('');
        }).join('') : '<tr><td colspan="7" class="py-10 text-center text-on-surface-variant">Belum ada arsip penting.</td></tr>') + '</tbody>',
        '      </table>',
        '    </div>',
        '  </div>',
        '</div>'
      ].join('');

      document.getElementById('arsip-search').oninput = function (e) { filterQ = e.target.value; draw(); };
      document.getElementById('btn-new-arsip').onclick = function () { openArsipModal(function () { renderArsip(container); }); };
      container.querySelectorAll('[data-arsip-del]').forEach(function (b) {
        b.onclick = async function () {
          if (!confirm('Hapus arsip ini?')) return;
          const r = await API.call('deleteArsip', { id: b.getAttribute('data-arsip-del') });
          if (r && r.success) { AppUI.toast(r.message, 'success'); renderArsip(container); }
          else AppUI.toast((r && r.message) || 'Gagal menghapus arsip.', 'error');
        };
      });
    };

    API.swr('arsip_list', function () { return API.call('getArsipList', {}); }, function (data) {
      listData = Array.isArray(data) ? data : [];
      draw();
    }, 300000);
  }

  function openArsipModal(onDone) {
    const root = document.getElementById('modal-root');
    root.innerHTML = [
      '<div class="fixed inset-0 z-[80] bg-surface-container-lowest/80 backdrop-blur-md flex items-center justify-center p-4">',
      '  <div class="w-full max-w-lg glass-modal border border-outline-variant rounded-2xl p-6 space-y-4">',
      '    <div class="flex items-center justify-between"><h3 class="text-title-md text-on-surface font-semibold">Tambah Arsip Surat Penting</h3><button id="close-arsip" class="text-on-surface-variant hover:text-on-surface cursor-pointer"><span class="material-symbols-outlined">close</span></button></div>',
      '    <form id="form-arsip" class="space-y-3">',
      '      <div class="grid grid-cols-2 gap-3">',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1">Kode Arsip *</label><input name="kodeArsip" required placeholder="AKT-002" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface font-mono-doc" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1">Kategori</label><select name="kategori" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface"><option>Akta</option><option>NIB</option><option>ISO</option><option>Izin Usaha</option><option>NPWP</option><option>Lainnya</option></select></div>',
      '      </div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Nama Dokumen *</label><input name="namaDokumen" required class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '      <div class="grid grid-cols-2 gap-3">',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1">Lembaga Penerbit</label><input name="lembagaPenerbit" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1">Masa Berlaku (Opsional)</label><input name="masaBerlaku" type="date" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '      </div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Klasifikasi Akses</label><select name="klasifikasiAkses" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface"><option value="INTERNAL">INTERNAL</option><option value="PUBLIK">PUBLIK</option>' + (Auth.isSuperAdmin() ? '<option value="RAHASIA">RAHASIA (Khusus Super Admin)</option>' : '') + '</select></div>',
      '      <div class="flex justify-end gap-2 pt-2"><button type="button" id="cancel-arsip" class="px-4 py-2 rounded-lg border border-outline-variant text-on-surface cursor-pointer">Batal</button><button type="submit" class="px-5 py-2 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer">Simpan Arsip</button></div>',
      '    </form>',
      '  </div>',
      '</div>'
    ].join('');

    const close = function () { root.innerHTML = ''; };
    document.getElementById('close-arsip').onclick = close;
    document.getElementById('cancel-arsip').onclick = close;
    document.getElementById('form-arsip').onsubmit = async function (e) {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(e.target).entries());
      const r = await API.call('saveArsip', payload);
      if (r && r.success) { AppUI.toast(r.message, 'success'); close(); onDone(); }
      else AppUI.toast((r && r.message) || 'Gagal menyimpan arsip.', 'error');
    };
  }

  window.PagesOps = {
    renderSuratMasuk: renderSuratMasuk,
    renderSuratKeluar: renderSuratKeluar,
    renderKontrak: renderKontrak,
    renderBeritaAcara: renderBeritaAcara,
    renderArsip: renderArsip
  };
})();
// ============================================================================
// pages-ops.js — Modul Operasional (Surat Masuk, Surat Keluar + Doc Engine,
// Kontrak, Berita Acara, & Arsip Surat Penting) sesuai desain Stitch.
// ============================================================================

(function () {
  // --------------------------------------------------------------------------
  // W-06, W-07, W-08: SURAT MASUK (List, Catat Baru, Detail, Disposisi, Thermal)
  // --------------------------------------------------------------------------
  function renderSuratMasuk(container, query) {
    if (query && query.get('new') === '1') {
      renderSuratMasukForm(container);
      return;
    }
    if (query && query.get('detail')) {
      renderSuratMasukDetail(container, query.get('detail'));
      return;
    }

    let filterQ = '';
    let filterSifat = '';
    let filterStatus = '';
    let listData = [];

    const draw = function () {
      const filtered = listData.filter(function (r) {
        const hay = (r.nomorAgenda + ' ' + r.asal + ' ' + r.perihal + ' ' + r.nomorSuratAsal).toLowerCase();
        if (filterQ && hay.indexOf(filterQ.toLowerCase()) === -1) return false;
        if (filterSifat && r.sifat !== filterSifat) return false;
        if (filterStatus && r.status !== filterStatus) return false;
        return true;
      });

      container.innerHTML = [
        '<div class="space-y-6">',
        '  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">',
        '    <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Surat Masuk</h1><p class="text-body-sm text-on-surface-variant">Daftar Surat Masuk & Disposisi Digital</p></div>',
        '    <button id="btn-new-sm" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary transition-all cursor-pointer"><span class="material-symbols-outlined text-[18px]">add</span><span>+ Catat Surat Masuk</span></button>',
        '  </div>',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant p-4 flex flex-col lg:flex-row gap-3">',
        '    <div class="relative flex-1">',
        '      <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">search</span>',
        '      <input id="sm-search" value="' + AppUI.esc(filterQ) + '" placeholder="Cari No. Agenda, Asal/Pengirim, atau Perihal..." class="w-full h-10 pl-9 pr-4 rounded-lg bg-background border border-outline-variant text-body-sm text-on-surface focus:outline-none focus:border-primary" />',
        '    </div>',
        '    <select id="sm-sifat" class="h-10 px-3 rounded-lg bg-background border border-outline-variant text-body-sm text-on-surface">',
        '      <option value="">Semua Sifat</option><option value="Biasa" ' + (filterSifat === 'Biasa' ? 'selected' : '') + '>Biasa</option><option value="Penting" ' + (filterSifat === 'Penting' ? 'selected' : '') + '>Penting</option><option value="Segera" ' + (filterSifat === 'Segera' ? 'selected' : '') + '>Segera</option><option value="Rahasia" ' + (filterSifat === 'Rahasia' ? 'selected' : '') + '>Rahasia</option>',
        '    </select>',
        '    <select id="sm-status" class="h-10 px-3 rounded-lg bg-background border border-outline-variant text-body-sm text-on-surface">',
        '      <option value="">Semua Status</option><option value="DICATAT" ' + (filterStatus === 'DICATAT' ? 'selected' : '') + '>DICATAT</option><option value="DIDISPOSISI" ' + (filterStatus === 'DIDISPOSISI' ? 'selected' : '') + '>DIDISPOSISI</option><option value="SELESAI" ' + (filterStatus === 'SELESAI' ? 'selected' : '') + '>SELESAI</option>',
        '    </select>',
        '  </div>',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant overflow-hidden">',
        '    <div class="overflow-x-auto">',
        '      <table class="w-full text-left border-collapse">',
        '        <thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant">',
        '          <th class="py-3.5 px-5">No. Agenda</th><th class="py-3.5 px-4">Tanggal Terima</th><th class="py-3.5 px-4">Asal / Pengirim</th><th class="py-3.5 px-4">Perihal</th><th class="py-3.5 px-4">Sifat</th><th class="py-3.5 px-4">Status</th><th class="py-3.5 px-5 text-right">Aksi</th>',
        '        </tr></thead>',
        '        <tbody class="divide-y divide-outline-variant/60 text-body-sm">' + (filtered.length ? filtered.map(function (r) {
          return [
            '<tr class="hover:bg-primary/5 transition-colors">',
            '  <td class="py-3.5 px-5 font-mono-doc text-primary whitespace-nowrap"><a href="#/surat-masuk?detail=' + encodeURIComponent(r.id) + '" class="hover:underline">' + AppUI.esc(r.nomorAgenda) + '</a></td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant whitespace-nowrap">' + AppUI.fmtDate(r.tanggalTerima) + '</td>',
            '  <td class="py-3.5 px-4 text-on-surface font-medium">' + AppUI.esc(r.asal) + '</td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant max-w-xs truncate">' + AppUI.esc(r.perihal) + '</td>',
            '  <td class="py-3.5 px-4">' + AppUI.sifatBadge(r.sifat) + '</td>',
            '  <td class="py-3.5 px-4">' + AppUI.statusBadge(r.status) + '</td>',
            '  <td class="py-3.5 px-5 text-right whitespace-nowrap">',
            '    <button data-sm-print="' + AppUI.esc(r.id) + '" title="Cetak Resi Tanda Terima" class="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-high cursor-pointer"><span class="material-symbols-outlined text-[18px]">receipt_long</span></button>',
            '    <a href="#/surat-masuk?detail=' + encodeURIComponent(r.id) + '" title="Detail & Disposisi" class="inline-flex p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-high"><span class="material-symbols-outlined text-[18px]">visibility</span></a>',
            '  </td>',
            '</tr>'
          ].join('');
        }).join('') : '<tr><td colspan="7" class="py-10 text-center text-on-surface-variant">Belum ada data surat masuk yang cocok.</td></tr>') + '</tbody>',
        '      </table>',
        '    </div>',
        '    <div class="px-5 py-3 border-t border-outline-variant text-body-sm text-on-surface-variant">Menampilkan ' + filtered.length + ' dari ' + listData.length + ' surat masuk</div>',
        '  </div>',
        '</div>'
      ].join('');

      document.getElementById('btn-new-sm').onclick = function () { window.location.hash = '#/surat-masuk?new=1'; };
      document.getElementById('sm-search').oninput = function (e) { filterQ = e.target.value; draw(); };
      document.getElementById('sm-sifat').onchange = function (e) { filterSifat = e.target.value; draw(); };
      document.getElementById('sm-status').onchange = function (e) { filterStatus = e.target.value; draw(); };
      container.querySelectorAll('[data-sm-print]').forEach(function (btn) {
        btn.onclick = function () {
          const item = listData.find(function (x) { return x.id === btn.getAttribute('data-sm-print'); });
          const boot = API.getCached('boot', 3600000) || {};
          if (item && window.StrukUI) {
            StrukUI.pratinjau({
              jenis: 'TANDA_TERIMA_SURAT',
              data: StrukUI.mapSuratMasuk(item, boot.perusahaan),
              nomor: item.nomorAgenda
            });
          }
        };
      });
    };

    API.swr('surat_masuk_list', function () { return API.call('getSuratMasukList', {}); }, function (data) {
      listData = Array.isArray(data) ? data : [];
      draw();
    }, 300000);
  }

  function renderSuratMasukForm(container) {
    const today = new Date().toISOString().slice(0, 10);
    container.innerHTML = [
      '<div class="max-w-4xl mx-auto space-y-6">',
      '  <div class="flex items-center justify-between">',
      '    <div><div class="text-label-md text-on-surface-variant mb-1"><a href="#/surat-masuk" class="hover:text-primary">Surat Masuk</a> / Catat Surat Baru</div><h1 class="text-headline-md text-on-surface font-bold">Catat Surat Masuk Baru</h1></div>',
      '    <span class="px-3 py-1 rounded-full bg-tertiary/15 border border-tertiary/30 text-tertiary text-label-sm">Tahun Buku: ' + new Date().getFullYear() + '</span>',
      '  </div>',
      '  <form id="form-surat-masuk" class="space-y-5">',
      '    <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
      '      <h2 class="text-title-md text-on-surface font-semibold flex items-center gap-2"><span class="w-6 h-6 rounded-md bg-primary/20 text-primary text-xs font-bold flex items-center justify-center">1</span> Informasi Dasar</h2>',
      '      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">No. Agenda (Otomatis)</label><input type="text" readonly value="SM-XXX/XII/2026 (Otomatis Server)" class="w-full h-11 px-4 rounded-lg bg-surface-container-low border border-outline-variant font-mono-doc text-primary" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Nomor Surat Asal *</label><input name="nomorSuratAsal" required placeholder="Contoh: 045/DISKOP-UMKM/XII/2026" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface focus:border-primary" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Tanggal Terima *</label><input name="tanggalTerima" type="date" value="' + today + '" required class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface focus:border-primary" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Tanggal Surat Asal *</label><input name="tanggalSurat" type="date" value="' + today + '" required class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface focus:border-primary" /></div>',
      '        <div class="md:col-span-2"><label class="block text-label-md text-on-surface-variant mb-1.5">Asal / Instansi Pengirim *</label><input name="asal" required placeholder="Ketik nama instansi, dinas, atau mitra UMKM..." class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface focus:border-primary" /></div>',
      '      </div>',
      '    </div>',
      '    <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
      '      <h2 class="text-title-md text-on-surface font-semibold flex items-center gap-2"><span class="w-6 h-6 rounded-md bg-primary/20 text-primary text-xs font-bold flex items-center justify-center">2</span> Detail & Sifat Surat</h2>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1.5">Perihal Surat *</label><input name="perihal" required placeholder="Contoh: Undangan Sosialisasi Sertifikasi Halal UMKM 2026" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface focus:border-primary" /></div>',
      '      <div>',
      '        <label class="block text-label-md text-on-surface-variant mb-2">Sifat Surat *</label>',
      '        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">',
      ['Biasa', 'Penting', 'Segera', 'Rahasia'].map(function (s, idx) {
        return '<label class="flex items-center gap-2.5 p-3 rounded-lg border border-outline-variant bg-background cursor-pointer hover:border-primary"><input type="radio" name="sifat" value="' + s + '" ' + (idx === 0 ? 'checked' : '') + ' class="text-primary-container focus:ring-primary" /><span class="text-body-sm text-on-surface font-medium">' + s + '</span></label>';
      }).join(''),
      '        </div>',
      '      </div>',
      '    </div>',
      '    <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
      '      <h2 class="text-title-md text-on-surface font-semibold flex items-center gap-2"><span class="w-6 h-6 rounded-md bg-primary/20 text-primary text-xs font-bold flex items-center justify-center">3</span> Disposisi Awal & Pindaian</h2>',
      '      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Tujuan Disposisi</label><select name="tujuanDisposisi" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface"><option value="">-- Belum Didisposisi --</option><option>Direktur Operasional</option><option>Kepala Divisi Keuangan</option><option>Manajer Legal & Kepatuhan</option><option>Bagian Pengadaan & Logistik</option></select></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Unggah Scan Surat (PDF/JPG maks 5MB)</label><input id="sm-file" type="file" accept=".pdf,image/*" class="w-full text-body-sm text-on-surface-variant file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-primary-container/20 file:text-primary" /></div>',
      '      </div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1.5">Catatan Disposisi</label><textarea name="catatanDisposisi" rows="3" placeholder="Tuliskan instruksi atau catatan singkat untuk penerima disposisi..." class="w-full p-3 rounded-lg bg-background border border-outline-variant text-on-surface focus:border-primary"></textarea></div>',
      '    </div>',
      '    <div class="flex items-center justify-end gap-3">',
      '      <a href="#/surat-masuk" class="px-5 py-2.5 rounded-lg border border-outline-variant text-on-surface hover:border-primary">Batal</a>',
      '      <button type="submit" id="btn-save-sm" class="px-6 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer">Simpan & Catat</button>',
      '    </div>',
      '  </form>',
      '</div>'
    ].join('');

    document.getElementById('form-surat-masuk').onsubmit = async function (e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const payload = Object.fromEntries(fd.entries());
      const fileInput = document.getElementById('sm-file');
      if (fileInput && fileInput.files && fileInput.files[0]) {
        const f = fileInput.files[0];
        if (f.size > 5 * 1024 * 1024) { AppUI.toast('Ukuran file maksimal 5 MB.', 'error'); return; }
        payload.fileBase64 = await AppUI.fileToBase64(f);
        payload.fileName = f.name;
        payload.fileMime = f.type;
      }
      const btn = document.getElementById('btn-save-sm');
      btn.disabled = true;
      btn.textContent = 'Menyimpan...';
      const res = await API.call('saveSuratMasuk', payload);
      if (res && res.success) {
        AppUI.toast(res.message, 'success');
        window.location.hash = '#/surat-masuk';
      } else {
        AppUI.toast((res && res.message) || 'Gagal mencatat surat masuk.', 'error');
        btn.disabled = false;
        btn.textContent = 'Simpan & Catat';
      }
    };
  }

  async function renderSuratMasukDetail(container, id) {
    const res = await API.call('getSuratMasukList', {});
    const item = (res.data || []).find(function (x) { return x.id === id; });
    if (!item) {
      container.innerHTML = '<div class="p-8 text-center text-on-surface-variant">Surat masuk tidak ditemukan. <a href="#/surat-masuk" class="text-primary underline">Kembali</a></div>';
      return;
    }

    container.innerHTML = [
      '<div class="space-y-6">',
      '  <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">',
      '    <div>',
      '      <div class="text-label-md text-on-surface-variant mb-1"><a href="#/surat-masuk" class="hover:text-primary">Surat Masuk</a> / Detail / <span class="text-primary font-mono-doc">' + AppUI.esc(item.nomorAgenda) + '</span></div>',
      '      <div class="flex flex-wrap items-center gap-2.5 mb-2">' + AppUI.statusBadge(item.status) + ' <span class="px-2.5 py-0.5 rounded bg-surface-container-high font-mono-doc text-xs text-on-surface">' + AppUI.esc(item.nomorAgenda) + '</span></div>',
      '      <h1 class="text-headline-md text-on-surface font-bold">' + AppUI.esc(item.perihal) + '</h1>',
      '    </div>',
      '    <div class="flex flex-wrap items-center gap-2 shrink-0">',
      Auth.isAdmin() ? '<button id="btn-sm-disposisi" class="px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer">Ubah Status / Disposisi</button>' : '',
      '      <button id="btn-sm-print-resi" class="px-4 py-2 rounded-lg border border-outline-variant bg-surface-container text-on-surface hover:border-primary cursor-pointer">Cetak Tanda Terima</button>',
      Auth.isAdmin() ? '<button id="btn-sm-delete" class="px-4 py-2 rounded-lg bg-error-container/40 border border-error/40 text-error hover:bg-error-container cursor-pointer">Hapus</button>' : '',
      '    </div>',
      '  </div>',
      '  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">',
      '    <div class="lg:col-span-8 space-y-5">',
      '      <div class="rounded-xl bg-surface-container border border-outline-variant p-6 grid grid-cols-1 sm:grid-cols-2 gap-5">',
      '        <div><span class="block text-label-sm text-on-surface-variant uppercase mb-1">No. Agenda</span><span class="font-mono-doc text-primary">' + AppUI.esc(item.nomorAgenda) + '</span></div>',
      '        <div><span class="block text-label-sm text-on-surface-variant uppercase mb-1">Nomor Surat Asal</span><span class="font-mono-doc text-on-surface">' + AppUI.esc(item.nomorSuratAsal) + '</span></div>',
      '        <div><span class="block text-label-sm text-on-surface-variant uppercase mb-1">Tanggal Terima</span><span class="text-body-md text-on-surface">' + AppUI.fmtDate(item.tanggalTerima) + '</span></div>',
      '        <div><span class="block text-label-sm text-on-surface-variant uppercase mb-1">Tanggal Surat</span><span class="text-body-md text-on-surface">' + AppUI.fmtDate(item.tanggalSurat) + '</span></div>',
      '        <div><span class="block text-label-sm text-on-surface-variant uppercase mb-1">Asal / Pengirim</span><span class="text-body-md text-primary font-medium">' + AppUI.esc(item.asal) + '</span></div>',
      '        <div><span class="block text-label-sm text-on-surface-variant uppercase mb-1">Sifat Surat</span>' + AppUI.sifatBadge(item.sifat) + '</div>',
      '      </div>',
      '      <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-3">',
      '        <h2 class="text-title-md text-on-surface font-semibold">Disposisi Pimpinan</h2>',
      '        <div class="p-4 rounded-lg bg-surface-container-low border border-outline-variant space-y-2">',
      '          <p class="text-label-sm text-on-surface-variant uppercase">Tujuan Disposisi</p>',
      '          <p class="text-body-md text-on-surface font-semibold">' + AppUI.esc(item.tujuanDisposisi || 'Belum ditentukan') + '</p>',
      '          <p class="text-label-sm text-on-surface-variant uppercase pt-2">Catatan Disposisi</p>',
      '          <p class="text-body-sm text-on-surface-variant">' + AppUI.esc(item.catatanDisposisi || 'Tidak ada catatan.') + '</p>',
      '        </div>',
      '      </div>',
      '    </div>',
      '    <div class="lg:col-span-4 space-y-5">',
      '      <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-3">',
      '        <h2 class="text-title-md text-on-surface font-semibold">Metadata & Pindaian</h2>',
      '        <p class="text-body-sm text-on-surface-variant">Dicatat oleh: <strong class="text-on-surface">' + AppUI.esc(item.createdBy) + '</strong></p>',
      '        <p class="text-body-sm text-on-surface-variant">Waktu: <span class="font-mono-doc">' + AppUI.fmtDateTime(item.createdAt) + '</span></p>',
      item.fileScanUrl ? '<a href="' + AppUI.esc(item.fileScanUrl) + '" target="_blank" rel="noopener" class="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-container/20 border border-primary/40 text-primary text-label-md">Lihat Lampiran Scan</a>' : '<p class="text-label-md text-outline italic">Belum ada lampiran scan digital.</p>',
      '      </div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');

    document.getElementById('btn-sm-print-resi').onclick = function () {
      const boot = API.getCached('boot', 3600000) || {};
      StrukUI.pratinjau({ jenis: 'TANDA_TERIMA_SURAT', data: StrukUI.mapSuratMasuk(item, boot.perusahaan), nomor: item.nomorAgenda });
    };

    if (document.getElementById('btn-sm-disposisi')) {
      document.getElementById('btn-sm-disposisi').onclick = function () {
        openDisposisiModal(item, function () { renderSuratMasukDetail(container, id); });
      };
    }

    if (document.getElementById('btn-sm-delete')) {
      document.getElementById('btn-sm-delete').onclick = async function () {
        if (!confirm('Hapus surat masuk ' + item.nomorAgenda + '?')) return;
        const r = await API.call('deleteSuratMasuk', { id: item.id });
        if (r && r.success) { AppUI.toast(r.message, 'success'); window.location.hash = '#/surat-masuk'; }
      };
    }
  }

  function openDisposisiModal(item, onDone) {
    const root = document.getElementById('modal-root');
    root.innerHTML = [
      '<div class="fixed inset-0 z-[80] bg-surface-container-lowest/80 backdrop-blur-md flex items-center justify-center p-4">',
      '  <div class="w-full max-w-md glass-modal border border-outline-variant rounded-2xl p-6 space-y-4">',
      '    <div class="flex items-center justify-between"><h3 class="text-title-md text-on-surface font-semibold">Disposisi & Status Surat</h3><button id="close-disp" class="text-on-surface-variant hover:text-on-surface cursor-pointer"><span class="material-symbols-outlined">close</span></button></div>',
      '    <form id="form-disp" class="space-y-3">',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Status</label><select name="status" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface"><option value="DICATAT" ' + (item.status === 'DICATAT' ? 'selected' : '') + '>DICATAT</option><option value="DIDISPOSISI" ' + (item.status === 'DIDISPOSISI' ? 'selected' : '') + '>DIDISPOSISI</option><option value="SELESAI" ' + (item.status === 'SELESAI' ? 'selected' : '') + '>SELESAI</option></select></div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Tujuan Disposisi</label><input name="tujuanDisposisi" value="' + AppUI.esc(item.tujuanDisposisi) + '" required class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Catatan</label><textarea name="catatanDisposisi" rows="3" class="w-full p-3 rounded-lg bg-background border border-outline-variant text-on-surface">' + AppUI.esc(item.catatanDisposisi) + '</textarea></div>',
      '      <div class="flex justify-end gap-2 pt-2"><button type="button" id="cancel-disp" class="px-4 py-2 rounded-lg border border-outline-variant text-on-surface cursor-pointer">Batal</button><button type="submit" class="px-5 py-2 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer">Simpan Disposisi</button></div>',
      '    </form>',
      '  </div>',
      '</div>'
    ].join('');

    const close = function () { root.innerHTML = ''; };
    document.getElementById('close-disp').onclick = close;
    document.getElementById('cancel-disp').onclick = close;
    document.getElementById('form-disp').onsubmit = async function (e) {
      e.preventDefault();
      const fd = Object.fromEntries(new FormData(e.target).entries());
      fd.id = item.id;
      const r = await API.call('updateSuratMasuk', fd);
      if (r && r.success) { AppUI.toast('Disposisi diperbarui.', 'success'); close(); onDone(); }
      else AppUI.toast((r && r.message) || 'Gagal memperbarui disposisi.', 'error');
    };
  }

  // --------------------------------------------------------------------------
  // W-09, W-10, W-11: SURAT KELUAR (19 Jenis + Doc Engine + Quick Copy Nomor & QR)
  // --------------------------------------------------------------------------
  function renderSuratKeluar(container, query) {
    if (query && query.get('new') === '1') {
      renderSuratKeluarForm(container, query.get('edit'));
      return;
    }

    let filterQ = '';
    let filterJenis = '';
    let filterStatus = '';
    let listData = [];
    const boot = API.getCached('boot', 3600000) || {};
    const jenisList = (boot.jenisSurat || []).filter(function (j) { return j.aktif !== false && String(j.aktif) !== 'false'; });

    const draw = function () {
      const filtered = listData.filter(function (r) {
        const hay = (r.nomorSurat + ' ' + r.tujuan + ' ' + r.perihal + ' ' + r.kodeJenis).toLowerCase();
        if (filterQ && hay.indexOf(filterQ.toLowerCase()) === -1) return false;
        if (filterJenis && r.kodeJenis !== filterJenis) return false;
        if (filterStatus && r.status !== filterStatus) return false;
        return true;
      });

      container.innerHTML = [
        '<div class="space-y-6">',
        '  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">',
        '    <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Surat Keluar</h1><p class="text-body-sm text-on-surface-variant">Register Surat Keluar, Doc Engine 19 Jenis, & Penomoran Global</p></div>',
        Auth.isAdmin() ? [
          '<div class="flex flex-wrap items-center gap-2.5">',
          '  <button id="btn-quick-nomor" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-tertiary/15 border border-tertiary/40 text-tertiary font-semibold hover:bg-tertiary hover:text-on-tertiary transition-all cursor-pointer"><span class="material-symbols-outlined text-[18px]">qr_code_2</span><span>Ambil Nomor & Barcode Saja</span></button>',
          '  <button id="btn-new-sk" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary transition-all cursor-pointer"><span class="material-symbols-outlined text-[18px]">add</span><span>+ Buat Surat Keluar Baru</span></button>',
          '</div>'
        ].join('') : '',
        '  </div>',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant p-4 grid grid-cols-1 md:grid-cols-12 gap-3">',
        '    <div class="md:col-span-5 relative"><span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">search</span><input id="sk-search" value="' + AppUI.esc(filterQ) + '" placeholder="Cari No. Surat, Tujuan, atau Perihal..." class="w-full h-10 pl-9 pr-4 rounded-lg bg-background border border-outline-variant text-body-sm text-on-surface focus:border-primary" /></div>',
        '    <div class="md:col-span-4"><select id="sk-jenis" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-body-sm text-on-surface"><option value="">Semua Jenis Dokumen (' + jenisList.length + ')</option>' + jenisList.map(function (j) { return '<option value="' + AppUI.esc(j.kode) + '" ' + (filterJenis === j.kode ? 'selected' : '') + '>' + AppUI.esc(j.kode + ' — ' + j.nama) + '</option>'; }).join('') + '</select></div>',
        '    <div class="md:col-span-3"><select id="sk-status" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-body-sm text-on-surface"><option value="">Semua Status</option><option value="TERBIT" ' + (filterStatus === 'TERBIT' ? 'selected' : '') + '>TERBIT</option><option value="DRAF" ' + (filterStatus === 'DRAF' ? 'selected' : '') + '>DRAF</option><option value="DITARIK" ' + (filterStatus === 'DITARIK' ? 'selected' : '') + '>DITARIK</option></select></div>',
        '  </div>',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant overflow-hidden">',
        '    <div class="overflow-x-auto">',
        '      <table class="w-full text-left border-collapse">',
        '        <thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant">',
        '          <th class="py-3.5 px-5">No. Surat</th><th class="py-3.5 px-3">Jenis</th><th class="py-3.5 px-4">Tanggal Terbit</th><th class="py-3.5 px-4">Tujuan</th><th class="py-3.5 px-4">Perihal</th><th class="py-3.5 px-4">Status</th><th class="py-3.5 px-5 text-right">Aksi</th>',
        '        </tr></thead>',
        '        <tbody class="divide-y divide-outline-variant/60 text-body-sm">' + (filtered.length ? filtered.map(function (r) {
          return [
            '<tr class="hover:bg-primary/5 transition-colors">',
            '  <td class="py-3.5 px-5 font-mono-doc text-primary whitespace-nowrap">',
            '    <div class="inline-flex items-center gap-1.5">',
            '      <span>' + AppUI.esc(r.nomorSurat || '[DRAF]') + '</span>',
            r.nomorSurat ? '<button data-sk-copy="' + AppUI.esc(r.id) + '" title="Copy Nomor & Barcode" class="p-1 rounded hover:bg-primary/15 text-on-surface-variant hover:text-primary cursor-pointer"><span class="material-symbols-outlined text-[15px]">content_copy</span></button>' : '',
            '    </div>',
            '  </td>',
            '  <td class="py-3.5 px-3"><span class="px-2 py-0.5 rounded bg-primary/15 border border-primary/30 text-primary font-mono-doc text-xs">' + AppUI.esc(r.kodeJenis) + '</span></td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant whitespace-nowrap">' + AppUI.fmtDate(r.tanggalSurat) + '</td>',
            '  <td class="py-3.5 px-4 text-on-surface font-medium">' + AppUI.esc(r.tujuan) + '</td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant max-w-xs truncate">' + AppUI.esc(r.perihal) + '</td>',
            '  <td class="py-3.5 px-4">' + AppUI.statusBadge(r.status) + '</td>',
            '  <td class="py-3.5 px-5 text-right whitespace-nowrap">',
            r.nomorSurat ? '<button data-sk-copy="' + AppUI.esc(r.id) + '" title="Salin Nomor Surat & QR Barcode" class="p-1.5 rounded-lg text-on-surface-variant hover:text-tertiary hover:bg-surface-container-high cursor-pointer"><span class="material-symbols-outlined text-[18px]">qr_code_2</span></button>' : '',
            '    <button data-sk-a4="' + AppUI.esc(r.id) + '" title="Pratinjau & Cetak A4" class="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container-high cursor-pointer"><span class="material-symbols-outlined text-[18px]">print</span></button>',
            '    <button data-sk-resi="' + AppUI.esc(r.id) + '" title="Cetak Resi Thermal 58/80mm" class="p-1.5 rounded-lg text-on-surface-variant hover:text-tertiary hover:bg-surface-container-high cursor-pointer"><span class="material-symbols-outlined text-[18px]">receipt_long</span></button>',
            (Auth.isAdmin() && r.status === 'DRAF') ? '<button data-sk-edit="' + AppUI.esc(r.id) + '" title="Edit Draf" class="p-1.5 rounded-lg text-on-surface-variant hover:text-primary cursor-pointer"><span class="material-symbols-outlined text-[18px]">edit</span></button>' : '',
            (Auth.isAdmin() && r.status === 'TERBIT') ? '<button data-sk-tarik="' + AppUI.esc(r.id) + '" title="Tarik / Batalkan Surat" class="p-1.5 rounded-lg text-on-surface-variant hover:text-error cursor-pointer"><span class="material-symbols-outlined text-[18px]">cancel</span></button>' : '',
            '  </td>',
            '</tr>'
          ].join('');
        }).join('') : '<tr><td colspan="7" class="py-10 text-center text-on-surface-variant">Belum ada data surat keluar.</td></tr>') + '</tbody>',
        '      </table>',
        '    </div>',
        '    <div class="px-5 py-3 border-t border-outline-variant text-body-sm text-on-surface-variant">Menampilkan ' + filtered.length + ' dari ' + listData.length + ' surat keluar</div>',
        '  </div>',
        '</div>'
      ].join('');

      if (document.getElementById('btn-new-sk')) {
        document.getElementById('btn-new-sk').onclick = function () { window.location.hash = '#/surat-keluar?new=1'; };
      }
      if (document.getElementById('btn-quick-nomor')) {
        document.getElementById('btn-quick-nomor').onclick = function () {
          openQuickNomorBarcodeModal(boot, function () { renderSuratKeluar(container); });
        };
      }
      document.getElementById('sk-search').oninput = function (e) { filterQ = e.target.value; draw(); };
      document.getElementById('sk-jenis').onchange = function (e) { filterJenis = e.target.value; draw(); };
      document.getElementById('sk-status').onchange = function (e) { filterStatus = e.target.value; draw(); };

      container.querySelectorAll('[data-sk-copy]').forEach(function (b) {
        b.onclick = function () {
          const item = listData.find(function (x) { return x.id === b.getAttribute('data-sk-copy'); });
          if (item) openCopyNomorBarcodeResult(item);
        };
      });
      container.querySelectorAll('[data-sk-a4]').forEach(function (b) {
        b.onclick = function () {
          const item = listData.find(function (x) { return x.id === b.getAttribute('data-sk-a4'); });
          if (item) DocEngine.openA4PrintPreview(item, boot);
        };
      });
      container.querySelectorAll('[data-sk-resi]').forEach(function (b) {
        b.onclick = function () {
          const item = listData.find(function (x) { return x.id === b.getAttribute('data-sk-resi'); });
          if (item && window.StrukUI) {
            StrukUI.pratinjau({ jenis: 'RESI_SURAT_KELUAR', data: StrukUI.mapSuratKeluar(item, boot.perusahaan), nomor: item.nomorSurat || item.id });
          }
        };
      });
      container.querySelectorAll('[data-sk-edit]').forEach(function (b) {
        b.onclick = function () { window.location.hash = '#/surat-keluar?new=1&edit=' + encodeURIComponent(b.getAttribute('data-sk-edit')); };
      });
      container.querySelectorAll('[data-sk-tarik]').forEach(function (b) {
        b.onclick = function () {
          const item = listData.find(function (x) { return x.id === b.getAttribute('data-sk-tarik'); });
          if (item) openTarikSuratModal(item, function () { renderSuratKeluar(container); });
        };
      });
    };

    API.swr('surat_keluar_list', function () { return API.call('getSuratKeluarList', {}); }, function (data) {
      listData = Array.isArray(data) ? data : [];
      draw();
    }, 300000);
  }

  /**
   * Modal Ambil Nomor Surat & Barcode Saja (Tanpa Membuat Isi Surat Online)
   */
  function openQuickNomorBarcodeModal(boot, onDone) {
    const root = document.getElementById('modal-root');
    const jenisList = (boot.jenisSurat || []).filter(function (j) { return j.aktif !== false && String(j.aktif) !== 'false'; });
    const pejabatList = (boot.pejabat || []).filter(function (p) { return p.aktif !== false; });

    root.innerHTML = [
      '<div class="fixed inset-0 z-[80] bg-surface-container-lowest/80 backdrop-blur-md flex items-center justify-center p-4">',
      '  <div class="w-full max-w-md glass-modal border border-outline-variant rounded-2xl p-6 space-y-4 shadow-2xl">',
      '    <div class="flex items-center justify-between pb-3 border-b border-outline-variant/60">',
      '      <div class="flex items-center gap-2"><span class="material-symbols-outlined text-tertiary">qr_code_2</span><h3 class="text-title-md text-on-surface font-semibold">Ambil Nomor & Barcode Saja</h3></div>',
      '      <button id="close-qn" class="text-on-surface-variant hover:text-on-surface cursor-pointer"><span class="material-symbols-outlined">close</span></button>',
      '    </div>',
      '    <p class="text-body-sm text-on-surface-variant">Buat nomor surat resmi & QR verifikasi tanpa perlu menulis naskah surat online (untuk surat yang diketik di Word/offline).</p>',
      '    <form id="form-quick-nomor" class="space-y-3">',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Jenis Surat *</label><select name="kodeJenis" required class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface text-body-sm">' + jenisList.map(function (j) { return '<option value="' + AppUI.esc(j.kode) + '">' + AppUI.esc(j.kode + ' — ' + j.nama) + '</option>'; }).join('') + '</select></div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Tujuan / Instansi *</label><input name="tujuan" required placeholder="Contoh: PT. Mitra Jaya / Umum" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface text-body-sm" /></div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Perihal Singkat *</label><input name="perihal" required placeholder="Contoh: Penawaran Harga Material" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface text-body-sm" /></div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Pejabat Penandatangan *</label><select name="pejabatId" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface text-body-sm">' + pejabatList.map(function (p) { return '<option value="' + AppUI.esc(p.id) + '">' + AppUI.esc(p.nama + ' — ' + p.jabatan) + '</option>'; }).join('') + '</select></div>',
      '      <div class="flex justify-end gap-2 pt-3">',
      '        <button type="button" id="cancel-qn" class="px-4 py-2 rounded-lg border border-outline-variant text-on-surface text-body-sm cursor-pointer">Batal</button>',
      '        <button type="submit" id="submit-qn" class="px-5 py-2 rounded-lg bg-primary-container text-on-primary font-semibold text-body-sm hover:bg-primary cursor-pointer">Terbitkan Nomor & QR</button>',
      '      </div>',
      '    </form>',
      '  </div>',
      '</div>'
    ].join('');

    const close = function () { root.innerHTML = ''; };
    document.getElementById('close-qn').onclick = close;
    document.getElementById('cancel-qn').onclick = close;

    document.getElementById('form-quick-nomor').onsubmit = async function (e) {
      e.preventDefault();
      const btn = document.getElementById('submit-qn');
      btn.disabled = true;
      btn.textContent = 'Memproses...';

      const payload = Object.fromEntries(new FormData(e.target).entries());
      payload.lampiran = '-';
      payload.isi = '[Reservasi Nomor Surat & QR Barcode — Dokumen dibuat secara offline]';
      payload.rahasia = false;
      payload.mode = 'TERBIT';

      const r = await API.call('saveSuratKeluar', payload);
      if (r && r.success && r.data) {
        AppUI.toast('Nomor surat & barcode siap disalin!', 'success');
        if (onDone) onDone();
        openCopyNomorBarcodeResult(r.data);
      } else {
        AppUI.toast((r && r.message) || 'Gagal menerbitkan nomor surat.', 'error');
        btn.disabled = false;
        btn.textContent = 'Terbitkan Nomor & QR';
      }
    };
  }

  /**
   * Modal Hasil Nomor Surat & Barcode Siap Copy (Teks Nomor + Gambar PNG Barcode)
   */
  function openCopyNomorBarcodeResult(item) {
    const root = document.getElementById('modal-root');
    const kode = item.kodeVerifikasi || item.id || '';
    const verifyUrl = window.location.origin + window.location.pathname + '?v=' + encodeURIComponent(kode);
    const qrSvg = window.DocEngine ? DocEngine.renderQrSvg(verifyUrl, 160) : '';

    root.innerHTML = [
      '<div class="fixed inset-0 z-[80] bg-surface-container-lowest/80 backdrop-blur-md flex items-center justify-center p-4">',
      '  <div class="w-full max-w-md glass-modal border border-primary/40 rounded-2xl p-6 space-y-5 shadow-2xl">',
      '    <div class="flex items-center justify-between pb-3 border-b border-outline-variant/60">',
      '      <div class="flex items-center gap-2"><span class="material-symbols-outlined text-tertiary">verified</span><h3 class="text-title-md text-on-surface font-semibold">Nomor & Barcode Siap Copy</h3></div>',
      '      <button id="close-copy-res" class="text-on-surface-variant hover:text-on-surface cursor-pointer"><span class="material-symbols-outlined">close</span></button>',
      '    </div>',

      '    <div class="p-4 rounded-xl bg-surface-container-lowest border border-primary/35 text-center space-y-2.5">',
      '      <span class="block text-label-sm text-tertiary uppercase tracking-wider">Nomor Surat Keluar</span>',
      '      <div class="font-mono-doc text-lg font-bold text-primary select-all">' + AppUI.esc(item.nomorSurat || '-') + '</div>',
      '      <button type="button" id="btn-copy-nomor-only" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary-container text-on-primary font-semibold text-xs hover:bg-primary cursor-pointer">',
      '        <span class="material-symbols-outlined text-[16px]">content_copy</span><span>Copy Nomor Surat</span>',
      '      </button>',
      '    </div>',

      '    <div class="p-4 rounded-xl bg-surface-container-low border border-outline-variant flex flex-col items-center space-y-3">',
      '      <div id="qr-svg-holder" class="p-3 rounded-xl bg-white shadow-md">' + qrSvg + '</div>',
      '      <span class="font-mono-doc text-xs text-on-surface-variant">Kode Verifikasi: ' + AppUI.esc(kode) + '</span>',
      '      <div class="flex flex-wrap items-center justify-center gap-2">',
      '        <button type="button" id="btn-copy-qr-img" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-tertiary text-on-tertiary font-semibold text-xs hover:brightness-110 cursor-pointer">',
      '          <span class="material-symbols-outlined text-[16px]">image</span><span>Copy Barcode (Paste ke Word)</span>',
      '        </button>',
      '        <button type="button" id="btn-dl-qr-png" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container-high border border-outline-variant text-on-surface text-xs hover:border-primary cursor-pointer">',
      '          <span class="material-symbols-outlined text-[16px]">download</span><span>PNG</span>',
      '        </button>',
      '      </div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');

    document.getElementById('close-copy-res').onclick = function () { root.innerHTML = ''; };

    document.getElementById('btn-copy-nomor-only').onclick = async function () {
      await navigator.clipboard.writeText(item.nomorSurat || '');
      AppUI.toast('Nomor surat berhasil disalin ke clipboard!', 'success');
    };

    const svgToPngBlob = function () {
      return new Promise(function (resolve, reject) {
        const svgEl = document.querySelector('#qr-svg-holder svg');
        if (!svgEl) return reject(new Error('QR tidak ditemukan'));
        const xml = new XMLSerializer().serializeToString(svgEl);
        const svg64 = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(xml)));
        const img = new Image();
        img.onload = function () {
          const canvas = document.createElement('canvas');
          canvas.width = 240;
          canvas.height = 240;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, 240, 240);
          ctx.drawImage(img, 16, 16, 208, 208);
          canvas.toBlob(function (blob) { resolve(blob); }, 'image/png');
        };
        img.onerror = reject;
        img.src = svg64;
      });
    };

    document.getElementById('btn-copy-qr-img').onclick = async function () {
      try {
        const blob = await svgToPngBlob();
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        AppUI.toast('Gambar barcode disalin! Tekan Ctrl+V di dokumen Word Anda.', 'success');
      } catch (err) {
        AppUI.toast('Browser membatasi salin gambar otomatis. Gunakan tombol PNG.', 'info');
      }
    };

    document.getElementById('btn-dl-qr-png').onclick = async function () {
      const blob = await svgToPngBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'QR_' + String(item.nomorSurat || kode).replace(/[^\w\-]+/g, '_') + '.png';
      a.click();
      URL.revokeObjectURL(url);
    };
  }

  /**
   * Form Buat Surat Keluar + Doc Engine Template Scanner & Dynamic Form Builder
   */
  async function renderSuratKeluarForm(container, editId) {
    const boot = API.getCached('boot', 3600000) || {};
    const jenisList = (boot.jenisSurat || []).filter(function (j) { return j.aktif !== false && String(j.aktif) !== 'false'; });
    const pejabatList = (boot.pejabat || []).filter(function (p) { return p.aktif !== false; });
    const templates = (boot.docEngine && boot.docEngine.templates) || [];

    let editDoc = null;
    if (editId) {
      const resList = await API.call('getSuratKeluarList', {});
      editDoc = (resList.data || []).find(function (x) { return x.id === editId; }) || null;
    }

    container.innerHTML = [
      '<div class="max-w-5xl mx-auto space-y-6">',
      '  <div class="flex items-center justify-between">',
      '    <div><div class="text-label-md text-on-surface-variant mb-1"><a href="#/surat-keluar" class="hover:text-primary">Surat Keluar</a> / ' + (editDoc ? 'Edit Draf' : 'Buat Surat Baru (Doc Engine)') + '</div><h1 class="text-headline-md text-on-surface font-bold">Penerbitan Surat Keluar & Doc Engine</h1></div>',
      '    <span class="px-3 py-1 rounded-full bg-primary/15 border border-primary/30 text-primary text-label-sm">Nomor Global Otomatis</span>',
      '  </div>',
      '  <form id="form-surat-keluar" class="space-y-5">',
      '    <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
      '      <h2 class="text-title-md text-on-surface font-semibold">1. Klasifikasi Dokumen & Template Doc Engine</h2>',
      '      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Jenis Surat (19 Jenis) *</label><select id="sk-kode-jenis" name="kodeJenis" class="w-full h-11 px-3 rounded-lg bg-background border border-outline-variant text-on-surface">' + jenisList.map(function (j) { return '<option value="' + AppUI.esc(j.kode) + '" ' + ((editDoc && editDoc.kodeJenis === j.kode) ? 'selected' : '') + '>' + AppUI.esc(j.kode + ' — ' + j.nama) + '</option>'; }).join('') + '</select></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Template Doc Engine (Auto-Scan {{...}})</label><select id="sk-de-template" class="w-full h-11 px-3 rounded-lg bg-background border border-outline-variant text-on-surface"><option value="">-- Tulis Naskah Bebas --</option>' + templates.map(function (t) { return '<option value="' + AppUI.esc(t.id) + '">' + AppUI.esc(t.kode + ' — ' + t.nama) + '</option>'; }).join('') + '</select></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Tujuan / Mitra Penerima *</label><input id="sk-tujuan" name="tujuan" required value="' + AppUI.esc(editDoc ? editDoc.tujuan : '') + '" placeholder="Contoh: PT. Solusi Teknologi Nusantara" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Pejabat Penandatangan *</label><select name="pejabatId" class="w-full h-11 px-3 rounded-lg bg-background border border-outline-variant text-on-surface">' + pejabatList.map(function (p) { return '<option value="' + AppUI.esc(p.id) + '" ' + ((editDoc && editDoc.pejabatId === p.id) ? 'selected' : '') + '>' + AppUI.esc(p.nama + ' — ' + p.jabatan) + '</option>'; }).join('') + '</select></div>',
      '        <div class="md:col-span-2"><label class="block text-label-md text-on-surface-variant mb-1.5">Perihal Surat *</label><input id="sk-perihal" name="perihal" required value="' + AppUI.esc(editDoc ? editDoc.perihal : '') + '" placeholder="Contoh: Penawaran Pengadaan Perangkat IT" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Lampiran</label><input name="lampiran" value="' + AppUI.esc(editDoc ? editDoc.lampiran : '1 (Satu) Berkas') + '" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div class="flex items-end pb-2"><label class="inline-flex items-center gap-2 text-body-sm text-on-surface-variant cursor-pointer"><input type="checkbox" name="rahasia" class="rounded border-outline-variant bg-background text-primary-container" /><span>Sembunyikan Perihal di Halaman Verifikasi QR ([RAHASIA])</span></label></div>',
      '      </div>',
      '    </div>',
      '    <div id="de-dynamic-fields-box" class="hidden rounded-xl bg-surface-container border border-primary/40 p-6 space-y-4"></div>',
      '    <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-3">',
      '      <div class="flex items-center justify-between"><h2 class="text-title-md text-on-surface font-semibold">2. Isi Naskah Surat</h2><button type="button" id="btn-apply-de" class="hidden text-label-md text-primary hover:underline cursor-pointer">Terapkan Nilai Form ke Naskah</button></div>',
      '      <textarea id="sk-isi" name="isi" rows="9" required placeholder="Tuliskan isi surat resmi..." class="w-full p-4 rounded-lg bg-background border border-outline-variant text-on-surface text-body-md leading-relaxed focus:border-primary">' + AppUI.esc(editDoc ? editDoc.isi : '') + '</textarea>',
      '    </div>',
      '    <div class="flex flex-wrap items-center justify-between gap-3">',
      '      <a href="#/surat-keluar" class="px-5 py-2.5 rounded-lg border border-outline-variant text-on-surface hover:border-primary">Batal</a>',
      '      <div class="flex items-center gap-3">',
      '        <button type="button" id="btn-save-sk-draf" class="px-5 py-2.5 rounded-lg border border-outline-variant bg-surface-container text-on-surface hover:border-primary cursor-pointer">Simpan Draf</button>',
      '        <button type="button" id="btn-publish-sk" class="px-6 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer">Terbitkan & Cetak</button>',
      '      </div>',
      '    </div>',
      '  </form>',
      '</div>'
    ].join('');

    const tplSelect = document.getElementById('sk-de-template');
    const dynBox = document.getElementById('de-dynamic-fields-box');
    const isiEl = document.getElementById('sk-isi');
    const btnApply = document.getElementById('btn-apply-de');

    const loadTemplateFields = function (tplId) {
      const tpl = templates.find(function (t) { return t.id === tplId; });
      if (!tpl) {
        dynBox.classList.add('hidden');
        btnApply.classList.add('hidden');
        return;
      }
      const scan = DocEngine.scanText(tpl.isiTemplate || '');
      const customFields = scan.bidang.filter(function (b) { return b.key !== 'ISI'; });
      dynBox.classList.remove('hidden');
      btnApply.classList.remove('hidden');
      dynBox.innerHTML = [
        '<div class="flex items-center justify-between"><h3 class="text-title-md text-primary font-semibold flex items-center gap-2"><span class="material-symbols-outlined">auto_awesome</span> Form Dinamis Doc Engine (' + AppUI.esc(tpl.nama) + ')</h3><span class="text-label-sm text-on-surface-variant">' + scan.bidang.length + ' placeholder terdeteksi</span></div>',
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' + (customFields.length ? customFields.map(function (f) {
          return '<div><label class="block text-label-md text-on-surface-variant mb-1">' + AppUI.esc(f.label) + (f.modifier ? ' <span class="text-[10px] font-mono text-primary">|' + AppUI.esc(f.modifier) + '</span>' : '') + '</label><input data-de-key="' + AppUI.esc(f.key) + '" type="' + (f.tipe === 'number' ? 'number' : (f.tipe === 'date' ? 'date' : 'text')) + '" class="de-dyn-input w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface text-body-sm" /></div>';
        }).join('') : '<p class="text-body-sm text-on-surface-variant">Template ini menggunakan placeholder standar surat.</p>') + '</div>'
      ].join('');

      const rebuildIsi = function () {
        const comp = boot.perusahaan || {};
        const kamus = {
          INSTITUSI_NAMA: comp.namaLengkap || 'PT. Karya Mandiri Sejahtera',
          TUJUAN: document.getElementById('sk-tujuan').value || '[Tujuan]',
          PERIHAL: document.getElementById('sk-perihal').value || '[Perihal]',
          TANGGAL: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }),
          NOMOR: '[OTOMATIS SAAT TERBIT]',
          ISI: isiEl.dataset.rawIsi || 'Detail pelaksanaan dan rincian item pengadaan terlampir.'
        };
        dynBox.querySelectorAll('.de-dyn-input').forEach(function (inp) {
          kamus[inp.getAttribute('data-de-key')] = inp.value;
        });
        isiEl.value = DocEngine.renderText(tpl.isiTemplate, kamus);
      };
      btnApply.onclick = rebuildIsi;
      rebuildIsi();
    };

    tplSelect.onchange = function () { loadTemplateFields(tplSelect.value); };
    document.getElementById('sk-kode-jenis').onchange = function (e) {
      const match = templates.find(function (t) { return t.kode === e.target.value; });
      if (match) { tplSelect.value = match.id; loadTemplateFields(match.id); }
    };

    const submitSk = async function (mode) {
      const form = document.getElementById('form-surat-keluar');
      if (!form.reportValidity()) return;
      const fd = new FormData(form);
      const payload = Object.fromEntries(fd.entries());
      payload.rahasia = form.querySelector('[name="rahasia"]').checked;
      payload.mode = mode;
      if (editDoc) payload.id = editDoc.id;

      const res = await API.call('saveSuratKeluar', payload);
      if (res && res.success) {
        AppUI.toast(res.message, 'success');
        if (mode === 'TERBIT' && res.data) {
          DocEngine.openA4PrintPreview(res.data, boot);
        }
        window.location.hash = '#/surat-keluar';
      } else {
        AppUI.toast((res && res.message) || 'Gagal menyimpan surat keluar.', 'error');
      }
    };

    document.getElementById('btn-save-sk-draf').onclick = function () { submitSk('DRAF'); };
    document.getElementById('btn-publish-sk').onclick = function () { submitSk('TERBIT'); };
  }

  function openTarikSuratModal(item, onDone) {
    const root = document.getElementById('modal-root');
    root.innerHTML = [
      '<div class="fixed inset-0 z-[80] bg-surface-container-lowest/80 backdrop-blur-md flex items-center justify-center p-4">',
      '  <div class="w-full max-w-md glass-modal border border-error/40 rounded-2xl p-6 space-y-4">',
      '    <div class="flex items-center gap-3 text-error"><span class="material-symbols-outlined text-3xl">warning</span><div><h3 class="text-title-md font-bold">Tarik / Batalkan Surat Resmi</h3><p class="text-xs font-mono-doc">' + AppUI.esc(item.nomorSurat) + '</p></div></div>',
      '    <p class="text-body-sm text-on-surface-variant">Nomor surat tidak dihapus demi menjaga integritas urutan global, namun status akan berubah menjadi <strong class="text-error">DITARIK</strong> pada verifikasi QR publik.</p>',
      '    <form id="form-tarik" class="space-y-3">',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Alasan Penarikan (min. 10 karakter) *</label><textarea id="alasan-tarik" required minlength="10" rows="3" placeholder="Jelaskan alasan pembatalan surat..." class="w-full p-3 rounded-lg bg-background border border-outline-variant text-on-surface"></textarea></div>',
      '      <div class="flex justify-end gap-2"><button type="button" id="cancel-tarik" class="px-4 py-2 rounded-lg border border-outline-variant text-on-surface cursor-pointer">Batal</button><button type="submit" class="px-5 py-2 rounded-lg bg-error text-on-error font-semibold cursor-pointer">Konfirmasi Tarik Surat</button></div>',
      '    </form>',
      '  </div>',
      '</div>'
    ].join('');

    document.getElementById('cancel-tarik').onclick = function () { root.innerHTML = ''; };
    document.getElementById('form-tarik').onsubmit = async function (e) {
      e.preventDefault();
      const alasan = document.getElementById('alasan-tarik').value.trim();
      const r = await API.call('tarikSuratKeluar', { id: item.id, alasanTarik: alasan });
      if (r && r.success) { AppUI.toast(r.message, 'success'); root.innerHTML = ''; onDone(); }
      else AppUI.toast((r && r.message) || 'Gagal menarik surat.', 'error');
    };
  }

  // --------------------------------------------------------------------------
  // W-12, W-13: KONTRAK (PO, SPK, KTR, ADD)
  // --------------------------------------------------------------------------
  function renderKontrak(container, query) {
    if (query && query.get('new') === '1') {
      renderKontrakForm(container);
      return;
    }

    let listData = [];
    let filterQ = '';
    const boot = API.getCached('boot', 3600000) || {};

    const draw = function () {
      const filtered = listData.filter(function (k) {
        const hay = (k.nomorKontrak + ' ' + k.pihakKedua + ' ' + k.kodeJenis).toLowerCase();
        return !filterQ || hay.indexOf(filterQ.toLowerCase()) > -1;
      });
      const totalNilai = listData.filter(function (k) { return k.statusDinamis !== 'BERAKHIR'; }).reduce(function (a, b) { return a + (Number(b.nilaiKontrak) || 0); }, 0);
      const aktifCount = listData.filter(function (k) { return k.statusDinamis === 'AKTIF' || k.statusDinamis === 'AKAN BERAKHIR'; }).length;
      const expSoonCount = listData.filter(function (k) { return k.statusDinamis === 'AKAN BERAKHIR'; }).length;

      container.innerHTML = [
        '<div class="space-y-6">',
        '  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">',
        '    <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Kontrak & Perjanjian</h1><p class="text-body-sm text-on-surface-variant">Manajemen PO, SPK, Kontrak, dan Addendum</p></div>',
        Auth.isAdmin() ? '<button id="btn-new-ktr" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer"><span class="material-symbols-outlined text-[18px]">add</span><span>+ Buat Kontrak Baru</span></button>' : '',
        '  </div>',
        '  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">',
        '    <div class="rounded-xl bg-surface-container border border-outline-variant p-5"><span class="text-label-sm text-on-surface-variant uppercase">Total Nilai Kontrak Aktif</span><div class="text-2xl font-bold text-on-surface mt-1 tabular-nums">Rp ' + totalNilai.toLocaleString('id-ID') + '</div></div>',
        '    <div class="rounded-xl bg-surface-container border border-outline-variant p-5"><span class="text-label-sm text-on-surface-variant uppercase">Kontrak Aktif</span><div class="text-2xl font-bold text-tertiary mt-1 tabular-nums">' + aktifCount + ' Dokumen</div></div>',
        '    <div class="rounded-xl bg-surface-container border border-outline-variant p-5"><span class="text-label-sm text-on-surface-variant uppercase">Akan Berakhir (30 Hari)</span><div class="text-2xl font-bold text-amber-400 mt-1 tabular-nums">' + expSoonCount + ' Kontrak</div></div>',
        '  </div>',
        expSoonCount > 0 ? '<div class="rounded-xl bg-amber-500/10 border border-amber-500/30 px-5 py-3 flex items-center gap-3 text-amber-300 text-body-sm"><span class="material-symbols-outlined">warning</span><span><strong>' + expSoonCount + ' kontrak akan berakhir dalam 30 hari</strong> — Segera lakukan evaluasi atau penerbitan addendum perpanjangan.</span></div>' : '',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant p-4"><input id="ktr-search" value="' + AppUI.esc(filterQ) + '" placeholder="Cari No. Kontrak atau Pihak Kedua..." class="w-full h-10 px-4 rounded-lg bg-background border border-outline-variant text-body-sm text-on-surface" /></div>',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant overflow-hidden">',
        '    <div class="overflow-x-auto">',
        '      <table class="w-full text-left border-collapse">',
        '        <thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant">',
        '          <th class="py-3.5 px-5">No. Kontrak</th><th class="py-3.5 px-3">Jenis</th><th class="py-3.5 px-4">Pihak Kedua</th><th class="py-3.5 px-4">Nilai Kontrak</th><th class="py-3.5 px-4">Periode Berlaku</th><th class="py-3.5 px-4">Status</th><th class="py-3.5 px-5 text-right">Aksi</th>',
        '        </tr></thead>',
        '        <tbody class="divide-y divide-outline-variant/60 text-body-sm">' + (filtered.length ? filtered.map(function (k) {
          return [
            '<tr class="hover:bg-primary/5">',
            '  <td class="py-3.5 px-5 font-mono-doc text-primary whitespace-nowrap">' + AppUI.esc(k.nomorKontrak || '[DRAF]') + '</td>',
            '  <td class="py-3.5 px-3"><span class="px-2 py-0.5 rounded bg-secondary/15 border border-secondary/30 text-secondary font-mono-doc text-xs">' + AppUI.esc(k.kodeJenis) + '</span></td>',
            '  <td class="py-3.5 px-4 text-on-surface font-medium">' + AppUI.esc(k.pihakKedua) + '</td>',
            '  <td class="py-3.5 px-4 font-mono-doc text-on-surface tabular-nums whitespace-nowrap">Rp ' + (Number(k.nilaiKontrak) || 0).toLocaleString('id-ID') + '</td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant whitespace-nowrap">' + AppUI.fmtDate(k.tanggalMulai) + ' - ' + AppUI.fmtDate(k.tanggalBerakhir) + '</td>',
            '  <td class="py-3.5 px-4">' + AppUI.statusBadge(k.statusDinamis || k.status) + '</td>',
            '  <td class="py-3.5 px-5 text-right whitespace-nowrap">',
            '    <button data-ktr-resi="' + AppUI.esc(k.id) + '" title="Cetak Resi Kontrak" class="p-1.5 rounded-lg text-on-surface-variant hover:text-primary cursor-pointer"><span class="material-symbols-outlined text-[18px]">receipt_long</span></button>',
            k.kodeVerifikasi ? '<a href="?v=' + encodeURIComponent(k.kodeVerifikasi) + '" target="_blank" class="inline-flex p-1.5 rounded-lg text-on-surface-variant hover:text-primary"><span class="material-symbols-outlined text-[18px]">qr_code_2</span></a>' : '',
            '  </td>',
            '</tr>'
          ].join('');
        }).join('') : '<tr><td colspan="7" class="py-10 text-center text-on-surface-variant">Belum ada data kontrak.</td></tr>') + '</tbody>',
        '      </table>',
        '    </div>',
        '  </div>',
        '</div>'
      ].join('');

      if (document.getElementById('btn-new-ktr')) document.getElementById('btn-new-ktr').onclick = function () { window.location.hash = '#/kontrak?new=1'; };
      document.getElementById('ktr-search').oninput = function (e) { filterQ = e.target.value; draw(); };
      container.querySelectorAll('[data-ktr-resi]').forEach(function (b) {
        b.onclick = function () {
          const item = listData.find(function (x) { return x.id === b.getAttribute('data-ktr-resi'); });
          if (item && window.StrukUI) {
            StrukUI.pratinjau({ jenis: 'RESI_BAST', data: StrukUI.mapKontrakOrBa(item, boot.perusahaan), nomor: item.nomorKontrak || item.id });
          }
        };
      });
    };

    API.swr('kontrak_list', function () { return API.call('getKontrakList', {}); }, function (data) {
      listData = Array.isArray(data) ? data : [];
      draw();
    }, 300000);
  }

  function renderKontrakForm(container) {
    const boot = API.getCached('boot', 3600000) || {};
    const pejabatList = (boot.pejabat || []).filter(function (p) { return p.aktif !== false; });
    const today = new Date().toISOString().slice(0, 10);

    container.innerHTML = [
      '<div class="max-w-4xl mx-auto space-y-6">',
      '  <div><div class="text-label-md text-on-surface-variant mb-1"><a href="#/kontrak" class="hover:text-primary">Kontrak</a> / Buat Kontrak Baru</div><h1 class="text-headline-md text-on-surface font-bold">Buat Kontrak Baru</h1></div>',
      '  <form id="form-kontrak" class="space-y-5">',
      '    <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
      '      <h2 class="text-title-md text-on-surface font-semibold">1. Jenis & Pihak Terkait</h2>',
      '      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">',
      [['PO', 'Purchase Order'], ['SPK', 'Surat Perintah Kerja'], ['KTR', 'Kontrak/Perjanjian'], ['ADD', 'Addendum Kontrak']].map(function (it, idx) {
        return '<label class="p-3 rounded-lg border border-outline-variant bg-background cursor-pointer hover:border-primary"><input type="radio" name="kodeJenis" value="' + it[0] + '" ' + (idx === 1 ? 'checked' : '') + ' class="mr-2 text-primary-container" /><span class="font-semibold text-on-surface">' + it[0] + '</span><span class="block text-xs text-on-surface-variant mt-0.5">' + it[1] + '</span></label>';
      }).join(''),
      '      </div>',
      '      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Pihak Kedua (Mitra/Vendor) *</label><input name="pihakKedua" required placeholder="Nama perusahaan mitra..." class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Nilai Kontrak (Rp) *</label><input name="nilaiKontrak" type="number" min="0" required placeholder="245000000" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface font-mono-doc" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Tanggal Mulai *</label><input name="tanggalMulai" type="date" value="' + today + '" required class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Tanggal Berakhir *</label><input name="tanggalBerakhir" type="date" required class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '      </div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1.5">Pejabat Penandatangan *</label><select name="pejabatId" class="w-full h-11 px-3 rounded-lg bg-background border border-outline-variant text-on-surface">' + pejabatList.map(function (p) { return '<option value="' + AppUI.esc(p.id) + '">' + AppUI.esc(p.nama + ' — ' + p.jabatan) + '</option>'; }).join('') + '</select></div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1.5">Ruang Lingkup Pekerjaan *</label><textarea name="ruangLingkup" rows="4" required class="w-full p-3 rounded-lg bg-background border border-outline-variant text-on-surface"></textarea></div>',
      '    </div>',
      '    <div class="flex justify-end gap-3"><a href="#/kontrak" class="px-5 py-2.5 rounded-lg border border-outline-variant text-on-surface">Batal</a><button type="submit" class="px-6 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer">Terbitkan Kontrak</button></div>',
      '  </form>',
      '</div>'
    ].join('');

    document.getElementById('form-kontrak').onsubmit = async function (e) {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(e.target).entries());
      payload.mode = 'TERBIT';
      const r = await API.call('saveKontrak', payload);
      if (r && r.success) { AppUI.toast(r.message, 'success'); window.location.hash = '#/kontrak'; }
      else AppUI.toast((r && r.message) || 'Gagal menyimpan kontrak.', 'error');
    };
  }

  // --------------------------------------------------------------------------
  // W-14: BERITA ACARA (BAP / BAST — Retroaktif + Penandatangan Majemuk)
  // --------------------------------------------------------------------------
  function renderBeritaAcara(container, query) {
    if (query && query.get('new') === '1') {
      renderBeritaAcaraForm(container);
      return;
    }

    let listData = [];
    const boot = API.getCached('boot', 3600000) || {};
    const draw = function () {
      container.innerHTML = [
        '<div class="space-y-6">',
        '  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">',
        '    <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Berita Acara (BAP / BAST)</h1><p class="text-body-sm text-on-surface-variant">Pencatatan Berita Acara Pemeriksaan & Serah Terima (Mendukung Tanggal Retroaktif)</p></div>',
        Auth.isAdmin() ? '<button id="btn-new-ba" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer"><span class="material-symbols-outlined text-[18px]">add</span><span>+ Buat Berita Acara</span></button>' : '',
        '  </div>',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant overflow-hidden">',
        '    <div class="overflow-x-auto">',
        '      <table class="w-full text-left border-collapse">',
        '        <thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant"><th class="py-3.5 px-5">No. BA</th><th class="py-3.5 px-3">Jenis</th><th class="py-3.5 px-4">Tgl Kegiatan</th><th class="py-3.5 px-4">Tempat</th><th class="py-3.5 px-4">Agenda</th><th class="py-3.5 px-4">Status</th><th class="py-3.5 px-5 text-right">Aksi</th></tr></thead>',
        '        <tbody class="divide-y divide-outline-variant/60 text-body-sm">' + (listData.length ? listData.map(function (b) {
          return [
            '<tr class="hover:bg-primary/5">',
            '  <td class="py-3.5 px-5 font-mono-doc text-primary whitespace-nowrap">' + AppUI.esc(b.nomorBA || '[DRAF]') + '</td>',
            '  <td class="py-3.5 px-3"><span class="px-2 py-0.5 rounded bg-tertiary/15 border border-tertiary/30 text-tertiary font-mono-doc text-xs">' + AppUI.esc(b.kodeJenis) + '</span></td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant whitespace-nowrap">' + AppUI.fmtDate(b.tanggalKegiatan) + ' ' + AppUI.esc(b.jam || '') + '</td>',
            '  <td class="py-3.5 px-4 text-on-surface">' + AppUI.esc(b.tempat) + '</td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant max-w-xs truncate">' + AppUI.esc(b.agenda) + '</td>',
            '  <td class="py-3.5 px-4">' + AppUI.statusBadge(b.status) + '</td>',
            '  <td class="py-3.5 px-5 text-right whitespace-nowrap">',
            '    <button data-ba-resi="' + AppUI.esc(b.id) + '" title="Cetak Resi BAST" class="p-1.5 rounded-lg text-on-surface-variant hover:text-primary cursor-pointer"><span class="material-symbols-outlined text-[18px]">receipt_long</span></button>',
            b.kodeVerifikasi ? '<a href="?v=' + encodeURIComponent(b.kodeVerifikasi) + '" target="_blank" class="inline-flex p-1.5 rounded-lg text-on-surface-variant hover:text-primary"><span class="material-symbols-outlined text-[18px]">qr_code_2</span></a>' : '',
            '  </td>',
            '</tr>'
          ].join('');
        }).join('') : '<tr><td colspan="7" class="py-10 text-center text-on-surface-variant">Belum ada Berita Acara.</td></tr>') + '</tbody>',
        '      </table>',
        '    </div>',
        '  </div>',
        '</div>'
      ].join('');

      if (document.getElementById('btn-new-ba')) document.getElementById('btn-new-ba').onclick = function () { window.location.hash = '#/berita-acara?new=1'; };
      container.querySelectorAll('[data-ba-resi]').forEach(function (btn) {
        btn.onclick = function () {
          const item = listData.find(function (x) { return x.id === btn.getAttribute('data-ba-resi'); });
          if (item && window.StrukUI) StrukUI.pratinjau({ jenis: 'RESI_BAST', data: StrukUI.mapKontrakOrBa(item, boot.perusahaan), nomor: item.nomorBA || item.id });
        };
      });
    };

    API.swr('berita_acara_list', function () { return API.call('getBeritaAcaraList', {}); }, function (data) {
      listData = Array.isArray(data) ? data : [];
      draw();
    }, 300000);
  }

  function renderBeritaAcaraForm(container) {
    const boot = API.getCached('boot', 3600000) || {};
    const pejabatList = (boot.pejabat || []).filter(function (p) { return p.aktif !== false; });
    const today = new Date().toISOString().slice(0, 10);

    container.innerHTML = [
      '<div class="max-w-4xl mx-auto space-y-6">',
      '  <div><div class="text-label-md text-on-surface-variant mb-1"><a href="#/berita-acara" class="hover:text-primary">Berita Acara</a> / Buat Baru</div><h1 class="text-headline-md text-on-surface font-bold">Buat Berita Acara (BAP / BAST)</h1></div>',
      '  <form id="form-ba" class="space-y-5">',
      '    <div class="rounded-xl bg-surface-container border border-outline-variant p-6 space-y-4">',
      '      <div class="p-3.5 rounded-lg bg-secondary-container/20 border border-secondary/30 text-body-sm text-secondary"><strong>Dukungan Tanggal Kegiatan Retroaktif:</strong> Bulan Romawi & Tahun pada nomor BA mengikuti Tanggal Kegiatan yang dipilih.</div>',
      '      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">',
      '        <label class="p-3.5 rounded-lg border border-outline-variant bg-background cursor-pointer"><input type="radio" name="kodeJenis" value="BAP" class="mr-2" /><span class="font-semibold text-on-surface">BAP - Berita Acara Pemeriksaan</span></label>',
      '        <label class="p-3.5 rounded-lg border border-primary bg-primary/10 cursor-pointer"><input type="radio" name="kodeJenis" value="BAST" checked class="mr-2" /><span class="font-semibold text-on-surface">BAST - Berita Acara Serah Terima</span></label>',
      '      </div>',
      '      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Tanggal Kegiatan *</label><input name="tanggalKegiatan" type="date" value="' + today + '" required class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Jam Pelaksanaan *</label><input name="jam" type="time" value="09:30" required class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div class="md:col-span-2"><label class="block text-label-md text-on-surface-variant mb-1.5">Tempat / Lokasi *</label><input name="tempat" required placeholder="Contoh: Ruang Rapat Utama Lt. 2" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div class="md:col-span-2"><label class="block text-label-md text-on-surface-variant mb-1.5">Agenda *</label><input name="agenda" required placeholder="Contoh: Serah Terima Pengadaan Perangkat IT" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div class="md:col-span-2"><label class="block text-label-md text-on-surface-variant mb-1.5">Daftar Peserta *</label><input name="peserta" required placeholder="Contoh: Budi Santoso, Siti Aminah, Andi Wijaya" class="w-full h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div class="md:col-span-2"><label class="block text-label-md text-on-surface-variant mb-1.5">Ringkasan Hasil *</label><textarea name="ringkasan" rows="4" required class="w-full p-3 rounded-lg bg-background border border-outline-variant text-on-surface"></textarea></div>',
      '      </div>',
      '      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Ketua *</label><select name="ketuaId" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface">' + pejabatList.map(function (p) { return '<option value="' + AppUI.esc(p.id) + '">' + AppUI.esc(p.nama) + '</option>'; }).join('') + '</select></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Anggota 1</label><select name="anggota1Id" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface"><option value="">-- Opsional --</option>' + pejabatList.map(function (p) { return '<option value="' + AppUI.esc(p.id) + '">' + AppUI.esc(p.nama) + '</option>'; }).join('') + '</select></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1.5">Anggota 2</label><select name="anggota2Id" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface"><option value="">-- Opsional --</option>' + pejabatList.map(function (p) { return '<option value="' + AppUI.esc(p.id) + '">' + AppUI.esc(p.nama) + '</option>'; }).join('') + '</select></div>',
      '      </div>',
      '    </div>',
      '    <div class="flex justify-end gap-3"><a href="#/berita-acara" class="px-5 py-2.5 rounded-lg border border-outline-variant text-on-surface">Batal</a><button type="submit" class="px-6 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer">Terbitkan & Cetak</button></div>',
      '  </form>',
      '</div>'
    ].join('');

    document.getElementById('form-ba').onsubmit = async function (e) {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(e.target).entries());
      payload.mode = 'TERBIT';
      const r = await API.call('saveBeritaAcara', payload);
      if (r && r.success) { AppUI.toast(r.message, 'success'); window.location.hash = '#/berita-acara'; }
      else AppUI.toast((r && r.message) || 'Gagal menerbitkan Berita Acara.', 'error');
    };
  }

  // --------------------------------------------------------------------------
  // W-15: ARSIP SURAT PENTING (PUBLIK / INTERNAL / RAHASIA)
  // --------------------------------------------------------------------------
  function renderArsip(container) {
    if (!Auth.isAdmin()) {
      container.innerHTML = '<div class="rounded-xl bg-surface-container border border-error/40 p-8 text-center text-error">Akses ditolak. Modul Arsip Penting hanya untuk Admin & Super Admin.</div>';
      return;
    }

    let listData = [];
    let filterQ = '';

    const draw = function () {
      const filtered = listData.filter(function (a) {
        const hay = (a.kodeArsip + ' ' + a.namaDokumen + ' ' + a.lembagaPenerbit + ' ' + a.kategori).toLowerCase();
        return !filterQ || hay.indexOf(filterQ.toLowerCase()) > -1;
      });
      container.innerHTML = [
        '<div class="space-y-6">',
        '  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">',
        '    <div><h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Arsip Surat Penting</h1><p class="text-body-sm text-on-surface-variant">Dokumen Legal, Sertifikat, & Izin Usaha Perusahaan</p></div>',
        '    <button id="btn-new-arsip" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary cursor-pointer">+ Tambah Arsip Baru</button>',
        '  </div>',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant p-4"><input id="arsip-search" value="' + AppUI.esc(filterQ) + '" placeholder="Cari nama dokumen atau kode arsip (misal: AKT-001)..." class="w-full h-10 px-4 rounded-lg bg-background border border-outline-variant text-body-sm text-on-surface" /></div>',
        '  <div class="rounded-xl bg-surface-container border border-outline-variant overflow-hidden">',
        '    <div class="overflow-x-auto">',
        '      <table class="w-full text-left border-collapse">',
        '        <thead><tr class="bg-surface-container-low text-label-sm text-on-surface-variant uppercase border-b border-outline-variant"><th class="py-3.5 px-5">Kode Arsip</th><th class="py-3.5 px-4">Nama Dokumen & Penerbit</th><th class="py-3.5 px-4">Kategori</th><th class="py-3.5 px-4">Tahun</th><th class="py-3.5 px-4">Masa Berlaku</th><th class="py-3.5 px-4">Klasifikasi</th><th class="py-3.5 px-5 text-right">Aksi</th></tr></thead>',
        '        <tbody class="divide-y divide-outline-variant/60 text-body-sm">' + (filtered.length ? filtered.map(function (a) {
          const klasBadge = a.klasifikasiAkses === 'RAHASIA'
            ? '<span class="px-2.5 py-0.5 rounded-full bg-error-container/50 border border-error/40 text-error text-label-sm">🔒 RAHASIA</span>'
            : (a.klasifikasiAkses === 'PUBLIK' ? '<span class="px-2.5 py-0.5 rounded-full bg-tertiary/15 border border-tertiary/30 text-tertiary text-label-sm">PUBLIK</span>' : '<span class="px-2.5 py-0.5 rounded-full bg-secondary/15 border border-secondary/30 text-secondary text-label-sm">INTERNAL</span>');
          return [
            '<tr class="hover:bg-primary/5">',
            '  <td class="py-3.5 px-5 font-mono-doc text-primary whitespace-nowrap">' + AppUI.esc(a.kodeArsip) + '</td>',
            '  <td class="py-3.5 px-4"><div class="text-on-surface font-medium">' + AppUI.esc(a.namaDokumen) + '</div><div class="text-xs text-on-surface-variant">' + AppUI.esc(a.lembagaPenerbit) + '</div></td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant">' + AppUI.esc(a.kategori) + '</td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant">' + AppUI.esc(a.tahunTerbit) + '</td>',
            '  <td class="py-3.5 px-4 text-on-surface-variant">' + (a.masaBerlaku ? AppUI.fmtDate(a.masaBerlaku) : '<span class="italic">Permanen</span>') + '</td>',
            '  <td class="py-3.5 px-4">' + klasBadge + '</td>',
            '  <td class="py-3.5 px-5 text-right whitespace-nowrap">',
            a.fileUrl ? '<a href="' + AppUI.esc(a.fileUrl) + '" target="_blank" class="inline-flex p-1.5 rounded-lg text-on-surface-variant hover:text-primary"><span class="material-symbols-outlined text-[18px]">open_in_new</span></a>' : '',
            '    <button data-arsip-del="' + AppUI.esc(a.id) + '" class="p-1.5 rounded-lg text-on-surface-variant hover:text-error cursor-pointer"><span class="material-symbols-outlined text-[18px]">delete</span></button>',
            '  </td>',
            '</tr>'
          ].join('');
        }).join('') : '<tr><td colspan="7" class="py-10 text-center text-on-surface-variant">Belum ada arsip penting.</td></tr>') + '</tbody>',
        '      </table>',
        '    </div>',
        '  </div>',
        '</div>'
      ].join('');

      document.getElementById('arsip-search').oninput = function (e) { filterQ = e.target.value; draw(); };
      document.getElementById('btn-new-arsip').onclick = function () { openArsipModal(function () { renderArsip(container); }); };
      container.querySelectorAll('[data-arsip-del]').forEach(function (b) {
        b.onclick = async function () {
          if (!confirm('Hapus arsip ini?')) return;
          const r = await API.call('deleteArsip', { id: b.getAttribute('data-arsip-del') });
          if (r && r.success) { AppUI.toast(r.message, 'success'); renderArsip(container); }
          else AppUI.toast((r && r.message) || 'Gagal menghapus arsip.', 'error');
        };
      });
    };

    API.swr('arsip_list', function () { return API.call('getArsipList', {}); }, function (data) {
      listData = Array.isArray(data) ? data : [];
      draw();
    }, 300000);
  }

  function openArsipModal(onDone) {
    const root = document.getElementById('modal-root');
    root.innerHTML = [
      '<div class="fixed inset-0 z-[80] bg-surface-container-lowest/80 backdrop-blur-md flex items-center justify-center p-4">',
      '  <div class="w-full max-w-lg glass-modal border border-outline-variant rounded-2xl p-6 space-y-4">',
      '    <div class="flex items-center justify-between"><h3 class="text-title-md text-on-surface font-semibold">Tambah Arsip Surat Penting</h3><button id="close-arsip" class="text-on-surface-variant hover:text-on-surface cursor-pointer"><span class="material-symbols-outlined">close</span></button></div>',
      '    <form id="form-arsip" class="space-y-3">',
      '      <div class="grid grid-cols-2 gap-3">',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1">Kode Arsip *</label><input name="kodeArsip" required placeholder="AKT-002" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface font-mono-doc" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1">Kategori</label><select name="kategori" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface"><option>Akta</option><option>NIB</option><option>ISO</option><option>Izin Usaha</option><option>NPWP</option><option>Lainnya</option></select></div>',
      '      </div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Nama Dokumen *</label><input name="namaDokumen" required class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '      <div class="grid grid-cols-2 gap-3">',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1">Lembaga Penerbit</label><input name="lembagaPenerbit" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '        <div><label class="block text-label-md text-on-surface-variant mb-1">Masa Berlaku (Opsional)</label><input name="masaBerlaku" type="date" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface" /></div>',
      '      </div>',
      '      <div><label class="block text-label-md text-on-surface-variant mb-1">Klasifikasi Akses</label><select name="klasifikasiAkses" class="w-full h-10 px-3 rounded-lg bg-background border border-outline-variant text-on-surface"><option value="INTERNAL">INTERNAL</option><option value="PUBLIK">PUBLIK</option>' + (Auth.isSuperAdmin() ? '<option value="RAHASIA">RAHASIA (Khusus Super Admin)</option>' : '') + '</select></div>',
      '      <div class="flex justify-end gap-2 pt-2"><button type="button" id="cancel-arsip" class="px-4 py-2 rounded-lg border border-outline-variant text-on-surface cursor-pointer">Batal</button><button type="submit" class="px-5 py-2 rounded-lg bg-primary-container text-on-primary font-semibold cursor-pointer">Simpan Arsip</button></div>',
      '    </form>',
      '  </div>',
      '</div>'
    ].join('');

    const close = function () { root.innerHTML = ''; };
    document.getElementById('close-arsip').onclick = close;
    document.getElementById('cancel-arsip').onclick = close;
    document.getElementById('form-arsip').onsubmit = async function (e) {
      e.preventDefault();
      const payload = Object.fromEntries(new FormData(e.target).entries());
      const r = await API.call('saveArsip', payload);
      if (r && r.success) { AppUI.toast(r.message, 'success'); close(); onDone(); }
      else AppUI.toast((r && r.message) || 'Gagal menyimpan arsip.', 'error');
    };
  }

  window.PagesOps = {
    renderSuratMasuk: renderSuratMasuk,
    renderSuratKeluar: renderSuratKeluar,
    renderKontrak: renderKontrak,
    renderBeritaAcara: renderBeritaAcara,
    renderArsip: renderArsip
  };
})();