    // ============= ORIGINAL CODE (UNCHANGED) =============

    function getThemeColors() {
      const style = getComputedStyle(document.body);
      return {
        primary: style.getPropertyValue('--primary').trim(),
        success: style.getPropertyValue('--success').trim(),
        danger: style.getPropertyValue('--danger').trim(),
        warning: style.getPropertyValue('--warning').trim(),
        calEvent: style.getPropertyValue('--cal-event').trim(),
        studyEvent: style.getPropertyValue('--study-event').trim(),
      };
    }

    function isGoogleChartsFullyLoaded() {
      return typeof google !== 'undefined' &&
             typeof google.visualization !== 'undefined' &&
             typeof google.visualization.arrayToDataTable === 'function' &&
             typeof google.visualization.ColumnChart === 'function' &&
             typeof google.visualization.LineChart === 'function' &&
             typeof google.visualization.AreaChart === 'function' &&
             typeof google.visualization.ScatterChart === 'function';
    }

    const _googleChartsReadyQueue = [];
    let _isGoogleChartsInitializing = false;

    function flushGoogleChartsQueue() {
      if (!isGoogleChartsFullyLoaded()) return;
      while (_googleChartsReadyQueue.length > 0) {
        const cb = _googleChartsReadyQueue.shift();
        try { cb(); } catch (err) { console.error("Google Charts callback error:", err); }
      }
    }

    let _googleChartsTimedOut = false;

    function initGoogleChartsLoader() {
      if (isGoogleChartsFullyLoaded()) {
        flushGoogleChartsQueue();
        return;
      }
      if (typeof google !== 'undefined' && google.charts && typeof google.charts.load === 'function') {
        if (!_isGoogleChartsInitializing) {
          _isGoogleChartsInitializing = true;
          try {
            google.charts.load('current', { packages: ['corechart'] });
            google.charts.setOnLoadCallback(() => {
              const checkInterval = setInterval(() => {
                if (isGoogleChartsFullyLoaded()) {
                  clearInterval(checkInterval);
                  flushGoogleChartsQueue();
                }
              }, 30);
              setTimeout(() => {
                clearInterval(checkInterval);
                if (isGoogleChartsFullyLoaded()) flushGoogleChartsQueue();
              }, 5000);
            });
          } catch (e) {
            console.warn("Google Charts load error:", e);
          }
        }
      } else {
        setTimeout(() => {
          if (!isGoogleChartsFullyLoaded()) _googleChartsTimedOut = true;
        }, 4000);
        window.addEventListener('load', initGoogleChartsLoader, { once: true });
      }
    }

    // Initialize Google Charts loader early
    initGoogleChartsLoader();

    function whenGoogleChartsLoaded(callback, onUnavailable) {
      if (isGoogleChartsFullyLoaded()) {
        callback();
      } else if (_googleChartsTimedOut) {
        if (typeof onUnavailable === 'function') onUnavailable();
      } else {
        _googleChartsReadyQueue.push(callback);
        initGoogleChartsLoader();
        if (typeof onUnavailable === 'function') {
          setTimeout(() => {
            if (!isGoogleChartsFullyLoaded()) onUnavailable();
          }, 4500);
        }
      }
    }

    function changeTheme(themeName, reloadCharts = true) {
      document.body.classList.remove('theme-paper', 'theme-blackboard', 'theme-galaxy', 'theme-forest', 'theme-cyberpunk', 'theme-ocean', 'theme-sketch');
      if (themeName !== 'default') { document.body.classList.add(themeName); }
      localStorage.setItem('selectedTheme', themeName);
      if (reloadCharts) {
        whenGoogleChartsLoaded(() => {
          setTimeout(() => {
            loadChartDailyWithCache(); loadChartWeeklyWithCache(); loadChartMonthlyWithCache();
            loadHourlyDist(); loadMountain(); loadScatter();
            loadMasterChronometer(); loadDailyProgressChart();
            loadMultiDaySessionsTimeline();
          }, 100);
        });
      }
    }

    window.onload = async function() {
      const savedTheme = (typeof safeStorageGet === 'function' ? safeStorageGet('selectedTheme', 'default') : null) || 'default';
      document.getElementById('themeSelect').value = savedTheme;
      changeTheme(savedTheme, false);

      // Initialize IndexedDB
      await initIndexedDB().catch(err => console.error('Failed to init IndexedDB:', err));

      fetchBackendJson('action=getGoal').then(data => {
        if (data && data.goal) document.getElementById('goalInput').value = data.goal;
      }).catch(() => null);
      
      fetchBackendJson(`action=getState&_t=${Date.now()}`).then(props => {
        if (typeof syncSelectedNepalPlantFromState === 'function') {
          const syncedPlant = syncSelectedNepalPlantFromState(props);
          if (syncedPlant && typeof selectedForestPlantId !== 'undefined') {
            selectedForestPlantId = syncedPlant.id;
          }
          if (syncedPlant && typeof loadMultiDaySessionsTimeline === 'function') {
            loadMultiDaySessionsTimeline();
          }
        }
        restoreSessions(props);
      }).catch(() => null).finally(() => {
        if (typeof fetchPastWeekWatchSessionsToForest === 'function') {
          fetchPastWeekWatchSessionsToForest();
        }
      });

      // Run HTML/SVG/IndexedDB panels immediately without blocking on external Google Charts script
      loadCalendarData();
      load24HourWatchWithCache();
      loadMasterChronometer();
      loadActualStudySessions();
      loadPlannerWithCache();
      loadMultiDaySessionsTimeline();
      setDefaultEndTime();
      updateRealTimeClock();
      initCardControls();

      // Run Google Charts widgets once library loads (or mark offline notice gracefully)
      whenGoogleChartsLoaded(async () => {
        loadChartDailyWithCache(); loadChartWeeklyWithCache(); loadChartMonthlyWithCache();
        loadHourlyDist(); loadMountain(); loadScatter();
        loadDailyProgressChart(); loadWeeklySessionsChart(); loadActiveHoursChart();
      }, () => {
        ['chart_div_daily', 'chart_div_weekly', 'chart_div_monthly', 'hourly_dist_chart', 'mountain_chart', 'dailyProgressChart', 'weeklySessionsChart', 'activeHoursChartAM', 'activeHoursChartPM'].forEach(id => {
          const el = document.getElementById(id);
          if (el && !el.querySelector('svg')) {
            el.innerHTML = '<div style="text-align:center;padding:24px;color:var(--text-tertiary);font-size:12px;">Charts unavailable offline</div>';
          }
        });
      });
    };

    function restoreSessions(props) {
      // Do not override if an active session (such as Fixed countdown) was already restored or started locally
      if (typeof isForestRunning !== 'undefined' && isForestRunning) return;
      if (!props || !props.Open_startTime) return;

      const serverStart = parseInt(props.Open_startTime, 10);
      if (isNaN(serverStart) || serverStart <= 0) return;

      // 12-hour expiration cap to prevent resurrecting stale multi-day timers and mass-planting
      const elapsed = (Date.now() - serverStart) / 1000;
      if (elapsed < 0 || elapsed > 12 * 3600) {
        return;
      }

      openStartTime = serverStart;
      if (typeof startOpen === 'function') {
        startOpen(true);
      }
    }



    function getShadowSessionsForDay() {
      let shadowSessions = [];
      try {
        const forestHistory = (typeof safeGetJsonStorage === 'function')
          ? safeGetJsonStorage('nepalForestHistory', [], Array.isArray)
          : (JSON.parse(localStorage.getItem('nepalForestHistory') || '[]') || []);
        if (Array.isArray(forestHistory) && forestHistory.length > 0) {
          const recent = forestHistory.slice(-5);
          let startH = 9.0;
          recent.forEach(item => {
            const mins = item.minutes || 25;
            const hrs = parseFloat((mins / 60).toFixed(2));
            shadowSessions.push({
              start: parseFloat(startH.toFixed(2)),
              hrs: hrs,
              target: item.nepali ? `Shadow: ${item.nepali}` : 'Shadow Session',
              isShadow: true
            });
            startH = parseFloat(((startH + hrs + 0.5) % 22).toFixed(2));
          });
        }
      } catch(e) {}
      if (shadowSessions.length === 0) {
        shadowSessions = [
          { start: 9.0, hrs: 1.5, target: 'Shadow Session', isShadow: true },
          { start: 11.25, hrs: 1.75, target: 'Shadow Session', isShadow: true },
          { start: 14.5, hrs: 2.0, target: 'Shadow Session', isShadow: true }
        ];
      }
      return shadowSessions;
    }
    window.getShadowSessionsForDay = getShadowSessionsForDay;

    function loadChart(view, chartDivId, cachedData = null) {
      const fetchView = (view === 'Weekly' || view === 'Daily') ? 'Daily' : view;
      const themeColors = getThemeColors();
     
      const processChart = (rawData) => {
        if (!rawData || !Array.isArray(rawData)) { 
          rawData = [["Date", "S1 Hours", "S1 Style", "S1 Tooltip"]];
        }
        if (!isGoogleChartsFullyLoaded()) {
          whenGoogleChartsLoaded(() => processChart(rawData));
          return;
        }
     
        if (view === 'Daily') {
          drawDailyAnalyticsChart(rawData, chartDivId, themeColors);
        } 
        else if (view === 'Weekly') {
          drawWeeklyAnalyticsChart(rawData, chartDivId, themeColors);
        } 
        else if (view === 'Monthly') {
          drawMonthlyAnalyticsChart(rawData, chartDivId, themeColors);
        }
      };

      if (cachedData) {
        processChart(cachedData);
      } else {
        fetchBackendJson(`view=${fetchView}`).then(processChart).catch(() => {
          processChart([]);
        });
      }
    }

    function initCardControls() {
      const hiddenCards = (typeof safeGetJsonStorage === 'function')
        ? safeGetJsonStorage('hiddenCards', [], Array.isArray)
        : [];
      hiddenCards.forEach(id => { document.getElementById(id)?.classList.add('hidden'); });
      document.querySelectorAll('.card').forEach((card, idx) => {
        if (!card.id) card.id = 'card-' + idx;
        const h3 = card.querySelector('h3');
        if (h3) {
          const header = document.createElement('div');
          header.className = 'card-header';
          const title = h3.cloneNode(true);
          const hideBtn = document.createElement('button');
          hideBtn.className = 'btn-hide';
          hideBtn.innerHTML = '-';
          hideBtn.onclick = (e) => { e.stopPropagation(); toggleCardVisibility(card.id); };
          header.appendChild(title);
          header.appendChild(hideBtn);
          h3.replaceWith(header);
        }
        card.draggable = true;
        card.addEventListener('dragstart', (e) => { e.dataTransfer.effectAllowed = 'move'; card.classList.add('dragging'); });
        card.addEventListener('dragend', () => { card.classList.remove('dragging'); });
      });
      const container = document.querySelector('.dashboard-container');
      container.addEventListener('dragover', (e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; });
      container.addEventListener('drop', (e) => {
        e.preventDefault();
        const dragging = document.querySelector('.card.dragging');
        const afterElement = getDragAfterElement(container, e.clientY);
        if (afterElement == null) container.appendChild(dragging);
        else container.insertBefore(dragging, afterElement);
      });
    }

    function toggleCardVisibility(cardId) {
      const card = document.getElementById(cardId);
      card.classList.toggle('hidden');
      let hiddenCards = (typeof safeGetJsonStorage === 'function')
        ? safeGetJsonStorage('hiddenCards', [], Array.isArray).slice()
        : [];
      if (card.classList.contains('hidden')) {
        if (!hiddenCards.includes(cardId)) hiddenCards.push(cardId);
      } else {
        hiddenCards = hiddenCards.filter(id => id !== cardId);
      }
      if (typeof safeStorageSet === 'function') {
        safeStorageSet('hiddenCards', JSON.stringify(hiddenCards));
      } else {
        try { localStorage.setItem('hiddenCards', JSON.stringify(hiddenCards)); } catch (e) {}
      }
    }

    function getDragAfterElement(container, y) {
      const draggableElements = [...container.querySelectorAll('.card:not(.dragging)')];
      return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        if (offset < 0 && offset > closest.offset) return { offset: offset, element: child };
        else return closest;
      }, { offset: Number.NEGATIVE_INFINITY }).element;
    }

// ============= MULTI-DAY SESSIONS TIMELINE (CHRONOLOGY) =============

function formatTimeAMPM(decHour) {
  if (typeof decHour !== 'number' || isNaN(decHour)) return '';
  const normalized = (decHour % 24 + 24) % 24;
  const h = Math.floor(normalized);
  const m = Math.round((normalized % 1) * 60);
  const period = h >= 12 ? 'PM' : 'AM';
  const displayH = h % 12 === 0 ? 12 : h % 12;
  return `${displayH}:${String(m).padStart(2, '0')} ${period}`;
}

var timelineDaysToLoad = 15;

async function loadMultiDaySessionsTimeline(daysCount = timelineDaysToLoad) {
  timelineDaysToLoad = daysCount;
  const container = document.getElementById('sessionsTimelineChart');
  if (!container) return;

  const localMap = {};
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  let earliestActualMs = Infinity;

  // 1. Fetch today's live sessions from the existing GAS endpoint
  try {
    const todayWatch = await fetchBackendJson(`action=getWatchData&daysAgo=0&_t=${Date.now()}`);
    if (Array.isArray(todayWatch) && todayWatch.length > 0) {
      localMap[todayKey] = {
        dateKey: todayKey,
        displayDate: now.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
        dayOfWeek: now.toLocaleDateString('en-US', { weekday: 'short' }),
        totalHours: 0,
        sessions: []
      };
      todayWatch.forEach(s => {
        if (typeof s.hrs === 'number' && s.hrs > 0) {
          localMap[todayKey].totalHours += s.hrs;
          localMap[todayKey].sessions.push({
            start: s.start,
            hrs: s.hrs,
            target: 'Study'
          });
          earliestActualMs = Math.min(earliestActualMs, now.getTime());
        }
      });
    }
  } catch (e) {
    console.warn("Could not fetch today's watch data from GAS:", e);
  }

  // 2. Read full historical logs from dailyData (Google Sheet backend logs)
  try {
    let dailyData = null;
    if (typeof getFromIndexedDB === 'function') {
      dailyData = await getFromIndexedDB('dailyData');
    }
    if (!dailyData || !Array.isArray(dailyData) || dailyData.length <= 1) {
      dailyData = await fetchBackendJson('view=Daily').catch(() => null);
      if (Array.isArray(dailyData) && typeof saveToIndexedDB === 'function') {
        saveToIndexedDB('dailyData', dailyData);
      }
    }
    if (Array.isArray(dailyData) && dailyData.length > 1) {
      for (let i = 1; i < dailyData.length; i++) {
        const row = dailyData[i];
        if (!row || !row[0]) continue;
        const rawDate = row[0];
        let rowTotalHours = 0;
        const rowSessions = [];
        let simStart = 9.0;
        for (let j = 1; j < row.length; j += 3) {
          const hrs = row[j];
          if (typeof hrs === 'number' && hrs > 0) {
            rowTotalHours += hrs;
            rowSessions.push({
              start: parseFloat(simStart.toFixed(2)),
              hrs: parseFloat(hrs.toFixed(4)),
              target: 'Study'
            });
            simStart = (simStart + hrs + 0.25) % 24;
          }
        }
        if (rowTotalHours > 0) {
          const parsed = parseSessionDate(rawDate);
          if (!isNaN(parsed.getTime())) {
            const y = parsed.getFullYear();
            const m = String(parsed.getMonth() + 1).padStart(2, '0');
            const d = String(parsed.getDate()).padStart(2, '0');
            const isoKey = `${y}-${m}-${d}`;
            earliestActualMs = Math.min(earliestActualMs, parsed.getTime());
            if (!localMap[isoKey]) {
              localMap[isoKey] = {
                dateKey: isoKey,
                displayDate: parsed.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
                dayOfWeek: parsed.toLocaleDateString('en-US', { weekday: 'short' }),
                totalHours: rowTotalHours,
                sessions: rowSessions,
                _fromDaily: true
              };
            }
          }
        }
      }
    }
  } catch (err) {
    console.warn("Could not read historical dailyData:", err);
  }

  // 3. Read Nepal Forest history which contains multi-day planted sessions
  try {
    const forestHistory = (typeof safeGetJsonStorage === 'function')
      ? safeGetJsonStorage('nepalForestHistory', [], Array.isArray)
      : (JSON.parse(localStorage.getItem('nepalForestHistory') || '[]') || []);
    if (Array.isArray(forestHistory) && forestHistory.length > 0) {
      forestHistory.forEach(item => {
        if (!item || !item.timestamp) return;
        const d = new Date(item.timestamp);
        if (isNaN(d.getTime())) return;
        earliestActualMs = Math.min(earliestActualMs, item.timestamp);
        const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        // Skip duplicating auto-synced chart entries for today if live watch data is already present
        if (dateKey === todayKey && localMap[todayKey] && localMap[todayKey].sessions.length > 0 && item.source === 'charts') {
          return;
        }
        const displayDate = d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
        const dayOfWeek = d.toLocaleDateString('en-US', { weekday: 'short' });
        const mins = item.minutes || 25;
        const hrs = parseFloat((mins / 60).toFixed(4));
        const endHour = d.getHours() + (d.getMinutes() / 60) + (d.getSeconds() / 3600);
        const startHour = Math.max(0, parseFloat((endHour - hrs).toFixed(4)));

        if (!localMap[dateKey]) {
          localMap[dateKey] = {
            dateKey: dateKey,
            displayDate: displayDate,
            dayOfWeek: dayOfWeek,
            totalHours: 0,
            sessions: []
          };
        }
        if (localMap[dateKey]._fromDaily) {
          localMap[dateKey].sessions = [];
          localMap[dateKey].totalHours = 0;
          delete localMap[dateKey]._fromDaily;
        }
        localMap[dateKey].totalHours += hrs;
        localMap[dateKey].sessions.push({
          start: startHour,
          hrs: hrs,
          target: item.nepali ? `Nepal Forest: ${item.nepali}` : 'Study Session'
        });
      });
    }
  } catch (err) {
    console.warn("Failed reading local forest history for timeline:", err);
  }

  // 4. Calculate cutoff based on timelineDaysToLoad (15 days by default)
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const cutoffDate = new Date(todayStart);
  cutoffDate.setDate(todayStart.getDate() - (timelineDaysToLoad - 1));

  // Trace every single day continuously from today back to cutoffDate
  const diffDays = Math.max(0, Math.round((todayStart.getTime() - cutoffDate.getTime()) / (1000 * 60 * 60 * 24)));
  for (let d = 0; d <= diffDays; d++) {
    const dt = new Date(todayStart);
    dt.setDate(todayStart.getDate() - d);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    if (!localMap[key]) {
      localMap[key] = {
        dateKey: key,
        displayDate: dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
        dayOfWeek: dt.toLocaleDateString('en-US', { weekday: 'short' }),
        totalHours: 0,
        sessions: []
      };
    }
  }

  const cutoffKey = `${cutoffDate.getFullYear()}-${String(cutoffDate.getMonth() + 1).padStart(2, '0')}-${String(cutoffDate.getDate()).padStart(2, '0')}`;
  const allKeys = Object.keys(localMap).filter(k => k >= cutoffKey).sort().reverse();
  const finalDays = allKeys.map(k => localMap[k]);

  // Ensure Today is at top if not already
  if (!finalDays.some(d => d.dateKey === todayKey)) {
    finalDays.unshift({
      dateKey: todayKey,
      displayDate: now.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
      dayOfWeek: now.toLocaleDateString('en-US', { weekday: 'short' }),
      totalHours: 0,
      sessions: []
    });
  }

  _dailyFocusMap = localMap;
  _dailyFocusDefaultDays = finalDays;
  renderDailyFocusHoursChart(localMap);

  if (_dailyFocusSelectedKey && localMap[_dailyFocusSelectedKey]) {
    renderMultiDaySessionsTimeline([localMap[_dailyFocusSelectedKey]]);
  } else {
    renderMultiDaySessionsTimeline(finalDays);
  }
}

var _dailyFocusMap = null;
var _dailyFocusDefaultDays = [];
var _dailyFocusSelectedKey = null;
var _dailyFocusSeries = [];

function _formatDfhShortDate(dateKey) {
  const parts = String(dateKey || '').split('-').map(Number);
  if (parts.length !== 3) return dateKey;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
  return `${d.getDate()} ${months[d.getMonth()] || ''}`;
}

function _formatDfhFullDate(dateKey) {
  const parts = String(dateKey || '').split('-').map(Number);
  if (parts.length !== 3) return dateKey;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
  return `${d.getDate()} ${months[d.getMonth()] || ''} ${d.getFullYear()}`;
}

function _roundedTopBarPath(x, y, w, h, r) {
  if (h <= 0 || w <= 0) return '';
  const rad = Math.max(0, Math.min(r, w / 2, h));
  const yBot = y + h;
  return `M${x.toFixed(2)},${yBot.toFixed(2)} L${x.toFixed(2)},${(y + rad).toFixed(2)} Q${x.toFixed(2)},${y.toFixed(2)} ${(x + rad).toFixed(2)},${y.toFixed(2)} L${(x + w - rad).toFixed(2)},${y.toFixed(2)} Q${x + w},${y.toFixed(2)} ${(x + w).toFixed(2)},${(y + rad).toFixed(2)} L${(x + w).toFixed(2)},${yBot.toFixed(2)} Z`;
}

function renderDailyFocusHoursChart(localMap) {
  const container = document.getElementById('dailyFocusHoursChart');
  const avgDayEl = document.getElementById('dfhAvgActiveDay');
  const avgSessEl = document.getElementById('dfhAvgSession');
  const subtitleEl = document.getElementById('dfhSubtitle');
  if (!container) return;

  const map = localMap || _dailyFocusMap || {};
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const toKey = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  const todayKey = toKey(todayStart);

  // Collect active date range (up to 150 days back for crisp readability)
  const activeKeys = Object.keys(map).filter(k => {
    const entry = map[k];
    return entry && ((entry.totalHours || 0) > 0 || (Array.isArray(entry.sessions) && entry.sessions.length > 0));
  }).sort();

  let startDate;
  if (activeKeys.length > 0) {
    const firstParts = activeKeys[0].split('-').map(Number);
    startDate = new Date(firstParts[0], firstParts[1] - 1, firstParts[2]);
    const maxStart = new Date(todayStart);
    maxStart.setDate(todayStart.getDate() - 149);
    if (startDate < maxStart) startDate = maxStart;
  } else {
    startDate = new Date(todayStart);
    startDate.setDate(todayStart.getDate() - 29);
  }

  const series = [];
  let sumHrs = 0;
  let activeDays = 0;
  let totalSessions = 0;
  let peakHrs = 0;

  for (let dt = new Date(startDate); dt <= todayStart; dt.setDate(dt.getDate() + 1)) {
    const key = toKey(dt);
    const raw = map[key];
    const merged = raw
      ? ((typeof mergeContinuousSessions === 'function') ? mergeContinuousSessions(raw.sessions || []) : (raw.sessions || []))
      : [];
    let hrs = 0;
    merged.forEach(s => { hrs += (s && typeof s.hrs === 'number' ? s.hrs : 0); });
    const sessCount = merged.length;
    if (hrs > 0.005) {
      sumHrs += hrs;
      activeDays++;
      totalSessions += sessCount;
      if (hrs > peakHrs) peakHrs = hrs;
    }
    series.push({
      dateKey: key,
      hrs,
      sessCount,
      shortDate: _formatDfhShortDate(key),
      fullDate: _formatDfhFullDate(key)
    });
  }
  _dailyFocusSeries = series;

  const avgActive = activeDays > 0 ? (sumHrs / activeDays) : 0;
  const avgSessionMin = totalSessions > 0 ? Math.round((sumHrs * 60) / totalSessions) : 0;
  if (avgDayEl) avgDayEl.textContent = `${avgActive.toFixed(1)} hrs`;
  if (avgSessEl) avgSessEl.textContent = `${avgSessionMin} min`;
  if (subtitleEl) {
    subtitleEl.textContent = (_dailyFocusSelectedKey && map[_dailyFocusSelectedKey])
      ? `Filtered to ${_formatDfhFullDate(_dailyFocusSelectedKey)} · Click the bar again to show all days`
      : 'Click any day bar to filter the session log below';
  }

  const rawW = container.clientWidth || 920;
  const n = Math.max(1, series.length);
  const padLeft = 36;
  const padRight = 14;
  const padTop = 18;
  const padBottom = 26;
  const minChartW = Math.max(rawW, padLeft + padRight + n * 5);
  const chartW = minChartW;
  const chartH = 220;
  const plotW = chartW - padLeft - padRight;
  const plotH = chartH - padTop - padBottom;

  const yMax = Math.max(10, Math.ceil(peakHrs / 2) * 2);
  const yStep = yMax <= 12 ? 2 : 4;

  let gridSvg = '';
  for (let yVal = 0; yVal <= yMax; yVal += yStep) {
    const yy = padTop + plotH - (yVal / yMax) * plotH;
    gridSvg += `<line class="dfh-gridline" x1="${padLeft}" y1="${yy.toFixed(1)}" x2="${chartW - padRight}" y2="${yy.toFixed(1)}"/>`;
    gridSvg += `<text class="dfh-axis-label" x="${padLeft - 8}" y="${(yy + 4).toFixed(1)}" text-anchor="end">${yVal}h</text>`;
  }

  const slotW = plotW / n;
  const barW = Math.max(2.5, Math.min(18, slotW * 0.72));
  const barR = Math.min(barW / 2, 5);
  const baseY = padTop + plotH;

  let barsSvg = '';
  let hitsSvg = '';
  const hasFilter = Boolean(_dailyFocusSelectedKey);
  series.forEach((pt, idx) => {
    const cx = padLeft + (idx + 0.5) * slotW;
    const x = cx - barW / 2;
    const rawH = pt.hrs > 0 ? (pt.hrs / yMax) * plotH : 0;
    const barH = pt.hrs > 0.005 ? Math.max(2.5, rawH) : 0;
    const y = baseY - barH;
    const isSel = _dailyFocusSelectedKey === pt.dateKey;
    const cls = `dfh-bar${isSel ? ' is-selected' : (hasFilter ? ' is-dimmed' : '')}`;
    if (barH > 0) {
      barsSvg += `<path class="${cls}" data-idx="${idx}" d="${_roundedTopBarPath(x, y, barW, barH, barR)}"/>`;
    }
    hitsSvg += `<rect class="dfh-bar-hit" x="${(cx - slotW / 2).toFixed(2)}" y="${padTop}" width="${slotW.toFixed(2)}" height="${plotH + 4}" data-idx="${idx}" data-date="${pt.dateKey}" data-cx="${cx.toFixed(2)}" data-top="${(barH > 0 ? y : baseY - 6).toFixed(2)}"/>`;
  });

  // Evenly spaced X-axis date ticks (~1 per 7–14 days depending on span/width)
  const maxTicks = Math.max(4, Math.min(12, Math.floor(plotW / 76)));
  const tickEvery = Math.max(1, Math.ceil(n / maxTicks));
  let ticksSvg = '';
  for (let idx = 0; idx < n; idx += tickEvery) {
    if (idx > n - 1) break;
    const cx = padLeft + (idx + 0.5) * slotW;
    ticksSvg += `<text class="dfh-axis-label" x="${cx.toFixed(1)}" y="${chartH - 6}" text-anchor="middle">${series[idx].shortDate}</text>`;
  }

  container.innerHTML = `
    <svg class="dfh-svg" viewBox="0 0 ${chartW} ${chartH}" width="${chartW}" height="${chartH}" role="img" aria-label="Daily focus hours bar chart">
      ${gridSvg}
      ${barsSvg}
      ${ticksSvg}
      ${hitsSvg}
    </svg>
    <div class="dfh-tooltip" id="dfhTooltip" aria-hidden="true"></div>`;

  const tooltip = container.querySelector('#dfhTooltip');
  const hits = container.querySelectorAll('.dfh-bar-hit');
  hits.forEach(hit => {
    const idx = Number(hit.getAttribute('data-idx'));
    const dateKey = hit.getAttribute('data-date');
    const pt = series[idx];
    if (!pt) return;
    const showTip = () => {
      if (!tooltip) return;
      const bar = container.querySelector(`.dfh-bar[data-idx="${idx}"]`);
      if (bar) bar.style.fill = '#3d9387';
      const hrsText = pt.hrs >= 0.05 ? pt.hrs.toFixed(1) : (pt.hrs > 0 ? pt.hrs.toFixed(2) : '0.0');
      tooltip.innerHTML = `<div class="dfh-tooltip-date">${pt.fullDate}</div><div class="dfh-tooltip-meta">${hrsText} hrs &middot; ${pt.sessCount} session${pt.sessCount === 1 ? '' : 's'}</div>`;
      const cx = parseFloat(hit.getAttribute('data-cx')) || 0;
      const topY = parseFloat(hit.getAttribute('data-top')) || padTop;
      const svgEl = container.querySelector('svg');
      const scaleX = svgEl ? (svgEl.getBoundingClientRect().width / chartW) : 1;
      const scaleY = svgEl ? (svgEl.getBoundingClientRect().height / chartH) : 1;
      const px = Math.max(76, Math.min(container.scrollWidth - 76, cx * scaleX));
      const py = Math.max(46, topY * scaleY - 8);
      tooltip.style.left = `${px.toFixed(1)}px`;
      tooltip.style.top = `${py.toFixed(1)}px`;
      tooltip.classList.add('is-visible');
    };
    const hideTip = () => {
      const bar = container.querySelector(`.dfh-bar[data-idx="${idx}"]`);
      if (bar) bar.style.fill = '';
      if (tooltip) tooltip.classList.remove('is-visible');
    };
    hit.addEventListener('mouseenter', showTip);
    hit.addEventListener('mouseleave', hideTip);
    hit.addEventListener('click', () => {
      toggleDailyFocusDayFilter(dateKey);
    });
  });

  if (chartW > rawW) {
    container.scrollLeft = container.scrollWidth;
  }

  if (!container._dfhResizeObserved && typeof ResizeObserver !== 'undefined') {
    container._dfhResizeObserved = true;
    let lastW = rawW;
    const ro = new ResizeObserver(() => {
      const nw = Math.round(container.clientWidth || 0);
      if (nw >= 120 && Math.abs(nw - lastW) > 16) {
        lastW = nw;
        if (_dailyFocusMap) renderDailyFocusHoursChart(_dailyFocusMap);
      }
    });
    ro.observe(container);
  }
}

function toggleDailyFocusDayFilter(dateKey) {
  if (!dateKey) return;
  _dailyFocusSelectedKey = (_dailyFocusSelectedKey === dateKey) ? null : dateKey;
  if (_dailyFocusMap) {
    renderDailyFocusHoursChart(_dailyFocusMap);
  }
  if (_dailyFocusSelectedKey && _dailyFocusMap && _dailyFocusMap[_dailyFocusSelectedKey]) {
    renderMultiDaySessionsTimeline([_dailyFocusMap[_dailyFocusSelectedKey]]);
  } else if (_dailyFocusSelectedKey) {
    const parts = _dailyFocusSelectedKey.split('-').map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    renderMultiDaySessionsTimeline([{
      dateKey: _dailyFocusSelectedKey,
      displayDate: dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
      dayOfWeek: dt.toLocaleDateString('en-US', { weekday: 'short' }),
      totalHours: 0,
      sessions: []
    }]);
  } else {
    renderMultiDaySessionsTimeline(_dailyFocusDefaultDays);
  }
}

function loadMoreTimelineMonths() {
  timelineDaysToLoad += 15;
  loadMultiDaySessionsTimeline(timelineDaysToLoad);
}

function renderMultiDaySessionsTimeline(days) {
  const container = document.getElementById('sessionsTimelineChart');
  if (!container) return;

  if (!Array.isArray(days) || days.length === 0) {
    container.innerHTML = '<div style="text-align: center; padding: 30px; color: var(--text-tertiary); font-size: 12px;">No study session logs available</div>';
    return;
  }

  // Ensure global tooltip exists
  let tooltip = document.getElementById('timelineGlobalTooltip');
  if (!tooltip) {
    tooltip = document.createElement('div');
    tooltip.id = 'timelineGlobalTooltip';
    tooltip.className = 'timeline-tooltip';
    document.body.appendChild(tooltip);
  }

  const now = new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const nowDecimalHour = now.getHours() + (now.getMinutes() / 60) + (now.getSeconds() / 3600);
  const nowPct = ((nowDecimalHour / 24) * 100).toFixed(2);

  // Time ticks for header: every 3 hours from 00:00 to 24:00
  const tickHours = [0, 3, 6, 9, 12, 15, 18, 21, 24];
  let ticksHtml = '';
  tickHours.forEach(h => {
    const pct = ((h / 24) * 100);
    const label = `${String(h).padStart(2, '0')}:00`;
    ticksHtml += `<span class="timeline-tick-label" style="left: ${pct}%;">${label}</span>`;
  });

  const barPalettes = [
    'linear-gradient(135deg, #4285f4, #2a75eb)',
    'linear-gradient(135deg, #34a853, #2e9649)',
    'linear-gradient(135deg, #fbbc05, #e0a300)',
    'linear-gradient(135deg, #ea4335, #d93025)',
    'linear-gradient(135deg, #9b59b6, #8e44ad)',
    'linear-gradient(135deg, #00acc1, #0097a7)',
    'linear-gradient(135deg, #ff7043, #f4511e)',
    'linear-gradient(135deg, #16a085, #1abc9c)'
  ];

  let rowsHtml = '';
  days.forEach((day, dayIdx) => {
    const isToday = (day.dateKey === todayKey);
    const sessions = (typeof mergeContinuousSessions === 'function')
      ? mergeContinuousSessions(day.sessions || [])
      : (day.sessions || []);
    sessions.sort((a, b) => a.start - b.start);

    let dayTotalHours = 0;
    sessions.forEach(s => { dayTotalHours += (s.hrs || 0); });

    let barsHtml = '';
    // Background vertical gridlines corresponding to the 3-hour ticks
    for (let i = 1; i < 8; i++) {
      const gridPct = (i / 8) * 100;
      barsHtml += `<div class="timeline-gridline" style="left: ${gridPct}%;"></div>`;
    }

    // Now indicator line on today's row
    if (isToday) {
      barsHtml += `<div class="timeline-now-line" style="left: ${nowPct}%;" title="Current Time (${formatTimeAMPM(nowDecimalHour)})"></div>`;
    }

    const isDayShadow = (sessions.length === 0);
    const activeSessions = isDayShadow ? getShadowSessionsForDay() : sessions;

    activeSessions.forEach((s, sIdx) => {
      const leftPct = Math.max(0, Math.min(99.5, (s.start / 24) * 100));
      const widthPct = Math.max(0.7, Math.min(100 - leftPct, (s.hrs / 24) * 100));
      const bgGrad = isDayShadow
        ? 'linear-gradient(135deg, rgba(66, 133, 244, 0.45), rgba(42, 117, 235, 0.45))'
        : barPalettes[sIdx % barPalettes.length];
      const mins = Math.round(s.hrs * 60);
      const durationStr = (typeof formatHours === 'function') ? formatHours(s.hrs) : `${mins}m`;
      const timeSpanStr = `${formatTimeAMPM(s.start)} - ${formatTimeAMPM(s.start + s.hrs)}`;

      // Only display text inside bar if width is sufficient
      const showLabel = widthPct >= 3.5;
      const barLabel = showLabel ? (isDayShadow ? `Shadow S${sIdx + 1} (${durationStr})` : `S${sIdx + 1} (${durationStr})`) : '';

      const tooltipData = JSON.stringify({
        day: `${day.displayDate} (${day.dayOfWeek})`,
        session: isDayShadow ? `Shadow Session ${sIdx + 1}` : `Session ${sIdx + 1}`,
        timeSpan: timeSpanStr,
        duration: `${durationStr} (${mins} mins)`,
        target: s.target || (isDayShadow ? 'Shadow Session' : 'Study')
      }).replace(/"/g, '&quot;');

      barsHtml += `
        <div class="timeline-session-bar ${isDayShadow ? 'is-shadow-bar' : ''}"
             style="left: ${leftPct}%; width: ${widthPct}%; background: ${bgGrad}; ${isDayShadow ? 'opacity: 0.75; border: 1px dashed rgba(255,255,255,0.6);' : ''}"
             data-tooltip="${tooltipData}"
             onmouseenter="showTimelineTooltip(event, this)"
             onmousemove="moveTimelineTooltip(event)"
             onmouseleave="hideTimelineTooltip()"
             onclick="showTimelineTooltip(event, this)">
          <span class="timeline-session-label">${barLabel}</span>
        </div>`;
    });

    const badgeHtml = isToday
      ? `<span class="timeline-badge-today">Today</span>`
      : `<span style="font-size: 9px; font-weight: 700; color: var(--text-secondary); text-transform: uppercase;">${day.dayOfWeek}</span>`;

    const totalCalculatedHours = isDayShadow ? activeSessions.reduce((acc, x) => acc + x.hrs, 0) : dayTotalHours;
    const statsStr = totalCalculatedHours > 0
      ? `${(typeof formatHours === 'function' ? formatHours(totalCalculatedHours) : totalCalculatedHours.toFixed(1) + 'h')} • ${activeSessions.length} sess${isDayShadow ? ' (Shadow)' : ''}`
      : `0h • 0 sess`;

    rowsHtml += `
      <div class="timeline-day-row ${isToday ? 'is-today' : ''}" style="--stagger-i:${Math.min(dayIdx, 10)};">
        <div class="timeline-date-col">
          <div class="timeline-date-title">
            <span>${day.displayDate}</span>
            ${badgeHtml}
          </div>
          <div class="timeline-day-stats">${statsStr}</div>
        </div>
        <div class="timeline-track-col">
          ${barsHtml}
        </div>
      </div>`;
  });

  const fullHtml = `
    <div class="sessions-timeline-scroll">
      <div class="timeline-inner-table">
        <div class="timeline-header-row">
          <div class="timeline-header-date">Date / Stats</div>
          <div class="timeline-header-ticks">
            ${ticksHtml}
          </div>
        </div>
        <div class="timeline-body">
          ${rowsHtml}
        </div>
      </div>
    </div>
    <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 4px 0 4px; font-size: 10px; color: var(--text-tertiary); flex-wrap: wrap; gap: 8px;">
      <div style="display: flex; align-items: center; gap: 10px;">
        <span>Showing ${days.length} days</span>
        <button class="btn-view" onclick="loadMoreTimelineMonths()" style="font-size: 10px; padding: 4px 10px; border-radius: 6px; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; font-weight: 600;">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg> Load +15 Days More
        </button>
      </div>
      <span style="display: inline-flex; align-items: center; gap: 4px;">
        <span style="width: 8px; height: 8px; border-radius: 2px; background: #4285f4; display: inline-block;"></span> Study Session
        <span style="width: 8px; height: 8px; border-radius: 50%; background: #ea4335; display: inline-block; margin-left: 8px;"></span> Current Time
      </span>
    </div>`;

  container.innerHTML = fullHtml;
}

function showTimelineTooltip(e, el) {
  const tooltip = document.getElementById('timelineGlobalTooltip');
  if (!tooltip || !el) return;
  const raw = el.getAttribute('data-tooltip');
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    tooltip.innerHTML = `
      <div style="font-weight: 800; color: var(--primary); font-size: 11px; margin-bottom: 3px; display:flex; justify-content:space-between; gap:10px;">
        <span>${data.session}</span>
        <span style="color: var(--text-secondary); font-size: 10px;">${data.day}</span>
      </div>
      <div style="font-size: 10px; color: var(--text); line-height: 1.4;">
        <div><strong>Time:</strong> ${data.timeSpan}</div>
        <div><strong>Duration:</strong> ${data.duration}</div>
        <div><strong>Target:</strong> ${data.target}</div>
      </div>`;
    tooltip.classList.add('visible');
    moveTimelineTooltip(e);
  } catch (err) {}
}

function moveTimelineTooltip(e) {
  const tooltip = document.getElementById('timelineGlobalTooltip');
  if (!tooltip || !tooltip.classList.contains('visible')) return;
  const x = e.clientX + 12;
  const y = e.clientY + 12;
  const tooltipWidth = 180;
  const tooltipHeight = 70;
  const posX = (x + tooltipWidth > window.innerWidth) ? (e.clientX - tooltipWidth - 10) : x;
  const posY = (y + tooltipHeight > window.innerHeight) ? (e.clientY - tooltipHeight - 10) : y;
  tooltip.style.left = posX + 'px';
  tooltip.style.top = posY + 'px';
}

function hideTimelineTooltip() {
  const tooltip = document.getElementById('timelineGlobalTooltip');
  if (tooltip) tooltip.classList.remove('visible');
}

window.loadMultiDaySessionsTimeline = loadMultiDaySessionsTimeline;
window.loadMoreTimelineMonths = loadMoreTimelineMonths;
window.renderMultiDaySessionsTimeline = renderMultiDaySessionsTimeline;
window.renderDailyFocusHoursChart = renderDailyFocusHoursChart;
window.toggleDailyFocusDayFilter = toggleDailyFocusDayFilter;
window.showTimelineTooltip = showTimelineTooltip;
window.moveTimelineTooltip = moveTimelineTooltip;
window.hideTimelineTooltip = hideTimelineTooltip;

// ============= SHARED SIDEWAYS CARD SCROLL & MULTI-DAY SESSION HELPERS =============

function bindCardSidewaysScroll(scrollEl, onScrollSync, options = {}) {
  if (!scrollEl) return;
  scrollEl.classList.add('sideways-scroll-strip');

  scrollEl._sidewaysScrollOptions = options || {};

  if (typeof onScrollSync === 'function') {
    scrollEl._sidewaysScrollCallback = onScrollSync;
  }

  const getScrollState = (el) => {
    if (!el._sidewaysSnapState) {
      el._sidewaysSnapState = {
        animating: false,
        rafId: null,
        targetIdx: 0,
        lastWheelTime: 0,
        lastDir: 0,
        accum: 0,
        peakSpeed: 0,
        trackpadCooldownUntil: 0,
        isTouching: false,
        idleTimer: null
      };
    }
    return el._sidewaysSnapState;
  };

  const getSnapMetrics = (el) => {
    const opts = el._sidewaysScrollOptions || {};
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    let step = Math.max(1, el.clientWidth || 1);
    if (opts.stepMode === 'step' && typeof opts.getStepPx === 'function') {
      const customStep = opts.getStepPx();
      if (typeof customStep === 'number' && customStep > 1) {
        step = customStep;
      }
    }
    const childCount = opts.stepMode !== 'step' && el.children ? el.children.length : 0;
    const maxIdx = maxScroll <= 1
      ? 0
      : (opts.stepMode === 'step'
          ? Math.max(0, Math.ceil((maxScroll - 1) / step))
          : (childCount > 0 ? childCount - 1 : Math.max(0, Math.round(maxScroll / step))));
    return { step, maxScroll, maxIdx, opts };
  };

  const snapXForIdx = (el, idx, metrics) => {
    const clampedIdx = Math.max(0, Math.min(metrics.maxIdx, idx));
    if (metrics.opts.stepMode !== 'step' && el.children && el.children[clampedIdx] && typeof el.children[clampedIdx].offsetLeft === 'number') {
      return Math.min(metrics.maxScroll, Math.max(0, el.children[clampedIdx].offsetLeft));
    }
    return Math.min(metrics.maxScroll, Math.max(0, Math.round(clampedIdx * metrics.step)));
  };

  const setJsScrollingFlag = (el, active) => {
    const opts = el._sidewaysScrollOptions || {};
    const method = active ? 'add' : 'remove';
    el.classList[method]('is-js-scrolling');
    if (opts.syncEl && opts.syncEl.classList) {
      opts.syncEl.classList[method]('is-js-scrolling');
    }
  };

  const animateToSnapIdx = (el, targetIdx, durationMs = 230) => {
    const st = getScrollState(el);
    const metrics = getSnapMetrics(el);
    const clampedIdx = Math.max(0, Math.min(metrics.maxIdx, targetIdx));
    const destX = snapXForIdx(el, clampedIdx, metrics);
    const startX = el.scrollLeft || 0;

    if (st.rafId) {
      cancelAnimationFrame(st.rafId);
      st.rafId = null;
    }

    st.targetIdx = clampedIdx;
    const finishSnap = () => {
      st.rafId = null;
      if (Math.abs((el.scrollLeft || 0) - destX) >= 0.5) {
        el.scrollLeft = destX;
      }
      st.justSnappedUntil = performance.now() + 350;
      st.animating = false;
      requestAnimationFrame(() => {
        if (!st.animating) setJsScrollingFlag(el, false);
      });
    };

    if (Math.abs(destX - startX) < 1) {
      finishSnap();
      return;
    }

    const reducedMotion = typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion || durationMs <= 0) {
      finishSnap();
      return;
    }

    st.animating = true;
    setJsScrollingFlag(el, true);
    const startTime = performance.now();

    const stepFrame = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      el.scrollLeft = startX + (destX - startX) * eased;
      if (t < 1) {
        st.rafId = requestAnimationFrame(stepFrame);
      } else {
        finishSnap();
      }
    };
    st.rafId = requestAnimationFrame(stepFrame);
  };

  const scheduleIdleSnap = (el, delayMs = 150) => {
    const st = getScrollState(el);
    const metrics = getSnapMetrics(el);
    // Panel strips already use CSS scroll-snap-type: x mandatory for touch gestures;
    // running JS idle snap on them can oscillate on subpixel DPR rounding.
    if (metrics.opts.stepMode !== 'step') return;

    if (st.idleTimer) clearTimeout(st.idleTimer);
    st.idleTimer = setTimeout(() => {
      st.idleTimer = null;
      if (st.isTouching || st.animating) return;
      if (performance.now() < (st.justSnappedUntil || 0)) return;
      const m = getSnapMetrics(el);
      if (m.maxScroll <= 1) return;
      const sl = el.scrollLeft || 0;
      const nearestIdx = Math.max(0, Math.min(m.maxIdx, Math.round(sl / m.step)));
      const nearestX = snapXForIdx(el, nearestIdx, m);
      st.targetIdx = nearestIdx;
      if (Math.abs(sl - nearestX) > 2.5) {
        animateToSnapIdx(el, nearestIdx, 190);
      }
    }, delayMs);
  };

  if (!scrollEl._sidewaysScrollBound) {
    scrollEl._sidewaysScrollBound = true;

    scrollEl.addEventListener('scroll', function () {
      if (typeof scrollEl._sidewaysScrollCallback === 'function') {
        scrollEl._sidewaysScrollCallback(scrollEl.scrollLeft);
      }
      const st = getScrollState(scrollEl);
      if (!st.animating && !st.isTouching && performance.now() >= (st.justSnappedUntil || 0)) {
        scheduleIdleSnap(scrollEl, 150);
      }
    }, { passive: true });

    scrollEl.addEventListener('touchstart', function () {
      const st = getScrollState(scrollEl);
      st.isTouching = true;
      st.justSnappedUntil = 0;
      if (st.idleTimer) {
        clearTimeout(st.idleTimer);
        st.idleTimer = null;
      }
      if (st.rafId) {
        cancelAnimationFrame(st.rafId);
        st.rafId = null;
        st.animating = false;
        setJsScrollingFlag(scrollEl, false);
      }
    }, { passive: true });

    scrollEl.addEventListener('touchend', function () {
      const st = getScrollState(scrollEl);
      st.isTouching = false;
      scheduleIdleSnap(scrollEl, 130);
    }, { passive: true });

    scrollEl.addEventListener('touchcancel', function () {
      const st = getScrollState(scrollEl);
      st.isTouching = false;
      scheduleIdleSnap(scrollEl, 130);
    }, { passive: true });
  }

  const cardEl = typeof scrollEl.closest === 'function' ? scrollEl.closest('.card') : null;
  if (!cardEl) return;

  cardEl._sidewaysScrollTarget = scrollEl;
  if (!cardEl._sidewaysWheelBound) {
    cardEl._sidewaysWheelBound = true;
    cardEl.addEventListener('wheel', function (e) {
      const targetEl = cardEl._sidewaysScrollTarget;
      if (!targetEl) return;

      const metrics = getSnapMetrics(targetEl);
      if (metrics.maxScroll <= 1 || metrics.maxIdx <= 0) return;

      let rawDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (rawDelta === 0) return;
      if (e.deltaMode === 1) rawDelta *= 32;
      else if (e.deltaMode === 2) rawDelta *= (targetEl.clientWidth || 300);

      const st = getScrollState(targetEl);
      const dir = rawDelta > 0 ? 1 : -1;
      const baseIdx = st.animating
        ? st.targetIdx
        : Math.max(0, Math.min(metrics.maxIdx, Math.round((targetEl.scrollLeft || 0) / metrics.step)));

      // Let page scroll naturally when already at the chart's start/end boundary
      if ((baseIdx <= 0 && dir < 0) || (baseIdx >= metrics.maxIdx && dir > 0)) {
        return;
      }

      e.preventDefault();
      if (st.idleTimer) {
        clearTimeout(st.idleTimer);
        st.idleTimer = null;
      }

      const now = performance.now();
      const dt = Math.max(8, now - (st.lastWheelTime || 0));
      st.lastWheelTime = now;

      if (dir !== st.lastDir || dt > 220) {
        st.accum = 0;
        st.peakSpeed = 0;
        st.lastDir = dir;
      }

      const absDelta = Math.abs(rawDelta);
      const instSpeed = absDelta / Math.min(240, dt); // px per ms
      const maxJump = metrics.opts.stepMode === 'step' ? 8 : 6;
      let steps = 0;

      if (absDelta >= 32) {
        // Discrete mouse wheel tick or fast flick impulse
        if (dt > 130) {
          steps = absDelta >= 220
            ? Math.min(maxJump, Math.max(2, Math.round(absDelta / 130)))
            : 1;
        } else {
          steps = instSpeed >= 2.2
            ? Math.min(maxJump, Math.max(2, Math.round(instSpeed * 0.95)))
            : 1;
        }
        st.accum = 0;
      } else {
        // Continuous trackpad stream: slow swipe = 1 step, fast flick = multiple steps
        if (now < st.trackpadCooldownUntil && instSpeed < 1.2) {
          return;
        }
        st.accum += rawDelta;
        st.peakSpeed = Math.max(st.peakSpeed, instSpeed);

        if (Math.abs(st.accum) >= 18) {
          if (st.peakSpeed >= 1.35) {
            steps = Math.min(maxJump, Math.max(2, Math.round(st.peakSpeed * 1.4)));
            st.accum = 0;
            st.trackpadCooldownUntil = now + 95;
          } else {
            steps = 1;
            st.accum = 0;
            st.peakSpeed = 0;
            st.trackpadCooldownUntil = now + 260;
          }
        }
      }

      if (steps <= 0) return;

      const nextIdx = Math.max(0, Math.min(metrics.maxIdx, baseIdx + dir * steps));
      const animDuration = steps > 1 ? 260 : 215;
      animateToSnapIdx(targetEl, nextIdx, animDuration);
    }, { passive: false });
  }
}

function _toLocalIsoDateKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildMultiDaySessionHistory(todayRawWatch, forestRows, dailyDataFallback, maxDays = 90) {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayKey = _toLocalIsoDateKey(todayStart);
  const dayMap = {};

  function ensureDayEntry(dateKey, dateObj) {
    if (!dayMap[dateKey]) {
      dayMap[dateKey] = {
        dateKey,
        displayDate: dateObj.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
        dayOfWeek: dateObj.toLocaleDateString('en-US', { weekday: 'short' }),
        isToday: dateKey === todayKey,
        isShadow: false,
        sessions: []
      };
    }
    return dayMap[dateKey];
  }

  // 1. Today's live watch sessions
  const todayEntry = ensureDayEntry(todayKey, todayStart);
  if (Array.isArray(todayRawWatch)) {
    todayRawWatch.forEach(s => {
      if (s && typeof s.hrs === 'number' && s.hrs > 0 && typeof s.start === 'number') {
        todayEntry.sessions.push({ start: s.start, hrs: s.hrs, plant: s.plant || '' });
      }
    });
  }

  // 2. Full backend forest history (has exact date, start, hrs)
  if (Array.isArray(forestRows)) {
    forestRows.forEach(row => {
      if (!row || typeof row !== 'object' || !row.date || typeof row.hrs !== 'number' || row.hrs <= 0) return;
      const parsed = typeof parseSessionDate === 'function' ? parseSessionDate(row.date) : new Date(row.date);
      if (!parsed || isNaN(parsed.getTime())) return;
      const isoKey = _toLocalIsoDateKey(parsed);
      if (isoKey === todayKey && todayEntry.sessions.length > 0) return;
      const entry = ensureDayEntry(isoKey, parsed);
      entry.sessions.push({
        start: typeof row.start === 'number' ? row.start : 9.0,
        hrs: row.hrs,
        plant: row.plant || ''
      });
    });
  }

  // 3. Fallback from dailyData (view=Daily) for any past date not yet populated
  if (Array.isArray(dailyDataFallback) && dailyDataFallback.length > 1) {
    for (let i = 1; i < dailyDataFallback.length; i++) {
      const row = dailyDataFallback[i];
      if (!row || !row[0] || row[0] === 'Error') continue;
      const parsed = typeof parseSessionDate === 'function' ? parseSessionDate(row[0]) : new Date(row[0]);
      if (!parsed || isNaN(parsed.getTime())) continue;
      const isoKey = _toLocalIsoDateKey(parsed);
      if (dayMap[isoKey] && dayMap[isoKey].sessions.length > 0) continue;

      const parsedSessions = [];
      let simStart = 9.0;
      for (let j = 1; j < row.length; j += 3) {
        const hrs = row[j];
        if (typeof hrs === 'number' && hrs > 0) {
          parsedSessions.push({ start: parseFloat(simStart.toFixed(2)), hrs: parseFloat(hrs.toFixed(4)) });
          simStart = (simStart + hrs + 0.25) % 24;
        }
      }
      if (parsedSessions.length > 0) {
        const entry = ensureDayEntry(isoKey, parsed);
        entry.sessions = parsedSessions;
        entry._fromDaily = true;
      }
    }
  }

  // 4. Local nepalForestHistory fallback/enrichment
  try {
    const forestHistory = (typeof safeGetJsonStorage === 'function')
      ? safeGetJsonStorage('nepalForestHistory', [], Array.isArray)
      : (JSON.parse(localStorage.getItem('nepalForestHistory') || '[]') || []);
    if (Array.isArray(forestHistory) && forestHistory.length > 0) {
      const localByDay = {};
      forestHistory.forEach(item => {
        if (!item || !item.timestamp) return;
        const d = new Date(item.timestamp);
        if (isNaN(d.getTime())) return;
        const isoKey = _toLocalIsoDateKey(d);
        if (isoKey === todayKey && todayEntry.sessions.length > 0 && item.source === 'charts') return;
        const mins = item.minutes || 25;
        const hrs = parseFloat((mins / 60).toFixed(4));
        const endH = d.getHours() + (d.getMinutes() / 60) + (d.getSeconds() / 3600);
        const startH = Math.max(0, parseFloat((endH - hrs).toFixed(4)));
        if (!localByDay[isoKey]) localByDay[isoKey] = { dateObj: d, sessions: [] };
        localByDay[isoKey].sessions.push({ start: startH, hrs });
      });
      Object.keys(localByDay).forEach(isoKey => {
        const existing = dayMap[isoKey];
        if (!existing || existing.sessions.length === 0 || existing._fromDaily) {
          const entry = ensureDayEntry(isoKey, localByDay[isoKey].dateObj);
          entry.sessions = localByDay[isoKey].sessions;
          delete entry._fromDaily;
        }
      });
    }
  } catch (e) {}

  if (todayEntry.sessions.length === 0) {
    todayEntry.isShadow = true;
  }

  // Sort keys newest -> oldest
  const sortedKeys = Object.keys(dayMap).sort().reverse().slice(0, maxDays);
  const result = sortedKeys.map(k => dayMap[k]);

  // If no historical days exist yet, add 6 shadow past days so sideways scrolling works smoothly
  if (result.length <= 1) {
    for (let d = 1; d <= 6; d++) {
      const pastDate = new Date(todayStart.getFullYear(), todayStart.getMonth(), todayStart.getDate() - d);
      const pastKey = _toLocalIsoDateKey(pastDate);
      result.push({
        dateKey: pastKey,
        displayDate: pastDate.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
        dayOfWeek: pastDate.toLocaleDateString('en-US', { weekday: 'short' }),
        isToday: false,
        isShadow: true,
        sessions: []
      });
    }
  }

  return result;
}

async function fetchMultiDaySessionHistory(todayRawWatch, cachedDailyData) {
  let forestRows = null;
  let dailyData = cachedDailyData || null;

  try {
    const candidate = await fetchBackendJson('action=getForestData');
    if (Array.isArray(candidate) && (candidate.length === 0 || (candidate[0] && typeof candidate[0] === 'object' && !Array.isArray(candidate[0]) && typeof candidate[0].date === 'string'))) {
      forestRows = candidate;
    }
  } catch (e) {}

  if (!forestRows) {
    if (!dailyData && typeof getFromIndexedDB === 'function') {
      dailyData = await getFromIndexedDB('dailyData').catch(() => null);
    }
    if (!dailyData || !Array.isArray(dailyData) || dailyData.length <= 1) {
      dailyData = await fetchBackendJson('view=Daily').catch(() => null);
      if (Array.isArray(dailyData) && typeof saveToIndexedDB === 'function') {
        saveToIndexedDB('dailyData', dailyData);
      }
    }
  }

  return buildMultiDaySessionHistory(todayRawWatch, forestRows, dailyData);
}

window.bindCardSidewaysScroll = bindCardSidewaysScroll;
window.buildMultiDaySessionHistory = buildMultiDaySessionHistory;
window.fetchMultiDaySessionHistory = fetchMultiDaySessionHistory;


