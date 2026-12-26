/**
 * Rotational Isometric Forest Platform Diorama Renderer
 * Renders the floating isometric grassland & soil platform with 360-degree 3D-style rotation,
 * preserving the original botanical plant UI from /plants/registry.js (getBotanicalPlotIconSvg).
 */
(function (root) {
  'use strict';

  const TILE_W = 68;
  const TILE_H = 34;
  const SCALE_X = TILE_W / Math.SQRT2;
  const WALL_DEPTH = 42;
  const PADDING_X = 72;
  const PADDING_TOP = 132;
  const PADDING_BOTTOM = 74;
  const PLANT_SVG_UNITS = 84;
  const DEFAULT_YAW = Math.PI / 4;
  const DEFAULT_PITCH = 0.5;

  function seededRand(seed) {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453123;
    return x - Math.floor(x);
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function computeGridSize(count) {
    if (count <= 0) return 4;
    if (count <= 12) return 4;
    if (count <= 20) return 5;
    if (count <= 30) return 6;
    if (count <= 54) return 8;
    if (count <= 86) return 10;
    if (count <= 128) return 12;
    if (count <= 176) return 14;
    return Math.ceil(Math.sqrt(count * 1.15));
  }

  function buildTileSlots(gridSize) {
    const slots = [];
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        slots.push({ r, c });
      }
    }
    return slots;
  }

  function projectIso(u, v, centerX, centerY, cosA, sinA, pitch) {
    return {
      x: centerX + (u * cosA - v * sinA) * SCALE_X,
      y: centerY + (u * sinA + v * cosA) * (SCALE_X * pitch)
    };
  }

  function formatItemDateTime(ts) {
    const d = new Date(ts);
    const now = new Date();
    const isToday =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (isToday) return timeStr;
    const dateStr = d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    return `${dateStr}, ${timeStr}`;
  }

  function formatStageLabel(stage, isWithered) {
    if (isWithered) return 'Withered';
    switch (stage) {
      case 'sprout': return 'Sprout';
      case 'growing': return 'Growing';
      case 'budding': return 'Budding';
      case 'maturing': return 'Maturing';
      default: return 'Mature';
    }
  }

  // Subtle ambient terrain details for empty platform tiles (grass tufts, pebbles, tiny wildflowers)

  // Realistic ambient terrain details for empty tiles: layered grass tufts, clover, ferns,
  // mossy rocks, mushroom clusters, wildflowers, fallen leaves and twigs.
  function grassTuft(seed, count, h, palette) {
    let out = '';
    for (let i = 0; i < count; i++) {
      const x = (seededRand(seed + i * 3.1) - 0.5) * 9;
      const lean = (seededRand(seed + i * 5.7) - 0.5) * 7;
      const bh = h * (0.55 + seededRand(seed + i * 7.3) * 0.6);
      const col = palette[i % palette.length];
      out += `<path d="M${(x - 0.9).toFixed(1)},1 Q${(x + lean * 0.4).toFixed(1)},${(-bh * 0.5).toFixed(1)} ${(x + lean).toFixed(1)},${(-bh).toFixed(1)} Q${(x + lean * 0.35 + 0.6).toFixed(1)},${(-bh * 0.5).toFixed(1)} ${(x + 0.9).toFixed(1)},1 Z" fill="${col}"/>`;
    }
    return out;
  }

  function renderTerrainProp(seed) {
    const roll = seededRand(seed);
    const r2 = seededRand(seed + 911);
    const shadow = (rx, ry, o) => `<ellipse cx="0" cy="1.2" rx="${rx}" ry="${ry}" fill="#1c2a0e" opacity="${o || 0.22}"/>`;
    if (roll < 0.2) {
      return `<g>${shadow(6, 2, 0.16)}${grassTuft(seed, 7, 9 + r2 * 4, ['#4f8a1f', '#6aa428', '#7fbb33', '#93cc45', '#5d9723'])}</g>`;
    }
    if (roll < 0.25) {
      return `<g>
          ${shadow(7.5, 3.4, 0.28)}
          <path d="M-7,1 Q-7,-5 -2,-6.5 Q4,-7.5 7,-2 Q7.5,1.5 3,2 L-5,2 Z" fill="#8a8780"/>
          <path d="M-2,-6.5 Q4,-7.5 7,-2 Q3,-3 1,-1.5 Q-2,-3.5 -2,-6.5 Z" fill="#a9a69f"/>
          <path d="M3,2 Q7.5,1.5 7,-2 Q4,-0.5 2,0 Z" fill="#65625b"/>
          <path d="M-6.5,-1.5 Q-4,-6 0,-6.2 Q-2,-4 -3,-2.5 Q-5,-1 -6.5,-1.5 Z" fill="#6f9a2e" opacity="0.85"/>
          <circle cx="-3.5" cy="-4.2" r="0.6" fill="#a7c957" opacity="0.8"/>
          ${grassTuft(seed + 3, 3, 5, ['#5d9723', '#7fbb33'])}
        </g>`;
    }
    if (roll < 0.28) {
      // Fly agaric cluster
      return `<g>
          ${shadow(7, 2.6, 0.24)}
          <path d="M-1.4,1 Q-1.8,-3 -1,-6 L1,-6 Q1.8,-3 1.4,1 Z" fill="#f3ece0"/>
          <path d="M-1.4,-2.5 Q0,-1.8 1.4,-2.5" stroke="#d8cfbf" stroke-width="0.6" fill="none"/>
          <path d="M-6.5,-6 Q-6,-12.5 0,-12.8 Q6,-12.5 6.5,-6 Q0,-4.6 -6.5,-6 Z" fill="#d32f2f"/>
          <path d="M-5.5,-8 Q-4,-12 0,-12.3 Q-3,-10.5 -5.5,-8 Z" fill="#ff6659" opacity="0.7"/>
          <path d="M-6.5,-6 Q0,-4.6 6.5,-6 Q0,-5.2 -6.5,-6 Z" fill="#8e1b1b"/>
          <circle cx="-3" cy="-9" r="0.9" fill="#fff"/><circle cx="1.5" cy="-10.6" r="0.8" fill="#fff"/>
          <circle cx="3.6" cy="-7.6" r="0.7" fill="#fff"/><circle cx="-0.6" cy="-7.4" r="0.6" fill="#fff"/>
          <g transform="translate(5.5,0.5) scale(0.5)">
            <path d="M-1.4,1 L-1,-6 L1,-6 L1.4,1 Z" fill="#f3ece0"/>
            <path d="M-6.5,-6 Q-6,-12.5 0,-12.8 Q6,-12.5 6.5,-6 Q0,-4.6 -6.5,-6 Z" fill="#c62828"/>
            <circle cx="-2" cy="-9" r="1.2" fill="#fff"/><circle cx="2" cy="-8" r="1" fill="#fff"/>
          </g>
          ${grassTuft(seed + 5, 3, 5, ['#6aa428', '#4f8a1f'])}
        </g>`;
    }
    if (roll < 0.33) {
      // Wildflowers in varied colors
      const colors = [['#fffde7', '#fbc02d'], ['#ce93d8', '#fff176'], ['#90caf9', '#fff59d'], ['#ffab91', '#ffeb3b']];
      const [petal, core] = colors[Math.floor(r2 * colors.length)];
      let fl = '';
      [[-3, -7], [1.5, -9.5], [4, -6]].forEach(([x, y], k) => {
        if (k === 2 && r2 < 0.4) return;
        fl += `<path d="M${(x * 0.3).toFixed(1)},1 Q${(x * 0.6).toFixed(1)},${(y * 0.5).toFixed(1)} ${x},${y}" stroke="#4f8a1f" stroke-width="0.8" fill="none"/>`;
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          fl += `<ellipse cx="${(x + Math.cos(a) * 1.5).toFixed(2)}" cy="${(y + Math.sin(a) * 1.1).toFixed(2)}" rx="1.2" ry="0.8" fill="${petal}"/>`;
        }
        fl += `<circle cx="${x}" cy="${y}" r="0.75" fill="${core}"/>`;
      });
      return `<g>${shadow(5, 1.8, 0.14)}${grassTuft(seed + 9, 4, 6, ['#5d9723', '#7fbb33', '#4f8a1f'])}${fl}</g>`;
    }
    if (roll < 0.37) {
      // Clover patch
      let cl = '';
      [[-3, -1], [2, -2.5], [0, 0.5], [4, 0]].forEach(([x, y], k) => {
        const g = k % 2 ? '#5a9a2a' : '#4a8a22';
        cl += `<circle cx="${x - 0.9}" cy="${y}" r="1.2" fill="${g}"/><circle cx="${x + 0.9}" cy="${y}" r="1.2" fill="${g}"/><circle cx="${x}" cy="${y - 1.3}" r="1.2" fill="#6cae34"/>`;
      });
      return `<g>${shadow(6.5, 2.2, 0.15)}${cl}</g>`;
    }
    if (roll < 0.41) {
      // Fern
      let fr = '';
      [-1, 1, -0.5].forEach((dir, k) => {
        const len = 8 + k * 1.5;
        fr += `<path d="M0,1 Q${(dir * 3).toFixed(1)},${(-len * 0.6).toFixed(1)} ${(dir * 6).toFixed(1)},${(-len).toFixed(1)}" stroke="#3f7a1c" stroke-width="0.8" fill="none"/>`;
        for (let i = 1; i < 6; i++) {
          const t = i / 6;
          const px = dir * 6 * t * t + dir * 3 * 2 * t * (1 - t) * 0.5;
          const py = -len * t;
          fr += `<ellipse cx="${(px - 1.1).toFixed(1)}" cy="${py.toFixed(1)}" rx="${(1.6 * (1 - t * 0.6)).toFixed(1)}" ry="0.6" fill="#4f9a26" transform="rotate(${(dir * 25).toFixed(0)} ${px.toFixed(1)} ${py.toFixed(1)})"/><ellipse cx="${(px + 1.1).toFixed(1)}" cy="${py.toFixed(1)}" rx="${(1.6 * (1 - t * 0.6)).toFixed(1)}" ry="0.6" fill="#62ad31" transform="rotate(${(-dir * 25).toFixed(0)} ${px.toFixed(1)} ${py.toFixed(1)})"/>`;
        }
      });
      return `<g>${shadow(6, 2, 0.18)}${fr}</g>`;
    }
    if (roll < 0.44) {
      // Fallen leaves and a twig
      return `<g opacity="0.95">
          <path d="M-6,0.5 L5,-1.5" stroke="#6b4a2f" stroke-width="1" stroke-linecap="round"/>
          <path d="M0,-0.5 L2,-3" stroke="#6b4a2f" stroke-width="0.6" stroke-linecap="round"/>
          <path d="M-4,-1 Q-2,-3.5 1,-2 Q-1,0.5 -4,-1 Z" fill="#d98a2b"/>
          <path d="M2,1.5 Q4,-0.8 6.5,0.8 Q4.5,2.8 2,1.5 Z" fill="#b5651d"/>
          <path d="M-2,2 Q-0.5,0.5 1.5,1.8 Q0,3 -2,2 Z" fill="#e0b13a"/>
        </g>`;
    }
    if (roll < 0.5) {
      return `<g>${grassTuft(seed + 13, 4, 5, ['#6aa428', '#8cc63f', '#5d9723'])}</g>`;
    }
    return '';
  }

  // Natural granite outcrops, multi-tone river cobbles, and mossy stone slabs framed by grass tufts
  function renderBoulderCluster(kind, scale, seed) {
    const s = (typeof scale === 'number' && scale > 0) ? scale : 1;
    const mirror = seededRand(seed + 71) > 0.5 ? -1 : 1;
    const grassPal = ['#4a821c', '#63a026', '#7fbb33', '#92cc44'];
    const shadow = (rx, ry, o) => `<ellipse cx="0" cy="1.8" rx="${rx}" ry="${ry}" fill="#172409" opacity="${o || 0.28}"/>`;

    let inner = '';
    if (kind === 0) {
      // Faceted stratified granite outcrop (warm sandstone/tan & cool slate rock facets)
      inner = `
        ${shadow(11.5, 4.1, 0.28)}
        <g transform="translate(-3.5, 0.4)">${grassTuft(seed + 1, 5, 8.2, grassPal)}</g>
        <g transform="translate(5.5, 0.6)">${grassTuft(seed + 3, 4, 7.2, grassPal)}</g>
        <path d="M-9.5,1.4 L-10.5,-3.6 L-5,-9.4 L2.4,-10.4 L8.8,-5.4 L10.6,0.4 L4.8,2.2 Z" fill="#8c8982"/>
        <path d="M-10.2,-3.2 L-5,-9.4 L2.4,-10.4 L3.4,-5.4 L-3.8,-3.4 Z" fill="#d1cbc0"/>
        <path d="M-8.8,-1.2 L-3.8,-4.4 L3.2,-3.6 L-0.8,0.6 Z" fill="#b79e82" opacity="0.82"/>
        <path d="M3.4,-5.4 L8.8,-5.4 L10.6,0.4 L4.8,2.2 L1.4,-1.2 Z" fill="#64615b"/>
        <path d="M-7.8,-4.6 L1.4,-6.2 L7.2,-3.2 M-6.2,-1.1 L2.4,-2.4 L8.8,-0.6" stroke="#484540" stroke-width="0.72" fill="none" opacity="0.72"/>
        <path d="M-12.2,1.8 L-11.2,-2.2 L-6.0,-3.8 L-3.2,0.9 Z" fill="#9e9b93"/>
        <path d="M-11.2,-2.2 L-6.0,-3.8 L-5.2,-1.2 L-9.2,-0.6 Z" fill="#c6c2b9"/>
        <ellipse cx="6.8" cy="1.8" rx="1.7" ry="0.9" fill="#827f78"/>
        <ellipse cx="-2.4" cy="2.1" rx="1.4" ry="0.7" fill="#a89882"/>
        <g transform="translate(-4.6, 1.3)">${grassTuft(seed + 5, 4, 5.4, grassPal)}</g>
        <g transform="translate(3.4, 1.5)">${grassTuft(seed + 9, 3, 4.6, grassPal)}</g>
      `;
    } else if (kind === 1) {
      // Smooth river-worn boulders & cobbles in slate grey, warm sandstone, and muted terracotta
      inner = `
        ${shadow(12.2, 4.2, 0.26)}
        <g transform="translate(-1.2, 0.2)">${grassTuft(seed + 11, 6, 8.4, grassPal)}</g>
        <path d="M-8.6,0.4 Q-8.8,-7.4 -1.8,-8.4 Q5.4,-8.4 6.8,-1.2 Q7.2,1.8 0,1.9 Z" fill="#918e87"/>
        <path d="M-6.4,-3.2 Q-5.8,-7.6 -1.5,-7.9 Q2.8,-7.8 4.4,-4.2 Q0,-4.4 -6.4,-3.2 Z" fill="#bab6ae" opacity="0.88"/>
        <path d="M-11.4,1.4 Q-11.0,-3.6 -5.4,-4.2 Q0,-4.0 0.4,0.8 Q-0.2,2.4 -5.8,2.4 Z" fill="#b39a7d"/>
        <path d="M-9.6,-1.2 Q-8.4,-3.8 -5.0,-3.8 Q-2.2,-3.6 -1.4,-1.6 Q-5.2,-1.8 -9.6,-1.2 Z" fill="#ceb79b" opacity="0.85"/>
        <path d="M1.4,1.6 Q2.0,-3.2 6.8,-3.6 Q11.2,-3.0 11.2,1.1 Q10.2,2.6 5.8,2.6 Z" fill="#9c725b"/>
        <path d="M3.2,-1.2 Q4.2,-3.1 7.0,-3.1 Q9.2,-2.6 9.8,-0.8 Q6.6,-1.2 3.2,-1.2 Z" fill="#bc937b" opacity="0.8"/>
        <ellipse cx="-4.2" cy="2.5" rx="1.7" ry="0.8" fill="#88857e"/>
        <ellipse cx="-0.4" cy="2.7" rx="1.3" ry="0.65" fill="#b59f84"/>
        <ellipse cx="3.2" cy="2.6" rx="1.5" ry="0.7" fill="#77746d"/>
        <ellipse cx="8.6" cy="2.4" rx="1.2" ry="0.6" fill="#a29f97"/>
        <g transform="translate(1.2, 1.4)">${grassTuft(seed + 13, 4, 5.2, grassPal)}</g>
      `;
    } else {
      // Mossy granite slab & companion pebbles with crevice grass
      inner = `
        ${shadow(10.8, 3.8, 0.25)}
        <g transform="translate(1.5, 0.2)">${grassTuft(seed + 17, 5, 7.8, grassPal)}</g>
        <path d="M-9.2,1.0 L-8.2,-4.0 L-1.0,-6.0 L7.2,-4.6 L9.2,0.2 L4.4,2.0 L-5.2,2.0 Z" fill="#9a978f"/>
        <path d="M-7.6,-3.6 L-1.0,-5.7 L6.6,-4.3 L4.0,-1.8 L-4.8,-1.8 Z" fill="#ccc9c0"/>
        <path d="M4.0,-1.8 L7.2,-4.6 L9.2,0.2 L4.4,2.0 Z" fill="#6b6861"/>
        <path d="M-7.4,-2.4 Q-4.6,-5.4 -0.4,-5.4 Q-2.2,-3.4 -4.2,-2.2 Z" fill="#6c9a2e" opacity="0.88"/>
        <path d="M-3.5,-2.2 L3.8,-2.8" stroke="#52504a" stroke-width="0.65" fill="none" opacity="0.65"/>
        <path d="M4.8,2.1 Q5.2,-1.0 8.2,-1.4 Q11.0,-1.0 11.2,1.5 Q9.2,2.5 4.8,2.1 Z" fill="#89867f"/>
        <ellipse cx="-6.8" cy="2.2" rx="1.8" ry="0.9" fill="#9d9a92"/>
        <ellipse cx="-3.6" cy="2.4" rx="1.2" ry="0.6" fill="#b49e83"/>
        <g transform="translate(-1.8, 1.4)">${grassTuft(seed + 19, 3, 4.8, grassPal)}</g>
      `;
    }
    return `<g class="iso-boulder-cluster" transform="scale(${(mirror * s).toFixed(3)}, ${s.toFixed(3)})">${inner}</g>`;
  }

  function renderRimPebbles(seed, scale) {
    const s = scale || 1;
    const tones = [
      ['#8f8c85', '#bab7af'],
      ['#a89278', '#c6b197'],
      ['#848a6b', '#a4ab88'],
      ['#987460', '#b8927c']
    ];
    const t1 = tones[Math.floor(seededRand(seed + 1) * tones.length)];
    const t2 = tones[Math.floor(seededRand(seed + 7) * tones.length)];
    return `
      <g class="iso-rim-pebbles" transform="scale(${s.toFixed(3)})">
        <ellipse cx="0" cy="0.9" rx="5.2" ry="2.1" fill="#182409" opacity="0.22"/>
        <g transform="translate(-1.5, 0.2)">${grassTuft(seed + 3, 4, 5.8, ['#549020', '#74b02e', '#8ec742'])}</g>
        <ellipse cx="-1.6" cy="0.2" rx="3.4" ry="1.8" fill="${t1[0]}"/>
        <ellipse cx="-2.1" cy="-0.3" rx="2.3" ry="1.1" fill="${t1[1]}" opacity="0.82"/>
        <ellipse cx="2.6" cy="0.7" rx="2.3" ry="1.3" fill="${t2[0]}"/>
        <ellipse cx="2.2" cy="0.3" rx="1.5" ry="0.75" fill="${t2[1]}" opacity="0.82"/>
        <ellipse cx="-4.6" cy="1.1" rx="1.3" ry="0.7" fill="#9a978f"/>
      </g>
    `;
  }


  // Organic curved island contour in (u, v) space — rounded corners with undulating bays & lobes between edges
  function organicIslandRadius(theta, seed) {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const p = 2.65;
    const squircle = Math.pow(Math.pow(Math.abs(c), p) + Math.pow(Math.abs(s), p), -1 / p);
    const ph1 = seed * 0.17 + 0.55;
    const ph2 = seed * 0.31 + 1.85;
    const ph3 = seed * 0.43 + 3.2;
    const wave =
      1.0 +
      0.072 * Math.sin(3 * theta + ph1) +
      0.052 * Math.cos(4 * theta + ph2) +
      0.036 * Math.sin(5 * theta + ph3) +
      0.020 * Math.cos(7 * theta - ph1 * 0.7);
    return squircle * wave;
  }

  function isPointInsideIsland(u, v, half, margin, seed) {
    const theta = Math.atan2(v, u);
    const maxR = organicIslandRadius(theta, seed) * half * margin;
    return (u * u + v * v) <= maxR * maxR;
  }

  function buildIslandContourPoints(half, scale, seed, segments, centerX, centerY, cosA, sinA, pitch, yOffset) {
    const pts = [];
    const yOff = yOffset || 0;
    for (let i = 0; i < segments; i++) {
      const theta = (i / segments) * Math.PI * 2;
      const r = organicIslandRadius(theta, seed) * half * scale;
      const u = Math.cos(theta) * r;
      const v = Math.sin(theta) * r;
      const p = projectIso(u, v, centerX, centerY, cosA, sinA, pitch);
      pts.push({ x: p.x, y: p.y + yOff, u, v, theta });
    }
    return pts;
  }

  function extractFrontRimArc(contourPts) {
    const n = contourPts.length;
    if (n < 4) return contourPts.slice();
    let minIdx = 0;
    let maxIdx = 0;
    for (let i = 1; i < n; i++) {
      if (contourPts[i].x < contourPts[minIdx].x) minIdx = i;
      if (contourPts[i].x > contourPts[maxIdx].x) maxIdx = i;
    }
    const arcA = [];
    for (let i = minIdx; ; i = (i + 1) % n) {
      arcA.push(contourPts[i]);
      if (i === maxIdx) break;
    }
    const arcB = [];
    for (let i = minIdx; ; i = (i - 1 + n) % n) {
      arcB.push(contourPts[i]);
      if (i === maxIdx) break;
    }
    const avgY = (arr) => {
      let s = 0;
      for (let i = 0; i < arr.length; i++) s += arr[i].y;
      return s / (arr.length || 1);
    };
    return avgY(arcA) >= avgY(arcB) ? arcA : arcB;
  }

  function buildOpenSmoothPath(pts) {
    const n = pts.length;
    if (n < 2) return '';
    if (n === 2) return `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)} L ${pts[1].x.toFixed(1)},${pts[1].y.toFixed(1)}`;
    let d = `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < n - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) * 0.5;
      const my = (pts[i].y + pts[i + 1].y) * 0.5;
      d += ` Q ${pts[i].x.toFixed(1)},${pts[i].y.toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)}`;
    }
    const last = pts[n - 1];
    d += ` L ${last.x.toFixed(1)},${last.y.toFixed(1)}`;
    return d;
  }

  function evalWallDepthAtT(baseDepth, t, seed) {
    // Slightly fuller beneath the middle like a sculpted earthen bowl/slab
    const belly = 0.88 + 0.19 * Math.sin(t * Math.PI);
    const wave = 0.055 * Math.sin(t * Math.PI * 3 + seed * 0.23) + 0.03 * Math.cos(t * Math.PI * 5 - seed * 0.11);
    return baseDepth * (belly + wave);
  }

  function buildCurvedWallPathAndPoints(frontPts, wallDepth, seed) {
    const n = frontPts.length;
    const bottomPts = [];
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0.5;
      const wd = evalWallDepthAtT(wallDepth, t, seed);
      bottomPts.push({ x: frontPts[i].x, y: frontPts[i].y + wd });
    }
    const topD = buildOpenSmoothPath(frontPts);
    const botRev = bottomPts.slice().reverse();
    let botD = ` L ${botRev[0].x.toFixed(1)},${botRev[0].y.toFixed(1)}`;
    for (let i = 1; i < botRev.length - 1; i++) {
      const mx = (botRev[i].x + botRev[i + 1].x) * 0.5;
      const my = (botRev[i].y + botRev[i + 1].y) * 0.5;
      botD += ` Q ${botRev[i].x.toFixed(1)},${botRev[i].y.toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)}`;
    }
    const endBot = botRev[botRev.length - 1];
    botD += ` L ${endBot.x.toFixed(1)},${endBot.y.toFixed(1)} Z`;
    return { wallPath: topD + botD, bottomPts };
  }

  function renderCurvedSoilDetails(frontPts, bottomPts, N, wallDepth, seedBase) {
    const n = frontPts.length;
    if (n < 4) return '';
    const out = [];

    // Subtle shaded vertical crease bands on inward-curving bays for sculpted 3D depth
    let shadowD = '';
    for (let i = 2; i < n - 2; i += 3) {
      const prev = frontPts[i - 2];
      const curr = frontPts[i];
      const next = frontPts[i + 2];
      const chordY = (prev.y + next.y) * 0.5;
      const curveDip = curr.y - chordY;
      // Positive curveDip = outward headland, negative = inward bay
      if (curveDip < -0.55) {
        const bx = curr.x;
        const by = bottomPts[i].y;
        const w = Math.max(4, (next.x - prev.x) * 0.42);
        shadowD += `M${(bx - w).toFixed(1)},${curr.y.toFixed(1)} L${(bx + w).toFixed(1)},${curr.y.toFixed(1)} L${(bx + w).toFixed(1)},${by.toFixed(1)} L${(bx - w).toFixed(1)},${by.toFixed(1)} Z `;
      }
    }
    if (shadowD) {
      out.push(`<path d="${shadowD}" fill="rgba(20,10,4,0.16)"/>`);
    }

    // Layered earthen sediment strata curving along the sculpted rim
    const strataSpecs = [
      { frac: 0.24, w: 3.2, c: 'rgba(28,15,6,0.28)' },
      { frac: 0.48, w: 2.0, c: 'rgba(196,150,98,0.22)' },
      { frac: 0.72, w: 3.5, c: 'rgba(22,11,4,0.32)' },
      { frac: 0.88, w: 2.4, c: 'rgba(16,8,2,0.26)' }
    ];
    strataSpecs.forEach((b, bi) => {
      let d = '';
      for (let i = 0; i < n; i += 2) {
        const pTop = frontPts[i];
        const pBot = bottomPts[i];
        const wob = (seededRand(seedBase + bi * 53 + i * 11) - 0.5) * 3.4;
        const y = pTop.y + (pBot.y - pTop.y) * b.frac + wob;
        d += `${i === 0 ? 'M' : ' L'}${pTop.x.toFixed(1)},${y.toFixed(1)}`;
      }
      out.push(`<path d="${d}" stroke="${b.c}" stroke-width="${b.w}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`);
    });

    // Embedded cobbles/pebbles merged cleanly by count cap so large groves stay light
    const stoneCount = N >= 12 ? Math.min(28, N + 10) : Math.max(12, Math.min(26, N * 2.8));
    let sDark = '', sMid = '', sHi = '';
    for (let i = 0; i < stoneCount; i++) {
      const t = 0.04 + seededRand(seedBase + i * 41) * 0.92;
      const idx = Math.min(n - 1, Math.floor(t * (n - 1)));
      const pTop = frontPts[idx];
      const pBot = bottomPts[idx];
      const depthFrac = 0.18 + seededRand(seedBase + i * 73 + 9) * 0.66;
      const cx = pTop.x;
      const cy = pTop.y + (pBot.y - pTop.y) * depthFrac;
      const big = seededRand(seedBase + i * 31) > 0.78;
      const rx = (big ? 5.8 : 2.6) + seededRand(seedBase + i * 19) * (big ? 3.5 : 2.8);
      const ry = rx * (0.48 + seededRand(seedBase + i * 23) * 0.24);
      const ell = (x, y, a, b) =>
        `M${(x - a).toFixed(1)},${y.toFixed(1)} a${a.toFixed(1)},${b.toFixed(1)} 0 1,0 ${(a * 2).toFixed(1)},0 a${a.toFixed(1)},${b.toFixed(1)} 0 1,0 ${(-a * 2).toFixed(1)},0 `;
      sDark += ell(cx, cy + ry * 0.35, rx * 1.05, ry);
      if (i % 2 === 0) sMid += ell(cx, cy, rx, ry * 0.92);
      else sHi += ell(cx - rx * 0.12, cy - ry * 0.2, rx * 0.78, ry * 0.68);
    }
    out.push(`<path d="${sDark}" fill="rgba(18,9,3,0.34)"/>`);
    if (sMid) out.push(`<path d="${sMid}" fill="#746e66" opacity="0.82"/>`);
    if (sHi) out.push(`<path d="${sHi}" fill="#9a7250" opacity="0.72"/>`);

    // Delicate dangling root tendrils merged into a single path
    const rootCount = Math.min(20, Math.max(6, Math.round(N * 1.1)));
    let rootsD = '';
    for (let i = 0; i < rootCount; i++) {
      const t = 0.06 + seededRand(seedBase + i * 97) * 0.88;
      const idx = Math.min(n - 1, Math.floor(t * (n - 1)));
      const pTop = frontPts[idx];
      const pBot = bottomPts[idx];
      const availH = pBot.y - pTop.y;
      const len = availH * (0.28 + seededRand(seedBase + i * 61) * 0.48);
      const sway = (seededRand(seedBase + i * 43) - 0.5) * 9;
      const x0 = pTop.x;
      const y0 = pTop.y + 4;
      rootsD += `M${x0.toFixed(1)},${y0.toFixed(1)} C${(x0 + sway).toFixed(1)},${(y0 + len * 0.38).toFixed(1)} ${(x0 - sway * 0.6).toFixed(1)},${(y0 + len * 0.72).toFixed(1)} ${(x0 + sway * 0.35).toFixed(1)},${(y0 + len).toFixed(1)} `;
    }
    out.push(`<path d="${rootsD}" stroke="#3e2514" stroke-width="1.05" fill="none" stroke-linecap="round" opacity="0.82"/>`);

    // Soft ambient occlusion band right beneath the mossy turf lip
    const aoD = buildOpenSmoothPath(frontPts.map((p) => ({ x: p.x, y: p.y + 3.5 })));
    out.push(`<path d="${aoD}" stroke="rgba(16,8,2,0.5)" stroke-width="8" fill="none" stroke-linecap="round"/>`);

    // Dark grounded soil base fade
    const botEdgeD = buildOpenSmoothPath(bottomPts);
    out.push(`<path d="${botEdgeD}" stroke="rgba(16,8,2,0.45)" stroke-width="5" fill="none" stroke-linecap="round"/>`);
    return out.join('');
  }

  function renderCurvedTurfEdge(frontPts, N, seedBase) {
    const n = frontPts.length;
    if (n < 3) return '';
    // Build smooth undulating mossy turf overhang following every curve & bay of the slab
    let lipTop = `M ${frontPts[0].x.toFixed(1)},${(frontPts[0].y - 1.5).toFixed(1)}`;
    for (let i = 1; i < n - 1; i++) {
      const mx = (frontPts[i].x + frontPts[i + 1].x) * 0.5;
      const my = (frontPts[i].y + frontPts[i + 1].y) * 0.5 - 1.5;
      lipTop += ` Q ${frontPts[i].x.toFixed(1)},${(frontPts[i].y - 1.5).toFixed(1)} ${mx.toFixed(1)},${my.toFixed(1)}`;
    }
    lipTop += ` L ${frontPts[n - 1].x.toFixed(1)},${(frontPts[n - 1].y - 1.5).toFixed(1)}`;

    let lipBot = '';
    for (let i = n - 1; i >= 1; i--) {
      const p0 = frontPts[i];
      const p1 = frontPts[i - 1];
      const drop = 5.5 + seededRand(seedBase + i * 29) * 6.5;
      const mx = (p0.x + p1.x) * 0.5;
      const my = (p0.y + p1.y) * 0.5 + drop;
      const ex = p1.x;
      const ey = p1.y + (i === 1 ? 1.0 : 2.8 + seededRand(seedBase + i * 17) * 2.2);
      lipBot += ` Q ${mx.toFixed(1)},${my.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
    }
    const lipPath = `${lipTop}${lipBot} Z`;

    // Merged drooping grass blades + crest blades along the curved arc
    const bladeStride = N >= 12 ? 1.5 : 1;
    let bDark = '', bFill = '', bLite = '', cFill = '', cLite = '';
    let idxCounter = 0;
    for (let i = 0; i < n - 1; i += bladeStride) {
      const fi = Math.min(n - 2, Math.floor(i));
      const frac = i - fi;
      const p0 = frontPts[fi];
      const p1 = frontPts[fi + 1];
      const x = p0.x + (p1.x - p0.x) * frac;
      const y = p0.y + (p1.y - p0.y) * frac + 2.6;
      const subCount = N >= 12 ? 1 : 2;
      for (let s = 0; s < subCount; s++) {
        const subT = s === 0 ? 0.25 : 0.72;
        const bx = p0.x + (p1.x - p0.x) * Math.min(0.95, frac + subT * 0.6);
        const by = p0.y + (p1.y - p0.y) * Math.min(0.95, frac + subT * 0.6) + 2.8;
        const len = 4.2 + seededRand(seedBase + idxCounter * 13) * 7.2;
        const lean = (seededRand(seedBase + idxCounter * 19) - 0.5) * 4.2;
        const seg = `M${(bx - 1.1).toFixed(1)},${by.toFixed(1)} Q${(bx + lean * 0.3).toFixed(1)},${(by + len * 0.58).toFixed(1)} ${(bx + lean).toFixed(1)},${(by + len).toFixed(1)} Q${(bx + 0.5).toFixed(1)},${(by + len * 0.5).toFixed(1)} ${(bx + 1.1).toFixed(1)},${by.toFixed(1)} Z`;
        if (idxCounter % 3 === 0) bDark += seg;
        else if (idxCounter % 3 === 1) bFill += seg;
        else bLite += seg;
        idxCounter++;
      }
      if (fi % 2 === 0) {
        const h = 2.6 + seededRand(seedBase + i * 31) * 3.4;
        const lean = (seededRand(seedBase + i * 37) - 0.5) * 3.0;
        const cSeg = `M${(x - 0.9).toFixed(1)},${(y - 2.6).toFixed(1)} L${(x + lean).toFixed(1)},${(y - 2.6 - h).toFixed(1)} L${(x + 0.9).toFixed(1)},${(y - 2.6).toFixed(1)} Z`;
        if (fi % 4 === 0) cLite += cSeg; else cFill += cSeg;
      }
    }

    const shadowArc = buildOpenSmoothPath(frontPts.map((p) => ({ x: p.x, y: p.y + 6.5 })));
    return (
      `<path d="${shadowArc}" fill="none" stroke="rgba(22,12,4,0.34)" stroke-width="5" stroke-linecap="round"/>` +
      `<path d="${lipPath}" fill="url(#isoCurvedTurfGrad)"/>` +
      (bDark ? `<path d="${bDark}" fill="#4d821c"/>` : '') +
      (bFill ? `<path d="${bFill}" fill="#76b430"/>` : '') +
      (bLite ? `<path d="${bLite}" fill="#9cd64c"/>` : '') +
      (cFill ? `<path d="${cFill}" fill="#7ab834"/>` : '') +
      (cLite ? `<path d="${cLite}" fill="#a6e056"/>` : '')
    );
  }

  function renderSoilStones(p0, p1, isShaded, gridSize, wallDepth, seedBase) {
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const out = [];

    // Sediment strata bands following the wall slope
    const bands = [
      { d: 0.32, w: 2.4, c: isShaded ? 'rgba(30,16,6,0.28)' : 'rgba(40,22,8,0.22)' },
      { d: 0.58, w: 1.4, c: isShaded ? 'rgba(150,110,70,0.16)' : 'rgba(196,150,100,0.2)' },
      { d: 0.78, w: 3, c: isShaded ? 'rgba(20,10,4,0.3)' : 'rgba(34,18,6,0.24)' }
    ];
    bands.forEach((b, bi) => {
      let d = '';
      const steps = 14;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const wob = (seededRand(seedBase + bi * 57 + i * 11) - 0.5) * 3;
        const x = p0.x + dx * t;
        const y = p0.y + dy * t + b.d * wallDepth + wob;
        d += `${i ? ' L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
      }
      out.push(`<path d="${d}" stroke="${b.c}" stroke-width="${b.w}" fill="none" stroke-linejoin="round"/>`);
    });

    // Embedded stones with lit top faces and contact shadows
    const numStones = gridSize >= 10 ? Math.min(20, gridSize + 4) : Math.max(10, Math.min(34, gridSize * 3.5));
    for (let i = 0; i < numStones; i++) {
      const t = 0.04 + seededRand(i * 41 + seedBase) * 0.92;
      const depth = 0.2 + seededRand(i * 73 + seedBase + 13) * 0.68;
      const cx = p0.x + dx * t;
      const cy = p0.y + dy * t + depth * wallDepth;
      const big = seededRand(i * 31 + seedBase) > 0.82;
      const rx = (big ? 6 : 2.4) + seededRand(i * 19 + 7) * (big ? 4 : 3.6);
      const ry = rx * (0.5 + seededRand(i * 23 + 3) * 0.25);
      const rot = (isShaded ? -18 : 18) + (seededRand(i * 13) - 0.5) * 24;
      const grey = seededRand(i * 59 + seedBase) > 0.55;
      const base = grey
        ? (isShaded ? '#5f5b55' : '#85807a')
        : (isShaded ? (i % 2 ? '#5a3a24' : '#6b4730') : (i % 2 ? '#8a6242' : '#9c7553'));
      const hi = grey ? (isShaded ? '#7a766f' : '#aaa59d') : (isShaded ? '#7c5a3e' : '#b48c66');
      const tf = `transform="rotate(${rot.toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)})"`;
      out.push(
        `<ellipse cx="${cx.toFixed(1)}" cy="${(cy + ry * 0.45).toFixed(1)}" rx="${(rx * 1.05).toFixed(1)}" ry="${ry.toFixed(1)}" ${tf} fill="rgba(20,10,4,0.35)"/>` +
        `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" ${tf} fill="${base}"/>` +
        `<ellipse cx="${(cx - rx * 0.2).toFixed(1)}" cy="${(cy - ry * 0.35).toFixed(1)}" rx="${(rx * 0.6).toFixed(1)}" ry="${(ry * 0.4).toFixed(1)}" ${tf} fill="${hi}" opacity="0.75"/>`
      );
    }

    // Fine grit specks (capped on large groves where walls are zoomed out)
    const specks = gridSize >= 10 ? 18 : Math.min(48, gridSize * 6);
    for (let i = 0; i < specks; i++) {
      const t = seededRand(seedBase * 3 + i * 17);
      const depth = 0.12 + seededRand(seedBase * 5 + i * 29) * 0.85;
      const x = p0.x + dx * t;
      const y = p0.y + dy * t + depth * wallDepth;
      const light = seededRand(i * 7 + seedBase) > 0.5;
      out.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.5 + seededRand(i * 3 + seedBase) * 0.8).toFixed(2)}" fill="${light ? 'rgba(210,170,120,0.35)' : 'rgba(25,12,4,0.4)'}"/>`);
    }

    // Roots threading down from the turf
    const roots = Math.max(3, Math.round(gridSize * 0.9));
    for (let i = 0; i < roots; i++) {
      const t = 0.06 + seededRand(seedBase + i * 97) * 0.88;
      const x0 = p0.x + dx * t;
      const y0 = p0.y + dy * t + 4;
      const len = wallDepth * (0.3 + seededRand(seedBase + i * 61) * 0.55);
      const sway = (seededRand(seedBase + i * 43) - 0.5) * 10;
      const col = isShaded ? '#3e2716' : '#5a3b22';
      out.push(
        `<path d="M${x0.toFixed(1)},${y0.toFixed(1)} C${(x0 + sway).toFixed(1)},${(y0 + len * 0.35).toFixed(1)} ${(x0 - sway * 0.6).toFixed(1)},${(y0 + len * 0.7).toFixed(1)} ${(x0 + sway * 0.4).toFixed(1)},${(y0 + len).toFixed(1)}" stroke="${col}" stroke-width="${(0.9 + seededRand(i + seedBase) * 0.9).toFixed(2)}" fill="none" stroke-linecap="round" opacity="0.85"/>` +
        `<path d="M${(x0 + sway * 0.5).toFixed(1)},${(y0 + len * 0.45).toFixed(1)} q${(sway * 0.4).toFixed(1)},4 ${(sway * 0.2 + 3).toFixed(1)},7" stroke="${col}" stroke-width="0.6" fill="none" stroke-linecap="round" opacity="0.7"/>`
      );
    }

    // Ambient occlusion right under the turf lip + darkening toward the base
    out.push(`<path d="M${p0.x.toFixed(1)},${(p0.y + 3).toFixed(1)} L${p1.x.toFixed(1)},${(p1.y + 3).toFixed(1)}" stroke="rgba(15,8,2,0.45)" stroke-width="7" fill="none"/>`);
    return out.join('');
  }


  function renderScallopedTurfEdge(pStart, pEnd, isShaded, gridSize, seedBase, exactSegments) {
    const segments = exactSegments || Math.max(10, gridSize * 3);
    const dx = pEnd.x - pStart.x;
    const dy = pEnd.y - pStart.y;
    let d = `M ${pStart.x.toFixed(1)},${pStart.y.toFixed(1)}`;
    for (let i = 0; i < segments; i++) {
      const t1 = (i + 0.5) / segments;
      const t2 = (i + 1) / segments;
      const drop = 5 + seededRand(i * 29 + seedBase) * 6.5;
      const mx = pStart.x + dx * t1;
      const my = pStart.y + dy * t1 + drop;
      const ex = pStart.x + dx * t2;
      const ey = pStart.y + dy * t2 + (i === segments - 1 ? 0 : 1.5);
      d += ` Q ${mx.toFixed(1)},${my.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
    }
    d += ` L ${pEnd.x.toFixed(1)},${(pEnd.y - 2).toFixed(1)} L ${pStart.x.toFixed(1)},${(pStart.y - 2).toFixed(1)} Z`;
    const shadowD = d.replace(/Z$/, '');
    const fill = isShaded ? '#5f9626' : '#86c23a';
    const dark = isShaded ? '#4a7a1c' : '#6aa42c';
    const lite = isShaded ? '#7fb535' : '#a6dc55';

    // Drooping grass blades hanging over the edge (merged by shade to reduce SVG DOM nodes)
    const edgeLen = Math.hypot(dx, dy);
    const bladeStep = gridSize >= 10 ? 7.5 : 3.6;
    const count = Math.round(edgeLen / bladeStep);
    let bDark = '', bFill = '', bLite = '';
    for (let i = 0; i < count; i++) {
      const t = (i + seededRand(seedBase + i * 7)) / count;
      const x = pStart.x + dx * t;
      const y = pStart.y + dy * t + 3;
      const len = 4 + seededRand(seedBase + i * 13) * 7;
      const lean = (seededRand(seedBase + i * 19) - 0.5) * 4;
      const seg = `M${(x - 1).toFixed(1)},${y.toFixed(1)} Q${(x + lean * 0.3).toFixed(1)},${(y + len * 0.6).toFixed(1)} ${(x + lean).toFixed(1)},${(y + len).toFixed(1)} Q${(x + 0.4).toFixed(1)},${(y + len * 0.5).toFixed(1)} ${(x + 1).toFixed(1)},${y.toFixed(1)} Z`;
      if (i % 3 === 0) bDark += seg;
      else if (i % 3 === 1) bFill += seg;
      else bLite += seg;
    }
    const blades =
      (bDark ? `<path d="${bDark}" fill="${dark}"/>` : '') +
      (bFill ? `<path d="${bFill}" fill="${fill}"/>` : '') +
      (bLite ? `<path d="${bLite}" fill="${lite}"/>` : '');
    // Upright blades along the top crest (merged by shade)
    const crestStep = gridSize >= 10 ? 9.5 : 4.8;
    const cCount = Math.round(edgeLen / crestStep);
    let cFill = '', cLite = '';
    for (let i = 0; i < cCount; i++) {
      const t = (i + seededRand(seedBase + i * 23)) / cCount;
      const x = pStart.x + dx * t;
      const y = pStart.y + dy * t;
      const h = 2.5 + seededRand(seedBase + i * 31) * 3.5;
      const lean = (seededRand(seedBase + i * 37) - 0.5) * 3;
      const seg = `M${(x - 0.8).toFixed(1)},${y.toFixed(1)} L${(x + lean).toFixed(1)},${(y - h).toFixed(1)} L${(x + 0.8).toFixed(1)},${y.toFixed(1)} Z`;
      if (i % 2) cLite += seg; else cFill += seg;
    }
    const crest =
      (cFill ? `<path d="${cFill}" fill="${fill}"/>` : '') +
      (cLite ? `<path d="${cLite}" fill="${lite}"/>` : '');
    return `
      <path d="${shadowD}" fill="none" stroke="rgba(26,14,6,0.4)" stroke-width="3.5" transform="translate(0, 2.5)"/>
      <path d="${d}" fill="${fill}"/>
      <path d="${shadowD}" fill="none" stroke="${dark}" stroke-width="1.2" opacity="0.7"/>
      ${blades}
      ${crest}
    `;
  }

  function buildForestPonds(N, itemCount) {
    const maxAllowed = itemCount > 0 ? Math.max(0, N * N - itemCount) : N * N;
    if (maxAllowed <= 0) return { ponds: [], pondTileKeys: new Set() };

    const candidates = [];
    if (N === 4) {
      candidates.push({ tiles: [{ r: 2, c: 1 }], seed: 401, hasKoi: false });
    } else if (N === 5) {
      candidates.push(
        { tiles: [{ r: 1, c: 3 }], seed: 501, hasKoi: false },
        { tiles: [{ r: 3, c: 1 }], seed: 502, hasKoi: true }
      );
    } else if (N === 6) {
      candidates.push(
        { tiles: [{ r: 1, c: 2 }, { r: 1, c: 3 }], seed: 601, hasKoi: true },
        { tiles: [{ r: 4, c: 1 }], seed: 602, hasKoi: false }
      );
    } else if (N === 8) {
      candidates.push(
        { tiles: [{ r: 2, c: 2 }, { r: 2, c: 3 }], seed: 801, hasKoi: true },
        { tiles: [{ r: 5, c: 5 }], seed: 802, hasKoi: false },
        { tiles: [{ r: 5, c: 1 }], seed: 803, hasKoi: false }
      );
    } else if (N === 10) {
      candidates.push(
        { tiles: [{ r: 2, c: 2 }, { r: 2, c: 3 }], seed: 1001, hasKoi: true },
        { tiles: [{ r: 5, c: 7 }, { r: 6, c: 7 }], seed: 1002, hasKoi: true },
        { tiles: [{ r: 7, c: 2 }], seed: 1003, hasKoi: false },
        { tiles: [{ r: 2, c: 7 }], seed: 1004, hasKoi: false }
      );
    } else if (N === 12) {
      candidates.push(
        { tiles: [{ r: 2, c: 2 }, { r: 2, c: 3 }], seed: 1201, hasKoi: true },
        { tiles: [{ r: 6, c: 8 }, { r: 7, c: 8 }], seed: 1202, hasKoi: true },
        { tiles: [{ r: 9, c: 3 }], seed: 1203, hasKoi: false },
        { tiles: [{ r: 3, c: 9 }], seed: 1204, hasKoi: false },
        { tiles: [{ r: 6, c: 4 }], seed: 1205, hasKoi: false }
      );
    } else {
      candidates.push(
        { tiles: [{ r: 2, c: 2 }, { r: 2, c: 3 }], seed: 1401, hasKoi: true },
        { tiles: [{ r: 6, c: 9 }, { r: 7, c: 9 }], seed: 1402, hasKoi: true },
        { tiles: [{ r: 10, c: 4 }, { r: 10, c: 5 }], seed: 1403, hasKoi: true },
        { tiles: [{ r: 3, c: N - 3 }], seed: 1404, hasKoi: false },
        { tiles: [{ r: N - 4, c: 2 }], seed: 1405, hasKoi: false },
        { tiles: [{ r: Math.floor(N / 2), c: Math.floor(N / 2) - 1 }], seed: 1406, hasKoi: false }
      );
      if (N >= 16) {
        candidates.push(
          { tiles: [{ r: N - 3, c: N - 4 }], seed: 1601, hasKoi: false },
          { tiles: [{ r: 4, c: Math.floor(N / 2) }], seed: 1602, hasKoi: true }
        );
      }
    }

    const ponds = [];
    const pondTileKeys = new Set();
    let usedTiles = 0;

    candidates.forEach((cand) => {
      if (usedTiles + cand.tiles.length > maxAllowed) return;
      const valid = cand.tiles.every((t) => (
        t.r >= 0 && t.r < N && t.c >= 0 && t.c < N && !pondTileKeys.has(`${t.r},${t.c}`)
      ));
      if (!valid) return;
      cand.tiles.forEach((t) => pondTileKeys.add(`${t.r},${t.c}`));
      usedTiles += cand.tiles.length;
      ponds.push(cand);
    });

    return { ponds, pondTileKeys };
  }

  function getStepDir(fromTile, toTile) {
    if (!fromTile || !toTile) return null;
    const dr = toTile.r - fromTile.r;
    const dc = toTile.c - fromTile.c;
    if (dr === -1 && dc === 0) return 'N';
    if (dr === 0 && dc === 1) return 'E';
    if (dr === 1 && dc === 0) return 'S';
    if (dr === 0 && dc === -1) return 'W';
    return null;
  }

  const STREAM_DIRS = {
    N: { du: 0, dv: -0.5, dr: -1, dc: 0, nu: 0, nv: -1, pu: 1, pv: 0 },
    E: { du: 0.5, dv: 0, dr: 0, dc: 1, nu: 1, nv: 0, pu: 0, pv: 1 },
    S: { du: 0, dv: 0.5, dr: 1, dc: 0, nu: 0, nv: 1, pu: -1, pv: 0 },
    W: { du: -0.5, dv: 0, dr: 0, dc: -1, nu: -1, nv: 0, pu: 0, pv: -1 }
  };

  function buildForestStreams(N, ponds, pondTileKeys) {
    const candidates = [];
    if (N === 4) {
      candidates.push(
        { tiles: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 1, c: 1 }], toPond: { r: 2, c: 1 }, hw: 0.048, seed: 4101 },
        { tiles: [{ r: 1, c: 0 }, { r: 1, c: 1 }], hw: 0.032, seed: 4102 },
        { tiles: [{ r: 3, c: 1 }, { r: 3, c: 2 }], fromPond: { r: 2, c: 1 }, hw: 0.048, seed: 4103 },
        { tiles: [{ r: 0, c: 2 }, { r: 0, c: 3 }, { r: 1, c: 3 }, { r: 2, c: 3 }, { r: 2, c: 2 }, { r: 3, c: 2 }], hw: 0.034, seed: 4104 }
      );
    } else if (N === 5) {
      candidates.push(
        { tiles: [{ r: 0, c: 1 }, { r: 0, c: 2 }, { r: 0, c: 3 }], toPond: { r: 1, c: 3 }, hw: 0.048, seed: 5101 },
        { tiles: [{ r: 0, c: 4 }, { r: 1, c: 4 }], toPond: { r: 1, c: 3 }, hw: 0.032, seed: 5102 },
        { tiles: [{ r: 2, c: 3 }, { r: 3, c: 3 }, { r: 4, c: 3 }], fromPond: { r: 1, c: 3 }, hw: 0.046, seed: 5103 },
        { tiles: [{ r: 1, c: 0 }, { r: 2, c: 0 }, { r: 2, c: 1 }], toPond: { r: 3, c: 1 }, hw: 0.042, seed: 5104 },
        { tiles: [{ r: 1, c: 1 }, { r: 2, c: 1 }], hw: 0.030, seed: 5105 },
        { tiles: [{ r: 4, c: 1 }, { r: 4, c: 2 }, { r: 4, c: 3 }], fromPond: { r: 3, c: 1 }, hw: 0.042, seed: 5106 },
        { tiles: [{ r: 2, c: 2 }, { r: 3, c: 2 }, { r: 3, c: 3 }], hw: 0.030, seed: 5107 }
      );
    } else if (N === 6) {
      candidates.push(
        { tiles: [{ r: 0, c: 0 }, { r: 0, c: 1 }, { r: 0, c: 2 }], toPond: { r: 1, c: 2 }, hw: 0.048, seed: 6101 },
        { tiles: [{ r: 0, c: 4 }, { r: 0, c: 3 }], toPond: { r: 1, c: 3 }, hw: 0.034, seed: 6102 },
        { tiles: [{ r: 1, c: 4 }, { r: 2, c: 4 }, { r: 3, c: 4 }, { r: 4, c: 4 }, { r: 5, c: 4 }], fromPond: { r: 1, c: 3 }, hw: 0.046, seed: 6103 },
        { tiles: [{ r: 1, c: 5 }, { r: 2, c: 5 }, { r: 2, c: 4 }], hw: 0.030, seed: 6104 },
        { tiles: [{ r: 2, c: 1 }, { r: 3, c: 1 }], toPond: { r: 4, c: 1 }, hw: 0.044, seed: 6105 },
        { tiles: [{ r: 3, c: 0 }, { r: 4, c: 0 }], toPond: { r: 4, c: 1 }, hw: 0.030, seed: 6106 },
        { tiles: [{ r: 5, c: 1 }, { r: 5, c: 2 }, { r: 5, c: 3 }, { r: 5, c: 4 }], fromPond: { r: 4, c: 1 }, hw: 0.044, seed: 6107 },
        { tiles: [{ r: 2, c: 2 }, { r: 3, c: 2 }, { r: 3, c: 3 }, { r: 4, c: 3 }, { r: 4, c: 4 }], hw: 0.032, seed: 6108 }
      );
    } else if (N === 8) {
      candidates.push(
        { tiles: [{ r: 0, c: 1 }, { r: 0, c: 2 }, { r: 1, c: 2 }], toPond: { r: 2, c: 2 }, hw: 0.050, seed: 8101 },
        { tiles: [{ r: 1, c: 0 }, { r: 1, c: 1 }, { r: 1, c: 2 }], hw: 0.032, seed: 8102 },
        { tiles: [{ r: 0, c: 5 }, { r: 1, c: 5 }, { r: 1, c: 4 }, { r: 1, c: 3 }], toPond: { r: 2, c: 3 }, hw: 0.034, seed: 8103 },
        { tiles: [{ r: 2, c: 4 }, { r: 3, c: 4 }, { r: 4, c: 4 }, { r: 4, c: 5 }], fromPond: { r: 2, c: 3 }, toPond: { r: 5, c: 5 }, hw: 0.048, seed: 8104 },
        { tiles: [{ r: 3, c: 6 }, { r: 4, c: 6 }, { r: 5, c: 6 }], toPond: { r: 5, c: 5 }, hw: 0.032, seed: 8105 },
        { tiles: [{ r: 6, c: 5 }, { r: 6, c: 6 }, { r: 7, c: 6 }], fromPond: { r: 5, c: 5 }, hw: 0.044, seed: 8106 },
        { tiles: [{ r: 3, c: 1 }, { r: 4, c: 1 }], toPond: { r: 5, c: 1 }, hw: 0.044, seed: 8107 },
        { tiles: [{ r: 4, c: 0 }, { r: 5, c: 0 }], toPond: { r: 5, c: 1 }, hw: 0.030, seed: 8108 },
        { tiles: [{ r: 6, c: 1 }, { r: 6, c: 2 }, { r: 6, c: 3 }, { r: 6, c: 4 }, { r: 6, c: 5 }], fromPond: { r: 5, c: 1 }, hw: 0.042, seed: 8109 },
        { tiles: [{ r: 3, c: 2 }, { r: 3, c: 3 }, { r: 4, c: 3 }, { r: 5, c: 3 }, { r: 6, c: 3 }], hw: 0.030, seed: 8110 }
      );
    } else if (N === 10) {
      candidates.push(
        { tiles: [{ r: 0, c: 1 }, { r: 0, c: 2 }, { r: 1, c: 2 }], toPond: { r: 2, c: 2 }, hw: 0.050, seed: 10101 },
        { tiles: [{ r: 1, c: 0 }, { r: 1, c: 1 }, { r: 1, c: 2 }], hw: 0.032, seed: 10102 },
        { tiles: [{ r: 2, c: 4 }, { r: 2, c: 5 }, { r: 2, c: 6 }], fromPond: { r: 2, c: 3 }, toPond: { r: 2, c: 7 }, hw: 0.048, seed: 10103 },
        { tiles: [{ r: 0, c: 6 }, { r: 1, c: 6 }, { r: 2, c: 6 }], hw: 0.032, seed: 10104 },
        { tiles: [{ r: 3, c: 7 }, { r: 4, c: 7 }], fromPond: { r: 2, c: 7 }, toPond: { r: 5, c: 7 }, hw: 0.046, seed: 10105 },
        { tiles: [{ r: 3, c: 8 }, { r: 4, c: 8 }, { r: 5, c: 8 }], toPond: { r: 5, c: 7 }, hw: 0.030, seed: 10106 },
        { tiles: [{ r: 7, c: 7 }, { r: 8, c: 7 }, { r: 8, c: 8 }], fromPond: { r: 6, c: 7 }, hw: 0.044, seed: 10107 },
        { tiles: [{ r: 4, c: 2 }, { r: 5, c: 2 }, { r: 6, c: 2 }], toPond: { r: 7, c: 2 }, hw: 0.044, seed: 10108 },
        { tiles: [{ r: 5, c: 0 }, { r: 5, c: 1 }, { r: 6, c: 1 }, { r: 7, c: 1 }], toPond: { r: 7, c: 2 }, hw: 0.032, seed: 10109 },
        { tiles: [{ r: 8, c: 2 }, { r: 8, c: 3 }, { r: 8, c: 4 }, { r: 8, c: 5 }, { r: 8, c: 6 }, { r: 8, c: 7 }], fromPond: { r: 7, c: 2 }, hw: 0.042, seed: 10110 },
        { tiles: [{ r: 3, c: 4 }, { r: 4, c: 4 }, { r: 5, c: 4 }, { r: 6, c: 4 }, { r: 7, c: 4 }, { r: 8, c: 4 }], hw: 0.032, seed: 10111 }
      );
    } else if (N === 12) {
      candidates.push(
        { tiles: [{ r: 0, c: 1 }, { r: 0, c: 2 }, { r: 1, c: 2 }], toPond: { r: 2, c: 2 }, hw: 0.050, seed: 12101 },
        { tiles: [{ r: 1, c: 0 }, { r: 1, c: 1 }, { r: 1, c: 2 }], hw: 0.032, seed: 12102 },
        { tiles: [{ r: 0, c: 5 }, { r: 1, c: 5 }, { r: 1, c: 4 }, { r: 1, c: 3 }], toPond: { r: 2, c: 3 }, hw: 0.034, seed: 12103 },
        { tiles: [{ r: 3, c: 3 }, { r: 4, c: 3 }, { r: 5, c: 3 }, { r: 5, c: 4 }], fromPond: { r: 2, c: 3 }, toPond: { r: 6, c: 4 }, hw: 0.048, seed: 12104 },
        { tiles: [{ r: 2, c: 4 }, { r: 2, c: 5 }, { r: 2, c: 6 }, { r: 3, c: 6 }, { r: 3, c: 7 }, { r: 3, c: 8 }], fromPond: { r: 2, c: 3 }, toPond: { r: 3, c: 9 }, hw: 0.038, seed: 12105 },
        { tiles: [{ r: 0, c: 8 }, { r: 0, c: 9 }, { r: 1, c: 9 }, { r: 2, c: 9 }], toPond: { r: 3, c: 9 }, hw: 0.034, seed: 12106 },
        { tiles: [{ r: 4, c: 9 }, { r: 4, c: 8 }, { r: 5, c: 8 }], fromPond: { r: 3, c: 9 }, toPond: { r: 6, c: 8 }, hw: 0.044, seed: 12107 },
        { tiles: [{ r: 5, c: 10 }, { r: 6, c: 10 }, { r: 6, c: 9 }], toPond: { r: 6, c: 8 }, hw: 0.030, seed: 12108 },
        { tiles: [{ r: 8, c: 8 }, { r: 9, c: 8 }, { r: 9, c: 9 }, { r: 10, c: 9 }, { r: 10, c: 10 }], fromPond: { r: 7, c: 8 }, hw: 0.044, seed: 12109 },
        { tiles: [{ r: 7, c: 4 }, { r: 8, c: 4 }, { r: 8, c: 3 }], fromPond: { r: 6, c: 4 }, toPond: { r: 9, c: 3 }, hw: 0.044, seed: 12110 },
        { tiles: [{ r: 10, c: 3 }, { r: 10, c: 4 }, { r: 10, c: 5 }, { r: 10, c: 6 }, { r: 10, c: 7 }, { r: 10, c: 8 }, { r: 10, c: 9 }], fromPond: { r: 9, c: 3 }, hw: 0.042, seed: 12111 },
        { tiles: [{ r: 4, c: 1 }, { r: 5, c: 1 }, { r: 6, c: 1 }, { r: 6, c: 2 }, { r: 6, c: 3 }], toPond: { r: 6, c: 4 }, hw: 0.032, seed: 12112 },
        { tiles: [{ r: 7, c: 0 }, { r: 8, c: 0 }, { r: 8, c: 1 }, { r: 9, c: 1 }, { r: 9, c: 2 }], toPond: { r: 9, c: 3 }, hw: 0.030, seed: 12113 },
        { tiles: [{ r: 4, c: 5 }, { r: 5, c: 5 }, { r: 5, c: 6 }, { r: 6, c: 6 }, { r: 7, c: 6 }, { r: 8, c: 6 }, { r: 9, c: 6 }, { r: 10, c: 6 }], hw: 0.032, seed: 12114 }
      );
    } else {
      const midR = Math.floor(N / 2);
      const midC = Math.floor(N / 2) - 1;
      const midFeedTiles = [{ r: 3, c: 3 }, { r: 4, c: 3 }, { r: 5, c: 3 }];
      for (let cc = 4; cc <= midC; cc++) midFeedTiles.push({ r: 5, c: cc });
      for (let rr = 6; rr < midR; rr++) midFeedTiles.push({ r: rr, c: midC });
      candidates.push(
        { tiles: [{ r: 0, c: 1 }, { r: 0, c: 2 }, { r: 1, c: 2 }], toPond: { r: 2, c: 2 }, hw: 0.050, seed: 14101 },
        { tiles: [{ r: 1, c: 0 }, { r: 1, c: 1 }, { r: 1, c: 2 }], hw: 0.032, seed: 14102 },
        { tiles: midFeedTiles, fromPond: { r: 2, c: 3 }, toPond: { r: midR, c: midC }, hw: 0.046, seed: 14103 },
        { tiles: [{ r: 2, c: 4 }, { r: 2, c: 5 }, { r: 2, c: 6 }, { r: 2, c: 7 }], fromPond: { r: 2, c: 3 }, hw: 0.036, seed: 14104 },
        { tiles: [{ r: 4, c: 9 }, { r: 5, c: 9 }], toPond: { r: 6, c: 9 }, hw: 0.046, seed: 14105 },
        { tiles: [{ r: 4, c: 10 }, { r: 5, c: 10 }, { r: 6, c: 10 }], toPond: { r: 6, c: 9 }, hw: 0.032, seed: 14106 },
        { tiles: [{ r: 8, c: 9 }, { r: 9, c: 9 }, { r: 10, c: 9 }, { r: 10, c: 10 }], fromPond: { r: 7, c: 9 }, hw: 0.044, seed: 14107 },
        N === 14
          ? { tiles: [{ r: 8, c: 6 }, { r: 9, c: 6 }, { r: 9, c: 5 }], fromPond: { r: 7, c: 6 }, toPond: { r: 10, c: 5 }, hw: 0.044, seed: 14108 }
          : { tiles: [{ r: midR + 1, c: midC }, { r: midR + 2, c: midC }, { r: midR + 2, c: midC + 1 }], fromPond: { r: midR, c: midC }, hw: 0.044, seed: 14108 },
        { tiles: [{ r: N - 8, c: 1 }, { r: N - 7, c: 1 }, { r: N - 6, c: 1 }, { r: N - 6, c: 2 }, { r: N - 5, c: 2 }], toPond: { r: N - 4, c: 2 }, hw: 0.034, seed: 14109 },
        { tiles: [{ r: N - 4, c: 3 }, { r: N - 3, c: 3 }, { r: N - 3, c: 4 }, { r: N - 2, c: 4 }], fromPond: { r: N - 4, c: 2 }, hw: 0.040, seed: 14110 },
        { tiles: [{ r: 1, c: N - 4 }, { r: 2, c: N - 4 }, { r: 2, c: N - 3 }], toPond: { r: 3, c: N - 3 }, hw: 0.036, seed: 14111 },
        { tiles: [{ r: 4, c: N - 3 }, { r: 5, c: N - 3 }, { r: 6, c: N - 3 }, { r: 7, c: N - 3 }], fromPond: { r: 3, c: N - 3 }, hw: 0.036, seed: 14112 }
      );
    }

    const pondByTileKey = new Map();
    ponds.forEach((p) => {
      p.connections = [];
      p.tiles.forEach((t) => pondByTileKey.set(`${t.r},${t.c}`, p));
    });

    const streams = [];
    const streamTileKeys = new Set();
    const streamCellMap = new Map();

    candidates.forEach((cand) => {
      const valid = cand.tiles.every((t) => (
        t.r >= 0 && t.r < N && t.c >= 0 && t.c < N &&
        !pondTileKeys.has(`${t.r},${t.c}`)
      ));
      if (!valid) return;
      if (cand.fromPond && !pondByTileKey.has(`${cand.fromPond.r},${cand.fromPond.c}`)) return;
      if (cand.toPond && !pondByTileKey.has(`${cand.toPond.r},${cand.toPond.c}`)) return;

      cand.tiles.forEach((t) => streamTileKeys.add(`${t.r},${t.c}`));

      const streamObj = {
        ...cand,
        fromPondObj: cand.fromPond ? pondByTileKey.get(`${cand.fromPond.r},${cand.fromPond.c}`) : null,
        toPondObj: cand.toPond ? pondByTileKey.get(`${cand.toPond.r},${cand.toPond.c}`) : null
      };
      streams.push(streamObj);

      cand.tiles.forEach((t, idx) => {
        const prevRef = idx > 0 ? cand.tiles[idx - 1] : cand.fromPond;
        const nextRef = idx < cand.tiles.length - 1 ? cand.tiles[idx + 1] : cand.toPond;
        const inDir = prevRef ? getStepDir(t, prevRef) : null;
        const outDir = nextRef ? getStepDir(t, nextRef) : null;
        const key = `${t.r},${t.c}`;
        if (!streamCellMap.has(key)) {
          streamCellMap.set(key, { r: t.r, c: t.c, branches: [] });
        }
        streamCellMap.get(key).branches.push({
          inDir,
          outDir,
          prevTile: prevRef || null,
          nextTile: nextRef || null,
          fromPond: idx === 0 && Boolean(cand.fromPond),
          toPond: idx === cand.tiles.length - 1 && Boolean(cand.toPond),
          hw: cand.hw || 0.044,
          isTributaryEnd: idx === cand.tiles.length - 1 && !cand.toPond && streamCellMap.get(key).branches.length > 0,
          seed: cand.seed + idx * 37
        });
      });

      if (streamObj.fromPondObj && cand.tiles.length > 0) {
        const outFromPondDir = getStepDir(cand.fromPond, cand.tiles[0]);
        if (outFromPondDir) {
          streamObj.fromPondObj.connections.push({
            tile: cand.fromPond,
            dir: outFromPondDir,
            isInlet: false,
            hw: cand.hw || 0.044,
            seed: cand.seed + 5
          });
        }
      }
      if (streamObj.toPondObj && cand.tiles.length > 0) {
        const lastTile = cand.tiles[cand.tiles.length - 1];
        const inToPondDir = getStepDir(cand.toPond, lastTile);
        if (inToPondDir) {
          streamObj.toPondObj.connections.push({
            tile: cand.toPond,
            dir: inToPondDir,
            isInlet: true,
            hw: cand.hw || 0.044,
            seed: cand.seed + 9
          });
        }
      }
    });

    return { streams, streamTileKeys, streamCellMap };
  }

  function carveTrailWaypoints(waypoints, N, pondTileKeys) {
    const path = [];
    const visited = new Set();
    const pushPt = (r, c) => {
      if (r < 0 || r >= N || c < 0 || c >= N) return false;
      if (pondTileKeys.has(`${r},${c}`)) return false;
      const key = `${r},${c}`;
      if (path.length && path[path.length - 1].r === r && path[path.length - 1].c === c) return true;
      if (visited.has(key)) return false;
      visited.add(key);
      path.push({ r, c });
      return true;
    };

    for (let i = 0; i < waypoints.length; i++) {
      const wp = waypoints[i];
      if (!path.length) {
        pushPt(wp.r, wp.c);
        continue;
      }
      let cur = path[path.length - 1];
      let guard = N * 4;
      while ((cur.r !== wp.r || cur.c !== wp.c) && guard-- > 0) {
        const dr = wp.r - cur.r;
        const dc = wp.c - cur.c;
        const stepR = dr === 0 ? 0 : (dr > 0 ? 1 : -1);
        const stepC = dc === 0 ? 0 : (dc > 0 ? 1 : -1);
        const tryMoves = [];
        if (Math.abs(dr) >= Math.abs(dc)) {
          if (stepR) tryMoves.push({ r: cur.r + stepR, c: cur.c });
          if (stepC) tryMoves.push({ r: cur.r, c: cur.c + stepC });
        } else {
          if (stepC) tryMoves.push({ r: cur.r, c: cur.c + stepC });
          if (stepR) tryMoves.push({ r: cur.r + stepR, c: cur.c });
        }
        // Detour perpendicular if primary orthogonal steps hit a pond
        if (stepR !== 0) {
          tryMoves.push({ r: cur.r, c: cur.c + 1 }, { r: cur.r, c: cur.c - 1 });
        } else if (stepC !== 0) {
          tryMoves.push({ r: cur.r + 1, c: cur.c }, { r: cur.r - 1, c: cur.c });
        }
        let moved = false;
        for (let m = 0; m < tryMoves.length; m++) {
          const cand = tryMoves[m];
          if (cand.r < 0 || cand.r >= N || cand.c < 0 || cand.c >= N) continue;
          if (pondTileKeys.has(`${cand.r},${cand.c}`)) continue;
          if (visited.has(`${cand.r},${cand.c}`)) continue;
          pushPt(cand.r, cand.c);
          cur = path[path.length - 1];
          moved = true;
          break;
        }
        if (!moved) break;
      }
    }
    return path;
  }

  function buildForestTrails(N, ponds, pondTileKeys) {
    const candidateWaypoints = [];
    if (N === 4) {
      candidateWaypoints.push(
        { tiles: [{ r: 3, c: 0 }, { r: 3, c: 1 }, { r: 3, c: 2 }, { r: 2, c: 2 }, { r: 1, c: 2 }, { r: 0, c: 2 }], seed: 4201 }
      );
    } else if (N === 5) {
      candidateWaypoints.push(
        { tiles: [{ r: 4, c: 0 }, { r: 3, c: 0 }, { r: 2, c: 0 }, { r: 2, c: 1 }, { r: 2, c: 2 }, { r: 1, c: 2 }, { r: 0, c: 2 }], seed: 5201 },
        { tiles: [{ r: 2, c: 2 }, { r: 2, c: 3 }, { r: 2, c: 4 }, { r: 3, c: 4 }], seed: 5202 }
      );
    } else if (N === 6) {
      candidateWaypoints.push(
        { tiles: [{ r: 5, c: 0 }, { r: 4, c: 0 }, { r: 3, c: 0 }, { r: 2, c: 0 }, { r: 2, c: 1 }, { r: 2, c: 2 }, { r: 2, c: 3 }, { r: 2, c: 4 }, { r: 1, c: 4 }, { r: 0, c: 4 }], seed: 6201 },
        { tiles: [{ r: 2, c: 2 }, { r: 3, c: 2 }, { r: 4, c: 2 }, { r: 5, c: 2 }], seed: 6202 }
      );
    } else if (N === 8) {
      candidateWaypoints.push(
        { tiles: [{ r: 7, c: 2 }, { r: 6, c: 2 }, { r: 5, c: 2 }, { r: 4, c: 2 }, { r: 3, c: 2 }, { r: 3, c: 3 }, { r: 3, c: 4 }, { r: 2, c: 4 }, { r: 1, c: 4 }, { r: 0, c: 4 }], seed: 8201 },
        { tiles: [{ r: 3, c: 4 }, { r: 3, c: 5 }, { r: 4, c: 5 }, { r: 4, c: 6 }, { r: 4, c: 7 }], seed: 8202 },
        { tiles: [{ r: 6, c: 2 }, { r: 6, c: 1 }, { r: 6, c: 0 }], seed: 8203 }
      );
    } else if (N === 10) {
      candidateWaypoints.push(
        { tiles: [{ r: 9, c: 1 }, { r: 8, c: 1 }, { r: 7, c: 1 }, { r: 6, c: 1 }, { r: 5, c: 1 }, { r: 4, c: 1 }, { r: 3, c: 1 }, { r: 3, c: 2 }, { r: 3, c: 3 }, { r: 3, c: 4 }, { r: 3, c: 5 }, { r: 3, c: 6 }, { r: 2, c: 6 }, { r: 1, c: 6 }, { r: 0, c: 6 }], seed: 10201 },
        { tiles: [{ r: 3, c: 6 }, { r: 4, c: 6 }, { r: 5, c: 6 }, { r: 6, c: 6 }, { r: 7, c: 6 }, { r: 7, c: 7 }, { r: 7, c: 8 }, { r: 7, c: 9 }], seed: 10202 },
        { tiles: [{ r: 6, c: 6 }, { r: 6, c: 5 }, { r: 6, c: 4 }, { r: 6, c: 3 }, { r: 7, c: 3 }, { r: 8, c: 3 }, { r: 9, c: 3 }], seed: 10203 }
      );
    } else if (N === 12) {
      candidateWaypoints.push(
        { tiles: [{ r: 11, c: 2 }, { r: 10, c: 2 }, { r: 9, c: 2 }, { r: 8, c: 2 }, { r: 7, c: 2 }, { r: 6, c: 2 }, { r: 5, c: 2 }, { r: 4, c: 2 }, { r: 3, c: 2 }, { r: 3, c: 3 }, { r: 3, c: 4 }, { r: 3, c: 5 }, { r: 3, c: 6 }, { r: 3, c: 7 }, { r: 2, c: 7 }, { r: 1, c: 7 }, { r: 0, c: 7 }], seed: 12201 },
        { tiles: [{ r: 3, c: 7 }, { r: 4, c: 7 }, { r: 5, c: 7 }, { r: 6, c: 7 }, { r: 7, c: 7 }, { r: 8, c: 7 }, { r: 8, c: 8 }, { r: 8, c: 9 }, { r: 8, c: 10 }, { r: 8, c: 11 }], seed: 12202 },
        { tiles: [{ r: 5, c: 7 }, { r: 5, c: 6 }, { r: 5, c: 5 }, { r: 5, c: 4 }, { r: 5, c: 3 }, { r: 6, c: 3 }, { r: 7, c: 3 }, { r: 8, c: 3 }, { r: 8, c: 4 }, { r: 9, c: 4 }, { r: 10, c: 4 }, { r: 11, c: 4 }], seed: 12203 }
      );
    } else {
      const midR = Math.floor(N / 2);
      const midC = Math.floor(N / 2);
      candidateWaypoints.push(
        { waypoints: [{ r: N - 1, c: 1 }, { r: N - 3, c: 1 }, { r: 3, c: 1 }, { r: 3, c: midC + 1 }, { r: 0, c: midC + 1 }], seed: 14201 },
        { waypoints: [{ r: 3, c: midC + 1 }, { r: midR + 2, c: midC + 1 }, { r: midR + 2, c: N - 1 }], seed: 14202 },
        { waypoints: [{ r: midR + 1, c: 1 }, { r: midR + 1, c: midC - 1 }, { r: N - 1, c: midC - 1 }], seed: 14203 }
      );
    }

    const trailTileKeys = new Set();
    const trailCellMap = new Map();
    const trailHeadEdges = new Set();

    candidateWaypoints.forEach((cand) => {
      const resolvedTiles = cand.tiles
        ? cand.tiles.filter((t) => t.r >= 0 && t.r < N && t.c >= 0 && t.c < N && !pondTileKeys.has(`${t.r},${t.c}`))
        : carveTrailWaypoints(cand.waypoints, N, pondTileKeys);
      if (resolvedTiles.length < 2) return;

      resolvedTiles.forEach((t, idx) => {
        const prevRef = idx > 0 ? resolvedTiles[idx - 1] : null;
        const nextRef = idx < resolvedTiles.length - 1 ? resolvedTiles[idx + 1] : null;
        const inDir = prevRef ? getStepDir(t, prevRef) : null;
        const outDir = nextRef ? getStepDir(t, nextRef) : null;
        const key = `${t.r},${t.c}`;
        trailTileKeys.add(key);

        let rimEntryDir = null;
        if (!inDir && idx === 0) {
          if (t.r === N - 1) rimEntryDir = 'S';
          else if (t.r === 0) rimEntryDir = 'N';
          else if (t.c === 0) rimEntryDir = 'W';
          else if (t.c === N - 1) rimEntryDir = 'E';
        }
        let rimExitDir = null;
        if (!outDir && idx === resolvedTiles.length - 1) {
          if (t.r === 0) rimExitDir = 'N';
          else if (t.r === N - 1) rimExitDir = 'S';
          else if (t.c === N - 1) rimExitDir = 'E';
          else if (t.c === 0) rimExitDir = 'W';
        }
        if (rimEntryDir) trailHeadEdges.add(`${t.r},${t.c},${rimEntryDir}`);
        if (rimExitDir) trailHeadEdges.add(`${t.r},${t.c},${rimExitDir}`);

        if (!trailCellMap.has(key)) {
          trailCellMap.set(key, { r: t.r, c: t.c, branches: [] });
        }
        trailCellMap.get(key).branches.push({
          inDir: inDir || rimEntryDir,
          outDir: outDir || rimExitDir,
          isRimStart: !inDir && Boolean(rimEntryDir),
          isRimEnd: !outDir && Boolean(rimExitDir),
          prevTile: prevRef,
          nextTile: nextRef,
          isJunctionBranch: idx === 0 && trailCellMap.get(key).branches.length > 0,
          seed: cand.seed + idx * 43
        });
      });
    });

    return { trailTileKeys, trailCellMap, trailHeadEdges };
  }

  function buildSteplandGrid(N, ponds, streams) {
    const numLevels = N <= 4 ? 3 : (N <= 6 ? 4 : 5);
    const levels = [];

    for (let r = 0; r < N; r++) {
      const row = [];
      for (let c = 0; c < N; c++) {
        const un = (c + 0.5) / N;
        const vn = (r + 0.5) / N;
        // Natural curved hillside terrace contour sloping gently from upper ridge to lower terraces
        const slope = 1 - (un * 0.54 + vn * 0.46);
        const contourWave =
          0.14 * Math.sin(un * Math.PI * 1.55 + 0.35) +
          0.10 * Math.cos(vn * Math.PI * 1.35 - 0.25) +
          0.05 * Math.sin((un - vn) * Math.PI * 2.0);
        const raw = Math.max(0, Math.min(0.999, slope + contourWave * 0.65));
        row.push(Math.floor(raw * numLevels));
      }
      levels.push(row);
    }

    // Flatten each pond onto a shared natural terrace shelf (never on the highest peak)
    const pondTileSet = new Set();
    ponds.forEach((pond) => {
      let minLvl = numLevels - 2;
      pond.tiles.forEach((t) => {
        pondTileSet.add(`${t.r},${t.c}`);
        if (levels[t.r] && typeof levels[t.r][t.c] === 'number') {
          minLvl = Math.min(minLvl, levels[t.r][t.c]);
        }
      });
      const targetLvl = Math.max(0, minLvl);
      pond.level = targetLvl;
      pond.tiles.forEach((t) => {
        if (levels[t.r]) levels[t.r][t.c] = targetLvl;
      });
    });

    const enforceStreamSlopes = () => {
      (streams || []).forEach((stream) => {
        const minAllowed = stream.toPondObj ? (stream.toPondObj.level || 0) : 0;
        let prevLvl = stream.fromPondObj ? (stream.fromPondObj.level || 0) : numLevels - 1;
        for (let i = 0; i < stream.tiles.length; i++) {
          const t = stream.tiles[i];
          let lvl = levels[t.r][t.c];
          if (lvl > prevLvl) lvl = prevLvl;
          if (lvl < minAllowed) lvl = minAllowed;
          levels[t.r][t.c] = lvl;
          prevLvl = lvl;
        }
      });
    };

    enforceStreamSlopes();

    // Smooth non-pond step transitions so adjacent terraces never jump more than 1 level
    for (let pass = 0; pass < 3; pass++) {
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          if (pondTileSet.has(`${r},${c}`)) continue;
          let minNb = levels[r][c];
          if (r > 0) minNb = Math.min(minNb, levels[r - 1][c]);
          if (r < N - 1) minNb = Math.min(minNb, levels[r + 1][c]);
          if (c > 0) minNb = Math.min(minNb, levels[r][c - 1]);
          if (c < N - 1) minNb = Math.min(minNb, levels[r][c + 1]);
          if (levels[r][c] > minNb + 1) {
            levels[r][c] = minNb + 1;
          }
        }
      }
      enforceStreamSlopes();
    }

    return levels;
  }

  function getTerraceGrassColor(level, isEven) {
    const evenPalette = ['#9ecc46', '#a8d650', '#b2df58', '#bce863', '#c4ef6e'];
    const oddPalette = ['#8dbf3a', '#97c840', '#a1d147', '#abda52', '#b3e25c'];
    const idx = Math.max(0, Math.min(evenPalette.length - 1, level));
    return isEven ? evenPalette[idx] : oddPalette[idx];
  }

  function renderTerraceStepRiser(pA, pB, topElev, botElev, isShaded, seedBase) {
    const topLeft = pA.x <= pB.x ? pA : pB;
    const topRight = pA.x <= pB.x ? pB : pA;
    const yTopL = topLeft.y - topElev;
    const yTopR = topRight.y - topElev;
    const yBotL = topLeft.y - botElev;
    const yBotR = topRight.y - botElev;

    const wallPts = `${topLeft.x.toFixed(1)},${yTopL.toFixed(1)} ${topRight.x.toFixed(1)},${yTopR.toFixed(1)} ${topRight.x.toFixed(1)},${yBotR.toFixed(1)} ${topLeft.x.toFixed(1)},${yBotL.toFixed(1)}`;
    const wallFill = isShaded ? '#68462c' : '#88603f';

    // Subtle retaining stone pebbles tucked into the earth riser
    const dx = topRight.x - topLeft.x;
    const dy = yTopR - yTopL;
    const riserH = topElev - botElev;
    const stones = [];
    if (dx > 12 && riserH > 4) {
      for (let i = 0; i < 2; i++) {
        const t = 0.25 + seededRand(seedBase + i * 19) * 0.5;
        const cx = topLeft.x + dx * t;
        const cy = yTopL + dy * t + riserH * (0.52 + seededRand(seedBase + i * 7) * 0.2);
        const rx = 2.6 + seededRand(seedBase + i * 13) * 2.2;
        const ry = rx * 0.52;
        const stoneFill = isShaded ? '#583b24' : '#735035';
        stones.push(`<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${stoneFill}" opacity="0.72"/>`);
      }
    }

    // Soft mossy turf overhang along top crest of terrace step
    const segs = 3;
    let lipD = `M ${topLeft.x.toFixed(1)},${yTopL.toFixed(1)}`;
    for (let i = 0; i < segs; i++) {
      const t1 = (i + 0.5) / segs;
      const t2 = (i + 1) / segs;
      const drop = Math.min(riserH * 0.48, 2.4 + seededRand(seedBase + i * 31) * 1.8);
      const mx = topLeft.x + dx * t1;
      const my = yTopL + dy * t1 + drop;
      const ex = topLeft.x + dx * t2;
      const ey = yTopL + dy * t2 + (i === segs - 1 ? 0 : 0.6);
      lipD += ` Q ${mx.toFixed(1)},${my.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
    }
    lipD += ` L ${topRight.x.toFixed(1)},${(yTopR - 0.6).toFixed(1)} L ${topLeft.x.toFixed(1)},${(yTopL - 0.6).toFixed(1)} Z`;
    const lipFill = isShaded ? '#75ac2e' : '#90c841';

    return `
      <line x1="${topLeft.x.toFixed(1)}" y1="${yBotL.toFixed(1)}" x2="${topRight.x.toFixed(1)}" y2="${yBotR.toFixed(1)}" stroke="rgba(18,30,8,0.24)" stroke-width="2.2" stroke-linecap="round"/>
      <polygon points="${wallPts}" fill="${wallFill}"/>
      ${stones.join('')}
      <path d="${lipD}" fill="${lipFill}"/>
    `;
  }

  function buildSmoothClosedPath(pts) {
    const n = pts.length;
    if (n < 3) return '';
    const mid = (a, b) => ({ x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 });
    const firstMid = mid(pts[n - 1], pts[0]);
    let d = `M ${firstMid.x.toFixed(1)},${firstMid.y.toFixed(1)}`;
    for (let i = 0; i < n; i++) {
      const curr = pts[i];
      const next = pts[(i + 1) % n];
      const m = mid(curr, next);
      d += ` Q ${curr.x.toFixed(1)},${curr.y.toFixed(1)} ${m.x.toFixed(1)},${m.y.toFixed(1)}`;
    }
    return `${d} Z`;
  }

  function renderIsometricPond(pond, pIdx, half, centerX, centerY, cosA, sinA, pitch, uid, stepH) {
    const tiles = pond.tiles;
    const elevPx = (pond.level || 0) * stepH;
    let sumU = 0;
    let sumV = 0;
    let minR = Infinity;
    let maxR = -Infinity;
    let minC = Infinity;
    let maxC = -Infinity;

    tiles.forEach((t) => {
      sumU += t.c + 0.5 - half;
      sumV += t.r + 0.5 - half;
      if (t.r < minR) minR = t.r;
      if (t.r > maxR) maxR = t.r;
      if (t.c < minC) minC = t.c;
      if (t.c > maxC) maxC = t.c;
    });

    const cu = sumU / tiles.length;
    const cv = sumV / tiles.length;
    const spanC = maxC - minC + 1;
    const spanR = maxR - minR + 1;
    const isMulti = tiles.length > 1;
    const ru = spanC > 1 ? 0.84 : 0.37;
    const rv = spanR > 1 ? 0.84 : 0.35;

    const projPond = (u, v, yAdd = 0) => {
      const pt = projectIso(u, v, centerX, centerY, cosA, sinA, pitch);
      return { x: pt.x, y: pt.y - elevPx + yAdd };
    };

    const numPts = 20;
    const p1 = seededRand(pond.seed + 1) * Math.PI * 2;
    const p2 = seededRand(pond.seed + 2) * Math.PI * 2;
    const p3 = seededRand(pond.seed + 3) * Math.PI * 2;

    const radialPoints = [];
    for (let i = 0; i < numPts; i++) {
      const theta = (i / numPts) * Math.PI * 2;
      const pinch = isMulti
        ? (spanC > spanR ? -0.075 * Math.cos(2 * theta) : 0.075 * Math.cos(2 * theta))
        : 0.07 * Math.cos(2 * theta + p1);
      const wobble = 1 + pinch + 0.055 * Math.sin(3 * theta + p2) + 0.028 * Math.cos(4 * theta + p3);
      radialPoints.push({
        theta,
        du: Math.cos(theta) * ru * wobble,
        dv: Math.sin(theta) * rv * wobble
      });
    }

    const projectScaled = (scale, yOffset) => radialPoints.map((rp) => (
      projPond(cu + rp.du * scale, cv + rp.dv * scale, yOffset)
    ));

    const waterDrop = 3.5 + (0.66 - pitch) * 3.5;
    const haloPath = buildSmoothClosedPath(projectScaled(1.08, 0));
    const shorePath = buildSmoothClosedPath(projectScaled(1.0, 0));
    const waterPath = buildSmoothClosedPath(projectScaled(0.985, waterDrop));
    const shallowPath = buildSmoothClosedPath(projectScaled(0.76, waterDrop));

    const clipId = `pond-clip-${uid}-p${pIdx}`;
    const pondCenterPt = projPond(cu, cv, 0);

    // Gentle water ripples projected in (u, v) space
    const rippleAngle = seededRand(pond.seed + 11) * Math.PI;
    const rippleSpecs = [
      { offU: -ru * 0.18, offV: -rv * 0.12, rx: 0.17, ry: 0.13, delay: '0s' },
      { offU: ru * 0.24, offV: rv * 0.16, rx: 0.13, ry: 0.10, delay: '1.6s' }
    ];
    const ripplesMarkup = rippleSpecs.map((spec) => {
      const arcPts = [];
      for (let k = 0; k <= 6; k++) {
        const a = rippleAngle + (k / 6) * Math.PI * 1.15;
        const pt = projPond(
          cu + spec.offU + Math.cos(a) * spec.rx,
          cv + spec.offV + Math.sin(a) * spec.ry,
          waterDrop
        );
        arcPts.push(`${k === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)},${pt.y.toFixed(1)}`);
      }
      return `<path class="iso-pond-ripple" d="${arcPts.join(' ')}" fill="none" stroke="#e0f7fa" stroke-width="1.15" stroke-linecap="round" style="animation-delay:${spec.delay};"/>`;
    }).join('');

    // Optional tiny koi silhouette gliding beneath the surface
    let koiMarkup = '';
    if (pond.hasKoi) {
      const koiBaseA = seededRand(pond.seed + 17) * Math.PI * 2;
      const ku = cu + Math.cos(koiBaseA) * ru * 0.22;
      const kv = cv + Math.sin(koiBaseA) * rv * 0.22;
      const dirU = -Math.sin(koiBaseA);
      const dirV = Math.cos(koiBaseA);
      const head = projPond(ku + dirU * 0.075, kv + dirV * 0.075, waterDrop + 0.8);
      const midPt = projPond(ku, kv, waterDrop + 1.4);
      const tail = projPond(ku - dirU * 0.085, kv - dirV * 0.085, waterDrop + 0.9);
      koiMarkup = `
        <g opacity="0.7">
          <path d="M ${head.x.toFixed(1)},${head.y.toFixed(1)} Q ${midPt.x.toFixed(1)},${midPt.y.toFixed(1)} ${tail.x.toFixed(1)},${tail.y.toFixed(1)}" fill="none" stroke="#fb8c00" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="${head.x.toFixed(1)}" cy="${head.y.toFixed(1)}" r="1.4" fill="#ffb74d"/>
        </g>
      `;
    }

    // Floating lily pads projected in (u, v) space
    const lilyCount = isMulti ? 2 : 1;
    const lilyPadsMarkup = [];
    for (let l = 0; l < lilyCount; l++) {
      const lAngle = seededRand(pond.seed + 23 + l * 7) * Math.PI * 2;
      const lu = cu + Math.cos(lAngle) * ru * 0.36;
      const lv = cv + Math.sin(lAngle) * rv * 0.36;
      const padR = 0.088;
      const padPts = [];
      const notchAngle = lAngle + 0.8;
      for (let k = 0; k < 10; k++) {
        const a = notchAngle + 0.28 + (k / 9) * (Math.PI * 2 - 0.56);
        const pt = projPond(lu + Math.cos(a) * padR, lv + Math.sin(a) * padR, waterDrop - 0.2);
        padPts.push(`${pt.x.toFixed(1)},${pt.y.toFixed(1)}`);
      }
      const padCenter = projPond(lu, lv, waterDrop - 0.2);
      padPts.push(`${padCenter.x.toFixed(1)},${padCenter.y.toFixed(1)}`);
      const hasBloom = l === 0 && seededRand(pond.seed + 31) > 0.38;
      const bloomMarkup = hasBloom
        ? `<circle cx="${padCenter.x.toFixed(1)}" cy="${(padCenter.y - 1.3).toFixed(1)}" r="2.2" fill="#f48fb1"/><circle cx="${padCenter.x.toFixed(1)}" cy="${(padCenter.y - 1.5).toFixed(1)}" r="1.0" fill="#fce4ec"/>`
        : '';
      lilyPadsMarkup.push(
        `<polygon points="${padPts.join(' ')}" fill="#388e3c" stroke="#66bb6a" stroke-width="0.6"/>` + bloomMarkup
      );
    }

    // Depth-sorted shoreline pebbles & reeds around the rim
    const backProps = [];
    const frontProps = [];
    const stoneAngles = [
      seededRand(pond.seed + 41) * Math.PI * 2,
      seededRand(pond.seed + 42) * Math.PI * 2 + 2.4
    ];
    stoneAngles.forEach((sa, sIdx) => {
      const idx = Math.floor(((sa % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2) * numPts) % numPts;
      const rp = radialPoints[idx];
      const pt = projPond(cu + rp.du * 1.01, cv + rp.dv * 1.01, 0);
      const sx = pt.x.toFixed(1);
      const sy = pt.y.toFixed(1);
      const pebbleSvg = sIdx === 0
        ? `<g transform="translate(${sx}, ${sy})"><ellipse cx="0" cy="0.6" rx="4.2" ry="2.2" fill="#7d7a74"/><ellipse cx="-0.4" cy="-0.2" rx="3.4" ry="1.6" fill="#a8a49e"/><ellipse cx="3.8" cy="1.1" rx="2.3" ry="1.2" fill="#8f8b84"/></g>`
        : `<g transform="translate(${sx}, ${sy})"><ellipse cx="0" cy="0.4" rx="3.3" ry="1.7" fill="#87837c"/><ellipse cx="-0.3" cy="-0.2" rx="2.5" ry="1.2" fill="#b3afa8"/></g>`;
      if (pt.y <= pondCenterPt.y) backProps.push(pebbleSvg);
      else frontProps.push(pebbleSvg);
    });

    const reedAngle = seededRand(pond.seed + 53) * Math.PI * 2;
    const reedIdx = Math.floor(((reedAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2) * numPts) % numPts;
    const reedRp = radialPoints[reedIdx];
    const reedPt = projPond(cu + reedRp.du * 0.99, cv + reedRp.dv * 0.99, 0);
    const cattailTip = isMulti
      ? `<line x1="1.5" y1="0" x2="2" y2="-10.5" stroke="#4d8c2a" stroke-width="1.2" stroke-linecap="round"/><ellipse cx="2" cy="-9.2" rx="1.2" ry="2.5" fill="#6d4c41"/>`
      : '';
    const reedSvg = `
      <g transform="translate(${reedPt.x.toFixed(1)}, ${reedPt.y.toFixed(1)})">
        <path d="M-2.5,0.5 Q-4,-5 -5.5,-8.5 M0,0.5 Q0,-6 0.5,-9.5 M2.5,0.5 Q4.5,-4.5 5.5,-7.5" stroke="#53932c" stroke-width="1.25" stroke-linecap="round" fill="none"/>
        ${cattailTip}
      </g>
    `;
    if (reedPt.y <= pondCenterPt.y) backProps.push(reedSvg);
    else frontProps.push(reedSvg);

    // Stream inlet/outlet stubs connecting smoothly beneath the pond water surface
    const pondStubsHalo = [];
    const pondStubsShore = [];
    const pondStubsWater = [];
    (pond.connections || []).forEach((conn) => {
      const dv = STREAM_DIRS[conn.dir];
      if (!dv) return;
      const tcu = conn.tile.c + 0.5 - half;
      const tcv = conn.tile.r + 0.5 - half;
      const edgeU = tcu + dv.du;
      const edgeV = tcv + dv.dv;
      const innerU = tcu + dv.du * 0.28;
      const innerV = tcv + dv.dv * 0.28;
      const hw = conn.hw || 0.048;

      const makeStubPoly = (mult) => {
        const w = hw * mult;
        const pts = [
          projPond(edgeU + dv.pu * w, edgeV + dv.pv * w, 0),
          projPond(innerU + dv.pu * w, innerV + dv.pv * w, 0),
          projPond(innerU - dv.pu * w, innerV - dv.pv * w, 0),
          projPond(edgeU - dv.pu * w, edgeV - dv.pv * w, 0)
        ];
        return `<polygon points="${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}"/>`;
      };
      const makeWaterStubPoly = () => {
        const pts = [
          projPond(edgeU + dv.pu * hw, edgeV + dv.pv * hw, waterDrop * 0.35),
          projPond(innerU + dv.pu * hw, innerV + dv.pv * hw, waterDrop),
          projPond(innerU - dv.pu * hw, innerV - dv.pv * hw, waterDrop),
          projPond(edgeU - dv.pu * hw, edgeV - dv.pv * hw, waterDrop * 0.35)
        ];
        return `<polygon points="${pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}"/>`;
      };
      pondStubsHalo.push(makeStubPoly(1.38));
      pondStubsShore.push(makeStubPoly(1.18));
      pondStubsWater.push(makeWaterStubPoly());
    });

    const clipDef = `<clipPath id="${clipId}"><path d="${shorePath}"/></clipPath>`;
    const pondSvg = `
      <g class="iso-pond">
        <path d="${haloPath}" fill="#7db838" opacity="0.52"/>
        <g fill="#7db838" opacity="0.44">${pondStubsHalo.join('')}</g>
        ${backProps.join('')}
        <g fill="#694d34">${pondStubsShore.join('')}</g>
        <path d="${shorePath}" fill="#694d34" stroke="#567a27" stroke-width="0.9"/>
        <g clip-path="url(#${clipId})">
          <path d="${waterPath}" fill="url(#isoPondWaterGrad)"/>
          <path d="${shallowPath}" fill="url(#isoPondShallowGrad)" opacity="0.44"/>
          ${koiMarkup}
          ${ripplesMarkup}
          ${lilyPadsMarkup.join('')}
          <path d="${shorePath}" fill="none" stroke="rgba(34,20,10,0.28)" stroke-width="1.8"/>
        </g>
        <g fill="url(#isoPondWaterGrad)">${pondStubsWater.join('')}</g>
        ${frontProps.join('')}
      </g>
    `;

    return {
      depth: pondCenterPt.y,
      clipDef,
      pondSvg
    };
  }

  function renderStreamTileSegment(cell, cu, cv, level, steplandLevels, half, centerX, centerY, cosA, sinA, pitch, stepH) {
    const elevPx = level * stepH;
    const proj = (u, v, yOff = 0) => {
      const pt = projectIso(u, v, centerX, centerY, cosA, sinA, pitch);
      return { x: pt.x, y: pt.y - elevPx + yOff };
    };

    const waterDrop = 1.1 + (0.66 - pitch) * 1.1;
    const halos = [];
    const shores = [];
    const waters = [];
    const details = [];
    const waterfalls = [];

    let primaryJoinPt = null;

    (cell.branches || []).forEach((branch, bIdx) => {
      const inVec = branch.inDir ? STREAM_DIRS[branch.inDir] : null;
      const outVec = branch.outDir ? STREAM_DIRS[branch.outDir] : null;
      const baseHw = branch.hw || 0.044;

      const p0 = inVec
        ? { u: cu + inVec.du, v: cv + inVec.dv }
        : { u: cu - (outVec ? outVec.du * 0.24 : 0), v: cv - (outVec ? outVec.dv * 0.24 : 0) };
      const p2 = outVec
        ? { u: cu + outVec.du, v: cv + outVec.dv }
        : (branch.isTributaryEnd
          ? (primaryJoinPt || { u: cu, v: cv })
          : { u: cu - (inVec ? inVec.du * 0.14 : 0), v: cv - (inVec ? inVec.dv * 0.14 : 0) });

      const dx = p2.u - p0.u;
      const dy = p2.v - p0.v;
      const dLen = Math.hypot(dx, dy) || 1;
      const perpU = -dy / dLen;
      const perpV = dx / dLen;
      const curveSign = seededRand(branch.seed + 3) >= 0.5 ? 1 : -1;
      const isOpposite = inVec && outVec && (inVec.dr + outVec.dr === 0 && inVec.dc + outVec.dc === 0);
      const meanderMag = isOpposite
        ? (0.20 + seededRand(branch.seed) * 0.08) * curveSign
        : ((branch.isTributaryEnd ? 0.05 : 0.08) + seededRand(branch.seed) * (branch.isTributaryEnd ? 0.05 : 0.08)) * curveSign;
      const p1 = {
        u: (p0.u + p2.u) * 0.5 + perpU * meanderMag,
        v: (p0.v + p2.v) * 0.5 + perpV * meanderMag
      };

      const samples = 6;
      const centerSamples = [];
      for (let k = 0; k <= samples; k++) {
        const t = k / samples;
        const mt = 1 - t;
        const u = mt * mt * p0.u + 2 * mt * t * p1.u + t * t * p2.u;
        const v = mt * mt * p0.v + 2 * mt * t * p1.v + t * t * p2.v;

        let pu;
        let pv;
        if (k === 0 && inVec) {
          pu = inVec.pu;
          pv = inVec.pv;
        } else if (k === samples && outVec) {
          pu = outVec.pu;
          pv = outVec.pv;
        } else {
          const tu = 2 * mt * (p1.u - p0.u) + 2 * t * (p2.u - p1.u);
          const tv = 2 * mt * (p1.v - p0.v) + 2 * t * (p2.v - p1.v);
          const tLen = Math.hypot(tu, tv) || 1;
          pu = -tv / tLen;
          pv = tu / tLen;
        }

        let hw = baseHw;
        if (!inVec && t < 0.4) {
          hw = baseHw * (0.48 + (t / 0.4) * 0.52);
        } else if (!outVec && !branch.isTributaryEnd && t > 0.65) {
          hw = baseHw * (1 + ((t - 0.65) / 0.35) * 0.25);
        }
        centerSamples.push({ u, v, pu, pv, hw });
      }

      if (bIdx === 0) {
        const midSample = centerSamples[Math.floor(samples / 2)];
        primaryJoinPt = { u: midSample.u, v: midSample.v };
      }

      const buildRibbonPath = (scale, yOff) => {
        const lCoords = centerSamples.map((s) => {
          const pt = proj(s.u + s.pu * s.hw * scale, s.v + s.pv * s.hw * scale, yOff);
          return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
        });
        const rCoords = centerSamples.slice().reverse().map((s) => {
          const pt = proj(s.u - s.pu * s.hw * scale, s.v - s.pv * s.hw * scale, yOff);
          return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
        });
        return `M ${lCoords.join(' L ')} L ${rCoords.join(' L ')} Z`;
      };

      halos.push(`<path d="${buildRibbonPath(1.38, 0)}"/>`);
      shores.push(`<path d="${buildRibbonPath(1.18, 0)}"/>`);
      waters.push(`<path d="${buildRibbonPath(1.0, waterDrop * 0.55)}"/>`);

      details.push(`<path d="${buildRibbonPath(0.45, waterDrop * 0.5)}" fill="url(#isoPondShallowGrad)" opacity="0.45"/>`);

      const flowCoords = centerSamples.map((s, idx) => {
        const off = (idx === 0 || idx === samples) ? 0 : (seededRand(branch.seed + idx * 13) - 0.5) * 0.015;
        const pt = proj(s.u + s.pu * off, s.v + s.pv * off, waterDrop * 0.45);
        return `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      }).join(' ');
      details.push(`<path class="iso-stream-flow" d="${flowCoords}" fill="none" stroke="#e0f7fa" stroke-width="0.78" stroke-linecap="round" stroke-dasharray="3 4"/>`);

      if (bIdx === 0 && seededRand(branch.seed + 51) > 0.45) {
        const side = seededRand(branch.seed + 57) > 0.5 ? 1 : -1;
        const midS = centerSamples[3];
        const pebblePt = proj(midS.u + midS.pu * midS.hw * 1.48 * side, midS.v + midS.pv * midS.hw * 1.48 * side, 0);
        details.push(`
          <g transform="translate(${pebblePt.x.toFixed(1)}, ${pebblePt.y.toFixed(1)})">
            <ellipse cx="0" cy="0.3" rx="1.9" ry="1.0" fill="#7d7a74"/>
            <ellipse cx="-0.2" cy="-0.1" rx="1.4" ry="0.7" fill="#a8a49e"/>
          </g>
        `);
      }

      if (!inVec) {
        const srcPt = proj(p0.u, p0.v, 0);
        const rockPt = proj(p0.u - (outVec ? outVec.du * 0.08 : 0), p0.v - (outVec ? outVec.dv * 0.08 : 0), 0);
        shores.push(`<ellipse cx="${srcPt.x.toFixed(1)}" cy="${(srcPt.y + waterDrop * 0.35).toFixed(1)}" rx="2.9" ry="1.5"/>`);
        waters.push(`<ellipse cx="${srcPt.x.toFixed(1)}" cy="${(srcPt.y + waterDrop * 0.55).toFixed(1)}" rx="2.3" ry="1.2"/>`);
        details.push(`
          <g transform="translate(${rockPt.x.toFixed(1)}, ${rockPt.y.toFixed(1)})">
            <ellipse cx="0" cy="0.4" rx="2.6" ry="1.3" fill="#2c3e18" opacity="0.22"/>
            <polygon points="-2.4,0 -1.2,-2.6 1.0,-2.1 0,0.8" fill="#9e9b95"/>
            <polygon points="1.0,-2.1 2.5,-0.4 1.8,0.8 0,0.8" fill="#76736d"/>
          </g>
        `);
      }

      if (!outVec && !branch.isTributaryEnd) {
        const endPt = proj(p2.u, p2.v, 0);
        halos.push(`<ellipse cx="${endPt.x.toFixed(1)}" cy="${(endPt.y + 0.1).toFixed(1)}" rx="4.6" ry="2.3"/>`);
        shores.push(`<ellipse cx="${endPt.x.toFixed(1)}" cy="${(endPt.y + 0.2).toFixed(1)}" rx="3.8" ry="1.9"/>`);
        waters.push(`<ellipse cx="${endPt.x.toFixed(1)}" cy="${(endPt.y + waterDrop * 0.55).toFixed(1)}" rx="3.2" ry="1.6"/>`);
        details.push(`<ellipse cx="${endPt.x.toFixed(1)}" cy="${(endPt.y + waterDrop * 0.5).toFixed(1)}" rx="1.8" ry="0.9" fill="url(#isoPondShallowGrad)" opacity="0.5"/>`);
      }

      if (branch.prevTile && steplandLevels[branch.prevTile.r]) {
        const prevLevel = steplandLevels[branch.prevTile.r][branch.prevTile.c];
        if (prevLevel > level) {
          const sp = proj(p0.u, p0.v, waterDrop * 0.5);
          details.push(`
            <ellipse cx="${sp.x.toFixed(1)}" cy="${sp.y.toFixed(1)}" rx="2.8" ry="1.4" fill="#e0f7fa" opacity="0.74"/>
            <ellipse cx="${sp.x.toFixed(1)}" cy="${(sp.y - 0.3).toFixed(1)}" rx="1.6" ry="0.8" fill="#ffffff" opacity="0.82"/>
          `);
        }
      }

      if (outVec && branch.nextTile && steplandLevels[branch.nextTile.r]) {
        const nextLevel = steplandLevels[branch.nextTile.r][branch.nextTile.c];
        if (level > nextLevel) {
          const nyScreen = outVec.nu * sinA + outVec.nv * cosA;
          if (nyScreen > 0.005) {
            const dropPx = (level - nextLevel) * stepH;
            const eL = proj(p2.u + outVec.pu * baseHw, p2.v + outVec.pv * baseHw, waterDrop * 0.4);
            const eR = proj(p2.u - outVec.pu * baseHw, p2.v - outVec.pv * baseHw, waterDrop * 0.4);
            const fallPts = `${eL.x.toFixed(1)},${eL.y.toFixed(1)} ${eR.x.toFixed(1)},${eR.y.toFixed(1)} ${eR.x.toFixed(1)},${(eR.y + dropPx).toFixed(1)} ${eL.x.toFixed(1)},${(eL.y + dropPx).toFixed(1)}`;
            const midX = (eL.x + eR.x) * 0.5;
            const midYTop = (eL.y + eR.y) * 0.5;
            waterfalls.push(`
              <g class="iso-stream-waterfall">
                <polygon points="${fallPts}" fill="url(#isoPondWaterGrad)"/>
                <line x1="${midX.toFixed(1)}" y1="${midYTop.toFixed(1)}" x2="${midX.toFixed(1)}" y2="${(midYTop + dropPx).toFixed(1)}" stroke="#e0f7fa" stroke-width="0.85" stroke-linecap="round" opacity="0.8"/>
                <line x1="${eL.x.toFixed(1)}" y1="${eL.y.toFixed(1)}" x2="${eR.x.toFixed(1)}" y2="${eR.y.toFixed(1)}" stroke="#e0f7fa" stroke-width="1.0" stroke-linecap="round" opacity="0.85"/>
                <ellipse cx="${midX.toFixed(1)}" cy="${(midYTop + dropPx).toFixed(1)}" rx="2.8" ry="1.3" fill="#e0f7fa" opacity="0.78"/>
              </g>
            `);
          }
        }
      }
    });

    return `
      <g class="iso-stream" pointer-events="none">
        <g fill="#7db838" opacity="0.42">${halos.join('')}</g>
        <g fill="#694d34">${shores.join('')}</g>
        <g fill="url(#isoPondWaterGrad)">${waters.join('')}</g>
        ${details.join('')}
        ${waterfalls.join('')}
      </g>
    `;
  }

  function renderTrailTileSegment(trailCell, cu, cv, level, steplandLevels, centerX, centerY, cosA, sinA, pitch, stepH, isStreamFord, passMode) {
    const elevPx = level * stepH;
    const proj = (u, v, yOff = 0) => {
      const pt = projectIso(u, v, centerX, centerY, cosA, sinA, pitch);
      return { x: pt.x, y: pt.y - elevPx + yOff };
    };

    const beds = [];
    const stones = [];
    const stepSlabs = [];
    const tufts = [];
    const stoneTops = ['#d8d5cc', '#cdcac1', '#e0ddd4', '#c5c1b7'];
    const stoneSides = ['#9a968d', '#8c887f', '#a19d94', '#837f76'];

    (trailCell.branches || []).forEach((branch, bIdx) => {
      const inVec = branch.inDir ? STREAM_DIRS[branch.inDir] : null;
      const outVec = branch.outDir ? STREAM_DIRS[branch.outDir] : null;
      const p0 = inVec
        ? { u: cu + inVec.du * (branch.isRimStart ? 0.92 : 1), v: cv + inVec.dv * (branch.isRimStart ? 0.92 : 1) }
        : { u: cu - (outVec ? outVec.du * 0.16 : 0), v: cv - (outVec ? outVec.dv * 0.16 : 0) };
      const p2 = outVec
        ? { u: cu + outVec.du * (branch.isRimEnd ? 0.92 : 1), v: cv + outVec.dv * (branch.isRimEnd ? 0.92 : 1) }
        : { u: cu - (inVec ? inVec.du * 0.16 : 0), v: cv - (inVec ? inVec.dv * 0.16 : 0) };

      const dx = p2.u - p0.u;
      const dy = p2.v - p0.v;
      const dLen = Math.hypot(dx, dy) || 1;
      const perpU = -dy / dLen;
      const perpV = dx / dLen;
      const curveSign = seededRand(branch.seed + 5) >= 0.5 ? 1 : -1;
      const isOpposite = inVec && outVec && (inVec.dr + outVec.dr === 0 && inVec.dc + outVec.dc === 0);
      const meanderMag = isOpposite
        ? (0.14 + seededRand(branch.seed + 7) * 0.08) * curveSign
        : (0.06 + seededRand(branch.seed + 9) * 0.06) * curveSign;
      const p1 = {
        u: (p0.u + p2.u) * 0.5 + perpU * meanderMag,
        v: (p0.v + p2.v) * 0.5 + perpV * meanderMag
      };

      const evalCurve = (t) => {
        const mt = 1 - t;
        const u = mt * mt * p0.u + 2 * mt * t * p1.u + t * t * p2.u;
        const v = mt * mt * p0.v + 2 * mt * t * p1.v + t * t * p2.v;
        const tu = 2 * mt * (p1.u - p0.u) + 2 * t * (p2.u - p1.u);
        const tv = 2 * mt * (p1.v - p0.v) + 2 * t * (p2.v - p1.v);
        const tl = Math.hypot(tu, tv) || 1;
        return { u, v, fu: tu / tl, fv: tv / tl, pu: -tv / tl, pv: tu / tl };
      };

      if (passMode === 'base' && !isStreamFord) {
        // Subtle worn mossy-earth track beneath flagstones (never over stream water)
        const bedSamples = [];
        for (let k = 0; k <= 6; k++) bedSamples.push(evalCurve(k / 6));
        const hw = 0.105;
        const lPts = bedSamples.map((s) => {
          const p = proj(s.u + s.pu * hw, s.v + s.pv * hw, 0);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        });
        const rPts = bedSamples.slice().reverse().map((s) => {
          const p = proj(s.u - s.pu * hw, s.v - s.pv * hw, 0);
          return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
        });
        beds.push(`<path d="M ${lPts.join(' L ')} L ${rPts.join(' L ')} Z" fill="#7c7352" opacity="0.24"/>`);
      }

      const drawFlagstones = (passMode === 'base' && !isStreamFord) || (passMode === 'ford' && isStreamFord);
      if (drawFlagstones) {
        const tPositions = isStreamFord
          ? [0.16, 0.50, 0.84]
          : (branch.isJunctionBranch ? [0.46, 0.78] : [0.15, 0.45, 0.76]);

        tPositions.forEach((tPos, sIdx) => {
          const stSeed = branch.seed + sIdx * 67 + bIdx * 13;
          const cPt = evalCurve(tPos);
          const latJitter = isStreamFord ? 0 : (seededRand(stSeed + 3) - 0.5) * 0.055;
          const su = cPt.u + cPt.pu * latJitter;
          const sv = cPt.v + cPt.pv * latJitter;
          const rAlong = (isStreamFord ? 0.095 : 0.088) + seededRand(stSeed + 11) * 0.025;
          const rCross = (isStreamFord ? 0.115 : 0.105) + seededRand(stSeed + 17) * 0.028;

          const topPts = [];
          const sidePts = [];
          const hiPts = [];
          const verts = 7;
          const stoneThick = isStreamFord ? 1.8 : 1.3;
          for (let vIdx = 0; vIdx < verts; vIdx++) {
            const ang = (vIdx / verts) * Math.PI * 2 + seededRand(stSeed + 23) * 0.4;
            const wob = 0.84 + seededRand(stSeed + 31 + vIdx * 7) * 0.30;
            const du = (cPt.fu * Math.cos(ang) * rAlong + cPt.pu * Math.sin(ang) * rCross) * wob;
            const dv = (cPt.fv * Math.cos(ang) * rAlong + cPt.pv * Math.sin(ang) * rCross) * wob;
            const ptTop = proj(su + du, sv + dv, isStreamFord ? -0.3 : -0.15);
            topPts.push(`${ptTop.x.toFixed(1)},${ptTop.y.toFixed(1)}`);
            sidePts.push(`${ptTop.x.toFixed(1)},${(ptTop.y + stoneThick).toFixed(1)}`);
            if (vIdx < 4) {
              const ptHi = proj(su + du * 0.52 - 0.015, sv + dv * 0.52 - 0.015, isStreamFord ? -0.45 : -0.3);
              hiPts.push(`${ptHi.x.toFixed(1)},${ptHi.y.toFixed(1)}`);
            }
          }
          const toneIdx = Math.floor(seededRand(stSeed + 41) * stoneTops.length);
          const topCol = stoneTops[toneIdx];
          const sideCol = stoneSides[toneIdx];

          stones.push(
            `<polygon points="${sidePts.join(' ')}" fill="${sideCol}" stroke="#445424" stroke-width="0.65" stroke-linejoin="round"/>` +
            `<polygon points="${topPts.join(' ')}" fill="${topCol}" stroke="rgba(72,82,52,0.55)" stroke-width="0.55" stroke-linejoin="round"/>` +
            `<polygon points="${hiPts.join(' ')}" fill="#eeebe3" opacity="0.48"/>`
          );

          if (!isStreamFord && seededRand(stSeed + 53) > 0.32) {
            const side = seededRand(stSeed + 59) > 0.5 ? 1 : -1;
            const gPt = proj(su + cPt.pu * (rCross * 1.05 * side), sv + cPt.pv * (rCross * 1.05 * side), 0);
            tufts.push(
              `<g transform="translate(${gPt.x.toFixed(1)}, ${gPt.y.toFixed(1)}) scale(0.58)">${grassTuft(stSeed + 61, 4, 5.2, ['#4f8a1f', '#6ca82a', '#8ac440'])}</g>`
            );
          }
        });
      }

      // Stone step slabs where trail steps down an interior terrace riser
      if (passMode === 'base' && outVec && branch.nextTile && steplandLevels[branch.nextTile.r]) {
        const nextLevel = steplandLevels[branch.nextTile.r][branch.nextTile.c];
        if (level > nextLevel) {
          const nyScreen = outVec.nu * sinA + outVec.nv * cosA;
          if (nyScreen > 0.005) {
            const dropPx = (level - nextLevel) * stepH;
            const stepMidY = dropPx * 0.52;
            const eL = proj(p2.u + outVec.pu * 0.13, p2.v + outVec.pv * 0.13, stepMidY);
            const eR = proj(p2.u - outVec.pu * 0.13, p2.v - outVec.pv * 0.13, stepMidY);
            const fL = proj(p2.u + outVec.pu * 0.13 + outVec.nu * 0.11, p2.v + outVec.pv * 0.13 + outVec.nv * 0.11, stepMidY);
            const fR = proj(p2.u - outVec.pu * 0.13 + outVec.nu * 0.11, p2.v - outVec.pv * 0.13 + outVec.nv * 0.11, stepMidY);
            const topSlab = `${eL.x.toFixed(1)},${eL.y.toFixed(1)} ${eR.x.toFixed(1)},${eR.y.toFixed(1)} ${fR.x.toFixed(1)},${fR.y.toFixed(1)} ${fL.x.toFixed(1)},${fL.y.toFixed(1)}`;
            const frontLip = `${fL.x.toFixed(1)},${fL.y.toFixed(1)} ${fR.x.toFixed(1)},${fR.y.toFixed(1)} ${fR.x.toFixed(1)},${(fR.y + 2.4).toFixed(1)} ${fL.x.toFixed(1)},${(fL.y + 2.4).toFixed(1)}`;
            stepSlabs.push(
              `<polygon points="${frontLip}" fill="#7f7b72"/>` +
              `<polygon points="${topSlab}" fill="#cfccc3" stroke="#5d5a52" stroke-width="0.5"/>`
            );
          }
        }
      }
    });

    if (!beds.length && !stones.length && !stepSlabs.length) return '';
    return `
      <g class="iso-forest-trail" pointer-events="none">
        ${beds.join('')}
        ${stepSlabs.join('')}
        ${stones.join('')}
        ${tufts.join('')}
      </g>
    `;
  }


  // Per-tile grass texture: soft colour patches, short blade strokes and sun-facing sheen,
  // so the checkerboard reads as a natural meadow rather than flat tiles.
  function renderTileTexture(r, c, N, elevPx, u0, v0, centerX, centerY, cosA, sinA, pitch, level, strokeBuf) {
    const seed = r * 211 + c * 157 + N * 13;
    const pt = (u, v) => {
      const p = projectIso(u0 + u, v0 + v, centerX, centerY, cosA, sinA, pitch);
      return { x: p.x, y: p.y - elevPx };
    };
    let out = '';
    // On larger groves (N >= 10), keep only the terrace elevation sheen to avoid thousands of tiny micro-nodes
    if (N < 10) {
      for (let i = 0; i < 3; i++) {
        const p = pt(0.2 + seededRand(seed + i * 5) * 0.6, 0.2 + seededRand(seed + i * 9) * 0.6);
        const dark = seededRand(seed + i * 17) > 0.5;
        const rx = 6 + seededRand(seed + i * 3) * 9;
        out += `<ellipse cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${(rx * pitch).toFixed(1)}" fill="${dark ? 'rgba(46,92,14,0.16)' : 'rgba(230,255,170,0.14)'}"/>`;
      }
      const strokes = 9;
      let d1 = '', d2 = '';
      for (let i = 0; i < strokes; i++) {
        const p = pt(0.1 + seededRand(seed + i * 31) * 0.8, 0.1 + seededRand(seed + i * 37) * 0.8);
        const h = 2 + seededRand(seed + i * 41) * 2.6;
        const lean = (seededRand(seed + i * 43) - 0.5) * 2.4;
        const seg = `M${p.x.toFixed(1)},${p.y.toFixed(1)} l${lean.toFixed(1)},${(-h).toFixed(1)}`;
        if (i % 2) d1 += seg; else d2 += seg;
      }
      if (strokeBuf) {
        strokeBuf.d1 += d1;
        strokeBuf.d2 += d2;
      } else {
        out += `<path d="${d1}" stroke="rgba(52,100,16,0.55)" stroke-width="0.9" stroke-linecap="round" fill="none"/>`;
        out += `<path d="${d2}" stroke="rgba(220,250,150,0.5)" stroke-width="0.8" stroke-linecap="round" fill="none"/>`;
      }
    }
    // Higher terraces catch a touch more sun
    if (level > 0) {
      const a = pt(0, 0), b = pt(1, 0), cc = pt(1, 1), dd = pt(0, 1);
      out += `<polygon points="${a.x.toFixed(1)},${a.y.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)} ${cc.x.toFixed(1)},${cc.y.toFixed(1)} ${dd.x.toFixed(1)},${dd.y.toFixed(1)}" fill="rgba(255,250,200,${(0.03 * level).toFixed(2)})"/>`;
    }
    return out;
  }


  function buildOrganicStreamSpec(half, islandSeed, N) {
    // Graceful S-curving forest brook flowing from upper-left ridge through mid-island pond to the front-right rim
    const ph = seededRand(islandSeed + 31) * 0.4 - 0.2;
    const ctrlPts = [
      { u: -half * 0.72, v: -half * (0.40 + ph * 0.3) },
      { u: -half * 0.28, v: -half * (0.04 - ph * 0.2) },
      { u: half * 0.10, v: half * (0.20 + ph * 0.2) },
      { u: half * 0.42, v: half * (0.36 - ph * 0.15) },
      { u: half * 0.68, v: half * (0.64 + ph * 0.08) }
    ];
    // Find exact point where the exit ray meets the curved island edge for the cliff waterfall
    const exitVec = ctrlPts[ctrlPts.length - 1];
    const exitTheta = Math.atan2(exitVec.v, exitVec.u);
    const exitR = organicIslandRadius(exitTheta, islandSeed) * half;
    ctrlPts[ctrlPts.length - 1] = {
      u: Math.cos(exitTheta) * exitR * 1.002,
      v: Math.sin(exitTheta) * exitR * 1.002
    };

    // Sample smooth Catmull-Rom curve along the brook
    const samples = [];
    const segSteps = 10;
    for (let i = 0; i < ctrlPts.length - 1; i++) {
      const p0 = ctrlPts[Math.max(0, i - 1)];
      const p1 = ctrlPts[i];
      const p2 = ctrlPts[i + 1];
      const p3 = ctrlPts[Math.min(ctrlPts.length - 1, i + 2)];
      for (let s = 0; s < segSteps; s++) {
        const t = s / segSteps;
        const t2 = t * t;
        const t3 = t2 * t;
        const u = 0.5 * ((2 * p1.u) + (-p0.u + p2.u) * t + (2 * p0.u - 5 * p1.u + 4 * p2.u - p3.u) * t2 + (-p0.u + 3 * p1.u - 3 * p2.u + p3.u) * t3);
        const v = 0.5 * ((2 * p1.v) + (-p0.v + p2.v) * t + (2 * p0.v - 5 * p1.v + 4 * p2.v - p3.v) * t2 + (-p0.v + 3 * p1.v - 3 * p2.v + p3.v) * t3);
        samples.push({ u, v, t: (i + t) / (ctrlPts.length - 1) });
      }
    }
    const last = ctrlPts[ctrlPts.length - 1];
    samples.push({ u: last.u, v: last.v, t: 1 });

    // Organic pond nestled mid-brook (only add if grid isn't super tiny)
    const pondCenter = samples[Math.floor(samples.length * 0.44)];
    const pondRx = N <= 5 ? 0.52 : (N <= 8 ? 0.68 : 0.78);
    const pondRy = N <= 5 ? 0.44 : (N <= 8 ? 0.54 : 0.62);

    // Optional smaller upper-right feeder pool on larger groves
    const ponds = [{
      cu: pondCenter.u,
      cv: pondCenter.v,
      ru: pondRx,
      rv: pondRy,
      seed: islandSeed + 401,
      hasKoi: N >= 5
    }];
    if (N >= 11) {
      ponds.push({
        cu: half * 0.34,
        cv: -half * 0.34,
        ru: 0.62,
        rv: 0.52,
        seed: islandSeed + 709,
        hasKoi: true
      });
    }

    const hwBase = N <= 6 ? 0.14 : (N <= 10 ? 0.16 : 0.18);
    return { samples, ponds, hwBase, exitTheta, exitPoint: last };
  }

  function isCellNearWater(u, v, streamSpec, padExtra) {
    const pad = padExtra || 0;
    for (let i = 0; i < streamSpec.ponds.length; i++) {
      const p = streamSpec.ponds[i];
      const du = (u - p.cu) / (p.ru + 0.36 + pad);
      const dv = (v - p.cv) / (p.rv + 0.36 + pad);
      if (du * du + dv * dv <= 1.0) return true;
    }
    const rThreshSq = Math.pow(streamSpec.hwBase + 0.30 + pad, 2);
    const samples = streamSpec.samples;
    for (let i = 0; i < samples.length; i += 2) {
      const du = u - samples[i].u;
      const dv = v - samples[i].v;
      if (du * du + dv * dv <= rThreshSq) return true;
    }
    return false;
  }

  function renderOrganicStreamAndPonds(streamSpec, centerX, centerY, cosA, sinA, pitch, uid, frontPts, bottomPts, wallDepth) {
    const { samples, ponds, hwBase } = streamSpec;
    const proj = (u, v, yOff) => {
      const pt = projectIso(u, v, centerX, centerY, cosA, sinA, pitch);
      return { x: pt.x, y: pt.y + (yOff || 0) };
    };

    const clipDefs = [];
    const waterMarkup = [];
    const samplesLen = samples.length;
    const normals = [];
    for (let i = 0; i < samplesLen; i++) {
      const prev = samples[Math.max(0, i - 1)];
      const next = samples[Math.min(samplesLen - 1, i + 1)];
      const tu = next.u - prev.u;
      const tv = next.v - prev.v;
      const len = Math.hypot(tu, tv) || 1;
      normals.push({ pu: -tv / len, pv: tu / len });
    }

    const buildRibbon = (scale, yOff) => {
      const left = [];
      const right = [];
      for (let i = 0; i < samplesLen; i++) {
        const s = samples[i];
        const n = normals[i];
        const taper = s.t < 0.12 ? (0.48 + (s.t / 0.12) * 0.52) : (s.t > 0.85 ? (1 + ((s.t - 0.85) / 0.15) * 0.25) : 1);
        const w = hwBase * taper * scale;
        left.push(proj(s.u + n.pu * w, s.v + n.pv * w, yOff));
        right.push(proj(s.u - n.pu * w, s.v - n.pv * w, yOff));
      }
      const lStr = left.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const rStr = right.reverse().map((p) => `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      return `${lStr} ${rStr} Z`;
    };

    // Spring source mossy rocks at head of brook
    const srcPt = proj(samples[0].u, samples[0].v, 0);
    const haloD = buildRibbon(1.52, 0);
    const bankD = buildRibbon(1.22, 0);
    const streamD = buildRibbon(1.0, 1.4);
    const shallowD = buildRibbon(0.46, 1.2);
    const flowLine = samples.map((s, idx) => {
      const p = proj(s.u, s.v, 1.3);
      return `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');

    waterMarkup.push(
      `<path d="${haloD}" fill="#7db838" opacity="0.48"/>` +
      `<path d="${bankD}" fill="#6e5034"/>` +
      `<path d="${streamD}" fill="url(#isoPondWaterGrad)"/>` +
      `<path d="${shallowD}" fill="url(#isoPondShallowGrad)" opacity="0.46"/>` +
      `<path class="iso-stream-flow" d="${flowLine}" fill="none" stroke="#e0f7fa" stroke-width="1.15" stroke-linecap="round" stroke-dasharray="5 7"/>` +
      `<g transform="translate(${(srcPt.x - 2).toFixed(1)}, ${(srcPt.y - 1).toFixed(1)})">${renderBoulderCluster(1, 0.56, 777)}</g>`
    );

    // Bank pebbles scattered tastefully along the meandering brook
    let pebbleD = '';
    for (let i = 4; i < samplesLen - 3; i += 6) {
      const s = samples[i];
      const n = normals[i];
      const side = (i % 12 === 4) ? 1 : -1;
      const p = proj(s.u + n.pu * hwBase * 1.45 * side, s.v + n.pv * hwBase * 1.45 * side, 0.5);
      const rx = 2.6 + seededRand(i * 19 + 5) * 2.0;
      const ry = rx * 0.55;
      pebbleD += `M${(p.x - rx).toFixed(1)},${p.y.toFixed(1)} a${rx.toFixed(1)},${ry.toFixed(1)} 0 1,0 ${(rx * 2).toFixed(1)},0 a${rx.toFixed(1)},${ry.toFixed(1)} 0 1,0 ${(-rx * 2).toFixed(1)},0 `;
    }
    if (pebbleD) {
      waterMarkup.push(`<path d="${pebbleD}" fill="#9e9a92" opacity="0.88"/>`);
    }

    // Organic ponds with lily pads, koi glint, and gentle ripples
    ponds.forEach((pond, pIdx) => {
      const numPts = 20;
      const p1 = seededRand(pond.seed + 1) * Math.PI * 2;
      const p2 = seededRand(pond.seed + 2) * Math.PI * 2;
      const rad = [];
      for (let i = 0; i < numPts; i++) {
        const th = (i / numPts) * Math.PI * 2;
        const wob = 1 + 0.08 * Math.cos(2 * th + p1) + 0.055 * Math.sin(3 * th + p2);
        rad.push({ du: Math.cos(th) * pond.ru * wob, dv: Math.sin(th) * pond.rv * wob });
      }
      const makePondPath = (sc, yOff) => buildSmoothClosedPath(rad.map((r) => proj(pond.cu + r.du * sc, pond.cv + r.dv * sc, yOff)));
      const clipId = `pond-clip-${uid}-p${pIdx}`;
      const shoreD = makePondPath(1.0, 0);
      const waterDrop = 2.4;
      clipDefs.push(`<clipPath id="${clipId}"><path d="${shoreD}"/></clipPath>`);

      let koi = '';
      if (pond.hasKoi) {
        const kp = proj(pond.cu + 0.14, pond.cv - 0.06, waterDrop + 0.8);
        const kt = proj(pond.cu - 0.10, pond.cv + 0.08, waterDrop + 0.9);
        koi = `<path d="M${kp.x.toFixed(1)},${kp.y.toFixed(1)} Q${((kp.x + kt.x) * 0.5).toFixed(1)},${((kp.y + kt.y) * 0.5 - 2).toFixed(1)} ${kt.x.toFixed(1)},${kt.y.toFixed(1)}" stroke="#fb8c00" stroke-width="2.6" stroke-linecap="round" fill="none" opacity="0.72"/><circle cx="${kp.x.toFixed(1)}" cy="${kp.y.toFixed(1)}" r="1.4" fill="#ffb74d"/>`;
      }
      const padPt = proj(pond.cu - pond.ru * 0.34, pond.cv + pond.rv * 0.18, waterDrop - 0.2);
      const pad2Pt = proj(pond.cu + pond.ru * 0.26, pond.cv + pond.rv * 0.28, waterDrop - 0.2);
      const ripPt = proj(pond.cu - pond.ru * 0.08, pond.cv - pond.rv * 0.18, waterDrop - 0.1);

      waterMarkup.push(
        `<g class="iso-pond">` +
        `<path d="${makePondPath(1.12, 0)}" fill="#7db838" opacity="0.5"/>` +
        `<path d="${shoreD}" fill="#6e5034"/>` +
        `<g clip-path="url(#${clipId})">` +
        `<path d="${makePondPath(0.98, waterDrop)}" fill="url(#isoPondWaterGrad)"/>` +
        `<path d="${makePondPath(0.72, waterDrop)}" fill="url(#isoPondShallowGrad)" opacity="0.46"/>` +
        koi +
        `<path class="iso-pond-ripple" d="M${(ripPt.x - 8).toFixed(1)},${ripPt.y.toFixed(1)} Q${ripPt.x.toFixed(1)},${(ripPt.y - 3).toFixed(1)} ${(ripPt.x + 8).toFixed(1)},${ripPt.y.toFixed(1)}" fill="none" stroke="#e0f7fa" stroke-width="1.1" stroke-linecap="round"/>` +
        `<ellipse cx="${padPt.x.toFixed(1)}" cy="${padPt.y.toFixed(1)}" rx="5.2" ry="2.8" fill="#388e3c" stroke="#66bb6a" stroke-width="0.6"/>` +
        `<circle cx="${(padPt.x + 0.5).toFixed(1)}" cy="${(padPt.y - 1.2).toFixed(1)}" r="1.9" fill="#f48fb1"/>` +
        `<ellipse cx="${pad2Pt.x.toFixed(1)}" cy="${pad2Pt.y.toFixed(1)}" rx="3.8" ry="2.1" fill="#2e7d32" stroke="#66bb6a" stroke-width="0.5"/>` +
        `<path d="${shoreD}" fill="none" stroke="rgba(26,14,6,0.28)" stroke-width="2"/>` +
        `</g></g>`
      );
    });

    // Waterfall cascading down the curved earthen slab wall where the brook meets the front edge
    let waterfallMarkup = '';
    const exitScreen = proj(streamSpec.exitPoint.u, streamSpec.exitPoint.v, 0);
    let bestFrontIdx = -1;
    let bestDist = Infinity;
    for (let i = 0; i < frontPts.length; i++) {
      const d = Math.hypot(frontPts[i].x - exitScreen.x, frontPts[i].y - exitScreen.y);
      if (d < bestDist) {
        bestDist = d;
        bestFrontIdx = i;
      }
    }
    if (bestFrontIdx >= 0 && bestDist < 55) {
      const top = frontPts[bestFrontIdx];
      const bot = bottomPts[bestFrontIdx];
      const wfW = Math.max(5.5, hwBase * SCALE_X * 0.9);
      const dropH = (bot.y - top.y) + 8;
      waterfallMarkup = `
        <g class="iso-stream-waterfall" pointer-events="none">
          <path d="M${(top.x - wfW).toFixed(1)},${(top.y - 1).toFixed(1)} L${(top.x + wfW).toFixed(1)},${(top.y - 1).toFixed(1)} L${(top.x + wfW * 1.18).toFixed(1)},${(top.y + dropH).toFixed(1)} L${(top.x - wfW * 1.18).toFixed(1)},${(top.y + dropH).toFixed(1)} Z" fill="url(#isoPondWaterGrad)" opacity="0.92"/>
          <path d="M${(top.x - wfW * 0.35).toFixed(1)},${top.y.toFixed(1)} L${(top.x - wfW * 0.42).toFixed(1)},${(top.y + dropH - 2).toFixed(1)} M${(top.x + wfW * 0.3).toFixed(1)},${(top.y + 1).toFixed(1)} L${(top.x + wfW * 0.34).toFixed(1)},${(top.y + dropH - 1).toFixed(1)}" stroke="#e0f7fa" stroke-width="1.2" stroke-linecap="round" opacity="0.72"/>
          <ellipse cx="${top.x.toFixed(1)}" cy="${(top.y + 1).toFixed(1)}" rx="${(wfW * 1.25).toFixed(1)}" ry="2.2" fill="#e0f7fa" opacity="0.82"/>
          <ellipse cx="${top.x.toFixed(1)}" cy="${(top.y + dropH).toFixed(1)}" rx="${(wfW * 2.1).toFixed(1)}" ry="4.4" fill="#d9f4fa" opacity="0.46"/>
          <ellipse cx="${top.x.toFixed(1)}" cy="${(top.y + dropH - 1).toFixed(1)}" rx="${(wfW * 1.25).toFixed(1)}" ry="2.4" fill="#ffffff" opacity="0.62"/>
        </g>
      `;
    }

    return {
      clipDefs: clipDefs.join(''),
      waterMarkup: waterMarkup.join(''),
      waterfallMarkup
    };
  }

  function buildSmoothIslandMeadowContours(half, islandSeed, centerX, centerY, cosA, sinA, pitch, N) {
    // 3 soft mossy elevation contour mounds inside the curved slab (replaces noisy checkerboard & jagged risers)
    const layers = [
      { scale: 0.88, offU: -0.05 * half, offV: -0.06 * half, fill: 'rgba(176, 224, 92, 0.24)', stroke: 'rgba(220, 250, 155, 0.24)' },
      { scale: 0.68, offU: -0.10 * half, offV: -0.10 * half, fill: 'rgba(186, 232, 102, 0.26)', stroke: 'rgba(232, 255, 175, 0.22)' },
      { scale: 0.44, offU: -0.14 * half, offV: -0.12 * half, fill: 'rgba(202, 240, 120, 0.22)', stroke: 'rgba(240, 255, 190, 0.20)' }
    ];
    const parts = [];
    const segs = 48;
    layers.forEach((L, li) => {
      const pts = [];
      for (let i = 0; i < segs; i++) {
        const th = (i / segs) * Math.PI * 2;
        const r = organicIslandRadius(th, islandSeed + li * 17) * half * L.scale;
        const u = Math.cos(th) * r + L.offU;
        const v = Math.sin(th) * r + L.offV;
        pts.push(projectIso(u, v, centerX, centerY, cosA, sinA, pitch));
      }
      const d = buildSmoothClosedPath(pts);
      parts.push(`<path d="${d}" fill="${L.fill}" stroke="${L.stroke}" stroke-width="1"/>`);
    });

    // Subtle soft moss dapples merged into two lightweight paths (no per-tile DOM explosion!)
    const dappleCount = Math.min(48, Math.max(16, Math.round(N * 2.5)));
    let dDark = '', dLight = '';
    for (let i = 0; i < dappleCount; i++) {
      const th = seededRand(islandSeed + i * 37) * Math.PI * 2;
      const radFrac = Math.sqrt(seededRand(islandSeed + i * 53)) * 0.84;
      const r = organicIslandRadius(th, islandSeed) * half * radFrac;
      const p = projectIso(Math.cos(th) * r, Math.sin(th) * r, centerX, centerY, cosA, sinA, pitch);
      const rx = 14 + seededRand(islandSeed + i * 29) * 26;
      const ry = rx * pitch * 0.9;
      const seg = `M${(p.x - rx).toFixed(1)},${p.y.toFixed(1)} a${rx.toFixed(1)},${ry.toFixed(1)} 0 1,0 ${(rx * 2).toFixed(1)},0 a${rx.toFixed(1)},${ry.toFixed(1)} 0 1,0 ${(-rx * 2).toFixed(1)},0 `;
      if (i % 2 === 0) dDark += seg; else dLight += seg;
    }
    parts.push(`<path d="${dDark}" fill="rgba(42, 88, 16, 0.10)"/>`);
    parts.push(`<path d="${dLight}" fill="rgba(225, 255, 165, 0.11)"/>`);
    return parts.join('');
  }

  function getPlantDayKey(item) {
    const ts = item && item.timestamp != null ? Number(item.timestamp) : NaN;
    if (!Number.isFinite(ts) || ts <= 0) return 'unknown';
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return 'unknown';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  // O(N^2) balanced radial cluster growth: fills the entire organic curved island evenly from center outward,
  // keeping each day's plants grouped in natural rounded groves with zero diagonal half-empty cutoff.
  function placeDayGroupsRadial(N, dayGroups, landSlots, useGapForSmall) {
    const total = N * N;
    const isLand = new Uint8Array(total);
    const freeMask = new Uint8Array(total);
    const blocked4 = new Uint8Array(total);
    let meanR = 0;
    let meanC = 0;
    for (let i = 0; i < landSlots.length; i++) {
      const s = landSlots[i];
      const idx = s.r * N + s.c;
      isLand[idx] = 1;
      freeMask[idx] = 1;
      meanR += s.r;
      meanC += s.c;
    }
    const slotCount = landSlots.length || 1;
    meanR /= slotCount;
    meanC /= slotCount;

    let freeCount = landSlots.length;
    const occupiedMap = new Map();
    const dirs4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const dirs8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    const maxRDist = Math.max(1, N * 0.5);

    const pickSeedTile = (requireGap, preferredAngle, grpIdx) => {
      let bestIdx = -1;
      let bestScore = Infinity;
      const prefU = Math.cos(preferredAngle);
      const prefV = Math.sin(preferredAngle);
      for (let i = 0; i < landSlots.length; i++) {
        const s = landSlots[i];
        const idx = s.r * N + s.c;
        if (!freeMask[idx]) continue;
        if (requireGap && blocked4[idx]) continue;
        const dr = s.r - meanR;
        const dc = s.c - meanC;
        const rad = Math.hypot(dr, dc);
        // Gentle radial fill: center first, evenly sweeping all 4 quadrants around the island
        let score = rad;
        if (grpIdx === 0) {
          // Newest day group sits right near the sunny front-center clearing
          score += -0.28 * ((s.r + s.c) / N);
        } else {
          // Distribute subsequent day groups evenly around the meadow (prevents diagonal piling!)
          const dirLen = rad || 1;
          const dot = (dc * prefU + dr * prefV) / dirLen;
          score += (1 - dot) * Math.min(2.2, maxRDist * 0.35);
        }
        if (score < bestScore) {
          bestScore = score;
          bestIdx = idx;
        }
      }
      return bestIdx;
    };

    const growCluster = (seedIdx, targetK, requireGap) => {
      const picked = [];
      if (seedIdx < 0 || targetK <= 0) return picked;
      const seedR = Math.floor(seedIdx / N);
      const seedC = seedIdx % N;
      const visited = new Uint8Array(total);
      const frontier = [seedIdx];
      visited[seedIdx] = 1;

      while (picked.length < targetK && frontier.length > 0) {
        // Pick frontier cell closest to cluster center so each day forms a natural rounded grove
        let bestPos = 0;
        let bestD = Infinity;
        for (let i = 0; i < frontier.length; i++) {
          const ci = frontier[i];
          const r = Math.floor(ci / N);
          const c = ci % N;
          const d = (r - seedR) * (r - seedR) + (c - seedC) * (c - seedC) + (i * 0.001);
          if (d < bestD) {
            bestD = d;
            bestPos = i;
          }
        }
        const cur = frontier[bestPos];
        frontier[bestPos] = frontier[frontier.length - 1];
        frontier.pop();

        if (!freeMask[cur] || (requireGap && blocked4[cur])) continue;
        freeMask[cur] = 0;
        freeCount--;
        const cr = Math.floor(cur / N);
        const cc = cur % N;
        picked.push({ r: cr, c: cc });

        const nbList = picked.length < 3 ? dirs4 : dirs8;
        for (let d = 0; d < nbList.length; d++) {
          const nr = cr + nbList[d][0];
          const nc = cc + nbList[d][1];
          if (nr < 0 || nr >= N || nc < 0 || nc >= N) continue;
          const ni = nr * N + nc;
          if (!visited[ni] && freeMask[ni] && (!requireGap || !blocked4[ni])) {
            visited[ni] = 1;
            frontier.push(ni);
          }
        }
      }
      return picked;
    };

    const markGap = (slots) => {
      for (let i = 0; i < slots.length; i++) {
        const s = slots[i];
        for (let d = 0; d < dirs4.length; d++) {
          const nr = s.r + dirs4[d][0];
          const nc = s.c + dirs4[d][1];
          if (nr >= 0 && nr < N && nc >= 0 && nc < N) {
            blocked4[nr * N + nc] = 1;
          }
        }
      }
    };

    // Golden-angle spiral distributes day clusters harmoniously around 360 degrees of the island
    const GOLDEN_ANGLE = 2.3999632297;
    for (let g = 0; g < dayGroups.length; g++) {
      const grp = dayGroups[g];
      const count = grp.entries.length;
      const prefAngle = 0.78 + g * GOLDEN_ANGLE;
      let offset = 0;

      // Try gentle 1-tile breathing gap on smaller groves if space permits
      if (useGapForSmall && g > 0 && freeCount > count * 1.45) {
        const seedIdx = pickSeedTile(true, prefAngle, g);
        if (seedIdx >= 0) {
          const cand = growCluster(seedIdx, count, true);
          if (cand.length === count) {
            for (let i = 0; i < cand.length; i++) {
              occupiedMap.set(`${cand[i].r},${cand[i].c}`, { item: grp.entries[i].item, idx: grp.entries[i].idx });
            }
            markGap(cand);
            continue;
          }
          // Restore partial pick if spaced cluster couldn't fit completely
          for (let i = 0; i < cand.length; i++) {
            const idx = cand[i].r * N + cand[i].c;
            freeMask[idx] = 1;
            freeCount++;
          }
        }
      }

      while (offset < count && freeCount > 0) {
        const seedIdx = pickSeedTile(false, prefAngle + offset * 0.15, g);
        if (seedIdx < 0) break;
        const cand = growCluster(seedIdx, count - offset, false);
        if (cand.length === 0) break;
        for (let i = 0; i < cand.length; i++) {
          const entry = grp.entries[offset + i];
          occupiedMap.set(`${cand[i].r},${cand[i].c}`, { item: entry.item, idx: entry.idx });
        }
        if (useGapForSmall) markGap(cand);
        offset += cand.length;
      }

      // Emergency wrap if ever slightly over capacity
      while (offset < count && landSlots.length > 0) {
        const entry = grp.entries[offset];
        const fallback = landSlots[entry.idx % landSlots.length];
        occupiedMap.set(`${fallback.r},${fallback.c}`, { item: entry.item, idx: entry.idx });
        offset++;
      }
    }

    return occupiedMap;
  }

  function getStaticGroveLayout(items, state) {
    const orderedItems = items.slice();
    const layoutKey = `curved-v1:${orderedItems.length}:${orderedItems.map((it) => `${it.timestamp || ''}|${it.slug || it.english || ''}|${it.minutes || 0}`).join(',')}`;
    if (state && state.cachedLayout && state.cachedLayout.key === layoutKey) {
      return state.cachedLayout;
    }

    const dayGroups = [];
    const dayGroupMap = new Map();
    orderedItems.forEach((item, idx) => {
      const dayKey = getPlantDayKey(item);
      const ts = item && item.timestamp != null ? Number(item.timestamp) : 0;
      const validTs = Number.isFinite(ts) ? ts : 0;
      let grp = dayGroupMap.get(dayKey);
      if (!grp) {
        grp = { dayKey, maxTs: validTs, entries: [] };
        dayGroupMap.set(dayKey, grp);
        dayGroups.push(grp);
      } else if (validTs > grp.maxTs) {
        grp.maxTs = validTs;
      }
      grp.entries.push({ item, idx, ts: validTs });
    });

    dayGroups.sort((a, b) => b.maxTs - a.maxTs || String(b.dayKey).localeCompare(String(a.dayKey)));
    dayGroups.forEach((grp) => {
      grp.entries.sort((a, b) => b.ts - a.ts || b.idx - a.idx);
    });

    // Deterministic organic island shape seed tied gently to grove scale
    const islandSeed = 17 + (Math.min(60, Math.floor(orderedItems.length / 20)) * 7);

    // Find tightest curved organic island whose dry land slots cleanly fit all plants (zero half-empty sprawl!)
    const targetSlots = orderedItems.length <= 0
      ? 12
      : (orderedItems.length <= 16
        ? Math.ceil(orderedItems.length * 1.25) + 2
        : (orderedItems.length <= 60
          ? Math.ceil(orderedItems.length * 1.15) + 3
          : Math.ceil(orderedItems.length * 1.07) + 4));

    let N = Math.max(4, Math.ceil(Math.sqrt(targetSlots * 1.12)));
    let streamSpec = null;
    let landSlots = [];
    let margin = 0.90;

    for (let attempt = 0; attempt < 18; attempt++) {
      const half = N / 2;
      streamSpec = buildOrganicStreamSpec(half, islandSeed, N);
      const slots = [];
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const u = c + 0.5 - half;
          const v = r + 0.5 - half;
          if (!isPointInsideIsland(u, v, half, margin, islandSeed)) continue;
          if (isCellNearWater(u, v, streamSpec, orderedItems.length > 100 ? -0.10 : 0.0)) continue;
          slots.push({ r, c, u, v });
        }
      }
      if (slots.length >= targetSlots || (orderedItems.length > 0 && slots.length >= orderedItems.length && attempt >= 4)) {
        landSlots = slots;
        break;
      }
      N++;
    }

    if (landSlots.length < orderedItems.length) {
      // Final safety pass without extra water padding so zero plants ever overlap
      const half = N / 2;
      landSlots = [];
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const u = c + 0.5 - half;
          const v = r + 0.5 - half;
          if (!isPointInsideIsland(u, v, half, 0.93, islandSeed)) continue;
          landSlots.push({ r, c, u, v });
        }
      }
    }

    const useGapForSmall = dayGroups.length > 1 && orderedItems.length <= 36;
    const occupiedMap = placeDayGroupsRadial(N, dayGroups, landSlots, useGapForSmall);

    const layout = {
      key: layoutKey,
      N,
      islandSeed,
      orderedItems,
      streamSpec,
      landSlots,
      plotCount: landSlots.length,
      occupiedMap
    };
    if (state) state.cachedLayout = layout;
    return layout;
  }

  function buildEllipticalRingPoints(cx, cy, rx, ry, segs) {
    const pts = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(`${(cx + Math.cos(a) * rx).toFixed(1)},${(cy + Math.sin(a) * ry).toFixed(1)}`);
    }
    return pts.join(' ');
  }

  function computePlatformGeometry(items, state, lite) {
    const layout = getStaticGroveLayout(items, state);
    const N = layout.N;
    const islandSeed = layout.islandSeed;
    const cosA = Math.cos(DEFAULT_YAW);
    const sinA = Math.sin(DEFAULT_YAW);
    const pitch = DEFAULT_PITCH;
    const wallDepth = Math.max(40, WALL_DEPTH * (1.28 - pitch * 0.24));
    const half = N / 2;

    const { orderedItems, streamSpec, landSlots, plotCount, occupiedMap } = layout;

    // Smooth curved outer contour of the entire forest slab (first measure tight bounds around origin)
    const contourSegs = N >= 14 ? 64 : 72;
    const rawContourPts = buildIslandContourPoints(half, 1.0, islandSeed, contourSegs, 0, 0, cosA, sinA, pitch, 0);
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < rawContourPts.length; i++) {
      const pt = rawContourPts[i];
      if (pt.x < minX) minX = pt.x;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    }
    const padX = 54;
    const padTop = 94;
    const padBottom = Math.ceil(wallDepth * 1.12) + 46;
    const svgW = Math.ceil((maxX - minX) + padX * 2);
    const svgH = Math.ceil((maxY - minY) + padTop + padBottom);
    const centerX = padX - minX;
    const centerY = padTop - minY;

    const contourPts = rawContourPts.map((pt) => ({
      x: pt.x + centerX,
      y: pt.y + centerY,
      u: pt.u,
      v: pt.v,
      theta: pt.theta
    }));
    const topPath = buildSmoothClosedPath(contourPts);
    const frontPts = extractFrontRimArc(contourPts);
    const { wallPath, bottomPts } = buildCurvedWallPathAndPoints(frontPts, wallDepth, islandSeed);

    // Soft grounded organic drop shadow matching the curved slab outline
    const shadowPts = buildIslandContourPoints(half, 1.03, islandSeed, 44, centerX, centerY, cosA, sinA, pitch, wallDepth + 15);
    const shadowPath = buildSmoothClosedPath(shadowPts);

    const topClipId = `island-top-clip-${state.uid}`;
    const wallClipId = `island-wall-clip-${state.uid}`;
    const clipDefs = [
      `<clipPath id="${topClipId}"><path d="${topPath}"/></clipPath>`,
      `<clipPath id="${wallClipId}"><path d="${wallPath}"/></clipPath>`
    ];

    const wallsMarkup = lite
      ? `<path d="${wallPath}" fill="url(#isoCurvedSoilGrad)"/>`
      : `<path d="${wallPath}" fill="url(#isoCurvedSoilGrad)"/>` +
        `<g clip-path="url(#${wallClipId})">${renderCurvedSoilDetails(frontPts, bottomPts, N, wallDepth, 100 + islandSeed)}</g>`;

    const turfMarkup = lite ? '' : renderCurvedTurfEdge(frontPts, N, 43 + islandSeed);

    // Meadow surface: rich gradient base + soft curved elevation contours + dappled moss (only a handful of SVG nodes!)
    const tilesMarkup = [];
    tilesMarkup.push(`<g clip-path="url(#${topClipId})">`);
    tilesMarkup.push(`<path d="${topPath}" fill="url(#isoMeadowBaseGrad)"/>`);
    if (!lite) {
      tilesMarkup.push(buildSmoothIslandMeadowContours(half, islandSeed, centerX, centerY, cosA, sinA, pitch, N));
    }

    // Winding organic brook, lily-pad ponds, and cliff waterfall
    const water = renderOrganicStreamAndPonds(streamSpec, centerX, centerY, cosA, sinA, pitch, state.uid, frontPts, bottomPts, wallDepth);
    if (water.clipDefs) clipDefs.push(water.clipDefs);
    tilesMarkup.push(water.waterMarkup);

    // Subtle sunlit moss rim highlight around the curved upper border
    tilesMarkup.push(`<path d="${topPath}" fill="none" stroke="rgba(222,252,155,0.42)" stroke-width="2.2"/>`);
    tilesMarkup.push(`</g>`);

    // Organic outer edge mossy lip shadow + rim boulders along back & curves
    const terrainPropsMarkup = [];
    const pinPositions = [];
    const tilePtsByIdx = new Map();
    let selectedTilePts = '';

    // Tasteful capped scatter of moss boulders, mushrooms, wildflowers & tufts across open land & rim
    if (!lite) {
      const freeSlots = landSlots.filter((s) => !occupiedMap.has(`${s.r},${s.c}`));
      const maxProps = N >= 14 ? Math.min(34, Math.max(16, Math.round(N * 1.6))) : Math.min(30, freeSlots.length);
      const step = freeSlots.length > maxProps ? Math.max(1, Math.floor(freeSlots.length / maxProps)) : 1;
      for (let i = 0; i < freeSlots.length; i += step) {
        const s = freeSlots[i];
        const seed = s.r * 131 + s.c * 257 + islandSeed * 13;
        const p = projectIso(s.u, s.v, centerX, centerY, cosA, sinA, pitch);
        const roll = seededRand(seed);
        if (roll < 0.22) {
          const kind = Math.floor(seededRand(seed + 19) * 3);
          const sc = 0.50 + seededRand(seed + 29) * 0.22;
          terrainPropsMarkup.push(
            `<g class="iso-forest-stone" transform="translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})" pointer-events="none">${renderBoulderCluster(kind, sc, seed + 5)}</g>`
          );
        } else {
          const propSvg = renderTerrainProp(seed + 41);
          if (propSvg) {
            terrainPropsMarkup.push(
              `<g transform="translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})" pointer-events="none">${propSvg}</g>`
            );
          }
        }
      }

      // Curated granite/cobble clusters nestled right around the curved organic rim (like OIP_8f62c3c9.webp)
      const rimRockCount = Math.min(18, Math.max(8, Math.round(N * 0.95)));
      for (let i = 0; i < rimRockCount; i++) {
        const th = (i / rimRockCount) * Math.PI * 2 + (seededRand(islandSeed + i * 23) - 0.5) * 0.18;
        // Skip right next to waterfall exit
        const angDiff = Math.abs(Math.atan2(Math.sin(th - streamSpec.exitTheta), Math.cos(th - streamSpec.exitTheta)));
        if (angDiff < 0.22) continue;
        const rEdge = organicIslandRadius(th, islandSeed) * half * (0.91 + seededRand(islandSeed + i * 31) * 0.04);
        const p = projectIso(Math.cos(th) * rEdge, Math.sin(th) * rEdge, centerX, centerY, cosA, sinA, pitch);
        const rockSvg = i % 3 === 0
          ? renderBoulderCluster(Math.floor(seededRand(islandSeed + i * 17) * 3), 0.58 + seededRand(islandSeed + i * 11) * 0.24, islandSeed + i * 13)
          : renderRimPebbles(islandSeed + i * 19, 0.85 + seededRand(islandSeed + i * 7) * 0.30);
        terrainPropsMarkup.push(
          `<g class="iso-rim-stone" transform="translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})" pointer-events="none">${rockSvg}</g>`
        );
      }
    }

    // Build depth-sorted plant pins with subtle natural meadow jitter so clusters look organic & lush
    const placedEntries = [];
    occupiedMap.forEach((occ, key) => {
      const sep = key.indexOf(',');
      const r = parseInt(key.slice(0, sep), 10);
      const c = parseInt(key.slice(sep + 1), 10);
      const jSeed = r * 97 + c * 173 + occ.idx * 29;
      const ju = (seededRand(jSeed) - 0.5) * 0.18;
      const jv = (seededRand(jSeed + 7) - 0.5) * 0.18;
      const u = c + 0.5 - half + ju;
      const v = r + 0.5 - half + jv;
      const pt = projectIso(u, v, centerX, centerY, cosA, sinA, pitch);
      placedEntries.push({ r, c, u, v, pt, occ });
    });
    placedEntries.sort((a, b) => a.pt.y - b.pt.y || a.pt.x - b.pt.x);

    placedEntries.forEach((entry, orderIdx) => {
      const { pt, occ } = entry;
      const isSelected = state.selectedIdx === occ.idx;
      const ringPts = buildEllipticalRingPoints(pt.x, pt.y, 24, 12, 14);
      tilePtsByIdx.set(occ.idx, ringPts);
      if (isSelected) selectedTilePts = ringPts;

      const leftPct = ((pt.x / svgW) * 100).toFixed(4);
      const topPct = ((pt.y / svgH) * 100).toFixed(4);
      const widthPct = ((PLANT_SVG_UNITS / svgW) * 100).toFixed(4);
      const zIdx = 10 + orderIdx * 2 + (isSelected ? 1 : 0);
      pinPositions.push({
        idx: occ.idx,
        item: occ.item,
        leftPct,
        topPct,
        widthPct,
        zIdx,
        isSelected
      });
    });

    const turfCombined = turfMarkup + water.waterfallMarkup;

    return {
      N,
      plotCount,
      svgW,
      svgH,
      shadowPath,
      clipDefs: clipDefs.join(''),
      wallsMarkup,
      tilesMarkup: tilesMarkup.join(''),
      selectedTilePts,
      tilePtsByIdx,
      turfMarkup: turfCombined,
      terrainPropsMarkup: terrainPropsMarkup.join(''),
      pinPositions,
      orderedItems
    };
  }

  const containerStates = new WeakMap();
  let nextUid = 1;

  function getContainerState(container) {
    let st = containerStates.get(container);
    if (!st) {
      st = {
        uid: nextUid++,
        zoom: 1.0,
        panX: 0,
        panY: 0,
        selectedIdx: null,
        scrollZoomActive: false,
        eventsBound: false,
        isDragging: false,
        isPinching: false,
        pinchCooldownUntil: 0,
        lastWheelZoomAt: 0,
        latestItems: [],
        latestOpts: {},
        lastGroveKey: null
      };
      containerStates.set(container, st);
    }
    return st;
  }

  function clampCameraPan(container, state, rawX, rawY, targetZoom) {
    const z = typeof targetZoom === 'number' ? targetZoom : state.zoom;
    if (z <= 1.02) {
      return { x: 0, y: 0 };
    }
    const viewport = container.querySelector('.iso-stage-viewport');
    const scaler = container.querySelector('.iso-island-scaler');
    if (!viewport || !scaler) {
      return { x: rawX, y: rawY };
    }
    const vw = viewport.clientWidth || 320;
    const vh = viewport.clientHeight || 240;
    const sw = scaler.offsetWidth || vw;
    const sh = scaler.offsetHeight || vh;
    const maxX = sw * z > vw
      ? (sw * z - vw) * 0.5 + 24
      : Math.max(24, (vw - sw * z) * 0.35);
    const maxY = sh * z > vh
      ? (sh * z - vh) * 0.5 + 20
      : Math.max(16, (vh - sh * z) * 0.25);
    return {
      x: Math.max(-maxX, Math.min(maxX, rawX)),
      y: Math.max(-maxY, Math.min(maxY, rawY))
    };
  }

  function syncCameraToolbarUI(container, state) {
    const zoomResetBtn = container.querySelector('.iso-zoom-reset');
    if (zoomResetBtn) {
      zoomResetBtn.textContent = `${Math.round(state.zoom * 100)}%`;
    }
    const viewport = container.querySelector('.iso-stage-viewport');
    if (viewport) {
      viewport.style.cursor = state.zoom > 1.02 ? 'move' : 'default';
      viewport.style.touchAction = state.zoom > 1.02 ? 'none' : 'pan-y';
    }
  }

  function applyCameraTransform(container, state) {
    const clamped = clampCameraPan(container, state, state.panX, state.panY, state.zoom);
    state.panX = clamped.x;
    state.panY = clamped.y;

    const scaler = container.querySelector('.iso-island-scaler');
    if (scaler) {
      scaler.style.transform = `translate3d(${state.panX.toFixed(2)}px, ${state.panY.toFixed(2)}px, 0) scale(${state.zoom.toFixed(4)})`;
    }
    syncCameraToolbarUI(container, state);
  }

  function setCameraZoom(container, state, rawNextZoom, focalClientX, focalClientY) {
    const oldZoom = state.zoom;
    const nextZoom = Math.max(0.4, Math.min(4.0, Number(rawNextZoom.toFixed(3))));
    if (nextZoom === oldZoom && state.zoom <= 1.02) {
      applyCameraTransform(container, state);
      return;
    }

    let nextPanX = state.panX;
    let nextPanY = state.panY;

    if (nextZoom <= 1.02) {
      nextPanX = 0;
      nextPanY = 0;
    } else {
      if (typeof focalClientX === 'number' && typeof focalClientY === 'number') {
        const scaler = container.querySelector('.iso-island-scaler');
        if (scaler) {
          const rect = scaler.getBoundingClientRect();
          const baseCenterX = rect.left + rect.width * 0.5 - state.panX;
          const baseCenterY = rect.top + rect.height * 0.5 - state.panY;
          const fx = focalClientX - baseCenterX;
          const fy = focalClientY - baseCenterY;
          const ratio = nextZoom / oldZoom;
          nextPanX = fx - (fx - state.panX) * ratio;
          nextPanY = fy - (fy - state.panY) * ratio;
        }
      } else {
        const ratio = nextZoom / oldZoom;
        nextPanX = state.panX * ratio;
        nextPanY = state.panY * ratio;
      }
    }

    state.zoom = Number(nextZoom.toFixed(2));
    state.panX = nextPanX;
    state.panY = nextPanY;
    applyCameraTransform(container, state);
  }

  const SVG_STATIC_DEFS = `
    <linearGradient id="isoSoilGradL" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#7a5236"/>
      <stop offset="35%" stop-color="#8d6243"/>
      <stop offset="70%" stop-color="#6b4429"/>
      <stop offset="100%" stop-color="#3f2716"/>
    </linearGradient>
    <linearGradient id="isoSoilGradR" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#553621"/>
      <stop offset="35%" stop-color="#644029"/>
      <stop offset="70%" stop-color="#4a2e1a"/>
      <stop offset="100%" stop-color="#2a190c"/>
    </linearGradient>
    <linearGradient id="isoCurvedSoilGrad" x1="0" y1="0" x2="1" y2="0.25">
      <stop offset="0%" stop-color="#6f492e"/>
      <stop offset="28%" stop-color="#885d3d"/>
      <stop offset="52%" stop-color="#734b2f"/>
      <stop offset="78%" stop-color="#543620"/>
      <stop offset="100%" stop-color="#3b2414"/>
    </linearGradient>
    <linearGradient id="isoCurvedTurfGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#7bb932"/>
      <stop offset="40%" stop-color="#92cf42"/>
      <stop offset="72%" stop-color="#6ea82c"/>
      <stop offset="100%" stop-color="#558a20"/>
    </linearGradient>
    <radialGradient id="isoMeadowBaseGrad" cx="38%" cy="32%" r="72%">
      <stop offset="0%" stop-color="#bce562"/>
      <stop offset="48%" stop-color="#98c942"/>
      <stop offset="82%" stop-color="#77ac2f"/>
      <stop offset="100%" stop-color="#5c8e22"/>
    </radialGradient>
    <linearGradient id="isoPondWaterGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#4cc9e0"/>
      <stop offset="55%" stop-color="#1996b8"/>
      <stop offset="100%" stop-color="#0d6988"/>
    </linearGradient>
    <radialGradient id="isoPondShallowGrad" cx="45%" cy="40%" r="55%">
      <stop offset="0%" stop-color="#9be7f2"/>
      <stop offset="100%" stop-color="#38b6d4" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="isoIslandShadowGrad" cx="50%" cy="50%" r="55%">
      <stop offset="0%" stop-color="#071610" stop-opacity="0.38"/>
      <stop offset="70%" stop-color="#071610" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#071610" stop-opacity="0.04"/>
    </radialGradient>
  `;

  function buildDynamicSceneInnerMarkup(geom, lite) {
    const selStyle = geom.selectedTilePts ? '' : ' style="display:none"';
    return (
      `<defs class="iso-clip-defs">${geom.clipDefs}</defs>` +
      `<path class="iso-island-shadow" d="${geom.shadowPath}" fill="url(#isoIslandShadowGrad)"/>` +
      `<g class="iso-walls-layer">${geom.wallsMarkup}</g>` +
      `<g class="iso-tiles-layer">${geom.tilesMarkup}</g>` +
      `<g class="iso-selection-layer"><polygon class="iso-selected-tile" points="${geom.selectedTilePts}" fill="rgba(255,248,180,0.42)" stroke="#fff59d" stroke-width="2"${selStyle}/></g>` +
      `<g class="iso-turf-layer">${geom.turfMarkup}</g>` +
      `<g class="iso-terrain-props-layer">${geom.terrainPropsMarkup}</g>`
    );
  }

  function detectDeviceScreenMetrics() {
    const docEl = typeof document !== 'undefined' ? document.documentElement : null;
    const winW = typeof window !== 'undefined' ? window.innerWidth : 0;
    const winH = typeof window !== 'undefined' ? window.innerHeight : 0;
    const clientW = docEl ? docEl.clientWidth : 0;
    const clientH = docEl ? docEl.clientHeight : 0;
    const screenW = clientW || winW || (typeof screen !== 'undefined' ? screen.width : 0) || 1024;
    const screenH = winH || clientH || (typeof screen !== 'undefined' ? screen.height : 0) || 768;
    return { width: screenW, height: screenH };
  }

  function syncForestScreenVars(metrics) {
    const screen = metrics || detectDeviceScreenMetrics();
    if (typeof document !== 'undefined' && document.documentElement && document.documentElement.style) {
      document.documentElement.style.setProperty('--forest-screen-w', `${screen.width}px`);
      document.documentElement.style.setProperty('--forest-screen-h', `${screen.height}px`);
    }
    return screen;
  }

  function computeFullScreenIslandWidth(availW, availH, svgW, svgH) {
    const aspect = svgH > 0 ? (svgW / svgH) : 1.1;
    return Math.max(240, Math.floor(Math.min(availW, availH * aspect)));
  }

  function applyScreenSizeToStage(container, state, geom) {
    if (!container || !geom) return;
    const screen = syncForestScreenVars();
    const toolbar = container.querySelector('.iso-stage-toolbar');
    const viewport = container.querySelector('.iso-stage-viewport');
    const scaler = container.querySelector('.iso-island-scaler');
    const inspector = container.querySelector('.iso-inspector-bar');
    if (!viewport || !scaler) return;

    const toolbarH = toolbar ? toolbar.offsetHeight : 56;
    const inspectorH = inspector ? inspector.offsetHeight : 48;
    const targetViewportH = Math.max(260, screen.height - toolbarH - inspectorH);
    viewport.style.height = `${targetViewportH}px`;

    const vpStyle = typeof window !== 'undefined' && window.getComputedStyle ? window.getComputedStyle(viewport) : null;
    const padX = vpStyle ? (parseFloat(vpStyle.paddingLeft) || 0) + (parseFloat(vpStyle.paddingRight) || 0) : 24;
    const padY = vpStyle ? (parseFloat(vpStyle.paddingTop) || 0) + (parseFloat(vpStyle.paddingBottom) || 0) : 20;
    const availW = Math.max(240, (viewport.clientWidth || screen.width) - padX);
    const availH = Math.max(200, targetViewportH - padY);
    const fitWidth = computeFullScreenIslandWidth(availW, availH, geom.svgW, geom.svgH);

    scaler.style.width = `${fitWidth}px`;
    scaler.style.maxWidth = 'none';
    applyCameraTransform(container, state);
  }

  syncForestScreenVars();

  function bindContainerInteractions(container, state) {
    if (state.eventsBound) return;
    state.eventsBound = true;

    if (typeof window !== 'undefined') {
      const onViewportResize = () => {
        if (typeof document !== 'undefined' && !document.contains(container)) return;
        if (state.resizeRaf) cancelAnimationFrame(state.resizeRaf);
        state.resizeRaf = requestAnimationFrame(() => {
          state.resizeRaf = 0;
          syncForestScreenVars();
          if (state.latestGeom) {
            applyScreenSizeToStage(container, state, state.latestGeom);
          }
        });
      };
      window.addEventListener('resize', onViewportResize);
      window.addEventListener('orientationchange', onViewportResize);
      if (typeof document !== 'undefined') {
        document.addEventListener('fullscreenchange', onViewportResize);
      }
    }

    container.addEventListener('mousedown', () => {
      state.scrollZoomActive = true;
    });

    container.addEventListener('click', () => {
      state.scrollZoomActive = true;
    });

    if (typeof document !== 'undefined') {
      document.addEventListener('mousedown', (e) => {
        if (!container.contains(e.target)) {
          state.scrollZoomActive = false;
        }
      });
    }

    container.addEventListener('wheel', (e) => {
      const inViewport = Boolean(e.target.closest('.iso-stage-viewport'));
      if (!inViewport) return;
      if (!state.scrollZoomActive && !e.ctrlKey) return;
      if (e.deltaY === 0) return;
      if (!e.ctrlKey && Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      const nextZoom = e.ctrlKey
        ? state.zoom * Math.exp(-e.deltaY * 0.01)
        : state.zoom + (e.deltaY < 0 ? 0.2 : -0.2);
      setCameraZoom(container, state, nextZoom, e.clientX, e.clientY);
    }, { passive: false });

    // Multi-touch pinch-to-zoom & 2-finger pan for mobile/tablet
    let pinchActive = false;
    let pinchStartDist = 0;
    let pinchStartZoom = 1.0;
    let pinchStartPanX = 0;
    let pinchStartPanY = 0;
    let pinchStartFx = 0;
    let pinchStartFy = 0;
    let pinchBaseCenterX = 0;
    let pinchBaseCenterY = 0;

    // Single-pointer drag pans when zoomed in
    let pointerDown = false;
    let activePointerId = null;
    let startX = 0;
    let startY = 0;
    let startPanX = 0;
    let startPanY = 0;

    const cancelSingleDrag = () => {
      pointerDown = false;
      activePointerId = null;
      state.isDragging = false;
    };

    container.addEventListener('touchstart', (e) => {
      const viewport = e.target.closest('.iso-stage-viewport');
      if (!viewport) return;
      if (e.touches.length === 2) {
        e.preventDefault();
        cancelSingleDrag();
        pinchActive = true;
        state.isPinching = true;
        state.scrollZoomActive = true;

        const t0 = e.touches[0];
        const t1 = e.touches[1];
        pinchStartDist = Math.max(10, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY));
        pinchStartZoom = state.zoom;
        pinchStartPanX = state.panX;
        pinchStartPanY = state.panY;

        const midX = (t0.clientX + t1.clientX) * 0.5;
        const midY = (t0.clientY + t1.clientY) * 0.5;
        const scaler = container.querySelector('.iso-island-scaler');
        if (scaler) {
          const rect = scaler.getBoundingClientRect();
          pinchBaseCenterX = rect.left + rect.width * 0.5 - state.panX;
          pinchBaseCenterY = rect.top + rect.height * 0.5 - state.panY;
        } else {
          const vpRect = viewport.getBoundingClientRect();
          pinchBaseCenterX = vpRect.left + vpRect.width * 0.5 - state.panX;
          pinchBaseCenterY = vpRect.top + vpRect.height * 0.5 - state.panY;
        }
        pinchStartFx = midX - pinchBaseCenterX;
        pinchStartFy = midY - pinchBaseCenterY;
      }
    }, { passive: false });

    container.addEventListener('touchmove', (e) => {
      if (!pinchActive) return;
      if (e.touches.length === 2) {
        e.preventDefault();
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const currDist = Math.max(10, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY));
        const midX = (t0.clientX + t1.clientX) * 0.5;
        const midY = (t0.clientY + t1.clientY) * 0.5;

        const rawZoom = pinchStartZoom * (currDist / pinchStartDist);
        const nextZoom = Math.max(0.4, Math.min(4.0, rawZoom));
        const ratio = nextZoom / pinchStartZoom;
        const currFx = midX - pinchBaseCenterX;
        const currFy = midY - pinchBaseCenterY;

        state.zoom = Number(nextZoom.toFixed(2));
        if (state.zoom <= 1.02) {
          state.panX = 0;
          state.panY = 0;
        } else {
          state.panX = currFx - (pinchStartFx - pinchStartPanX) * ratio;
          state.panY = currFy - (pinchStartFy - pinchStartPanY) * ratio;
        }
        applyCameraTransform(container, state);
      }
    }, { passive: false });

    const endPinch = (e) => {
      if (!pinchActive) return;
      if (!e.touches || e.touches.length < 2) {
        pinchActive = false;
        state.isPinching = false;
        state.pinchCooldownUntil = Date.now() + 180;
        cancelSingleDrag();
      }
    };

    container.addEventListener('touchend', endPinch);
    container.addEventListener('touchcancel', endPinch);

    container.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const viewport = e.target.closest('.iso-stage-viewport');
      if (!viewport) return;
      if (pinchActive || state.isPinching || Date.now() < state.pinchCooldownUntil) return;
      if (pointerDown && e.pointerType === 'touch') {
        cancelSingleDrag();
        return;
      }

      state.scrollZoomActive = true;
      if (state.zoom <= 1.02) return;
      pointerDown = true;
      activePointerId = e.pointerId;
      state.isDragging = false;
      startX = e.clientX;
      startY = e.clientY;
      startPanX = state.panX;
      startPanY = state.panY;
    });

    window.addEventListener('pointermove', (e) => {
      if (pinchActive || state.isPinching) return;
      if (!pointerDown || e.pointerId !== activePointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!state.isDragging && Math.hypot(dx, dy) > 6) {
        state.isDragging = true;
        const viewport = container.querySelector('.iso-stage-viewport');
        if (viewport) viewport.style.cursor = 'grabbing';
      }
      if (state.isDragging) {
        state.panX = startPanX + dx;
        state.panY = startPanY + dy;
        applyCameraTransform(container, state);
      }
    });

    const endDrag = (e) => {
      if (!pointerDown || (e && activePointerId !== null && e.pointerId !== activePointerId)) return;
      pointerDown = false;
      activePointerId = null;
      syncCameraToolbarUI(container, state);
      if (state.isDragging) {
        state.isDragging = false;
        state.pinchCooldownUntil = Date.now() + 30;
      }
    };

    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
  }

  function buildInspectorHtml(orderedItems, selectedIdx) {
    const selectedItem =
      selectedIdx !== null && orderedItems[selectedIdx]
        ? orderedItems[selectedIdx]
        : (orderedItems.length > 0 ? orderedItems[orderedItems.length - 1] : null);

    if (!selectedItem) {
      return `
        <div class="iso-inspector-bar iso-inspector-empty">
          <button type="button" class="btn-empty-grassland-cue" onclick="scrollToForestTimer()">
            Start focus timer to plant your first tree
          </button>
        </div>
      `;
    }

    const isWith = !selectedItem.isHealthy;
    const stageInfo = typeof root.getPlantStageInfo === 'function'
      ? root.getPlantStageInfo(selectedItem)
      : { stage: selectedItem.stage || 'mature' };
    const stageLabel = formatStageLabel(stageInfo.stage, isWith);
    const timeLabel = formatItemDateTime(selectedItem.timestamp);
    return `
      <div class="iso-inspector-bar">
        <div class="iso-inspector-primary">
          <span class="iso-inspector-nepali">${escapeHtml(selectedItem.nepali || selectedItem.english || 'Tree')}</span>
          <span class="iso-inspector-sep">·</span>
          <span class="iso-inspector-english">${escapeHtml(selectedItem.english || '')}</span>
        </div>
        <div class="iso-inspector-meta">
          <span class="iso-inspector-nums">${Number(selectedItem.minutes || 0)} min</span>
          <span class="iso-inspector-sep">·</span>
          <span>${escapeHtml(timeLabel)}</span>
          <span class="iso-inspector-sep">·</span>
          <span class="${isWith ? 'iso-status-withered' : 'iso-status-healthy'}">${escapeHtml(stageLabel)}</span>
        </div>
      </div>
    `;
  }

  function updateSelectedTreeInPlace(container, state, nextIdx) {
    const prevIdx = state.selectedIdx;
    if (prevIdx === nextIdx) return;
    state.selectedIdx = nextIdx;

    if (state.pinByIdx) {
      const prevPin = prevIdx !== null ? state.pinByIdx.get(prevIdx) : null;
      if (prevPin) {
        prevPin.classList.remove('is-selected');
        const z = parseInt(prevPin.style.zIndex || '10', 10);
        if (!isNaN(z) && z > 10) prevPin.style.zIndex = String(z - 1);
      }
      const nextPin = state.pinByIdx.get(nextIdx);
      if (nextPin) {
        nextPin.classList.add('is-selected');
        const z = parseInt(nextPin.style.zIndex || '10', 10);
        if (!isNaN(z)) nextPin.style.zIndex = String(z + 1);
      }
    }

    const selPoly = container.querySelector('.iso-selected-tile');
    if (selPoly) {
      const pts = state.tilePtsByIdx ? state.tilePtsByIdx.get(nextIdx) : '';
      if (pts) {
        selPoly.setAttribute('points', pts);
        selPoly.style.display = '';
      } else {
        selPoly.style.display = 'none';
      }
    }

    const inspectorEl = container.querySelector('.iso-inspector-bar');
    if (inspectorEl) {
      inspectorEl.outerHTML = buildInspectorHtml(state.latestItems, nextIdx);
    }
  }

  function renderForestDiorama(container, filteredItems, options) {
    if (!container) return;
    const opts = options || {};
    const state = getContainerState(container);
    const items = Array.isArray(filteredItems) ? filteredItems : [];
    state.latestItems = items;
    state.latestOpts = opts;
    bindContainerInteractions(container, state);

    const geom = computePlatformGeometry(items, state, false);
    const N = geom.N;
    state.tilePtsByIdx = geom.tilePtsByIdx;
    state.latestGeom = geom;

    const plantOverlays = geom.pinPositions.map((p) => {
      const item = p.item;
      const isWith = !item.isHealthy;
      const stageInfo = typeof root.getPlantStageInfo === 'function'
        ? root.getPlantStageInfo(item)
        : { stage: item.stage || 'mature' };
      const iconContent = typeof root.getBotanicalPlotIconSvg === 'function'
        ? root.getBotanicalPlotIconSvg(item, isWith)
        : '';
      const formattedTime = formatItemDateTime(item.timestamp);
      const label = `${item.nepali || ''} (${item.english || ''}) - ${item.minutes || 0}m • ${formattedTime}`;

      return `
        <div class="iso-plant-pin planted-tree-item ${isWith ? 'withered' : ''} stage-${escapeHtml(stageInfo.stage)} ${p.isSelected ? 'is-selected' : ''}"
             data-tree-idx="${p.idx}"
             role="button"
             tabindex="0"
             aria-label="${escapeHtml(label)}"
             title="${escapeHtml(label)}"
             style="left:${p.leftPct}%;top:${p.topPct}%;width:${p.widthPct}%;z-index:${p.zIdx};">
          <div class="planted-tree-icon">${iconContent}</div>
        </div>
      `;
    });

    const inspectorHtml = buildInspectorHtml(geom.orderedItems, state.selectedIdx);

    const screen = syncForestScreenVars();
    const initViewportH = Math.max(260, screen.height - 56 - 48);
    const initFitWidth = computeFullScreenIslandWidth(Math.max(240, screen.width - 24), Math.max(200, initViewportH - 20), geom.svgW, geom.svgH);
    const zoomPct = Math.round(state.zoom * 100);
    const viewportTouchAction = state.zoom > 1.02 ? 'none' : 'pan-y';
    const viewportCursor = state.zoom > 1.02 ? 'move' : 'default';
    const scalerStyle = `width:${initFitWidth}px;max-width:none;transform:translate3d(${state.panX.toFixed(2)}px, ${state.panY.toFixed(2)}px, 0) scale(${state.zoom.toFixed(4)});transform-origin:50% 50%;`;

    container.innerHTML = `
      <div class="iso-forest-stage" data-empty="${geom.orderedItems.length === 0 ? 'true' : 'false'}">
        <div class="iso-stage-toolbar">
          <div class="iso-stage-summary">
            <span class="iso-summary-count">${geom.orderedItems.length}</span> ${geom.orderedItems.length === 1 ? 'tree' : 'trees'} planted
            <span class="iso-inspector-sep">·</span>
            <span>${geom.plotCount} plots</span>
          </div>
          <div class="iso-toolbar-actions">
            <div class="iso-zoom-controls" role="group" aria-label="Forest zoom controls">
              <button type="button" class="iso-zoom-btn" data-zoom-delta="-0.2" title="Zoom out" aria-label="Zoom out">−</button>
              <button type="button" class="iso-zoom-btn iso-zoom-reset" data-zoom-reset="1" title="Reset zoom" aria-label="Reset zoom">${zoomPct}%</button>
              <button type="button" class="iso-zoom-btn" data-zoom-delta="0.2" title="Zoom in" aria-label="Zoom in">+</button>
            </div>
          </div>
        </div>

        <div class="iso-stage-viewport" style="cursor:${viewportCursor};user-select:none;touch-action:${viewportTouchAction};">
          <div class="iso-island-scaler" style="${scalerStyle}">
            <svg class="iso-island-svg" viewBox="0 0 ${geom.svgW} ${geom.svgH}" width="100%" height="auto" role="img" aria-label="Isometric forest platform with ${geom.orderedItems.length} planted trees">
              <defs class="iso-static-defs">${SVG_STATIC_DEFS}</defs>
              <g class="iso-dynamic-scene">${buildDynamicSceneInnerMarkup(geom, false)}</g>
            </svg>

            <div class="iso-plants-overlay">
              ${plantOverlays.join('')}
            </div>
          </div>
        </div>

        ${inspectorHtml}
      </div>
    `;

    const zoomBtns = container.querySelectorAll('.iso-zoom-btn');
    zoomBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.zoomReset) {
          state.zoom = 1.0;
          state.panX = 0;
          state.panY = 0;
          applyCameraTransform(container, state);
        } else {
          const delta = parseFloat(btn.dataset.zoomDelta || '0');
          setCameraZoom(container, state, state.zoom + delta);
        }
      });
    });

    const pinByIdx = new Map();
    const treeNodes = container.querySelectorAll('.iso-plant-pin');
    treeNodes.forEach((node) => {
      const idxAttr = parseInt(node.getAttribute('data-tree-idx'), 10);
      if (!isNaN(idxAttr)) pinByIdx.set(idxAttr, node);

      const selectTree = () => {
        if (state.isDragging || state.isPinching || Date.now() < state.pinchCooldownUntil) return;
        if (!isNaN(idxAttr)) {
          updateSelectedTreeInPlace(container, state, idxAttr);
        }
      };
      node.addEventListener('click', selectTree);
      node.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          selectTree();
        }
      });
    });
    state.pinByIdx = pinByIdx;
    applyScreenSizeToStage(container, state, geom);
  }

  function adjustDioramaZoom(container, delta, items) {
    if (!container) return;
    const state = getContainerState(container);
    if (container.querySelector('.iso-island-scaler')) {
      setCameraZoom(container, state, state.zoom + delta);
      return;
    }
    state.zoom = Math.max(0.4, Math.min(4.0, Number((state.zoom + delta).toFixed(2))));
    if (Array.isArray(items)) {
      renderForestDiorama(container, items);
    }
  }

  root.renderForestDiorama = renderForestDiorama;
  root.adjustDioramaZoom = adjustDioramaZoom;
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));