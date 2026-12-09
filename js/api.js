// ============================================================================
// api.js — Client REST API (gas-pro-api + gas-scale-turbo)
// - POST dengan Content-Type: text/plain;charset=utf-8 (Anti-CORS Preflight)
// - SWR Cache (Memori + localStorage) untuk perpindahan menu instan (<50ms)
// - Deduplikasi Request In-Flight & Write Epoch Invalidation
// - Micro-Batching & Adaptive Visibility Polling
// - Mode Simulasi Lokal Otomatis bila GAS_URL belum dikonfigurasi
// ============================================================================

(function () {
  const _memCache = {};
  const _inflight = {};
  let _writeEpoch = 0;
  let _batchQueue = [];
  let _batchTimer = null;
  let _pollTimer = null;
  let _pollPointerBound = false;

  const TOKEN_KEY = 'esurat_token';
  const SWR_PREFIX = 'esurat_swr_v2_';
  const SIM_DB_KEY = 'esurat_sim_db_v2';

  function safeGet(store, key) {
    try {
      return store.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function safeSet(store, key, val) {
    try {
      store.setItem(key, val);
    } catch (e) {}
  }

  function safeRemove(store, key) {
    try {
      store.removeItem(key);
    } catch (e) {}
  }

  function isGasConfigured() {
    const url = (window.APP_CONFIG && window.APP_CONFIG.GAS_URL) || '';
    return /^https:\/\/script\.google\.com\/macros\/s\/[^/\s]+\/exec/.test(String(url).trim());
  }

  function makeReqId() {
    return 'req-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
  }

  function getToken() {
    return safeGet(sessionStorage, TOKEN_KEY) || safeGet(localStorage, TOKEN_KEY) || '';
  }

  function saveToken(tok, remember) {
    if (!tok) return;
    safeSet(sessionStorage, TOKEN_KEY, tok);
    if (remember) {
      safeSet(localStorage, TOKEN_KEY, tok);
    } else {
      safeRemove(localStorage, TOKEN_KEY);
    }
  }

  function clearToken() {
    safeRemove(sessionStorage, TOKEN_KEY);
    safeRemove(localStorage, TOKEN_KEY);
  }

  function getCached(cacheKey, maxAgeMs) {
    if (!cacheKey) return null;
    const ttl = typeof maxAgeMs === 'number' && maxAgeMs > 0 ? maxAgeMs : 300000;
    const mem = _memCache[cacheKey];
    if (mem && (Date.now() - mem.ts) < ttl) {
      return mem.val;
    }
    try {
      const raw = safeGet(localStorage, SWR_PREFIX + cacheKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.ts === 'number' && (Date.now() - parsed.ts) < ttl) {
        _memCache[cacheKey] = parsed;
        return parsed.val;
      }
    } catch (e) {}
    return null;
  }

  function setCached(cacheKey, val) {
    if (!cacheKey) return;
    const entry = { ts: Date.now(), val: val };
    _memCache[cacheKey] = entry;
    try {
      safeSet(localStorage, SWR_PREFIX + cacheKey, JSON.stringify(entry));
    } catch (e) {}
  }

  function invalidateSwr(prefix) {
    _writeEpoch++;
    const pfx = prefix || '';
    Object.keys(_memCache).forEach(function (k) {
      if (!pfx || k.indexOf(pfx) === 0) delete _memCache[k];
    });
    try {
      Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf(SWR_PREFIX + pfx) === 0) {
          safeRemove(localStorage, k);
        }
      });
    } catch (e) {}
  }

  function normalizeResponse(rawObj, fallbackMsg) {
    if (!rawObj || typeof rawObj !== 'object') {
      return { success: false, message: fallbackMsg || 'Respons server tidak valid.' };
    }
    const isOk = typeof rawObj.success === 'boolean' ? rawObj.success : !!rawObj.ok;
    return Object.assign({}, rawObj, {
      success: isOk,
      message: rawObj.message || rawObj.msg || (isOk ? 'OK' : (fallbackMsg || 'Permintaan gagal.'))
    });
  }

  // Eksekusi HTTP POST ke GAS (atau Simulator Lokal bila GAS_URL kosong)
  async function rawRequest(action, data, opts) {
    opts = opts || {};
    if (!isGasConfigured()) {
      return normalizeResponse(simulateBackend(action, data || {}, getToken()), 'Simulasi gagal.');
    }

    const isPublicAction = /^(ping|getAppInfo|getPublicStats|verifikasiDokumen|verifikasi|loginUser)$/i.test(action);
    const url = String(window.APP_CONFIG.GAS_URL).trim();
    const payload = {
      action: action,
      token: isPublicAction ? '' : getToken(),
      reqId: makeReqId(),
      data: data || {}
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // WAJIB anti-CORS preflight
      body: JSON.stringify(payload)
    });

    const rawText = await res.text();
    let parsedJson = null;
    try {
      parsedJson = rawText ? JSON.parse(rawText) : null;
    } catch (e) {
      throw new Error('Respons server bukan JSON valid (HTTP ' + res.status + ').');
    }

    if (!res.ok && (!parsedJson || (parsedJson.success === undefined && parsedJson.ok === undefined))) {
      throw new Error('Kesalahan jaringan server (HTTP ' + res.status + ').');
    }

    const json = normalizeResponse(parsedJson, 'Permintaan gagal diproses.');

    if (json.refreshedToken && !isPublicAction) {
      saveToken(json.refreshedToken, !!safeGet(localStorage, TOKEN_KEY));
    }
    if (json.nq && !opts.skipDrain) {
      setTimeout(function () {
        rawRequest('drainNotif', {}, { skipDrain: true }).catch(function () {});
      }, 150);
    }
    if (!isPublicAction && !json.success && /AUTH_EXPIRED/i.test(json.message || '')) {
      clearToken();
      window.dispatchEvent(new CustomEvent('esurat:auth-expired'));
    }
    return json;
  }

  // API dengan deduplikasi in-flight + write-epoch + micro-batching opsional
  function call(action, data, opts) {
    opts = opts || {};
    const isRead = /^(get|list|bootstrap|validate|ping|verifikasi|de\.template\.list|struk\.|printer\.)/i.test(action);
    if (!isRead) {
      invalidateSwr('');
      return rawRequest(action, data, opts);
    }

    let dataKey = '';
    try {
      dataKey = JSON.stringify(data || {});
    } catch (e) {
      dataKey = String(Date.now());
    }
    const key = _writeEpoch + '|' + action + '|' + dataKey;
    if (_inflight[key]) return _inflight[key];

    const p = (opts.batch && isGasConfigured())
      ? new Promise(function (resolve, reject) {
          _batchQueue.push({ action: action, data: data || {}, resolve: resolve, reject: reject });
          if (!_batchTimer) {
            _batchTimer = setTimeout(flushBatch, 0);
          }
        })
      : rawRequest(action, data, opts);

    _inflight[key] = p;
    p.then(
      function () { delete _inflight[key]; },
      function () { delete _inflight[key]; }
    );
    return p;
  }

  async function flushBatch() {
    const items = _batchQueue.splice(0, 12);
    _batchTimer = null;
    if (!items.length) return;
    if (items.length === 1) {
      try {
        items[0].resolve(await rawRequest(items[0].action, items[0].data));
      } catch (e) {
        items[0].reject(e);
      }
      return;
    }
    try {
      const res = await rawRequest('batch', {
        calls: items.map(function (it) { return { action: it.action, data: it.data }; })
      });
      if (res && res.success && Array.isArray(res.data)) {
        items.forEach(function (it, idx) {
          it.resolve(normalizeResponse(res.data[idx], 'Respons batch kosong.'));
        });
      } else {
        items.forEach(function (it) { it.resolve(res); });
      }
    } catch (e) {
      items.forEach(function (it) { it.reject(e); });
    }
  }

  /**
   * SWR Helper: tampilkan data cache instan (<5ms), lalu revalidate di latar belakang
   */
  async function swr(cacheKey, fetcher, onData, maxAgeMs) {
    maxAgeMs = maxAgeMs || 300000; // 5 menit
    const cached = getCached(cacheKey, maxAgeMs);
    if (cached !== null && cached !== undefined && typeof onData === 'function') {
      onData(cached, true);
    }
    try {
      const fresh = await fetcher();
      const norm = normalizeResponse(fresh, 'Gagal memuat data.');
      if (norm.success && norm.data !== undefined) {
        setCached(cacheKey, norm.data);
        if (typeof onData === 'function') {
          onData(norm.data, false);
        }
      }
      return norm;
    } catch (err) {
      if (cached !== null && cached !== undefined) {
        return { success: true, data: cached, fromCache: true };
      }
      throw err;
    }
  }

  /**
   * Polling adaptif hemat kuota (berhenti saat tab tidak aktif)
   */
  function startAdaptivePolling(cb) {
    stopAdaptivePolling();
    let idleTicks = 0;
    if (!_pollPointerBound) {
      window.addEventListener('pointerdown', function () { idleTicks = 0; }, { passive: true });
      _pollPointerBound = true;
    }
    const tick = async function () {
      if (document.visibilityState === 'visible' && getToken() && typeof cb === 'function') {
        try { await cb(); } catch (e) {}
      }
      idleTicks++;
      const nextMs = idleTicks > 4 ? 60000 : 20000;
      _pollTimer = setTimeout(tick, nextMs);
    };
    _pollTimer = setTimeout(tick, 25000);
  }

  function stopAdaptivePolling() {
    if (_pollTimer) {
      clearTimeout(_pollTimer);
      _pollTimer = null;
    }
  }

  // ==========================================================================
  // SIMULATOR BACKEND LOKAL (Hanya aktif jika GAS_URL di config.js kosong)
  // Memungkinkan pengujian penuh seluruh alur UI/UX secara offline/lokal.
  // ==========================================================================
  function getSimDb() {
    try {
      const saved = safeGet(localStorage, SIM_DB_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {}
    const fresh = seedSimDb();
    saveSimDb(fresh);
    return fresh;
  }

  function saveSimDb(db) {
    try { safeSet(localStorage, SIM_DB_KEY, JSON.stringify(db)); } catch (e) {}
  }

  function seedSimDb() {
    const jenis = [
      ['JS-01', 'SPN', 'Surat Penawaran', 'Surat Keluar', true, 1],
      ['JS-02', 'SPP', 'Surat Permintaan Penawaran ke Pemasok', 'Surat Keluar', true, 2],
      ['JS-03', 'PO', 'Purchase Order / Surat Pesanan', 'Kontrak', true, 3],
      ['JS-04', 'SPK', 'Surat Perintah Kerja', 'Kontrak', true, 4],
      ['JS-05', 'KTR', 'Kontrak / Perjanjian', 'Kontrak', true, 5],
      ['JS-06', 'ADD', 'Addendum Kontrak', 'Kontrak', true, 6],
      ['JS-07', 'BAP', 'Berita Acara Pemeriksaan', 'Berita Acara', true, 7],
      ['JS-08', 'BAST', 'Berita Acara Serah Terima', 'Berita Acara', true, 8],
      ['JS-09', 'SJ', 'Surat Jalan / Delivery Order', 'Surat Keluar', true, 9],
      ['JS-10', 'INV', 'Surat Permohonan Pembayaran / Faktur', 'Surat Keluar', true, 10],
      ['JS-11', 'KWT', 'Kwitansi', 'Surat Keluar', true, 11],
      ['JS-12', 'SKS', 'Surat Kuasa', 'Surat Keluar', true, 12],
      ['JS-13', 'SPY', 'Surat Pernyataan', 'Surat Keluar', true, 13],
      ['JS-14', 'SPW', 'Surat Permohonan Perpanjangan Waktu', 'Surat Keluar', true, 14],
      ['JS-15', 'STG', 'Surat Teguran / Peringatan', 'Surat Keluar', true, 15],
      ['JS-16', 'SU', 'Surat Undangan', 'Surat Keluar', true, 16],
      ['JS-17', 'ST', 'Surat Tugas / Surat Keputusan Internal', 'Surat Keluar', true, 17],
      ['JS-18', 'SK', 'Surat Keluar Umum', 'Surat Keluar', true, 18],
      ['JS-19', 'SBANK', 'Surat Bank', 'Surat Keluar', true, 19]
    ].map(function (r) {
      return { id: r[0], kode: r[1], nama: r[2], modul: r[3], aktif: r[4], urutanMenu: r[5] };
    });

    const perusahaan = {
      id: 'COMP-001',
      namaLengkap: 'PT. Karya Mandiri Sejahtera',
      namaSingkat: 'PT-KMS',
      npwp: '01.234.567.8-901.000',
      alamat: 'Jl. Jenderal Sudirman Kav. 45, Jakarta Selatan 12930',
      kota: 'Jakarta Selatan',
      telepon: '(021) 555-0192',
      email: 'admin@karyamandirisejahtera.co.id',
      website: 'https://karyamandirisejahtera.co.id',
      logoUrl: ''
    };

    const branding = {
      id: 'BRAND-001',
      appName: 'e-SURAT UMKM v2.0',
      appTagline: 'Sistem Manajemen Persuratan & Arsip Digital Pengadaan',
      logoAppUrl: '',
      primaryColor: '#06b6d4',
      accentColor: '#0d9488'
    };

    const pejabat = [
      { id: 'PJB-001', nama: 'Budi Santoso, S.T.', jabatan: 'Direktur Operasional', nik: '3273011508820004', fileTtdUrl: '', urutan: 1, aktif: true },
      { id: 'PJB-002', nama: 'Siti Aminah, S.E., M.M.', jabatan: 'Kepala Divisi Keuangan', nik: '3273024405870012', fileTtdUrl: '', urutan: 2, aktif: true },
      { id: 'PJB-003', nama: 'Hendra Wijaya, S.H.', jabatan: 'Manajer Legal & Kepatuhan', nik: '3273051911900008', fileTtdUrl: '', urutan: 3, aktif: true }
    ];

    const pengguna = [
      { id: 'USR-001', username: 'superadmin', peran: 'SUPER_ADMIN', nama: 'Rizky Pratama', email: 'rizky.pratama@umkm.id', aktif: true, failedAttempts: 0, lockedUntil: '' },
      { id: 'USR-002', username: 'admin', peran: 'ADMIN', nama: 'Siti Aminah', email: 'siti.aminah@umkm.id', aktif: true, failedAttempts: 0, lockedUntil: '' },
      { id: 'USR-003', username: 'staff', peran: 'STAFF', nama: 'Dewi Lestari', email: 'dewi.lestari@umkm.id', aktif: true, failedAttempts: 0, lockedUntil: '' }
    ];

    const suratMasuk = [
      { id: 'SM-1', nomorAgenda: 'SM-001/XII/2026', tanggalTerima: '2026-12-06', tanggalSurat: '2026-12-05', kontakId: 'CRM-4', asal: 'Dinas Koperasi & UMKM Jawa Barat', nomorSuratAsal: '518/1420/Diskuk/XII/2026', perihal: 'Permohonan Kerja Sama Pengadaan Bahan Baku & Distribusi UMKM Tahun 2026', sifat: 'Penting', tujuanDisposisi: 'Kepala Divisi Operasional & Logistik', catatanDisposisi: 'Mohon segera ditindaklanjuti dan jadwalkan pertemuan dengan Dinas Koperasi.', fileScanUrl: '', status: 'DIDISPOSISI', createdBy: 'admin', createdAt: '2026-12-06T09:05:00Z' },
      { id: 'SM-2', nomorAgenda: 'SM-002/XII/2026', tanggalTerima: '2026-12-05', tanggalSurat: '2026-12-04', kontakId: 'CRM-5', asal: 'PT Bank Mandiri (Persero) Tbk', nomorSuratAsal: 'BNK/KUR/882/XII/2026', perihal: 'Konfirmasi Pencairan Fasilitas Kredit Usaha Mikro & Mitra Pengadaan', sifat: 'Segera', tujuanDisposisi: 'Kepala Divisi Keuangan', catatanDisposisi: 'Verifikasi rekening tujuan pencairan.', fileScanUrl: '', status: 'SELESAI', createdBy: 'staff', createdAt: '2026-12-05T11:20:00Z' },
      { id: 'SM-3', nomorAgenda: 'SM-003/XII/2026', tanggalTerima: '2026-12-04', tanggalSurat: '2026-12-02', kontakId: 'CRM-1', asal: 'PT Cahaya Logistik Nusantara', nomorSuratAsal: 'CLN/PNW/045/XII/2026', perihal: 'Penawaran Tarif Pengiriman Kargo Darat Rute Jakarta - Surabaya Q1 2027', sifat: 'Biasa', tujuanDisposisi: 'Bagian Pengadaan', catatanDisposisi: 'Bandingkan dengan vendor logistik existing.', fileScanUrl: '', status: 'DICATAT', createdBy: 'staff', createdAt: '2026-12-04T14:10:00Z' }
    ];

    const suratKeluar = [
      { id: 'SK-1', nomorSurat: '001/SPN/PT-KMS/XII/2026', kodeJenis: 'SPN', jenisNama: 'Surat Penawaran', tanggalSurat: '2026-12-06', kontakId: 'CRM-2', tujuan: 'PT. Solusi Teknologi Nusantara', perihal: 'Penawaran Pengadaan Perangkat IT & Infrastruktur Kantor', isi: 'Berdasarkan kebutuhan pengadaan perangkat infrastruktur IT, bersama ini kami sampaikan penawaran harga untuk 15 unit Workstation Enterprise dan 2 unit Server Rackmount bergaransi resmi 3 tahun.', lampiran: '1 (Satu) Berkas Proposal', pejabatId: 'PJB-001', pejabatNama: 'Budi Santoso, S.T.', pejabatJabatan: 'Direktur Operasional', kodeVerifikasi: 'K8M2P9X4RT', qrCodeUrl: '?v=K8M2P9X4RT', fileScanUrl: '', status: 'TERBIT', alasanTarik: '', createdBy: 'admin', createdAt: '2026-12-06T10:15:00Z' },
      { id: 'SK-2', nomorSurat: '002/SPK/PT-KMS/XII/2026', kodeJenis: 'SPK', jenisNama: 'Surat Perintah Kerja', tanggalSurat: '2026-12-05', kontakId: 'CRM-1', tujuan: 'PT Cahaya Logistik Nusantara', perihal: 'Surat Perintah Kerja Pengiriman Paket Kemasan Batch II', isi: 'Dengan ini kami menugaskan PT Cahaya Logistik Nusantara untuk mendistribusikan 2.500 paket kemasan ke 12 gudang mitra sesuai jadwal terlampir.', lampiran: 'Jadwal Distribusi', pejabatId: 'PJB-001', pejabatNama: 'Budi Santoso, S.T.', pejabatJabatan: 'Direktur Operasional', kodeVerifikasi: 'M7Q4R2W9PL', qrCodeUrl: '?v=M7Q4R2W9PL', fileScanUrl: '', status: 'TERBIT', alasanTarik: '', createdBy: 'admin', createdAt: '2026-12-05T15:30:00Z' },
      { id: 'SK-3', nomorSurat: '', kodeJenis: 'SPP', jenisNama: 'Surat Permintaan Penawaran ke Pemasok', tanggalSurat: '', kontakId: 'CRM-6', tujuan: 'PT Kemasan Prima Jaya', perihal: 'Permintaan Penawaran Box Karton Corrugated 2027', isi: 'Mohon kirimkan daftar harga dan minimum order quantity untuk pengadaan karton kemasan periode Q1 2027.', lampiran: 'Spesifikasi Teknis', pejabatId: 'PJB-002', pejabatNama: 'Siti Aminah, S.E., M.M.', pejabatJabatan: 'Kepala Divisi Keuangan', kodeVerifikasi: '', qrCodeUrl: '', fileScanUrl: '', status: 'DRAF', alasanTarik: '', createdBy: 'admin', createdAt: '2026-12-07T08:40:00Z' },
      { id: 'SK-4', nomorSurat: '003/SK/PT-KMS/XI/2026', kodeJenis: 'SK', jenisNama: 'Surat Keluar Umum', tanggalSurat: '2026-11-28', kontakId: 'CRM-3', tujuan: 'Koperasi UMKM Bersatu', perihal: 'Surat Keterangan Mitra Distribusi (Revisi)', isi: 'Surat keterangan kemitraan distribusi bahan baku periode 2026.', lampiran: '-', pejabatId: 'PJB-001', pejabatNama: 'Budi Santoso, S.T.', pejabatJabatan: 'Direktur Operasional', kodeVerifikasi: 'Z9N3B5V2XY', qrCodeUrl: '?v=Z9N3B5V2XY', fileScanUrl: '', status: 'DITARIK', alasanTarik: 'Terdapat perbaikan nomor NPWP mitra pada dokumen penerbitan ulang.', createdBy: 'superadmin', createdAt: '2026-11-28T10:00:00Z' }
    ];

    const kontrak = [
      { id: 'KTR-1', nomorKontrak: '004/SPK/PT-KMS/XII/2026', kodeJenis: 'SPK', kontakId: 'CRM-1', pihakKedua: 'PT Cahaya Logistik Nusantara', nilaiKontrak: 245000000, tanggalMulai: '2026-09-01', tanggalBerakhir: '2027-03-15', ruangLingkup: 'Jasa angkutan dan distribusi logistik produk UMKM lintas Jawa-Bali.', pejabatId: 'PJB-001', status: 'AKTIF', statusDinamis: 'AKTIF', kodeVerifikasi: 'KTR9X2M4PQ', createdBy: 'admin', createdAt: '2026-09-01T08:00:00Z' },
      { id: 'KTR-2', nomorKontrak: '005/KTR/PT-KMS/XI/2026', kodeJenis: 'KTR', kontakId: 'CRM-2', pihakKedua: 'CV Karya Mandiri Sejahtera', nilaiKontrak: 180500000, tanggalMulai: '2026-01-10', tanggalBerakhir: '2026-12-28', ruangLingkup: 'Pengadaan kemasan ramah lingkungan dan label barcode tahunan.', pejabatId: 'PJB-001', status: 'AKTIF', statusDinamis: 'AKAN BERAKHIR', kodeVerifikasi: 'KTR4L8N2BV', createdBy: 'admin', createdAt: '2026-01-10T09:00:00Z' },
      { id: 'KTR-3', nomorKontrak: '006/PO/PT-KMS/X/2026', kodeJenis: 'PO', kontakId: 'CRM-6', pihakKedua: 'PT Kemasan Prima Jaya', nilaiKontrak: 92750000, tanggalMulai: '2026-10-02', tanggalBerakhir: '2027-02-02', ruangLingkup: 'Purchase Order 15.000 pcs box corrugated cetak logo.', pejabatId: 'PJB-002', status: 'AKTIF', statusDinamis: 'AKTIF', kodeVerifikasi: 'PO7H3J9K2M', createdBy: 'admin', createdAt: '2026-10-02T11:00:00Z' }
    ];

    const beritaAcara = [
      { id: 'BA-1', nomorBA: '007/BAST/PT-KMS/XII/2026', kodeJenis: 'BAST', tanggalKegiatan: '2026-12-03', jam: '10:00', tempat: 'Gudang Utama PT. KMS, Jakarta Selatan', agenda: 'Serah Terima 15 Unit Workstation Enterprise & 2 Server Rackmount', peserta: 'Budi Santoso, Siti Aminah, Andi Wijaya (Vendor)', ringkasan: 'Seluruh unit telah diterima dalam kondisi baru, tersegel, dan lulus uji fungsi teknis.', ketuaId: 'PJB-001', anggota1Id: 'PJB-002', anggota2Id: 'PJB-003', kodeVerifikasi: 'BAST5T7Y9U', status: 'TERBIT', createdBy: 'admin', createdAt: '2026-12-03T13:00:00Z' }
    ];

    const arsip = [
      { id: 'ARS-1', kodeArsip: 'AKT-001', namaDokumen: 'Akta Pendirian Perusahaan & SK Kemenkumham', kategori: 'Akta', nomorDokumen: 'AHU-0045129.AH.01.01', lembagaPenerbit: 'Notaris Dr. Hendra Wijaya, S.H., M.Kn.', tahunTerbit: 2021, masaBerlaku: '', klasifikasiAkses: 'RAHASIA', fileUrl: '', status: 'AKTIF', keterangan: 'Dokumen legalitas pendirian utama.', createdBy: 'superadmin', createdAt: '2026-01-05T08:00:00Z' },
      { id: 'ARS-2', kodeArsip: 'ISO-002', namaDokumen: 'Sertifikat Manajemen Mutu ISO 9001:2015', kategori: 'ISO', nomorDokumen: 'ISO-01-100-239841', lembagaPenerbit: 'PT TUV Rheinland Indonesia', tahunTerbit: 2024, masaBerlaku: '2027-01-18', klasifikasiAkses: 'PUBLIK', fileUrl: '', status: 'AKTIF', keterangan: 'Siap diperpanjang 60 hari sebelum berakhir.', createdBy: 'admin', createdAt: '2026-02-12T09:30:00Z' },
      { id: 'ARS-3', kodeArsip: 'NIB-003', namaDokumen: 'Nomor Induk Berusaha (NIB) & OSS RBA', kategori: 'NIB', nomorDokumen: '1298000451293', lembagaPenerbit: 'Kementerian Investasi / BKPM', tahunTerbit: 2022, masaBerlaku: '', klasifikasiAkses: 'INTERNAL', fileUrl: '', status: 'AKTIF', keterangan: 'Izin usaha pengadaan barang dan jasa.', createdBy: 'admin', createdAt: '2026-03-01T10:00:00Z' }
    ];

    const crm = [
      { id: 'CRM-1', nama: 'Budi Santoso', perusahaan: 'PT Cahaya Logistik Nusantara', jabatan: 'Kepala Operasional', email: 'budi.santoso@cahayalogistik.co.id', noHp: '081234567890', alamat: 'Jl. Raya Industri No. 45, Bekasi 17530', kategori: 'Vendor', tag: 'Logistik,Prioritas', sumber: 'Surat Keluar', jumlahInteraksi: 24, terakhirKontak: '2026-12-05T15:30:00Z' },
      { id: 'CRM-2', nama: 'Siti Rahmawati', perusahaan: 'PT. Solusi Teknologi Nusantara', jabatan: 'Direktur Pengadaan', email: 'siti.rahma@solusitek.id', noHp: '081398765432', alamat: 'Jl. Gatot Subroto No. 88, Jakarta Pusat', kategori: 'Klien', tag: 'IT,Prioritas', sumber: 'Kontrak', jumlahInteraksi: 18, terakhirKontak: '2026-12-06T10:15:00Z' },
      { id: 'CRM-3', nama: 'Hendra Wijaya', perusahaan: 'Koperasi UMKM Bersatu', jabatan: 'Ketua Bidang Kemitraan', email: 'hendra@umkmbersatu.org', noHp: '085611223344', alamat: 'Jl. Asia Afrika No. 12, Bandung', kategori: 'Mitra', tag: 'Koperasi', sumber: 'Manual', jumlahInteraksi: 31, terakhirKontak: '2026-11-28T10:00:00Z' },
      { id: 'CRM-4', nama: 'Drs. Agus Pratama', perusahaan: 'Dinas Koperasi & UMKM Jawa Barat', jabatan: 'Kepala Seksi Perizinan', email: 'agus.pratama@diskopukm.go.id', noHp: '081122334455', alamat: 'Jl. Soekarno Hatta No. 705, Bandung', kategori: 'Pemerintah', tag: 'Regulasi', sumber: 'Surat Masuk', jumlahInteraksi: 12, terakhirKontak: '2026-12-06T09:05:00Z' },
      { id: 'CRM-5', nama: 'Rina Kusuma', perusahaan: 'PT Bank Mandiri (Persero) Tbk', jabatan: 'Relationship Manager KUR', email: 'rina.kusuma@bankmandiri.co.id', noHp: '081765432109', alamat: 'Plaza Mandiri, Jakarta Selatan', kategori: 'Bank', tag: 'Pembiayaan', sumber: 'Surat Masuk', jumlahInteraksi: 9, terakhirKontak: '2026-12-05T11:20:00Z' },
      { id: 'CRM-6', nama: 'Andi Firmansyah', perusahaan: 'PT Kemasan Prima Jaya', jabatan: 'Account Executive', email: 'andi.f@kemasanprima.com', noHp: '082144556677', alamat: 'Kawasan Jababeka II, Cikarang', kategori: 'Vendor', tag: 'Packaging', sumber: 'Kontrak', jumlahInteraksi: 15, terakhirKontak: '2026-12-07T08:40:00Z' }
    ];

    const interaksi = [
      { id: 'INT-1', kontakId: 'CRM-1', kanal: 'Surat Keluar', arah: 'Keluar', ringkasan: '002/SPK/PT-KMS/XII/2026 — Surat Perintah Kerja Pengiriman Paket Kemasan', refId: 'SK-2', tanggal: '2026-12-05T15:30:00Z', createdBy: 'admin' },
      { id: 'INT-2', kontakId: 'CRM-1', kanal: 'Surat Masuk', arah: 'Masuk', ringkasan: 'SM-003/XII/2026 — Penawaran Tarif Pengiriman Kargo Darat', refId: 'SM-3', tanggal: '2026-12-04T14:10:00Z', createdBy: 'staff' },
      { id: 'INT-3', kontakId: 'CRM-2', kanal: 'Surat Keluar', arah: 'Keluar', ringkasan: '001/SPN/PT-KMS/XII/2026 — Penawaran Pengadaan Perangkat IT', refId: 'SK-1', tanggal: '2026-12-06T10:15:00Z', createdBy: 'admin' }
    ];

    const logs = [
      { id: 'LOG-1', waktu: '2026-12-06T10:15:00Z', username: 'admin', peran: 'ADMIN', aksi: 'TERBITKAN_SURAT', modul: 'Surat Keluar', detail: 'Menerbitkan surat 001/SPN/PT-KMS/XII/2026 untuk PT. Solusi Teknologi Nusantara' },
      { id: 'LOG-2', waktu: '2026-12-06T09:05:00Z', username: 'admin', peran: 'ADMIN', aksi: 'CATAT_SURAT_MASUK', modul: 'Surat Masuk', detail: 'SM-001/XII/2026 dari Dinas Koperasi & UMKM Jawa Barat' },
      { id: 'LOG-3', waktu: '2026-12-05T15:30:00Z', username: 'admin', peran: 'ADMIN', aksi: 'TERBITKAN_SURAT', modul: 'Surat Keluar', detail: 'Menerbitkan surat 002/SPK/PT-KMS/XII/2026 untuk PT Cahaya Logistik Nusantara' },
      { id: 'LOG-4', waktu: '2026-11-28T10:00:00Z', username: 'superadmin', peran: 'SUPER_ADMIN', aksi: 'TARIK_SURAT', modul: 'Surat Keluar', detail: '003/SK/PT-KMS/XI/2026 ditarik: Perbaikan NPWP mitra' }
    ];

    const deTemplates = [
      {
        id: 'TPL-SPN',
        kode: 'SPN',
        nama: 'Surat Penawaran Pengadaan',
        modul: 'Surat Keluar',
        engine: 'inline',
        isiTemplate: 'Dengan hormat,\n\nSehubungan dengan kebutuhan pengadaan barang dan jasa pada {{TUJUAN}}, bersama ini kami {{INSTITUSI_NAMA}} mengajukan surat penawaran resmi untuk pekerjaan {{PERIHAL}}.\n\nRincian Penawaran:\n{{ISI}}\n\nNilai Penawaran: {{NILAI_PENAWARAN|rupiah}} ({{NILAI_PENAWARAN|terbilang:rupiah}}).\nMasa Berlaku Penawaran: {{MASA_BERLAKU|bawaan:14 Hari Kalender}}.\n\nDemikian penawaran ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.',
        versi: 1,
        aktif: true
      },
      {
        id: 'TPL-SPP',
        kode: 'SPP',
        nama: 'Surat Permintaan Penawaran Pemasok',
        modul: 'Surat Keluar',
        engine: 'inline',
        isiTemplate: 'Dengan hormat,\n\nMelalui surat ini, {{INSTITUSI_NAMA}} mengundang {{TUJUAN}} untuk mengirimkan penawaran harga terbaik terkait pengadaan {{PERIHAL}}.\n\nDetail kebutuhan:\n{{ISI}}\n\nBatas akhir penyampaian penawaran: {{BATAS_WAKTU|bawaan:7 Hari Kerja}}.',
        versi: 1,
        aktif: true
      },
      {
        id: 'TPL-SJ',
        kode: 'SJ',
        nama: 'Surat Jalan / Delivery Order',
        modul: 'Surat Keluar',
        engine: 'inline',
        isiTemplate: 'Bersama surat jalan nomor {{NOMOR}} ini, kami kirimkan barang kepada {{TUJUAN}} dengan rincian:\n\n{{ISI}}\n\nKurir / Armada: {{KURIR|bawaan:Armada Internal}}\nPenerima di Lokasi: {{NAMA_PENERIMA|bawaan:Bagian Gudang}}',
        versi: 1,
        aktif: true
      },
      {
        id: 'TPL-INV',
        kode: 'INV',
        nama: 'Surat Permohonan Pembayaran / Faktur',
        modul: 'Surat Keluar',
        engine: 'inline',
        isiTemplate: 'Dengan hormat,\n\nBerdasarkan penyelesaian pekerjaan {{PERIHAL}} untuk {{TUJUAN}}, kami mengajukan permohonan pembayaran sebesar {{TOTAL_TAGIHAN|rupiah}} ({{TOTAL_TAGIHAN|terbilang:rupiah}}).\n\nRincian:\n{{ISI}}\n\nRekening Tujuan: {{REKENING_TUJUAN|bawaan:Bank Mandiri 123-00-9876543-2 a.n. PT KMS}}.',
        versi: 1,
        aktif: true
      },
      {
        id: 'TPL-SK',
        kode: 'SK',
        nama: 'Surat Keluar Umum',
        modul: 'Surat Keluar',
        engine: 'inline',
        isiTemplate: 'Dengan hormat,\n\nMenindaklanjuti hal {{PERIHAL}}, bersama ini kami sampaikan kepada {{TUJUAN}} sebagai berikut:\n\n{{ISI}}\n\nDemikian surat ini kami sampaikan. Atas perhatian Bapak/Ibu kami ucapkan terima kasih.',
        versi: 1,
        aktif: true
      }
    ];

    const stTemplates = [
      {
        id: 'ST-TANDA-TERIMA-SM',
        kode: 'TANDA_TERIMA_SURAT',
        nama: 'Tanda Terima Surat Masuk',
        lebar: 32,
        versi: 1,
        riwayat: '[]',
        aktif: true,
        isi: '[LOGO]\n[C][B]{{TOKO_NAMA|kapital}}\n[C]{{TOKO_ALAMAT}}\n[=]\n[C][B]TANDA TERIMA SURAT MASUK\n[BOX]{{STATUS}}\n[-]\n[LR]No. Agenda||{{NOTA}}\n[LR]Tgl Terima||{{TANGGAL|tgl}}\n[LR]Pengirim||{{PELANGGAN}}\n[LR]No. Asal||{{NO_ASAL}}\n[LR]Sifat||{{SIFAT}}\n[-]\n[L][B]Perihal:\n[L]{{PERIHAL}}\n[L]Disposisi: {{DISPOSISI}}\n[-]\n[BAR]{{NOTA}}\n[C]Petugas: {{KASIR}}\n[C]Dicetak {{JAM}} WIB\n[FEED][CUT]'
      },
      {
        id: 'ST-RESI-SK',
        kode: 'RESI_SURAT_KELUAR',
        nama: 'Resi Dokumen Keluar & QR',
        lebar: 32,
        versi: 1,
        riwayat: '[]',
        aktif: true,
        isi: '[LOGO]\n[C][B]{{TOKO_NAMA|kapital}}\n[C]{{TOKO_ALAMAT}}\n[=]\n[C][B]RESI PENERBITAN SURAT\n[BOX]{{STATUS}}\n[-]\n[LR]No. Surat||{{NOTA}}\n[LR]Jenis||{{JENIS}}\n[LR]Tanggal||{{TANGGAL|tgl}}\n[LR]Tujuan||{{PELANGGAN}}\n[LR]Pejabat||{{PEJABAT}}\n[-]\n[L][B]Perihal:\n[L]{{PERIHAL}}\n[-]\n[QR]{{URL_VERIFIKASI}}\n[C]Kode: {{KODE_VERIFIKASI}}\n[C]Scan QR untuk verifikasi keaslian\n[FEED][CUT]'
      },
      {
        id: 'ST-RESI-BAST',
        kode: 'RESI_BAST',
        nama: 'Resi Serah Terima (BAST / Kontrak)',
        lebar: 32,
        versi: 1,
        riwayat: '[]',
        aktif: true,
        isi: '[C][B]{{TOKO_NAMA|kapital}}\n[=]\n[C][B]BUKTI SERAH TERIMA DOKUMEN\n[BOX]{{STATUS}}\n[-]\n[LR]Nomor||{{NOTA}}\n[LR]Tanggal||{{TANGGAL|tgl}}\n[LR]Pihak II||{{PELANGGAN}}\n{{?TOTAL}}[LR]Nilai||{{TOTAL|rp}}{{/TOTAL}}\n[-]\n[L]{{PERIHAL}}\n[QR]{{URL_VERIFIKASI}}\n[C]Kode: {{KODE_VERIFIKASI}}\n[FEED][CUT]'
      }
    ];

    const origin = (window.location && window.location.origin && window.location.origin !== 'null') ? window.location.origin : '';

    return {
      counter: 8,
      jenisSurat: jenis,
      perusahaan: perusahaan,
      branding: branding,
      pejabat: pejabat,
      pengguna: pengguna,
      suratMasuk: suratMasuk,
      suratKeluar: suratKeluar,
      kontrak: kontrak,
      beritaAcara: beritaAcara,
      arsip: arsip,
      crm: crm,
      interaksi: interaksi,
      logs: logs,
      deTemplates: deTemplates,
      stTemplates: stTemplates,
      stPrinter: { lebarKertas: 58, autoCut: true, beep: false, hematKertas: false, rangkap: 1, metodeUtama: 'DIALOG' },
      rahasiaStatus: [
        { key: 'FONNTE_TOKEN', ada: false, nilaiTersamar: '', publik: false },
        { key: 'SMTP_WEBHOOK_URL', ada: false, nilaiTersamar: '', publik: false },
        { key: 'HMAC_PUSAT_KEY', ada: true, nilaiTersamar: 'HMAC••••••9kQ', publik: false },
        { key: 'GOOGLE_CLIENT_ID', ada: false, nilaiTersamar: '', publik: true },
        { key: 'APP_BASE_URL', ada: !!origin, nilaiTersamar: origin, publik: true }
      ]
    };
  }

  function simDashboard(db, user) {
    const logs = (!user || user.peran === 'STAFF')
      ? []
      : (user.peran === 'ADMIN'
          ? db.logs.filter(function (l) { return l.username === user.username; })
          : db.logs);
    const dist = {};
    db.suratKeluar.forEach(function (s) {
      if (s.kodeJenis) dist[s.kodeJenis] = (dist[s.kodeJenis] || 0) + 1;
    });
    return {
      kpi: {
        suratMasukTotal: db.suratMasuk.length,
        suratMasukBulanIni: db.suratMasuk.length,
        suratKeluarTotal: db.suratKeluar.length,
        suratKeluarBulanIni: db.suratKeluar.filter(function (s) { return s.status === 'TERBIT'; }).length,
        kontrakAktif: db.kontrak.filter(function (k) { return k.statusDinamis !== 'BERAKHIR'; }).length,
        kontrakAkanBerakhir: db.kontrak.filter(function (k) { return k.statusDinamis === 'AKAN BERAKHIR'; }).length,
        beritaAcaraTotal: db.beritaAcara.length,
        arsipAktif: (!user || user.peran === 'STAFF')
          ? 0
          : db.arsip.filter(function (a) { return user.peran === 'SUPER_ADMIN' || a.klasifikasiAkses !== 'RAHASIA'; }).length
      },
      tren: {
        labels: ['Apr 26', 'Mei 26', 'Jun 26', 'Jul 26', 'Agu 26', 'Sep 26', 'Okt 26', 'Nov 26', 'Des 26'],
        masuk: [14, 19, 16, 22, 25, 21, 28, 31, 18 + db.suratMasuk.length],
        keluar: [11, 15, 18, 17, 22, 24, 26, 29, 14 + db.suratKeluar.length]
      },
      distribusi: dist,
      aktivitasTerbaru: logs.slice(0, 8)
    };
  }

  function simBoot(db, user) {
    const origin = (window.location && window.location.origin && window.location.origin !== 'null') ? window.location.origin : '';
    return {
      perusahaan: db.perusahaan,
      branding: db.branding,
      pejabat: db.pejabat,
      jenisSurat: db.jenisSurat,
      dashboard: simDashboard(db, user),
      docEngine: { templates: db.deTemplates },
      struk: { templates: db.stTemplates, printer: db.stPrinter },
      appBaseUrl: origin
    };
  }

  function simSessionUser(db, token) {
    if (!token || token.indexOf('SIM.') !== 0) return null;
    const username = token.slice(4).toLowerCase();
    return db.pengguna.find(function (u) { return String(u.username).toLowerCase() === username; }) || null;
  }

  function nextSimNomor(db, kode, tgl) {
    db.counter = (Number(db.counter) || 8) + 1;
    const dt = tgl ? new Date(tgl) : new Date();
    const validDt = isNaN(dt.getTime()) ? new Date() : dt;
    const rom = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][validDt.getMonth() + 1] || 'XII';
    const num = ('000' + db.counter).slice(-3);
    const singkat = (db.perusahaan && db.perusahaan.namaSingkat) || 'PT-KMS';
    return num + '/' + kode + '/' + singkat + '/' + rom + '/' + validDt.getFullYear();
  }

  function randCode10() {
    const ch = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 10; i++) s += ch[Math.floor(Math.random() * ch.length)];
    return s;
  }

  function simulateBackend(action, data, token) {
    data = data || {};
    const t0 = performance.now();
    const db = getSimDb();
    const wrap = function (res) {
      res.ms = Math.max(1, Math.round(performance.now() - t0));
      res.v = '2.0.1-sim';
      return res;
    };

    if (action === 'ping') return wrap({ success: true, message: 'Simulator Lokal Aktif' });
    if (action === 'getAppInfo') {
      return wrap({
        success: true,
        data: {
          appName: db.branding.appName,
          appTagline: db.branding.appTagline,
          logoAppUrl: db.branding.logoAppUrl || db.perusahaan.logoUrl,
          primaryColor: db.branding.primaryColor,
          accentColor: db.branding.accentColor,
          perusahaan: db.perusahaan.namaLengkap
        }
      });
    }

    if (action === 'getPublicStats') {
      const terbitList = db.suratKeluar.filter(function (s) {
        return String(s.status || '').toUpperCase() === 'TERBIT' && s.nomorSurat;
      });
      const terakhir = terbitList.length ? terbitList[0] : null;
      return wrap({
        success: true,
        data: {
          lastNomorSurat: terakhir ? String(terakhir.nomorSurat) : 'Belum ada surat terbit',
          lastKodeJenis: terakhir ? String(terakhir.kodeJenis || '-') : '-',
          lastTanggal: terakhir ? String(terakhir.tanggalSurat || '-') : '-',
          totalSuratKeluar: terbitList.length,
          totalSuratMasuk: db.suratMasuk.length,
          totalKontrak: db.kontrak.length
        }
      });
    }

    if (action === 'verifikasiDokumen' || action === 'verifikasi') {
      const code = String(data.kode || data.v || '').trim().toUpperCase();
      if (!code) return wrap({ success: false, message: 'Kode verifikasi kosong.' });
      const sk = db.suratKeluar.find(function (s) { return String(s.kodeVerifikasi || '').toUpperCase() === code; });
      if (sk) {
        return wrap({
          success: true,
          data: {
            kodeVerifikasi: sk.kodeVerifikasi,
            nomorDokumen: sk.nomorSurat,
            jenisDokumen: sk.jenisNama,
            tanggal: sk.tanggalSurat,
            perihal: sk.rahasia ? '[RAHASIA - Tersembunyi]' : sk.perihal,
            pejabatNama: sk.pejabatNama,
            pejabatJabatan: sk.pejabatJabatan,
            status: sk.status,
            alasanTarik: sk.alasanTarik || ''
          }
        });
      }
      const ktr = db.kontrak.find(function (k) { return String(k.kodeVerifikasi || '').toUpperCase() === code; });
      if (ktr) {
        const pjb = db.pejabat.find(function (p) { return p.id === ktr.pejabatId; }) || {};
        return wrap({
          success: true,
          data: {
            kodeVerifikasi: ktr.kodeVerifikasi,
            nomorDokumen: ktr.nomorKontrak,
            jenisDokumen: ktr.kodeJenis,
            tanggal: ktr.tanggalMulai,
            perihal: ktr.kodeJenis + ' — ' + ktr.pihakKedua,
            pejabatNama: pjb.nama || 'Pejabat Pengadaan',
            pejabatJabatan: pjb.jabatan || 'Direktur',
            status: 'TERBIT',
            alasanTarik: ''
          }
        });
      }
      const ba = db.beritaAcara.find(function (b) { return String(b.kodeVerifikasi || '').toUpperCase() === code; });
      if (ba) {
        const pjb = db.pejabat.find(function (p) { return p.id === ba.ketuaId; }) || {};
        return wrap({
          success: true,
          data: {
            kodeVerifikasi: ba.kodeVerifikasi,
            nomorDokumen: ba.nomorBA,
            jenisDokumen: ba.kodeJenis,
            tanggal: ba.tanggalKegiatan,
            perihal: ba.agenda,
            pejabatNama: pjb.nama || 'Ketua Panitia',
            pejabatJabatan: pjb.jabatan || 'Ketua',
            status: ba.status,
            alasanTarik: ''
          }
        });
      }
      return wrap({ success: false, message: 'Kode verifikasi "' + code + '" tidak ditemukan.' });
    }

    if (action === 'loginUser') {
      const uname = String(data.username || '').trim().toLowerCase();
      const pass = String(data.password || '');
      const u = db.pengguna.find(function (x) { return String(x.username || '').toLowerCase() === uname; });
      if (!u || !pass || pass.length < 4) {
        return wrap({ success: false, message: 'Masukkan username terdaftar (superadmin/admin/staff) & password simulasi (min 4 karakter).' });
      }
      if (!u.aktif) return wrap({ success: false, message: 'Akun dinonaktifkan.' });
      const tok = 'SIM.' + u.username;
      db.logs.unshift({ id: 'LOG-' + Date.now(), waktu: new Date().toISOString(), username: u.username, peran: u.peran, aksi: 'LOGIN_SUKSES', modul: 'Autentikasi', detail: 'Masuk sesi Mode Simulasi Lokal' });
      saveSimDb(db);
      return wrap({
        success: true,
        message: 'Login berhasil (Mode Simulasi Lokal).',
        data: { token: tok, expiresInMinutes: 15, user: u, boot: simBoot(db, u) }
      });
    }

    const user = simSessionUser(db, token);
    if (!user) return wrap({ success: false, message: 'AUTH_EXPIRED: Sesi tidak valid.' });

    const requireSimRole = function (roles) {
      if (roles.indexOf(user.peran) === -1) throw new Error('FORBIDDEN: Akses ditolak untuk peran ' + user.peran);
    };

    try {
      if (action === 'logoutUser') return wrap({ success: true, message: 'Logout berhasil.' });
      if (action === 'validateSession') return wrap({ success: true, data: { valid: true, user: user } });
      if (action === 'bootstrapAdmin') return wrap({ success: true, data: simBoot(db, user) });
      if (action === 'changePassword') {
        if (String(data.newPassword || '').length < 8) return wrap({ success: false, message: 'Password minimal 8 karakter.' });
        return wrap({ success: true, message: 'Password berhasil diperbarui (Simulasi).' });
      }

      // Surat Masuk
      if (action === 'getSuratMasukList') return wrap({ success: true, data: db.suratMasuk });
      if (action === 'saveSuratMasuk') {
        const agenda = 'SM-' + ('000' + (db.suratMasuk.length + 1)).slice(-3) + '/XII/2026';
        const rec = Object.assign({
          id: 'SM-' + Date.now(),
          nomorAgenda: agenda,
          tanggalTerima: new Date().toISOString().slice(0, 10),
          tanggalSurat: new Date().toISOString().slice(0, 10),
          status: data.tujuanDisposisi ? 'DIDISPOSISI' : 'DICATAT',
          createdBy: user.username,
          createdAt: new Date().toISOString()
        }, data);
        db.suratMasuk.unshift(rec);
        db.logs.unshift({ id: 'LOG-' + Date.now(), waktu: new Date().toISOString(), username: user.username, peran: user.peran, aksi: 'CATAT_SURAT_MASUK', modul: 'Surat Masuk', detail: agenda + ' — ' + (rec.perihal || '') });
        saveSimDb(db);
        return wrap({ success: true, message: 'Surat masuk dicatat (' + agenda + ').', data: rec });
      }
      if (action === 'updateSuratMasuk') {
        requireSimRole(['SUPER_ADMIN', 'ADMIN']);
        const idx = db.suratMasuk.findIndex(function (x) { return x.id === data.id; });
        if (idx === -1) return wrap({ success: false, message: 'Data tidak ditemukan.' });
        Object.assign(db.suratMasuk[idx], data);
        saveSimDb(db);
        return wrap({ success: true, message: 'Surat masuk diperbarui.' });
      }
      if (action === 'deleteSuratMasuk') {
        requireSimRole(['SUPER_ADMIN', 'ADMIN']);
        db.suratMasuk = db.suratMasuk.filter(function (x) { return x.id !== data.id; });
        saveSimDb(db);
        return wrap({ success: true, message: 'Surat masuk dihapus.' });
      }

      // Surat Keluar
      if (action === 'getSuratKeluarList') return wrap({ success: true, data: db.suratKeluar });
      if (action === 'saveSuratKeluar') {
        requireSimRole(['SUPER_ADMIN', 'ADMIN']);
        const isTerbit = String(data.mode || 'DRAF').toUpperCase() === 'TERBIT';
        const jenis = db.jenisSurat.find(function (j) { return j.kode === data.kodeJenis; }) || {};
        const pjb = db.pejabat.find(function (p) { return p.id === data.pejabatId; }) || {};
        const nomor = isTerbit ? nextSimNomor(db, data.kodeJenis || 'SK') : '';
        const kodeV = isTerbit ? randCode10() : '';
        const rec = {
          id: data.id || ('SK-' + Date.now()),
          nomorSurat: nomor,
          kodeJenis: data.kodeJenis || 'SK',
          jenisNama: jenis.nama || 'Surat Keluar',
          tanggalSurat: isTerbit ? new Date().toISOString().slice(0, 10) : '',
          kontakId: data.kontakId || '',
          tujuan: data.tujuan || '',
          perihal: data.perihal || '',
          isi: data.isi || '',
          lampiran: data.lampiran || '-',
          pejabatId: pjb.id || '',
          pejabatNama: pjb.nama || '',
          pejabatJabatan: pjb.jabatan || '',
          kodeVerifikasi: kodeV,
          qrCodeUrl: kodeV ? ('?v=' + kodeV) : '',
          fileScanUrl: data.fileScanUrl || '',
          status: isTerbit ? 'TERBIT' : 'DRAF',
          alasanTarik: '',
          createdBy: user.username,
          createdAt: new Date().toISOString()
        };
        const idx = db.suratKeluar.findIndex(function (x) { return x.id === rec.id; });
        if (idx > -1) db.suratKeluar[idx] = rec; else db.suratKeluar.unshift(rec);
        db.logs.unshift({ id: 'LOG-' + Date.now(), waktu: new Date().toISOString(), username: user.username, peran: user.peran, aksi: isTerbit ? 'TERBITKAN_SURAT' : 'SIMPAN_DRAF', modul: 'Surat Keluar', detail: (nomor || rec.id) + ' — ' + rec.perihal });
        saveSimDb(db);
        return wrap({ success: true, message: isTerbit ? 'Surat diterbitkan (' + nomor + ').' : 'Draf surat disimpan.', data: rec });
      }
      if (action === 'tarikSuratKeluar') {
        requireSimRole(['SUPER_ADMIN', 'ADMIN']);
        if (String(data.alasanTarik || '').trim().length < 10) return wrap({ success: false, message: 'Alasan penarikan wajib minimal 10 karakter.' });
        const item = db.suratKeluar.find(function (x) { return x.id === data.id; });
        if (!item) return wrap({ success: false, message: 'Surat tidak ditemukan.' });
        item.status = 'DITARIK';
        item.alasanTarik = data.alasanTarik;
        db.logs.unshift({ id: 'LOG-' + Date.now(), waktu: new Date().toISOString(), username: user.username, peran: user.peran, aksi: 'TARIK_SURAT', modul: 'Surat Keluar', detail: item.nomorSurat + ': ' + data.alasanTarik });
        saveSimDb(db);
        return wrap({ success: true, message: 'Surat berhasil ditarik.' });
      }

      // Kontrak
      if (action === 'getKontrakList') return wrap({ success: true, data: db.kontrak });
      if (action === 'saveKontrak') {
        requireSimRole(['SUPER_ADMIN', 'ADMIN']);
        const nomor = nextSimNomor(db, data.kodeJenis || 'KTR');
        const rec = Object.assign({
          id: data.id || ('KTR-' + Date.now()),
          nomorKontrak: data.id ? data.nomorKontrak : nomor,
          status: 'AKTIF',
          statusDinamis: 'AKTIF',
          kodeVerifikasi: randCode10(),
          createdBy: user.username,
          createdAt: new Date().toISOString()
        }, data);
        const idx = db.kontrak.findIndex(function (x) { return x.id === rec.id; });
        if (idx > -1) db.kontrak[idx] = rec; else db.kontrak.unshift(rec);
        saveSimDb(db);
        return wrap({ success: true, message: 'Kontrak berhasil disimpan.', data: rec });
      }
      if (action === 'deleteKontrak') {
        requireSimRole(['SUPER_ADMIN', 'ADMIN']);
        db.kontrak = db.kontrak.filter(function (x) { return x.id !== data.id; });
        saveSimDb(db);
        return wrap({ success: true, message: 'Kontrak dihapus.' });
      }

      // Berita Acara
      if (action === 'getBeritaAcaraList') return wrap({ success: true, data: db.beritaAcara });
      if (action === 'saveBeritaAcara') {
        requireSimRole(['SUPER_ADMIN', 'ADMIN']);
        const isTerbit = String(data.mode || 'TERBIT').toUpperCase() === 'TERBIT';
        const nomor = isTerbit ? nextSimNomor(db, data.kodeJenis || 'BAST', data.tanggalKegiatan) : '';
        const rec = Object.assign({
          id: 'BA-' + Date.now(),
          nomorBA: nomor,
          kodeVerifikasi: isTerbit ? randCode10() : '',
          status: isTerbit ? 'TERBIT' : 'DRAF',
          createdBy: user.username,
          createdAt: new Date().toISOString()
        }, data);
        db.beritaAcara.unshift(rec);
        saveSimDb(db);
        return wrap({ success: true, message: isTerbit ? 'Berita Acara diterbitkan (' + nomor + ').' : 'Draf Berita Acara disimpan.', data: rec });
      }

      // Arsip Penting
      if (action === 'getArsipList') {
        requireSimRole(['SUPER_ADMIN', 'ADMIN']);
        const list = user.peran === 'SUPER_ADMIN' ? db.arsip : db.arsip.filter(function (a) { return a.klasifikasiAkses !== 'RAHASIA'; });
        return wrap({ success: true, data: list });
      }
      if (action === 'saveArsip') {
        requireSimRole(['SUPER_ADMIN', 'ADMIN']);
        if (data.klasifikasiAkses === 'RAHASIA' && user.peran !== 'SUPER_ADMIN') return wrap({ success: false, message: 'Hanya Super Admin untuk klasifikasi RAHASIA.' });
        const rec = Object.assign({ id: data.id || ('ARS-' + Date.now()), status: 'AKTIF', createdBy: user.username, createdAt: new Date().toISOString() }, data);
        const idx = db.arsip.findIndex(function (x) { return x.id === rec.id; });
        if (idx > -1) db.arsip[idx] = rec; else db.arsip.unshift(rec);
        saveSimDb(db);
        return wrap({ success: true, message: 'Arsip penting disimpan.', data: rec });
      }
      if (action === 'deleteArsip') {
        requireSimRole(['SUPER_ADMIN', 'ADMIN']);
        db.arsip = db.arsip.filter(function (x) { return x.id !== data.id; });
        saveSimDb(db);
        return wrap({ success: true, message: 'Arsip dihapus.' });
      }

      // CRM
      if (action === 'getCrmList') { requireSimRole(['SUPER_ADMIN', 'ADMIN']); return wrap({ success: true, data: db.crm }); }
      if (action === 'getCrmDetail') {
        requireSimRole(['SUPER_ADMIN', 'ADMIN']);
        const k = db.crm.find(function (c) { return c.id === data.id; });
        if (!k) return wrap({ success: false, message: 'Kontak tidak ditemukan.' });
        return wrap({ success: true, data: { kontak: k, interaksi: db.interaksi.filter(function (i) { return i.kontakId === k.id; }) } });
      }
      if (action === 'saveCrmKontak') {
        requireSimRole(['SUPER_ADMIN', 'ADMIN']);
        const rec = Object.assign({ id: data.id || ('CRM-' + Date.now()), jumlahInteraksi: 0, terakhirKontak: new Date().toISOString() }, data);
        const idx = db.crm.findIndex(function (x) { return x.id === rec.id; });
        if (idx > -1) db.crm[idx] = Object.assign({}, db.crm[idx], data); else db.crm.unshift(rec);
        saveSimDb(db);
        return wrap({ success: true, message: 'Kontak CRM disimpan.', data: rec });
      }
      if (action === 'deleteCrmKontak') {
        requireSimRole(['SUPER_ADMIN', 'ADMIN']);
        db.crm = db.crm.filter(function (x) { return x.id !== data.id; });
        saveSimDb(db);
        return wrap({ success: true, message: 'Kontak dihapus.' });
      }

      // Dashboard, Laporan, Logs
      if (action === 'getDashboardSummary') return wrap({ success: true, data: simDashboard(db, user) });
      if (action === 'getLogAktivitas') {
        requireSimRole(['SUPER_ADMIN', 'ADMIN']);
        const rows = user.peran === 'ADMIN' ? db.logs.filter(function (l) { return l.username === user.username; }) : db.logs;
        return wrap({ success: true, data: rows });
      }
      if (action === 'getLaporanRekap') {
        const mod = data.modul || 'surat_keluar';
        const map = { surat_masuk: db.suratMasuk, surat_keluar: db.suratKeluar, kontrak: db.kontrak, arsip: db.arsip, log: db.logs };
        return wrap({ success: true, data: map[mod] || [] });
      }

      // Master Data (Super Admin)
      if (action === 'getMasterPengguna') { requireSimRole(['SUPER_ADMIN']); return wrap({ success: true, data: db.pengguna }); }
      if (action === 'savePengguna') {
        requireSimRole(['SUPER_ADMIN']);
        const idx = db.pengguna.findIndex(function (u) { return u.id === data.id; });
        if (idx > -1) db.pengguna[idx] = Object.assign({}, db.pengguna[idx], data);
        else db.pengguna.push(Object.assign({ id: 'USR-' + Date.now(), aktif: true, failedAttempts: 0, lockedUntil: '' }, data));
        saveSimDb(db);
        return wrap({ success: true, message: 'Pengguna disimpan.' });
      }
      if (action === 'deletePengguna') {
        requireSimRole(['SUPER_ADMIN']);
        db.pengguna = db.pengguna.filter(function (u) { return u.id !== data.id; });
        saveSimDb(db);
        return wrap({ success: true, message: 'Pengguna dihapus.' });
      }
      if (action === 'getMasterPejabat') return wrap({ success: true, data: db.pejabat });
      if (action === 'savePejabat') {
        requireSimRole(['SUPER_ADMIN']);
        const idx = db.pejabat.findIndex(function (p) { return p.id === data.id; });
        if (idx > -1) db.pejabat[idx] = Object.assign({}, db.pejabat[idx], data);
        else db.pejabat.push(Object.assign({ id: 'PJB-' + Date.now(), aktif: true, urutan: db.pejabat.length + 1 }, data));
        saveSimDb(db);
        return wrap({ success: true, message: 'Pejabat penandatangan disimpan.' });
      }
      if (action === 'getMasterPerusahaan') return wrap({ success: true, data: db.perusahaan });
      if (action === 'savePerusahaan') {
        requireSimRole(['SUPER_ADMIN']);
        db.perusahaan = Object.assign({}, db.perusahaan, data);
        saveSimDb(db);
        return wrap({ success: true, message: 'Master perusahaan disimpan.' });
      }
      if (action === 'getMasterJenisSurat') return wrap({ success: true, data: db.jenisSurat });
      if (action === 'saveJenisSurat') {
        requireSimRole(['SUPER_ADMIN']);
        const idx = db.jenisSurat.findIndex(function (j) { return j.id === data.id; });
        if (idx > -1) db.jenisSurat[idx] = Object.assign({}, db.jenisSurat[idx], data);
        else db.jenisSurat.push(Object.assign({ id: 'JS-' + Date.now(), aktif: true, urutanMenu: db.jenisSurat.length + 1 }, data));
        saveSimDb(db);
        return wrap({ success: true, message: 'Master jenis surat disimpan.' });
      }
      if (action === 'saveBrandingApp') {
        requireSimRole(['SUPER_ADMIN']);
        db.branding = Object.assign({}, db.branding, data);
        saveSimDb(db);
        return wrap({ success: true, message: 'Branding aplikasi disimpan.' });
      }

      // Rahasia & Migrasi
      if (action === 'getStatusRahasia') { requireSimRole(['SUPER_ADMIN']); return wrap({ success: true, data: db.rahasiaStatus }); }
      if (action === 'simpanRahasia') {
        requireSimRole(['SUPER_ADMIN']);
        const items = data.items || {};
        Object.keys(items).forEach(function (k) {
          const row = db.rahasiaStatus.find(function (r) { return r.key === k; });
          if (row && items[k]) {
            if (items[k] === '__HAPUS__') { row.ada = false; row.nilaiTersamar = ''; }
            else { row.ada = true; row.nilaiTersamar = row.publik ? items[k] : items[k].slice(0, 4) + '••••••' + items[k].slice(-3); }
          }
        });
        saveSimDb(db);
        return wrap({ success: true, message: 'Script Properties berhasil diperbarui (Simulasi).' });
      }
      if (action === 'migrasiScan' || action === 'migrasiEksekusi') {
        requireSimRole(['SUPER_ADMIN']);
        const dryRun = action === 'migrasiScan';
        return wrap({
          success: true,
          message: dryRun ? 'Simulasi pemindaian spreadsheet sumber selesai.' : 'Migrasi delta selesai.',
          data: {
            dryRun: dryRun,
            results: [
              { sheet: 'CRM_Kontak', inserted: 12, updated: 3, skipped: 2 },
              { sheet: 'Surat_Masuk', inserted: 45, updated: 0, skipped: 5 },
              { sheet: 'Surat_Keluar', inserted: 38, updated: 1, skipped: 4 }
            ]
          }
        });
      }

      // Doc Engine
      if (action === 'de.template.list') return wrap({ success: true, data: db.deTemplates });
      if (action === 'de.template.scan') {
        const resScan = window.DocEngine ? window.DocEngine.scanText(data.isiTemplate || '') : { bidang: [], slotTtd: [1] };
        return wrap({ success: true, data: resScan });
      }
      if (action === 'de.template.save') {
        requireSimRole(['SUPER_ADMIN', 'ADMIN']);
        const rec = Object.assign({ id: data.id || ('TPL-' + Date.now()), versi: 1, aktif: true }, data);
        const idx = db.deTemplates.findIndex(function (t) { return t.id === rec.id; });
        if (idx > -1) db.deTemplates[idx] = Object.assign({}, db.deTemplates[idx], rec, { versi: (db.deTemplates[idx].versi || 1) + 1 });
        else db.deTemplates.unshift(rec);
        saveSimDb(db);
        return wrap({ success: true, message: 'Template Doc Engine disimpan.', data: rec });
      }

      // Struk & Printer
      if (action === 'struk.list' || action === 'struk.semua') return wrap({ success: true, data: db.stTemplates });
      if (action === 'printer.get') return wrap({ success: true, data: db.stPrinter });
      if (action === 'struk.simpan') {
        requireSimRole(['SUPER_ADMIN']);
        const idx = db.stTemplates.findIndex(function (t) { return t.id === data.id || t.kode === data.kode; });
        if (idx > -1) {
          db.stTemplates[idx].isi = data.isi;
          db.stTemplates[idx].lebar = Number(data.lebar) || 32;
          db.stTemplates[idx].versi = (db.stTemplates[idx].versi || 1) + 1;
        }
        saveSimDb(db);
        return wrap({ success: true, message: 'Template struk disimpan.' });
      }
      if (action === 'printer.simpan') {
        requireSimRole(['SUPER_ADMIN']);
        db.stPrinter = Object.assign({}, db.stPrinter, data);
        saveSimDb(db);
        return wrap({ success: true, message: 'Konfigurasi printer disimpan.', data: db.stPrinter });
      }
    } catch (err) {
      return wrap({ success: false, message: err && err.message ? err.message : 'Terjadi kesalahan.' });
    }

    return wrap({ success: false, message: 'Action tidak dikenal: ' + action });
  }

  window.API = {
    isGasConfigured: isGasConfigured,
    call: call,
    swr: swr,
    getCached: getCached,
    setCached: setCached,
    invalidateSwr: invalidateSwr,
    getToken: getToken,
    saveToken: saveToken,
    clearToken: clearToken,
    startAdaptivePolling: startAdaptivePolling,
    stopAdaptivePolling: stopAdaptivePolling
  };
})();