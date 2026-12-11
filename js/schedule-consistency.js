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

    function generateSchedule() {
      const endTimeInput = document.getElementById('endTimeInput').value;
      if (!endTimeInput) {
        document.getElementById('scheduleContainer').innerHTML = '<div style="text-align: center; color: var(--text-tertiary); font-size: 12px; padding: 20px;">Set an end time to generate schedule</div>';
        return;
      }
      fetchBackendJson('action=getGoalData').then(data => {
        const dailyGoal = data.goal;
        const currentStudied = data.current;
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
        const totalTimeWithBreaks = (studyDuration * sessionCount) + (breakDuration * (sessionCount - 1));
        const totalTimeWithoutBreaks = studyDuration * sessionCount;
        let isFeasible = true, breaksRemoved = false, finalEndTime = new Date(endTime);
        if (totalTimeWithBreaks > timeAvailableHours) {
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
          currentTime.setHours(currentTime.getHours() + Math.floor(studyDuration));
          currentTime.setMinutes(currentTime.getMinutes() + Math.round((studyDuration % 1) * 60));
          if (i < sessionCount - 1 && breakDuration > 0) {
            schedule.push({ type: 'break', start: new Date(currentTime), duration: breakDuration, label: `Break` });
            currentTime.setHours(currentTime.getHours() + Math.floor(breakDuration));
            currentTime.setMinutes(currentTime.getMinutes() + Math.round((breakDuration % 1) * 60));
          }
        }
        const scheduleEndsAt = new Date(currentTime);
        const bufferMs = finalEndTime - scheduleEndsAt;
        const bufferMinutes = Math.round(bufferMs / (1000 * 60));
        const isTight = bufferMinutes < 30;
        const endTimeExtended = finalEndTime > endTime;
        renderSchedule(schedule, hoursRemaining, sessionCount, studyDuration, breakDuration, isFeasible, isTight, bufferMinutes, now, finalEndTime, breaksRemoved, endTimeExtended);
      }).catch(err => {
        document.getElementById('scheduleContainer').innerHTML = '<div style="text-align: center; color: var(--danger); font-size: 12px; padding: 20px;">Error loading goal data</div>';
      });
    }

    function renderSchedule(schedule, hoursRemaining, sessionCount, studyDuration, breakDuration, isFeasible, isTight, bufferMinutes, startTime, endTime, breaksRemoved, endTimeExtended) {
      let html = `<div class="schedule-info"><strong>${hoursRemaining.toFixed(1)}h</strong> remaining to meet your ${(parseFloat(document.getElementById('goalInput').value)).toFixed(1)}h goal<br><strong>Recommended:</strong> ${sessionCount} sessions</div>`;
      if (breaksRemoved && !endTimeExtended) {
        html += `<div style="background: var(--input-bg); border-left: 4px solid var(--warning); padding: 10px; border-radius: 6px; margin-bottom: 12px; font-size: 12px; color: var(--warning); display:flex; align-items:center; gap:6px;"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg> <span><strong>Breaks removed</strong> to fit goal within end time</span></div>`;
      }
      if (endTimeExtended) {
        html += `<div style="background: var(--input-bg); border-left: 4px solid var(--danger); padding: 10px; border-radius: 6px; margin-bottom: 12px; font-size: 12px; color: var(--danger); display:flex; align-items:center; gap:6px;"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg> <span><strong>End time extended</strong> — goal requires more time even with 0 breaks</span></div>`;
      }
      let currentTime = new Date(startTime);
      let sessionNum = 1, i = 0;
      while (i < schedule.length) {
        const item = schedule[i];
        if (item.type === 'study') {
          const studyHours = Math.floor(item.duration);
          const studyMinutes = Math.round((item.duration % 1) * 60);
          const studyDurationStr = studyHours > 0 ? `${studyHours}h ${studyMinutes}m` : `${studyMinutes}m`;
          const startStr = `${currentTime.getHours().toString().padStart(2, '0')}:${currentTime.getMinutes().toString().padStart(2, '0')}`;
          html += `<div class="schedule-row" style="--stagger-i:${Math.min(sessionNum - 1, 10)};">`;
          html += `<span style="font-weight: 600; color: var(--primary); min-width: 60px;">${startStr}</span>`;
          html += `<span class="schedule-block schedule-study">Study ${sessionNum}</span>`;
          html += `<span style="color: var(--text-secondary);">${studyDurationStr}</span>`;
          if (i + 1 < schedule.length && schedule[i + 1].type === 'break') {
            const breakItem = schedule[i + 1];
            const breakHours = Math.floor(breakItem.duration);
            const breakMinutes = Math.round((breakItem.duration % 1) * 60);
            const breakDurationStr = breakHours > 0 ? `${breakHours}h ${breakMinutes}m` : `${breakMinutes}m`;
            html += `<span style="color: var(--text-tertiary); margin: 0 4px;">→</span>`;
            html += `<span class="schedule-block schedule-break">Break</span>`;
            html += `<span style="color: var(--text-tertiary);">${breakDurationStr}</span>`;
            const breakEndTime = new Date(currentTime);
            breakEndTime.setHours(breakEndTime.getHours() + studyHours + breakHours);
            breakEndTime.setMinutes(breakEndTime.getMinutes() + studyMinutes + breakMinutes);
            currentTime = new Date(breakEndTime);
            i += 2;
          } else {
            const studyEndTime = new Date(currentTime);
            studyEndTime.setHours(studyEndTime.getHours() + studyHours);
            studyEndTime.setMinutes(studyEndTime.getMinutes() + studyMinutes);
            currentTime = new Date(studyEndTime);
            i++;
          }
          html += `</div>`;
          sessionNum++;
        } else { i++; }
      }
      if (isFeasible) {
        const badgeClass = isTight ? 'feasibility-warning' : 'feasibility-good';
        const badgeText = isTight ? `Tight schedule (${bufferMinutes}m buffer)` : `Achievable (${bufferMinutes}m buffer)`;
        html += `<div class="feasibility-badge ${badgeClass}">${badgeText}</div>`;
      } else {
        html += `<div class="feasibility-badge feasibility-bad" style="display:inline-flex;align-items:center;gap:6px;"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg> Not achievable in time</div>`;
      }
      html += `<p style="font-size: 11px; color: var(--text-tertiary); margin-top: 12px; text-align: center; display:flex; align-items:center; justify-content:center; gap:6px;"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:inline-block; vertical-align:middle;"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-7 7c0 2.5 1.5 4.5 3 6h8c1.5-1.5 3-3.5 3-6a7 7 0 0 0-7-7z"/></svg> Based on ultradian rhythm & focus cycles</p>`;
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
          ? `Today · ${day.displayDate}`
          : `${day.displayDate}${day.dayOfWeek ? ' · ' + day.dayOfWeek : ''}`;

        let rowsHtml = `<div class="actual-day-panel" data-day-idx="${dayIdx}">`;
        rowsHtml += `<div class="actual-day-header"><span>${dayTitle}</span><span>${isShadowMode ? 'Preview' : `${sessionsToUse.length} sess`}</span></div>`;
        rowsHtml += '<div style="font-size: 12px; line-height: 2;">';

        sessionsToUse.forEach((sess, idx) => {
          totalHours += sess.hrs;
          const startHour = Math.floor(sess.start);
          const startMin = Math.round((sess.start % 1) * 60);
          const startTime = `${startHour.toString().padStart(2, '0')}:${startMin.toString().padStart(2, '0')}`;
          const durationHours = Math.floor(sess.hrs);
          const durationMin = Math.round((sess.hrs % 1) * 60);
          const durationStr = durationHours > 0 ? `${durationHours}h ${durationMin}m` : `${durationMin}m`;
          const badgeLabel = isShadowMode ? 'Shadow' : 'Study';
          const badgeStyle = isShadowMode ? 'background: var(--text-tertiary); opacity: 0.85;' : 'background: var(--primary);';

          rowsHtml += `<div class="actual-session-row" style="--stagger-i:${Math.min(idx, 10)}; display: flex; align-items: center; gap: 8px; padding: 8px; background: var(--input-bg); border-radius: 6px; margin-bottom: 4px; ${isShadowMode ? 'border: 1px dashed var(--border-color);' : ''}">
            <span style="font-weight: 600; color: var(--primary); min-width: 50px;">${startTime}</span>
            <span style="${badgeStyle} color: white; padding: 4px 8px; border-radius: 4px; font-size: 10px; font-weight: 600;">${badgeLabel}</span>
            <span style="color: var(--text-secondary); min-width: 70px;">${durationStr}</span>`;
          if (idx < sessionsToUse.length - 1) {
            const gap = sessionsToUse[idx + 1].start - (sess.start + sess.hrs);
            if (gap > 0 && gap < 6) {
              const gapMinutes = gap * 60;
              const breakMin = Math.round(gapMinutes);
              if (breakMin > 0) {
                totalBreakMinutes += gapMinutes;
                rowsHtml += `<span style="color: var(--text-tertiary); margin: 0 4px;">→</span>
                  <span style="background: var(--warning); opacity: 0.75; color: white; padding: 4px 8px; border-radius: 4px; font-size: 10px; font-weight: 600;">Break</span>
                  <span style="color: var(--warning); font-weight: 600;">${breakMin}m</span>`;
              }
            }
          }
          rowsHtml += `</div>`;
        });
        rowsHtml += '</div></div>';
        panelsHtml += rowsHtml;

        dayStats.push({
          totalLabel: formatHours(totalHours) + (isShadowMode ? ' (Shadow)' : ''),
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
      if (!Array.isArray(data) || data.length === 0) {
        document.getElementById('gridWrapper').innerHTML = '<div style="text-align: center; padding: 20px; color: var(--text-tertiary); font-size: 11px;">No schedule data</div>';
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
      const weeklyTotals = { totalSessions: tableData.reduce((sum, d) => sum + d.sessionCount, 0), totalStudyHours: tableData.reduce((sum, d) => sum + d.totalStudyHours, 0) };
      let html = `<div style="overflow-x: auto; width: 100%;"><table style="width: 100%; border-collapse: collapse; font-size: 16px;"><thead><tr style="background: var(--input-bg); border-bottom: 1px solid var(--primary);"><th style="padding: 6px 8px; text-align: left; font-weight: 700; color: var(--text); font-size: 10px;">Day</th><th style="padding: 6px 8px; text-align: center; font-weight: 700; color: var(--text); font-size: 10px;">Sessions</th><th style="padding: 6px 8px; text-align: center; font-weight: 700; color: var(--text); font-size: 10px;">Study Time</th><th style="padding: 6px 8px; text-align: right; font-weight: 700; color: var(--text); font-size: 10px;">Efficiency</th></tr></thead><tbody>`;
      tableData.forEach((day, idx) => {
        const efficiency = Math.round((day.totalStudyHours / 16) * 100);
        const bgColor = idx >= 5 ? 'rgba(0,0,0,0.02)' : 'transparent';
        html += `<tr class="weekly-timeline-row" style="--stagger-i:${Math.min(idx, 10)}; background: ${bgColor}; border-bottom: 1px solid var(--border-color);"><td style="padding: 6px 8px; font-weight: 600; color: var(--primary); font-size: 10px;">${day.dayOfWeek} <span style="font-size: 9px; color: var(--text-tertiary);">${day.dateStr}</span></td><td style="padding: 6px 8px; text-align: center;"><span style="background: var(--primary); color: white; padding: 2px 4px; border-radius: 3px; font-weight: 600; font-size: 9px;">${day.sessionCount}</span></td><td style="padding: 6px 8px; text-align: center; font-weight: 700; color: var(--primary); font-size: 10px;">${formatHours(day.totalStudyHours)}</td><td style="padding: 6px 8px; text-align: right;"><div style="display: flex; align-items: center; justify-content: flex-end; gap: 4px;"><div style="width: 30px; height: 4px; background: var(--border-color); border-radius: 2px; overflow: hidden;"><div style="width: ${Math.min(100, efficiency)}%; height: 100%; background: ${efficiency > 80 ? 'var(--success)' : efficiency > 50 ? 'var(--warning)' : 'var(--danger)'}; transition: width 240ms cubic-bezier(0.16, 1, 0.3, 1);"></div></div><span style="font-weight: 600; font-size: 9px; min-width: 30px;">${efficiency}%</span></div></td></tr>`;
      });
      const weeklyEfficiency = Math.round((weeklyTotals.totalStudyHours / 12) * 100);
      html += `<tr style="background: var(--primary); color: white; font-weight: 700; font-size: 10px;"><td style="padding: 6px 8px; font-weight: 800;">7-DAY</td><td style="padding: 6px 8px; text-align: center;"><span style="background: rgba(255,255,255,0.3); padding: 2px 4px; border-radius: 3px; font-size: 9px;">${weeklyTotals.totalSessions}</span></td><td style="padding: 6px 8px; text-align: center;">${weeklyTotals.totalStudyHours.toFixed(1)}h</td><td style="padding: 6px 8px; text-align: right;"><div style="display: flex; align-items: center; justify-content: flex-end; gap: 4px;"><div style="width: 30px; height: 4px; background: rgba(255,255,255,0.3); border-radius: 2px; overflow: hidden;"><div style="width: ${Math.min(100, weeklyEfficiency)}%; height: 100%; background: rgba(255,255,255,0.8);"></div></div><span style="font-size: 9px; min-width: 30px;">${weeklyEfficiency}%</span></div></td></tr></tbody></table></div>`;
      html += `<div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border-color);"><div style="text-align: center;"><span style="display: block; font-size: 9px; font-weight: 600; color: var(--text-secondary); text-transform: uppercase;">Avg/Day</span><span style="font-size: 13px; font-weight: 800; color: var(--primary);">${formatHours(weeklyTotals.totalStudyHours / 7)}</span></div><div style="text-align: center;"><span style="display: block; font-size: 9px; font-weight: 600; color: var(--text-secondary); text-transform: uppercase;">Peak</span><span style="font-size: 13px; font-weight: 800; color: var(--success);">${tableData.reduce((max, d) => d.totalStudyHours > max.totalStudyHours ? d : max).dayOfWeek}</span></div><div style="text-align: center;"><span style="display: block; font-size: 9px; font-weight: 600; color: var(--text-secondary); text-transform: uppercase;">Avg Sess</span><span style="font-size: 13px; font-weight: 800; color: var(--primary);">${(weeklyTotals.totalSessions / 7).toFixed(1)}</span></div><div style="text-align: center;"><span style="display: block; font-size: 9px; font-weight: 600; color: var(--text-secondary); text-transform: uppercase;">Active</span><span style="font-size: 13px; font-weight: 800; color: var(--warning);">${Math.round((tableData.filter(d => d.sessionCount > 0).length / 7) * 100)}%</span></div></div>`;
      document.getElementById('gridWrapper').innerHTML = html;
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

    const hours = Math.floor(h);
    const minutes = Math.round((h % 1) * 60);
    const timeStr = h > 0 ? `${hours}h<br>${minutes}m` : '';

    const cell = document.createElement('div');
    cell.className = `calendar-day lvl-${lvl}`;
    if (isCurrentMonthAndYear && day === currentDayNum) {
      cell.classList.add('today');
    }
    cell.innerHTML = `<div class="calendar-day-number">${day}</div><div class="calendar-day-hours">${timeStr}</div>`;
    cell.title = `${legacyKey}: ${h > 0 ? hours + 'h ' + minutes + 'm' : '0h'}`;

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
