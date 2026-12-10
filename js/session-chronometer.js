    // ============= SESSION CONTROLS & CHRONOMETER CARD =============

    function saveGoal() {
      const newGoal = parseFloat(document.getElementById('goalInput').value);
      if (isNaN(newGoal) || newGoal <= 0) { alert('Goal must be greater than 0'); return; }
      const targetUrl = (typeof getEffectiveWebAppUrl === 'function') ? getEffectiveWebAppUrl() : WEB_APP_URL;
      fetch(targetUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "setGoal", goal: newGoal })
      }).then(res => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        if (typeof invalidateBackendFetchCache === 'function') invalidateBackendFetchCache();
        load24HourWatchWithCache();
        loadMasterChronometer();
        generateSchedule();
        alert('Goal updated to ' + newGoal + ' hours!');
      }).catch(() => {
        alert('Failed to update goal on backend.');
      });
    }

    function toggleButtons(group, isRunning) {
      document.getElementById('start' + group).disabled = isRunning;
    }

    function fmt(s, hrs = false) {
      if (s < 0) s = 0; 
      let h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sc = s % 60;
      let res = `${m.toString().padStart(2, '0')}:${sc.toString().padStart(2, '0')}`;
      return hrs ? `${h.toString().padStart(2, '0')}:${res}` : res;
    }

    async function load24HourWatchWithCache() {
      const cachedData = await getFromIndexedDB('watchData');
      if (cachedData) { updateWatchDisplay(cachedData); }
      fetchBackendJson(`action=getWatchData&_t=${Date.now()}`).then(newData => {
        if (Array.isArray(newData)) saveToIndexedDB('watchData', newData);
        updateWatchDisplay(newData);
        loadMasterChronometer();
      }).catch(err => console.warn("Watch refresh skipped:", err && err.message ? err.message : err));
    }

    function updateWatchDisplay(rawSessions) {
      const sessions = mergeContinuousSessions(rawSessions);
      let totalStudyH = 0, totalBreakM = 0, totalRestH = 0;
      if (sessions && sessions.length > 0) {
        sessions.sort((a, b) => a.start - b.start);
        sessions.forEach((sess, i) => {
          totalStudyH += sess.hrs;
          if (i < sessions.length - 1) {
            let gap = sessions[i+1].start - (sess.start + sess.hrs);
            if (gap > 0) { if (gap >= 6) totalRestH += gap; else totalBreakM += (gap * 60); }
          }
        });
        let firstGap = sessions[0].start, lastGap = 24 - (sessions[sessions.length-1].start + sessions[sessions.length-1].hrs);
        [firstGap, lastGap].forEach(gap => { if (gap >= 6) totalRestH += gap; else if (gap > 0) totalBreakM += (gap * 60); });
      }
      const masterTotalHours = document.getElementById('masterTotalHours');
      const masterBreak = document.getElementById('masterBreak');
      const masterRest = document.getElementById('masterRest');
      if (masterTotalHours) masterTotalHours.innerText = formatHours(totalStudyH);
      if (masterBreak) masterBreak.innerText = Math.round(totalBreakM) + 'm';
      if (masterRest) masterRest.innerText = formatHours(totalRestH);

      // 2-Way Sync: Auto-plant unmerged study chart sessions into Nepal Forest
      syncWatchSessionsToForest(rawSessions);
    }

    function syncWatchSessionsToForest(sessions) {
      if (!Array.isArray(sessions) || sessions.length === 0) return;

      // Fallback plant only when source session has no plant recorded
      const activePlant = (typeof getSelectedNepalPlant === 'function')
        ? getSelectedNepalPlant()
        : ((typeof getSelectedPlant === 'function') ? getSelectedPlant() : (function() {
            const plants = window.NEPAL_PLANTS || [];
            let id = null;
            try { id = parseInt(localStorage.getItem('selectedNepalPlantId'), 10); } catch(e){}
            if (id) {
              const match = plants.find(p => p.id === id);
              if (match) return match;
            }
            if (plants.length > 0) {
              try { localStorage.setItem('selectedNepalPlantId', plants[0].id); } catch(e){}
              return plants[0];
            }
            return null;
          })());

      const now = new Date();
      if (typeof syncSheetSessionsToForestHistory === 'function' && typeof formatLocalDateKey === 'function') {
        const updated = syncSheetSessionsToForestHistory(
          [{
            dateKey: formatLocalDateKey(now),
            targetDate: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
            daysAgo: 0,
            sessions
          }],
          activePlant,
          { reconcileAllSheetDates: false }
        );
        if (updated && typeof renderMyForest === 'function') {
          renderMyForest();
        }
        return;
      }
    }

    function _computeChronometerDayVisuals(rawDaySessions, dailyGoal, colors, useShadowIfEmpty) {
      const merged = (typeof mergeContinuousSessions === 'function')
        ? mergeContinuousSessions(rawDaySessions || [])
        : (Array.isArray(rawDaySessions) ? rawDaySessions : []);
      const isPreview = Boolean(useShadowIfEmpty && (!merged || merged.length === 0));
      const sessions = isPreview && typeof getShadowSessionsForDay === 'function'
        ? getShadowSessionsForDay()
        : (Array.isArray(merged) ? [...merged] : []);

      let totalStudyH = 0, totalBreakM = 0, totalRestH = 0;
      let temporalRingHtml = '', goalRingHtml = '';

      const getArc = (sVal, dVal, tVal, outR, innR) => {
        if (tVal <= 0 || dVal <= 0) return '';
        const clampedD = Math.min(dVal, tVal * 0.9999);
        const sA = (sVal / tVal) * 360 - 90;
        const eA = ((sVal + clampedD) / tVal) * 360 - 90;
        const sR = (sA * Math.PI) / 180, eR = (eA * Math.PI) / 180;
        const large = (clampedD / tVal) > 0.5 ? 1 : 0;
        return `M ${150 + outR * Math.cos(sR)} ${150 + outR * Math.sin(sR)} A ${outR} ${outR} 0 ${large} 1 ${150 + outR * Math.cos(eR)} ${150 + outR * Math.sin(eR)} L ${150 + innR * Math.cos(eR)} ${150 + innR * Math.sin(eR)} A ${innR} ${innR} 0 ${large} 0 ${150 + innR * Math.cos(sR)} ${150 + innR * Math.sin(sR)} Z`;
      };

      if (sessions.length > 0) {
        sessions.sort((a, b) => a.start - b.start);
        let cumulativeHrs = 0;
        const opacityAttr = isPreview ? ' fill-opacity="0.45"' : '';
        sessions.forEach((sess, idx) => {
          totalStudyH += sess.hrs;
          const sessionColor = colors[idx % colors.length];

          if (sess.start + sess.hrs > 24) {
            const beforeMidnight = 24 - sess.start;
            const afterMidnight = (sess.start + sess.hrs) - 24;
            if (beforeMidnight > 0) {
              temporalRingHtml += `<path d="${getArc(sess.start, beforeMidnight, 24, 140, 105.5)}" fill="${sessionColor}"${opacityAttr} stroke="white" stroke-width="0.5" />`;
            }
            if (afterMidnight > 0) {
              temporalRingHtml += `<path d="${getArc(0, afterMidnight, 24, 140, 105.5)}" fill="${sessionColor}"${opacityAttr} stroke="white" stroke-width="0.5" />`;
            }
          } else {
            temporalRingHtml += `<path d="${getArc(sess.start, sess.hrs, 24, 140, 105.5)}" fill="${sessionColor}"${opacityAttr} stroke="white" stroke-width="0.5" />`;
          }

          if (cumulativeHrs < dailyGoal) {
            const sliceHrs = Math.min(sess.hrs, dailyGoal - cumulativeHrs);
            if (sliceHrs > 0) {
              goalRingHtml += `<path d="${getArc(cumulativeHrs, sliceHrs, dailyGoal, 104.5, 70)}" fill="${sessionColor}"${opacityAttr} stroke="white" stroke-width="0.5" />`;
            }
          }
          cumulativeHrs += sess.hrs;

          if (idx < sessions.length - 1) {
            const gap = sessions[idx + 1].start - (sess.start + sess.hrs);
            if (gap > 0) {
              if (gap >= 6) totalRestH += gap;
              else totalBreakM += (gap * 60);
            }
          }
        });

        const firstGap = sessions[0].start;
        const lastGap = 24 - (sessions[sessions.length - 1].start + sessions[sessions.length - 1].hrs);
        [firstGap, lastGap].forEach(gap => {
          if (gap > 0) {
            if (gap >= 6) totalRestH += gap;
            else totalBreakM += (gap * 60);
          }
        });
      }

      const percent = Math.round((totalStudyH / dailyGoal) * 100);
      return {
        temporalRingHtml,
        goalRingHtml,
        totalText: formatHours(totalStudyH),
        percentText: percent + '%',
        breakText: Math.round(totalBreakM) + 'm',
        restText: formatHours(totalRestH),
        isPreview
      };
    }

    function _renderMasterChronometerCards(dayGroups, dailyGoal, colors) {
      const container = document.querySelector('.master-watch-container');
      if (!container) return;

      if (!container._watchTemplateSvg) {
        const origSvg = document.getElementById('masterWatch');
        if (origSvg) {
          container._watchTemplateSvg = origSvg.outerHTML;
        }
      }
      const templateSvg = container._watchTemplateSvg;
      if (!templateSvg) return;

      const days = (Array.isArray(dayGroups) && dayGroups.length > 0)
        ? dayGroups
        : [{
            dateKey: 'today',
            displayDate: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
            dayOfWeek: new Date().toLocaleDateString('en-US', { weekday: 'short' }),
            isToday: true,
            isShadow: true,
            sessions: []
          }];

      const prevScrollLeft = container.scrollLeft || 0;
      container.classList.add('sideways-scroll-strip', 'chronometer-days-strip');

      const visualsList = days.map((day, idx) => {
        const useShadow = !day.isToday && Boolean(day.isShadow && (!day.sessions || day.sessions.length === 0));
        const vis = _computeChronometerDayVisuals(day.sessions, dailyGoal, colors, useShadow);
        const badgeLabel = day.isToday
          ? `Today · ${day.displayDate}`
          : `${day.displayDate}${day.dayOfWeek ? ' · ' + day.dayOfWeek : ''}${vis.isPreview ? ' (Preview)' : ''}`;
        return { ...vis, badgeLabel, idx };
      });

      container.innerHTML = visualsList.map((v, idx) => `
        <div class="chronometer-day-panel" data-day-idx="${idx}">
          <div class="chronometer-day-badge">${v.badgeLabel}</div>
        </div>`).join('');

      const panelNodes = container.querySelectorAll('.chronometer-day-panel');
      const renderedFlags = new Array(visualsList.length).fill(false);

      const hydrateChronometerPanel = (idx) => {
        if (renderedFlags[idx] || !panelNodes[idx]) return;
        renderedFlags[idx] = true;
        const v = visualsList[idx];
        const panel = panelNodes[idx];

        let svgHtml = templateSvg;
        if (idx > 0) {
          const suffix = `_d${idx}`;
          svgHtml = svgHtml
            .replace('id="masterWatch"', 'class="master-watch-svg"')
            .replace(/id="floatingWatchShadow"/g, `id="floatingWatchShadow${suffix}"`)
            .replace(/url\(#floatingWatchShadow\)/g, `url(#floatingWatchShadow${suffix})`)
            .replace(/id="softHubShadow"/g, `id="softHubShadow${suffix}"`)
            .replace(/url\(#softHubShadow\)/g, `url(#softHubShadow${suffix})`)
            .replace(/id="bezelRimGrad"/g, `id="bezelRimGrad${suffix}"`)
            .replace(/url\(#bezelRimGrad\)/g, `url(#bezelRimGrad${suffix})`)
            .replace('id="masterGoalRing"', 'class="master-goal-ring"')
            .replace('id="masterTemporalRing"', 'class="master-temporal-ring"')
            .replace('id="masterTotalHours"', 'class="master-total-hours"')
            .replace('id="masterGoalPercent"', 'class="master-goal-percent"');
        }

        panel.innerHTML = `
          <div class="chronometer-day-badge">${v.badgeLabel}</div>
          <div class="chronometer-float-shadow" aria-hidden="true"></div>
          ${svgHtml}`;

        const tRing = idx === 0 ? panel.querySelector('#masterTemporalRing') : panel.querySelector('.master-temporal-ring');
        const gRing = idx === 0 ? panel.querySelector('#masterGoalRing') : panel.querySelector('.master-goal-ring');
        const tEl = idx === 0 ? panel.querySelector('#masterTotalHours') : panel.querySelector('.master-total-hours');
        const pEl = idx === 0 ? panel.querySelector('#masterGoalPercent') : panel.querySelector('.master-goal-percent');
        if (tRing) tRing.innerHTML = v.temporalRingHtml;
        if (gRing) gRing.innerHTML = v.goalRingHtml;
        if (tEl) tEl.textContent = v.totalText;
        if (pEl) pEl.textContent = v.percentText;
      };

      const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
      container.scrollLeft = Math.min(prevScrollLeft, maxScroll);

      const syncChronometerViewport = () => {
        const rawW = container.clientWidth || 0;
        const panelW = Math.max(1, rawW);
        const sl = container.scrollLeft || 0;
        const firstVis = rawW >= 40 ? Math.max(0, Math.floor(sl / panelW) - 1) : 0;
        const lastVis = rawW >= 40
          ? Math.min(visualsList.length - 1, Math.max(2, Math.ceil((sl + panelW) / panelW) + 1))
          : Math.min(visualsList.length - 1, 2);
        for (let i = firstVis; i <= lastVis; i++) {
          hydrateChronometerPanel(i);
        }

        const activeIdx = rawW >= 40
          ? Math.max(0, Math.min(visualsList.length - 1, Math.round(sl / panelW)))
          : 0;
        const activeVis = visualsList[activeIdx];
        if (activeVis) {
          const breakEl = document.getElementById('masterBreak');
          const restEl = document.getElementById('masterRest');
          if (breakEl) breakEl.textContent = activeVis.breakText;
          if (restEl) restEl.textContent = activeVis.restText;
        }
      };

      container._chronometerSyncViewport = syncChronometerViewport;
      container._chronometerLastW = container.clientWidth || 0;
      if (!container._chronometerResizeObserved && typeof ResizeObserver !== 'undefined') {
        container._chronometerResizeObserved = true;
        const ro = new ResizeObserver(() => {
          const nw = Math.round(container.clientWidth || 0);
          if (nw >= 40 && Math.abs(nw - (container._chronometerLastW || 0)) > 6) {
            container._chronometerLastW = nw;
            if (typeof container._chronometerSyncViewport === 'function') container._chronometerSyncViewport();
          }
        });
        ro.observe(container);
      }

      if (typeof bindCardSidewaysScroll === 'function') {
        bindCardSidewaysScroll(container, () => {
          if (typeof container._chronometerSyncViewport === 'function') container._chronometerSyncViewport();
        });
      }

      syncChronometerViewport();
    }

    async function loadMasterChronometer() {
      const themeColors = getThemeColors();
      const colors = [themeColors.primary, themeColors.success, themeColors.danger, themeColors.warning, '#8B4513', themeColors.calEvent];
      const timestamp = Date.now();
      const cachedWatch = (typeof getFromIndexedDB === 'function')
        ? await getFromIndexedDB('watchData').catch(() => null)
        : null;
      const cachedDaily = (typeof getFromIndexedDB === 'function')
        ? await getFromIndexedDB('dailyData').catch(() => null)
        : null;
      const fallbackGoal = parseFloat(document.getElementById('goalInput')?.value) || 4;

      if ((Array.isArray(cachedWatch) && cachedWatch.length > 0) || (Array.isArray(cachedDaily) && cachedDaily.length > 1)) {
        if (typeof buildMultiDaySessionHistory === 'function') {
          _renderMasterChronometerCards(buildMultiDaySessionHistory(cachedWatch || [], null, cachedDaily || []), fallbackGoal, colors);
        }
      }

      try {
        const [rawSessions, goalData] = await Promise.all([
          fetchBackendJson(`action=getWatchData&_t=${timestamp}`).catch(() => (Array.isArray(cachedWatch) ? cachedWatch : [])),
          fetchBackendJson(`action=getGoalData&_t=${timestamp}`).catch(() => ({ current: 0, goal: fallbackGoal }))
        ]);
        const effectiveRaw = (Array.isArray(rawSessions) && rawSessions.length > 0)
          ? rawSessions
          : (Array.isArray(cachedWatch) ? cachedWatch : []);
        const dailyGoal = (goalData && goalData.goal) || fallbackGoal;

        if (typeof fetchMultiDaySessionHistory === 'function') {
          const dayGroups = await fetchMultiDaySessionHistory(effectiveRaw, cachedDaily);
          _renderMasterChronometerCards(dayGroups, dailyGoal, colors);
        } else {
          _renderMasterChronometerCards([{
            dateKey: 'today',
            displayDate: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
            dayOfWeek: new Date().toLocaleDateString('en-US', { weekday: 'short' }),
            isToday: true,
            isShadow: effectiveRaw.length === 0,
            sessions: effectiveRaw
          }], dailyGoal, colors);
        }
      } catch (e) {
        console.warn("Chronometer Update fallback:", e);
      }
    }

// Real-time clock update
var _lastClockDayKey = '';
var _cachedClockDateStr = '';

function updateRealTimeClock(force) {
  if (!force && typeof document !== 'undefined' && document.hidden) return;
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  const dayKey = now.getFullYear() + '-' + now.getMonth() + '-' + now.getDate();
  if (dayKey !== _lastClockDayKey) {
    _lastClockDayKey = dayKey;
    _cachedClockDateStr = now.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
  }
  const dateStr = _cachedClockDateStr;
  const timeStr = `${hours}:${minutes}:${seconds}`;

  const watchEl = document.getElementById('realTimeWatch');
  const dateEl = document.getElementById('realTimeDate');
  if (watchEl && watchEl.textContent !== timeStr) watchEl.textContent = timeStr;
  if (dateEl && dateEl.textContent !== dateStr) dateEl.textContent = dateStr;

  const forestWatchEl = document.getElementById('forestRealTimeWatch');
  const forestDateEl = document.getElementById('forestRealTimeDate');
  if (forestWatchEl && forestWatchEl.textContent !== timeStr) forestWatchEl.textContent = timeStr;
  if (forestDateEl && forestDateEl.textContent !== dateStr) forestDateEl.textContent = dateStr;
}

setInterval(updateRealTimeClock, 1000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) updateRealTimeClock(true);
});
updateRealTimeClock(true);
