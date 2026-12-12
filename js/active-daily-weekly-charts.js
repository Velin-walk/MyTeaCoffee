// ============= MOST ACTIVE HOURS, DAILY ANALYTICS & WEEKLY ANALYTICS =============

let _chartTopRoundClipSeq = 0;

function applyTopRoundedColumnBars(chart, containerEl, animDuration = 260) {
  if (!chart || !containerEl || typeof google === 'undefined' || !google.visualization) return;
  let applied = false;
  let fallbackTimer = null;

  const roundBars = () => {
    if (applied) return;
    const svg = containerEl.querySelector('svg');
    if (!svg) return;
    const rects = Array.from(svg.querySelectorAll('g[clip-path] rect'));
    const svgBoxWidth = parseFloat(svg.getAttribute('width')) || containerEl.clientWidth || 600;
    const svgBoxHeight = parseFloat(svg.getAttribute('height')) || containerEl.clientHeight || 400;

    const columnGroups = new Map();
    rects.forEach(rect => {
      if (rect.closest('defs') || rect.closest('clipPath')) return;
      if (rect.dataset.topRoundedApplied === '1') return;

      const attrFill = (rect.getAttribute('fill') || '').trim().toLowerCase();
      const computedStyle = window.getComputedStyle(rect);
      const computedFill = (computedStyle.fill || '').trim().toLowerCase();
      const fillOpacity = rect.getAttribute('fill-opacity') || computedStyle.fillOpacity;
      if (
        attrFill === 'none' || attrFill === 'transparent' ||
        computedFill === 'none' || computedFill === 'rgba(0, 0, 0, 0)' || computedFill === 'transparent' ||
        fillOpacity === '0'
      ) {
        return;
      }

      const x = parseFloat(rect.getAttribute('x'));
      const y = parseFloat(rect.getAttribute('y'));
      const width = parseFloat(rect.getAttribute('width'));
      const height = parseFloat(rect.getAttribute('height'));
      if ([x, y, width, height].some(isNaN)) return;
      if (width <= 2 || height <= 2) return;
      if (width > svgBoxWidth * 0.5 && height > svgBoxHeight * 0.5) return;

      const xKey = Math.round(x);
      if (!columnGroups.has(xKey)) columnGroups.set(xKey, []);
      columnGroups.get(xKey).push({ rect, x, y, width, height });
    });

    if (columnGroups.size === 0) return;

    const svgNS = 'http://www.w3.org/2000/svg';
    let defs = svg.querySelector('defs');
    if (!defs) {
      defs = document.createElementNS(svgNS, 'defs');
      svg.insertBefore(defs, svg.firstChild);
    }

    columnGroups.forEach(group => {
      let topBar = group[0];
      for (let i = 1; i < group.length; i++) {
        if (group[i].y < topBar.y) topBar = group[i];
      }
      const { rect, x, y, width, height } = topBar;
      const r = Math.min(6, width / 2, height);
      if (r <= 0.5) return;

      const clipId = `chart-top-round-${++_chartTopRoundClipSeq}`;
      const clipPath = document.createElementNS(svgNS, 'clipPath');
      clipPath.setAttribute('id', clipId);
      const clipRect = document.createElementNS(svgNS, 'rect');
      clipRect.setAttribute('x', String(x - 16));
      clipRect.setAttribute('y', String(y - 16));
      clipRect.setAttribute('width', String(width + 32));
      clipRect.setAttribute('height', String(height + 16));
      clipPath.appendChild(clipRect);
      defs.appendChild(clipPath);

      rect.setAttribute('rx', String(r));
      rect.setAttribute('ry', String(r));
      rect.setAttribute('height', String(height + r));
      rect.setAttribute('clip-path', `url(#${clipId})`);
      rect.dataset.topRoundedApplied = '1';
    });

    applied = true;
    if (fallbackTimer) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
  };

  google.visualization.events.addListener(chart, 'animationfinish', roundBars);
  google.visualization.events.addListener(chart, 'ready', () => {
    if (fallbackTimer) clearTimeout(fallbackTimer);
    fallbackTimer = setTimeout(roundBars, animDuration + 100);
  });
}

function _formatShortHours(decimalHours) {
  if (typeof formatHours === 'function') return formatHours(decimalHours);
  const mins = Math.round((decimalHours || 0) * 60);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function _buildActiveHoursChartDataForDay(sessions, isShadowActive, fromHour, toHour, themeColors) {
  const hourlyStudy = {};
  for (let h = fromHour; h < toHour; h++) hourlyStudy[h] = 0;

  sessions.forEach(sess => {
    if (typeof sess.hrs !== 'number' || sess.hrs <= 0) return;
    for (let h = fromHour; h < toHour; h++) {
      const overlap = Math.min(sess.start + sess.hrs, h + 1) - Math.max(sess.start, h);
      if (overlap > 0) hourlyStudy[h] += overlap;
    }
  });

  const chartData = [['Hour', 'Hours', { role: 'style' }]];
  const barCount = Math.max(1, toHour - fromHour);
  for (let h = fromHour; h < toHour; h++) {
    const hrs = parseFloat((hourlyStudy[h] || 0).toFixed(1));
    const colorStyle = isShadowActive
      ? (hrs > 0 ? 'rgba(252, 76, 2, 0.45)' : 'rgba(0,0,0,0.06)')
      : (hrs > 0 ? '#FC4C02' : 'rgba(0,0,0,0.1)');
    chartData.push([String(h).padStart(2, '0') + ':00', hrs > 0 ? hrs : 0.5, `color: ${colorStyle}`]);
  }
  return { chartData, barCount, themeColors };
}

function renderActiveHoursCards(dayGroups) {
  const amEl = document.getElementById('activeHoursChartAM');
  const pmEl = document.getElementById('activeHoursChartPM');
  if (!amEl || !pmEl) return;

  const days = (Array.isArray(dayGroups) && dayGroups.length > 0)
    ? dayGroups
    : [{ dateKey: 'today', displayDate: new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit' }), dayOfWeek: '', isToday: true, isShadow: true, sessions: [] }];

  const prevScroll = amEl.scrollLeft || 0;
  amEl.classList.add('sideways-scroll-strip', 'active-hours-strip');
  pmEl.classList.add('sideways-scroll-strip', 'active-hours-strip');

  const preparedDays = days.map(day => {
    const merged = (typeof mergeContinuousSessions === 'function')
      ? mergeContinuousSessions(day.sessions || [])
      : (Array.isArray(day.sessions) ? day.sessions : []);
    const isShadowActive = (!merged || merged.length === 0);
    const activeSessions = isShadowActive ? getShadowSessionsForDay() : merged;

    let minHour = 24, maxHour = 0;
    activeSessions.forEach(sess => {
      if (typeof sess.hrs !== 'number' || sess.hrs <= 0) return;
      minHour = Math.min(minHour, Math.floor(sess.start));
      maxHour = Math.max(maxHour, Math.ceil(sess.start + sess.hrs));
    });
    if (minHour === 24) { minHour = 8; maxHour = 18; }

    const amEnd = Math.max(minHour + 1, Math.min(maxHour, 12));
    const pmStart = Math.min(18, Math.max(minHour, 12));
    const pmEnd = Math.max(pmStart + 1, maxHour);
    const label = day.isToday ? `Today · ${day.displayDate}` : `${day.displayDate}${day.dayOfWeek ? ' · ' + day.dayOfWeek : ''}`;

    return { label, activeSessions, isShadowActive, minHour, amEnd, pmStart, pmEnd, drawnAM: false, drawnPM: false };
  });

  amEl.innerHTML = preparedDays.map((d, idx) => `
    <div class="active-hours-day-panel" data-day-idx="${idx}">
      <div class="active-hours-panel-date">${d.label}</div>
      <div class="active-hours-panel-canvas"></div>
    </div>`).join('');

  pmEl.innerHTML = preparedDays.map((d, idx) => `
    <div class="active-hours-day-panel" data-day-idx="${idx}">
      <div class="active-hours-panel-date">${d.label}</div>
      <div class="active-hours-panel-canvas"></div>
    </div>`).join('');

  const amPanels = amEl.querySelectorAll('.active-hours-day-panel');
  const pmPanels = pmEl.querySelectorAll('.active-hours-day-panel');
  const themeColors = getThemeColors();

  function drawSinglePanel(canvasEl, sessions, isShadowActive, fromH, toH) {
    if (!canvasEl) return;
    const { chartData, barCount } = _buildActiveHoursChartDataForDay(sessions, isShadowActive, fromH, toH, themeColors);
    const dataTable = google.visualization.arrayToDataTable(chartData);
    const chart = new google.visualization.ColumnChart(canvasEl);
    applyTopRoundedColumnBars(chart, canvasEl, 260);
    chart.draw(dataTable, {
      legend: 'none',
      backgroundColor: 'transparent',
      chartArea: { left: 30, top: 12, right: 5, bottom: 22, width: '92%', height: '74%' },
      bar: { groupWidth: barCount > 8 ? '55%' : '70%' },
      vAxis: { textPosition: 'none', gridlines: { color: 'rgba(0,0,0,0.04)' }, baselineColor: 'transparent' },
      hAxis: { textStyle: { fontSize: 8, color: themeColors.text }, slantedText: barCount > 6, slantedTextAngle: 30, showTextEvery: barCount > 10 ? 2 : 1, gridlines: { color: 'transparent' } },
      animation: { startup: true, duration: 260, easing: 'out' }
    });
  }

  function drawVisibleActiveHoursPanels() {
    if (amEl.clientWidth < 40) return;
    whenGoogleChartsLoaded(() => {
      if (amEl.clientWidth < 40) return;
      const panelW = Math.max(1, amEl.clientWidth);
      const sl = amEl.scrollLeft || 0;
      const firstVis = Math.max(0, Math.floor(sl / panelW) - 1);
      const lastVis = Math.min(preparedDays.length - 1, Math.max(2, Math.ceil((sl + panelW) / panelW) + 1));

      for (let i = firstVis; i <= lastVis; i++) {
        const d = preparedDays[i];
        if (!d) continue;
        if (!d.drawnAM && amPanels[i]) {
          const canvas = amPanels[i].querySelector('.active-hours-panel-canvas');
          if (canvas && canvas.clientWidth >= 30) {
            d.drawnAM = true;
            drawSinglePanel(canvas, d.activeSessions, d.isShadowActive, d.minHour, d.amEnd);
          }
        }
        if (!d.drawnPM && pmPanels[i]) {
          const canvas = pmPanels[i].querySelector('.active-hours-panel-canvas');
          if (canvas && canvas.clientWidth >= 30) {
            d.drawnPM = true;
            drawSinglePanel(canvas, d.activeSessions, d.isShadowActive, d.pmStart, d.pmEnd);
          }
        }
      }
    });
  }

  const maxScroll = Math.max(0, amEl.scrollWidth - amEl.clientWidth);
  const clampedScroll = Math.min(prevScroll, maxScroll);
  amEl.scrollLeft = clampedScroll;
  pmEl.scrollLeft = clampedScroll;

  amEl._activeHoursRedraw = drawVisibleActiveHoursPanels;
  let _syncSource = null;
  let _syncRaf = null;
  const syncPairedScroll = (fromEl, toEl) => {
    if (_syncSource && _syncSource !== fromEl) return;
    const targetX = fromEl.scrollLeft;
    if (Math.abs((toEl.scrollLeft || 0) - targetX) >= 1) {
      _syncSource = fromEl;
      toEl.scrollLeft = targetX;
      if (_syncRaf) cancelAnimationFrame(_syncRaf);
      _syncRaf = requestAnimationFrame(() => {
        _syncSource = null;
        _syncRaf = null;
      });
    }
    if (typeof amEl._activeHoursRedraw === 'function') amEl._activeHoursRedraw();
  };

  if (!amEl._activeHoursScrollBound) {
    amEl._activeHoursScrollBound = true;
    amEl.addEventListener('scroll', function () {
      syncPairedScroll(amEl, pmEl);
    }, { passive: true });
  }
  if (!pmEl._activeHoursScrollBound) {
    pmEl._activeHoursScrollBound = true;
    pmEl.addEventListener('scroll', function () {
      syncPairedScroll(pmEl, amEl);
    }, { passive: true });
  }

  if (typeof bindCardSidewaysScroll === 'function') {
    bindCardSidewaysScroll(amEl, null, { syncEl: pmEl });
  }

  amEl._activeHoursLastW = amEl.clientWidth || 0;
  if (!amEl._activeHoursResizeObserved && typeof ResizeObserver !== 'undefined') {
    amEl._activeHoursResizeObserved = true;
    const ro = new ResizeObserver(() => {
      const nw = Math.round(amEl.clientWidth || 0);
      if (nw >= 40 && Math.abs(nw - (amEl._activeHoursLastW || 0)) > 6) {
        amEl._activeHoursLastW = nw;
        if (typeof amEl._activeHoursRedraw === 'function') amEl._activeHoursRedraw();
      }
    });
    ro.observe(amEl);
  }

  drawVisibleActiveHoursPanels();
}

function renderActiveHoursChart(rawSessions) {
  if (typeof buildMultiDaySessionHistory === 'function') {
    const groups = buildMultiDaySessionHistory(rawSessions, null, null);
    renderActiveHoursCards(groups);
  } else {
    renderActiveHoursCards([{ dateKey: 'today', displayDate: 'Today', dayOfWeek: '', isToday: true, sessions: rawSessions || [] }]);
  }
}

async function loadActiveHoursChart() {
  const cachedWatch = (typeof getFromIndexedDB === 'function')
    ? await getFromIndexedDB('watchData').catch(() => null)
    : null;
  const cachedDaily = (typeof getFromIndexedDB === 'function')
    ? await getFromIndexedDB('dailyData').catch(() => null)
    : null;

  if ((Array.isArray(cachedWatch) && cachedWatch.length > 0) || (Array.isArray(cachedDaily) && cachedDaily.length > 1)) {
    if (typeof buildMultiDaySessionHistory === 'function') {
      renderActiveHoursCards(buildMultiDaySessionHistory(cachedWatch || [], null, cachedDaily || []));
    } else {
      renderActiveHoursChart(cachedWatch || []);
    }
  }

  try {
    const rawSessions = await fetchBackendJson('action=getWatchData');
    if (Array.isArray(rawSessions) && typeof saveToIndexedDB === 'function') {
      saveToIndexedDB('watchData', rawSessions);
    }
    if (typeof fetchMultiDaySessionHistory === 'function') {
      const dayGroups = await fetchMultiDaySessionHistory(rawSessions, cachedDaily);
      renderActiveHoursCards(dayGroups);
    } else {
      renderActiveHoursChart(rawSessions);
    }
  } catch (err) {
    console.warn('Active hours refresh fallback:', err && err.message ? err.message : err);
    if (typeof buildMultiDaySessionHistory === 'function') {
      renderActiveHoursCards(buildMultiDaySessionHistory(Array.isArray(cachedWatch) ? cachedWatch : [], null, cachedDaily || []));
    } else if (!Array.isArray(cachedWatch) || cachedWatch.length === 0) {
      renderActiveHoursChart([]);
    }
  }
}

    function drawDailyAnalyticsChart(rawData, chartDivId, themeColors) {
      themeColors = themeColors || getThemeColors();
      const containerEl = document.getElementById(chartDivId);
      if (!containerEl) return;

      const today = new Date();
      const todayKey = today.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });

      const extractRowSessions = (row) => {
        const list = [];
        if (!row) return list;
        for (let j = 1; j < row.length; j += 3) {
          const hrs = row[j];
          const color = row[j + 1];
          if (typeof hrs === 'number' && hrs > 0) {
            list.push({ hrs, color: (color && typeof color === 'string' && color.startsWith('#')) ? color : themeColors.primary });
          }
        }
        return list;
      };

      const pastPanels = [];
      let todayPanel = null;

      if (Array.isArray(rawData) && rawData.length > 1) {
        for (let i = rawData.length - 1; i >= 1; i--) {
          const row = rawData[i];
          if (!row || !row[0] || row[0] === 'Error') continue;
          const sessions = extractRowSessions(row);
          if (sessions.length === 0) continue;
          if (row[0] === todayKey && !todayPanel) {
            todayPanel = { label: `Today · ${todayKey}`, sessions, isShadow: false };
          } else {
            pastPanels.push({ label: String(row[0]), sessions, isShadow: false });
          }
        }
      }

      if (!todayPanel) {
        const fallbackShadows = getShadowSessionsForDay().map(s => ({ hrs: s.hrs, color: themeColors.primary }));
        todayPanel = { label: `Today · ${todayKey}`, sessions: fallbackShadows, isShadow: true };
      }

      const dayPanels = [todayPanel, ...pastPanels.slice(0, 89)];

      if (dayPanels.length <= 1) {
        const fallbackShadows = getShadowSessionsForDay().map(s => ({ hrs: s.hrs, color: themeColors.primary }));
        for (let d = 1; d <= 6; d++) {
          const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() - d);
          dayPanels.push({
            label: dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }),
            sessions: fallbackShadows,
            isShadow: true
          });
        }
      }

      const prevScrollLeft = containerEl.scrollLeft || 0;
      containerEl.classList.add('sideways-scroll-strip', 'daily-analytics-strip');

      containerEl.innerHTML = dayPanels.map((panel, idx) => {
        const totalHrs = panel.sessions.reduce((sum, s) => sum + s.hrs, 0);
        const totalStr = _formatShortHours(totalHrs) + (panel.isShadow ? ' (Preview)' : '');
        return `
          <div class="daily-day-panel" data-panel-idx="${idx}">
            <div class="daily-panel-date"><span>${panel.label}</span><span>${totalStr}</span></div>
            <div class="daily-panel-chart"></div>
          </div>`;
      }).join('');

      const panelNodes = containerEl.querySelectorAll('.daily-day-panel');
      const drawnFlags = new Array(dayPanels.length).fill(false);

      const drawSingleDailyPanel = (idx) => {
        if (drawnFlags[idx]) return;
        const panel = dayPanels[idx];
        const node = panelNodes[idx];
        const chartEl = node ? node.querySelector('.daily-panel-chart') : null;
        if (!panel || !chartEl || chartEl.clientWidth < 40) return;

        drawnFlags[idx] = true;
        let globalMax = 0;
        const finalData = [['Session', 'Hours', { role: 'style' }, { role: 'annotation' }]];
        panel.sessions.forEach((s, sIdx) => {
          const mins = Math.round(s.hrs * 60);
          const style = panel.isShadow
            ? `color: ${s.color}; fill-opacity: 0.45`
            : `color: ${s.color}; fill-opacity: 0.8`;
          const annot = (Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm') + (panel.isShadow ? ' (Shadow)' : '');
          finalData.push(['S' + (sIdx + 1), s.hrs, style, annot]);
          if (s.hrs > globalMax) globalMax = s.hrs;
        });

        const chartData = google.visualization.arrayToDataTable(finalData);
        const options = {
          legend: 'none',
          backgroundColor: 'transparent',
          chartArea: { width: '95%', height: '82%', top: 14, bottom: 24 },
          bar: { groupWidth: '70%' },
          vAxis: { gridlines: { color: 'transparent' }, baselineColor: themeColors.primary, viewWindow: { min: 0, max: globalMax > 0 ? (globalMax * 1.15) : 1 }, textPosition: 'none' },
          hAxis: { textStyle: { fontSize: 8, color: themeColors.primary }, baselineColor: 'transparent', gridlines: { color: 'transparent' } },
          annotations: { alwaysOutside: true, textStyle: { fontSize: 10, bold: true, color: themeColors.primary }, stem: { color: 'transparent', length: 0 } },
          animation: { startup: true, duration: 260, easing: 'out' }
        };
        const chart = new google.visualization.ColumnChart(chartEl);
        applyTopRoundedColumnBars(chart, chartEl, 260);
        chart.draw(chartData, options);
      };

      const drawVisibleDailyPanels = () => {
        if (containerEl.clientWidth < 40) return;
        const panelW = Math.max(1, containerEl.clientWidth);
        const sl = containerEl.scrollLeft || 0;
        const firstVis = Math.max(0, Math.floor(sl / panelW) - 1);
        const lastVis = Math.min(dayPanels.length - 1, Math.max(2, Math.ceil((sl + panelW) / panelW) + 1));
        for (let i = firstVis; i <= lastVis; i++) {
          drawSingleDailyPanel(i);
        }
      };

      const maxScroll = Math.max(0, containerEl.scrollWidth - containerEl.clientWidth);
      containerEl.scrollLeft = Math.min(prevScrollLeft, maxScroll);

      if (typeof bindCardSidewaysScroll === 'function') {
        bindCardSidewaysScroll(containerEl, () => {
          if (typeof containerEl._dailyDrawVisible === 'function') containerEl._dailyDrawVisible();
        });
      }

      containerEl._dailyDrawVisible = drawVisibleDailyPanels;
      containerEl._dailyLastW = containerEl.clientWidth || 0;
      if (!containerEl._dailyResizeObserved && typeof ResizeObserver !== 'undefined') {
        containerEl._dailyResizeObserved = true;
        const ro = new ResizeObserver(() => {
          const nw = Math.round(containerEl.clientWidth || 0);
          if (nw >= 40 && Math.abs(nw - (containerEl._dailyLastW || 0)) > 6) {
            containerEl._dailyLastW = nw;
            if (typeof containerEl._dailyDrawVisible === 'function') containerEl._dailyDrawVisible();
          }
        });
        ro.observe(containerEl);
      }

      drawVisibleDailyPanels();
    }

    function drawWeeklyAnalyticsChart(rawData, chartDivId, themeColors) {
      themeColors = themeColors || getThemeColors();
      const containerEl = document.getElementById(chartDivId);
      if (!containerEl) return;

      const safeRaw = Array.isArray(rawData) && rawData.length > 0
        ? rawData
        : [['Date', 'S1 Hours', 'S1 Style', 'S1 Tooltip']];

      const toIsoKey = (dt) => {
        if (typeof _toLocalIsoDateKey === 'function') return _toLocalIsoDateKey(dt);
        return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      };

      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const currentWeekStart = new Date(todayStart.getFullYear(), todayStart.getMonth(), todayStart.getDate() - 6);

      const isoRowMap = new Map();
      const labelRowMap = new Map();
      let earliestTime = null;
      let hasRealPastWeeks = false;

      for (let i = 1; i < safeRaw.length; i++) {
        const row = safeRaw[i];
        if (!row || !row[0] || row[0] === 'Error') continue;
        const rawLabel = String(row[0]).trim();
        if (!labelRowMap.has(rawLabel)) labelRowMap.set(rawLabel, row);

        const parsed = typeof parseSessionDate === 'function' ? parseSessionDate(rawLabel) : new Date(rawLabel);
        if (parsed && !isNaN(parsed.getTime())) {
          const dayOnly = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
          const isoKey = toIsoKey(dayOnly);
          if (!isoRowMap.has(isoKey)) isoRowMap.set(isoKey, row);

          let rowHrs = 0;
          for (let j = 1; j < row.length; j += 3) {
            if (typeof row[j] === 'number' && row[j] > 0) rowHrs += row[j];
          }
          if (rowHrs > 0) {
            const ts = dayOnly.getTime();
            if (earliestTime === null || ts < earliestTime) earliestTime = ts;
            if (ts < currentWeekStart.getTime()) hasRealPastWeeks = true;
          }
        }
      }

      let totalWeeks = 4;
      if (earliestTime !== null) {
        const diffDays = Math.max(0, Math.floor((todayStart.getTime() - earliestTime) / 86400000));
        const loggedWeeks = Math.floor(diffDays / 7) + 1;
        totalWeeks = hasRealPastWeeks ? Math.min(52, Math.max(2, loggedWeeks)) : Math.max(4, loggedWeeks);
      }

      const headerCols = (safeRaw[0] && safeRaw[0].length > 1) ? safeRaw[0].slice(1) : ['S1 Hours', 'S1 Style', 'S1 Tooltip'];
      const header = [safeRaw[0] ? safeRaw[0][0] : 'Date', 'Base', { role: 'style' }, { role: 'tooltip' }, ...headerCols, { role: 'annotation' }];

      const weekPanels = [];
      for (let w = 0; w < totalWeeks; w++) {
        const weekEnd = new Date(todayStart.getFullYear(), todayStart.getMonth(), todayStart.getDate() - (w * 7));
        const weekStart = new Date(weekEnd.getFullYear(), weekEnd.getMonth(), weekEnd.getDate() - 6);
        const startLabel = weekStart.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
        const endLabel = weekEnd.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
        const rangeTitle = w === 0 ? `Last 7 Days · ${startLabel} – ${endLabel}` : `${startLabel} – ${endLabel}`;

        const data = [header];
        let globalMax = 0;
        let weekTotal = 0;
        let realDaysCount = 0;
        let isShadowWeek = false;

        const daysList = [];
        for (let d = 0; d < 7; d++) {
          const dt = new Date(weekEnd.getFullYear(), weekEnd.getMonth(), weekEnd.getDate() - d);
          const dateLabel = dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
          const isoKey = toIsoKey(dt);
          const existingRow = isoRowMap.get(isoKey) || (w === 0 ? labelRowMap.get(dateLabel) : null);

          let dailyTotal = 0;
          const sessionCols = [];
          if (existingRow) {
            for (let j = 1; j < existingRow.length; j += 3) {
              const hrs = existingRow[j];
              const style = existingRow[j + 1];
              const tip = existingRow[j + 2];
              if (typeof hrs === 'number' && hrs > 0) dailyTotal += hrs;
              sessionCols.push(hrs !== undefined ? hrs : 0);
              sessionCols.push(style || '');
              sessionCols.push(tip || '');
            }
          }
          if (dailyTotal > 0) realDaysCount++;
          daysList.push({ dateLabel, dailyTotal, sessionCols });
        }

        const useShadowForEmptyDays = (w === 0) || (!hasRealPastWeeks && realDaysCount === 0);
        if (useShadowForEmptyDays && realDaysCount === 0) isShadowWeek = true;

        daysList.forEach(item => {
          let dailyTotal = item.dailyTotal;
          const sessionCols = item.sessionCols;

          if (dailyTotal === 0) {
            if (useShadowForEmptyDays) {
              dailyTotal = 1.5;
              sessionCols.length = 0;
              sessionCols.push(1.5, `color: ${themeColors.primary}; fill-opacity: 0.35`, 'Shadow Session');
              const extraColsNeeded = Math.max(0, headerCols.length - 3);
              for (let c = 0; c < extraColsNeeded; c++) {
                sessionCols.push(0, '', '');
              }
            } else {
              sessionCols.length = 0;
              sessionCols.push(0, 'color: transparent', 'No study logged');
              const extraColsNeeded = Math.max(0, headerCols.length - 3);
              for (let c = 0; c < extraColsNeeded; c++) {
                sessionCols.push(0, '', '');
              }
            }
          } else {
            weekTotal += dailyTotal;
          }

          if (sessionCols.length > headerCols.length) {
            sessionCols.length = headerCols.length;
          }
          while (sessionCols.length < headerCols.length) {
            sessionCols.push(0, '', '');
          }

          if (dailyTotal > globalMax) globalMax = dailyTotal;
          const tm = Math.round(dailyTotal * 60);
          const annotation = (Math.floor(tm / 60) + 'h ' + (tm % 60) + 'm');

          data.push([
            item.dateLabel,
            0.05, 'none', '', // Base spacer
            ...sessionCols,
            annotation
          ]);
        });

        const headerHours = isShadowWeek && weekTotal === 0
          ? _formatShortHours(daysList.length * 1.5) + ' (Preview)'
          : _formatShortHours(weekTotal);

        weekPanels.push({
          label: rangeTitle,
          headerHours,
          data,
          globalMax
        });
      }

      const prevScrollLeft = containerEl.scrollLeft || 0;
      containerEl.classList.add('sideways-scroll-strip', 'weekly-analytics-strip');

      containerEl.innerHTML = weekPanels.map((panel, idx) => `
        <div class="weekly-day-panel" data-panel-idx="${idx}">
          <div class="weekly-panel-date"><span>${panel.label}</span><span>${panel.headerHours}</span></div>
          <div class="weekly-panel-chart"></div>
        </div>`).join('');

      const panelNodes = containerEl.querySelectorAll('.weekly-day-panel');
      const drawnFlags = new Array(weekPanels.length).fill(false);

      const drawSingleWeeklyPanel = (idx) => {
        if (drawnFlags[idx]) return;
        const panel = weekPanels[idx];
        const node = panelNodes[idx];
        const chartEl = node ? node.querySelector('.weekly-panel-chart') : null;
        if (!panel || !chartEl || chartEl.clientWidth < 40) return;

        drawnFlags[idx] = true;
        const chartData = google.visualization.arrayToDataTable(panel.data);
        const options = {
          isStacked: true,
          legend: 'none',
          backgroundColor: 'transparent',
          chartArea: { width: '95%', height: '85%', top: 10, bottom: 25 },
          bar: { groupWidth: '70%' },
          vAxis: {
            gridlines: { color: 'transparent' },
            baselineColor: themeColors.primary,
            viewWindow: { min: 0, max: panel.globalMax > 0 ? (panel.globalMax * 1.1) : 1 },
            textPosition: 'none'
          },
          hAxis: {
            textStyle: { fontSize: 8, color: themeColors.primary },
            baselineColor: 'transparent',
            gridlines: { color: 'transparent' }
          },
          annotations: {
            alwaysOutside: true,
            textStyle: { fontSize: 10, bold: true, color: themeColors.primary },
            stem: { color: 'transparent', length: 0 }
          },
          animation: { startup: true, duration: 260, easing: 'out' }
        };
        const chart = new google.visualization.ColumnChart(chartEl);
        applyTopRoundedColumnBars(chart, chartEl, 260);
        chart.draw(chartData, options);
      };

      const drawVisibleWeeklyPanels = () => {
        if (containerEl.clientWidth < 40) return;
        const panelW = Math.max(1, containerEl.clientWidth);
        const sl = containerEl.scrollLeft || 0;
        const firstVis = Math.max(0, Math.floor(sl / panelW) - 1);
        const lastVis = Math.min(weekPanels.length - 1, Math.max(2, Math.ceil((sl + panelW) / panelW) + 1));
        for (let i = firstVis; i <= lastVis; i++) {
          drawSingleWeeklyPanel(i);
        }
      };

      const maxScroll = Math.max(0, containerEl.scrollWidth - containerEl.clientWidth);
      containerEl.scrollLeft = Math.min(prevScrollLeft, maxScroll);

      containerEl._weeklyDrawVisible = drawVisibleWeeklyPanels;
      containerEl._weeklyLastW = containerEl.clientWidth || 0;
      if (!containerEl._weeklyResizeObserved && typeof ResizeObserver !== 'undefined') {
        containerEl._weeklyResizeObserved = true;
        const ro = new ResizeObserver(() => {
          const nw = Math.round(containerEl.clientWidth || 0);
          if (nw >= 40 && Math.abs(nw - (containerEl._weeklyLastW || 0)) > 6) {
            containerEl._weeklyLastW = nw;
            if (typeof containerEl._weeklyDrawVisible === 'function') containerEl._weeklyDrawVisible();
          }
        });
        ro.observe(containerEl);
      }

      if (typeof bindCardSidewaysScroll === 'function') {
        bindCardSidewaysScroll(containerEl, () => {
          if (typeof containerEl._weeklyDrawVisible === 'function') containerEl._weeklyDrawVisible();
        });
      }

      drawVisibleWeeklyPanels();
    }

    function loadChartDaily() { loadChart('Daily', 'chart_div_daily'); }
    function loadChartWeekly() { loadChart('Weekly', 'chart_div_weekly'); }

    async function loadChartDailyWithCache() {
      const cachedData = await getFromIndexedDB('dailyData');
      if (cachedData) { loadChart('Daily', 'chart_div_daily', cachedData); }
      fetchBackendJson('view=Daily').then(newData => {
        if (Array.isArray(newData)) saveToIndexedDB('dailyData', newData);
        loadChart('Daily', 'chart_div_daily', newData);
      }).catch(() => {
        const el = document.getElementById('chart_div_daily');
        if (!cachedData && el) el.innerHTML = '<div style="text-align:center;padding:20px;color:var(--danger);font-size:12px;">Error loading chart</div>';
      });
    }

    async function loadChartWeeklyWithCache() {
      const cachedData = await getFromIndexedDB('weeklyData');
      if (cachedData) { loadChart('Weekly', 'chart_div_weekly', cachedData); }
      fetchBackendJson('view=Weekly').then(newData => {
        if (Array.isArray(newData)) saveToIndexedDB('weeklyData', newData);
        loadChart('Weekly', 'chart_div_weekly', newData);
      }).catch(() => {
        const el = document.getElementById('chart_div_weekly');
        if (!cachedData && el) el.innerHTML = '<div style="text-align:center;padding:20px;color:var(--danger);font-size:12px;">Error loading chart</div>';
      });
    }
