    // ================= 10 AUTHENTIC BOTANICAL PLANTS OF NEPAL =================
    // Loaded modularly from /plants/registry.js
    const NEPAL_PLANTS = window.NEPAL_PLANTS || [];

    // ================= ORIGINAL SOURCE API & LOGGING =================
    var WEB_APP_URL = (typeof getEffectiveWebAppUrl === 'function') ? getEffectiveWebAppUrl() : (window.WEB_APP_URL || '/api/data');

    // ================= STATE VARIABLES =================
    let selectedPlantId = parseInt(typeof safeStorageGet === 'function' ? safeStorageGet('selectedNepalPlantId', '') : '', 10);
    if (isNaN(selectedPlantId) || !selectedPlantId) {
      const initialPlant = (typeof getSelectedNepalPlant === 'function' ? getSelectedNepalPlant() : (window.NEPAL_PLANTS && window.NEPAL_PLANTS[0])) || { id: 4 };
      selectedPlantId = initialPlant.id;
      if (typeof safeStorageSet === 'function') safeStorageSet('selectedNepalPlantId', selectedPlantId);
    }
    let timerMode = 'fixed'; // 'fixed' or 'open'
    let openElapsedSecs = 0;
    let openPlantedCycles = 0;
    let timerDurationMins = 25;
    let timerTotalSecs = 25 * 60;
    let timerRemainingSecs = 25 * 60;
    let sessionStartTime = null;
    let sessionTargetEndTime = null;
    let isSessionActive = false;
    let sessionTimerInterval = null;
    let activeForestFilter = 'today';
    let currentCatalogCategory = 'all';

    let forestFixedTimeout = null;
    let _forestPendingRemoteVerify = false;
    let _forestLocalStartAt = 0;

    function clearFixedTimerTimeout() {
      if (forestFixedTimeout) {
        clearTimeout(forestFixedTimeout);
        forestFixedTimeout = null;
      }
    }

    function readActiveSessionSafe() {
      if (typeof safeGetJsonStorage === 'function') {
        return safeGetJsonStorage('activeFocusSession', null, v => v && typeof v === 'object' && typeof v.startTime === 'number' && v.startTime > 0);
      }
      try {
        const p = JSON.parse(localStorage.getItem('activeFocusSession'));
        return (p && typeof p === 'object' && p.startTime > 0) ? p : null;
      } catch (e) {
        return null;
      }
    }

    function writeActiveSessionSafe(obj) {
      try {
        const raw = JSON.stringify(obj);
        if (typeof safeStorageSet === 'function') safeStorageSet('activeFocusSession', raw);
        else localStorage.setItem('activeFocusSession', raw);
      } catch (e) {}
    }

    function syncForestTimer() {
      if (!isSessionActive) return;
      const now = Date.now();
      const isPageHidden = typeof document !== 'undefined' && document.hidden;
      if (timerMode === 'open') {
        openElapsedSecs = Math.max(0, Math.floor((now - sessionStartTime) / 1000));
        const completedCycles = Math.floor(openElapsedSecs / 1500);
        const safeTargetCycles = Math.min(completedCycles, 48);
        if (!isPageHidden && !_forestPendingRemoteVerify && safeTargetCycles > openPlantedCycles) {
          const plant = getCurrentPlant();
          for (let c = openPlantedCycles + 1; c <= safeTargetCycles; c++) {
            saveForestRecord(plant, 25, true, 'mature', 100, sessionStartTime + (c * 1500 * 1000));
          }
          openPlantedCycles = safeTargetCycles;
          const active = readActiveSessionSafe();
          if (active) {
            active.plantedCycles = openPlantedCycles;
            writeActiveSessionSafe(active);
          }
          playSuccessChime();
          renderForestPlots();
        }
        renderTimerDisplay();
      } else {
        const remaining = Math.max(0, Math.round((sessionTargetEndTime - now) / 1000));
        timerRemainingSecs = remaining;
        renderTimerDisplay();
        if (remaining <= 0 && !_forestPendingRemoteVerify) {
          completeForestSession();
        }
      }
    }

    function stopLocalForestSessionForRemote() {
      if (!isSessionActive) return;
      if (sessionTimerInterval) clearInterval(sessionTimerInterval);
      clearFixedTimerTimeout();
      sessionTimerInterval = null;
      isSessionActive = false;
      _forestPendingRemoteVerify = false;
      sessionStartTime = null;
      sessionTargetEndTime = null;
      openElapsedSecs = 0;
      openPlantedCycles = 0;
      if (typeof safeStorageRemove === 'function') safeStorageRemove('activeFocusSession');
      else try { localStorage.removeItem('activeFocusSession'); } catch (e) {}

      const btnStart = document.getElementById('btnStartForestSession');
      const btnCompleteOpen = document.getElementById('btnCompleteOpenSession');
      const btnGiveUp = document.getElementById('btnGiveUpForestSession');
      const pillRow = document.getElementById('forestDurationRow');
      const modeSwitcher = document.querySelector('.timer-mode-switcher');
      if (btnStart) btnStart.style.display = 'inline-flex';
      if (btnCompleteOpen) btnCompleteOpen.style.display = 'none';
      if (btnGiveUp) btnGiveUp.style.display = 'none';
      if (pillRow) pillRow.style.opacity = '1';
      if (modeSwitcher) modeSwitcher.style.opacity = '1';
      renderTimerDisplay(false);
      renderForestPlots();
    }

    function verifyForestRemoteState(props) {
      if (!isSessionActive || !props || typeof props !== 'object' || props.error) return;
      const checkedStart = sessionStartTime || 0;
      if (reconcileTimerState(props, checkedStart) !== 'stopped') {
        if (_forestPendingRemoteVerify) {
          _forestPendingRemoteVerify = false;
          syncForestTimer();
        }
        return;
      }
      stopLocalForestSessionForRemote();
    }

    function checkForestRemoteState() {
      if (!isSessionActive || !sessionStartTime) return;
      const checkedStart = sessionStartTime;
      const apiBase = (typeof getEffectiveWebAppUrl === 'function') ? getEffectiveWebAppUrl() : WEB_APP_URL;
      const stateUrl = (typeof buildApiUrl === 'function')
        ? buildApiUrl(apiBase, `action=getState&_t=${Date.now()}`)
        : `${apiBase}${apiBase.indexOf('?') === -1 ? '?' : '&'}action=getState&_t=${Date.now()}`;
      fetch(stateUrl)
        .then(res => {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(props => {
          if (!isSessionActive || sessionStartTime !== checkedStart) return;
          verifyForestRemoteState(props);
        })
        .catch(() => {
          const local = readActiveSessionSafe();
          if (local && local.startTime === checkedStart && !local.synced) _forestPendingRemoteVerify = false;
        });
    }

    function getCurrentPlant() {
      if (typeof getSelectedNepalPlant === 'function') {
        const sel = getSelectedNepalPlant();
        if (sel) return sel;
      }
      const plants = window.NEPAL_PLANTS || NEPAL_PLANTS || [];
      let id = selectedPlantId;
      const stored = parseInt(typeof safeStorageGet === 'function' ? safeStorageGet('selectedNepalPlantId', '') : '', 10);
      if (!isNaN(stored) && stored > 0) id = stored;
      const match = plants.find(p => p.id === id);
      if (match) return match;
      if (plants.length > 0) {
        if (typeof safeStorageSet === 'function') safeStorageSet('selectedNepalPlantId', plants[0].id);
        return plants[0];
      }
      return { id: 4, slug: 'rhododendron', nepali: 'लालीगुराँस', english: 'Rhododendron', scientific: 'Rhododendron arboreum', category: 'National Flower / Tree', icon: '🌺' };
    }

    // ================= TIMER MODE TOGGLE =================
    function setTimerMode(mode) {
      if (isSessionActive) return;
      timerMode = mode;
      document.getElementById('btnModeFixed')?.classList.toggle('active', mode === 'fixed');
      document.getElementById('btnModeOpen')?.classList.toggle('active', mode === 'open');

      const durationRow = document.getElementById('forestDurationRow');
      if (durationRow) {
        durationRow.style.display = mode === 'fixed' ? 'flex' : 'none';
      }

      const btnStart = document.getElementById('btnStartForestSession');
      if (btnStart) {
        btnStart.innerHTML = mode === 'fixed' ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><path d="M12 22V12M12 12C9 12 6 9.5 6 6c3.5 0 6 2.5 6 6zM12 14c3 0 6-2 6-5-3 0-6 2-6 5z"/></svg> Plant & Focus' : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><path d="M12 22V12M12 12C9 12 6 9.5 6 6c3.5 0 6 2.5 6 6zM12 14c3 0 6-2 6-5-3 0-6 2-6 5z"/></svg> Start Focus';
      }

      if (mode === 'open') {
        openElapsedSecs = 0;
      }
      renderTimerDisplay();
    }

    // ================= THEME SELECTOR =================
    function changeForestTheme(themeClass) {
      document.body.className = '';
      if (themeClass && themeClass !== 'default') {
        document.body.classList.add(themeClass);
      }
      if (typeof safeStorageSet === 'function') {
        safeStorageSet('selectedTheme', themeClass);
      } else {
        try { localStorage.setItem('selectedTheme', themeClass); } catch (e) {}
      }
    }

    // Load saved theme
    (function initTheme() {
      const savedTheme = (typeof safeStorageGet === 'function' ? safeStorageGet('selectedTheme', 'theme-forest') : 'theme-forest') || 'theme-forest';
      if (savedTheme) {
        changeForestTheme(savedTheme);
        const sel = document.getElementById('forestThemeSelect');
        if (sel) sel.value = savedTheme;
      }
    })();

    // ================= FULLSCREEN =================
    function toggleFullscreen() {
      const isFull = document.body.classList.toggle('is-fullscreen');
      const btn = document.getElementById('btnFullscreenHeader');
      if (isFull) {
        if (btn) btn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg><span class="header-btn-label">Exit</span>';
        if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
      } else {
        if (btn) btn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg><span class="header-btn-label">Fullscreen</span>';
        if (document.exitFullscreen && document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
      }
    }

    // ================= TIMER DURATION =================
    function setTimerDuration(mins, btn) {
      if (isSessionActive) return;
      timerDurationMins = mins;
      timerTotalSecs = mins * 60;
      timerRemainingSecs = timerTotalSecs;

      document.querySelectorAll('#forestDurationRow .duration-pill').forEach(el => el.classList.remove('active'));
      if (btn) btn.classList.add('active');
      renderTimerDisplay();
    }

    // ================= 10 AUTHENTIC BOTANICAL SVG ENGINE =================
    // Botanical illustration engine & helpers loaded modularly from /plants/registry.js

    // ================= RENDER TIMER =================
    function renderTimerDisplay(isWithered = false) {
      const plant = getCurrentPlant();
      const digits = document.getElementById('forestTimerDigits');
      const ring = document.getElementById('forestGrowthRing');
      const graphic = document.getElementById('forestGrowthStageGraphic');
      const status = document.getElementById('forestStatusLabel');

      if (timerMode === 'open') {
        const hrs = Math.floor(openElapsedSecs / 3600);
        const mins = Math.floor((openElapsedSecs % 3600) / 60);
        const secs = openElapsedSecs % 60;
        const str = hrs > 0
          ? `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
          : `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        if (digits) digits.innerText = str;

        const cycleSecs = 25 * 60;
        const curElapsed = openElapsedSecs % cycleSecs;
        const pct = (curElapsed / cycleSecs) * 100;

        if (ring) {
          const circum = 660;
          const offset = circum - (circum * pct / 100);
          ring.style.strokeDashoffset = offset;
          ring.style.stroke = isWithered ? 'var(--danger)' : 'var(--primary)';
        }

        if (graphic) {
          const nextMarkup = getPlantGrowthSvg(plant, pct, isWithered);
          if (graphic.dataset.lastMarkup !== nextMarkup) {
            graphic.dataset.lastMarkup = nextMarkup;
            graphic.innerHTML = nextMarkup;
          }
        }

        if (status) {
          if (isWithered) {
            status.innerText = 'Session Discarded';
            status.style.color = 'var(--danger)';
          } else if (!isSessionActive) {
            status.innerText = 'Ready to Focus (Open Timer)';
            status.style.color = 'var(--primary)';
          } else if (openElapsedSecs > 0 && curElapsed < 3 && openPlantedCycles > 0) {
            status.innerText = `${plant.nepali} successfully planted!`;
            status.style.color = 'var(--primary)';
          } else if (pct < 25) {
            status.innerText = `Sprouting ${plant.nepali}...`;
            status.style.color = 'var(--primary)';
          } else if (pct < 60) {
            status.innerText = `Growing ${plant.nepali}...`;
            status.style.color = 'var(--primary)';
          } else if (pct < 95) {
            status.innerText = `Budding ${plant.nepali}...`;
            status.style.color = 'var(--primary)';
          } else if (pct < 100) {
            status.innerText = `Maturing ${plant.nepali}...`;
            status.style.color = 'var(--primary)';
          } else {
            status.innerText = `${plant.nepali} successfully planted!`;
            status.style.color = 'var(--primary)';
          }
        }
        return;
      }

      // Fixed Countdown Mode
      const mins = Math.floor(timerRemainingSecs / 60);
      const secs = timerRemainingSecs % 60;
      const str = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

      if (digits) digits.innerText = str;

      const elapsed = timerTotalSecs - timerRemainingSecs;
      const pct = timerTotalSecs > 0 ? (elapsed / timerTotalSecs) * 100 : 0;

      if (ring) {
        const circum = 660;
        const offset = circum - (circum * pct / 100);
        ring.style.strokeDashoffset = offset;
        ring.style.stroke = isWithered ? 'var(--danger)' : 'var(--primary)';
      }

      if (graphic) {
        const nextMarkup = getPlantGrowthSvg(plant, pct, isWithered);
        if (graphic.dataset.lastMarkup !== nextMarkup) {
          graphic.dataset.lastMarkup = nextMarkup;
          graphic.innerHTML = nextMarkup;
        }
      }

      if (status) {
        if (isWithered) {
          status.innerText = 'Withered (Session Abandoned)';
          status.style.color = 'var(--danger)';
        } else if (!isSessionActive) {
          status.innerText = pct >= 100 ? `${plant.nepali} successfully planted!` : 'Ready to Plant';
          status.style.color = 'var(--primary)';
        } else if (pct < 25) {
          status.innerText = `Sprouting ${plant.nepali}...`;
          status.style.color = 'var(--primary)';
        } else if (pct < 60) {
          status.innerText = `Growing ${plant.nepali}...`;
          status.style.color = 'var(--primary)';
        } else if (pct < 95) {
          status.innerText = `Budding ${plant.nepali}...`;
          status.style.color = 'var(--primary)';
        } else if (pct < 100) {
          status.innerText = `Maturing ${plant.nepali}...`;
          status.style.color = 'var(--primary)';
        } else {
          status.innerText = `${plant.nepali} successfully planted!`;
          status.style.color = 'var(--primary)';
        }
      }
    }

    // ================= SESSION CONTROL =================
    function startOrResumeSession(isResuming = false) {
      if (isSessionActive) return;
      isSessionActive = true;
      clearFixedTimerTimeout();
      if (!isResuming) {
        sessionStartTime = Date.now();
        _forestLocalStartAt = sessionStartTime;
        _forestPendingRemoteVerify = false;
        openPlantedCycles = 0;
        writeActiveSessionSafe({
          startTime: sessionStartTime,
          mode: timerMode,
          durationMinutes: timerDurationMins,
          plantedCycles: 0
        });
        if (typeof publishTimerState === 'function') {
          publishTimerState(sessionStartTime, timerMode === 'fixed' ? timerDurationMins : null);
        }
      } else {
        _forestLocalStartAt = 0;
        _forestPendingRemoteVerify = true;
        const active = readActiveSessionSafe();
        if (active && typeof active.plantedCycles === 'number' && active.plantedCycles >= 0) {
          openPlantedCycles = active.plantedCycles;
        } else {
          const history = typeof safeGetJsonStorage === 'function'
            ? safeGetJsonStorage('nepalForestHistory', [], Array.isArray)
            : [];
          openPlantedCycles = history.filter(item => item && item.source !== 'charts' && item.source !== 'charts-sync' && item.timestamp >= (sessionStartTime - 2000)).length;
        }
      }

      const btnStart = document.getElementById('btnStartForestSession');
      const btnCompleteOpen = document.getElementById('btnCompleteOpenSession');
      const btnGiveUp = document.getElementById('btnGiveUpForestSession');
      const pillRow = document.getElementById('forestDurationRow');
      const modeSwitcher = document.querySelector('.timer-mode-switcher');

      if (btnStart) btnStart.style.display = 'none';
      if (pillRow) pillRow.style.opacity = '0.4';
      if (modeSwitcher) modeSwitcher.style.opacity = '0.4';

      if (timerMode === 'open') {
        openElapsedSecs = isResuming ? Math.max(0, Math.floor((Date.now() - sessionStartTime) / 1000)) : 0;
        if (btnCompleteOpen) btnCompleteOpen.style.display = 'inline-flex';
        if (btnGiveUp) {
          btnGiveUp.style.display = 'inline-flex';
          btnGiveUp.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg> Discard';
        }
        renderTimerDisplay();
        sessionTimerInterval = setInterval(syncForestTimer, 1000);
        syncForestTimer();
      } else {
        timerTotalSecs = timerDurationMins * 60;
        sessionTargetEndTime = sessionStartTime + (timerTotalSecs * 1000);
        timerRemainingSecs = Math.max(0, Math.round((sessionTargetEndTime - Date.now()) / 1000));
        if (btnCompleteOpen) btnCompleteOpen.style.display = 'none';
        if (btnGiveUp) {
          btnGiveUp.style.display = 'inline-flex';
          btnGiveUp.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg> Give Up';
        }
        renderTimerDisplay();
        if (timerRemainingSecs <= 0) {
          completeForestSession();
        } else {
          const delay = Math.max(0, sessionTargetEndTime - Date.now()) + 150;
          forestFixedTimeout = setTimeout(() => {
            if (isSessionActive && timerMode === 'fixed') syncForestTimer();
          }, Math.min(delay, 2147483647));
          sessionTimerInterval = setInterval(syncForestTimer, 1000);
        }
      }
    }

    function completeOpenSession() {
      if (!isSessionActive || timerMode !== 'open') return;

      clearInterval(sessionTimerInterval);
      sessionTimerInterval = null;
      isSessionActive = false;
      sessionStartTime = null;
      sessionTargetEndTime = null;
      try { localStorage.removeItem('activeFocusSession'); } catch (e) {}

      const plant = getCurrentPlant();
      const remainingSecs = openElapsedSecs % 1500;
      const remainingMins = Math.round(remainingSecs / 60);

      if (remainingMins >= 1) {
        const pct = Math.min(100, (remainingSecs / 1500) * 100);
        let stage = 'sprout';
        if (pct < 25) stage = 'sprout';
        else if (pct < 60) stage = 'growing';
        else if (pct < 95) stage = 'budding';
        else if (pct < 100) stage = 'maturing';
        else stage = 'mature';

        saveForestRecord(plant, remainingMins, true, stage, pct);
      } else if (openPlantedCycles === 0 && openElapsedSecs >= 10) {
        saveForestRecord(plant, 1, true, 'sprout', Math.min(24, Math.max(1, Math.round((openElapsedSecs / 1500) * 100))));
      }

      // Log full continuous study session once for Study Charts / Google Sheets
      const totalElapsedMins = Math.max(1, Math.round(openElapsedSecs / 60));
      if (totalElapsedMins >= 1 && typeof logData === 'function') {
        const fullDuration = `${Math.floor(totalElapsedMins / 60).toString().padStart(2, '0')}:${(totalElapsedMins % 60).toString().padStart(2, '0')}:00`;
        logData("Open", fullDuration, "N/A", plant.nepali);
      }

      openPlantedCycles = 0;
      playSuccessChime();

      const btnStart = document.getElementById('btnStartForestSession');
      const btnCompleteOpen = document.getElementById('btnCompleteOpenSession');
      const btnGiveUp = document.getElementById('btnGiveUpForestSession');
      const pillRow = document.getElementById('forestDurationRow');
      const modeSwitcher = document.querySelector('.timer-mode-switcher');

      if (btnStart) {
        btnStart.style.display = 'inline-flex';
        btnStart.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><path d="M12 22V12M12 12C9 12 6 9.5 6 6c3.5 0 6 2.5 6 6zM12 14c3 0 6-2 6-5-3 0-6 2-6 5z"/></svg> Start Focus';
      }
      if (btnCompleteOpen) btnCompleteOpen.style.display = 'none';
      if (btnGiveUp) btnGiveUp.style.display = 'none';
      if (pillRow) pillRow.style.opacity = '1';
      if (modeSwitcher) modeSwitcher.style.opacity = '1';

      openElapsedSecs = 0;
      renderTimerDisplay(false);
      renderForestPlots();
    }

    function giveUpSession() {
      if (!isSessionActive) return;
      const plant = getCurrentPlant();

      const btnStart = document.getElementById('btnStartForestSession');
      const btnCompleteOpen = document.getElementById('btnCompleteOpenSession');
      const btnGiveUp = document.getElementById('btnGiveUpForestSession');
      const pillRow = document.getElementById('forestDurationRow');
      const modeSwitcher = document.querySelector('.timer-mode-switcher');

      if (timerMode === 'open') {
        const ok = confirm(`Do you want to discard this open study session? Your "${plant.nepali}" will not be saved.`);
        if (!ok) return;

        clearInterval(sessionTimerInterval);
        sessionTimerInterval = null;
        isSessionActive = false;
        sessionStartTime = null;
        sessionTargetEndTime = null;
        openPlantedCycles = 0;
        try { localStorage.removeItem('activeFocusSession'); } catch (e) {}
        if (typeof publishTimerState === 'function') {
          publishTimerState(0, null);
        }

        renderTimerDisplay(true);

        if (btnStart) {
          btnStart.style.display = 'inline-flex';
          btnStart.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><path d="M12 22V12M12 12C9 12 6 9.5 6 6c3.5 0 6 2.5 6 6zM12 14c3 0 6-2 6-5-3 0-6 2-6 5z"/></svg> Start Focus';
        }
        if (btnCompleteOpen) btnCompleteOpen.style.display = 'none';
        if (btnGiveUp) btnGiveUp.style.display = 'none';
        if (pillRow) pillRow.style.opacity = '1';
        if (modeSwitcher) modeSwitcher.style.opacity = '1';

        openElapsedSecs = 0;
        setTimeout(() => {
          renderTimerDisplay(false);
        }, 1500);
        return;
      }

      // Fixed Mode Give Up
      const ok = confirm(`Do you want to abandon your session? Your "${plant.nepali}" will wither!`);
      if (!ok) return;

      clearInterval(sessionTimerInterval);
      sessionTimerInterval = null;
      isSessionActive = false;
      sessionStartTime = null;
      sessionTargetEndTime = null;
      try { localStorage.removeItem('activeFocusSession'); } catch (e) {}

      const actualStudiedMinutes = Math.round((timerTotalSecs - timerRemainingSecs) / 60);
      const studiedMinutes = Math.max(1, actualStudiedMinutes);
      const pct = timerTotalSecs > 0 ? ((timerTotalSecs - timerRemainingSecs) / timerTotalSecs) * 100 : 0;
      let stage = 'sprout';
      if (pct < 25) stage = 'sprout';
      else if (pct < 60) stage = 'growing';
      else if (pct < 95) stage = 'budding';
      else if (pct < 100) stage = 'maturing';
      else stage = 'mature';

      saveForestRecord(plant, studiedMinutes, false, stage, pct);

      // Send actual focused study time to original source so all charts are populated and saved
      if (actualStudiedMinutes >= 1) {
        const logDuration = `${Math.floor(actualStudiedMinutes / 60).toString().padStart(2, '0')}:${(actualStudiedMinutes % 60).toString().padStart(2, '0')}:00`;
        logData("Forest", logDuration, timerDurationMins || "N/A", plant.nepali);
      }

      renderTimerDisplay(true);

      if (btnStart) {
        btnStart.style.display = 'inline-flex';
        btnStart.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><path d="M12 22V12M12 12C9 12 6 9.5 6 6c3.5 0 6 2.5 6 6zM12 14c3 0 6-2 6-5-3 0-6 2-6 5z"/></svg> Try Again';
      }
      if (btnCompleteOpen) btnCompleteOpen.style.display = 'none';
      if (btnGiveUp) btnGiveUp.style.display = 'none';
      if (pillRow) pillRow.style.opacity = '1';
      if (modeSwitcher) modeSwitcher.style.opacity = '1';

      renderForestPlots();
    }

    function completeForestSession() {
      clearInterval(sessionTimerInterval);
      clearFixedTimerTimeout();
      sessionTimerInterval = null;
      isSessionActive = false;
      const completedStart = sessionStartTime || Date.now();
      sessionStartTime = null;
      sessionTargetEndTime = null;
      if (typeof safeStorageRemove === 'function') safeStorageRemove('activeFocusSession');

      const plant = getCurrentPlant();
      const studiedMinutes = Math.max(1, Math.round(timerTotalSecs / 60));
      saveForestRecord(plant, studiedMinutes, true, 'mature', 100, completedStart + (timerTotalSecs * 1000));

      // Send to original source so all charts are populated and saved
      const logDuration = `${Math.floor(studiedMinutes / 60).toString().padStart(2, '0')}:${(studiedMinutes % 60).toString().padStart(2, '0')}:00`;
      logData("Forest", logDuration, timerDurationMins || "N/A", plant.nepali, completedStart + (timerTotalSecs * 1000));

      playSuccessChime();
      renderTimerDisplay(false);

      const btnStart = document.getElementById('btnStartForestSession');
      const btnCompleteOpen = document.getElementById('btnCompleteOpenSession');
      const btnGiveUp = document.getElementById('btnGiveUpForestSession');
      const pillRow = document.getElementById('forestDurationRow');
      const modeSwitcher = document.querySelector('.timer-mode-switcher');

      if (btnStart) {
        btnStart.style.display = 'inline-flex';
        btnStart.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><path d="M12 22V12M12 12C9 12 6 9.5 6 6c3.5 0 6 2.5 6 6zM12 14c3 0 6-2 6-5-3 0-6 2-6 5z"/></svg> Plant Another';
      }
      if (btnCompleteOpen) btnCompleteOpen.style.display = 'none';
      if (btnGiveUp) btnGiveUp.style.display = 'none';
      if (pillRow) pillRow.style.opacity = '1';
      if (modeSwitcher) modeSwitcher.style.opacity = '1';

      renderForestPlots();
    }

    // ================= AUDIO CHIME =================
    function playSuccessChime() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;

        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(392, now); // G4
        gain1.gain.setValueAtTime(0.15, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start(now);
        osc1.stop(now + 1.2);

        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(523.25, now + 0.25); // C5
        gain2.gain.setValueAtTime(0.2, now + 0.25);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(now + 0.25);
        osc2.stop(now + 1.8);
      } catch (e) {
        console.log('Audio chime error:', e);
      }
    }

    // ================= STORAGE =================
    function saveForestRecord(plant, minutes, isHealthy, stage, growthPercent, customTimestamp) {
      const safePlant = plant || getCurrentPlant();
      let history = typeof safeGetJsonStorage === 'function'
        ? safeGetJsonStorage('nepalForestHistory', [], Array.isArray)
        : [];

      let finalStage = stage;
      let finalPct = typeof growthPercent === 'number' ? growthPercent : null;

      if (!finalStage) {
        if (finalPct !== null) {
          if (finalPct < 25) finalStage = 'sprout';
          else if (finalPct < 60) finalStage = 'growing';
          else if (finalPct < 95) finalStage = 'budding';
          else if (finalPct < 100) finalStage = 'maturing';
          else finalStage = 'mature';
        } else if (typeof minutes === 'number') {
          if (minutes >= 25) {
            finalStage = 'mature';
            finalPct = 100;
          } else {
            finalPct = Math.min(100, (minutes / 25) * 100);
            if (finalPct < 25) finalStage = 'sprout';
            else if (finalPct < 60) finalStage = 'growing';
            else if (finalPct < 95) finalStage = 'budding';
            else if (finalPct < 100) finalStage = 'maturing';
            else finalStage = 'mature';
          }
        } else {
          finalStage = 'mature';
          finalPct = 100;
        }
      }

      history.push({
        id: safePlant.id,
        slug: safePlant.slug || (typeof getPlantSlug === 'function' ? getPlantSlug(safePlant) : undefined),
        nepali: safePlant.nepali,
        english: safePlant.english,
        scientific: safePlant.scientific,
        category: safePlant.category,
        icon: safePlant.icon,
        minutes: minutes,
        isHealthy: isHealthy,
        stage: finalStage,
        growthPercent: finalPct !== null ? Math.round(finalPct) : 100,
        timestamp: (typeof customTimestamp === 'number' && customTimestamp > 0) ? customTimestamp : Date.now()
      });

      if (typeof safeStorageSet === 'function') {
        if (!safeStorageSet('nepalForestHistory', JSON.stringify(history))) {
          safeStorageSet('nepalForestHistory', JSON.stringify(history.slice(-500)));
        }
      } else {
        try { localStorage.setItem('nepalForestHistory', JSON.stringify(history)); } catch (e) {}
      }
    }

    function renderActivePlant() {
      const plant = getCurrentPlant();
      const avatarEl = document.getElementById('activePlantAvatar');
      if (avatarEl) {
        avatarEl.innerHTML = getBotanicalAvatarSvg(plant);
      }
      const nepaliEl = document.getElementById('activePlantNepali');
      const englishEl = document.getElementById('activePlantEnglish');
      const sciEl = document.getElementById('activePlantScientific');
      const catEl = document.getElementById('activePlantCategory');
      const descEl = document.getElementById('activePlantDescription');
      if (nepaliEl) nepaliEl.innerText = plant.nepali;
      if (englishEl) englishEl.innerText = plant.english;
      if (sciEl) sciEl.innerText = plant.scientific;
      if (catEl) catEl.innerText = plant.category;
      if (descEl && plant.desc) {
        descEl.innerText = plant.desc;
      }
      renderTimerDisplay();
    }

    // ================= MY FOREST PLOTS =================
    function renderForestPlots() {
      const history = typeof safeGetJsonStorage === 'function'
        ? safeGetJsonStorage('nepalForestHistory', [], Array.isArray)
        : [];

      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const startOfWeek = startOfDay - (now.getDay() * 24 * 60 * 60 * 1000);
      const startOf30Days = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29).getTime();

      let filtered = history;
      if (activeForestFilter === 'today') {
        filtered = history.filter(item => item.timestamp >= startOfDay);
      } else if (activeForestFilter === 'week') {
        filtered = history.filter(item => item.timestamp >= startOfWeek);
      } else if (activeForestFilter === '30days') {
        filtered = history.filter(item => item.timestamp >= startOf30Days);
      }
      filtered = filtered.slice().sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));

      const total = filtered.length;
      const healthy = filtered.filter(item => item.isHealthy).length;
      const withered = filtered.filter(item => !item.isHealthy).length;
      const totalMinutes = filtered.reduce((acc, cur) => acc + (cur.minutes || 0), 0);

      const statPlanted = document.getElementById('statTotalPlanted');
      const statTime = document.getElementById('statTotalFocusTime');
      const statThriving = document.getElementById('statThrivingCount');
      const statWithered = document.getElementById('statWitheredCount');

      if (statPlanted) statPlanted.innerText = total;
      if (statTime) {
        const h = Math.floor(totalMinutes / 60);
        const m = totalMinutes % 60;
        statTime.innerText = h > 0 ? `${h}h ${m}m` : `${m}m`;
      }
      if (statThriving) statThriving.innerText = healthy;
      if (statWithered) statWithered.innerText = withered;

      const container = document.getElementById('forestPlotsContainer');
      if (!container) return;

      if (typeof renderForestDiorama === 'function') {
        renderForestDiorama(container, filtered);
        return;
      }

      container.innerHTML = '';
    }

    function scrollToForestTimer() {
      const timer = document.querySelector('.timer-focus-card') || document.querySelector('.forest-workspace-grid');
      if (timer) {
        timer.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }

    function filterForest(type) {
      activeForestFilter = type;
      document.getElementById('btnFilterToday')?.classList.toggle('active', type === 'today');
      document.getElementById('btnFilterWeek')?.classList.toggle('active', type === 'week');
      document.getElementById('btnFilter30Days')?.classList.toggle('active', type === '30days');
      document.getElementById('btnFilterAll')?.classList.toggle('active', type === 'all');
      document.getElementById('filterTodayBtn')?.classList.toggle('active', type === 'today');
      document.getElementById('filterWeekBtn')?.classList.toggle('active', type === 'week');
      document.getElementById('filter30DaysBtn')?.classList.toggle('active', type === '30days');
      document.getElementById('filterAllBtn')?.classList.toggle('active', type === 'all');
      renderForestPlots();
    }
    window.filterForest = filterForest;
    window.filterForestGrid = filterForest;

    function initForestZoom() {
      // Zoom controls are handled cleanly inside renderForestDiorama toolbar buttons
    }
    window.initForestZoom = initForestZoom;

    // ================= 50 PLANTS CATALOG MODAL =================
    function openPlantsModal() {
      const modal = document.getElementById('catalogModal');
      if (modal) {
        modal.style.display = 'flex';
        if (typeof window.setMenuOriginFromTrigger === 'function') {
          const panel = modal.querySelector('.catalog-modal-box');
          const triggerBtn = document.querySelector('.plant-picker-bar');
          window.setMenuOriginFromTrigger(panel, triggerBtn);
        }
        renderCatalogList();
      }
    }

    function closePlantsModal() {
      const modal = document.getElementById('catalogModal');
      if (modal) modal.style.display = 'none';
    }

    function closeModalOnBackdrop(e) {
      if (e.target.id === 'catalogModal') {
        closePlantsModal();
      }
    }

    function setCategoryFilter(cat, btn) {
      currentCatalogCategory = cat;
      const parent = btn?.parentElement;
      if (parent) {
        parent.querySelectorAll('.duration-pill').forEach(el => el.classList.remove('active'));
        btn.classList.add('active');
      }
      renderCatalogList();
    }

    function filterPlantsCatalog() {
      renderCatalogList();
    }

    function renderCatalogList() {
      const container = document.getElementById('catalogPlantsList');
      if (!container) return;

      const query = (document.getElementById('catalogSearchInput')?.value || '').toLowerCase().trim();
      const plants = window.NEPAL_PLANTS || NEPAL_PLANTS || [];

      const list = plants.filter(plant => {
        const matchesCategory = currentCatalogCategory === 'all' || 
          plant.category.toLowerCase() === currentCatalogCategory.toLowerCase() ||
          (currentCatalogCategory === 'Tree' && plant.id === 4);
        const matchesQuery = !query ||
          plant.nepali.toLowerCase().includes(query) ||
          plant.english.toLowerCase().includes(query) ||
          plant.scientific.toLowerCase().includes(query);
        return matchesCategory && matchesQuery;
      });

      const activePlantId = (typeof getCurrentPlant === 'function' && getCurrentPlant()?.id) || selectedPlantId;
      container.innerHTML = list.map((plant, idx) => {
        const isSel = plant.id === activePlantId;
        const staggerIdx = Math.min(idx, 10);
        return `
          <div class="catalog-card-item ${isSel ? 'selected' : ''}" style="--stagger-i:${staggerIdx};" onclick="pickPlant(${plant.id})">
            <div class="catalog-icon">${getBotanicalIconSvg(plant)}</div>
            <div class="catalog-meta">
              <div class="catalog-meta-top">
                <span class="catalog-nepali">${plant.nepali}</span>
                <span class="catalog-english">${plant.english}</span>
              </div>
              <div class="catalog-sub">${plant.scientific} · ${plant.category}</div>
            </div>
          </div>
        `;
      }).join('');
    }

    function pickPlant(id) {
      if (isSessionActive) {
        alert("A focus session is currently active! You can choose a new plant once the session is complete.");
        return;
      }
      selectedPlantId = id;
      if (typeof saveSelectedNepalPlant === 'function') {
        saveSelectedNepalPlant(id);
      } else {
        try {
          localStorage.setItem('selectedNepalPlantId', id);
        } catch (e) {}
      }
      renderActivePlant();
      renderForestPlots();
      closePlantsModal();
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closePlantsModal();
        if (document.body.classList.contains('is-fullscreen')) {
          toggleFullscreen();
        }
      }
    });

    // 2-Way Sync: Auto-plant study chart sessions into Nepal Forest
    function syncWatchSessionsToForest(sessions) {
      if (!Array.isArray(sessions) || sessions.length === 0) return;
      const history = typeof safeGetJsonStorage === 'function'
        ? safeGetJsonStorage('nepalForestHistory', [], Array.isArray)
        : [];

      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const dateKey = now.toISOString().slice(0, 10);
      let updated = false;

      // Always use the plant chosen in Nepal Forest; never use a default plant fallback
      const plant = getCurrentPlant();
      if (!plant) return;

      sessions.forEach(sess => {
        if (typeof sess.hrs !== 'number' || sess.hrs <= 0) return;
        const totalMins = Math.max(1, Math.round(sess.hrs * 60));
        const startHour = Math.floor(sess.start);
        const startMin = Math.round((sess.start % 1) * 60);
        const baseStartTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), startHour, startMin).getTime();

        // Nepal Forest plants trees within 25-minute cycles
        const fullCycles = Math.floor(totalMins / 25);
        const remMins = totalMins % 25;
        const chunks = [];

        if (totalMins <= 25) {
          chunks.push({ mins: totalMins, offsetMins: 0, cycleIdx: 0 });
        } else {
          for (let c = 0; c < fullCycles; c++) {
            chunks.push({ mins: 25, offsetMins: c * 25, cycleIdx: c });
          }
          if (remMins >= 1) {
            chunks.push({ mins: remMins, offsetMins: fullCycles * 25, cycleIdx: fullCycles });
          }
        }

        chunks.forEach(chunk => {
          const chunkSessTime = baseStartTime + ((chunk.offsetMins + chunk.mins) * 60 * 1000);
          const chunkSessionKey = `${dateKey}_${sess.start.toFixed(2)}_${sess.hrs.toFixed(2)}_c${chunk.cycleIdx}`;

          const alreadyPlanted = history.some(item => {
            if (item.sessionKey === chunkSessionKey) return true;
            if (item.timestamp >= startOfDay) {
              const timeDiff = Math.abs(item.timestamp - chunkSessTime);
              const minDiff = Math.abs((item.minutes || 0) - chunk.mins);
              if (timeDiff <= 15 * 60 * 1000 && minDiff <= 3) return true;
            }
            return false;
          });

          if (!alreadyPlanted) {
            history.push({
              id: plant.id,
              nepali: plant.nepali,
              english: plant.english,
              scientific: plant.scientific,
              category: plant.category,
              icon: plant.icon,
              minutes: chunk.mins,
              isHealthy: true,
              timestamp: chunkSessTime,
              sessionKey: chunkSessionKey,
              source: 'charts'
            });
            updated = true;
          }
        });
      });

      if (updated) {
        try {
          localStorage.setItem('nepalForestHistory', JSON.stringify(history));
        } catch (e) {}
        renderForestPlots();
      }
    }

    // Window load initialization
    window.addEventListener('load', () => {
      renderActivePlant();
      renderForestPlots();

      // Auto-restore active session if present from charts/other tabs
      const active = readActiveSessionSafe();
      if (active && !isSessionActive) {
        const elapsed = Math.floor((Date.now() - active.startTime) / 1000);
        if (elapsed < 12 * 3600) {
          sessionStartTime = active.startTime;
          if (active.mode) timerMode = active.mode;
          if (active.durationMinutes) timerDurationMins = active.durationMinutes;
          startOrResumeSession(true);
        } else if (typeof safeStorageRemove === 'function') {
          safeStorageRemove('activeFocusSession');
        }
      }

      // Sync selected plant from backend state before syncing watch sessions
      const apiBase = (typeof getEffectiveWebAppUrl === 'function') ? getEffectiveWebAppUrl() : WEB_APP_URL;
      const stateUrl = (typeof buildApiUrl === 'function')
        ? buildApiUrl(apiBase, `action=getState&_t=${Date.now()}`)
        : `${apiBase}${apiBase.indexOf('?') === -1 ? '?' : '&'}action=getState&_t=${Date.now()}`;

      fetch(stateUrl)
        .then(res => {
          if (!res.ok) throw new Error('HTTP ' + res.status);
          return res.json();
        })
        .then(props => {
          if (props && !props.error && typeof syncSelectedNepalPlantFromState === 'function') {
            const syncedPlant = syncSelectedNepalPlantFromState(props);
            if (syncedPlant) {
              selectedPlantId = syncedPlant.id;
            }
          }
          verifyForestRemoteState(props);
        })
        .catch(() => null)
        .finally(() => {
          fetchPastWeekWatchSessionsToForest();
        });
    });

    async function fetchPastWeekWatchSessionsToForest() {
      if (typeof fetchAndSyncForestHistory === 'function') {
        const apiBase = (typeof getEffectiveWebAppUrl === 'function') ? getEffectiveWebAppUrl() : WEB_APP_URL;
        await fetchAndSyncForestHistory(apiBase, getCurrentPlant(), () => {
          if (typeof renderForestPlots === 'function') renderForestPlots();
          if (typeof renderMyForest === 'function') renderMyForest();
        });
      }
    }

    // Cross-tab synchronization
    window.addEventListener('storage', (e) => {
      if (e.key === 'selectedNepalPlantId') {
        const newId = parseInt(e.newValue, 10);
        if (!isNaN(newId) && newId > 0) {
          selectedPlantId = newId;
          renderActivePlant();
          renderForestPlots();
        }
      } else if (e.key === 'activeFocusSession') {
        if (!e.newValue && isSessionActive) {
          clearInterval(sessionTimerInterval);
          sessionTimerInterval = null;
          isSessionActive = false;
          sessionStartTime = null;
          sessionTargetEndTime = null;
          renderTimerDisplay(false);
          renderForestPlots();
          const btnStart = document.getElementById('btnStartForestSession');
          const btnCompleteOpen = document.getElementById('btnCompleteOpenSession');
          const btnGiveUp = document.getElementById('btnGiveUpForestSession');
          if (btnStart) btnStart.style.display = 'inline-flex';
          if (btnCompleteOpen) btnCompleteOpen.style.display = 'none';
          if (btnGiveUp) btnGiveUp.style.display = 'none';
        } else if (e.newValue && !isSessionActive) {
          try {
            const active = JSON.parse(e.newValue);
            if (active && active.startTime) {
              sessionStartTime = active.startTime;
              if (active.mode) timerMode = active.mode;
              if (active.durationMinutes) timerDurationMins = active.durationMinutes;
              startOrResumeSession(true);
            }
          } catch (err) {}
        }
      } else if (e.key === 'nepalForestHistory') {
        renderForestPlots();
      }
    });

    // Cross-device remote stop check every 10s while active
    setInterval(() => {
      if (isSessionActive) {
        checkForestRemoteState();
      }
    }, 10000);

    // Synchronize timer immediately when returning from other apps or tabs
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (isSessionActive) _forestPendingRemoteVerify = true;
      } else if (isSessionActive) {
        _forestPendingRemoteVerify = true;
        syncForestTimer();
        checkForestRemoteState();
      }
    });
    window.addEventListener('focus', () => {
      if (isSessionActive) {
        _forestPendingRemoteVerify = true;
        syncForestTimer();
        checkForestRemoteState();
      }
    });
    window.addEventListener('pageshow', () => {
      if (isSessionActive) {
        _forestPendingRemoteVerify = true;
        syncForestTimer();
        checkForestRemoteState();
      }
    });

    // Real-time clock update matching Study Charts Session Controls card
    let _lastForestClockDayKey = '';
    let _cachedForestClockDateStr = '';

    function updateForestRealTimeClock(force) {
      if (!force && typeof document !== 'undefined' && document.hidden) return;
      const now = new Date();
      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');
      const dayKey = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate();
      if (dayKey !== _lastForestClockDayKey) {
        _lastForestClockDayKey = dayKey;
        _cachedForestClockDateStr = now.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
      }
      const timeStr = `${hours}:${minutes}:${seconds}`;
      const dateStr = _cachedForestClockDateStr;

      const watchEl = document.getElementById('forestRealTimeWatch');
      const dateEl = document.getElementById('forestRealTimeDate');
      if (watchEl && watchEl.textContent !== timeStr) watchEl.textContent = timeStr;
      if (dateEl && dateEl.textContent !== dateStr) dateEl.textContent = dateStr;
    }

    setInterval(updateForestRealTimeClock, 1000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) updateForestRealTimeClock(true);
    });
    updateForestRealTimeClock(true);
