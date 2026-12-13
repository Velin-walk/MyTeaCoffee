// ============= MONTHLY ANALYTICS, WEEKLY SESSIONS PATTERN, DAILY PROGRESS & KNOWLEDGE MOUNTAIN =============

    function _buildMonotoneSplinePath(pts) {
      if (!pts || pts.length === 0) return '';
      if (pts.length === 1) return `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
      const n = pts.length;
      const d = new Array(n - 1);
      const m = new Array(n);

      for (let i = 0; i < n - 1; i++) {
        const dx = pts[i + 1].x - pts[i].x;
        d[i] = dx > 0 ? (pts[i + 1].y - pts[i].y) / dx : 0;
      }
      m[0] = d[0];
      for (let i = 1; i < n - 1; i++) {
        if (d[i - 1] * d[i] <= 0) {
          m[i] = 0;
        } else {
          const dx0 = pts[i].x - pts[i - 1].x;
          const dx1 = pts[i + 1].x - pts[i].x;
          const w1 = 2 * dx1 + dx0;
          const w2 = dx1 + 2 * dx0;
          m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
        }
      }
      m[n - 1] = d[n - 2];

      for (let i = 0; i < n - 1; i++) {
        if (Math.abs(d[i]) < 1e-6) {
          m[i] = 0;
          m[i + 1] = 0;
        } else {
          const a = m[i] / d[i];
          const b = m[i + 1] / d[i];
          const s = a * a + b * b;
          if (s > 9) {
            const t = 3 / Math.sqrt(s);
            m[i] = t * a * d[i];
            m[i + 1] = t * b * d[i];
          }
        }
      }

      let path = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`;
      for (let i = 0; i < n - 1; i++) {
        const h = (pts[i + 1].x - pts[i].x) / 3;
        const cp1x = pts[i].x + h;
        const cp1y = pts[i].y + h * m[i];
        const cp2x = pts[i + 1].x - h;
        const cp2y = pts[i + 1].y - h * m[i + 1];
        path += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${pts[i + 1].x.toFixed(2)} ${pts[i + 1].y.toFixed(2)}`;
      }
      return path;
    }

    function _formatMonthlyHours(decimalHours) {
      if (typeof formatHours === 'function') return formatHours(decimalHours);
      const h = Math.floor(decimalHours);
      const m = Math.round((decimalHours % 1) * 60);
      return h > 0 ? `${h}h ${m}m` : `${m}m`;
    }

    function drawMonthlyAnalyticsChart(rawData, chartDivId, themeColors) {
      themeColors = themeColors || getThemeColors();
      const entries = [];
      let globalMax = 0;

      const allRows = Array.isArray(rawData) && rawData.length > 1
        ? rawData.slice(1).filter(row => row && row[0] && row[0] !== 'Error')
        : [];

      if (allRows.length === 0) {
        const now = new Date();
        for (let d = 0; d < 60; d++) {
          const dt = new Date(now);
          dt.setDate(now.getDate() - d);
          const dateStr = dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
          const shadowHours = parseFloat((1.5 + (d % 3) * 0.8).toFixed(1));
          entries.push({ date: dateStr, hours: shadowHours, actualHours: 0, isShadow: true });
          if (shadowHours > globalMax) globalMax = shadowHours;
        }
      } else {
        for (let i = allRows.length - 1; i >= 0; i--) {
          const row = allRows[i];
          const dateStr = row[0];
          let dailyTotal = 0;
          for (let j = 1; j < row.length; j += 3) {
            if (typeof row[j] === 'number') dailyTotal += row[j];
          }
          if (dailyTotal === 0) {
            entries.push({ date: dateStr, hours: 1.8, actualHours: 0, isShadow: true });
            if (1.8 > globalMax) globalMax = 1.8;
          } else {
            entries.push({ date: dateStr, hours: dailyTotal, actualHours: dailyTotal, isShadow: false });
            if (dailyTotal > globalMax) globalMax = dailyTotal;
          }
        }
      }

      // Compute 30-day summary KPIs from recent entries (newest are at the start)
      const kpiEntries = entries.slice(0, 30);
      const loggedEntries = kpiEntries.filter(e => !e.isShadow);
      const useReal = loggedEntries.length > 0;
      const statSource = useReal ? loggedEntries : kpiEntries;
      const totalLoggedHrs = statSource.reduce((sum, e) => sum + e.hours, 0);
      const avgHrs = kpiEntries.length > 0 ? (totalLoggedHrs / kpiEntries.length) : 0;
      let peakEntry = statSource[0] || { hours: 0, date: '' };
      statSource.forEach(e => { if (e.hours > peakEntry.hours) peakEntry = e; });
      const overallPeak = entries.reduce((best, e) => (!e.isShadow && e.hours > best.hours) ? e : best, peakEntry);
      const goalDays = loggedEntries.filter(e => e.hours >= 6).length;

      const heroTotalEl = document.getElementById('monthlyHeroTotal');
      const heroSubEl = document.getElementById('monthlyHeroSub');
      const statAvgEl = document.getElementById('monthlyStatAvg');
      const statPeakEl = document.getElementById('monthlyStatPeak');
      const statActiveEl = document.getElementById('monthlyStatActive');
      const statGoalDaysEl = document.getElementById('monthlyStatGoalDays');

      if (heroTotalEl) heroTotalEl.textContent = _formatMonthlyHours(totalLoggedHrs);
      if (heroSubEl) heroSubEl.textContent = useReal ? `${kpiEntries.length}-day total` : `${kpiEntries.length}-day preview`;
      if (statAvgEl) statAvgEl.textContent = avgHrs.toFixed(1) + 'h';
      if (statPeakEl) statPeakEl.textContent = peakEntry.hours.toFixed(1) + 'h';
      if (statActiveEl) statActiveEl.textContent = `${loggedEntries.length}/${kpiEntries.length}`;
      if (statGoalDaysEl) statGoalDaysEl.textContent = String(goalDays);

      const containerEl = document.getElementById(chartDivId);
      if (!containerEl) return;

      const viewW = Math.max(280, Math.round(containerEl.clientWidth || 400));
      const boxH = Math.max(200, Math.round(containerEl.clientHeight || 295));
      const padLeft = 32;
      const innerPadLeft = 10;
      const innerPadRight = 16;
      const padTop = 14;
      const padBottom = 26;
      const viewportW = Math.max(120, viewW - padLeft);
      const visiblePlotW = Math.max(80, viewportW - innerPadLeft - innerPadRight);
      const stepPx = Math.max(20, visiblePlotW / 14);
      const plotW = entries.length <= 1 ? visiblePlotW : Math.max(visiblePlotW, (entries.length - 1) * stepPx);
      const innerSvgW = innerPadLeft + plotW + innerPadRight;
      const plotH = Math.max(80, boxH - padTop - padBottom);

      const baseStep = globalMax <= 12 ? 2 : Math.ceil(globalMax / 6);
      const yStep = Math.max(2, baseStep);
      const yMax = Math.max(12, Math.ceil((globalMax * 1.12) / yStep) * yStep);

      const yFor = (val) => padTop + plotH - (Math.max(0, val) / yMax) * plotH;
      const xFor = (idx) => entries.length <= 1
        ? innerPadLeft + plotW / 2
        : innerPadLeft + (idx / (entries.length - 1)) * plotW;

      const pts = entries.map((e, idx) => ({
        x: xFor(idx),
        y: yFor(e.hours),
        hours: e.hours,
        date: e.date,
        isShadow: e.isShadow,
        isPeak: !e.isShadow && overallPeak === e && e.hours > 0
      }));

      const linePath = _buildMonotoneSplinePath(pts);
      const baselineY = padTop + plotH;
      const areaPath = pts.length > 0
        ? `${linePath} L ${pts[pts.length - 1].x.toFixed(2)} ${baselineY.toFixed(2)} L ${pts[0].x.toFixed(2)} ${baselineY.toFixed(2)} Z`
        : '';

      const tiers = [
        { key: 'consistent', label: 'Consistent', color: '#eab308', textColor: '#ca8a04', minH: 0, maxH: 4, labelH: 3, topOpacity: 0.26, botOpacity: 0.03, strokeW: 1.7 },
        { key: 'driven', label: 'Driven', color: '#2563eb', textColor: '#2563eb', minH: 4, maxH: 6, labelH: 5, topOpacity: 0.28, botOpacity: 0.12, strokeW: 1.75 },
        { key: 'goal', label: 'Goal', color: '#16a34a', textColor: '#16a34a', minH: 6, maxH: 8, labelH: 7, topOpacity: 0.34, botOpacity: 0.16, strokeW: 1.85 },
        { key: 'focused', label: 'Focused', color: '#6b7280', textColor: '#6b7280', minH: 8, maxH: 10, labelH: 9, topOpacity: 0.28, botOpacity: 0.14, strokeW: 1.85 },
        { key: 'devil', label: 'Devil', color: '#f97316', textColor: '#f97316', minH: 10, maxH: yMax, labelH: 11, topOpacity: 0.38, botOpacity: 0.20, strokeW: 2.0 }
      ];
      const getTierForHours = (hrs) => {
        if (hrs <= 4) return tiers[0];
        if (hrs <= 6) return tiers[1];
        if (hrs <= 8) return tiers[2];
        if (hrs <= 10) return tiers[3];
        return tiers[4];
      };

      // Horizontal gridlines in scrollable plot & fixed Y-axis labels
      let yAxisHtml = '';
      let gridHtml = '';
      for (let v = 0; v <= yMax; v += yStep) {
        const gy = yFor(v).toFixed(2);
        const isBase = v === 0;
        gridHtml += `<line x1="0" y1="${gy}" x2="${innerSvgW - innerPadRight}" y2="${gy}" stroke="var(--border-color)" stroke-width="${isBase ? 1.2 : 1}" ${isBase ? '' : 'stroke-dasharray="3 4"'} opacity="${isBase ? 0.9 : 0.7}" />`;
        yAxisHtml += `<text x="${padLeft - 6}" y="${(parseFloat(gy) + 3).toFixed(2)}" text-anchor="end" font-size="9.5" font-weight="600" fill="var(--text-tertiary)" style="font-variant-numeric: tabular-nums;">${v}h</text>`;
      }

      // Tier boundary horizontal lines & fixed right-side tier labels
      let tierLinesHtml = '';
      let tierLabelsHtml = '';
      tiers.forEach((tier) => {
        if (tier.key !== 'devil' && tier.maxH <= yMax) {
          const ly = yFor(tier.maxH).toFixed(2);
          tierLinesHtml += `<line x1="0" y1="${ly}" x2="${innerSvgW - innerPadRight}" y2="${ly}" stroke="${tier.color}" stroke-width="1.25" stroke-dasharray="4 4" opacity="0.72" />`;
        }
        const labelY = Math.max(padTop + 9, yFor(tier.labelH) + 3);
        tierLabelsHtml += `<text x="64" y="${labelY.toFixed(2)}" text-anchor="end" font-size="9" font-weight="700" fill="${tier.textColor}" stroke="var(--card-bg)" stroke-width="3" paint-order="stroke" opacity="0.95">${tier.label}</text>`;
      });

      // X-axis date ticks spaced cleanly from newest (left) onward so labels never overlap
      let xAxisHtml = '';
      if (pts.length > 0) {
        const tickIndices = [];
        let lastTickX = -Infinity;
        for (let i = 0; i < pts.length; i++) {
          if (i === 0 || (pts[i].x - lastTickX) >= 68) {
            tickIndices.push(i);
            lastTickX = pts[i].x;
          }
        }
        tickIndices.forEach(idx => {
          const p = pts[idx];
          const anchor = idx === 0 ? 'start' : (idx === pts.length - 1 ? 'end' : 'middle');
          xAxisHtml += `<text x="${p.x.toFixed(2)}" y="${(boxH - 6).toFixed(2)}" text-anchor="${anchor}" font-size="9.5" font-weight="600" fill="var(--text-secondary)">${p.date}</text>`;
        });
      }

      // Points & invisible hover slices
      const sliceHalf = entries.length > 1 ? (plotW / (entries.length - 1)) / 2 : plotW / 2;
      let dotsHtml = '';
      let hitsHtml = '';
      const hasRealAny = entries.some(e => !e.isShadow);
      pts.forEach((p, idx) => {
        const tier = getTierForHours(p.hours);
        const dotColor = p.isShadow ? 'var(--text-tertiary)' : tier.color;
        const dotOpacity = p.isShadow ? '0.45' : '1';
        const baseR = p.isPeak ? 4.2 : (p.hours >= 6 ? 3.8 : 2.9);
        const ringHtml = p.isPeak
          ? `<circle cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="8" fill="${dotColor}" opacity="0.16" pointer-events="none" />`
          : '';
        dotsHtml += `
          ${ringHtml}
          <circle class="monthly-dot" data-idx="${idx}" data-base-r="${baseR}" cx="${p.x.toFixed(2)}" cy="${p.y.toFixed(2)}" r="${baseR}" fill="${dotColor}" fill-opacity="${dotOpacity}" stroke="var(--card-bg)" stroke-width="1.8" />`;

        const hitX = Math.max(0, p.x - sliceHalf);
        const hitRight = Math.min(innerSvgW, p.x + sliceHalf);
        hitsHtml += `<rect class="monthly-dot-hit" data-idx="${idx}" x="${hitX.toFixed(2)}" y="${padTop}" width="${Math.max(8, hitRight - hitX).toFixed(2)}" height="${plotH}" fill="transparent" />`;
      });

      let tierDefsHtml = '';
      let areaFillHtml = '';
      let lineStrokeHtml = '';
      const lineOpacity = hasRealAny ? 1 : 0.65;

      tiers.forEach((tier) => {
        const tGradId = `monthlyTierGrad_${tier.key}_${chartDivId}`;
        const tClipId = `monthlyTierClip_${tier.key}_${chartDivId}`;
        const clipTop = tier.key === 'devil' ? 0 : yFor(tier.maxH);
        const clipBot = tier.key === 'consistent' ? boxH : yFor(tier.minH);
        const clipH = Math.max(0, clipBot - clipTop);

        tierDefsHtml += `
              <linearGradient id="${tGradId}" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="${tier.color}" stop-opacity="${tier.topOpacity}" />
                <stop offset="100%" stop-color="${tier.color}" stop-opacity="${tier.botOpacity}" />
              </linearGradient>
              <clipPath id="${tClipId}">
                <rect x="0" y="${clipTop.toFixed(2)}" width="${innerSvgW}" height="${clipH.toFixed(2)}" />
              </clipPath>`;

        if (areaPath && clipH > 0) {
          areaFillHtml += `<path class="monthly-curve-area" d="${areaPath}" fill="url(#${tGradId})" clip-path="url(#${tClipId})" />`;
        }
        if (linePath && clipH > 0) {
          lineStrokeHtml += `<path class="monthly-curve-line" d="${linePath}" fill="none" stroke="${tier.color}" stroke-width="${tier.strokeW}" stroke-linecap="round" stroke-linejoin="round" opacity="${lineOpacity}" clip-path="url(#${tClipId})" />`;
        }
      });

      containerEl.innerHTML = `
        <svg class="monthly-yaxis-svg" width="${padLeft}" height="${boxH}" viewBox="0 0 ${padLeft} ${boxH}" aria-hidden="true">
          ${yAxisHtml}
        </svg>
        <svg class="monthly-tiers-svg" width="68" height="${boxH}" viewBox="0 0 68 ${boxH}" aria-hidden="true">
          ${tierLabelsHtml}
        </svg>
        <div class="monthly-scroll-viewport sideways-scroll-strip" style="margin-left: ${padLeft}px; width: calc(100% - ${padLeft}px);">
          <svg class="monthly-svg-chart" width="${innerSvgW}" height="${boxH}" viewBox="0 0 ${innerSvgW} ${boxH}" style="width: ${innerSvgW}px; min-width: ${innerSvgW}px;" role="img" aria-label="Monthly study analytics chart">
            <defs>${tierDefsHtml}
            </defs>
            ${gridHtml}
            ${tierLinesHtml}
            ${areaFillHtml}
            ${lineStrokeHtml}
            <line class="monthly-hover-guide" x1="0" y1="${padTop}" x2="0" y2="${baselineY}" stroke="var(--text-tertiary)" stroke-width="1" stroke-dasharray="2 3" opacity="0" />
            ${dotsHtml}
            ${xAxisHtml}
            ${hitsHtml}
          </svg>
        </div>
        <div class="monthly-chart-tooltip" role="status" aria-live="polite"></div>`;

      const scrollViewport = containerEl.querySelector('.monthly-scroll-viewport');
      const svgEl = containerEl.querySelector('.monthly-svg-chart');
      const guideEl = containerEl.querySelector('.monthly-hover-guide');
      const tooltipEl = containerEl.querySelector('.monthly-chart-tooltip');
      const dots = containerEl.querySelectorAll('.monthly-dot');
      const hits = containerEl.querySelectorAll('.monthly-dot-hit');
      let activeIdx = -1;

      const clearHover = () => {
        if (activeIdx >= 0 && dots[activeIdx]) {
          dots[activeIdx].setAttribute('r', dots[activeIdx].dataset.baseR || '3');
        }
        activeIdx = -1;
        if (guideEl) guideEl.setAttribute('opacity', '0');
        if (tooltipEl) tooltipEl.classList.remove('visible');
      };

      const showPoint = (idx) => {
        const p = pts[idx];
        if (!p || !svgEl || !tooltipEl) return;
        if (activeIdx >= 0 && activeIdx !== idx && dots[activeIdx]) {
          dots[activeIdx].setAttribute('r', dots[activeIdx].dataset.baseR || '3');
        }
        activeIdx = idx;
        if (dots[idx]) dots[idx].setAttribute('r', '5.5');
        if (guideEl) {
          guideEl.setAttribute('x1', p.x.toFixed(2));
          guideEl.setAttribute('x2', p.x.toFixed(2));
          guideEl.setAttribute('opacity', '0.65');
        }
        const hrsText = _formatMonthlyHours(p.hours);
        const tag = p.isShadow ? ' · Preview' : (p.hours >= 6 ? ' · Goal' : '');
        tooltipEl.innerHTML = `<div style="font-weight:700;">${p.date}${tag}</div><div style="opacity:0.9;">${hrsText}</div>`;
        const currentScroll = scrollViewport ? scrollViewport.scrollLeft : 0;
        const screenX = padLeft + p.x - currentScroll;
        const clampedLeft = Math.max(46, Math.min(viewW - 46, screenX));
        const topPx = Math.max(36, p.y - 10);
        tooltipEl.style.left = `${clampedLeft}px`;
        tooltipEl.style.top = `${topPx}px`;
        tooltipEl.classList.add('visible');
      };

      hits.forEach(hit => {
        const idx = parseInt(hit.dataset.idx, 10);
        hit.addEventListener('mouseenter', () => showPoint(idx));
        hit.addEventListener('click', () => showPoint(idx));
      });
      if (svgEl) svgEl.addEventListener('mouseleave', clearHover);

      if (scrollViewport) {
        const maxScroll = Math.max(0, scrollViewport.scrollWidth - scrollViewport.clientWidth);
        const prevScrollLeft = typeof containerEl._monthlyScrollLeft === 'number'
          ? containerEl._monthlyScrollLeft
          : 0;
        const snappedRestore = Math.min(maxScroll, Math.max(0, Math.round(prevScrollLeft / stepPx) * stepPx));
        scrollViewport.scrollLeft = snappedRestore;

        if (typeof bindCardSidewaysScroll === 'function') {
          bindCardSidewaysScroll(scrollViewport, (sl) => {
            clearHover();
            containerEl._monthlyScrollLeft = Math.max(0, sl);
          }, {
            stepMode: 'step',
            getStepPx: () => stepPx
          });
        }
      }

      containerEl._monthlyLastArgs = { rawData, chartDivId, lastW: viewW, lastH: boxH };
      if (!containerEl._monthlyResizeObserved && typeof ResizeObserver !== 'undefined') {
        containerEl._monthlyResizeObserved = true;
        const ro = new ResizeObserver(() => {
          const args = containerEl._monthlyLastArgs;
          if (!args) return;
          const nw = Math.round(containerEl.clientWidth || 0);
          const nh = Math.round(containerEl.clientHeight || 0);
          if (nw > 40 && nh > 40 && (Math.abs(nw - args.lastW) > 6 || Math.abs(nh - args.lastH) > 6)) {
            drawMonthlyAnalyticsChart(args.rawData, args.chartDivId, getThemeColors());
          }
        });
        ro.observe(containerEl);
      }
    }

    function loadChartMonthly() { loadChart('Monthly', 'chart_div_monthly'); }

    async function loadChartMonthlyWithCache() {
      const cachedData = await getFromIndexedDB('monthlyData');
      if (cachedData) { loadChart('Monthly', 'chart_div_monthly', cachedData); }
      fetchBackendJson('view=Monthly').then(newData => {
        if (Array.isArray(newData)) saveToIndexedDB('monthlyData', newData);
        loadChart('Monthly', 'chart_div_monthly', newData);
      }).catch(() => {
        const el = document.getElementById('chart_div_monthly');
        if (!cachedData && el) el.innerHTML = '<div style="text-align:center;padding:20px;color:var(--danger);font-size:12px;">Error loading chart</div>';
      });
    }

    function renderWeeklySessionsChart(data) {
      const rowMap = new Map();
      if (Array.isArray(data) && data.length > 0) {
        for (let i = 1; i < data.length; i++) {
          if (data[i] && data[i][0]) rowMap.set(data[i][0], data[i]);
        }
      }
      const now = new Date();
      const last7CalendarDays = [];
      for (let d = 6; d >= 0; d--) {
        const dt = new Date(now);
        dt.setDate(now.getDate() - d);
        last7CalendarDays.push(dt);
      }
      const themeColors = getThemeColors();
      const dayColors = ['#4285f4', '#34a853', '#fbbc05', '#ea4335', '#9b59b6', '#16a085', '#e74c3c'];
      const daySessionsData = last7CalendarDays.map((dt, dayIdx) => {
        const dateStr = dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
        const dayName = dt.toLocaleDateString('en-US', { weekday: 'short' });
        const row = rowMap.get(dateStr);
        const sessions = [];
        if (row) {
          for (let j = 1; j < row.length; j += 3) {
            const hours = row[j];
            if (typeof hours === 'number' && hours > 0) sessions.push(parseFloat(hours.toFixed(2)));
          }
        }
        if (sessions.length === 0) {
          sessions.push(1.5, 2.0); // Shadow sessions
        }
        return { dayName, dateStr, dayIdx, sessions };
      });
      let maxSessions = Math.max(...daySessionsData.map(d => d.sessions.length));
      if (maxSessions === 0) maxSessions = 1;

      const chartData = [['Session']];
      daySessionsData.forEach(day => { chartData[0].push(day.dayName); });
      for (let sessionNum = 0; sessionNum < maxSessions; sessionNum++) {
        const row = ['S' + (sessionNum + 1)];
        daySessionsData.forEach(dayData => { row.push(dayData.sessions[sessionNum] !== undefined ? dayData.sessions[sessionNum] : 1.5); });
        chartData.push(row);
      }
      whenGoogleChartsLoaded(() => {
        const el = document.getElementById('weeklySessionsChart');
        if (!el) return;
        const dataTable = google.visualization.arrayToDataTable(chartData);
        const options = {
          title: '', legend: { position: 'bottom', textStyle: { fontSize: 11, color: themeColors.text } },
          backgroundColor: 'transparent', chartArea: { width: '85%', height: '75%', top: 20, bottom: 50 },
          pointSize: 5, lineWidth: 2.5, curveType: 'function', colors: dayColors,
          vAxis: { title: 'Hours per Session', titleTextStyle: { fontSize: 11, italic: false, bold: true, color: themeColors.primary }, gridlines: { color: 'rgba(0,0,0,0.05)' }, minorGridlines: { color: 'transparent' }, textStyle: { fontSize: 10, color: themeColors.text }, baselineColor: 'transparent' },
          hAxis: { title: 'Session Number', titleTextStyle: { fontSize: 11, italic: false, bold: true, color: themeColors.primary }, textStyle: { fontSize: 10, color: themeColors.primary }, gridlines: { color: 'transparent' }, baselineColor: 'transparent' },
          animation: { startup: true, duration: 280, easing: 'out' }
        };
        const chart = new google.visualization.LineChart(el);
        chart.draw(dataTable, options);
      });
    }

    async function loadWeeklySessionsChart() {
      const cachedPlanner = (typeof getFromIndexedDB === 'function')
        ? await getFromIndexedDB('plannerData').catch(() => null)
        : null;
      if (Array.isArray(cachedPlanner) && cachedPlanner.length > 0) {
        renderWeeklySessionsChart(cachedPlanner);
      }
      fetchBackendJson('action=getPlannerData')
        .then(data => {
          if (Array.isArray(data) && typeof saveToIndexedDB === 'function') {
            saveToIndexedDB('plannerData', data);
          }
          renderWeeklySessionsChart(data);
        })
        .catch(err => {
          console.warn('Weekly sessions chart fallback:', err && err.message ? err.message : err);
          if (!Array.isArray(cachedPlanner) || cachedPlanner.length === 0) {
            renderWeeklySessionsChart([]);
          }
        });
    }

    function renderDailyProgressChart(rawTodayWatch, projectionData) {
      const themeColors = getThemeColors();
      const todayWatch = (typeof mergeContinuousSessions === 'function')
        ? mergeContinuousSessions(rawTodayWatch)
        : (Array.isArray(rawTodayWatch) ? rawTodayWatch : []);

      let todayByHour = {}, todayStartHour = 24;
      const activeSessions = (todayWatch && todayWatch.length > 0) ? todayWatch : getShadowSessionsForDay();

      let cumulativeHours = 0;
      activeSessions.forEach(sess => {
        const startHour = Math.floor(sess.start);
        if (startHour < todayStartHour) todayStartHour = startHour;
        cumulativeHours += sess.hrs;
        const endHour = Math.ceil(sess.start + sess.hrs);
        for (let h = startHour; h < endHour && h < 24; h++) {
          if (!todayByHour[h] || todayByHour[h] < cumulativeHours) todayByHour[h] = cumulativeHours;
        }
      });

      let pastByHour = {}, pastStartHour = 24;
      let pastRunningTotal = 0;
      if (Array.isArray(projectionData) && projectionData.length === 24) {
        projectionData.forEach((val, h) => {
          const num = typeof val === 'number' ? val : parseFloat(val) || 0;
          pastRunningTotal += num;
          if (num > 0 && pastStartHour === 24) pastStartHour = h;
          pastByHour[h] = pastRunningTotal;
        });
      }

      const startHour = Math.min(todayStartHour < 24 ? todayStartHour : 8, pastStartHour < 24 ? pastStartHour : 8);
      const endHour = 24;
      let chartData = [['Hour', 'Today', '7-Day Avg']];
      let lastTodayVal = null, lastAvgVal = null;
      for (let h = startHour; h < endHour; h++) {
        const hourLabel = h.toString().padStart(2, '0') + ':00';
        const todayVal = todayByHour[h] !== undefined ? todayByHour[h] : lastTodayVal;
        const avgVal = pastByHour[h] !== undefined ? parseFloat(pastByHour[h].toFixed(2)) : (lastAvgVal || (h * 0.3));
        if (todayVal !== null) lastTodayVal = todayVal;
        if (avgVal !== null) lastAvgVal = avgVal;
        chartData.push([hourLabel, todayVal, avgVal]);
      }
      whenGoogleChartsLoaded(() => {
        const el = document.getElementById('dailyProgressChart');
        if (!el) return;
        const table = google.visualization.arrayToDataTable(chartData);
        const options = {
          legend: { position: 'bottom' }, pointSize: 4, lineWidth: 2, colors: [themeColors.primary, themeColors.warning],
          backgroundColor: 'transparent', chartArea: { width: '85%', height: '70%' },
          hAxis: { textStyle: { fontSize: 10, color: themeColors.warning } },
          vAxis: { textStyle: { fontSize: 10, color: themeColors.warning } }
        };
        new google.visualization.LineChart(el).draw(table, options);
      });
    }

    async function loadDailyProgressChart() {
      const cachedWatch = (typeof getFromIndexedDB === 'function')
        ? await getFromIndexedDB('watchData').catch(() => null)
        : null;
      if (Array.isArray(cachedWatch) && cachedWatch.length > 0) {
        renderDailyProgressChart(cachedWatch, []);
      }
      Promise.all([
        fetchBackendJson('action=getWatchData').catch(() => (Array.isArray(cachedWatch) ? cachedWatch : [])),
        fetchBackendJson('action=getProjectionData').catch(() => [])
      ]).then(([rawTodayWatch, projectionData]) => {
        renderDailyProgressChart(rawTodayWatch, projectionData);
      }).catch(err => {
        console.warn('Daily progress chart fallback:', err && err.message ? err.message : err);
        renderDailyProgressChart(Array.isArray(cachedWatch) ? cachedWatch : [], []);
      });
    }

    function loadHourlyDist() {
      fetchBackendJson('action=getHourlyDistribution').then(data => {
        const shadowData = [
          ['Hour', 'Sessions'], ['06:00', 0.5], ['08:00', 1.5], ['10:00', 2.5],
          ['12:00', 1.8], ['14:00', 3.0], ['16:00', 2.2], ['18:00', 1.5], ['20:00', 0.8]
        ];
        const dataToDraw = (Array.isArray(data) && data.length > 1) ? data : shadowData;
        whenGoogleChartsLoaded(() => {
          const themeColors = getThemeColors();
          const el = document.getElementById('hourly_dist_chart');
          if (!el) return;
          new google.visualization.AreaChart(el).draw(google.visualization.arrayToDataTable(dataToDraw), {
            curveType: 'function', legend: 'none', colors: [themeColors.warning], areaOpacity: 0.15, backgroundColor: 'transparent',
            chartArea: { width: '90%', height: '80%' }, vAxis: { textPosition: 'none', gridlines: { color: 'transparent' } },
            hAxis: { textStyle: { fontSize: 8, color: themeColors.warning }, showTextEvery: 2 }
          });
        });
      }).catch(() => null);
    }

    function loadMountain() {
      fetchBackendJson('action=getMountainData').then(data => {
        const shadowData = [
          ['Time', 'Cumulative'], ['08:00', 0], ['10:00', 1.5], ['12:00', 3.0],
          ['14:00', 4.5], ['16:00', 6.0], ['18:00', 7.5], ['20:00', 8.0]
        ];
        const dataToDraw = (Array.isArray(data) && data.length > 1) ? data : shadowData;
        whenGoogleChartsLoaded(() => {
          const themeColors = getThemeColors();
          const el = document.getElementById('mountain_chart');
          if (!el) return;
          new google.visualization.AreaChart(el).draw(google.visualization.arrayToDataTable(dataToDraw), {
            legend:'none', colors:[themeColors.primary], areaOpacity:0.1, chartArea:{width:'90%', height:'80%'},
            vAxis:{textPosition:'none', gridlines:{color:'transparent'}}, hAxis:{textPosition:'none'}
          });
        });
      }).catch(() => null);
    }

    function loadScatter() {
      fetchBackendJson('action=getScatterData').then(data => {
        const shadowData = [
          ['Planned', 'Actual'], [1.0, 1.0], [1.5, 1.6], [2.0, 1.9],
          [2.5, 2.7], [3.0, 2.9], [4.0, 3.8]
        ];
        const dataToDraw = (Array.isArray(data) && data.length > 1) ? data : shadowData;
        whenGoogleChartsLoaded(() => {
          const themeColors = getThemeColors();
          const el = document.getElementById('scatter_chart');
          if (!el) return;
          new google.visualization.ScatterChart(el).draw(google.visualization.arrayToDataTable(dataToDraw), {
            legend:'none', colors:[themeColors.danger], chartArea:{width:'80%', height:'70%'},
            hAxis:{title:'Planned', titleTextStyle:{fontSize:8}}, vAxis:{title:'Actual', titleTextStyle:{fontSize:8}}
          });
        });
      }).catch(() => null);
    }
