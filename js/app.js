// ============================================================================
// app.js — Router SPA, Sidebar/Topbar Shell (Stitch), Cmd+K Quick Search,
// Theme Toggle, Toast Stack, & Bootstrap Instan (<50ms menu switching).
// ============================================================================

(function () {
  let _mobileOpen = false;
  let _currentShellRendered = false;
  let _initialized = false;

  function parseDateSafe(v) {
    if (!v) return null;
    if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
    const str = String(v).trim();
    const ymdMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
    if (ymdMatch) {
      const localDt = new Date(Number(ymdMatch[1]), Number(ymdMatch[2]) - 1, Number(ymdMatch[3]));
      return isNaN(localDt.getTime()) ? null : localDt;
    }
    const dt = new Date(str);
    return isNaN(dt.getTime()) ? null : dt;
  }

  const AppUI = {
    esc: function (s) {
      return String(s === undefined || s === null ? '' : s)
        .replace(/&/g, '&')
        .replace(/</g, '<')
        .replace(/>/g, '>')
        .replace(/"/g, '"')
        .replace(/'/g, '&#39;');
    },
    fmtDate: function (v) {
      if (!v) return '-';
      const d = parseDateSafe(v);
      if (!d) return String(v);
      return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    },
    fmtDateTime: function (v) {
      if (!v) return '-';
      const d = parseDateSafe(v);
      if (!d) return String(v);
      return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) +
        ' ' +
        d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    },
    statusBadge: function (st) {
      const s = String(st || 'DRAF').toUpperCase();
      if (/^(TERBIT|AKTIF|SELESAI|DISETUJUI)$/.test(s)) {
        return '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-tertiary/15 border border-tertiary/30 text-tertiary text-label-sm">● ' + AppUI.esc(s) + '</span>';
      }
      if (/^(AKAN BERAKHIR|DIDISPOSISI|MENUNGGU|PENDING)$/.test(s)) {
        return '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-label-sm">● ' + AppUI.esc(s) + '</span>';
      }
      if (/^(DITARIK|BERAKHIR|DITOLAK|NONAKTIF)$/.test(s)) {
        return '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-error/15 border border-error/30 text-error text-label-sm">● ' + AppUI.esc(s) + '</span>';
      }
      return '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-container-highest border border-outline-variant text-on-surface-variant text-label-sm">● ' + AppUI.esc(s) + '</span>';
    },
    sifatBadge: function (s) {
      const v = String(s || 'Biasa');
      if (v === 'Rahasia' || v === 'Penting') {
        return '<span class="px-2.5 py-0.5 rounded-full bg-error/15 border border-error/30 text-error text-label-sm">' + AppUI.esc(v) + '</span>';
      }
      if (v === 'Segera') {
        return '<span class="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-label-sm">' + AppUI.esc(v) + '</span>';
      }
      return '<span class="px-2.5 py-0.5 rounded-full bg-surface-container-high border border-outline-variant text-on-surface-variant text-label-sm">' + AppUI.esc(v) + '</span>';
    },
    toast: function (msg, type) {
      const stack = document.getElementById('toast-container');
      if (!stack) return;
      while (stack.children.length >= 4) {
        stack.removeChild(stack.firstChild);
      }
      const border = type === 'error'
        ? 'border-error/50 text-error'
        : (type === 'warning'
            ? 'border-amber-400/50 text-amber-300'
            : (type === 'success' ? 'border-tertiary/50 text-tertiary' : 'border-primary/50 text-primary'));
      const icon = type === 'error' ? 'error' : (type === 'warning' ? 'warning' : 'check_circle');
      const el = document.createElement('div');
      el.className = 'pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl bg-surface-container-high border ' + border + ' shadow-2xl backdrop-blur-md text-body-sm transition-all';
      el.innerHTML = '<span class="material-symbols-outlined text-[18px]">' + icon + '</span><span class="text-on-surface flex-1">' + AppUI.esc(msg) + '</span>';
      stack.appendChild(el);
      setTimeout(function () {
        if (el && el.parentNode) el.remove();
      }, 3500);
    },
    toggleTheme: function () {
      const html = document.documentElement;
      const isDark = html.classList.toggle('dark');
      try {
        localStorage.setItem('esurat_theme', isDark ? 'dark' : 'light');
      } catch (e) {}
    },
    fileToBase64: function (file) {
      return new Promise(function (resolve, reject) {
        if (!file) {
          reject(new Error('Berkas tidak ditemukan.'));
          return;
        }
        const reader = new FileReader();
        reader.onload = function () { resolve(reader.result); };
        reader.onerror = function () { reject(reader.error || new Error('Gagal membaca berkas.')); };
        reader.readAsDataURL(file);
      });
    },
    downloadBlob: function (content, filename, mime) {
      const blob = new Blob([content], { type: mime || 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'download';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }
  };
  window.AppUI = AppUI;

  function applySavedTheme() {
    let t = null;
    try {
      t = localStorage.getItem('esurat_theme');
    } catch (e) {}
    if (t === 'light') document.documentElement.classList.remove('dark');
    else document.documentElement.classList.add('dark');
  }

  function getMenuItems() {
    const boot = (window.API && typeof window.API.getCached === 'function') ? (window.API.getCached('boot', 3600000) || {}) : {};
    const kpi = (boot.dashboard && boot.dashboard.kpi) || {};
    const adminAllowed = !!(window.Auth && typeof window.Auth.isAdmin === 'function' && window.Auth.isAdmin());
    return [
      { route: 'dashboard', label: 'Dashboard', icon: 'dashboard', show: true },
      { route: 'surat-masuk', label: 'Surat Masuk', icon: 'inbox', badge: kpi.suratMasukTotal || '', show: true },
      { route: 'surat-keluar', label: 'Surat Keluar', icon: 'outbox', badge: kpi.suratKeluarTotal || '', show: true },
      { route: 'kontrak', label: 'Kontrak', icon: 'description', badge: kpi.kontrakAktif || '', show: true },
      { route: 'berita-acara', label: 'Berita Acara', icon: 'assignment', show: true },
      { route: 'arsip', label: 'Arsip Penting', icon: 'archive', show: adminAllowed },
      { route: 'crm', label: 'CRM Kontak', icon: 'contacts', show: adminAllowed },
      { route: 'laporan', label: 'Laporan', icon: 'bar_chart', show: true },
      { sep: true, show: adminAllowed },
      { route: 'pengaturan', label: 'Pengaturan', icon: 'settings', show: adminAllowed }
    ].filter(function (m) { return m.show; });
  }

  function renderAppShell(activeRoute) {
    const app = document.getElementById('app');
    if (!app) return;

    const u = (window.Auth && typeof window.Auth.getUser === 'function' && window.Auth.getUser()) || { nama: 'Pengguna', peran: 'STAFF' };
    const currentRole = (window.Auth && typeof window.Auth.role === 'function') ? window.Auth.role() : (u.peran || 'STAFF');
    const boot = (window.API && typeof window.API.getCached === 'function') ? (window.API.getCached('boot', 3600000) || {}) : {};
    const appName = (boot.branding && boot.branding.appName) || 'e-SURAT UMKM';
    const menu = getMenuItems();
    const nameWords = String(u.nama || u.username || 'U').trim().split(/\s+/).filter(Boolean);
    const ini = nameWords.map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase() || 'U';
    const footerHtml = (window.PagesPublic && typeof window.PagesPublic.renderSharedFooter === 'function')
      ? window.PagesPublic.renderSharedFooter()
      : '';
    const gasConfigured = (window.API && typeof window.API.isGasConfigured === 'function') ? window.API.isGasConfigured() : true;

    if (!_currentShellRendered || !document.getElementById('shell-content')) {
      _currentShellRendered = true;
      app.innerHTML = [
        '<div class="min-h-screen bg-background text-on-background flex">',
        '  <div id="mobile-backdrop" class="fixed inset-0 z-30 bg-surface-container-lowest/80 backdrop-blur-sm hidden md:hidden"></div>',
        '  <aside id="app-sidebar" class="fixed left-0 top-0 h-screen w-60 z-40 bg-surface-container-low border-r border-outline-variant flex flex-col justify-between py-6 px-4 transform -translate-x-full md:translate-x-0 transition-transform duration-200">',
        '    <div class="flex flex-col gap-6 overflow-y-auto">',
        '      <a href="#/dashboard" class="flex items-center gap-3 px-2">',
        '        <div class="w-10 h-10 rounded-xl bg-primary-container/20 border border-primary/40 flex items-center justify-center shrink-0"><span class="material-symbols-outlined icon-fill text-primary">description</span></div>',
        '        <div class="min-w-0"><span class="block text-title-md text-on-surface font-bold truncate">' + AppUI.esc(appName) + '</span><span class="block text-label-sm text-on-surface-variant">v2.0 Digital Archive</span></div>',
        '      </a>',
        '      <nav id="sidebar-nav" class="flex flex-col gap-1"></nav>',
        '    </div>',
        '    <div class="pt-4 border-t border-outline-variant/60 space-y-2">',
        '      <a href="#/profil" class="flex items-center gap-3 p-2.5 rounded-xl bg-surface-container border border-outline-variant/80 hover:border-primary transition-colors">',
        '        <div class="w-9 h-9 rounded-full bg-primary/20 border border-primary/40 text-primary text-xs font-bold flex items-center justify-center shrink-0">' + AppUI.esc(ini) + '</div>',
        '        <div class="min-w-0 flex-1"><span class="block text-label-lg text-on-surface truncate">' + AppUI.esc(u.nama || u.username || 'Pengguna') + '</span><span class="block text-label-sm text-on-surface-variant truncate">' + AppUI.esc(u.peran || currentRole) + '</span></div>',
        '      </a>',
        '      <button id="btn-sidebar-logout" type="button" class="w-full py-2 px-3 rounded-lg text-label-md text-on-surface-variant hover:text-error hover:bg-error/10 flex items-center justify-center gap-2 transition-colors cursor-pointer"><span class="material-symbols-outlined text-[16px]">logout</span><span>Keluar Sistem</span></button>',
        '    </div>',
        '  </aside>',
        '  <div class="md:pl-60 flex-1 min-w-0 flex flex-col min-h-screen">',
        '    <header class="sticky top-0 z-20 h-16 bg-surface-container-low/90 backdrop-blur-md border-b border-outline-variant/60 flex justify-between items-center px-4 sm:px-6">',
        '      <div class="flex items-center gap-3">',
        '        <button id="btn-mobile-menu" type="button" class="md:hidden p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary cursor-pointer"><span class="material-symbols-outlined">menu</span></button>',
        '        <div class="hidden sm:flex items-center gap-2 text-label-md text-on-surface-variant">',
        '          <span class="text-title-md text-on-surface font-bold">' + AppUI.esc(appName) + '</span><span>/</span><span id="topbar-crumb" class="text-primary font-semibold capitalize"></span>',
        '        </div>',
        '        <div class="relative hidden lg:block ml-4 w-72">',
        '          <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant text-[18px]">search</span>',
        '          <input id="global-quick-search" readonly placeholder="Cari surat, nomor, atau menu..." class="w-full pl-9 pr-12 py-1.5 rounded-lg bg-background border border-outline-variant text-body-sm text-on-surface cursor-pointer focus:border-primary" />',
        '          <span class="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-surface-container-high text-on-surface-variant font-mono-doc text-[11px]">⌘K</span>',
        '        </div>',
        '      </div>',
        '      <div class="flex items-center gap-2">',
        !gasConfigured ? '<span class="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-primary/15 border border-primary/30 text-primary text-[11px] font-medium">Mode Simulasi Lokal</span>' : '',
        '        <button id="btn-toggle-theme" type="button" aria-label="Ganti Tema" class="p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary cursor-pointer"><span class="material-symbols-outlined text-[20px]">dark_mode</span></button>',
        '        <a href="#/profil" class="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-surface-container-high text-label-md text-on-surface"><span class="w-7 h-7 rounded-full bg-primary/20 text-primary text-xs font-bold flex items-center justify-center">' + AppUI.esc(ini) + '</span><span class="hidden sm:inline">' + AppUI.esc(u.peran || currentRole) + '</span></a>',
        '      </div>',
        '    </header>',
        '    <main id="shell-content" class="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto"></main>',
        footerHtml,
        '  </div>',
        '</div>'
      ].join('');

      const btnMob = document.getElementById('btn-mobile-menu');
      const bdMob = document.getElementById('mobile-backdrop');
      const btnLogout = document.getElementById('btn-sidebar-logout');
      const quickSearch = document.getElementById('global-quick-search');
      const btnTheme = document.getElementById('btn-toggle-theme');

      if (btnMob) btnMob.onclick = function () { toggleMobileSidebar(); };
      if (bdMob) bdMob.onclick = function () { toggleMobileSidebar(false); };
      if (btnLogout) btnLogout.onclick = function () {
        if (window.Auth && typeof window.Auth.logout === 'function') window.Auth.logout(false);
      };
      if (quickSearch) quickSearch.onclick = openCommandPalette;
      if (btnTheme) btnTheme.onclick = function () { AppUI.toggleTheme(); };
    }

    // Update active sidebar items & breadcrumb in place (Zero Flicker!)
    const nav = document.getElementById('sidebar-nav');
    if (nav) {
      nav.innerHTML = menu.map(function (m) {
        if (m.sep) return '<div class="my-2 border-t border-outline-variant/60"></div>';
        const isActive = activeRoute === m.route || (m.route === 'pengaturan' && activeRoute.indexOf('pengaturan') === 0);
        const activeCls = isActive
          ? 'text-primary border-l-2 border-primary pl-4 bg-primary/10 font-semibold'
          : 'text-on-surface-variant pl-4 hover:bg-surface-container hover:text-on-surface';
        return [
          '<a href="#/' + AppUI.esc(m.route) + '" class="sidebar-link flex items-center justify-between py-2.5 pr-3 rounded-lg text-label-lg transition-colors ' + activeCls + '">',
          '  <span class="flex items-center gap-3"><span class="material-symbols-outlined ' + (isActive ? 'icon-fill' : '') + ' text-[20px]">' + AppUI.esc(m.icon) + '</span><span>' + AppUI.esc(m.label) + '</span></span>',
          m.badge ? '<span class="px-2 py-0.5 rounded-full bg-primary-container/20 border border-primary/30 text-primary text-label-sm">' + AppUI.esc(m.badge) + '</span>' : '',
          '</a>'
        ].join('');
      }).join('');
      nav.querySelectorAll('.sidebar-link').forEach(function (a) {
        a.onclick = function () { if (window.innerWidth < 768) toggleMobileSidebar(false); };
      });
    }
    const crumb = document.getElementById('topbar-crumb');
    if (crumb) crumb.textContent = activeRoute.replace(/\//g, ' › ');
  }

  function toggleMobileSidebar(force) {
    _mobileOpen = force !== undefined ? !!force : !_mobileOpen;
    const sb = document.getElementById('app-sidebar');
    const bd = document.getElementById('mobile-backdrop');
    if (!sb || !bd) return;
    if (_mobileOpen) {
      sb.classList.remove('-translate-x-full');
      bd.classList.remove('hidden');
    } else {
      sb.classList.add('-translate-x-full');
      bd.classList.add('hidden');
    }
  }

  function openCommandPalette() {
    const items = [
      { label: 'Dashboard Ringkasan', href: '#/dashboard', icon: 'dashboard' },
      { label: 'Surat Masuk — Daftar & Disposisi', href: '#/surat-masuk', icon: 'inbox' },
      { label: 'Catat Surat Masuk Baru', href: '#/surat-masuk?new=1', icon: 'add_circle' },
      { label: 'Surat Keluar — Register 19 Jenis', href: '#/surat-keluar', icon: 'outbox' },
      { label: 'Buat Surat Keluar Baru (Doc Engine)', href: '#/surat-keluar?new=1', icon: 'auto_awesome' },
      { label: 'Kontrak & Perjanjian (PO/SPK/KTR)', href: '#/kontrak', icon: 'description' },
      { label: 'Berita Acara (BAP / BAST)', href: '#/berita-acara', icon: 'assignment' },
      { label: 'Arsip Surat Penting', href: '#/arsip', icon: 'archive' },
      { label: 'CRM Kontak Mitra & Vendor', href: '#/crm', icon: 'contacts' },
      { label: 'Laporan & Ekspor CSV/PDF', href: '#/laporan', icon: 'bar_chart' },
      { label: 'Pengaturan Sistem', href: '#/pengaturan', icon: 'settings' },
      { label: 'Profil Saya & Ubah Password', href: '#/profil', icon: 'person' }
    ];

    const root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML = [
      '<div id="cmd-overlay" class="fixed inset-0 z-[95] bg-surface-container-lowest/80 backdrop-blur-md flex items-start justify-center pt-20 p-4">',
      '  <div class="w-full max-w-lg glass-modal border border-outline-variant rounded-2xl overflow-hidden shadow-2xl">',
      '    <div class="p-3 border-b border-outline-variant flex items-center gap-2"><span class="material-symbols-outlined text-primary">search</span><input id="cmd-input" autofocus placeholder="Ketik tujuan menu atau modul..." class="w-full bg-transparent text-on-surface focus:outline-none text-body-md" /><button id="cmd-close" type="button" class="text-xs px-2 py-1 rounded bg-surface-container-high text-on-surface-variant cursor-pointer">ESC</button></div>',
      '    <div id="cmd-list" class="max-h-80 overflow-y-auto p-2 space-y-1"></div>',
      '  </div>',
      '</div>'
    ].join('');

    const closeCmd = function () {
      if (root) root.innerHTML = '';
    };

    const drawList = function (q) {
      const listEl = document.getElementById('cmd-list');
      if (!listEl) return;
      const needle = String(q || '').toLowerCase();
      const filtered = items.filter(function (i) { return !needle || i.label.toLowerCase().indexOf(needle) > -1; });
      listEl.innerHTML = filtered.map(function (i) {
        return '<a href="' + AppUI.esc(i.href) + '" class="cmd-item flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-primary/15 text-on-surface text-body-sm"><span class="material-symbols-outlined text-primary text-[18px]">' + AppUI.esc(i.icon) + '</span><span>' + AppUI.esc(i.label) + '</span></a>';
      }).join('');
      listEl.querySelectorAll('.cmd-item').forEach(function (a) {
        a.onclick = function () { closeCmd(); };
      });
    };

    drawList('');
    const cmdInput = document.getElementById('cmd-input');
    const cmdClose = document.getElementById('cmd-close');
    const cmdOverlay = document.getElementById('cmd-overlay');
    if (cmdInput) {
      cmdInput.oninput = function (e) { drawList(e.target.value); };
      setTimeout(function () { try { cmdInput.focus(); } catch (e) {} }, 10);
    }
    if (cmdClose) cmdClose.onclick = closeCmd;
    if (cmdOverlay) cmdOverlay.onclick = function (e) { if (e.target && e.target.id === 'cmd-overlay') closeCmd(); };
  }

  function route() {
    const app = document.getElementById('app');
    if (!app) return;

    const searchParams = new URLSearchParams(window.location.search || '');
    const qrQuery = searchParams.get('v');
    const hashRaw = window.location.hash || '#/';
    const hashParts = hashRaw.replace(/^#\/?/, '').split('?');
    const path = hashParts[0] || '';
    const query = new URLSearchParams(hashParts[1] || '');
    const pub = window.PagesPublic || {};
    const ops = window.PagesOps || {};
    const adm = window.PagesAdmin || {};

    // 1. Verifikasi QR Publik (?v=KODE atau #/verifikasi?v=KODE)
    if (qrQuery && hashRaw.indexOf('#/') === -1) {
      _currentShellRendered = false;
      if (typeof pub.renderQrVerify === 'function') pub.renderQrVerify(app, qrQuery);
      return;
    }
    if (path === 'verifikasi') {
      _currentShellRendered = false;
      if (typeof pub.renderQrVerify === 'function') pub.renderQrVerify(app, query.get('v') || qrQuery || '');
      return;
    }

    // 2. Halaman Publik: Landing Page & Login
    if (path === '' || path === 'beranda') {
      _currentShellRendered = false;
      if (typeof pub.renderLanding === 'function') pub.renderLanding(app);
      return;
    }
    if (path === 'login') {
      _currentShellRendered = false;
      const hasTok = !!(window.API && typeof window.API.getToken === 'function' && window.API.getToken());
      const hasUsr = !!(window.Auth && typeof window.Auth.getUser === 'function' && window.Auth.getUser());
      if (hasTok && hasUsr) {
        window.location.hash = '#/dashboard';
        return;
      }
      if (typeof pub.renderLogin === 'function') pub.renderLogin(app);
      return;
    }

    // 3. Halaman Terautentikasi
    const hasToken = !!(window.API && typeof window.API.getToken === 'function' && window.API.getToken());
    const hasUser = !!(window.Auth && typeof window.Auth.getUser === 'function' && window.Auth.getUser());
    if (!hasToken || !hasUser) {
      _currentShellRendered = false;
      if (window.location.hash !== '#/login') {
        window.location.hash = '#/login';
      }
      return;
    }

    renderAppShell(path);
    const content = document.getElementById('shell-content');
    if (!content) return;

    if (path === 'dashboard') {
      if (typeof pub.renderDashboard === 'function') pub.renderDashboard(content);
    } else if (path === 'surat-masuk') {
      if (typeof ops.renderSuratMasuk === 'function') ops.renderSuratMasuk(content, query);
    } else if (path === 'surat-keluar') {
      if (typeof ops.renderSuratKeluar === 'function') ops.renderSuratKeluar(content, query);
    } else if (path === 'kontrak') {
      if (typeof ops.renderKontrak === 'function') ops.renderKontrak(content, query);
    } else if (path === 'berita-acara') {
      if (typeof ops.renderBeritaAcara === 'function') ops.renderBeritaAcara(content, query);
    } else if (path === 'arsip') {
      if (typeof ops.renderArsip === 'function') ops.renderArsip(content);
    } else if (path === 'crm') {
      if (typeof adm.renderCrm === 'function') adm.renderCrm(content, query);
    } else if (path === 'laporan') {
      if (typeof adm.renderLaporan === 'function') adm.renderLaporan(content);
    } else if (path.indexOf('pengaturan') === 0) {
      if (typeof adm.renderPengaturan === 'function') adm.renderPengaturan(content, path.split('/')[1] || '');
    } else if (path === 'profil') {
      if (typeof adm.renderProfil === 'function') adm.renderProfil(content);
    } else {
      if (typeof pub.renderDashboard === 'function') pub.renderDashboard(content);
    }
  }

  function initApp() {
    if (_initialized) return;
    _initialized = true;

    applySavedTheme();

    const hasToken = !!(window.API && typeof window.API.getToken === 'function' && window.API.getToken());
    const hasUser = !!(window.Auth && typeof window.Auth.getUser === 'function' && window.Auth.getUser());
    const origin = (window.location && window.location.origin && window.location.origin !== 'null') ? window.location.origin : '';

    if (hasToken && hasUser) {
      if (window.Auth && typeof window.Auth.startIdleMonitor === 'function') {
        window.Auth.startIdleMonitor();
      }
      const boot = (window.API && typeof window.API.getCached === 'function') ? window.API.getCached('boot', 3600000) : null;
      if (boot && boot.struk && window.StrukPrinter && typeof window.StrukPrinter.pasang === 'function') {
        window.StrukPrinter.pasang({ templates: boot.struk.templates, server: boot.struk.printer, appUrl: origin });
      } else if (window.API && typeof window.API.call === 'function') {
        window.API.call('bootstrapAdmin', {}).then(function (r) {
          if (r && r.success && r.data) {
            if (typeof window.API.setCached === 'function') window.API.setCached('boot', r.data);
            if (r.data.struk && window.StrukPrinter && typeof window.StrukPrinter.pasang === 'function') {
              window.StrukPrinter.pasang({ templates: r.data.struk.templates, server: r.data.struk.printer, appUrl: origin });
            }
          }
        }).catch(function () {});
      }
      if (window.API && typeof window.API.startAdaptivePolling === 'function' && typeof window.API.call === 'function') {
        window.API.startAdaptivePolling(function () { return window.API.call('validateSession', {}); });
      }
    }

    // Shortcut Cmd+K / Ctrl+K & Escape
    window.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key && e.key.toLowerCase() === 'k') {
        const activeTok = !!(window.API && typeof window.API.getToken === 'function' && window.API.getToken());
        if (activeTok) {
          e.preventDefault();
          openCommandPalette();
        }
      }
      if (e.key === 'Escape') {
        const cmd = document.getElementById('cmd-overlay');
        if (cmd) cmd.remove();
      }
    });

    window.addEventListener('esurat:auth-expired', function () {
      if (window.Auth && typeof window.Auth.clearSession === 'function') {
        window.Auth.clearSession();
      }
      _currentShellRendered = false;
      const cur = (window.location.hash || '#/').replace(/^#\/?/, '').split('?')[0];
      if (cur !== '' && cur !== 'beranda' && cur !== 'verifikasi' && cur !== 'login') {
        window.location.hash = '#/login';
        AppUI.toast('Sesi berakhir. Silakan masuk kembali.', 'warning');
      }
    });

    window.addEventListener('hashchange', route);
    route();
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})();