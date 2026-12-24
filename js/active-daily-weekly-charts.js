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

let _pebbleClipSeq = 0;

function _pebbleHash32(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function _createPebbleRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function _buildStonePebblePath(x, y, width, height, seedKey, prevCenterBias) {
  const rand = _createPebbleRng(_pebbleHash32(seedKey));

  const padTop = height >= 18
    ? (1.15 + rand() * 0.45)
    : (height >= 7 ? height * 0.085 : Math.min(0.35, height * 0.05));
  const padBottom = height >= 18
    ? (1.15 + rand() * 0.45)
    : (height >= 7 ? height * 0.085 : Math.min(0.35, height * 0.05));

  const wRatio = height >= 10 ? (0.82 + rand() * 0.16) : (0.86 + rand() * 0.11);
  const stoneW = Math.max(4, width * wRatio);
  const availX = Math.max(0, width - stoneW - 1.2);
  // Nudge center away from previous stacked stone slightly for a natural cairn feel
  let horizPos = rand();
  if (typeof prevCenterBias === 'number') {
    horizPos = prevCenterBias > 0.5 ? (0.12 + rand() * 0.42) : (0.46 + rand() * 0.42);
  }
  const stoneX = x + 0.6 + availX * horizPos;
  const stoneY = y + padTop;
  const stoneH = Math.max(2.0, height - padTop - padBottom);

  const N = 12;
  const p = stoneH < 8 ? (1.92 + rand() * 0.42) : (2.05 + rand() * 0.65);
  const taperX = (rand() - 0.5) * 0.24;
  const skewY = (rand() - 0.5) * 0.22;
  const shearX = (rand() - 0.5) * 0.14;
  const a2 = (rand() - 0.5) * 0.08;
  const phi2 = rand() * Math.PI * 2;
  const a3 = (0.03 + rand() * 0.045) * (rand() < 0.5 ? 1 : -1);
  const phi3 = rand() * Math.PI * 2;
  const flatBase = 0.04 + rand() * 0.05;
  const phase = (rand() - 0.5) * 0.22;

  const rawPts = [];
  let minPx = Infinity, maxPx = -Infinity, minPy = Infinity, maxPy = -Infinity;
  for (let k = 0; k < N; k++) {
    const theta = (k / N) * Math.PI * 2 + phase;
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const ux = Math.sign(c) * Math.pow(Math.abs(c), 2 / p);
    const uy = Math.sign(s) * Math.pow(Math.abs(s), 2 / p);
    const rMod = 1 + a2 * Math.cos(2 * theta + phi2) + a3 * Math.cos(3 * theta + phi3);
    const px = ux * rMod * (1 + taperX * uy + (uy > 0 ? flatBase * uy : 0)) + shearX * uy;
    const py = uy * rMod * (1 + skewY * ux);
    rawPts.push([px, py]);
    if (px < minPx) minPx = px;
    if (px > maxPx) maxPx = px;
    if (py < minPy) minPy = py;
    if (py > maxPy) maxPy = py;
  }

  const spanX = Math.max(1e-6, maxPx - minPx);
  const spanY = Math.max(1e-6, maxPy - minPy);
  const pts = rawPts.map(([px, py]) => [
    stoneX + ((px - minPx) / spanX) * stoneW,
    stoneY + ((py - minPy) / spanY) * stoneH
  ]);

  let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i - 1 + N) % N];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % N];
    const p3 = pts[(i + 2) % N];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return { d: d + ' Z', centerBias: horizPos };
}

function applyStonePebbleColumnBars(chart, containerEl) {
  if (!chart || !containerEl || typeof google === 'undefined' || !google.visualization) return;
  let applied = false;
  let svgObserver = null;
  let isMutating = false;
  let activeDefs = null;
  let activeSheenId = null;
  let activeOverlayGroup = null;
  const stoneRegistry = [];
  const svgNS = 'http://www.w3.org/2000/svg';

  const isVisibleSessionRect = (rect, svgBoxWidth, svgBoxHeight) => {
    if (!rect || rect.closest('defs') || rect.closest('clipPath') || rect.closest('.weekly-pebble-overlay')) return null;
    const attrFill = (rect.getAttribute('fill') || '').trim().toLowerCase();
    const computedStyle = window.getComputedStyle(rect);
    const computedFill = (computedStyle.fill || '').trim().toLowerCase();
    const fillOpacity = rect.getAttribute('fill-opacity') || computedStyle.fillOpacity;
    if (
      attrFill === 'none' || attrFill === 'transparent' ||
      computedFill === 'none' || computedFill === 'rgba(0, 0, 0, 0)' || computedFill === 'transparent' ||
      fillOpacity === '0'
    ) {
      return null;
    }
    const x = parseFloat(rect.getAttribute('x'));
    const y = parseFloat(rect.getAttribute('y'));
    const width = parseFloat(rect.getAttribute('width'));
    const height = parseFloat(rect.getAttribute('height'));
    if ([x, y, width, height].some(isNaN)) return null;
    if (width <= 2 || height <= 1.2) return null;
    if (width > svgBoxWidth * 0.35 || (width > svgBoxWidth * 0.5 && height > svgBoxHeight * 0.5)) return null;
    const numOpacity = parseFloat(fillOpacity);
    return {
      rect,
      x,
      y,
      width,
      height,
      fill: attrFill || computedFill,
      fillOpacity: Number.isFinite(numOpacity) ? numOpacity : 1
    };
  };

  const isHoverOutlineRect = (rect, svgBoxWidth, svgBoxHeight) => {
    if (!rect || rect.closest('defs') || rect.closest('clipPath') || rect.closest('.weekly-pebble-overlay')) return null;
    const attrFill = (rect.getAttribute('fill') || '').trim().toLowerCase();
    const computedStyle = window.getComputedStyle(rect);
    const computedFill = (computedStyle.fill || '').trim().toLowerCase();
    const isNoFill = (
      attrFill === 'none' || attrFill === 'transparent' ||
      computedFill === 'none' || computedFill === 'rgba(0, 0, 0, 0)' || computedFill === 'transparent'
    );
    if (!isNoFill) return null;
    const attrStroke = (rect.getAttribute('stroke') || '').trim().toLowerCase();
    const computedStroke = (computedStyle.stroke || '').trim().toLowerCase();
    if (
      (!attrStroke || attrStroke === 'none' || attrStroke === 'transparent') &&
      (!computedStroke || computedStroke === 'none' || computedStroke === 'rgba(0, 0, 0, 0)' || computedStroke === 'transparent')
    ) {
      return null;
    }
    const x = parseFloat(rect.getAttribute('x'));
    const y = parseFloat(rect.getAttribute('y'));
    const width = parseFloat(rect.getAttribute('width'));
    const height = parseFloat(rect.getAttribute('height'));
    if ([x, y, width, height].some(isNaN)) return null;
    if (width <= 2 || height <= 1.2) return null;
    if (width > svgBoxWidth * 0.35 || (width > svgBoxWidth * 0.5 && height > svgBoxHeight * 0.5)) return null;
    return { rect, x, y, width, height };
  };

  const findMatchingStone = (info) => {
    const cx = info.x + info.width / 2;
    const cy = info.y + info.height / 2;
    let match = null;
    let bestDist = Infinity;
    for (let i = 0; i < stoneRegistry.length; i++) {
      const s = stoneRegistry[i];
      const dx = Math.abs(cx - s.cx);
      const dy = Math.abs(cy - s.cy);
      if (dx <= 4 && dy <= 4 && Math.abs(info.width - s.width) <= 6 && Math.abs(info.height - s.height) <= 6) {
        const dist = dx + dy;
        if (dist < bestDist) {
          bestDist = dist;
          match = s;
        }
      }
    }
    return match;
  };

  const applyClipIfNeeded = (rect, clipId) => {
    const targetClip = `url(#${clipId})`;
    if (rect.getAttribute('clip-path') !== targetClip) {
      rect.setAttribute('clip-path', targetClip);
    }
    if (rect.dataset.pebbleApplied !== '1') rect.dataset.pebbleApplied = '1';
    if (rect.dataset.pebbleClipId !== clipId) rect.dataset.pebbleClipId = clipId;
  };

  const createPebbleForItem = (item, seedKey, prevBias) => {
    const pebble = _buildStonePebblePath(item.x, item.y, item.width, item.height, seedKey, prevBias);

    const clipId = `weekly-pebble-${++_pebbleClipSeq}`;
    const clipPath = document.createElementNS(svgNS, 'clipPath');
    clipPath.setAttribute('id', clipId);
    const clipShape = document.createElementNS(svgNS, 'path');
    clipShape.setAttribute('d', pebble.d);
    clipPath.appendChild(clipShape);
    activeDefs.appendChild(clipPath);

    applyClipIfNeeded(item.rect, clipId);

    stoneRegistry.push({
      clipId,
      x: item.x,
      y: item.y,
      width: item.width,
      height: item.height,
      cx: item.x + item.width / 2,
      cy: item.y + item.height / 2
    });

    if (activeOverlayGroup && activeSheenId) {
      const accent = document.createElementNS(svgNS, 'path');
      accent.setAttribute('d', pebble.d);
      accent.setAttribute('fill', `url(#${activeSheenId})`);
      if (item.fillOpacity < 0.85) {
        accent.setAttribute('stroke', item.fill && item.fill !== 'none' ? item.fill : '#3B82F6');
        accent.setAttribute('stroke-opacity', '0.58');
        accent.setAttribute('stroke-width', '1.15');
      } else {
        accent.setAttribute('stroke', 'rgba(15, 23, 42, 0.10)');
        accent.setAttribute('stroke-width', '0.7');
      }
      activeOverlayGroup.appendChild(accent);
    }

    return pebble.centerBias;
  };

  const syncHoverRects = (svg) => {
    if (!svg || !activeDefs || isMutating) return;
    isMutating = true;
    try {
      const svgBoxWidth = parseFloat(svg.getAttribute('width')) || containerEl.clientWidth || 600;
      const svgBoxHeight = parseFloat(svg.getAttribute('height')) || containerEl.clientHeight || 400;
      const rects = Array.from(svg.querySelectorAll('g[clip-path] rect'));
      rects.forEach(rect => {
        const info = isVisibleSessionRect(rect, svgBoxWidth, svgBoxHeight);
        if (info) {
          const match = findMatchingStone(info);
          if (match) {
            applyClipIfNeeded(rect, match.clipId);
          } else {
            const seedKey = `wlate-${Math.round(info.x)}-${Math.round(info.y)}-${Math.round(info.width)}x${Math.round(info.height)}-${info.fill}`;
            createPebbleForItem(info, seedKey, null);
          }
          return;
        }
        const outline = isHoverOutlineRect(rect, svgBoxWidth, svgBoxHeight);
        if (outline && findMatchingStone(outline)) {
          if (rect.getAttribute('stroke') !== 'none') {
            rect.setAttribute('stroke', 'none');
          }
        }
      });
    } finally {
      isMutating = false;
    }
  };

  const convertBarsToPebbles = () => {
    const svg = containerEl.querySelector('svg');
    if (!svg) return;
    if (applied) {
      syncHoverRects(svg);
      return;
    }
    if (isMutating) return;

    const rects = Array.from(svg.querySelectorAll('g[clip-path] rect'));
    const svgBoxWidth = parseFloat(svg.getAttribute('width')) || containerEl.clientWidth || 600;
    const svgBoxHeight = parseFloat(svg.getAttribute('height')) || containerEl.clientHeight || 400;

    const columnGroups = new Map();
    rects.forEach(rect => {
      const info = isVisibleSessionRect(rect, svgBoxWidth, svgBoxHeight);
      if (!info) return;
      const xKey = Math.round(info.x / 4) * 4;
      if (!columnGroups.has(xKey)) columnGroups.set(xKey, []);
      columnGroups.get(xKey).push(info);
    });

    if (columnGroups.size === 0) return;

    isMutating = true;
    try {
      activeDefs = svg.querySelector('defs');
      if (!activeDefs) {
        activeDefs = document.createElementNS(svgNS, 'defs');
        svg.insertBefore(activeDefs, svg.firstChild);
      }

      activeSheenId = `weekly-pebble-sheen-${++_pebbleClipSeq}`;
      const sheenGrad = document.createElementNS(svgNS, 'linearGradient');
      sheenGrad.setAttribute('id', activeSheenId);
      sheenGrad.setAttribute('x1', '15%');
      sheenGrad.setAttribute('y1', '0%');
      sheenGrad.setAttribute('x2', '85%');
      sheenGrad.setAttribute('y2', '100%');
      [
        { offset: '0%', color: '#ffffff', opacity: '0.26' },
        { offset: '42%', color: '#ffffff', opacity: '0.02' },
        { offset: '100%', color: '#0f172a', opacity: '0.13' }
      ].forEach(st => {
        const stop = document.createElementNS(svgNS, 'stop');
        stop.setAttribute('offset', st.offset);
        stop.setAttribute('stop-color', st.color);
        stop.setAttribute('stop-opacity', st.opacity);
        sheenGrad.appendChild(stop);
      });
      activeDefs.appendChild(sheenGrad);

      const sortedCols = Array.from(columnGroups.entries()).sort((a, b) => a[0] - b[0]);
      const sampleBarRect = sortedCols[0] && sortedCols[0][1] && sortedCols[0][1][0] ? sortedCols[0][1][0].rect : null;
      const barClipGroup = sampleBarRect ? sampleBarRect.closest('g[clip-path]') : svg.querySelector('g[clip-path]');

      if (barClipGroup) {
        activeOverlayGroup = document.createElementNS(svgNS, 'g');
        activeOverlayGroup.setAttribute('class', 'weekly-pebble-overlay');
        activeOverlayGroup.setAttribute('pointer-events', 'none');
        // Place accents above bars but beneath annotation labels if possible
        const childGroups = Array.from(barClipGroup.children);
        const textGroup = childGroups.find(g => g.tagName === 'g' && g.querySelector('text'));
        if (textGroup) {
          barClipGroup.insertBefore(activeOverlayGroup, textGroup);
        } else {
          barClipGroup.appendChild(activeOverlayGroup);
        }
      }

      sortedCols.forEach(([, group], colIdx) => {
        // Sort bottom-to-top (largest y first) so stacked pebbles alternate naturally upward
        group.sort((a, b) => b.y - a.y);
        let prevBias = null;
        group.forEach((item, segIdx) => {
          const seedKey = `wcol${colIdx}-seg${segIdx}-${Math.round(item.width)}x${Math.round(item.height)}-${item.fill}`;
          prevBias = createPebbleForItem(item, seedKey, prevBias);
        });
      });

      // Suppress any stroke-only angular outline rects that already exist
      rects.forEach(rect => {
        const outline = isHoverOutlineRect(rect, svgBoxWidth, svgBoxHeight);
        if (outline && findMatchingStone(outline)) {
          rect.setAttribute('stroke', 'none');
        }
      });

      applied = true;

      if (typeof MutationObserver !== 'undefined' && !svgObserver) {
        svgObserver = new MutationObserver(() => {
          if (!svg.isConnected) {
            svgObserver.disconnect();
            return;
          }
          syncHoverRects(svg);
        });
        svgObserver.observe(svg, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['clip-path', 'x', 'y', 'width', 'height', 'fill', 'stroke']
        });
      }
    } finally {
      isMutating = false;
    }
  };

  google.visualization.events.addListener(chart, 'ready', convertBarsToPebbles);
  google.visualization.events.addListener(chart, 'animationfinish', convertBarsToPebbles);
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
    const hrs = Math.min(1, parseFloat((hourlyStudy[h] || 0).toFixed(1)));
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

    const label = day.isToday ? `Today · ${day.displayDate}` : `${day.displayDate}${day.dayOfWeek ? ' · ' + day.dayOfWeek : ''}`;

    return { label, activeSessions, isShadowActive, drawnAM: false, drawnPM: false };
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
      bar: { groupWidth: '60%' },
      vAxis: { textPosition: 'none', viewWindow: { min: 0, max: 1 }, gridlines: { color: 'rgba(0,0,0,0.04)' }, baselineColor: 'transparent' },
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
            drawSinglePanel(canvas, d.activeSessions, d.isShadowActive, 0, 12);
          }
        }
        if (!d.drawnPM && pmPanels[i]) {
          const canvas = pmPanels[i].querySelector('.active-hours-panel-canvas');
          if (canvas && canvas.clientWidth >= 30) {
            d.drawnPM = true;
            drawSinglePanel(canvas, d.activeSessions, d.isShadowActive, 12, 24);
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

    const DAILY_SESSION_PALETTE = ['#4285f4', '#34a853', '#fbbc05', '#ea4335', '#9b59b6', '#34495e', '#16a085', '#27ae60', '#2980b9', '#8e44ad'];
    let _dailySessionHistoryByLabel = new Map();

    function _formatCompactBarDuration(decimalHours) {
      const mins = Math.max(1, Math.round((decimalHours || 0) * 60));
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      if (h > 0 && m > 0) return `${h}h ${m}m`;
      if (h > 0) return `${h}h`;
      return `${m}m`;
    }

    function _formatDecimalClock(decHour) {
      const wrapped = ((decHour % 24) + 24) % 24;
      const totalMins = Math.round(wrapped * 60) % 1440;
      const hh = String(Math.floor(totalMins / 60)).padStart(2, '0');
      const mm = String(totalMins % 60).padStart(2, '0');
      return `${hh}:${mm}`;
    }

    function _indexDailySessionHistory(dayGroups) {
      const map = new Map();
      if (!Array.isArray(dayGroups)) return map;
      dayGroups.forEach(group => {
        if (!group || !group.displayDate || group._fromDaily || group.isShadow) return;
        const raw = Array.isArray(group.sessions) ? group.sessions : [];
        if (raw.length === 0) return;
        const hasRealStart = raw.some(s => s && typeof s.start === 'number' && typeof s.hrs === 'number' && s.hrs > 0);
        if (!hasRealStart) return;
        const merged = (typeof mergeContinuousSessions === 'function')
          ? mergeContinuousSessions(raw)
          : raw.slice().filter(s => s && typeof s.hrs === 'number' && s.hrs > 0);
        if (merged.length > 0) {
          map.set(String(group.displayDate).trim(), merged);
        }
      });
      return map;
    }

    function _buildDailySessionsWithBreaks(fallbackSessions, timedSessions, isTodayPanel, isShadowPanel) {
      const palette = DAILY_SESSION_PALETTE;
      if (!isShadowPanel && Array.isArray(timedSessions) && timedSessions.length > 0) {
        const sorted = timedSessions
          .filter(s => s && typeof s.hrs === 'number' && s.hrs > 0)
          .slice()
          .sort((a, b) => (typeof a.start === 'number' ? a.start : 0) - (typeof b.start === 'number' ? b.start : 0));

        if (sorted.length > 0) {
          return sorted.map((s, idx) => {
            const color = (fallbackSessions[idx] && fallbackSessions[idx].color) || palette[idx % palette.length];
            const start = typeof s.start === 'number' ? s.start : null;
            const end = start !== null ? start + s.hrs : null;
            let breakAfterHrs = 0;
            let breakEnd = null;
            if (idx < sorted.length - 1 && end !== null && typeof sorted[idx + 1].start === 'number') {
              const gap = sorted[idx + 1].start - end;
              if (gap >= (1 / 60)) {
                breakAfterHrs = gap;
                breakEnd = sorted[idx + 1].start;
              }
            } else if (isTodayPanel && end !== null && typeof restStartTime === 'number' && restStartTime > 0) {
              const liveRestHrs = Math.max(0, (Date.now() - restStartTime) / 3600000);
              if (liveRestHrs >= (1 / 60)) {
                breakAfterHrs = liveRestHrs;
                breakEnd = end + liveRestHrs;
              }
            }
            return {
              hrs: s.hrs,
              color,
              start,
              end,
              breakAfterHrs,
              breakStart: breakAfterHrs > 0 ? end : null,
              breakEnd
            };
          });
        }
      }

      return fallbackSessions.map((s, idx) => ({
        hrs: s.hrs,
        color: s.color || palette[idx % palette.length],
        start: null,
        end: null,
        breakAfterHrs: 0,
        breakStart: null,
        breakEnd: null
      }));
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
          const dateKey = String(row[0]).trim();
          const rawSessions = extractRowSessions(row);
          if (rawSessions.length === 0) continue;
          const timed = _dailySessionHistoryByLabel.get(dateKey) || null;
          if (dateKey === todayKey && !todayPanel) {
            const sessions = _buildDailySessionsWithBreaks(rawSessions, timed, true, false);
            todayPanel = { label: `Today · ${todayKey}`, dateKey, sessions, isShadow: false };
          } else {
            const sessions = _buildDailySessionsWithBreaks(rawSessions, timed, false, false);
            pastPanels.push({ label: dateKey, dateKey, sessions, isShadow: false });
          }
        }
      }

      if (!todayPanel) {
        const timedToday = _dailySessionHistoryByLabel.get(todayKey) || null;
        if (timedToday && timedToday.length > 0) {
          const sessions = _buildDailySessionsWithBreaks([], timedToday, true, false);
          todayPanel = { label: `Today · ${todayKey}`, dateKey: todayKey, sessions, isShadow: false };
        } else {
          const fallbackShadows = getShadowSessionsForDay().map(s => ({ hrs: s.hrs, color: themeColors.primary }));
          todayPanel = {
            label: `Today · ${todayKey}`,
            dateKey: todayKey,
            sessions: _buildDailySessionsWithBreaks(fallbackShadows, null, true, true),
            isShadow: true
          };
        }
      }

      const dayPanels = [todayPanel, ...pastPanels.slice(0, 89)];

      if (dayPanels.length <= 1) {
        const fallbackShadows = getShadowSessionsForDay().map(s => ({ hrs: s.hrs, color: themeColors.primary }));
        for (let d = 1; d <= 6; d++) {
          const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() - d);
          const dateKey = dt.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
          dayPanels.push({
            label: dateKey,
            dateKey,
            sessions: _buildDailySessionsWithBreaks(fallbackShadows, null, false, true),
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
        const studyMax = panel.sessions.reduce((m, s) => Math.max(m, s.hrs || 0), 0);
        const breakCapHrs = studyMax > 0 ? studyMax * 1.05 : 2;
        const plottedBreakMax = panel.sessions.reduce((m, s) => Math.max(m, Math.min(s.breakAfterHrs || 0, breakCapHrs)), 0);
        const scaleMax = Math.max(studyMax, plottedBreakMax, 0.25);

        const buildRowHtml = (rowSessions, startIdx) => {
          const barsHtml = rowSessions.map((s, localIdx) => {
            const sIdx = startIdx + localIdx;
            const studyPct = Math.max(2, Math.min(100, (s.hrs / scaleMax) * 92));
            const studyLabel = _formatCompactBarDuration(s.hrs);
            const studyTimeRange = (s.start !== null && s.end !== null)
              ? ` (${_formatDecimalClock(s.start)} – ${_formatDecimalClock(s.end)})`
              : '';
            const studyTip = `Session ${sIdx + 1}: ${studyLabel}${studyTimeRange}${panel.isShadow ? ' (Preview)' : ''}`;
            const opacity = panel.isShadow ? '0.45' : '0.86';

            let breakHtml = '';
            if (s.breakAfterHrs >= (1 / 60)) {
              const isCapped = s.breakAfterHrs > breakCapHrs;
              const plottedBreak = isCapped ? breakCapHrs : s.breakAfterHrs;
              const breakPct = Math.max(2, Math.min(96, (plottedBreak / scaleMax) * 92));
              const breakLabel = _formatCompactBarDuration(s.breakAfterHrs);
              const breakRange = (s.breakStart !== null && s.breakEnd !== null)
                ? ` (${_formatDecimalClock(s.breakStart)} – ${_formatDecimalClock(s.breakEnd)})`
                : '';
              const breakTip = `Break after S${sIdx + 1}: ${breakLabel}${breakRange}`;
              breakHtml = `
                <div class="daily-bar-slot daily-break-slot">
                  <span class="daily-bar-val">${breakLabel}</span>
                  <div class="daily-break-bar${isCapped ? ' is-capped' : ''}" style="height:${breakPct.toFixed(2)}%;" title="${breakTip}" aria-label="${breakTip}"></div>
                </div>`;
            }

            return `
              <div class="daily-bar-pair">
                <div class="daily-bar-pair-bars">
                  <div class="daily-bar-slot daily-study-slot">
                    <span class="daily-bar-val">${studyLabel}</span>
                    <div class="daily-study-bar" style="height:${studyPct.toFixed(2)}%;background:${s.color};opacity:${opacity};" title="${studyTip}" aria-label="${studyTip}"></div>
                  </div>
                  ${breakHtml}
                </div>
              </div>`;
          }).join('');

          const axisHtml = rowSessions.map((s, localIdx) => {
            const sIdx = startIdx + localIdx;
            const hasBreak = s.breakAfterHrs >= (1 / 60);
            const pairClass = hasBreak ? 'daily-pair-axis-label has-break' : 'daily-pair-axis-label';
            return `<span class="${pairClass}" data-pair-idx="${sIdx}">S${sIdx + 1}</span>`;
          }).join('');

          const rangeLabel = rowSessions.length === 0
            ? '—'
            : (rowSessions.length === 1
                ? `S${startIdx + 1}`
                : `S${startIdx + 1}–S${startIdx + rowSessions.length}`);

          return `
            <div class="daily-chart-row">
              <div class="daily-chart-row-label">${rangeLabel}</div>
              <div class="daily-bars-stage">${barsHtml}</div>
              <div class="daily-pair-axis-row">${axisHtml}</div>
            </div>`;
        };

        const splitIdx = Math.ceil(panel.sessions.length / 2);
        const topSessions = panel.sessions.slice(0, splitIdx);
        const bottomSessions = panel.sessions.slice(splitIdx);

        chartEl.style.setProperty('--daily-baseline-color', themeColors.primary);
        chartEl.style.setProperty('--daily-label-color', themeColors.primary);
        chartEl.innerHTML = buildRowHtml(topSessions, 0) + buildRowHtml(bottomSessions, splitIdx);

        chartEl.querySelectorAll('.daily-chart-row').forEach(rowEl => {
          const stageEl = rowEl.querySelector('.daily-bars-stage');
          const axisRowEl = rowEl.querySelector('.daily-pair-axis-row');
          if (!stageEl || !axisRowEl) return;
          const pairNodes = stageEl.querySelectorAll('.daily-bar-pair');
          const axisNodes = axisRowEl.querySelectorAll('.daily-pair-axis-label');
          pairNodes.forEach((pNode, pIdx) => {
            if (axisNodes[pIdx]) {
              const w = Math.max(18, Math.round(pNode.getBoundingClientRect().width));
              axisNodes[pIdx].style.width = `${w}px`;
            }
          });
          const fits = stageEl.scrollWidth <= stageEl.clientWidth + 2;
          stageEl.classList.toggle('is-centered', fits);
          axisRowEl.classList.toggle('is-centered', fits);
          stageEl.addEventListener('scroll', () => {
            axisRowEl.scrollLeft = stageEl.scrollLeft;
          }, { passive: true });

          // Stagger overlapping value labels vertically so they stay readable
          const labelEls = Array.from(stageEl.querySelectorAll('.daily-bar-val'));
          if (labelEls.length > 1) {
            const stageTop = stageEl.getBoundingClientRect().top;
            const hPad = 3;
            const vPad = 2;
            const items = labelEls.map(el => {
              const r = el.getBoundingClientRect();
              return { el, left: r.left, right: r.right, top: r.top, bottom: r.bottom, lift: 0 };
            });

            for (let pass = 0; pass < 4; pass++) {
              let moved = false;
              for (let i = 0; i < items.length; i++) {
                for (let j = i + 1; j < items.length; j++) {
                  const a = items[i];
                  const b = items[j];
                  const overlapX = Math.min(a.right + hPad, b.right + hPad) - Math.max(a.left - hPad, b.left - hPad);
                  const overlapY = Math.min(a.bottom + vPad, b.bottom + vPad) - Math.max(a.top, b.top);
                  if (overlapX > 0 && overlapY > 0) {
                    // Lift whichever label already sits higher (matches bar height order)
                    const higher = a.top <= b.top ? a : b;
                    const lower = higher === a ? b : a;
                    const needed = Math.ceil(higher.bottom - (lower.top - vPad));
                    if (needed > 0) {
                      const maxLift = Math.max(0, Math.floor(higher.top - (stageTop + 1)));
                      const delta = Math.min(needed, maxLift);
                      if (delta > 0) {
                        higher.top -= delta;
                        higher.bottom -= delta;
                        higher.lift += delta;
                        moved = true;
                      } else {
                        // Fallback if higher label is at the top edge: lift the other only if it fits above stageTop
                        const altMax = Math.max(0, Math.floor(lower.top - (stageTop + 1)));
                        const altNeed = Math.ceil(lower.bottom - (higher.top - vPad));
                        const altDelta = Math.min(altNeed, altMax);
                        if (altDelta > 0) {
                          lower.top -= altDelta;
                          lower.bottom -= altDelta;
                          lower.lift += altDelta;
                          moved = true;
                        }
                      }
                    }
                  }
                }
              }
              if (!moved) break;
            }

            items.forEach(item => {
              if (item.lift > 0) {
                item.el.style.transform = `translateY(-${item.lift}px)`;
              }
            });
          }
        });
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
          }
        };
        const chart = new google.visualization.ColumnChart(chartEl);
        applyStonePebbleColumnBars(chart, chartEl);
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
      const cachedWatch = (typeof getFromIndexedDB === 'function')
        ? await getFromIndexedDB('watchData').catch(() => null)
        : null;

      if ((Array.isArray(cachedWatch) && cachedWatch.length > 0) && typeof buildMultiDaySessionHistory === 'function') {
        _dailySessionHistoryByLabel = _indexDailySessionHistory(buildMultiDaySessionHistory(cachedWatch, null, cachedData || []));
      }

      if (cachedData) { drawDailyAnalyticsChart(cachedData, 'chart_div_daily', getThemeColors()); }

      const dailyPromise = fetchBackendJson('view=Daily').then(newData => {
        if (Array.isArray(newData)) saveToIndexedDB('dailyData', newData);
        return newData;
      });

      const timedPromise = (typeof fetchMultiDaySessionHistory === 'function')
        ? fetchBackendJson('action=getWatchData')
            .catch(() => (Array.isArray(cachedWatch) ? cachedWatch : []))
            .then(watchRows => {
              if (Array.isArray(watchRows) && typeof saveToIndexedDB === 'function') {
                saveToIndexedDB('watchData', watchRows);
              }
              return fetchMultiDaySessionHistory(watchRows, cachedData);
            })
            .catch(() => null)
        : Promise.resolve(null);

      Promise.allSettled([dailyPromise, timedPromise]).then(([dailyRes, timedRes]) => {
        if (timedRes.status === 'fulfilled' && Array.isArray(timedRes.value)) {
          _dailySessionHistoryByLabel = _indexDailySessionHistory(timedRes.value);
        }
        const finalDaily = (dailyRes.status === 'fulfilled' && Array.isArray(dailyRes.value)) ? dailyRes.value : cachedData;
        if (finalDaily || _dailySessionHistoryByLabel.size > 0) {
          drawDailyAnalyticsChart(finalDaily || [], 'chart_div_daily', getThemeColors());
        } else {
          const el = document.getElementById('chart_div_daily');
          if (el) el.innerHTML = '<div style="text-align:center;padding:20px;color:var(--danger);font-size:12px;">Error loading chart</div>';
        }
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
