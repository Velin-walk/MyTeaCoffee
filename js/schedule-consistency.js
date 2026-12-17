// ============= DAILY STUDY (SCHEDULE VS ACTUAL), WEEKLY TIMELINE & CONSISTENCY CARDS =============

    const _dailyStudyState = {
      dayGroups: [],
      selectedDayIdx: 0,
      activeTab: 'compare',
      goalData: null,
      goalLoaded: false,
      liveRefreshTimer: null
    };

    function setDefaultEndTime() {
      const el = document.getElementById('endTimeInput');
      if (el && !el.value) {
        const now = new Date();
        const endTime = new Date(now.getTime() + 8 * 60 * 60 * 1000);
        const hours = String(endTime.getHours()).padStart(2, '0');
        const minutes = String(endTime.getMinutes()).padStart(2, '0');
        el.value = `${hours}:${minutes}`;
      }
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

    function _getDefaultTodayGroup() {
      const now = new Date();
      return {
        dateKey: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
        displayDate: now.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
        dayOfWeek: now.toLocaleDateString('en-US', { weekday: 'short' }),
        isToday: true,
        isShadow: false,
        sessions: []
      };
    }

    function _normalizeDailyStudyGroups(dayGroups) {
      if (!Array.isArray(dayGroups) || dayGroups.length === 0) {
        return [_getDefaultTodayGroup()];
      }
      const realDays = dayGroups.filter(d => d && (d.isToday || (Array.isArray(d.sessions) && d.sessions.length > 0)));
      if (realDays.length === 0) return [_getDefaultTodayGroup()];
      if (!realDays.some(d => d.isToday)) {
        realDays.unshift(_getDefaultTodayGroup());
      }
      return realDays;
    }

    function _getLiveStudySessionForToday() {
      const running = (typeof isForestRunning !== 'undefined' && isForestRunning) || (typeof openStartTime !== 'undefined' && openStartTime);
      if (!running) return null;
      const startMs = (typeof openStartTime !== 'undefined' && openStartTime)
        ? Number(openStartTime)
        : ((typeof forestSessionStartTime !== 'undefined' && forestSessionStartTime) ? Number(forestSessionStartTime) : 0);
      if (!startMs || isNaN(startMs) || startMs > Date.now()) return null;
      const startDate = new Date(startMs);
      const now = new Date();
      if (
        startDate.getFullYear() !== now.getFullYear() ||
        startDate.getMonth() !== now.getMonth() ||
        startDate.getDate() !== now.getDate()
      ) {
        return null;
      }
      const elapsedHrs = Math.max(1 / 60, (Date.now() - startMs) / 3600000);
      const startDec = startDate.getHours() + (startDate.getMinutes() / 60) + (startDate.getSeconds() / 3600);
      return {
        start: startDec,
        hrs: elapsedHrs,
        isLive: true
      };
    }

    function _computeTodaySchedulePlan(dailyGoal, completedHours, endTimeInputVal) {
      const hoursRemaining = Math.max(0, dailyGoal - completedHours);
      const goalMet = hoursRemaining <= 0.01;
      if (!endTimeInputVal) {
        return {
          hasEndTime: false,
          goalMet,
          hoursRemaining,
          sessionCount: 0,
          studyDuration: 0,
          breakDuration: 0,
          schedule: [],
          studyBlocks: [],
          isFeasible: true,
          breaksRemoved: false,
          endTimeExtended: false,
          isTight: false,
          bufferMinutes: 0,
          estimatedFinish: new Date(),
          targetEndTime: new Date()
        };
      }

      const now = new Date();
      const [endHour, endMin] = endTimeInputVal.split(':').map(Number);
      const endTime = new Date(now);
      endTime.setHours(endHour || 0, endMin || 0, 0, 0);
      if (endTime < now) endTime.setDate(endTime.getDate() + 1);

      const timeAvailableHours = (endTime - now) / (1000 * 60 * 60);
      const recommendation = recommendSessions(hoursRemaining);
      let { sessionCount, studyDuration, breakDuration } = recommendation;
      if (goalMet) {
        sessionCount = 0;
        studyDuration = 0;
        breakDuration = 0;
      }

      const totalTimeWithBreaks = sessionCount > 0
        ? (studyDuration * sessionCount) + (breakDuration * (sessionCount - 1))
        : 0;
      const totalTimeWithoutBreaks = studyDuration * sessionCount;

      let breaksRemoved = false;
      let finalEndTime = new Date(endTime);
      if (sessionCount > 0 && totalTimeWithBreaks > timeAvailableHours) {
        if (totalTimeWithoutBreaks <= timeAvailableHours) {
          breakDuration = 0;
          breaksRemoved = true;
        } else {
          const additionalTimeNeeded = totalTimeWithoutBreaks - timeAvailableHours;
          finalEndTime = new Date(endTime.getTime() + (additionalTimeNeeded * 60 * 60 * 1000));
          breakDuration = 0;
          breaksRemoved = true;
        }
      }

      const schedule = [];
      const studyBlocks = [];
      let cursorMs = now.getTime();
      for (let i = 0; i < sessionCount; i++) {
        const studyMins = Math.max(1, Math.round(studyDuration * 60));
        const blockStart = new Date(cursorMs);
        const blockEnd = new Date(cursorMs + studyMins * 60 * 1000);
        const studyEntry = {
          type: 'study',
          start: blockStart,
          end: blockEnd,
          startDec: blockStart.getHours() + blockStart.getMinutes() / 60,
          duration: studyDuration,
          label: `Study ${i + 1}`
        };
        schedule.push(studyEntry);
        studyBlocks.push(studyEntry);
        cursorMs = blockEnd.getTime();

        if (i < sessionCount - 1 && breakDuration > 0) {
          const breakMins = Math.max(1, Math.round(breakDuration * 60));
          const breakStart = new Date(cursorMs);
          const breakEnd = new Date(cursorMs + breakMins * 60 * 1000);
          schedule.push({
            type: 'break',
            start: breakStart,
            end: breakEnd,
            duration: breakDuration,
            label: 'Break'
          });
          cursorMs = breakEnd.getTime();
        }
      }

      const estimatedFinish = new Date(cursorMs);
      const bufferMinutes = Math.round((finalEndTime - estimatedFinish) / (1000 * 60));
      const isTight = !goalMet && bufferMinutes < 30;
      const endTimeExtended = !goalMet && (finalEndTime > endTime);

      return {
        hasEndTime: true,
        goalMet,
        hoursRemaining,
        sessionCount,
        studyDuration,
        breakDuration,
        schedule,
        studyBlocks,
        isFeasible: true,
        breaksRemoved,
        endTimeExtended,
        isTight,
        bufferMinutes,
        estimatedFinish,
        targetEndTime: finalEndTime
      };
    }

    function switchDailyStudyTab(mode, btn) {
      _dailyStudyState.activeTab = mode;
      const card = document.getElementById('card-daily-study');
      if (!card) return;
      card.querySelectorAll('.ds-sample-tab').forEach(el => {
        const isMatch = btn ? (el === btn) : (el.getAttribute('data-ds-tab') === mode);
        el.classList.toggle('is-active', isMatch);
      });
      card.querySelectorAll('.ds-sample-pane').forEach(pane => {
        pane.classList.toggle('is-active', pane.getAttribute('data-ds-pane') === mode);
      });
    }
    window.switchDailyStudyTab = switchDailyStudyTab;
    window.switchDailyStudySampleTab = switchDailyStudyTab;

    function stepDailyStudyDay(delta) {
      const days = _dailyStudyState.dayGroups.length > 0 ? _dailyStudyState.dayGroups : [_getDefaultTodayGroup()];
      const nextIdx = Math.max(0, Math.min(days.length - 1, _dailyStudyState.selectedDayIdx + delta));
      if (nextIdx === _dailyStudyState.selectedDayIdx) return;
      _dailyStudyState.selectedDayIdx = nextIdx;
      _renderDailyStudyCard();
    }
    window.stepDailyStudyDay = stepDailyStudyDay;

    function _renderDailyStudyCard() {
      const card = document.getElementById('card-daily-study');
      if (!card) return;

      const days = _dailyStudyState.dayGroups.length > 0 ? _dailyStudyState.dayGroups : [_getDefaultTodayGroup()];
      if (_dailyStudyState.selectedDayIdx >= days.length) _dailyStudyState.selectedDayIdx = 0;
      const dayIdx = _dailyStudyState.selectedDayIdx;
      const day = days[dayIdx] || _getDefaultTodayGroup();
      const isToday = !!day.isToday;

      // Navigation buttons & context text
      const prevBtn = document.getElementById('dsPrevDayBtn');
      const nextBtn = document.getElementById('dsNextDayBtn');
      const contextEl = document.getElementById('dsContextText');
      if (prevBtn) prevBtn.disabled = dayIdx >= days.length - 1;
      if (nextBtn) nextBtn.disabled = dayIdx <= 0;
      if (contextEl) {
        const dayText = isToday
          ? `Today &middot; ${day.displayDate}`
          : `${day.displayDate}${day.dayOfWeek ? ' &middot; ' + day.dayOfWeek : ''}`;
        const pageText = days.length > 1 ? ` &middot; ${dayIdx + 1}/${days.length}` : '';
        contextEl.innerHTML = dayText + pageText;
      }

      // Goal & real logged sessions for selected day
      const inputGoal = parseFloat(document.getElementById('goalInput')?.value);
      const goalVal = (_dailyStudyState.goalData && Number(_dailyStudyState.goalData.goal) > 0)
        ? Number(_dailyStudyState.goalData.goal)
        : ((inputGoal > 0) ? inputGoal : 4);

      const rawDaySessions = Array.isArray(day.sessions) ? day.sessions : [];
      const actualSessions = ((typeof mergeContinuousSessions === 'function')
        ? mergeContinuousSessions(rawDaySessions)
        : rawDaySessions.slice())
        .filter(s => s && typeof s.hrs === 'number' && s.hrs > 0)
        .sort((a, b) => a.start - b.start);

      const liveSession = isToday ? _getLiveStudySessionForToday() : null;
      const loggedSessionHours = actualSessions.reduce((sum, s) => sum + s.hrs, 0);
      const backendGoalCurrent = isToday && _dailyStudyState.goalData
        ? Math.max(0, Number(_dailyStudyState.goalData.current) || 0)
        : 0;
      const baseActualHours = Math.max(loggedSessionHours, backendGoalCurrent);
      const liveHours = liveSession ? liveSession.hrs : 0;
      const totalStudiedHours = baseActualHours + liveHours;

      // Compute real breaks between actual sessions (+ before live session if applicable)
      let totalBreakMinutes = 0;
      const sessionsForBreaks = liveSession ? [...actualSessions, liveSession] : actualSessions;
      for (let i = 0; i < sessionsForBreaks.length - 1; i++) {
        const gap = sessionsForBreaks[i + 1].start - (sessionsForBreaks[i].start + sessionsForBreaks[i].hrs);
        if (gap > 0 && gap < 6) {
          totalBreakMinutes += gap * 60;
        }
      }

      // End time control visibility (only Today plans forward)
      const endBarEl = document.getElementById('dsEndBar');
      const endInputVal = document.getElementById('endTimeInput')?.value || '';
      if (endBarEl) endBarEl.classList.toggle('is-hidden', !isToday);

      const plan = isToday ? _computeTodaySchedulePlan(goalVal, totalStudiedHours, endInputVal) : null;
      const hoursRemaining = Math.max(0, goalVal - totalStudiedHours);
      const goalMet = hoursRemaining <= 0.01;
      const pctDone = Math.max(0, Math.min(100, Math.round((totalStudiedHours / goalVal) * 100)));

      // Summary card
      const actualEl = document.getElementById('dsSummaryActual');
      const goalEl = document.getElementById('dsSummaryGoal');
      const paceEl = document.getElementById('dsSummaryPace');
      const trackActualEl = document.getElementById('dsTrackActual');
      const trackPlannedEl = document.getElementById('dsTrackPlanned');
      const legendEl = document.getElementById('dsTrackLegend');

      if (actualEl) actualEl.textContent = `${totalStudiedHours.toFixed(1)}h`;
      if (goalEl) goalEl.textContent = `/ ${goalVal.toFixed(1)}h goal`;
      if (paceEl) {
        if (goalMet) {
          const bonus = Math.max(0, totalStudiedHours - goalVal);
          paceEl.textContent = bonus >= 0.05
            ? `Goal met · +${formatStudyLedgerDuration(bonus)}`
            : `Goal met · ${pctDone}%`;
        } else if (isToday) {
          paceEl.textContent = `${hoursRemaining.toFixed(1)}h left · ${pctDone}% done`;
        } else {
          paceEl.textContent = `${actualSessions.length} ${actualSessions.length === 1 ? 'session' : 'sessions'} · ${pctDone}%`;
        }
      }

      const actualBarPct = Math.max(0, Math.min(100, (totalStudiedHours / goalVal) * 100));
      const plannedBarPct = isToday ? Math.max(0, Math.min(100 - actualBarPct, (hoursRemaining / goalVal) * 100)) : 0;
      if (trackActualEl) trackActualEl.style.width = `${actualBarPct.toFixed(1)}%`;
      if (trackPlannedEl) trackPlannedEl.style.width = `${plannedBarPct.toFixed(1)}%`;

      if (legendEl) {
        const rightMeta = !isToday
          ? day.displayDate
          : (goalMet
            ? 'Target reached'
            : (plan && plan.hasEndTime ? `Finishes ${formatClockDate(plan.estimatedFinish)}` : 'Set finish time'));
        const middleMeta = isToday
          ? (goalMet ? 'Goal met' : `Planned +${formatStudyLedgerDuration(hoursRemaining)}`)
          : `Breaks ${Math.round(totalBreakMinutes)}m`;
        legendEl.innerHTML = `<span>Actual ${formatStudyLedgerDuration(totalStudiedHours)}</span><span>${middleMeta}</span><span>${rightMeta}</span>`;
      }

      // Schedule notices (Today only)
      const noticeEl = document.getElementById('dsScheduleNotice');
      if (noticeEl) {
        let noticeHtml = '';
        if (isToday && plan && plan.hasEndTime && !plan.goalMet) {
          if (plan.endTimeExtended) {
            noticeHtml = `<div class="schedule-notice is-danger"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg><span>Goal requires until ${formatClockDate(plan.targetEndTime)} even with 0 breaks</span></div>`;
          } else if (plan.breaksRemoved) {
            noticeHtml = `<div class="schedule-notice is-warning"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg><span>Breaks removed to finish before your end time</span></div>`;
          }
        }
        noticeEl.innerHTML = noticeHtml;
      }

      // Timeline alignment ribbon
      const planRowEl = document.getElementById('dsRibbonPlanRow');
      const planLaneEl = document.getElementById('dsRibbonPlanLane');
      const actualLaneEl = document.getElementById('dsRibbonActualLane');
      if (planRowEl) planRowEl.style.display = isToday ? '' : 'none';

      const actualIntervals = sessionsForBreaks.map((sess, idx) => ({
        start: sess.start,
        end: sess.start + sess.hrs,
        isLive: !!sess.isLive,
        label: sess.isLive
          ? `Live ${formatDecimalClock(sess.start)}–now (${formatStudyLedgerDuration(sess.hrs)})`
          : `Session ${idx + 1} ${formatDecimalClock(sess.start)}–${formatDecimalClock(sess.start + sess.hrs)} (${formatStudyLedgerDuration(sess.hrs)})`
      }));

      const nowMs = Date.now();
      const nowHourBase = new Date().getHours() + new Date().getMinutes() / 60;
      const planIntervals = (isToday && plan && plan.hasEndTime && !plan.goalMet)
        ? plan.studyBlocks.map((blk, idx) => {
            const offsetStart = Math.max(0, (blk.start.getTime() - nowMs) / 3600000);
            const relStart = nowHourBase + offsetStart;
            const relEnd = relStart + blk.duration;
            return {
              start: relStart,
              end: relEnd,
              label: `Plan ${blk.label} ${formatClockDate(blk.start)}–${formatClockDate(blk.end)} (${formatStudyLedgerDuration(blk.duration)})`
            };
          })
        : [];

      const allIntervals = [...actualIntervals, ...planIntervals];
      let axisMin = 8;
      let axisMax = 20;
      if (allIntervals.length > 0) {
        axisMin = Math.min(...allIntervals.map(iv => iv.start));
        axisMax = Math.max(...allIntervals.map(iv => iv.end));
        if (axisMax - axisMin < 2) axisMax = axisMin + 2;
      }
      const axisSpan = Math.max(1, axisMax - axisMin);

      if (planLaneEl) {
        planLaneEl.innerHTML = planIntervals.map(iv => {
          const left = Math.max(0, Math.min(97, ((iv.start - axisMin) / axisSpan) * 100));
          const width = Math.max(2.5, Math.min(100 - left, ((iv.end - iv.start) / axisSpan) * 100));
          return `<span class="ds-seg is-plan" style="left:${left.toFixed(2)}%; width:${width.toFixed(2)}%;" title="${iv.label}"></span>`;
        }).join('');
      }
      if (actualLaneEl) {
        actualLaneEl.innerHTML = actualIntervals.map(iv => {
          const left = Math.max(0, Math.min(97, ((iv.start - axisMin) / axisSpan) * 100));
          const width = Math.max(2.5, Math.min(100 - left, ((iv.end - iv.start) / axisSpan) * 100));
          const cls = iv.isLive ? 'is-active' : 'is-actual';
          return `<span class="ds-seg ${cls}" style="left:${left.toFixed(2)}%; width:${width.toFixed(2)}%;" title="${iv.label}"></span>`;
        }).join('');
      }

      // Pane 1: Schedule vs Actual Comparison
      const compareEl = document.getElementById('dsPaneCompare');
      if (compareEl) {
        const benchmarkBlockHrs = recommendSessions(goalVal).studyDuration || 1;
        const benchmarkLabel = formatStudyLedgerDuration(benchmarkBlockHrs);
        const rows = [];
        let rowNum = 1;

        actualSessions.forEach(sess => {
          const startStr = formatDecimalClock(sess.start);
          const endStr = formatDecimalClock(sess.start + sess.hrs);
          const diffMin = Math.round((sess.hrs - benchmarkBlockHrs) * 60);
          let diffClass = 'is-good';
          let diffText = 'On pace';
          if (diffMin >= 2) {
            diffClass = 'is-good';
            diffText = `+${diffMin}m`;
          } else if (diffMin <= -2) {
            diffClass = 'is-warn';
            diffText = `${diffMin}m`;
          }
          rows.push(`
            <div class="ds-compare-row">
              <span class="ds-compare-id">S${rowNum++}</span>
              <span class="ds-compare-target">${benchmarkLabel}</span>
              <div class="ds-compare-cell"><span class="ds-muted">&mdash;</span></div>
              <div class="ds-compare-cell"><strong>${formatStudyLedgerDuration(sess.hrs)}</strong><span>${startStr}&ndash;${endStr}</span></div>
              <span class="ds-compare-diff ${diffClass}">${diffText}</span>
            </div>`);
        });

        if (liveSession) {
          rows.push(`
            <div class="ds-compare-row is-current">
              <span class="ds-compare-id">S${rowNum++}</span>
              <span class="ds-compare-target">${benchmarkLabel}</span>
              <div class="ds-compare-cell"><span class="ds-muted">Now</span></div>
              <div class="ds-compare-cell"><strong>${formatStudyLedgerDuration(liveSession.hrs)}</strong><span>${formatDecimalClock(liveSession.start)}&ndash;now</span></div>
              <span class="ds-compare-diff is-live">Live</span>
            </div>`);
        }

        if (isToday && plan && plan.hasEndTime && !plan.goalMet) {
          plan.studyBlocks.forEach((blk, idx) => {
            const paceTag = (idx === 0 && !liveSession) ? 'Next' : 'Later';
            rows.push(`
              <div class="ds-compare-row is-pending">
                <span class="ds-compare-id">S${rowNum++}</span>
                <span class="ds-compare-target">${benchmarkLabel}</span>
                <div class="ds-compare-cell"><strong>${formatStudyLedgerDuration(blk.duration)}</strong><span>${formatClockDate(blk.start)}&ndash;${formatClockDate(blk.end)}</span></div>
                <div class="ds-compare-cell"><span class="ds-muted">&mdash;</span></div>
                <span class="ds-compare-diff is-muted">${paceTag}</span>
              </div>`);
          });
        }

        if (rows.length > 0) {
          compareEl.innerHTML = `
            <div class="ds-compare-head">
              <span></span>
              <span>Target</span>
              <span>Schedule</span>
              <span>Actual</span>
              <span style="text-align:right;">Pace</span>
            </div>` + rows.join('');
        } else if (isToday && totalStudiedHours > 0.01) {
          compareEl.innerHTML = `<div class="study-ledger-empty">${formatStudyLedgerDuration(totalStudiedHours)} logged today &mdash; set a finish time above to plan remaining goal.</div>`;
        } else {
          compareEl.innerHTML = `<div class="study-ledger-empty">${isToday ? 'Set a finish time above or start a study session.' : `No sessions logged on ${day.displayDate}`}</div>`;
        }
      }

      // Pane 2: Planned Schedule Timeline (1 compact row per session)
      const schedulePaneEl = document.getElementById('dsPaneSchedule');
      if (schedulePaneEl) {
        if (!isToday) {
          schedulePaneEl.innerHTML = `<div class="study-ledger-empty">Schedule planner applies to Today &mdash; switch to Actual or return to Today.</div>`;
        } else if (!plan || !plan.hasEndTime) {
          schedulePaneEl.innerHTML = `<div class="study-ledger-empty">Set a finish time above to generate schedule</div>`;
        } else if (plan.goalMet) {
          schedulePaneEl.innerHTML = `
            <div class="schedule-goal-done">Daily target completed &mdash; extra sessions today count as bonus focus.</div>
            <div class="schedule-status-footer">
              <span class="schedule-status-text is-good"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span>Target reached for today</span></span>
              <span class="schedule-status-caption">Ultradian cycles</span>
            </div>`;
        } else {
          const schedRowsList = [];
          let schedRowIdx = 0;
          for (let i = 0; i < plan.schedule.length; i++) {
            const item = plan.schedule[i];
            if (item.type !== 'study') continue;
            const nextItem = plan.schedule[i + 1];
            const breakHtml = (nextItem && nextItem.type === 'break')
              ? `<span class="ledger-block-break">+${formatStudyLedgerDuration(nextItem.duration)} brk</span>`
              : '';
            schedRowsList.push(`
              <div class="ledger-row ledger-row-study schedule-row" style="--stagger-i:${Math.min(schedRowIdx++, 10)};">
                <div class="ledger-time-col">${formatClockDate(item.start)} <span class="ledger-time-sep">&ndash;</span> ${formatClockDate(item.end)}</div>
                <div class="ledger-rail-col" aria-hidden="true"><span class="ledger-node is-study"></span></div>
                <div class="ledger-block-col">
                  <span class="ledger-block-title">${item.label}</span>
                  <span class="ledger-block-meta">${breakHtml}<span class="ledger-block-duration">${formatStudyLedgerDuration(item.duration)}</span></span>
                </div>
              </div>`);
          }
          const schedRows = schedRowsList.join('');

          let statusClass = 'is-good';
          let statusIcon = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
          let statusText = `Achievable &middot; ${plan.bufferMinutes}m buffer`;
          if (plan.isTight) {
            statusClass = 'is-warning';
            statusIcon = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>';
            statusText = `Tight schedule &middot; ${plan.bufferMinutes}m buffer`;
          }

          schedulePaneEl.innerHTML = `
            <div class="ledger-timeline">${schedRows}</div>
            <div class="schedule-status-footer">
              <span class="schedule-status-text ${statusClass}">${statusIcon}<span>${statusText}</span></span>
              <span class="schedule-status-caption">Ultradian cycles</span>
            </div>`;
        }
      }

      // Pane 3: Actual Logged Timeline (1 compact row per session)
      const actualPaneEl = document.getElementById('dsPaneActual');
      if (actualPaneEl) {
        if (sessionsForBreaks.length === 0) {
          if (isToday && totalStudiedHours > 0.01) {
            actualPaneEl.innerHTML = `<div class="study-ledger-empty">${formatStudyLedgerDuration(totalStudiedHours)} logged today &mdash; syncing session timeline.</div>`;
          } else {
            actualPaneEl.innerHTML = `<div class="study-ledger-empty">${isToday ? 'No sessions logged today yet' : `No sessions logged on ${day.displayDate}`}</div>`;
          }
        } else {
          let actRows = '';
          sessionsForBreaks.forEach((sess, idx) => {
            const startStr = formatDecimalClock(sess.start);
            const endStr = sess.isLive ? 'now' : formatDecimalClock(sess.start + sess.hrs);
            const title = sess.isLive ? `Session ${idx + 1} (Live)` : `Session ${idx + 1}`;
            let breakHtml = '';
            if (idx < sessionsForBreaks.length - 1) {
              const nextSess = sessionsForBreaks[idx + 1];
              const gap = nextSess.start - (sess.start + sess.hrs);
              if (gap > 0 && gap < 6) {
                const breakMin = Math.round(gap * 60);
                if (breakMin > 0) {
                  breakHtml = `<span class="ledger-block-break">+${breakMin}m brk</span>`;
                }
              }
            }
            actRows += `
              <div class="ledger-row ledger-row-study actual-session-row" style="--stagger-i:${Math.min(idx, 10)};">
                <div class="ledger-time-col">${startStr} <span class="ledger-time-sep">&ndash;</span> ${endStr}</div>
                <div class="ledger-rail-col" aria-hidden="true"><span class="ledger-node is-study"></span></div>
                <div class="ledger-block-col">
                  <span class="ledger-block-title">${title}</span>
                  <span class="ledger-block-meta">${breakHtml}<span class="ledger-block-duration">${formatStudyLedgerDuration(sess.hrs)}</span></span>
                </div>
              </div>`;
          });
          actualPaneEl.innerHTML = `<div class="ledger-timeline">${actRows}</div>`;
        }
      }

      // Footer KPIs
      const footerStudiedEl = document.getElementById('dsFooterStudied');
      const footerRemainingEl = document.getElementById('dsFooterRemaining');
      const footerRemainingLblEl = document.getElementById('dsFooterRemainingLabel');
      const footerBreaksEl = document.getElementById('dsFooterBreaks');

      if (footerStudiedEl) footerStudiedEl.textContent = formatStudyLedgerDuration(totalStudiedHours);
      if (footerRemainingEl && footerRemainingLblEl) {
        if (!isToday) {
          footerRemainingEl.textContent = String(actualSessions.length);
          footerRemainingLblEl.textContent = 'Sessions';
        } else if (goalMet && totalStudiedHours > goalVal + 0.02) {
          footerRemainingEl.textContent = '+' + formatStudyLedgerDuration(totalStudiedHours - goalVal);
          footerRemainingLblEl.textContent = 'Bonus';
        } else {
          footerRemainingEl.textContent = formatStudyLedgerDuration(hoursRemaining);
          footerRemainingLblEl.textContent = 'Remaining';
        }
      }
      if (footerBreaksEl) footerBreaksEl.textContent = `${Math.round(totalBreakMinutes)}m`;

      // Light live timer refresh while a session is active
      if (liveSession && !_dailyStudyState.liveRefreshTimer) {
        _dailyStudyState.liveRefreshTimer = setInterval(() => {
          if (document.hidden) return;
          if (_getLiveStudySessionForToday()) {
            _renderDailyStudyCard();
          } else {
            clearInterval(_dailyStudyState.liveRefreshTimer);
            _dailyStudyState.liveRefreshTimer = null;
          }
        }, 15000);
      } else if (!liveSession && _dailyStudyState.liveRefreshTimer) {
        clearInterval(_dailyStudyState.liveRefreshTimer);
        _dailyStudyState.liveRefreshTimer = null;
      }
    }

    function generateSchedule() {
      _renderDailyStudyCard();
      fetchBackendJson('action=getGoalData').then(data => {
        if (data && typeof data === 'object') {
          _dailyStudyState.goalData = {
            goal: Number(data.goal) || 0,
            current: Number(data.current) || 0
          };
          _dailyStudyState.goalLoaded = true;
        }
        _renderDailyStudyCard();
      }).catch(() => {
        _renderDailyStudyCard();
      });
    }

    function renderActualStudySessionsCards(dayGroups) {
      _dailyStudyState.dayGroups = _normalizeDailyStudyGroups(dayGroups);
      _renderDailyStudyCard();
    }

    function renderActualStudySessionsList(rawSessions) {
      if (typeof buildMultiDaySessionHistory === 'function') {
        renderActualStudySessionsCards(buildMultiDaySessionHistory(rawSessions, null, null));
      } else {
        const baseToday = _getDefaultTodayGroup();
        baseToday.sessions = Array.isArray(rawSessions) ? rawSessions : [];
        renderActualStudySessionsCards([baseToday]);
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
      } else {
        _renderDailyStudyCard();
      }

      const goalPromise = fetchBackendJson('action=getGoalData').then(data => {
        if (data && typeof data === 'object') {
          _dailyStudyState.goalData = {
            goal: Number(data.goal) || 0,
            current: Number(data.current) || 0
          };
          _dailyStudyState.goalLoaded = true;
        }
      }).catch(() => {});

      Promise.all([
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
        }),
        goalPromise
      ]).then(() => {
        _renderDailyStudyCard();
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
