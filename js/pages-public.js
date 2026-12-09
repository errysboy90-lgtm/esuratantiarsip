// ============================================================================
// pages-public.js — Public Landing Page, Verifikasi QR, Login, & Dashboard
// Desain visual mengikuti persis Stitch DESAIN UI UX (Luminous Dark Mode).
// ============================================================================

(function () {
  let _trendChart = null;
  const SNOOZE_STORAGE_KEY = 'esurat_radar_snoozed_v1';

  function escHtml_(val) {
    if (window.AppUI && typeof window.AppUI.esc === 'function') {
      return window.AppUI.esc(val);
    }
    return String(val === undefined || val === null ? '' : val)
      .replace(/&/g, '&')
      .replace(/</g, '<')
      .replace(/>/g, '>')
      .replace(/"/g, '"')
      .replace(/'/g, '&#39;');
  }

  function showToast_(msg, type) {
    if (window.AppUI && typeof window.AppUI.toast === 'function') {
      window.AppUI.toast(msg, type || 'info');
    }
  }

  function fmtDateSafe_(val) {
    if (!val) return '-';
    if (window.AppUI && typeof window.AppUI.fmtDate === 'function') {
      return window.AppUI.fmtDate(val);
    }
    const d = new Date(val);
    return isNaN(d.getTime()) ? String(val) : d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function fmtDateTimeSafe_(val) {
    if (!val) return '-';
    if (window.AppUI && typeof window.AppUI.fmtDateTime === 'function') {
      return window.AppUI.fmtDateTime(val);
    }
    const d = new Date(val);
    return isNaN(d.getTime()) ? String(val) : d.toLocaleString('id-ID');
  }

  function getBaseAppUrl_() {
    const loc = window.location || {};
    if (loc.origin && loc.origin !== 'null') {
      return loc.origin + (loc.pathname || '');
    }
    return loc.pathname || '';
  }

  function buildVerifyUrl_(code) {
    const cleanCode = String(code || '').trim().toUpperCase();
    const base = getBaseAppUrl_();
    return (base ? base.split('?')[0] : '') + '?v=' + encodeURIComponent(cleanCode);
  }

  function getSnoozedRadarMap_() {
    try {
      const raw = localStorage.getItem(SNOOZE_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      const map = parsed && typeof parsed === 'object' ? parsed : {};
      const now = Date.now();
      let changed = false;
      Object.keys(map).forEach(function (k) {
        if (!map[k] || Number(map[k]) <= now) {
          delete map[k];
          changed = true;
        }
      });
      if (changed) {
        localStorage.setItem(SNOOZE_STORAGE_KEY, JSON.stringify(map));
      }
      return map;
    } catch (e) {
      return {};
    }
  }

  function snoozeRadarItem_(itemKey, hours) {
    if (!itemKey) return;
    const h = Number(hours || 24);
    const map = getSnoozedRadarMap_();
    map[itemKey] = Date.now() + h * 60 * 60 * 1000;
    try {
      localStorage.setItem(SNOOZE_STORAGE_KEY, JSON.stringify(map));
    } catch (e) {}
  }

  function clearSnoozedRadar_() {
    try {
      localStorage.removeItem(SNOOZE_STORAGE_KEY);
    } catch (e) {}
  }

  function destroyTrendChart_() {
    if (_trendChart) {
      try {
        _trendChart.destroy();
      } catch (e) {}
      _trendChart = null;
    }
  }

  // --------------------------------------------------------------------------
  // W-01: PUBLIC LANDING PAGE (public_landing_page_e_surat_umkm_v2.0)
  // --------------------------------------------------------------------------
  function renderLanding(root) {
    if (!root) return;
    destroyTrendChart_();

    const cachedInfo = (window.API && typeof window.API.getCached === 'function')
      ? window.API.getCached('app_info', 3600000)
      : null;
    const appInfo = cachedInfo || {
      appName: 'e-SURAT',
      appTagline: 'SISTEM PERSURATAN UMKM'
    };
    const sampleCode = 'K8M2P9X4RT';
    const sampleQrUrl = buildVerifyUrl_(sampleCode);
    const qrSvg = (window.DocEngine && typeof window.DocEngine.renderQrSvg === 'function')
      ? window.DocEngine.renderQrSvg(sampleQrUrl, 84)
      : '<div class="w-16 h-16 bg-white text-slate-900 flex items-center justify-center text-xs font-mono">QR</div>';

    root.innerHTML = [
      '<div class="min-h-screen flex flex-col bg-background text-on-background">',
      '  <header class="sticky top-0 z-50 h-16 w-full bg-surface-container-low/85 backdrop-blur-md border-b border-outline-variant/50">',
      '    <div class="max-w-7xl mx-auto h-full px-6 flex items-center justify-between">',
      '      <a href="#/" class="flex items-center gap-3 group">',
      '        <div class="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-container to-secondary-container flex items-center justify-center shadow-sm">',
      '          <span class="material-symbols-outlined icon-fill text-on-primary">description</span>',
      '        </div>',
      '        <div class="flex flex-col">',
      '          <span class="text-headline-sm text-on-surface font-bold tracking-tight leading-none">' + escHtml_(appInfo.appName || 'e-SURAT') + '</span>',
      '          <span class="text-label-sm text-primary tracking-wider mt-0.5 uppercase">' + escHtml_(appInfo.appTagline || 'SISTEM PERSURATAN UMKM') + '</span>',
      '        </div>',
      '      </a>',
      '      <nav class="hidden md:flex items-center gap-8">',
      '        <a href="#sec-keunggulan" class="landing-anchor text-label-lg text-on-surface-variant hover:text-primary transition-colors">Fitur</a>',
      '        <a href="#sec-modul" class="landing-anchor text-label-lg text-on-surface-variant hover:text-primary transition-colors">Modul</a>',
      '        <a href="#sec-keunggulan" class="landing-anchor text-label-lg text-on-surface-variant hover:text-primary transition-colors">Keunggulan</a>',
      '        <a href="#sec-panduan" class="landing-anchor text-label-lg text-on-surface-variant hover:text-primary transition-colors">Panduan</a>',
      '      </nav>',
      '      <div class="flex items-center gap-2.5">',
      '        <button type="button" id="btn-toggle-theme-landing" aria-label="Ganti Tema" class="p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-high hover:text-primary transition-colors cursor-pointer">',
      '          <span class="material-symbols-outlined text-[20px]">dark_mode</span>',
      '        </button>',
      '        <a href="#/login" class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary-container text-on-primary text-label-lg font-semibold hover:bg-primary transition-all active:scale-95 shadow-sm">',
      '          <span>Masuk Sistem</span>',
      '          <span class="material-symbols-outlined text-base">arrow_forward</span>',
      '        </a>',
      '      </div>',
      '    </div>',
      '  </header>',

      // HERO SECTION
      '  <section class="relative overflow-hidden bg-gradient-to-b from-background via-surface-container-low to-surface-container py-14 md:py-20">',
      '    <div class="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-primary-container/10 blur-3xl"></div>',
      '    <div class="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-secondary-container/10 blur-3xl"></div>',
      '    <div class="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">',
      '      <div class="lg:col-span-6 flex flex-col items-start">',
      '        <div class="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-container/15 border border-primary/30 mb-6">',
      '          <span class="w-2 h-2 rounded-full bg-tertiary animate-pulse"></span>',
      '          <span class="text-label-sm text-primary uppercase">ARSIP TERKENDALI • TANPA SERVER BERBAYAR</span>',
      '        </div>',
      '        <h1 class="text-3xl sm:text-4xl lg:text-[42px] leading-tight text-on-surface font-extrabold tracking-tight mb-5">',
      '          Satu Pusat Kendali <br class="hidden sm:block" />',
      '          <span class="bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">Surat & Arsip Fisik</span>',
      '        </h1>',
      '        <p class="text-body-lg text-on-surface-variant mb-8 max-w-xl">',
      '          Kelola surat masuk, surat keluar, kontrak kerja sama, hingga berita acara dalam satu sistem digital terpadu. Dilengkapi penomoran otomatis 19 jenis dokumen dan verifikasi QR Code yang sah.',
      '        </p>',
      '        <div class="flex flex-wrap items-center gap-4 mb-8">',
      '          <a href="#/login" class="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-primary-container text-on-primary text-label-lg font-semibold hover:bg-primary transition-all active:scale-95 shadow-md">',
      '            <span>Masuk ke Sistem</span>',
      '            <span class="material-symbols-outlined text-lg">arrow_forward</span>',
      '          </a>',
      '          <a href="#sec-panduan" class="landing-anchor inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-surface-container border border-outline-variant text-on-surface text-label-lg hover:border-primary hover:text-primary transition-all">',
      '            <span class="material-symbols-outlined icon-fill text-lg text-primary">play_arrow</span>',
      '            <span>Lihat Alur Kerja</span>',
      '          </a>',
      '        </div>',
      '        <div class="flex flex-wrap items-center gap-x-6 gap-y-3">',
      '          <div class="flex items-center gap-2"><span class="material-symbols-outlined icon-fill text-tertiary text-lg">check_circle</span><span class="text-label-md text-on-surface-variant">100% Gratis & Tanpa Langganan</span></div>',
      '          <div class="flex items-center gap-2"><span class="material-symbols-outlined icon-fill text-tertiary text-lg">check_circle</span><span class="text-label-md text-on-surface-variant">Verifikasi QR Code Instan</span></div>',
      '          <div class="flex items-center gap-2"><span class="material-symbols-outlined icon-fill text-tertiary text-lg">check_circle</span><span class="text-label-md text-on-surface-variant">Siap Cetak A4 & Thermal</span></div>',
      '        </div>',
      '      </div>',

      // RIGHT HERO MOCKUP CARD + NOMOR SURAT TERAKHIR & STATISTIK LIVE
      '      <div class="lg:col-span-6">',
      '        <div class="glow-card rounded-xl bg-surface-container border border-outline-variant p-6 shadow-2xl relative">',
      '          <div class="flex items-center justify-between pb-4 mb-5 border-b border-outline-variant">',
      '            <div class="flex items-center gap-3">',
      '              <div class="w-8 h-8 rounded-lg bg-primary-container/20 flex items-center justify-center"><span class="material-symbols-outlined text-primary text-lg">dashboard</span></div>',
      '              <div>',
      '                <p class="text-title-md text-on-surface leading-tight">' + escHtml_(appInfo.appName || 'e-SURAT UMKM v2.0') + '</p>',
      '                <p class="font-mono-doc text-xs text-on-surface-variant">LIVE ARCHIVE MONITOR</p>',
      '              </div>',
      '            </div>',
      '            <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-tertiary/15 border border-tertiary/30 text-label-sm text-tertiary">',
      '              <span class="w-1.5 h-1.5 rounded-full bg-tertiary animate-pulse"></span>Sistem Aktif',
      '            </span>',
      '          </div>',

      // NOMOR SURAT KELUAR TERAKHIR (LIVE - TANPA TOMBOL SALIN)
      '          <div class="rounded-lg bg-surface-container-low border border-primary/35 p-4 mb-5">',
      '            <div class="flex items-center justify-between gap-2 mb-1.5">',
      '              <span class="text-label-sm text-on-surface-variant uppercase tracking-wider">Nomor Surat Keluar Terakhir</span>',
      '              <span id="lp-last-jenis" class="px-2 py-0.5 rounded bg-primary/15 text-primary font-mono-doc text-[11px]">LIVE</span>',
      '            </div>',
      '            <code id="lp-last-nomor" class="block font-mono-doc text-base sm:text-lg text-primary font-bold tracking-wide truncate">Memuat nomor terbaru...</code>',
      '            <p id="lp-last-tanggal" class="text-[11px] text-on-surface-variant mt-1">Sinkronisasi data register...</p>',
      '          </div>',

      '          <div class="rounded-lg bg-surface-container-low border border-outline-variant p-4 mb-5">',
      '            <div class="flex items-center justify-between mb-3">',
      '              <span class="text-label-md text-on-surface-variant">Aktivitas Persuratan (7 Hari Terakhir)</span>',
      '              <span class="font-mono-doc text-primary">REAL-TIME</span>',
      '            </div>',
      '            <svg aria-label="Grafik Aktivitas Persuratan" class="w-full h-24 overflow-visible" viewBox="0 0 400 110">',
      '              <defs><linearGradient id="chartFillLanding" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#06b6d4" stop-opacity="0.35"></stop><stop offset="100%" stop-color="#06b6d4" stop-opacity="0.0"></stop></linearGradient></defs>',
      '              <path d="M0,85 C40,75 65,45 105,55 C145,65 170,25 215,35 C260,45 290,18 335,28 C365,34 385,15 400,12 L400,110 L0,110 Z" fill="url(#chartFillLanding)"></path>',
      '              <path d="M0,85 C40,75 65,45 105,55 C145,65 170,25 215,35 C260,45 290,18 335,28 C365,34 385,15 400,12" fill="none" stroke="#4cd7f6" stroke-linecap="round" stroke-width="2.5"></path>',
      '              <circle cx="215" cy="35" fill="#4cd7f6" r="4"></circle>',
      '              <circle cx="335" cy="28" fill="#4edea3" r="4"></circle>',
      '            </svg>',
      '          </div>',

      // 3 KARTU JUMLAH SURAT MASUK, SURAT KELUAR, & KONTRAK
      '          <div class="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">',
      '            <div class="sm:col-span-8 grid grid-cols-3 gap-3">',
      '              <div class="rounded-lg bg-surface-container-low border border-outline-variant p-3 flex flex-col justify-between">',
      '                <span class="text-label-sm text-on-surface-variant">SURAT MASUK</span>',
      '                <span id="lp-stat-masuk" class="text-headline-md text-on-surface font-bold tabular-nums mt-1">-</span>',
      '                <span class="text-label-sm text-tertiary mt-1">Tercatat</span>',
      '              </div>',
      '              <div class="rounded-lg bg-surface-container-low border border-outline-variant p-3 flex flex-col justify-between">',
      '                <span class="text-label-sm text-on-surface-variant">SURAT KELUAR</span>',
      '                <span id="lp-stat-keluar" class="text-headline-md text-on-surface font-bold tabular-nums mt-1">-</span>',
      '                <span class="text-label-sm text-primary mt-1">Terbit</span>',
      '              </div>',
      '              <div class="rounded-lg bg-surface-container-low border border-outline-variant p-3 flex flex-col justify-between">',
      '                <span class="text-label-sm text-on-surface-variant">KONTRAK</span>',
      '                <span id="lp-stat-kontrak" class="text-headline-md text-on-surface font-bold tabular-nums mt-1">-</span>',
      '                <span class="text-label-sm text-tertiary mt-1">PO / SPK / KTR</span>',
      '              </div>',
      '            </div>',
      '            <a href="#/verifikasi?v=' + encodeURIComponent(sampleCode) + '" data-verify-code="' + sampleCode + '" class="verify-sample-link sm:col-span-4 rounded-lg bg-surface-container-low border border-outline-variant hover:border-primary p-3 flex flex-col items-center justify-center text-center transition-all group">',
      '              <div class="w-20 h-20 bg-white p-1.5 rounded-lg shadow-sm flex items-center justify-center overflow-hidden" title="Klik untuk cek verifikasi sampel ' + sampleCode + '">' + qrSvg + '</div>',
      '              <span class="text-label-sm text-on-surface-variant group-hover:text-primary mt-2">Scan untuk verifikasi</span>',
      '            </a>',
      '          </div>',
      '        </div>',
      '      </div>',
      '    </div>',
      '  </section>',

      // KEUNGGULAN UTAMA
      '  <section id="sec-keunggulan" class="py-16 max-w-7xl mx-auto px-6 w-full">',
      '    <div class="text-center mb-12">',
      '      <p class="text-label-sm text-primary uppercase tracking-widest mb-2">KEUNGGULAN UTAMA</p>',
      '      <h2 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Dirancang untuk Kecepatan & Kepatuhan Administrasi</h2>',
      '    </div>',
      '    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">',
      landingFeatureCard('bolt', 'OTOMATIS', 'text-primary bg-primary-container/15 border-primary/30', 'Penomoran Surat Instan', 'Nomor surat keluar global dan kode klasifikasi dibuat atomik bebas duplikasi untuk 19 jenis dokumen.'),
      landingFeatureCard('fact_check', 'STANDAR', 'text-secondary bg-secondary-container/20 border-secondary/30', 'Format Resmi Terstruktur', 'Template surat dinas Doc Engine, kontrak, dan berita acara siap cetak A4 maupun resi thermal 58/80mm.'),
      landingFeatureCard('qr_code_2', 'PUBLIK', 'text-tertiary bg-tertiary-container/15 border-tertiary/30', 'Verifikasi QR Publik', 'Mitra dan klien dapat memindai QR Code pada dokumen tanpa login untuk memastikan keaslian surat.'),
      landingFeatureCard('shield', 'KEAMANAN', 'text-primary bg-primary-container/15 border-primary/30', 'Arsip Terkendali Lokal', 'Data tersimpan aman di Google Sheets & Drive milik Anda dengan audit trail lengkap dan RBAC 3 peran.'),
      '    </div>',
      '  </section>',

      // MODUL TERINTEGRASI
      '  <section id="sec-modul" class="py-14 bg-surface-container-low/60 border-y border-outline-variant/40">',
      '    <div class="max-w-7xl mx-auto px-6">',
      '      <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">',
      '        <div>',
      '          <p class="text-label-sm text-primary uppercase tracking-widest mb-2">MODUL TERINTEGRASI</p>',
      '          <h2 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Semua Kebutuhan Persuratan dalam Satu Ekosistem</h2>',
      '        </div>',
      '        <p class="text-body-md text-on-surface-variant max-w-md">Setiap modul saling terhubung untuk mempercepat disposisi, pelacakan arsip fisik, CRM mitra, dan pelaporan bulanan.</p>',
      '      </div>',
      '      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">',
      landingModuleCard('inbox', 'Surat Masuk', 'Catat setiap surat diterima lengkap dengan nomor agenda otomatis, scan dokumen, dan disposisi digital.', 'DISPOSISI CEPAT & LACAK STATUS'),
      landingModuleCard('outbox', 'Surat Keluar & Doc Engine', 'Buat surat resmi 19 jenis dengan form builder placeholder {{...}}, QR Code, cetak A4 & thermal.', 'PENOMORAN OTOMATIS & QR VALID'),
      landingModuleCard('description', 'Kontrak & Berita Acara', 'Kelola PO, SPK, Kontrak, Addendum, BAP, dan BAST lengkap dengan pengingat kedaluwarsa H-30/H-7.', 'REMINDER MASA BERLAKU KONTRAK'),
      landingModuleCard('archive', 'Arsip Penting & CRM', 'Brankas dokumen legal (RAHASIA/INTERNAL/PUBLIK) serta direktori kontak mitra dan histori interaksi.', 'PENCARIAN KILAT & INDEKS KONTAK'),
      '      </div>',
      '    </div>',
      '  </section>',

      // CEK VERIFIKASI QR PUBLIK & PANDUAN ALUR KERJA
      '  <section id="sec-panduan" class="py-16 max-w-7xl mx-auto px-6 w-full">',
      '    <div class="rounded-2xl bg-surface-container border border-outline-variant p-6 md:p-8 flex flex-col lg:flex-row items-center justify-between gap-6">',
      '      <div>',
      '        <p class="text-label-sm text-primary uppercase tracking-wider mb-1">VERIFIKASI KEASLIAN DOKUMEN</p>',
      '        <h3 class="text-headline-sm text-on-surface font-bold mb-1">Cek Kode Verifikasi Surat Resmi</h3>',
      '        <p class="text-body-sm text-on-surface-variant">Masukkan 10 digit kode verifikasi yang tertera di bawah QR Code surat (contoh: <button type="button" id="btn-sample-qr-code" class="font-mono-doc text-primary underline cursor-pointer">' + sampleCode + '</button>).</p>',
      '      </div>',
      '      <form id="landing-qr-form" class="flex w-full lg:w-auto gap-2">',
      '        <input id="landing-qr-input" type="text" placeholder="Masukkan Kode (cth: ' + sampleCode + ')" class="flex-1 lg:w-72 h-11 px-4 rounded-lg bg-background border border-outline-variant text-on-surface font-mono-doc uppercase focus:outline-none focus:border-primary" required />',
      '        <button type="submit" class="h-11 px-5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary transition-all cursor-pointer shrink-0">Cek Kode</button>',
      '      </form>',
      '    </div>',
      '  </section>',

      renderSharedFooter(),
      '</div>'
    ].join('');

    const btnTheme = document.getElementById('btn-toggle-theme-landing');
    if (btnTheme) {
      btnTheme.onclick = function () {
        if (window.AppUI && typeof window.AppUI.toggleTheme === 'function') {
          window.AppUI.toggleTheme();
        }
      };
    }

    const btnSample = document.getElementById('btn-sample-qr-code');
    const qrInput = document.getElementById('landing-qr-input');
    if (btnSample && qrInput) {
      btnSample.onclick = function () {
        qrInput.value = sampleCode;
        qrInput.focus();
      };
    }

    root.querySelectorAll('.landing-anchor').forEach(function (a) {
      a.onclick = function (e) {
        const href = a.getAttribute('href') || '';
        if (href.charAt(0) === '#') {
          e.preventDefault();
          const target = document.querySelector(href);
          if (target) target.scrollIntoView({ behavior: 'smooth' });
        }
      };
    });

    const form = document.getElementById('landing-qr-form');
    if (form && qrInput) {
      form.onsubmit = function (e) {
        e.preventDefault();
        const code = (qrInput.value || '').trim().toUpperCase();
        if (code) window.location.hash = '#/verifikasi?v=' + encodeURIComponent(code);
      };
    }

    loadLandingPublicStats();
  }

  async function loadLandingPublicStats() {
    const applyStats = function (d) {
      if (!d) return;
      const elNomor = document.getElementById('lp-last-nomor');
      const elJenis = document.getElementById('lp-last-jenis');
      const elTgl = document.getElementById('lp-last-tanggal');

      if (elNomor) elNomor.textContent = d.lastNomorSurat || '-';
      if (elJenis) elJenis.textContent = 'JENIS: ' + (d.lastKodeJenis || '-');
      if (elTgl) {
        elTgl.textContent = (d.lastTanggal && d.lastTanggal !== '-')
          ? ('Terbit terakhir: ' + fmtDateSafe_(d.lastTanggal))
          : 'Nomor surat otomatis siap digunakan';
      }

      const elMasuk = document.getElementById('lp-stat-masuk');
      const elKeluar = document.getElementById('lp-stat-keluar');
      const elKontrak = document.getElementById('lp-stat-kontrak');
      if (elMasuk) elMasuk.textContent = Number(d.totalSuratMasuk || 0).toLocaleString('id-ID');
      if (elKeluar) elKeluar.textContent = Number(d.totalSuratKeluar || 0).toLocaleString('id-ID');
      if (elKontrak) elKontrak.textContent = Number(d.totalKontrak || 0).toLocaleString('id-ID');
    };

    try {
      if (window.API && typeof window.API.call === 'function') {
        const res = await window.API.call('getPublicStats', {});
        if (res && res.success && res.data) {
          applyStats(res.data);
          return;
        }
      }
    } catch (e) { /* fallback ke cache lokal */ }

    const getCache = (window.API && typeof window.API.getCached === 'function')
      ? function (k) { return window.API.getCached(k, 3600000); }
      : function () { return null; };

    const sk = getCache('surat_keluar_list') || [];
    const sm = getCache('surat_masuk_list') || [];
    const kt = getCache('kontrak_list') || [];
    const last = Array.isArray(sk) && sk.length ? sk[sk.length - 1] : null;

    applyStats({
      lastNomorSurat: last ? last.nomorSurat : '001/SK/UMKM/XII/2026',
      lastKodeJenis: last ? last.kodeJenis : 'SK',
      lastTanggal: last ? last.tanggalSurat : new Date().toISOString().slice(0, 10),
      totalSuratKeluar: Array.isArray(sk) ? sk.length : 0,
      totalSuratMasuk: Array.isArray(sm) ? sm.length : 0,
      totalKontrak: Array.isArray(kt) ? kt.length : 0
    });
  }

  function landingFeatureCard(icon, badge, badgeCls, title, desc) {
    return [
      '<div class="glow-card rounded-xl bg-surface-container border border-outline-variant p-6 flex flex-col gap-4">',
      '  <div class="flex items-center justify-between">',
      '    <div class="w-10 h-10 rounded-lg bg-surface-container-high border border-outline-variant flex items-center justify-center"><span class="material-symbols-outlined text-primary">' + escHtml_(icon) + '</span></div>',
      '    <span class="px-2.5 py-0.5 rounded-full border text-label-sm ' + escHtml_(badgeCls) + '">' + escHtml_(badge) + '</span>',
      '  </div>',
      '  <div>',
      '    <h3 class="text-title-md text-on-surface font-semibold mb-1.5">' + escHtml_(title) + '</h3>',
      '    <p class="text-body-sm text-on-surface-variant leading-relaxed">' + escHtml_(desc) + '</p>',
      '  </div>',
      '</div>'
    ].join('');
  }

  function landingModuleCard(icon, title, desc, footerTag) {
    return [
      '<div class="glow-card rounded-xl bg-surface-container border border-outline-variant p-6 flex items-start gap-4">',
      '  <div class="w-11 h-11 rounded-xl bg-primary-container/15 border border-primary/30 flex items-center justify-center shrink-0">',
      '    <span class="material-symbols-outlined text-primary">' + escHtml_(icon) + '</span>',
      '  </div>',
      '  <div class="flex flex-col gap-2">',
      '    <h3 class="text-title-md text-on-surface font-semibold">' + escHtml_(title) + '</h3>',
      '    <p class="text-body-sm text-on-surface-variant">' + escHtml_(desc) + '</p>',
      '    <span class="font-mono-doc text-[11px] text-primary tracking-wider uppercase mt-1">' + escHtml_(footerTag) + '</span>',
      '  </div>',
      '</div>'
    ].join('');
  }

  // --------------------------------------------------------------------------
  // W-02: QR VERIFICATION PUBLIC PAGE (qr_verification_page_public)
  // --------------------------------------------------------------------------
  async function renderQrVerify(root, kode) {
    if (!root) return;
    destroyTrendChart_();

    const clean = String(kode || '').trim().toUpperCase();
    root.innerHTML = [
      '<div class="min-h-screen flex flex-col bg-gradient-to-b from-background via-surface-container-low to-background text-on-surface">',
      '  <header class="w-full max-w-7xl mx-auto px-6 pt-6 flex items-center justify-between">',
      '    <a href="#/" class="inline-flex items-center gap-2 text-primary text-label-lg hover:text-primary-fixed transition-colors">← Kembali ke Beranda</a>',
      '    <a href="#/login" class="text-label-md text-on-surface-variant hover:text-primary">Masuk Admin</a>',
      '  </header>',
      '  <main id="qr-verify-main" class="flex-1 flex flex-col items-center justify-center px-4 py-10">',
      '    <div class="w-full max-w-[600px] bg-surface-container-low/90 border border-outline-variant rounded-xl p-8 text-center">',
      '      <div class="w-12 h-12 mx-auto rounded-full bg-primary/15 flex items-center justify-center animate-pulse mb-4"><span class="material-symbols-outlined text-primary">verified_user</span></div>',
      '      <p class="text-body-md text-on-surface-variant">Memverifikasi keaslian dokumen <span class="font-mono-doc text-primary">' + escHtml_(clean) + '</span>...</p>',
      '    </div>',
      '  </main>',
      renderSharedFooter(),
      '</div>'
    ].join('');

    let res = null;
    try {
      res = (window.API && typeof window.API.call === 'function')
        ? await window.API.call('verifikasiDokumen', { kode: clean })
        : null;
    } catch (err) {
      res = { success: false, message: err && err.message ? err.message : 'Gagal menghubungi layanan verifikasi.' };
    }

    const main = document.getElementById('qr-verify-main');
    if (!main) return;

    if (!res || !res.success || !res.data) {
      main.innerHTML = [
        '<section class="w-full max-w-[600px] bg-surface-container-low/90 border border-error/40 rounded-xl p-8 md:p-10 text-center shadow-2xl">',
        '  <div class="w-16 h-16 mx-auto rounded-full bg-error/15 border border-error/40 flex items-center justify-center mb-4"><span class="material-symbols-outlined text-error text-4xl">gpp_bad</span></div>',
        '  <h2 class="text-headline-md text-on-surface font-bold mb-2">Dokumen Tidak Ditemukan</h2>',
        '  <p class="text-body-md text-on-surface-variant mb-6">' + escHtml_((res && res.message) || 'Kode verifikasi tidak terdaftar.') + '</p>',
        '  <a href="#/" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary">Kembali ke Beranda</a>',
        '</section>'
      ].join('');
      return;
    }

    const d = res.data;
    const verifiedCode = String(d.kodeVerifikasi || clean || '').toUpperCase();
    const isDitarik = String(d.status || '').toUpperCase() === 'DITARIK';
    const badgeHtml = isDitarik
      ? '<div class="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-error/15 border border-error/40 text-error text-title-md font-semibold mb-6">✕ DOKUMEN DITARIK</div>'
      : '<div class="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-tertiary/15 border border-tertiary/40 text-tertiary text-title-md font-semibold mb-6">✓ TERBIT — DOKUMEN VALID</div>';

    const verifyUrl = buildVerifyUrl_(verifiedCode);
    const qrSvg = (window.DocEngine && typeof window.DocEngine.renderQrSvg === 'function')
      ? window.DocEngine.renderQrSvg(verifyUrl, 130)
      : '';

    main.innerHTML = [
      '<section class="w-full max-w-[600px] bg-surface-container-low/90 backdrop-blur-xl border border-outline-variant rounded-xl p-8 md:p-10 shadow-2xl">',
      '  <div class="flex flex-col items-center text-center">',
      '    <div class="w-16 h-16 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center mb-4"><span class="material-symbols-outlined icon-fill text-primary text-4xl">verified_user</span></div>',
      '    <h2 class="text-headline-md text-on-surface font-bold mb-3">Verifikasi Dokumen Resmi</h2>',
      '    <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg bg-primary/10 border border-primary/30 text-primary font-mono-doc text-base tracking-wider mb-5">Kode: ' + escHtml_(verifiedCode) + '</div>',
      badgeHtml,
      '  </div>',
      (isDitarik && d.alasanTarik) ? '<div class="mb-6 p-4 rounded-lg bg-error-container/30 border border-error/40 text-left text-body-sm text-error"><strong>Alasan Penarikan:</strong> ' + escHtml_(d.alasanTarik) + '</div>' : '',
      '  <div class="w-full h-px bg-outline-variant/60 mb-6"></div>',
      '  <div class="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">',
      '    <div><span class="block text-label-sm text-on-surface-variant uppercase mb-1">Nomor Dokumen</span><span class="font-mono-doc text-on-surface">' + escHtml_(d.nomorDokumen || '-') + '</span></div>',
      '    <div><span class="block text-label-sm text-on-surface-variant uppercase mb-1">Jenis Dokumen</span><span class="text-body-md text-on-surface font-medium">' + escHtml_(d.jenisDokumen || '-') + '</span></div>',
      '    <div><span class="block text-label-sm text-on-surface-variant uppercase mb-1">Tanggal Terbit</span><span class="font-mono-doc text-on-surface">' + escHtml_(d.tanggal || '-') + '</span></div>',
      '    <div><span class="block text-label-sm text-on-surface-variant uppercase mb-1">Perihal</span><span class="text-body-md text-on-surface font-medium">' + escHtml_(d.perihal || '-') + '</span></div>',
      '    <div class="sm:col-span-2 pt-3 border-t border-outline-variant/40"><span class="block text-label-sm text-on-surface-variant uppercase mb-1">Pejabat Penandatangan</span><span class="text-body-md text-on-surface font-medium">' + escHtml_(d.pejabatNama || '-') + (d.pejabatJabatan ? ' — ' + escHtml_(d.pejabatJabatan) : '') + '</span></div>',
      '  </div>',
      '  <div class="pt-4 border-t border-outline-variant/60 text-center">',
      '    <p class="text-body-sm text-outline italic">Verifikasi ini hanya memastikan keaslian nomor surat. Pastikan dokumen fisik sesuai dengan data yang ditampilkan.</p>',
      '  </div>',
      '</section>',
      '<div class="mt-8 flex flex-col items-center gap-3">',
      '  <div class="p-3 rounded-xl bg-white border border-outline-variant shadow-lg">' + qrSvg + '</div>',
      '  <span class="text-label-md text-on-surface-variant">Scan untuk verifikasi ulang</span>',
      '</div>'
    ].join('');
  }

  // --------------------------------------------------------------------------
  // W-03: LOGIN PAGE (login_page_e_surat_umkm_v2.0)
  // --------------------------------------------------------------------------
  function renderLogin(root) {
    if (!root) return;
    destroyTrendChart_();

    const simMode = !(window.API && typeof window.API.isGasConfigured === 'function' && window.API.isGasConfigured());
    root.innerHTML = [
      '<div class="min-h-screen flex flex-col items-center justify-center p-4 bg-background ambient-cyan-glow">',
      '  <div class="w-full max-w-[400px] flex flex-col items-center">',
      '    <a href="#/" class="flex flex-col items-center mb-6 group">',
      '      <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-secondary-container flex items-center justify-center mb-3 shadow-lg shadow-primary/20">',
      '        <span class="material-symbols-outlined icon-fill text-on-primary text-2xl">description</span>',
      '      </div>',
      '      <h1 class="text-headline-md text-on-surface font-bold tracking-tight text-center">e-SURAT UMKM v2.0</h1>',
      '    </a>',
      '    <div class="w-full bg-surface-container border border-outline-variant rounded-xl p-7 sm:p-8 shadow-2xl">',
      '      <h2 class="text-headline-sm text-on-surface font-semibold mb-5">Masuk ke Sistem</h2>',
      '      <div id="login-error-box" class="hidden mb-4 p-3 rounded-lg bg-error-container/40 border border-error/40 text-error text-body-sm"></div>',
      '      <form id="login-form" class="space-y-4">',
      '        <div>',
      '          <label for="login-username" class="block text-label-md text-on-surface-variant mb-1.5">Username</label>',
      '          <input id="login-username" type="text" autocomplete="username" placeholder="Masukkan username Anda" required class="w-full h-11 px-4 bg-background border border-outline-variant rounded-lg text-body-md text-on-surface placeholder-outline focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/25" />',
      '        </div>',
      '        <div>',
      '          <label for="login-password" class="block text-label-md text-on-surface-variant mb-1.5">Password</label>',
      '          <div class="relative">',
      '            <input id="login-password" type="password" autocomplete="current-password" placeholder="Masukkan password Anda" required class="w-full h-11 pl-4 pr-11 bg-background border border-outline-variant rounded-lg text-body-md text-on-surface placeholder-outline focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/25" />',
      '            <button type="button" id="toggle-pass-vis" aria-label="Tampilkan Password" class="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary cursor-pointer">',
      '              <span class="material-symbols-outlined text-[20px]">visibility</span>',
      '            </button>',
      '          </div>',
      '        </div>',
      '        <div class="flex items-center justify-between text-body-sm">',
      '          <label class="inline-flex items-center gap-2 text-on-surface-variant cursor-pointer">',
      '            <input id="login-remember" type="checkbox" class="rounded border-outline-variant bg-background text-primary-container focus:ring-primary" />',
      '            <span>Ingat saya</span>',
      '          </label>',
      '          <button type="button" id="btn-forgot-pass" class="text-primary hover:underline cursor-pointer">Lupa password?</button>',
      '        </div>',
      '        <button type="submit" id="btn-login-submit" class="w-full h-11 rounded-lg bg-primary-container text-on-primary font-bold tracking-wide hover:bg-primary transition-all active:scale-[0.98] cursor-pointer">MASUK</button>',
      '      </form>',
      '      <div class="my-5 flex items-center gap-3"><div class="flex-1 h-px bg-outline-variant/60"></div><span class="text-label-sm text-outline">atau</span><div class="flex-1 h-px bg-outline-variant/60"></div></div>',
      '      <p class="text-center text-body-sm text-on-surface-variant">Belum punya akses? <a href="#/" class="text-primary hover:underline">Kembali ke Beranda</a></p>',
      '    </div>',
      simMode ? [
        '<div class="mt-4 w-full p-4 rounded-xl bg-surface-container-low border border-primary/30 text-body-sm">',
        '  <div class="flex items-center gap-2 text-primary font-semibold mb-2"><span class="material-symbols-outlined text-[18px]">science</span> Mode Simulasi Lokal (GAS_URL belum diisi)</div>',
        '  <p class="text-on-surface-variant text-xs mb-3">Pilih peran cepat untuk menguji antarmuka & RBAC secara lokal (isi sandi bebas min. 4 karakter):</p>',
        '  <div class="grid grid-cols-3 gap-2">',
        '    <button type="button" data-sim-user="superadmin" class="sim-fill-btn py-1.5 px-2 rounded-lg bg-surface-container border border-outline-variant hover:border-primary text-xs font-medium text-on-surface cursor-pointer">Super Admin</button>',
        '    <button type="button" data-sim-user="admin" class="sim-fill-btn py-1.5 px-2 rounded-lg bg-surface-container border border-outline-variant hover:border-primary text-xs font-medium text-on-surface cursor-pointer">Admin</button>',
        '    <button type="button" data-sim-user="staff" class="sim-fill-btn py-1.5 px-2 rounded-lg bg-surface-container border border-outline-variant hover:border-primary text-xs font-medium text-on-surface cursor-pointer">Staff</button>',
        '  </div>',
        '</div>'
      ].join('') : '',
      '    <p class="mt-5 text-label-md text-outline text-center">Sesi akan otomatis berakhir setelah 15 menit tidak aktif</p>',
      '  </div>',
      '</div>'
    ].join('');

    const passInput = document.getElementById('login-password');
    const userInput = document.getElementById('login-username');
    const loginForm = document.getElementById('login-form');
    const toggleBtn = document.getElementById('toggle-pass-vis');
    const forgotBtn = document.getElementById('btn-forgot-pass');

    if (toggleBtn && passInput) {
      toggleBtn.onclick = function () {
        const isPass = passInput.type === 'password';
        passInput.type = isPass ? 'text' : 'password';
        const iconEl = toggleBtn.querySelector('span');
        if (iconEl) iconEl.textContent = isPass ? 'visibility_off' : 'visibility';
      };
    }

    if (forgotBtn) {
      forgotBtn.onclick = function () {
        showToast_('Hubungi Super Admin untuk reset password, atau jalankan RESET_PASSWORD_SUPERADMIN() di Editor GAS.', 'info');
      };
    }

    root.querySelectorAll('.sim-fill-btn').forEach(function (btn) {
      btn.onclick = function () {
        if (userInput) userInput.value = btn.getAttribute('data-sim-user') || '';
        if (passInput) passInput.value = 'Preview2026!';
        if (loginForm) {
          if (typeof loginForm.requestSubmit === 'function') {
            loginForm.requestSubmit();
          } else {
            loginForm.dispatchEvent(new Event('submit', { cancelable: true }));
          }
        }
      };
    });

    if (loginForm) {
      loginForm.onsubmit = async function (e) {
        e.preventDefault();
        const btn = document.getElementById('btn-login-submit');
        const errBox = document.getElementById('login-error-box');
        const rememberEl = document.getElementById('login-remember');

        if (errBox) errBox.classList.add('hidden');
        if (btn) {
          btn.disabled = true;
          btn.textContent = 'MEMPROSES...';
        }

        try {
          const res = await window.API.call('loginUser', {
            username: userInput ? userInput.value.trim() : '',
            password: passInput ? passInput.value : ''
          });
          if (!res || !res.success || !res.data) {
            if (errBox) {
              errBox.textContent = (res && res.message) || 'Login gagal.';
              errBox.classList.remove('hidden');
            }
            if (btn) {
              btn.disabled = false;
              btn.textContent = 'MASUK';
            }
            return;
          }

          const remember = !!(rememberEl && rememberEl.checked);
          if (window.Auth && typeof window.Auth.setSession === 'function') {
            window.Auth.setSession(res.data.token, res.data.user, res.data.boot, remember);
          }
          if (window.StrukPrinter && res.data.boot && res.data.boot.struk && typeof window.StrukPrinter.pasang === 'function') {
            window.StrukPrinter.pasang({
              templates: res.data.boot.struk.templates,
              server: res.data.boot.struk.printer,
              appUrl: getBaseAppUrl_()
            });
          }

          const displayName = (res.data.user && (res.data.user.nama || res.data.user.username)) || 'Pengguna';
          showToast_('Selamat datang, ' + displayName + '!', 'success');
          window.location.hash = '#/dashboard';
        } catch (err) {
          if (errBox) {
            errBox.textContent = (err && err.message) || 'Gagal menghubungi server.';
            errBox.classList.remove('hidden');
          }
          if (btn) {
            btn.disabled = false;
            btn.textContent = 'MASUK';
          }
        }
      };
    }
  }

  // --------------------------------------------------------------------------
  // W-05: ADMIN DASHBOARD (admin_dashboard_e_surat_umkm_v2.0)
  // --------------------------------------------------------------------------
  async function renderDashboard(container) {
    if (!container) return;
    destroyTrendChart_();

    const boot = (window.API && typeof window.API.getCached === 'function')
      ? window.API.getCached('boot', 3600000)
      : null;

    if (boot && boot.dashboard) {
      paintDashboard(container, boot.dashboard);
    } else {
      container.innerHTML = '<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">' + '<div class="h-32 rounded-xl skeleton"></div>'.repeat(4) + '</div>';
    }

    if (window.API && typeof window.API.swr === 'function') {
      window.API.swr('dashboard_summary', function () {
        return window.API.call('getDashboardSummary', {});
      }, function (data) {
        if (!data || !container.isConnected) return;
        if (document.getElementById('dash-root-marker') || !boot) {
          paintDashboard(container, data);
        }
      }, 60000);
    }
  }

  function isAdminUser_() {
    return !!(window.Auth && typeof window.Auth.isAdmin === 'function' && window.Auth.isAdmin());
  }

  function paintDashboard(container, dash) {
    if (!container) return;
    dash = dash || {};
    const kpi = dash.kpi || {};
    const dist = dash.distribusi || {};
    const totalDist = Object.keys(dist).reduce(function (acc, k) {
      return acc + (Number(dist[k]) || 0);
    }, 0) || 1;

    const distEntries = Object.keys(dist).map(function (k) {
      const num = Number(dist[k]) || 0;
      return { kode: k, jumlah: num, pct: Math.round((num / totalDist) * 100) };
    }).sort(function (a, b) {
      return b.jumlah - a.jumlah;
    }).slice(0, 5);

    const logs = Array.isArray(dash.aktivitasTerbaru) ? dash.aktivitasTerbaru : [];
    const totalDokumenTerarsip = Number(
      kpi.totalDokumenTerarsip !== undefined ? kpi.totalDokumenTerarsip : (kpi.arsipAktif || 0)
    );
    const tenggat7Hari = Number(
      kpi.tenggat7Hari !== undefined ? kpi.tenggat7Hari : (kpi.kontrakAkanBerakhir || 0)
    );
    const jumlahTerlambat = Number(kpi.jumlahTerlambat || 0);
    const sedangDipinjam = Number(kpi.sedangDipinjam || 0);

    const rawRadarItems = Array.isArray(dash.radarTenggat) && dash.radarTenggat.length
      ? dash.radarTenggat
      : [
          {
            judul: 'WP KR 01 Gunung Raya — 0001.PJ/DAN.01.03/F13070000/2026',
            kode: '',
            tanggal: '2026-12-08',
            sumber: 'Legalitas',
            sisa: '1h',
            status: 'Segera'
          },
          {
            judul: 'Jamlak KR 01 Gunung Raya Add 1 — BG77226461934',
            kode: '',
            tanggal: '2026-12-19',
            sumber: 'Legalitas',
            sisa: '12h',
            status: 'Aman'
          }
        ];

    const snoozedMap = getSnoozedRadarMap_();
    const radarItems = rawRadarItems.map(function (r, idx) {
      const stableKey = String((r.id || r.kode || '') + '|' + (r.judul || '') + '|' + (r.tanggal || '') + '|' + idx);
      return Object.assign({}, r, { _radarKey: stableKey });
    }).filter(function (r) {
      return !snoozedMap[r._radarKey];
    });

    const snoozedCount = Object.keys(snoozedMap).length;
    const isAdmin = isAdminUser_();
    const lihatSemuaHref = (radarItems.length && String(radarItems[0].sumber || '').toLowerCase() === 'kontrak')
      ? '#/kontrak'
      : '#/arsip';

    container.innerHTML = [
      '<div id="dash-root-marker" class="space-y-6">',
      '  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">',
      '    <div>',
      '      <h1 class="text-headline-md md:text-headline-lg text-on-surface font-bold">Dashboard</h1>',
      '      <p class="text-body-sm text-on-surface-variant">Ringkasan operasional persuratan dan arsip digital UMKM Anda.</p>',
      '    </div>',
      '    <div class="flex flex-wrap items-center gap-2.5">',
      '      <button id="btn-scroll-radar" type="button" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface-container border border-primary/40 text-primary font-semibold hover:bg-primary/15 transition-all cursor-pointer">',
      '        <span class="material-symbols-outlined text-[18px]">notifications_active</span>',
      '        <span>Radar Tenggat</span>',
      '        <span class="px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-label-sm tabular-nums">' + radarItems.length + '</span>',
      '      </button>',
      isAdmin
        ? '<a href="#/surat-keluar?new=1" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary transition-all shadow-sm"><span class="material-symbols-outlined text-[18px]">add</span><span>Buat Surat</span></a>'
        : '<a href="#/surat-masuk?new=1" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary transition-all shadow-sm"><span class="material-symbols-outlined text-[18px]">add</span><span>Catat Surat Masuk</span></a>',
      '    </div>',
      '  </div>',

      // 4 KPI CARDS UTAMA
      '  <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">',
      kpiCard('Surat Masuk', kpi.suratMasukTotal || 0, '+' + (kpi.suratMasukBulanIni || 0) + ' bln ini', 'Bulan berjalan tercatat', 'inbox', 'border-l-primary', 'text-primary'),
      kpiCard('Surat Keluar', kpi.suratKeluarTotal || 0, '+' + (kpi.suratKeluarBulanIni || 0) + ' terbit', 'Penomoran global atomik', 'outbox', 'border-l-secondary', 'text-secondary'),
      kpiCard('Kontrak Aktif', kpi.kontrakAktif || 0, (kpi.kontrakAkanBerakhir || 0) + ' H-30', (kpi.kontrakAkanBerakhir || 0) + ' kontrak mendekati jatuh tempo', 'description', 'border-l-tertiary', 'text-tertiary'),
      kpiCard('Arsip Penting', kpi.arsipAktif || 0, 'QR Valid', 'Dokumen legal & sertifikasi aktif', 'archive', 'border-l-error', 'text-error'),
      '  </div>',

      // 3 KARTU RINGKASAN ARSIP, TENGGAT & PEMINJAMAN
      '  <div class="grid grid-cols-1 md:grid-cols-3 gap-5">',
      archivedTotalCard(totalDokumenTerarsip),
      upcomingDeadlineCard(tenggat7Hari, jumlahTerlambat),
      borrowedStatusCard(sedangDipinjam, jumlahTerlambat),
      '  </div>',

      // CHARTS ROW
      '  <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">',
      '    <div class="lg:col-span-8 rounded-xl bg-surface-container border border-outline-variant p-6">',
      '      <div class="flex flex-wrap items-center justify-between gap-2 mb-4">',
      '        <div>',
      '          <h2 class="text-title-md text-on-surface font-semibold">Tren Surat Masuk vs Keluar</h2>',
      '          <p class="text-body-sm text-on-surface-variant">Perbandingan volume dokumen 9 bulan terakhir</p>',
      '        </div>',
      '        <div class="flex items-center gap-4 text-label-md">',
      '          <span class="inline-flex items-center gap-1.5 text-on-surface-variant"><span class="w-2.5 h-2.5 rounded-full bg-primary"></span>Surat Masuk</span>',
      '          <span class="inline-flex items-center gap-1.5 text-on-surface-variant"><span class="w-2.5 h-2.5 rounded-full bg-secondary"></span>Surat Keluar</span>',
      '        </div>',
      '      </div>',
      '      <div class="h-64"><canvas id="chart-tren-surat"></canvas></div>',
      '    </div>',
      '    <div class="lg:col-span-4 rounded-xl bg-surface-container border border-outline-variant p-6 flex flex-col justify-between">',
      '      <div>',
      '        <h2 class="text-title-md text-on-surface font-semibold">Distribusi Jenis Surat</h2>',
      '        <p class="text-body-sm text-on-surface-variant mb-5">Proporsi kategori dokumen keluar</p>',
      '        <div class="space-y-4">' + (distEntries.length ? distEntries.map(function (it, idx) {
        const barColors = ['bg-primary', 'bg-secondary', 'bg-tertiary', 'bg-amber-400', 'bg-error'];
        const pctSafe = Math.max(0, Math.min(100, Number(it.pct) || 0));
        return [
          '<div>',
          '  <div class="flex items-center justify-between text-body-sm mb-1.5">',
          '    <span class="text-on-surface font-medium">' + escHtml_(it.kode) + '</span>',
          '    <span class="font-mono-doc text-primary tabular-nums">' + pctSafe + '% (' + Number(it.jumlah || 0).toLocaleString('id-ID') + ')</span>',
          '  </div>',
          '  <div class="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden">',
          '    <div class="h-full rounded-full ' + barColors[idx % barColors.length] + '" style="width:' + pctSafe + '%"></div>',
          '  </div>',
          '</div>'
        ].join('');
      }).join('') : '<p class="text-body-sm text-on-surface-variant">Belum ada data surat keluar.</p>') + '</div>',
      '      </div>',
      '      <a href="#/laporan" class="mt-6 inline-flex items-center gap-1.5 text-label-md text-primary hover:underline">Buka Laporan Lengkap →</a>',
      '    </div>',
      '  </div>',

      // PERGERAKAN DOKUMEN TERBARU & RADAR TENGGAT GABUNGAN
      '  <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">',
      '    <div class="lg:col-span-5 rounded-2xl bg-[#0b152a] border border-outline-variant/70 p-6">',
      '      <div class="flex items-center justify-between gap-2 mb-5">',
      '        <h2 class="text-headline-sm text-on-surface font-bold">Pergerakan Dokumen Terbaru</h2>',
      isAdmin
        ? '<a href="#/pengaturan/log" class="text-label-md text-on-surface-variant hover:text-primary transition-colors">Lihat Semua →</a>'
        : '<a href="#/surat-keluar" class="text-label-md text-on-surface-variant hover:text-primary transition-colors">Lihat Semua →</a>',
      '      </div>',
      '      <div class="divide-y divide-outline-variant/30">' + (logs.length ? logs.slice(0, 5).map(function (l) {
        const badgeText = String(l.statusLabel || l.aksi || 'AKTIF').toUpperCase();
        return [
          '<div class="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">',
          '  <div class="min-w-0">',
          '    <p class="text-body-md text-on-surface font-semibold truncate">' + escHtml_(l.judul || l.detail || l.aksi || '-') + '</p>',
          '    <p class="text-body-sm text-on-surface-variant mt-0.5 truncate">Oleh ' + escHtml_(l.pelaku || l.username || 'Sistem') + ' • ' + escHtml_(fmtDateTimeSafe_(l.waktu)) + '</p>',
          '  </div>',
          '  <span class="shrink-0 px-3 py-1 rounded-full bg-primary/15 border border-primary/50 text-primary text-[11px] font-bold tracking-wider uppercase">' + escHtml_(badgeText) + '</span>',
          '</div>'
        ].join('');
      }).join('') : '<p class="py-8 text-center text-body-sm text-on-surface-variant">Belum ada pergerakan dokumen terbaru.</p>') + '</div>',
      '    </div>',

      '    <div id="radar-tenggat-section" class="lg:col-span-7 rounded-2xl bg-[#0b152a] border border-outline-variant/70 p-6">',
      '      <div class="flex flex-wrap items-center justify-between gap-2 mb-5">',
      '        <div class="flex items-center gap-2.5">',
      '          <h2 class="text-headline-sm text-on-surface font-bold">Radar Tenggat Gabungan</h2>',
      snoozedCount > 0 ? '<button id="btn-reset-snooze" type="button" class="px-2.5 py-1 rounded-lg bg-surface-container border border-outline-variant text-xs text-primary hover:border-primary cursor-pointer">Tampilkan ' + snoozedCount + ' Tertunda</button>' : '',
      '        </div>',
      '        <div class="flex items-center gap-3">',
      isAdmin ? '<button id="btn-kirim-email-radar" type="button" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/15 border border-primary/40 text-primary text-xs font-semibold hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"><span class="material-symbols-outlined text-[15px]">mail</span><span>Kirim Email</span></button>' : '',
      '          <a href="' + lihatSemuaHref + '" class="text-label-md text-on-surface-variant hover:text-primary transition-colors">Lihat Semua →</a>',
      '        </div>',
      '      </div>',
      '      <div class="overflow-x-auto">',
      '        <table class="w-full text-left border-collapse">',
      '          <thead><tr class="text-[11px] text-on-surface-variant uppercase tracking-wider border-b border-outline-variant/40">',
      '            <th class="pb-3 pr-3 font-semibold">DOKUMEN / TUGAS</th>',
      '            <th class="pb-3 px-2.5 font-semibold">SUMBER</th>',
      '            <th class="pb-3 px-2.5 font-semibold whitespace-nowrap">TENGGAT</th>',
      '            <th class="pb-3 px-2.5 font-semibold text-center">SISA</th>',
      '            <th class="pb-3 px-2.5 font-semibold text-center">STATUS</th>',
      '            <th class="pb-3 pl-2.5 font-semibold text-right">AKSI</th>',
      '          </tr></thead>',
      '          <tbody class="divide-y divide-outline-variant/30 text-body-sm">' + (radarItems.length ? radarItems.slice(0, 6).map(function (r) {
        const st = String(r.status || 'Aman');
        const isUrgent = /segera|terlambat|kritis/i.test(st);
        const sisaCls = isUrgent
          ? 'bg-rose-500/15 border border-rose-500/50 text-rose-400'
          : 'bg-emerald-500/15 border border-emerald-500/50 text-emerald-400';
        const statusCls = isUrgent
          ? 'bg-amber-500/15 border border-amber-500/40 text-amber-300'
          : 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300';
        const subTitle = r.kode || '';
        return [
          '<tr class="hover:bg-primary/5 transition-colors">',
          '  <td class="py-3.5 pr-3">',
          '    <p class="text-on-surface font-semibold leading-snug">' + escHtml_(r.judul || '-') + '</p>',
          subTitle ? '    <p class="font-mono-doc text-[11px] text-on-surface-variant mt-0.5">' + escHtml_(subTitle) + '</p>' : '',
          '  </td>',
          '  <td class="py-3.5 px-2.5 text-on-surface-variant whitespace-nowrap">' + escHtml_(r.sumber || 'Legalitas') + '</td>',
          '  <td class="py-3.5 px-2.5 font-mono-doc text-xs text-on-surface whitespace-nowrap">' + escHtml_(r.tanggal || '-') + '</td>',
          '  <td class="py-3.5 px-2.5 text-center"><span class="inline-flex items-center justify-center w-8 h-8 rounded-full font-mono-doc text-xs font-bold ' + sisaCls + '">' + escHtml_(r.sisa || '1h') + '</span></td>',
          '  <td class="py-3.5 px-2.5 text-center whitespace-nowrap"><span class="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ' + statusCls + '">' + escHtml_(st) + '</span></td>',
          '  <td class="py-3.5 pl-2.5 text-right whitespace-nowrap"><button type="button" data-snooze-key="' + escHtml_(r._radarKey) + '" class="btn-tunda-radar px-3 py-1.5 rounded-lg bg-[#112040] hover:bg-primary/20 border border-sky-400/35 text-xs font-semibold text-on-surface transition-colors cursor-pointer">Tunda</button></td>',
          '</tr>'
        ].join('');
      }).join('') : '<tr><td colspan="6" class="py-8 text-center text-on-surface-variant">Tidak ada item tenggat aktif saat ini.</td></tr>') + '</tbody>',
      '        </table>',
      '      </div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');

    const btnScrollRadar = document.getElementById('btn-scroll-radar');
    if (btnScrollRadar) {
      btnScrollRadar.onclick = function () {
        const sec = document.getElementById('radar-tenggat-section');
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
    }

    container.querySelectorAll('.btn-tunda-radar').forEach(function (btn) {
      btn.onclick = function () {
        const key = btn.getAttribute('data-snooze-key');
        snoozeRadarItem_(key, 24);
        paintDashboard(container, dash);
        showToast_('Item tenggat ditunda selama 24 jam.', 'info');
      };
    });

    const btnResetSnooze = document.getElementById('btn-reset-snooze');
    if (btnResetSnooze) {
      btnResetSnooze.onclick = function () {
        clearSnoozedRadar_();
        paintDashboard(container, dash);
        showToast_('Semua item tenggat tertunda ditampilkan kembali.', 'success');
      };
    }

    const btnSendEmail = document.getElementById('btn-kirim-email-radar');
    if (btnSendEmail) {
      btnSendEmail.onclick = async function () {
        btnSendEmail.disabled = true;
        const origHtml = btnSendEmail.innerHTML;
        btnSendEmail.innerHTML = '<span class="material-symbols-outlined text-[15px] animate-spin">sync</span><span>Mengirim...</span>';
        try {
          const res = await window.API.call('kirimRadarTenggatEmail', { force: true, days: 30, email: '3saudara.tse@gmail.com' });
          if (res && res.success) {
            showToast_(res.message || 'Notifikasi radar tenggat dikirim ke 3saudara.tse@gmail.com', 'success');
          } else {
            showToast_((res && res.message) || 'Gagal mengirim email radar tenggat.', 'warning');
          }
        } catch (err) {
          showToast_((err && err.message) || 'Terjadi kesalahan saat mengirim email.', 'error');
        } finally {
          if (btnSendEmail.isConnected) {
            btnSendEmail.disabled = false;
            btnSendEmail.innerHTML = origHtml;
          }
        }
      };
    }

    renderTrendChart(dash.tren);
  }

  function archivedTotalCard(total) {
    return [
      '<div class="rounded-2xl bg-[#0b152a] border border-outline-variant/70 p-6 flex flex-col justify-between min-h-[146px]">',
      '  <div class="flex items-start justify-between gap-3">',
      '    <div>',
      '      <p class="text-body-md text-on-surface-variant font-medium">Total Dokumen Terarsip</p>',
      '      <p class="text-4xl font-extrabold text-on-surface tabular-nums mt-2">' + Number(total || 0).toLocaleString('id-ID') + '</p>',
      '    </div>',
      '    <div class="w-12 h-12 rounded-full bg-surface-container border border-cyan-500/40 flex items-center justify-center shrink-0">',
      '      <span class="material-symbols-outlined icon-fill text-amber-400 text-2xl">folder</span>',
      '    </div>',
      '  </div>',
      '  <div class="mt-5 h-1 w-full rounded-full bg-cyan-400"></div>',
      '</div>'
    ].join('');
  }

  function upcomingDeadlineCard(count, lateCount) {
    return [
      '<div class="rounded-2xl bg-[#0b152a] border border-outline-variant/70 p-6 flex flex-col justify-between min-h-[146px]">',
      '  <div class="flex items-start justify-between gap-3">',
      '    <div>',
      '      <p class="text-body-md text-on-surface-variant font-medium">Tenggat 7 Hari Ke Depan</p>',
      '      <p class="text-4xl font-extrabold text-on-surface tabular-nums mt-2">' + Number(count || 0).toLocaleString('id-ID') + '</p>',
      '      <p class="text-body-sm text-on-surface-variant mt-2">' + Number(lateCount || 0) + ' terlambat</p>',
      '    </div>',
      '    <div class="w-12 h-12 rounded-full bg-surface-container border border-cyan-500/40 flex items-center justify-center shrink-0">',
      '      <span class="material-symbols-outlined text-rose-400 text-2xl">track_changes</span>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');
  }

  function borrowedStatusCard(borrowedCount, lateCount) {
    return [
      '<div class="rounded-2xl bg-[#0b152a] border border-outline-variant/70 p-6 flex flex-col justify-between min-h-[146px]">',
      '  <div class="flex items-start justify-between gap-3">',
      '    <div>',
      '      <p class="text-body-md text-on-surface-variant font-medium">Sedang Dipinjam / Terlambat</p>',
      '      <div class="flex items-baseline gap-2 mt-2">',
      '        <span class="text-4xl font-extrabold text-on-surface tabular-nums">' + Number(borrowedCount || 0).toLocaleString('id-ID') + '</span>',
      '        <span class="text-2xl font-bold text-rose-400 tabular-nums">(' + Number(lateCount || 0) + ')</span>',
      '      </div>',
      '    </div>',
      '    <div class="w-12 h-12 rounded-full bg-surface-container border border-cyan-500/40 flex items-center justify-center shrink-0">',
      '      <span class="material-symbols-outlined text-sky-400 text-2xl">sync</span>',
      '    </div>',
      '  </div>',
      '  <svg aria-label="Sparkline Peminjaman" class="w-full h-7 mt-3 overflow-visible" viewBox="0 0 280 28">',
      '    <polyline points="0,24 55,8 110,24 165,24 220,24 280,24" fill="none" stroke="#9b72ff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />',
      '  </svg>',
      '</div>'
    ].join('');
  }

  function kpiCard(title, value, badge, sub, icon, borderAccent, iconColor) {
    return [
      '<div class="kpi-card rounded-xl bg-surface-container border border-outline-variant border-l-4 ' + escHtml_(borderAccent) + ' p-5 flex flex-col justify-between">',
      '  <div class="flex items-center justify-between mb-3">',
      '    <span class="text-label-lg text-on-surface-variant">' + escHtml_(title) + '</span>',
      '    <div class="w-9 h-9 rounded-lg bg-surface-container-high border border-outline-variant flex items-center justify-center"><span class="material-symbols-outlined ' + escHtml_(iconColor) + ' text-[20px]">' + escHtml_(icon) + '</span></div>',
      '  </div>',
      '  <div class="flex items-baseline gap-2.5">',
      '    <span class="text-3xl font-bold text-on-surface tabular-nums">' + escHtml_(Number(value || 0).toLocaleString('id-ID')) + '</span>',
      '    <span class="px-2 py-0.5 rounded-full bg-tertiary/15 border border-tertiary/30 text-tertiary text-label-sm">' + escHtml_(badge) + '</span>',
      '  </div>',
      '  <p class="text-body-sm text-on-surface-variant mt-2">' + escHtml_(sub) + '</p>',
      '</div>'
    ].join('');
  }

  function renderTrendChart(tren) {
    destroyTrendChart_();
    const canvas = document.getElementById('chart-tren-surat');
    if (!canvas || typeof window.Chart !== 'function' || !tren) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 0, 240);
    grad.addColorStop(0, 'rgba(6, 182, 212, 0.28)');
    grad.addColorStop(1, 'rgba(6, 182, 212, 0.0)');

    _trendChart = new window.Chart(ctx, {
      type: 'line',
      data: {
        labels: Array.isArray(tren.labels) ? tren.labels : [],
        datasets: [
          {
            label: 'Surat Masuk',
            data: Array.isArray(tren.masuk) ? tren.masuk : [],
            borderColor: '#4cd7f6',
            backgroundColor: grad,
            fill: true,
            tension: 0.35,
            borderWidth: 2.5,
            pointRadius: 3.5,
            pointBackgroundColor: '#4cd7f6'
          },
          {
            label: 'Surat Keluar',
            data: Array.isArray(tren.keluar) ? tren.keluar : [],
            borderColor: '#adc6ff',
            backgroundColor: 'transparent',
            fill: false,
            tension: 0.35,
            borderWidth: 2,
            pointRadius: 3,
            pointBackgroundColor: '#adc6ff'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: 'rgba(61, 73, 76, 0.25)' }, ticks: { color: '#869397', font: { size: 11 } } },
          y: { beginAtZero: true, grid: { color: 'rgba(61, 73, 76, 0.25)' }, ticks: { color: '#869397', font: { size: 11 } } }
        }
      }
    });
  }

  function renderSharedFooter() {
    const sampleVerifyHref = '#/verifikasi?v=K8M2P9X4RT';
    return [
      '<footer class="w-full border-t border-outline-variant bg-surface-container-lowest mt-auto">',
      '  <div class="flex flex-col md:flex-row justify-between items-center w-full max-w-7xl mx-auto px-6 py-5 gap-3">',
      '    <p class="text-body-sm text-on-surface-variant">© 2026 e-SURAT UMKM v2.0. All rights reserved.</p>',
      '    <nav class="flex flex-wrap items-center justify-center gap-6 text-label-md text-on-surface-variant">',
      '      <a href="' + sampleVerifyHref + '" class="hover:text-primary transition-colors">Verifikasi QR Code</a>',
      '      <a href="#/login" class="hover:text-primary transition-colors">Portal Admin</a>',
      '      <a href="#sec-panduan" class="hover:text-primary transition-colors">Bantuan</a>',
      '    </nav>',
      '  </div>',
      '</footer>'
    ].join('');
  }

  window.PagesPublic = {
    renderLanding: renderLanding,
    renderQrVerify: renderQrVerify,
    renderLogin: renderLogin,
    renderDashboard: renderDashboard,
    renderSharedFooter: renderSharedFooter
  };
})();