// ============= MOST ACTIVE HOURS, DAILY ANALYTICS & WEEKLY ANALYTICS =============

let _chartTopRoundClipSeq = 0;

function applyTopRoundedColumnBars(chart, containerEl, animDuration = 600) {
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

function renderActiveHoursChart(rawSessions) {
  const sessions = (typeof mergeContinuousSessions === 'function')
    ? mergeContinuousSessions(rawSessions)
    : (Array.isArray(rawSessions) ? rawSessions : []);

  const activeSessions = (sessions && sessions.length > 0) ? sessions : getShadowSessionsForDay();
  const isShadowActive = (!sessions || sessions.length === 0);

  let minHour = 24, maxHour = 0;
  activeSessions.forEach(sess => {
    if (typeof sess.hrs !== 'number' || sess.hrs <= 0) return;
    minHour = Math.min(minHour, Math.floor(sess.start));
    maxHour = Math.max(maxHour, Math.ceil(sess.start + sess.hrs));
  });
  if (minHour === 24) { minHour = 8; maxHour = 18; }

  const hourlyStudy = {};
  for (let h = minHour; h < maxHour; h++) hourlyStudy[h] = 0;

  activeSessions.forEach(sess => {
    if (typeof sess.hrs !== 'number' || sess.hrs <= 0) return;
    for (let h = minHour; h < maxHour; h++) {
      const overlap = Math.min(sess.start + sess.hrs, h + 1) - Math.max(sess.start, h);
      if (overlap > 0) hourlyStudy[h] += overlap;
    }
  });

  const themeColors = getThemeColors();
  const mid = 12; // Split at noon

  function drawChart(containerId, fromHour, toHour) {
    const chartData = [['Hour', 'Hours', { role: 'style' }]];
    const barCount = toHour - fromHour;
    for (let h = fromHour; h < toHour; h++) {
      const hrs = parseFloat((hourlyStudy[h] || 0).toFixed(1));
      const colorStyle = isShadowActive
        ? (hrs > 0 ? 'rgba(252, 76, 2, 0.45)' : 'rgba(0,0,0,0.06)')
        : (hrs > 0 ? '#FC4C02' : 'rgba(0,0,0,0.1)');
      chartData.push([String(h).padStart(2, '0') + ':00', hrs > 0 ? hrs : 0.5, `color: ${colorStyle}`]);
    }
    whenGoogleChartsLoaded(() => {
      const el = document.getElementById(containerId);
      if (!el) return;
      const dataTable = google.visualization.arrayToDataTable(chartData);
      const chart = new google.visualization.ColumnChart(el);
      applyTopRoundedColumnBars(chart, el, 500);
      chart.draw(dataTable, {
        legend: 'none',
        backgroundColor: 'transparent',
        chartArea: { left: 30, top: 5, right: 5, bottom: 22, width: '92%', height: '78%' },
        bar: { groupWidth: barCount > 8 ? '55%' : '70%' },
        vAxis: { textPosition: 'none', gridlines: { color: 'rgba(0,0,0,0.04)' }, baselineColor: 'transparent' },
        hAxis: { textStyle: { fontSize: 8, color: themeColors.text }, slantedText: barCount > 6, slantedTextAngle: 30, showTextEvery: barCount > 10 ? 2 : 1, gridlines: { color: 'transparent' } },
        animation: { startup: true, duration: 500, easing: 'out' }
      });
    });
  }

  drawChart('activeHoursChartAM', minHour, Math.min(maxHour, mid));
  drawChart('activeHoursChartPM', Math.max(minHour, mid), maxHour);
}

async function loadActiveHoursChart() {
  const cachedWatch = (typeof getFromIndexedDB === 'function')
    ? await getFromIndexedDB('watchData').catch(() => null)
    : null;
  if (Array.isArray(cachedWatch) && cachedWatch.length > 0) {
    renderActiveHoursChart(cachedWatch);
  }
  try {
    const rawSessions = await fetchBackendJson('action=getWatchData');
    if (Array.isArray(rawSessions) && typeof saveToIndexedDB === 'function') {
      saveToIndexedDB('watchData', rawSessions);
    }
    renderActiveHoursChart(rawSessions);
  } catch (err) {
    console.warn('Active hours refresh fallback:', err && err.message ? err.message : err);
    if (!Array.isArray(cachedWatch) || cachedWatch.length === 0) {
      renderActiveHoursChart([]);
    }
  }
}

    function drawDailyAnalyticsChart(rawData, chartDivId, themeColors) {
      themeColors = themeColors || getThemeColors();
      let finalData = [];
      let globalMax = 0;

      const today = new Date();
      const todayKey = today.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
      let todayRow = rawData.find(row => row && row[0] === todayKey);
      let sessionsToDraw = [];

      if (todayRow) {
        for (let j = 1; j < todayRow.length; j += 3) {
          let hrs = todayRow[j];
          let color = todayRow[j + 1];
          if (typeof hrs === 'number' && hrs > 0) {
            sessionsToDraw.push({ hrs, color: (color && color.startsWith('#')) ? color : themeColors.primary, isShadow: false });
          }
        }
      }
      
      // Shadow fallback from past logs if no session today
      if (sessionsToDraw.length === 0) {
        for (let i = rawData.length - 1; i >= 1; i--) {
          const prevRow = rawData[i];
          if (prevRow) {
            for (let j = 1; j < prevRow.length; j += 3) {
              let hrs = prevRow[j];
              let color = prevRow[j + 1];
              if (typeof hrs === 'number' && hrs > 0) {
                sessionsToDraw.push({ hrs, color: (color && color.startsWith('#')) ? color : themeColors.primary, isShadow: true });
              }
            }
            if (sessionsToDraw.length > 0) break;
          }
        }
      }

      if (sessionsToDraw.length === 0) {
        const fallbackShadows = getShadowSessionsForDay();
        fallbackShadows.forEach(s => {
          sessionsToDraw.push({ hrs: s.hrs, color: themeColors.primary, isShadow: true });
        });
      }

      finalData.push(['Session', 'Hours', { role: 'style' }, { role: 'annotation' }]);
      sessionsToDraw.forEach((s, idx) => {
        let mins = Math.round(s.hrs * 60);
        let style = s.isShadow ? `color: ${s.color}; fill-opacity: 0.45` : `color: ${s.color}; fill-opacity: 0.8`;
        let annot = (Math.floor(mins/60) + "h " + (mins%60) + "m") + (s.isShadow ? ' (Shadow)' : '');
        finalData.push(['S' + (idx + 1), s.hrs, style, annot]);
        if (s.hrs > globalMax) globalMax = s.hrs;
      });

      const chartData = google.visualization.arrayToDataTable(finalData);
      const options = {
        legend: 'none', backgroundColor: 'transparent', chartArea: { width: '95%', height: '85%', top: 10, bottom: 25 },
        bar: { groupWidth: '70%' }, vAxis: { gridlines: { color: 'transparent' }, baselineColor: themeColors.primary, viewWindow: { min: 0, max: globalMax > 0 ? (globalMax * 1.1) : 1 }, textPosition: 'none' },
        hAxis: { textStyle: { fontSize: 8, color: themeColors.primary }, baselineColor: 'transparent', gridlines: { color: 'transparent' } },
        annotations: { alwaysOutside: true, textStyle: { fontSize: 10, bold: true, color: themeColors.primary }, stem: { color: 'transparent', length: 0 } },
        animation: { startup: true, duration: 600, easing: 'out' }
      };
      const containerEl = document.getElementById(chartDivId);
      if (containerEl) {
        const chart = new google.visualization.ColumnChart(containerEl);
        applyTopRoundedColumnBars(chart, containerEl, 600);
        chart.draw(chartData, options);
      }
    }

    function drawWeeklyAnalyticsChart(rawData, chartDivId, themeColors) {
      themeColors = themeColors || getThemeColors();
      let globalMax = 0;

      const rowMap = new Map();
      for (let i = 1; i < rawData.length; i++) {
        if (rawData[i] && rawData[i][0]) rowMap.set(rawData[i][0], rawData[i]);
      }

      const last7CalendarDates = [];
      const now = new Date();
      for (let d = 6; d >= 0; d--) {
        const dt = new Date(now);
        dt.setDate(now.getDate() - d);
        last7CalendarDates.push(dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }));
      }

      const headerCols = (rawData[0] && rawData[0].length > 1) ? rawData[0].slice(1) : ["S1 Hours", "S1 Style", "S1 Tooltip"];
      const header = [rawData[0] ? rawData[0][0] : 'Date', "Base", { role: "style" }, { role: "tooltip" }, ...headerCols, { role: "annotation" }];
      const data = [header];

      last7CalendarDates.forEach(dateStr => {
        const existingRow = rowMap.get(dateStr);
        let dailyTotal = 0;
        const sessionCols = [];

        if (existingRow) {
          for (let j = 1; j < existingRow.length; j += 3) {
            const hrs = existingRow[j];
            const style = existingRow[j + 1];
            const tip = existingRow[j + 2];
            if (typeof hrs === 'number') dailyTotal += hrs;
            sessionCols.push(hrs !== undefined ? hrs : 0);
            sessionCols.push(style || '');
            sessionCols.push(tip || '');
          }
        }

        // Fill shadow session data if day has 0 logged hours
        if (dailyTotal === 0) {
          dailyTotal = 1.5;
          sessionCols.length = 0;
          sessionCols.push(1.5, `color: ${themeColors.primary}; fill-opacity: 0.35`, 'Shadow Session');
          const extraColsNeeded = Math.max(0, headerCols.length - 3);
          for (let c = 0; c < extraColsNeeded; c++) {
            sessionCols.push(0, '', '');
          }
        }

        if (dailyTotal > globalMax) globalMax = dailyTotal;
        const tm = Math.round(dailyTotal * 60);
        const annotation = (Math.floor(tm / 60) + "h " + (tm % 60) + "m");

        data.push([
          dateStr,
          0.05, 'none', '', // Base spacer
          ...sessionCols,
          annotation
        ]);
      });

      const chartData = google.visualization.arrayToDataTable(data);
      const options = {
        isStacked: true, legend: 'none', backgroundColor: 'transparent', chartArea: { width: '95%', height: '85%', top: 10, bottom: 25 },
        bar: { groupWidth: '70%' }, vAxis: { gridlines: { color: 'transparent' }, baselineColor: themeColors.primary, viewWindow: { min: 0, max: globalMax > 0 ? (globalMax * 1.1) : 1 }, textPosition: 'none' },
        hAxis: { textStyle: { fontSize: 8, color: themeColors.primary }, baselineColor: 'transparent', gridlines: { color: 'transparent' } },
        annotations: { alwaysOutside: true, textStyle: { fontSize: 10, bold: true, color: themeColors.primary }, stem: { color: 'transparent', length: 0 } },
        animation: { startup: true, duration: 600, easing: 'out' }
      };
      const containerEl = document.getElementById(chartDivId);
      if (containerEl) {
        const chart = new google.visualization.ColumnChart(containerEl);
        applyTopRoundedColumnBars(chart, containerEl, 600);
        chart.draw(chartData, options);
      }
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
