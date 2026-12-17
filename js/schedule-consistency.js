// ============= SCHEDULE, STUDY ACTUAL, WEEKLY TIMELINE & CONSISTENCY CARDS =============

    function setDefaultEndTime() {
      const now = new Date();
      const endTime = new Date(now.getTime() + 8 * 60 * 60 * 1000);
      const hours = String(endTime.getHours()).padStart(2, '0');
      const minutes = String(endTime.getMinutes()).padStart(2, '0');
      document.getElementById('endTimeInput').value = `${hours}:${minutes}`;
      generateSchedule();
    }

    function recommendSessions(hoursRemaining) {
      let sessionCount, studyDuration, breakDuration;
      if (hoursRemaining < 1) { sessionCount = 1; studyDuration = hoursRemaining; breakDuration = 0; } 
      else if (hoursRemaining < 2) { sessionCount = 2; studyDuration = hoursRemaining / 2; breakDuration = 0.25; } 
      else if (hoursRemaining < 4) { sessionCount = 3; studyDuration = hoursRemaining / 3; breakDuration = (hoursRemaining < 3) ? 0.25 : 0.33; } 
      else if (hoursRemaining < 6) { sessionCount = 4; studyDuration = hoursRemaining / 4; breakDuration = 0.33; } 
      else { sessionCount = 5; studyDuration = hoursRemaining / 5; breakDuration = 0.42; }
      return { sessionCount, studyDuration, breakDuration };
    }

    function formatStudyLedgerDuration(decimalHours) {
      const totalMins = Math.max(0, Math.round((Number(decimalHours) || 0) * 60));
      const h = Math.floor(totalMins / 60);
      const m = totalMins % 60;
      if (h > 0 && m > 0) return `${h}h ${m}m`;
      if (h > 0) return `${h}h`;
      return `${m}m`;
    }

    function formatClockDate(dateObj) {
      const h = String(dateObj.getHours()).padStart(2, '0');
      const m = String(dateObj.getMinutes()).padStart(2, '0');
      return `${h}:${m}`;
    }

    function formatDecimalClock(decimalHour) {
      const rawMins = Math.round((Number(decimalHour) || 0) * 60);
      const wrappedMins = ((rawMins % 1440) + 1440) % 1440;
      const h = Math.floor(wrappedMins / 60);
      const m = wrappedMins % 60;
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }

    function generateSchedule() {
      const endTimeInput = document.getElementById('endTimeInput').value;
      if (!endTimeInput) {
        document.getElementById('scheduleContainer').innerHTML = '<div class="study-ledger-empty">Set an end time to generate schedule</div>';
        return;
      }
      fetchBackendJson('action=getGoalData').then(data => {
        const inputGoal = parseFloat(document.getElementById('goalInput')?.value);
        const dailyGoal = (data && Number(data.goal) > 0) ? Number(data.goal) : ((inputGoal > 0) ? inputGoal : 4);
        const currentStudied = Math.max(0, Number(data && data.current) || 0);
        const hoursRemaining = Math.max(0, dailyGoal - currentStudied);
        const now = new Date();
        const [endHour, endMin] = endTimeInput.split(':').map(Number);
        let endTime = new Date(now);
        endTime.setHours(endHour, endMin, 0);
        if (endTime < now) endTime.setDate(endTime.getDate() + 1);
        const timeAvailableMs = endTime - now;
        const timeAvailableHours = timeAvailableMs / (1000 * 60 * 60);
        const recommendation = recommendSessions(hoursRemaining);
        let { sessionCount, studyDuration } = recommendation;
        let breakDuration = recommendation.breakDuration;
        if (hoursRemaining <= 0.01) {
          sessionCount = 0;
          studyDuration = 0;
          breakDuration = 0;
        }
        const totalTimeWithBreaks = sessionCount > 0
          ? (studyDuration * sessionCount) + (breakDuration * (sessionCount - 1))
          : 0;
        const totalTimeWithoutBreaks = studyDuration * sessionCount;
        let isFeasible = true, breaksRemoved = false, finalEndTime = new Date(endTime);
        if (sessionCount > 0 && totalTimeWithBreaks > timeAvailableHours) {
          if (totalTimeWithoutBreaks <= timeAvailableHours) { breakDuration = 0; breaksRemoved = true; } 
          else {
            const additionalTimeNeeded = totalTimeWithoutBreaks - timeAvailableHours;
            finalEndTime = new Date(endTime.getTime() + (additionalTimeNeeded * 60 * 60 * 1000));
            breakDuration = 0; breaksRemoved = true;
          }
        }
        const schedule = [];
        let currentTime = new Date(now);
        for (let i = 0; i < sessionCount; i++) {
          schedule.push({ type: 'study', start: new Date(currentTime), duration: studyDuration, label: `Study ${i + 1}` });
          const studyMins = Math.round(studyDuration * 60);
          currentTime = new Date(currentTime.getTime() + studyMins * 60 * 1000);
          if (i < sessionCount - 1 && breakDuration > 0) {
            schedule.push({ type: 'break', start: new Date(currentTime), duration: breakDuration, label: `Break` });
            const breakMins = Math.round(breakDuration * 60);
            currentTime = new Date(currentTime.getTime() + breakMins * 60 * 1000);
          }
        }
        const scheduleEndsAt = new Date(currentTime);
        const bufferMs = finalEndTime - scheduleEndsAt;
        const bufferMinutes = Math.round(bufferMs / (1000 * 60));
        const isTight = bufferMinutes < 30;
        const endTimeExtended = finalEndTime > endTime;
        renderSchedule(schedule, hoursRemaining, sessionCount, studyDuration, breakDuration, isFeasible, isTight, bufferMinutes, now, finalEndTime, breaksRemoved, endTimeExtended, dailyGoal, currentStudied);
      }).catch(() => {
        document.getElementById('scheduleContainer').innerHTML = '<div class="study-ledger-empty is-error">Error loading goal data</div>';
      });
    }

    function renderSchedule(schedule, hoursRemaining, sessionCount, studyDuration, breakDuration, isFeasible, isTight, bufferMinutes, startTime, endTime, breaksRemoved, endTimeExtended, dailyGoalArg, currentStudiedArg) {
      const inputGoal = parseFloat(document.getElementById('goalInput')?.value);
      const dailyGoal = (Number(dailyGoalArg) > 0) ? Number(dailyGoalArg) : ((inputGoal > 0) ? inputGoal : 4);
      const currentStudied = Math.max(0, Number(currentStudiedArg) || Math.max(0, dailyGoal - hoursRemaining));
      const pctComplete = Math.max(0, Math.min(100, Math.round((currentStudied / dailyGoal) * 100)));
      const goalMet = hoursRemaining <= 0.01;

      let cursorMs = new Date(startTime).getTime();
      let rowsHtml = '';
      let sessionNum = 1;
      let i = 0;

      while (i < schedule.length) {
        const item = schedule[i];
        if (item.type === 'study') {
          const studyMins = Math.max(0, Math.round((item.duration || 0) * 60));
          const blockStart = new Date(cursorMs);
          const blockEnd = new Date(cursorMs + studyMins * 60 * 1000);
          const studyDurationStr = formatStudyLedgerDuration(item.duration);
          const startStr = formatClockDate(blockStart);
          const endStr = formatClockDate(blockEnd);

          rowsHtml += `
            <div class="ledger-row ledger-row-study schedule-row" style="--stagger-i:${Math.min(sessionNum - 1, 10)};">
              <div class="ledger-time-col">${startStr} <span class="ledger-time-sep">&ndash;</span> ${endStr}</div>
              <div class="ledger-rail-col" aria-hidden="true"><span class="ledger-node is-study"></span></div>
              <div class="ledger-block-col">
                <span class="ledger-block-title">Study ${sessionNum}</span>
                <span class="ledger-block-duration">${studyDurationStr}</span>
              </div>
            </div>`;

          cursorMs = blockEnd.getTime();

          if (i + 1 < schedule.length && schedule[i + 1].type === 'break') {
            const breakItem = schedule[i + 1];
            const breakMins = Math.max(0, Math.round((breakItem.duration || 0) * 60));
            const breakStart = new Date(cursorMs);
            const breakEnd = new Date(cursorMs + breakMins * 60 * 1000);
            const breakDurationStr = formatStudyLedgerDuration(breakItem.duration);
            rowsHtml += `
              <div class="ledger-row ledger-row-break schedule-row" style="--stagger-i:${Math.min(sessionNum - 1, 10)};">
                <div class="ledger-time-col">${formatClockDate(breakStart)} <span class="ledger-time-sep">&ndash;</span> ${formatClockDate(breakEnd)}</div>
                <div class="ledger-rail-col" aria-hidden="true"><span class="ledger-node is-break"></span></div>
                <div class="ledger-block-col">
                  <span class="ledger-block-title">Break</span>
                  <span class="ledger-block-duration">${breakDurationStr}</span>
                </div>
              </div>`;
            cursorMs = breakEnd.getTime();
            i += 2;
          } else {
            i++;
          }
          sessionNum++;
        } else {
          i++;
        }
      }

      const estimatedFinishStr = formatClockDate(new Date(cursorMs));
      const metaRight = goalMet
        ? `${pctComplete}% complete`
        : `${sessionCount} ${sessionCount === 1 ? 'session' : 'sessions'} &middot; Ends ${estimatedFinishStr}`;

      let html = `
        <div class="study-ledger-summary">
          <div class="study-ledger-summary-top">
            <div class="study-ledger-goal-readout">
              ${goalMet
                ? `<span class="study-ledger-big is-success">Goal met</span><span class="study-ledger-sub">${currentStudied.toFixed(1)}h / ${dailyGoal.toFixed(1)}h</span>`
                : `<span class="study-ledger-big">${hoursRemaining.toFixed(1)}h</span><span class="study-ledger-sub">left of ${dailyGoal.toFixed(1)}h goal</span>`
              }
            </div>
            <div class="study-ledger-meta">${metaRight}</div>
          </div>
          <div class="schedule-goal-track" role="progressbar" aria-valuenow="${pctComplete}" aria-valuemin="0" aria-valuemax="100">
            <div class="schedule-goal-fill${goalMet ? ' is-complete' : ''}" style="width: ${pctComplete}%;"></div>
          </div>
        </div>`;

      if (breaksRemoved && !endTimeExtended) {
        html += `<div class="schedule-notice is-warning"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg><span>Breaks removed to finish before your end time</span></div>`;
      }
      if (endTimeExtended) {
        html += `<div class="schedule-notice is-danger"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg><span>Goal requires until ${formatClockDate(endTime)} even with 0 breaks</span></div>`;
      }

      if (goalMet) {
        html += `<div class="schedule-goal-done">Daily target completed &mdash; extra sessions today count as bonus focus.</div>`;
      } else {
        html += `<div class="ledger-timeline">${rowsHtml}</div>`;
      }

      let statusClass = 'is-good';
      let statusIcon = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
      let statusText = `Achievable &middot; ${bufferMinutes}m buffer`;
      if (goalMet) {
        statusClass = 'is-good';
        statusText = 'Target reached for today';
      } else if (!isFeasible) {
        statusClass = 'is-bad';
        statusIcon = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
        statusText = 'Not achievable in time';
      } else if (isTight) {
        statusClass = 'is-warning';
        statusIcon = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
        statusText = `Tight schedule &middot; ${bufferMinutes}m buffer`;
      }

      html += `
        <div class="schedule-status-footer">
          <span class="schedule-status-text ${statusClass}">${statusIcon}<span>${statusText}</span></span>
          <span class="schedule-status-caption">Ultradian cycles</span>
        </div>`;

      document.getElementById('scheduleContainer').innerHTML = html;
    }

    function renderActualStudySessionsCards(dayGroups) {
      const container = document.getElementById('actualContainer');
      if (!container) return;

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
      container.classList.add('sideways-scroll-strip', 'actual-days-strip');

      const dayStats = [];
      let panelsHtml = '';

      days.forEach((day, dayIdx) => {
        const sessions = (typeof mergeContinuousSessions === 'function')
          ? mergeContinuousSessions(day.sessions || [])
          : (Array.isArray(day.sessions) ? day.sessions : []);

        const isShadowMode = (!sessions || sessions.length === 0);
        const sessionsToUse = isShadowMode ? getShadowSessionsForDay() : [...sessions];
        sessionsToUse.sort((a, b) => a.start - b.start);

        let totalHours = 0, totalBreakMinutes = 0;
        const dayTitle = day.isToday
          ? `Today &middot; ${day.displayDate}`
          : `${day.displayDate}${day.dayOfWeek ? ' &middot; ' + day.dayOfWeek : ''}`;

        const countMeta = isShadowMode
          ? 'Preview'
          : `${sessionsToUse.length} ${sessionsToUse.length === 1 ? 'session' : 'sessions'}`;
        const pageMeta = days.length > 1 ? ` &middot; ${dayIdx + 1}/${days.length}` : '';

        let rowsHtml = `<div class="actual-day-panel" data-day-idx="${dayIdx}">`;
        rowsHtml += `
          <div class="actual-day-header">
            <span class="actual-day-title">${dayTitle}</span>
            <span class="actual-day-meta">${countMeta}${pageMeta}</span>
          </div>`;

        if (isShadowMode) {
          rowsHtml += `<div class="actual-preview-banner">Sample preview &mdash; log a session to replace with today&rsquo;s timeline</div>`;
        }

        rowsHtml += `<div class="ledger-timeline${isShadowMode ? ' is-shadow-timeline' : ''}">`;

        sessionsToUse.forEach((sess, idx) => {
          totalHours += sess.hrs;
          const startStr = formatDecimalClock(sess.start);
          const endStr = formatDecimalClock(sess.start + sess.hrs);
          const durationStr = formatStudyLedgerDuration(sess.hrs);
          const sessionTitle = isShadowMode ? `Sample ${idx + 1}` : `Session ${idx + 1}`;

          rowsHtml += `
            <div class="ledger-row ledger-row-study actual-session-row${isShadowMode ? ' is-shadow' : ''}" style="--stagger-i:${Math.min(idx, 10)};">
              <div class="ledger-time-col">${startStr} <span class="ledger-time-sep">&ndash;</span> ${endStr}</div>
              <div class="ledger-rail-col" aria-hidden="true"><span class="ledger-node is-study"></span></div>
              <div class="ledger-block-col">
                <span class="ledger-block-title">${sessionTitle}</span>
                <span class="ledger-block-duration">${durationStr}</span>
              </div>
            </div>`;

          if (idx < sessionsToUse.length - 1) {
            const gap = sessionsToUse[idx + 1].start - (sess.start + sess.hrs);
            if (gap > 0 && gap < 6) {
              const gapMinutes = gap * 60;
              const breakMin = Math.round(gapMinutes);
              if (breakMin > 0) {
                totalBreakMinutes += gapMinutes;
                const nextStartStr = formatDecimalClock(sessionsToUse[idx + 1].start);
                rowsHtml += `
                  <div class="ledger-row ledger-row-break actual-session-row${isShadowMode ? ' is-shadow' : ''}" style="--stagger-i:${Math.min(idx, 10)};">
                    <div class="ledger-time-col">${endStr} <span class="ledger-time-sep">&ndash;</span> ${nextStartStr}</div>
                    <div class="ledger-rail-col" aria-hidden="true"><span class="ledger-node is-break"></span></div>
                    <div class="ledger-block-col">
                      <span class="ledger-block-title">Break</span>
                      <span class="ledger-block-duration">${breakMin}m</span>
                    </div>
                  </div>`;
              }
            }
          }
        });
        rowsHtml += '</div></div>';
        panelsHtml += rowsHtml;

        dayStats.push({
          totalLabel: formatHours(totalHours),
          countLabel: String(sessionsToUse.length),
          breakLabel: Math.round(totalBreakMinutes) + 'm'
        });
      });

      container.innerHTML = panelsHtml;

      const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
      container.scrollLeft = Math.min(prevScrollLeft, maxScroll);

      const updateFooterStatsForScroll = () => {
        const panelW = Math.max(1, container.clientWidth);
        const idx = Math.max(0, Math.min(dayStats.length - 1, Math.round((container.scrollLeft || 0) / panelW)));
        const stats = dayStats[idx];
        if (!stats) return;
        const totalEl = document.getElementById('actualTotalHours');
        const countEl = document.getElementById('actualSessionCount');
        const breakEl = document.getElementById('actualBreakTime');
        if (totalEl) totalEl.innerText = stats.totalLabel;
        if (countEl) countEl.innerText = stats.countLabel;
        if (breakEl) breakEl.innerText = stats.breakLabel;
      };

      if (typeof bindCardSidewaysScroll === 'function') {
        bindCardSidewaysScroll(container, updateFooterStatsForScroll);
      }

      updateFooterStatsForScroll();
    }

    function renderActualStudySessionsList(rawSessions) {
      if (typeof buildMultiDaySessionHistory === 'function') {
        renderActualStudySessionsCards(buildMultiDaySessionHistory(rawSessions, null, null));
      } else {
        renderActualStudySessionsCards([{
          dateKey: 'today',
          displayDate: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
          dayOfWeek: new Date().toLocaleDateString('en-US', { weekday: 'short' }),
          isToday: true,
          sessions: Array.isArray(rawSessions) ? rawSessions : []
        }]);
      }
    }

    async function loadActualStudySessions() {
      const cachedWatch = (typeof getFromIndexedDB === 'function')
        ? await getFromIndexedDB('watchData').catch(() => null)
        : null;
      const cachedDaily = (typeof getFromIndexedDB === 'function')
        ? await getFromIndexedDB('dailyData').catch(() => null)
        : null;

      if ((Array.isArray(cachedWatch) && cachedWatch.length > 0) || (Array.isArray(cachedDaily) && cachedDaily.length > 1)) {
        if (typeof buildMultiDaySessionHistory === 'function') {
          renderActualStudySessionsCards(buildMultiDaySessionHistory(cachedWatch || [], null, cachedDaily || []));
        } else {
          renderActualStudySessionsList(cachedWatch || []);
        }
      }

      fetchBackendJson('action=getWatchData').then(async rawSessions => {
        if (Array.isArray(rawSessions) && typeof saveToIndexedDB === 'function') {
          saveToIndexedDB('watchData', rawSessions);
        }
        if (typeof fetchMultiDaySessionHistory === 'function') {
          const dayGroups = await fetchMultiDaySessionHistory(rawSessions, cachedDaily);
          renderActualStudySessionsCards(dayGroups);
        } else {
          renderActualStudySessionsList(rawSessions);
        }
      }).catch(() => {
        if (typeof buildMultiDaySessionHistory === 'function') {
          renderActualStudySessionsCards(buildMultiDaySessionHistory(Array.isArray(cachedWatch) ? cachedWatch : [], null, cachedDaily || []));
        } else if (!Array.isArray(cachedWatch) || cachedWatch.length === 0) {
          renderActualStudySessionsList([]);
        }
      });
    }

    async function loadPlannerWithCache() {
      const cachedData = await getFromIndexedDB('plannerData');
      if (cachedData) { displayPlannerTable(cachedData); }
      fetchBackendJson('action=getPlannerData').then(newData => {
        if (Array.isArray(newData)) saveToIndexedDB('plannerData', newData);
        displayPlannerTable(newData);
      }).catch(() => {
        const el = document.getElementById('gridWrapper');
        if (!cachedData && el) el.innerHTML = `<div style="text-align: center; padding: 20px; color: var(--danger);">Error loading planner</div>`;
      });
    }

    function displayPlannerTable(data) {
      const gridEl = document.getElementById('gridWrapper');
      if (!gridEl) return;
      if (!Array.isArray(data) || data.length === 0) {
        gridEl.innerHTML = '<div class="study-ledger-empty">No schedule data</div>';
        return;
      }
      const rowMap = new Map();
      for (let i = 1; i < data.length; i++) {
        if (data[i] && data[i][0]) rowMap.set(data[i][0], data[i]);
      }
      const now = new Date();
      const last7CalendarDays = [];
      for (let d = 6; d >= 0; d--) {
        const dt = new Date(now);
        dt.setDate(now.getDate() - d);
        last7CalendarDays.push(dt);
      }
      const tableData = last7CalendarDays.map(dt => {
        const dateStr = dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
        const dayOfWeek = dt.toLocaleDateString('en-US', { weekday: 'short' });
        const row = rowMap.get(dateStr);
        let sessionCount = 0, totalStudyHours = 0;
        if (row) {
          for (let j = 1; j < row.length; j += 3) {
            const hours = row[j];
            if (typeof hours === 'number' && hours > 0) { sessionCount++; totalStudyHours += hours; }
          }
        }
        return { dayOfWeek, dateStr, sessionCount, totalStudyHours };
      });
      const weeklyTotals = {
        totalSessions: tableData.reduce((sum, d) => sum + d.sessionCount, 0),
        totalStudyHours: tableData.reduce((sum, d) => sum + d.totalStudyHours, 0)
      };

      let html = `<div class="weekly-table-shell"><table class="weekly-timeline-table">
        <thead>
          <tr>
            <th class="is-left">Day</th>
            <th class="is-center">Sessions</th>
            <th class="is-center">Study Time</th>
            <th class="is-right">Efficiency</th>
          </tr>
        </thead>
        <tbody>`;

      tableData.forEach((day, idx) => {
        const efficiency = Math.round((day.totalStudyHours / 12) * 100);
        const effTone = efficiency > 80 ? 'var(--success)' : efficiency > 50 ? 'var(--warning)' : efficiency > 0 ? 'var(--primary)' : 'var(--text-tertiary)';
        const isTodayRow = idx === 6;
        html += `<tr class="weekly-timeline-row${isTodayRow ? ' is-today' : ''}" style="--stagger-i:${Math.min(idx, 10)};">
          <td class="is-left weekly-cell-day"><span class="weekly-day-name">${day.dayOfWeek}</span> <span class="weekly-day-date">${day.dateStr}</span></td>
          <td class="is-center weekly-cell-sess">${day.sessionCount}</td>
          <td class="is-center weekly-cell-time">${formatStudyLedgerDuration(day.totalStudyHours)}</td>
          <td class="is-right">
            <div class="weekly-eff-wrap">
              <div class="weekly-eff-track"><div class="weekly-eff-fill" style="width:${Math.min(100, efficiency)}%; background:${effTone};"></div></div>
              <span class="weekly-eff-pct">${efficiency}%</span>
            </div>
          </td>
        </tr>`;
      });

      const weeklyEfficiency = Math.round((weeklyTotals.totalStudyHours / (12 * 7)) * 100);
      html += `<tr class="weekly-summary-row">
        <td class="is-left">7-Day Total</td>
        <td class="is-center">${weeklyTotals.totalSessions}</td>
        <td class="is-center">${weeklyTotals.totalStudyHours.toFixed(1)}h</td>
        <td class="is-right">
          <div class="weekly-eff-wrap">
            <div class="weekly-eff-track is-summary"><div class="weekly-eff-fill is-summary" style="width:${Math.min(100, weeklyEfficiency)}%;"></div></div>
            <span class="weekly-eff-pct">${weeklyEfficiency}%</span>
          </div>
        </td>
      </tr></tbody></table></div>`;

      const peakDay = tableData.reduce((max, d) => d.totalStudyHours > max.totalStudyHours ? d : max).dayOfWeek;
      const activePct = Math.round((tableData.filter(d => d.sessionCount > 0).length / 7) * 100);
      html += `<div class="weekly-kpi-footer">
        <div class="weekly-kpi-stat"><span class="weekly-kpi-val is-primary">${formatStudyLedgerDuration(weeklyTotals.totalStudyHours / 7)}</span><span class="weekly-kpi-lbl">Avg/Day</span></div>
        <div class="weekly-kpi-stat"><span class="weekly-kpi-val is-success">${peakDay}</span><span class="weekly-kpi-lbl">Peak</span></div>
        <div class="weekly-kpi-stat"><span class="weekly-kpi-val is-primary">${(weeklyTotals.totalSessions / 7).toFixed(1)}</span><span class="weekly-kpi-lbl">Avg Sess</span></div>
        <div class="weekly-kpi-stat"><span class="weekly-kpi-val is-warning">${activePct}%</span><span class="weekly-kpi-lbl">Active</span></div>
      </div>`;

      gridEl.innerHTML = html;
    }

var calendarStats = {};

function getDayHoursFromStats(dateObj) {
  const y = dateObj.getFullYear();
  const m = (dateObj.getMonth() + 1).toString().padStart(2, '0');
  const d = dateObj.getDate().toString().padStart(2, '0');
  const fullKey = `${y}-${m}-${d}`;
  const legacyKey = dateObj.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
  if (calendarStats[fullKey] !== undefined) return calendarStats[fullKey];
  if (calendarStats[legacyKey] !== undefined) return calendarStats[legacyKey];
  return 0;
}

function applyCalendarDailyRows(allData) {
  calendarStats = {};
  const now = new Date();
  const currentYear = now.getFullYear();
  const years = new Set([currentYear]);

  if (Array.isArray(allData) && allData.length > 1) {
    for (let i = 1; i < allData.length; i++) {
      const row = allData[i];
      const rawDateStr = row && row[0];
      if (!rawDateStr) continue;

      const parsedDate = parseSessionDate(rawDateStr);
      const parsedYear = parsedDate.getFullYear();
      if (!isNaN(parsedYear)) years.add(parsedYear);

      let dailyTotal = 0;
      for (let j = 1; j < row.length; j += 3) {
        if (typeof row[j] === 'number') dailyTotal += row[j];
      }

      const y = parsedDate.getFullYear();
      const m = (parsedDate.getMonth() + 1).toString().padStart(2, '0');
      const d = parsedDate.getDate().toString().padStart(2, '0');
      const fullKey = `${y}-${m}-${d}`;
      calendarStats[fullKey] = dailyTotal;
      calendarStats[rawDateStr] = dailyTotal;
    }
  } else {
    try {
      const forestHistory = (typeof safeGetJsonStorage === 'function')
        ? safeGetJsonStorage('nepalForestHistory', [], Array.isArray)
        : (JSON.parse(localStorage.getItem('nepalForestHistory') || '[]') || []);
      if (Array.isArray(forestHistory)) {
        forestHistory.forEach(item => {
          if (!item || !item.timestamp) return;
          const d = new Date(item.timestamp);
          if (isNaN(d.getTime())) return;
          years.add(d.getFullYear());
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          const hrs = (Number(item.minutes) || 25) / 60;
          calendarStats[key] = (calendarStats[key] || 0) + hrs;
        });
      }
    } catch (e) {}
  }

  // Populate year dropdown dynamically with current and recorded years
  const yearSelect = document.getElementById('yearSelect');
  if (yearSelect) {
    yearSelect.innerHTML = '';
    Array.from(years).sort().reverse().forEach(year => {
      const option = document.createElement('option');
      option.value = year;
      option.textContent = year;
      yearSelect.appendChild(option);
    });
    yearSelect.value = currentYear;
  }

  const monthSelect = document.getElementById('monthSelect');
  if (monthSelect) {
    monthSelect.value = now.getMonth();
  }

  updateCalendar();
}

async function loadCalendarData() {
  let cachedDaily = null;
  try {
    if (typeof getFromIndexedDB === 'function') {
      cachedDaily = await getFromIndexedDB('dailyData');
      if (Array.isArray(cachedDaily) && cachedDaily.length > 1) {
        applyCalendarDailyRows(cachedDaily);
      }
    }
    const allData = await fetchBackendJson('view=Daily');
    if (Array.isArray(allData) && allData.length > 1) {
      if (typeof saveToIndexedDB === 'function') saveToIndexedDB('dailyData', allData);
      applyCalendarDailyRows(allData);
    } else if (!cachedDaily) {
      applyCalendarDailyRows([]);
    }
  } catch (error) {
    console.warn('Calendar refresh fallback:', error && error.message ? error.message : error);
    if (!cachedDaily) {
      applyCalendarDailyRows([]);
    }
  }
}

function updateCalendar() {
  const monthSelect = document.getElementById('monthSelect');
  const yearSelect = document.getElementById('yearSelect');
  if (!monthSelect || !yearSelect) return;

  const month = parseInt(monthSelect.value, 10);
  const year = parseInt(yearSelect.value, 10);

  const container = document.getElementById('calendarContainer');
  if (!container) return;
  container.innerHTML = '';

  // Add day headers
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  dayNames.forEach(day => {
    const header = document.createElement('div');
    header.className = 'calendar-header';
    header.innerText = day;
    container.appendChild(header);
  });

  // Get first day of month and number of days
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const numWeeks = Math.max(4, Math.ceil((firstDay + daysInMonth) / 7));
  container.style.setProperty('--cal-weeks', String(numWeeks));

  // Add empty cells for days before month starts
  for (let i = 0; i < firstDay; i++) {
    const emptyCell = document.createElement('div');
    emptyCell.className = 'calendar-day empty';
    container.appendChild(emptyCell);
  }

  // Add day cells
  const now = new Date();
  const isCurrentMonthAndYear = (now.getFullYear() === year && now.getMonth() === month);
  const currentDayNum = now.getDate();

  let totalHours = 0, daysWithData = 0;
  let longestStreak = 0, tempStreak = 0;

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, month, day);
    const yStr = year.toString();
    const mStr = (month + 1).toString().padStart(2, '0');
    const dStr = day.toString().padStart(2, '0');
    const fullKey = `${yStr}-${mStr}-${dStr}`;
    const legacyKey = d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
    const h = calendarStats[fullKey] !== undefined ? calendarStats[fullKey] : (calendarStats[legacyKey] || 0);

    let lvl = h > 5 ? 4 : h > 3 ? 3 : h > 1 ? 2 : h > 0 ? 1 : 0;

    const totalMins = Math.max(0, Math.round(h * 60));
    const hours = Math.floor(totalMins / 60);
    const minutes = totalMins % 60;
    let timeStr = '';
    if (totalMins > 0) {
      timeStr = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
    }

    const cell = document.createElement('div');
    cell.className = `calendar-day lvl-${lvl}`;
    const isFutureDay = (year > now.getFullYear())
      || (year === now.getFullYear() && month > now.getMonth())
      || (isCurrentMonthAndYear && day > currentDayNum);
    if (isFutureDay && h <= 0) {
      cell.classList.add('is-future');
    }
    if (isCurrentMonthAndYear && day === currentDayNum) {
      cell.classList.add('today');
    }
    cell.innerHTML = `<div class="calendar-day-number">${day}</div><div class="calendar-day-hours">${timeStr}</div>`;
    cell.title = `${legacyKey}: ${totalMins > 0 ? (hours > 0 ? hours + 'h ' + minutes + 'm' : minutes + 'm') : '0h'}`;

    if (h > 0) {
      totalHours += h;
      daysWithData++;
    }

    // Longest streak tracks all days that have already occurred
    const hasDayOccurred = !isCurrentMonthAndYear || (day <= currentDayNum);
    if (hasDayOccurred) {
      if (h > 0) {
        tempStreak++;
        if (tempStreak > longestStreak) longestStreak = tempStreak;
      } else {
        tempStreak = 0;
      }
    }

    container.appendChild(cell);
  }

  // Calculate current streak accurately backwards from today
  let currentStreak = 0;
  const walkDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayHours = getDayHoursFromStats(walkDate);

  if (todayHours > 0) {
    currentStreak = 1;
    walkDate.setDate(walkDate.getDate() - 1);
    while (getDayHoursFromStats(walkDate) > 0) {
      currentStreak++;
      walkDate.setDate(walkDate.getDate() - 1);
    }
  } else {
    // If not studied yet today, check if yesterday was studied (streak is still alive today)
    walkDate.setDate(walkDate.getDate() - 1);
    while (getDayHoursFromStats(walkDate) > 0) {
      currentStreak++;
      walkDate.setDate(walkDate.getDate() - 1);
    }
  }

  // Update stats
  const avgDaily = daysWithData > 0 ? (totalHours / daysWithData).toFixed(1) : '0';
  const statAvg = document.getElementById('statAvg');
  const statStreak = document.getElementById('statStreak');
  const statLongest = document.getElementById('statLongest');
  if (statAvg) statAvg.innerText = avgDaily + 'h';
  if (statStreak) statStreak.innerText = currentStreak + 'd';
  if (statLongest) statLongest.innerText = longestStreak + 'd';
}
