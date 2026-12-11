function formatHours(decimalHours) {
  const hours = Math.floor(decimalHours);
  const minutes = Math.round((decimalHours % 1) * 60);
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

function parseSessionDate(dateStr) {
  const now = new Date();
  if (!dateStr) return now;
  const trimmed = String(dateStr).trim();
  if (!trimmed) return now;

  // Unambiguous ISO yyyy-MM-dd in local time (avoid UTC midnight date shift)
  const iso = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) {
    return new Date(parseInt(iso[1], 10), parseInt(iso[2], 10) - 1, parseInt(iso[3], 10));
  }

  // Explicit 4-digit year present (e.g. "Dec 28 2025")
  if (/\b\d{4}\b/.test(trimmed)) {
    const parsed = new Date(trimmed);
    return isNaN(parsed.getTime()) ? now : parsed;
  }

  // Month/Day without year (e.g. "Dec 28"): infer most recent year so Dec viewed in Jan stays previous year
  const currentYear = now.getFullYear();
  let candidate = new Date(trimmed + ' ' + currentYear);
  if (isNaN(candidate.getTime())) return now;

  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  if (candidate.getTime() - now.getTime() > sevenDaysMs) {
    const prevYearCandidate = new Date(trimmed + ' ' + (currentYear - 1));
    if (!isNaN(prevYearCandidate.getTime())) {
      candidate = prevYearCandidate;
    }
  }
  return candidate;
}
window.parseSessionDate = parseSessionDate;

// Shared backend warning indicator (clears automatically when backend recovers)
function setBackendErrorState(isError, message) {
  if (typeof document === 'undefined' || !document.body) return;
  let badge = document.getElementById('studyFlowBackendNotice');
  if (!isError) {
    if (badge && badge.parentNode) badge.parentNode.removeChild(badge);
    return;
  }
  if (!badge) {
    badge = document.createElement('div');
    badge.id = 'studyFlowBackendNotice';
    badge.style.cssText = 'position:fixed;bottom:76px;left:16px;z-index:9997;background:#fef2f2;color:#991b1b;border:1px solid #fecaca;border-radius:8px;padding:8px 12px;font-size:12px;font-weight:600;box-shadow:0 4px 12px rgba(0,0,0,0.12);max-width:340px;';
    document.body.appendChild(badge);
  }
  badge.textContent = message || 'Backend sync unavailable — showing cached data.';
}
window.setBackendErrorState = setBackendErrorState;

const _inFlightBackendRequests = new Map();
const _backendResponseCache = new Map();
const BACKEND_CACHE_TTL_MS = 10000;

function _cloneBackendPayload(data) {
  if (data === null || typeof data !== 'object') return data;
  try {
    if (typeof structuredClone === 'function') return structuredClone(data);
  } catch (e) {}
  try {
    return JSON.parse(JSON.stringify(data));
  } catch (e) {
    return data;
  }
}

function _normalizeBackendDedupKey(baseUrl, queryString) {
  const parts = String(queryString || '')
    .replace(/^\?/, '')
    .split('&')
    .filter(part => part && !/^_t=/.test(part));
  const hasGetWatchData = parts.indexOf('action=getWatchData') !== -1;
  const cleanQuery = (hasGetWatchData ? parts.filter(part => part !== 'daysAgo=0') : parts)
    .sort()
    .join('&');
  return `${baseUrl}::${cleanQuery}`;
}

function invalidateBackendFetchCache(matchSubstr) {
  if (!matchSubstr) {
    _backendResponseCache.clear();
    return;
  }
  const needle = String(matchSubstr);
  for (const key of _backendResponseCache.keys()) {
    if (key.indexOf(needle) !== -1) {
      _backendResponseCache.delete(key);
    }
  }
}
window.invalidateBackendFetchCache = invalidateBackendFetchCache;

function _buildSameOriginProxyUrl(baseUrl, queryString) {
  const cleanQuery = String(queryString || '').replace(/^\?/, '');
  let proxyUrl = '/api/data';
  if (typeof baseUrl === 'string' && /^https?:\/\//i.test(baseUrl)) {
    proxyUrl += `?customUrl=${encodeURIComponent(baseUrl)}`;
  }
  if (!cleanQuery) return proxyUrl;
  return proxyUrl + (proxyUrl.indexOf('?') === -1 ? '?' : '&') + cleanQuery;
}

async function _executeBackendFetch(targetUrl) {
  const res = await fetch(targetUrl);
  if (!res.ok) {
    let errText = `Backend HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      if (errBody && (errBody.message || errBody.error)) {
        errText = errBody.message || errBody.error;
      }
    } catch (e) {}
    const httpErr = new Error(errText);
    httpErr.status = res.status;
    httpErr.isHttpError = true;
    throw httpErr;
  }
  const data = await res.json();
  if (data && !Array.isArray(data) && typeof data === 'object' && data.error) {
    const apiErr = new Error(data.message || data.error);
    apiErr.isApiError = true;
    throw apiErr;
  }
  return { res, data };
}

async function fetchBackendJson(queryString) {
  const base = (typeof getEffectiveWebAppUrl === 'function') ? getEffectiveWebAppUrl() : (window.WEB_APP_URL || '/api/data');
  const url = (typeof buildApiUrl === 'function')
    ? buildApiUrl(base, queryString)
    : base + (queryString ? ((base.indexOf('?') === -1 ? '?' : '&') + queryString.replace(/^\?/, '')) : '');

  const dedupKey = _normalizeBackendDedupKey(base, queryString);
  const cachedEntry = _backendResponseCache.get(dedupKey);
  if (cachedEntry && cachedEntry.expiresAt > Date.now()) {
    return _cloneBackendPayload(cachedEntry.data);
  }
  if (cachedEntry) {
    _backendResponseCache.delete(dedupKey);
  }

  if (_inFlightBackendRequests.has(dedupKey)) {
    const sharedData = await _inFlightBackendRequests.get(dedupKey);
    return _cloneBackendPayload(sharedData);
  }

  const requestPromise = (async () => {
    let result;
    try {
      result = await _executeBackendFetch(url);
    } catch (firstErr) {
      // Do not retry HTTP 4xx/5xx or explicit API errors; only retry transient network failures
      if (firstErr && (firstErr.isHttpError || firstErr.isApiError || firstErr.name === 'AbortError')) {
        setBackendErrorState(true, firstErr.isHttpError
          ? `Backend unavailable (${firstErr.status}) — cached data may be shown.`
          : `Backend error: ${firstErr.message}`);
        throw firstErr;
      }

      // Brief backoff retry, falling back to same-origin /api/data proxy if primary was cross-origin
      await new Promise(resolve => setTimeout(resolve, 300));
      const fallbackUrl = /^https?:\/\//i.test(url) ? _buildSameOriginProxyUrl(base, queryString) : url;
      try {
        result = await _executeBackendFetch(fallbackUrl);
      } catch (retryErr) {
        setBackendErrorState(true, 'Backend unreachable — showing cached data.');
        throw retryErr;
      }
    }

    const { res, data } = result;
    if (!res.headers || !res.headers.get('X-Proxy-Cache')) {
      setBackendErrorState(false);
    } else {
      setBackendErrorState(true, 'Using stale proxy cache — Google Sheets unreachable.');
    }
    _backendResponseCache.set(dedupKey, {
      data: data,
      expiresAt: Date.now() + BACKEND_CACHE_TTL_MS
    });
    return data;
  })();

  _inFlightBackendRequests.set(dedupKey, requestPromise);
  try {
    const resolved = await requestPromise;
    return _cloneBackendPayload(resolved);
  } finally {
    if (_inFlightBackendRequests.get(dedupKey) === requestPromise) {
      _inFlightBackendRequests.delete(dedupKey);
    }
  }
}
window.fetchBackendJson = fetchBackendJson;

    function openGasModal() {
      const modal = document.getElementById('gasModal');
      if (!modal) return;
      modal.style.display = 'flex';
      if (typeof window.setMenuOriginFromTrigger === 'function') {
        const panel = modal.querySelector('.pwa-modal-content');
        const triggerBtn = document.getElementById('gasScriptBtn');
        window.setMenuOriginFromTrigger(panel, triggerBtn);
      }
      const urlInput = document.getElementById('customGasUrlInput');
      if (urlInput) {
        urlInput.value = getGasWebAppUrl();
      }
      const codeDisplay = document.getElementById('gasCodeDisplay');
      if (codeDisplay && (!codeDisplay.textContent || codeDisplay.textContent.trim().length === 0)) {
        fetch('/google-apps-script-backend.js')
          .then(res => res.text())
          .then(text => {
            codeDisplay.textContent = text;
          })
          .catch(() => {
            codeDisplay.textContent = '// See google-apps-script-backend.js in project root';
          });
      }
    }

    function closeGasModal(e) {
      if (e && e.target && e.target !== document.getElementById('gasModal') && !e.target.classList.contains('pwa-modal-close-btn') && e.target.tagName !== 'BUTTON') {
        return;
      }
      const modal = document.getElementById('gasModal');
      if (modal) modal.style.display = 'none';
    }

    function saveCustomGasUrl() {
      const input = document.getElementById('customGasUrlInput');
      const status = document.getElementById('gasUrlSaveStatus');
      if (!input) return;
      const val = input.value.trim();
      setGasWebAppUrl(val);
      invalidateBackendFetchCache();
      if (status) {
        status.textContent = 'Saved! Web App URL updated.';
        status.style.color = 'var(--success)';
        setTimeout(() => { if (status) status.textContent = ''; }, 3000);
      }
      if (typeof alert === 'function') {
        alert('Google Apps Script URL saved successfully.');
      }
    }

    function resetCustomGasUrl() {
      setGasWebAppUrl('');
      invalidateBackendFetchCache();
      const input = document.getElementById('customGasUrlInput');
      if (input) input.value = getGasWebAppUrl();
      const status = document.getElementById('gasUrlSaveStatus');
      if (status) {
        status.textContent = 'Reset to default Web App URL.';
        status.style.color = 'var(--warning)';
        setTimeout(() => { if (status) status.textContent = ''; }, 3000);
      }
    }

    function copyGasScript() {
      const codeDisplay = document.getElementById('gasCodeDisplay');
      const btn = document.getElementById('copyGasBtn');
      const textToCopy = (codeDisplay && codeDisplay.textContent) ? codeDisplay.textContent : '';
      if (!textToCopy) {
        fetch('/google-apps-script-backend.js')
          .then(res => res.text())
          .then(code => {
            navigator.clipboard.writeText(code).then(() => {
              if (btn) btn.textContent = 'Copied!';
              setTimeout(() => { if (btn) btn.textContent = 'Copy Script'; }, 2000);
            });
          });
        return;
      }
      navigator.clipboard.writeText(textToCopy).then(() => {
        if (btn) btn.textContent = 'Copied!';
        setTimeout(() => { if (btn) btn.textContent = 'Copy Script'; }, 2000);
      }).catch(() => {
        if (btn) btn.textContent = 'Selected - press Ctrl+C';
      });
    }

    window.openGasModal = openGasModal;
    window.closeGasModal = closeGasModal;
    window.saveCustomGasUrl = saveCustomGasUrl;
    window.resetCustomGasUrl = resetCustomGasUrl;
    window.copyGasScript = copyGasScript;
    var db;
    var openInt = null, openSecs = 0, openStartTime = null;
    var forestTimerMode = 'open'; // 'open' or 'fixed'
    var forestOpenElapsedSeconds = 0;
    var forestOpenPlantedCount = 0;
    var forestDurationMinutes = 25;
    var forestTimerInterval = null;
    var forestRemainingSeconds = 25 * 60;
    var forestTotalSeconds = 25 * 60;
    var forestSessionStartTime = null;
    var forestSessionEndTime = null;
    var isForestRunning = false;

    // Initialize IndexedDB
    function initIndexedDB() {
      return new Promise((resolve, reject) => {
        const request = indexedDB.open('StudyDashboardDB', 1);
        request.onerror = () => { console.error('IndexedDB error:', request.error); reject(request.error); };
        request.onsuccess = () => { db = request.result; console.log('IndexedDB initialized'); resolve(db); };
        request.onupgradeneeded = (event) => {
          const database = event.target.result;
          if (!database.objectStoreNames.contains('dailyData')) database.createObjectStore('dailyData', { keyPath: 'id' });
          if (!database.objectStoreNames.contains('weeklyData')) database.createObjectStore('weeklyData', { keyPath: 'id' });
          if (!database.objectStoreNames.contains('monthlyData')) database.createObjectStore('monthlyData', { keyPath: 'id' });
          if (!database.objectStoreNames.contains('watchData')) database.createObjectStore('watchData', { keyPath: 'id' });
          if (!database.objectStoreNames.contains('plannerData')) database.createObjectStore('plannerData', { keyPath: 'id' });
        };
      });
    }

    // Save to IndexedDB
    function saveToIndexedDB(storeName, data) {
      return new Promise((resolve) => {
        if (!db) { resolve(); return; }
        const transaction = db.transaction([storeName], 'readwrite');
        const store = transaction.objectStore(storeName);
        store.clear();
        store.add({ id: 1, data: data, timestamp: Date.now() });
        transaction.oncomplete = () => resolve();
      });
    }

    // Get from IndexedDB
    function getFromIndexedDB(storeName) {
      return new Promise((resolve) => {
        if (!db) { resolve(null); return; }
        const transaction = db.transaction([storeName], 'readonly');
        const store = transaction.objectStore(storeName);
        const request = store.get(1);
        request.onsuccess = () => resolve(request.result ? request.result.data : null);
        request.onerror = () => resolve(null);
      });
    }

    // ============= SESSION MERGE HELPERS =============

    function mergeContinuousSessions(sessions) {
      if (!Array.isArray(sessions) || sessions.length <= 1) {
        return Array.isArray(sessions) ? [...sessions] : [];
      }
      const valid = sessions.filter(s => typeof s.hrs === 'number' && s.hrs > 0 && typeof s.start === 'number');
      if (valid.length <= 1) return valid;
      valid.sort((a, b) => a.start - b.start);

      const merged = [];
      let current = { ...valid[0] };

      for (let i = 1; i < valid.length; i++) {
        const next = valid[i];
        const currentEnd = current.start + current.hrs;
        const gap = next.start - currentEnd;

        // If sessions share nearly identical start time (duplicate sync entries), deduplicate duration
        if (Math.abs(next.start - current.start) <= 0.05) {
          current.hrs = Math.max(current.hrs, next.hrs);
          if (!current.plant && next.plant) current.plant = next.plant;
        } else if (gap <= 0.05) {
          // Merge contiguous sequential slices if gap is <= 3 minutes (0.05 hr) or overlapping
          const newEnd = Math.max(currentEnd, next.start + next.hrs);
          if (newEnd > currentEnd) {
            current.hrs = newEnd - current.start;
          }
          if (!current.plant && next.plant) current.plant = next.plant;
        } else {
          merged.push(current);
          current = { ...next };
        }
      }
      if (current) merged.push(current);
      return merged;
    }
    window.mergeContinuousSessions = mergeContinuousSessions;


