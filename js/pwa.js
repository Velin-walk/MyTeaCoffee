// ============= PWA SERVICE WORKER & INSTALLATION =============
var deferredInstallPrompt = null;

function isRunningStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches ||
         (window.navigator && window.navigator.standalone === true);
}

function setMenuOriginFromTrigger(panelEl, triggerEl) {
  if (!panelEl || typeof panelEl.getBoundingClientRect !== 'function') return;
  let trig = triggerEl;
  if (!trig || typeof trig.getBoundingClientRect !== 'function') {
    trig = (typeof document !== 'undefined' && document.activeElement && typeof document.activeElement.getBoundingClientRect === 'function')
      ? document.activeElement
      : null;
  }
  if (!trig || (typeof document !== 'undefined' && trig === document.body)) {
    panelEl.style.removeProperty('--menu-origin-x');
    panelEl.style.removeProperty('--menu-origin-y');
    return;
  }
  const tRect = trig.getBoundingClientRect();
  const pRect = panelEl.getBoundingClientRect();
  if ((!tRect.width && !tRect.height) || (!pRect.width && !pRect.height)) return;
  const tx = tRect.left + tRect.width / 2;
  const ty = tRect.top + tRect.height / 2;
  panelEl.style.setProperty('--menu-origin-x', Math.round(tx - pRect.left) + 'px');
  panelEl.style.setProperty('--menu-origin-y', Math.round(ty - pRect.top) + 'px');
}
window.setMenuOriginFromTrigger = setMenuOriginFromTrigger;

function updateInstallButtonVisibility() {
  const btn = document.getElementById('pwaInstallBtn');
  if (!btn) return;
  if (isRunningStandalone()) {
    btn.style.display = 'none';
  } else {
    btn.style.display = 'inline-flex';
  }
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  updateInstallButtonVisibility();
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  updateInstallButtonVisibility();
  console.log('Study Flow installed successfully.');
});

function handlePWAInstallClick() {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    deferredInstallPrompt.userChoice.then((choiceResult) => {
      if (choiceResult.outcome === 'accepted') {
        deferredInstallPrompt = null;
        updateInstallButtonVisibility();
      }
    });
    return;
  }

  const ua = navigator.userAgent.toLowerCase();
  const isIOS = /iphone|ipad|ipod/.test(ua);
  const modal = document.getElementById('pwaInstallModal');
  const modalBody = document.getElementById('pwaModalBody');

  if (isIOS) {
    modalBody.innerHTML = `
      <p style="margin-top:0;">To install <strong>Study Flow</strong> on your iPhone or iPad:</p>
      <ol style="padding-left:20px; margin:12px 0; line-height: 1.8;">
        <li>Tap the <strong>Share</strong> button <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:middle;"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg> in Safari.</li>
        <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
        <li>Tap <strong>Add</strong> in the top-right corner.</li>
      </ol>
    `;
  } else {
    modalBody.innerHTML = `
      <p style="margin-top:0;">To install <strong>Study Flow</strong> directly on your device:</p>
      <ul style="padding-left:20px; margin:12px 0; line-height: 1.8;">
        <li><strong>Chrome / Edge:</strong> Click the <strong>Install</strong> icon (⊕) in the browser address bar, or click menu (⋮) &rarr; <em>Install Study Flow</em>.</li>
        <li><strong>Android:</strong> Tap the browser menu (⋮) &rarr; <strong>Install app</strong> or <em>Add to Home screen</em>.</li>
        <li><strong>Preview mode:</strong> Open the app directly in a browser tab to install with one click.</li>
      </ul>
      <div style="margin-top:14px; text-align:center;">
        <a href="${window.location.href}" target="_blank" style="display:inline-block; padding:7px 16px; background:var(--input-bg); border:1px solid var(--border-color); border-radius:6px; color:var(--primary); font-weight:700; text-decoration:none;">Open in new tab ↗</a>
      </div>
    `;
  }
  if (modal) {
    modal.style.display = 'flex';
    const panel = modal.querySelector('.pwa-modal-content');
    const triggerBtn = document.getElementById('pwaInstallBtn');
    setMenuOriginFromTrigger(panel, triggerBtn);
  }
}

function closePWAModal(e) {
  if (e && e.target !== e.currentTarget && !e.target.classList.contains('pwa-modal-backdrop') && !e.target.classList.contains('pwa-modal-close-btn')) {
    return;
  }
  const modal = document.getElementById('pwaInstallModal');
  if (modal) modal.style.display = 'none';
}

function updateOfflineStatusBadge() {
  if (typeof document === 'undefined' || !document.body) return;
  const isOffline = (typeof navigator !== 'undefined' && navigator.onLine === false);
  let badge = document.getElementById('studyFlowOfflineBadge');
  if (!isOffline) {
    if (badge && badge.parentNode) badge.parentNode.removeChild(badge);
    return;
  }
  if (!badge) {
    badge = document.createElement('div');
    badge.id = 'studyFlowOfflineBadge';
    badge.textContent = 'Offline mode — timers & local history remain active';
    badge.style.cssText = 'position:fixed;bottom:16px;left:16px;z-index:9996;background:#1e293b;color:#f8fafc;border:1px solid rgba(255,255,255,0.2);border-radius:8px;padding:7px 12px;font-size:12px;font-weight:600;box-shadow:0 4px 12px rgba(0,0,0,0.2);';
    document.body.appendChild(badge);
  }
}

if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch((err) => {
      console.warn('Service worker registration failed:', err);
    });
  });
}

window.addEventListener('online', updateOfflineStatusBadge);
window.addEventListener('offline', updateOfflineStatusBadge);

document.addEventListener('DOMContentLoaded', () => {
  updateInstallButtonVisibility();
  updateOfflineStatusBadge();
});
updateInstallButtonVisibility();

