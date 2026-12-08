// ============================================================================
// auth.js — Autentikasi, RBAC, & Auto-Logout 15 Menit (Peringatan Menit ke-14)
// ============================================================================

(function () {
  const IDLE_WARN_MS = 14 * 60 * 1000; // Menit ke-14
  const IDLE_LOGOUT_MS = 15 * 60 * 1000; // Menit ke-15
  let _lastActivity = Date.now();
  let _idleInterval = null;
  let _warnModalOpen = false;
  let _listenersBound = false;

  function getUser() {
    try {
      const raw = sessionStorage.getItem('esurat_user') || localStorage.getItem('esurat_user');
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setSession(token, user, boot, remember) {
    API.saveToken(token, remember);
    const uStr = JSON.stringify(user);
    sessionStorage.setItem('esurat_user', uStr);
    if (remember) localStorage.setItem('esurat_user', uStr);
    if (boot) API.setCached('boot', boot);
    touchActivity();
    startIdleMonitor();
  }

  function clearSession() {
    API.clearToken();
    sessionStorage.removeItem('esurat_user');
    localStorage.removeItem('esurat_user');
    API.invalidateSwr('');
    stopIdleMonitor();
    closeIdleWarning();
  }

  function role() {
    const u = getUser();
    return u ? (u.peran || u.role || 'STAFF') : 'GUEST';
  }

  function isSuperAdmin() { return role() === 'SUPER_ADMIN'; }
  function isAdmin() { return role() === 'ADMIN' || role() === 'SUPER_ADMIN'; }
  function isStaff() { return role() === 'STAFF'; }

  function touchActivity() {
    _lastActivity = Date.now();
  }

  function startIdleMonitor() {
    if (!_listenersBound) {
      ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'].forEach(function (ev) {
        window.addEventListener(ev, function () {
          if (!_warnModalOpen) touchActivity();
        }, { passive: true });
      });
      _listenersBound = true;
    }
    stopIdleMonitor();
    _idleInterval = setInterval(function () {
      if (!API.getToken()) return;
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

    _warnModalOpen = true;
    const root = document.getElementById('modal-root');
    if (!root) return;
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
      '      <button id="btn-extend-session" class="w-full h-11 rounded-lg bg-primary-container text-on-primary font-semibold hover:bg-primary transition-all cursor-pointer">Perpanjang Sesi</button>',
      '      <button id="btn-logout-now" class="w-full h-11 rounded-lg border border-outline-variant text-on-surface hover:border-error hover:text-error transition-all cursor-pointer">Logout Sekarang</button>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');

    document.getElementById('btn-extend-session').onclick = async function () {
      touchActivity();
      closeIdleWarning();
      await API.call('validateSession', {});
      if (window.AppUI) window.AppUI.toast('Sesi berhasil diperpanjang 15 menit.', 'success');
    };
    document.getElementById('btn-logout-now').onclick = function () {
      closeIdleWarning();
      logout(false);
    };
  }

  function closeIdleWarning() {
    _warnModalOpen = false;
    const el = document.getElementById('idle-modal-overlay');
    if (el) el.remove();
  }

  async function logout(isTimeout) {
    try {
      if (API.getToken()) await API.call('logoutUser', {});
    } catch (e) {}
    clearSession();
    window.location.hash = '#/login';
    if (window.AppUI) {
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
