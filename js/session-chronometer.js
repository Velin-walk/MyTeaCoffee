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

    async function loadMasterChronometer() {
      const temporalRing = document.getElementById('masterTemporalRing');
      const goalRing = document.getElementById('masterGoalRing');
      const themeColors = getThemeColors();
      const colors = [themeColors.primary, themeColors.success, themeColors.danger, themeColors.warning, '#8B4513', themeColors.calEvent];
      const timestamp = Date.now();
      const cachedWatch = (typeof getFromIndexedDB === 'function')
        ? await getFromIndexedDB('watchData').catch(() => null)
        : null;
      Promise.all([
        fetchBackendJson(`action=getWatchData&_t=${timestamp}`).catch(() => (Array.isArray(cachedWatch) ? cachedWatch : [])),
        fetchBackendJson(`action=getGoalData&_t=${timestamp}`).catch(() => ({ current: 0, goal: parseFloat(document.getElementById('goalInput')?.value) || 4 }))
      ]).then(([rawSessions, goalData]) => {
        const effectiveRaw = (Array.isArray(rawSessions) && rawSessions.length > 0)
          ? rawSessions
          : (Array.isArray(cachedWatch) ? cachedWatch : []);
        const sessions = (typeof mergeContinuousSessions === 'function')
          ? mergeContinuousSessions(effectiveRaw)
          : (Array.isArray(effectiveRaw) ? effectiveRaw : []);
        if (temporalRing) temporalRing.innerHTML = ''; 
        if (goalRing) goalRing.innerHTML = '';
        const dailyGoal = (goalData && goalData.goal) || 4;
        let totalStudyH = 0, totalBreakM = 0, totalRestH = 0;
        const getArc = (sVal, dVal, tVal, outR, innR) => {
          if (tVal <= 0 || dVal <= 0) return '';
          // Avoid 360-degree SVG degenerate arc where start == end point produces 0 length
          const clampedD = Math.min(dVal, tVal * 0.9999);
          const sA = (sVal / tVal) * 360 - 90;
          const eA = ((sVal + clampedD) / tVal) * 360 - 90;
          const sR = (sA * Math.PI) / 180, eR = (eA * Math.PI) / 180;
          const large = (clampedD / tVal) > 0.5 ? 1 : 0;
          return `M ${150+outR*Math.cos(sR)} ${150+outR*Math.sin(sR)} A ${outR} ${outR} 0 ${large} 1 ${150+outR*Math.cos(eR)} ${150+outR*Math.sin(eR)} L ${150+innR*Math.cos(eR)} ${150+innR*Math.sin(eR)} A ${innR} ${innR} 0 ${large} 0 ${150+innR*Math.cos(sR)} ${150+innR*Math.sin(sR)} Z`;
        };
        if (Array.isArray(sessions) && sessions.length > 0) {
          sessions.sort((a, b) => a.start - b.start);
          let cumulativeHrs = 0;
          sessions.forEach((sess, idx) => {
            totalStudyH += sess.hrs;
            const sessionColor = colors[idx % colors.length];

            // 1. 24-Hour Temporal Ring (handle crossing midnight if start + hrs > 24)
            if (sess.start + sess.hrs > 24) {
              const beforeMidnight = 24 - sess.start;
              const afterMidnight = (sess.start + sess.hrs) - 24;
              if (beforeMidnight > 0) {
                const tPath1 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                tPath1.setAttribute('d', getArc(sess.start, beforeMidnight, 24, 140, 105.5));
                tPath1.setAttribute('fill', sessionColor);
                tPath1.setAttribute('stroke', 'white');
                tPath1.setAttribute('stroke-width', '0.5');
                if (temporalRing) temporalRing.appendChild(tPath1);
              }
              if (afterMidnight > 0) {
                const tPath2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                tPath2.setAttribute('d', getArc(0, afterMidnight, 24, 140, 105.5));
                tPath2.setAttribute('fill', sessionColor);
                tPath2.setAttribute('stroke', 'white');
                tPath2.setAttribute('stroke-width', '0.5');
                if (temporalRing) temporalRing.appendChild(tPath2);
              }
            } else {
              const tPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
              tPath.setAttribute('d', getArc(sess.start, sess.hrs, 24, 140, 105.5));
              tPath.setAttribute('fill', sessionColor);
              tPath.setAttribute('stroke', 'white');
              tPath.setAttribute('stroke-width', '0.5');
              if (temporalRing) temporalRing.appendChild(tPath);
            }

            // 2. Goal Ring: Draw arc portion up to dailyGoal without wrapping past 360 degrees
            if (cumulativeHrs < dailyGoal) {
              const sliceHrs = Math.min(sess.hrs, dailyGoal - cumulativeHrs);
              if (sliceHrs > 0) {
                const gPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                gPath.setAttribute('d', getArc(cumulativeHrs, sliceHrs, dailyGoal, 104.5, 70));
                gPath.setAttribute('fill', sessionColor);
                gPath.setAttribute('stroke', 'white');
                gPath.setAttribute('stroke-width', '0.5');
                if (goalRing) goalRing.appendChild(gPath);
              }
            }
            cumulativeHrs += sess.hrs;

            if (idx < sessions.length - 1) {
              let gap = sessions[idx+1].start - (sess.start + sess.hrs);
              if (gap > 0) { if (gap >= 6) totalRestH += gap; else totalBreakM += (gap * 60); }
            }
          });
          let firstGap = sessions[0].start; 
          let lastGap = 24 - (sessions[sessions.length-1].start + sessions[sessions.length-1].hrs);
          [firstGap, lastGap].forEach(gap => {
            if (gap > 0) { if (gap >= 6) totalRestH += gap; else totalBreakM += (gap * 60); }
          });
        }
        const percent = Math.round((totalStudyH / dailyGoal) * 100);
        const totalEl = document.getElementById('masterTotalHours');
        if (totalEl) totalEl.textContent = formatHours(totalStudyH);
        const percentEl = document.getElementById('masterGoalPercent');
        if (percentEl) percentEl.textContent = percent + '%';
        const breakEl = document.getElementById('masterBreak');
        if (breakEl) breakEl.textContent = Math.round(totalBreakM) + 'm';
        const restEl = document.getElementById('masterRest');
        if (restEl) restEl.textContent = formatHours(totalRestH);
      }).catch(e => console.warn("Chronometer Update fallback:", e));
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
