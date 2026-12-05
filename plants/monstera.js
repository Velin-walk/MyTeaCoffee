/**
 * Botanical Plant Definition: Monstera (मोन्स्टेरा)
 * Swiss Cheese Plant (Monstera deliciosa)
 */
(function (root) {
  function createMonsteraDefinition() {
    const defs = `<defs>
      <linearGradient id="mstrBright" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#66bb6a"/>
        <stop offset="45%" stop-color="#43a047"/>
        <stop offset="100%" stop-color="#2e7d32"/>
      </linearGradient>
      <linearGradient id="mstrMid" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#388e3c"/>
        <stop offset="65%" stop-color="#2e7d32"/>
        <stop offset="100%" stop-color="#1b5e20"/>
      </linearGradient>
      <linearGradient id="mstrDeep" x1="0" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="#255d2b"/>
        <stop offset="100%" stop-color="#143d19"/>
      </linearGradient>
      <linearGradient id="mstrDry" x1="0" y1="0" x2="0.5" y2="1">
        <stop offset="0%" stop-color="#a1887f"/>
        <stop offset="55%" stop-color="#795548"/>
        <stop offset="100%" stop-color="#5d4037"/>
      </linearGradient>
    </defs>`;

    function holeOval(cx, cy, rx, ry) {
      return `M${cx - rx} ${cy} A${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A${rx} ${ry} 0 1 0 ${cx - rx} ${cy} Z`;
    }

    function fenestratedLeaf(opts) {
      const {
        x, y, rot = 0, sx = 1, sy = 1,
        fill = 'url(#mstrMid)',
        stroke = '#1b5e20',
        vein = '#81c784',
        veinOpacity = 0.72,
        holes = true,
        gloss = false
      } = opts;

      // Iconic heart-lobed Monstera deliciosa blade with deep rounded lateral fenestrations
      const bladeOutline = `
        M0 0
        C-4 -7 -13 -8 -18 -2
        C-21 1 -22 5 -22 8
        C-15 8.5 -9 9.5 -7 10.6
        C-9 11.7 -15 12 -21.5 12.6
        C-21.8 15.5 -21.2 18 -20.5 19.8
        C-13.5 19.6 -8 20 -6.5 21
        C-8 22 -13.5 22.8 -19.2 23.8
        C-18.2 26.2 -17 28.4 -15.5 30.2
        C-10.5 29.5 -6.5 29.8 -5.5 30.8
        C-6.5 31.8 -10.5 32.8 -13.8 33.8
        C-11 38 -5.5 41.5 0 44.5
        C5.5 41.5 11 38 13.8 33.8
        C10.5 32.8 6.5 31.8 5.5 30.8
        C6.5 29.8 10.5 29.5 15.5 30.2
        C17 28.4 18.2 26.2 19.2 23.8
        C13.5 22.8 8 22 6.5 21
        C8 20 13.5 19.6 20.5 19.8
        C21.2 18 21.8 15.5 21.5 12.6
        C15 12 9 11.7 7 10.6
        C9 9.5 15 8.5 22 8
        C22 5 21 1 18 -2
        C13 -8 4 -7 0 0
        Z
      `;

      const pinholes = holes
        ? `${holeOval(-4.4, 7.2, 1.35, 1.05)} ${holeOval(4.6, 8.2, 1.3, 1)} ${holeOval(-4.2, 15.6, 1.5, 1.15)} ${holeOval(4.3, 16.4, 1.4, 1.1)}`
        : '';

      const glossOverlay = gloss
        ? `<path d="M-1.5 1 C-6 -5 -13 -5 -16.5 0 C-18.5 3 -19 5.5 -19.2 7 C-14 7.3 -8.5 8 -6.5 9.2 C-3 6 -2 3 -1.5 1 Z" fill="#b9f6ca" opacity="0.22"/>
           <path d="M-2 13 C-8 13.2 -14 13.6 -18.5 14.2 C-18.8 16.2 -18.4 17.8 -18 18.6 C-12.5 18.4 -7.5 18.8 -5.5 19.6 C-3 18 -2.2 15.5 -2 13 Z" fill="#b9f6ca" opacity="0.18"/>`
        : '';

      return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sx} ${sy})">
        <path d="${bladeOutline} ${pinholes}" fill="${fill}" fill-rule="evenodd" stroke="${stroke}" stroke-width="0.55" stroke-linejoin="round"/>
        ${glossOverlay}
        <!-- Prominent midrib & curved lateral veins -->
        <path d="M0 0.5 Q0.4 22 0 43.5" fill="none" stroke="${vein}" stroke-width="1.35" stroke-linecap="round" opacity="${veinOpacity}"/>
        <g fill="none" stroke="${vein}" stroke-width="0.6" stroke-linecap="round" opacity="${veinOpacity * 0.85}">
          <path d="M0 4 Q-8 1 -16 3"/>
          <path d="M0 4 Q8 1 16 3"/>
          <path d="M0 14 Q-9 14.5 -18.5 16"/>
          <path d="M0 14 Q9 14.5 18.5 16"/>
          <path d="M0 24 Q-8 24.5 -15.5 26.5"/>
          <path d="M0 24 Q8 24.5 15.5 26.5"/>
          <path d="M0 34 Q-5 34.8 -10.5 36.5"/>
          <path d="M0 34 Q5 34.8 10.5 36.5"/>
        </g>
      </g>`;
    }

    const sprout = `${defs}
      <ellipse cx="50" cy="88" rx="32" ry="5" fill="#4e342e" opacity="0.35"/>
      <ellipse cx="50" cy="87" rx="22" ry="3.5" fill="#5d4037" opacity="0.24"/>
      <!-- Young petioles emerging from soil -->
      <path d="M50 88 Q49 74 47 62" stroke="#388e3c" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      <path d="M51 88 Q56 79 62 72" stroke="#43a047" stroke-width="2.1" stroke-linecap="round" fill="none"/>
      <!-- Furled new central shoot -->
      <path d="M50 84 Q53 69 55 56 C56 51 54 47 52 50 C50.5 54 50 65 50 76 Z" fill="#81c784" stroke="#388e3c" stroke-width="0.5"/>
      <!-- Juvenile unfenestrated heart leaf (left-center) -->
      <g transform="translate(47 62) rotate(148) scale(0.9)">
        <path d="M0 0 C-5 -6 -13 -5 -15 3 C-16 10 -8 18 0 24 C8 18 16 10 15 3 C13 -5 5 -6 0 0 Z" fill="url(#mstrBright)" stroke="#1b5e20" stroke-width="0.6"/>
        <path d="M0 0.5 L0 23" stroke="#c8e6c9" stroke-width="1" stroke-linecap="round"/>
        <path d="M0 7 Q-6 6 -11 8 M0 7 Q6 6 11 8 M0 14 Q-5 13 -8 15 M0 14 Q5 13 8 15" stroke="#a5d6a7" stroke-width="0.55" fill="none" opacity="0.8"/>
      </g>
      <!-- Smaller secondary heart leaf (right) -->
      <g transform="translate(62 72) rotate(-122) scale(0.66)">
        <path d="M0 0 C-5 -6 -13 -5 -15 3 C-16 10 -8 18 0 24 C8 18 16 10 15 3 C13 -5 5 -6 0 0 Z" fill="url(#mstrMid)" stroke="#1b5e20" stroke-width="0.65"/>
        <path d="M0 0.5 L0 23" stroke="#a5d6a7" stroke-width="1" stroke-linecap="round"/>
      </g>
    `;

    const growing = `${defs}
      <ellipse cx="50" cy="89" rx="36" ry="5.5" fill="#4e342e" opacity="0.35"/>
      <!-- Climbing stem & emerging aerial root -->
      <path d="M50 89 Q49 74 51 58 Q52 48 50 40" stroke="#2e7d32" stroke-width="3.2" stroke-linecap="round" fill="none"/>
      <path d="M51 70 Q59 77 58 88" stroke="#8d6e63" stroke-width="1.3" stroke-linecap="round" fill="none"/>
      <!-- Petioles -->
      <path d="M50 68 Q62 63 72 58" stroke="#255d2b" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      <path d="M51 56 Q37 49 28 45" stroke="#388e3c" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <path d="M50 44 Q55 34 62 28" stroke="#43a047" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      <!-- Lower-right deep-green leaf -->
      ${fenestratedLeaf({ x: 71, y: 58, rot: -42, sx: 0.72, sy: 0.72, fill: 'url(#mstrDeep)', stroke: '#0f3314', vein: '#66bb6a', veinOpacity: 0.65, holes: false })}
      <!-- Upper-left mid-green split leaf -->
      ${fenestratedLeaf({ x: 30, y: 45, rot: 26, sx: 0.88, sy: 0.88, fill: 'url(#mstrMid)', stroke: '#1b5e20', vein: '#a5d6a7', veinOpacity: 0.8, holes: true })}
      <!-- Top-right sunlit young fenestrated leaf -->
      ${fenestratedLeaf({ x: 61, y: 27, rot: -130, sx: 0.78, sy: 0.78, fill: 'url(#mstrBright)', stroke: '#1b5e20', vein: '#dcedc8', veinOpacity: 0.9, holes: false, gloss: true })}
    `;

    const mature = `${defs}
      <ellipse cx="50" cy="90" rx="42" ry="6" fill="#3e2723" opacity="0.35"/>

      <!-- ================= CLIMBING STEM, MOSS SUPPORT & AERIAL ROOTS ================= -->
      <!-- Textured moss pole stake peeking behind the foliage -->
      <path d="M55 89 L59 35" stroke="#8d6e63" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M54.3 85 L58 37" stroke="#a1887f" stroke-width="1.1" stroke-dasharray="2 2.5" stroke-linecap="round" opacity="0.8"/>
      <!-- Sturdy green Monstera vine stem & aerial roots -->
      <path d="M50 90 Q49 74 53 58 Q56 45 55 34" stroke="#2e7d32" stroke-width="3.6" stroke-linecap="round" fill="none"/>
      <path d="M53 66 Q61 74 62 88 M54 52 Q47 64 46 88" stroke="#8d6e63" stroke-width="1.25" stroke-linecap="round" fill="none" opacity="0.88"/>
      <!-- Petioles reaching outward -->
      <path d="M52 70 Q42 64 32 60" stroke="#1b5e20" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      <path d="M54 58 Q61 52 68 48" stroke="#1b5e20" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      <path d="M55 44 Q58 40 62 38" stroke="#255d2b" stroke-width="2.1" stroke-linecap="round" fill="none"/>
      <path d="M55 36 Q56 29 58 24" stroke="#2e7d32" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <path d="M53 48 Q43 40 34 33" stroke="#388e3c" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      <path d="M51 74 Q54 64 58 57" stroke="#1b5e20" stroke-width="2.2" stroke-linecap="round" fill="none"/>

      <!-- ================= BACKGROUND LAYERED FOLIAGE ================= -->
      <!-- Lower-left shaded leaf -->
      ${fenestratedLeaf({ x: 32, y: 60, rot: 42, sx: 0.7, sy: 0.7, fill: 'url(#mstrDeep)', stroke: '#0d2b11', vein: '#4caf50', veinOpacity: 0.55, holes: false })}
      <!-- Mid-right shaded leaf -->
      ${fenestratedLeaf({ x: 68, y: 48, rot: -55, sx: 0.72, sy: 0.72, fill: 'url(#mstrDeep)', stroke: '#0d2b11', vein: '#558b2f', veinOpacity: 0.65, holes: true })}
      <!-- Upper-right back leaf -->
      ${fenestratedLeaf({ x: 62, y: 38, rot: -88, sx: 0.72, sy: 0.72, fill: 'url(#mstrMid)', stroke: '#143d19', vein: '#66bb6a', veinOpacity: 0.65, holes: false })}

      <!-- ================= TOP CROWN LEAF (matching photo upper-right) ================= -->
      ${fenestratedLeaf({ x: 58, y: 24, rot: -104, sx: 0.8, sy: 0.8, fill: 'url(#mstrMid)', stroke: '#1b5e20', vein: '#a5d6a7', veinOpacity: 0.82, holes: true })}

      <!-- ================= BOTTOM FOREGROUND DARK LEAF (matching photo lower leaf) ================= -->
      ${fenestratedLeaf({ x: 58, y: 57, rot: -8, sx: 0.76, sy: 0.74, fill: 'url(#mstrDeep)', stroke: '#0d2b11', vein: '#66bb6a', veinOpacity: 0.72, holes: true })}

      <!-- ================= HERO LUMINOUS SUNLIT MONSTERA LEAF ================= -->
      ${fenestratedLeaf({ x: 34, y: 33, rot: 8, sx: 1.0, sy: 1.0, fill: 'url(#mstrBright)', stroke: '#1b5e20', vein: '#dcedc8', veinOpacity: 0.92, holes: true, gloss: true })}
    `;

    const withered = `${defs}
      <ellipse cx="50" cy="90" rx="38" ry="5.5" fill="#4e342e" opacity="0.35"/>
      <!-- Drooping dried vine stem & withered aerial root -->
      <path d="M50 90 Q48 72 47 56 Q46 44 41 38" stroke="#5d4037" stroke-width="3" stroke-linecap="round" fill="none"/>
      <path d="M48 64 Q56 74 56 88" stroke="#6d4c41" stroke-width="1.2" stroke-linecap="round" fill="none"/>
      <path d="M48 62 Q38 64 31 68 M47 50 Q58 52 66 56 M44 40 Q38 40 34 44" stroke="#5d4037" stroke-width="2" stroke-linecap="round" fill="none"/>
      <!-- Wilted curling fenestrated leaves -->
      ${fenestratedLeaf({ x: 66, y: 56, rot: -26, sx: 0.76, sy: 0.72, fill: 'url(#mstrDry)', stroke: '#4e342e', vein: '#bcaaa4', veinOpacity: 0.65, holes: true })}
      ${fenestratedLeaf({ x: 33, y: 45, rot: 22, sx: 0.92, sy: 0.86, fill: 'url(#mstrDry)', stroke: '#4e342e', vein: '#d7ccc8', veinOpacity: 0.72, holes: true })}
      <!-- Fallen dried leaf fragment on soil -->
      <ellipse cx="38" cy="88" rx="4.2" ry="1.8" fill="#8d6e63" transform="rotate(-12 38 88)"/>
      <ellipse cx="62" cy="89" rx="3.6" ry="1.5" fill="#795548" transform="rotate(14 62 89)"/>
    `;

    return {
      id: 46,
      slug: 'monstera',
      english: "Monstera",
      nepali: "मोन्स्टेरा",
      scientific: "Monstera deliciosa",
      category: "Herb",
      icon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4c-3-2-7 0-8 4-.7 2.8.5 5 2 6.5L9 14l-2 2.5c1.5 2 3.5 3.5 5 4.5 1.5-1 3.5-2.5 5-4.5L15 14l3 .5c1.5-1.5 2.7-3.7 2-6.5-1-4-5-6-8-4z"/><path d="M12 5v15"/><path d="M5 10l4 1M19 10l-4 1"/></svg>',
      desc: "Iconic tropical climbing aroid (Monstera deliciosa), celebrated for its lush glossy heart-shaped leaves adorned with dramatic natural fenestrations, interior pinholes, and sinuous aerial roots.",
      stages: {
        sprout,
        growing,
        mature,
        withered
      }
    };
  }

  root.NEPAL_PLANTS_REGISTRY = root.NEPAL_PLANTS_REGISTRY || {};
  root.NEPAL_PLANTS_REGISTRY['monstera'] = createMonsteraDefinition();
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
