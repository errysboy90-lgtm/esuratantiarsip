// ============================================================================
// auth.js — Autentikasi, RBAC, & Auto-Logout 15 Menit (Peringatan Menit ke-14)
// ============================================================================

(function () {
  const IDLE_WARN_MS = 14 * 60 * 1000;   // Menit ke-14
  const IDLE_LOGOUT_MS = 15 * 60 * 1000; // Menit ke-15
  const USER_KEY = 'esurat_user';

  let _lastActivity = Date.now();
  let _idleInterval = null;
  let _warnModalOpen = false;
  let _listenersBound = false;
  let _loggingOut = false;

  function safeStorageGet(store, key) {
    try {
      return store.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function safeStorageSet(store, key, val) {
    try {
      store.setItem(key, val);
    } catch (e) {}
  }

  function safeStorageRemove(store, key) {
    try {
      store.removeItem(key);
    } catch (e) {}
  }

  function getUser() {
    try {
      const raw = safeStorageGet(sessionStorage, USER_KEY) || safeStorageGet(localStorage, USER_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  function setSession(token, user, boot, remember) {
    _loggingOut = false;
    if (window.API && typeof window.API.saveToken === 'function') {
      window.API.saveToken(token, !!remember);
    }
    if (user && typeof user === 'object') {
      const uStr = JSON.stringify(user);
      safeStorageSet(sessionStorage, USER_KEY, uStr);
      if (remember) {
        safeStorageSet(localStorage, USER_KEY, uStr);
      } else {
        safeStorageRemove(localStorage, USER_KEY);
      }
    }
    if (boot && window.API && typeof window.API.setCached === 'function') {
      window.API.setCached('boot', boot);
    }
    touchActivity();
    startIdleMonitor();
  }

  function clearSession() {
    if (window.API && typeof window.API.clearToken === 'function') {
      window.API.clearToken();
    }
    safeStorageRemove(sessionStorage, USER_KEY);
    safeStorageRemove(localStorage, USER_KEY);
    if (window.API && typeof window.API.invalidateSwr === 'function') {
      window.API.invalidateSwr('');
    }
    stopIdleMonitor();
    closeIdleWarning();
  }

  function role() {
    const u = getUser();
    const rawRole = u ? (u.peran || u.role || 'STAFF') : 'GUEST';
    return String(rawRole).toUpperCase();
  }

  function isSuperAdmin() {
    return role() === 'SUPER_ADMIN';
  }

  function isAdmin() {
    const r = role();
    return r === 'ADMIN' || r === 'SUPER_ADMIN';
  }

  function isStaff() {
    return role() === 'STAFF';
  }

  function touchActivity() {
    _lastActivity = Date.now();
  }

  function onUserActivity() {
    if (!_warnModalOpen) {
      touchActivity();
    }
  }

  function startIdleMonitor() {
    if (!_listenersBound) {
      ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'].forEach(function (ev) {
        window.addEventListener(ev, onUserActivity, { passive: true });
      });
      _listenersBound = true;
    }
    stopIdleMonitor();
    _idleInterval = setInterval(function () {
      const hasToken = window.API && typeof window.API.getToken === 'function' ? !!window.API.getToken() : false;
      if (!hasToken) {
        closeIdleWarning();
        return;
      }
      const idleMs = Date.now() - _lastActivity;
      if (idleMs >= IDLE_LOGOUT_MS) {
        closeIdleWarning();
        logout(true);
      } else if (idleMs >= IDLE_WARN_MS) {
        const sisaDetik = Math.max(0, Math.ceil((IDLE_LOGOUT_MS - idleMs) / 1000));
        showIdleWarning(sisaDetik);
      }
    }, 1000);
  }

  function stopIdleMonitor() {
    if (_idleInterval) {
      clearInterval(_idleInterval);
      _idleInterval = null;
    }
  }

  function showIdleWarning(sisaDetik) {
    const mm = ('0' + Math.floor(sisaDetik / 60)).slice(-2);
    const ss = ('0' + (sisaDetik % 60)).slice(-2);
    const countdownStr = mm + ':' + ss;

    const existing = document.getElementById('auto-logout-countdown');
    if (_warnModalOpen && existing) {
      existing.textContent = countdownStr;
      return;
    }

    const root = document.getElementById('modal-root');
    if (!root) return;

    _warnModalOpen = true;
    root.innerHTML = [
      '<div id="idle-modal-overlay" class="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-surface-container-lowest/80 backdrop-blur-md">',
      '  <div class="w-full max-w-[380px] glass-modal border border-outline-variant rounded-2xl p-8 text-center shadow-2xl">',
      '    <div class="w-14 h-14 mx-auto rounded-full bg-primary/15 border border-primary/40 flex items-center justify-center mb-5">',
      '      <span class="material-symbols-outlined text-primary text-3xl">timer</span>',
      '    </div>',
      '    <h3 class="text-headline-sm text-on-surface font-bold mb-2">Sesi Akan Segera Berakhir</h3>',
      '    <p class="text-body-sm text-on-surface-variant mb-5">Anda tidak melakukan aktivitas selama 14 menit. Demi keamanan sistem, sesi Anda akan otomatis berakhir dalam:</p>',
      '    <div id="auto-logout-countdown" class="font-mono-doc text-3xl font-bold text-primary tracking-widest mb-6">' + countdownStr + '</div>',
      '    <div class="flex flex-col gap-3">',
      '      <button id="btn-extend-session" type="button" class="w-full h-11 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary transition-all cursor-pointer">Perpanjang Sesi</button>',
      '      <button id="btn-logout-now" type="button" class="w-full h-11 rounded-lg border border-outline-variant text-on-surface hover:border-error hover:text-error transition-all cursor-pointer">Logout Sekarang</button>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');

    const btnExtend = document.getElementById('btn-extend-session');
    const btnLogout = document.getElementById('btn-logout-now');

    if (btnExtend) {
      btnExtend.onclick = async function () {
        touchActivity();
        closeIdleWarning();
        try {
          if (window.API && typeof window.API.call === 'function') {
            await window.API.call('validateSession', {});
          }
          if (window.AppUI && typeof window.AppUI.toast === 'function') {
            window.AppUI.toast('Sesi berhasil diperpanjang 15 menit.', 'success');
          }
        } catch (e) {
          if (window.AppUI && typeof window.AppUI.toast === 'function') {
            window.AppUI.toast('Gagal memvalidasi ulang sesi ke server.', 'warning');
          }
        }
      };
    }

    if (btnLogout) {
      btnLogout.onclick = function () {
        closeIdleWarning();
        logout(false);
      };
    }
  }

  function closeIdleWarning() {
    _warnModalOpen = false;
    const el = document.getElementById('idle-modal-overlay');
    if (el) el.remove();
  }

  async function logout(isTimeout) {
    if (_loggingOut) return;
    _loggingOut = true;
    try {
      const tok = window.API && typeof window.API.getToken === 'function' ? window.API.getToken() : '';
      if (tok && window.API && typeof window.API.call === 'function') {
        await window.API.call('logoutUser', {});
      }
    } catch (e) {}
    clearSession();
    _loggingOut = false;
    if (window.location.hash !== '#/login') {
      window.location.hash = '#/login';
    }
    if (window.AppUI && typeof window.AppUI.toast === 'function') {
      window.AppUI.toast(
        isTimeout ? 'Sesi berakhir otomatis karena 15 menit tidak aktif.' : 'Anda telah keluar dari sistem.',
        isTimeout ? 'warning' : 'info'
      );
    }
  }

  window.Auth = {
    getUser: getUser,
    setSession: setSession,
    clearSession: clearSession,
    role: role,
    isSuperAdmin: isSuperAdmin,
    isAdmin: isAdmin,
    isStaff: isStaff,
    touchActivity: touchActivity,
    startIdleMonitor: startIdleMonitor,
    logout: logout
  };
})();