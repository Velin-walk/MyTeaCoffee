/**
 * Botanical Plant Definition: Rhododendron (लालीगुराँस)
 * National flower of Nepal (Rhododendron arboreum)
 */
(function (root) {
  function createRhododendronDefinition() {
    const defs = `<defs>
      <linearGradient id="rhoLeaf" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#388e3c"/>
        <stop offset="50%" stop-color="#1b5e20"/>
        <stop offset="100%" stop-color="#0f3d14"/>
      </linearGradient>
      <linearGradient id="rhoLeafDark" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#2e7d32"/>
        <stop offset="100%" stop-color="#0c2e10"/>
      </linearGradient>
      <radialGradient id="rhoPetal" cx="50%" cy="60%" r="65%">
        <stop offset="0%" stop-color="#880e4f"/>
        <stop offset="32%" stop-color="#c62828"/>
        <stop offset="72%" stop-color="#e53935"/>
        <stop offset="100%" stop-color="#ff5252"/>
      </radialGradient>
      <radialGradient id="rhoPetalBright" cx="50%" cy="62%" r="68%">
        <stop offset="0%" stop-color="#991b1b"/>
        <stop offset="28%" stop-color="#dc2626"/>
        <stop offset="74%" stop-color="#ef4444"/>
        <stop offset="100%" stop-color="#f87171"/>
      </radialGradient>
      <radialGradient id="rhoPetalDeep" cx="50%" cy="55%" r="65%">
        <stop offset="0%" stop-color="#6b0f1a"/>
        <stop offset="45%" stop-color="#b71c1c"/>
        <stop offset="100%" stop-color="#d32f2f"/>
      </radialGradient>
      <linearGradient id="rhoDry" x1="0" y1="0" x2="0.5" y2="1">
        <stop offset="0%" stop-color="#8d6e63"/>
        <stop offset="60%" stop-color="#6d4c41"/>
        <stop offset="100%" stop-color="#4e342e"/>
      </linearGradient>
    </defs>`;

    function lanceLeaf(x, y, rot, sx, sy, dark) {
      const fill = dark ? 'url(#rhoLeafDark)' : 'url(#rhoLeaf)';
      return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sx} ${sy})">
        <path d="M0 0 C-7 8 -9 24 -4 38 C-1.8 43 0 46 0 46 C0 46 1.8 43 4 38 C9 24 7 8 0 0 Z" fill="${fill}" stroke="#0a290d" stroke-width="0.5"/>
        <!-- Glossy central midrib & subtle lateral veins -->
        <path d="M0 2 L0 44" stroke="#81c784" stroke-width="0.85" stroke-linecap="round" opacity="0.62"/>
        <path d="M-0.4 4 L-0.4 41" stroke="#0b2e0f" stroke-width="0.6" stroke-linecap="round" opacity="0.45"/>
        <g stroke="#a5d6a7" stroke-width="0.38" fill="none" opacity="0.38" stroke-linecap="round">
          <path d="M0 10 Q-4 13 -5.5 17 M0 10 Q4 13 5.5 17"/>
          <path d="M0 19 Q-4.5 22 -5.5 26 M0 19 Q4.5 22 5.5 26"/>
          <path d="M0 28 Q-3.5 31 -4 34 M0 28 Q3.5 31 4 34"/>
        </g>
      </g>`;
    }

    // 5-lobed ruffled bell/funnel Rhododendron blossom with deep throat & arching stamens
    function rhoBlossom(x, y, rot, scale, deep, showStamens) {
      const petalFill = deep ? 'url(#rhoPetalDeep)' : 'url(#rhoPetalBright)';
      const stamensMarkup = showStamens ? `
        <!-- Arching crimson-pink stamen filaments & tipped anthers -->
        <g stroke="#fca5a5" stroke-width="0.52" fill="none" stroke-linecap="round">
          <path d="M-1 2 Q-6 -4 -8 -10"/>
          <path d="M-0.5 2 Q-3 -5 -4 -12"/>
          <path d="M0 2 Q0 -6 0 -13"/>
          <path d="M0.5 2 Q3 -5 4.5 -11.5"/>
          <path d="M1 2 Q6 -4 8 -9.5"/>
          <path d="M-0.8 2.5 Q-4 -2 -6 -7"/>
          <path d="M0.8 2.5 Q4 -2 6 -7.5"/>
        </g>
        <g>
          <ellipse cx="-8" cy="-10.2" rx="0.9" ry="0.6" fill="#fef08a" stroke="#7f1d1d" stroke-width="0.35" transform="rotate(-25 -8 -10.2)"/>
          <ellipse cx="-4" cy="-12.2" rx="0.9" ry="0.6" fill="#fde047" stroke="#7f1d1d" stroke-width="0.35" transform="rotate(-10 -4 -12.2)"/>
          <ellipse cx="0" cy="-13.2" rx="0.95" ry="0.65" fill="#fef08a" stroke="#7f1d1d" stroke-width="0.35"/>
          <ellipse cx="4.5" cy="-11.7" rx="0.9" ry="0.6" fill="#fde047" stroke="#7f1d1d" stroke-width="0.35" transform="rotate(15 4.5 -11.7)"/>
          <ellipse cx="8" cy="-9.7" rx="0.9" ry="0.6" fill="#fef08a" stroke="#7f1d1d" stroke-width="0.35" transform="rotate(28 8 -9.7)"/>
          <ellipse cx="-6" cy="-7.2" rx="0.8" ry="0.55" fill="#450a0a"/>
          <ellipse cx="6" cy="-7.7" rx="0.8" ry="0.55" fill="#450a0a"/>
        </g>
      ` : '';

      return `<g transform="translate(${x} ${y}) rotate(${rot || 0}) scale(${scale || 1})">
        <!-- 5 overlapping ruffled scalloped lobes -->
        <path d="M0 -3 C-7 -9 -8 -19 -2 -21 C0 -21.5 1 -20 2 -21 C8 -19 7 -9 0 -3 Z" fill="${petalFill}" stroke="#991b1b" stroke-width="0.5"/>
        <path d="M-2 -1 C-10 -8 -20 -6 -20 1 C-20 4 -18 5 -18.5 7 C-16 11 -7 8 -2 2 Z" fill="${petalFill}" stroke="#991b1b" stroke-width="0.5"/>
        <path d="M2 -1 C10 -8 20 -6 20 1 C20 4 18 5 18.5 7 C16 11 7 8 2 2 Z" fill="${petalFill}" stroke="#991b1b" stroke-width="0.5"/>
        <path d="M-1 2 C-9 5 -16 12 -12 18 C-10 20 -7 19 -5 20 C-1 20 1 11 0 3 Z" fill="${petalFill}" stroke="#991b1b" stroke-width="0.5"/>
        <path d="M1 2 C9 5 16 12 12 18 C10 20 7 19 5 20 C1 20 -1 11 0 3 Z" fill="${petalFill}" stroke="#991b1b" stroke-width="0.5"/>
        <!-- Soft ruffled outer edge highlights -->
        <path d="M-5.5 -17 C-3 -20 3 -20 5.5 -17 M-17.5 -2.5 C-19.5 1 -18.5 5 -16 7.5 M17.5 -2.5 C19.5 1 18.5 5 16 7.5" fill="none" stroke="#fca5a5" stroke-width="0.65" opacity="0.55" stroke-linecap="round"/>
        <!-- Deep crimson-maroon funnel throat & subtle petal folds -->
        <ellipse cx="0" cy="1.5" rx="6.8" ry="5.5" fill="#991b1b" opacity="0.85"/>
        <ellipse cx="0" cy="2.6" rx="4.2" ry="3.4" fill="#6b0f1a"/>
        <!-- Characteristic Rhododendron arboreum dark nectar speckles inside upper throat -->
        <g fill="#450a0a" opacity="0.65">
          <circle cx="-2.2" cy="-3.5" r="0.55"/>
          <circle cx="0" cy="-4.6" r="0.6"/>
          <circle cx="2.2" cy="-3.5" r="0.55"/>
          <circle cx="-1.1" cy="-2.2" r="0.5"/>
          <circle cx="1.1" cy="-2.2" r="0.5"/>
        </g>
        ${stamensMarkup}
      </g>`;
    }

    const sprout = `${defs}
      <ellipse cx="50" cy="88" rx="30" ry="5" fill="#3e2723" opacity="0.32"/>
      <!-- Young woody-green stem -->
      <path d="M50 88 Q49 74 50 61" stroke="#4e342e" stroke-width="3" stroke-linecap="round" fill="none"/>
      <!-- Pointed dark-green leathery lanceolate leaves -->
      ${lanceLeaf(48, 66, 62, 0.72, 0.72, false)}
      ${lanceLeaf(52, 66, -62, 0.72, 0.72, true)}
      ${lanceLeaf(49, 69, 28, 0.62, 0.62, true)}
      <!-- Swelling scarlet-crimson terminal bud -->
      <path d="M50 63 C44 57 44 47 50 42 C56 47 56 57 50 63 Z" fill="url(#rhoPetalBright)" stroke="#991b1b" stroke-width="0.5"/>
      <path d="M47.5 58 C46.5 52 48 47 50 44 C52 47 53.5 52 52.5 58 Z" fill="#ef4444" opacity="0.8"/>
    `;

    const growing = `${defs}
      <ellipse cx="50" cy="89" rx="35" ry="5.5" fill="#3e2723" opacity="0.34"/>
      <path d="M50 89 Q49 74 50 58" stroke="#4e342e" stroke-width="3.2" stroke-linecap="round" fill="none"/>
      <!-- Radiating pointed dark-green foliage rosette -->
      ${lanceLeaf(44, 56, 56, 0.85, 0.85, true)}
      ${lanceLeaf(47, 58, 22, 0.82, 0.82, false)}
      ${lanceLeaf(53, 58, -22, 0.82, 0.82, true)}
      ${lanceLeaf(56, 56, -56, 0.85, 0.85, false)}
      <!-- Flanking crimson flower buds -->
      <g transform="translate(39 46) rotate(-28)">
        <path d="M0 0 C-5 -5 -5 -13 0 -17 C5 -13 5 -5 0 0 Z" fill="url(#rhoPetalDeep)" stroke="#7f1d1d" stroke-width="0.5"/>
      </g>
      <g transform="translate(61 46) rotate(28)">
        <path d="M0 0 C-5 -5 -5 -13 0 -17 C5 -13 5 -5 0 0 Z" fill="url(#rhoPetalDeep)" stroke="#7f1d1d" stroke-width="0.5"/>
      </g>
      <!-- Central opening crimson Rhododendron blossom -->
      ${rhoBlossom(50, 44, 0, 0.92, false, true)}
    `;

    const mature = `${defs}
      <ellipse cx="50" cy="90" rx="40" ry="5.8" fill="#271815" opacity="0.32"/>

      <!-- ================= RADIATING GLOSSY LANCEOLATE LEAVES (matching photo & vector ref) ================= -->
      ${lanceLeaf(36, 51, 58, 0.96, 0.96, true)}
      ${lanceLeaf(64, 51, -56, 0.96, 0.96, false)}
      ${lanceLeaf(43, 56, 22, 0.98, 0.98, false)}
      ${lanceLeaf(55, 56, -24, 0.98, 0.98, true)}
      ${lanceLeaf(66, 42, -88, 0.72, 0.78, true)}

      <!-- ================= LUSH RHODODENDRON FLOWER TRUSS (गुराँसको थुङ्गा) ================= -->
      <!-- Back-left upper blossom -->
      ${rhoBlossom(33, 35, -26, 0.84, true, false)}
      <!-- Back-right upper blossom -->
      ${rhoBlossom(67, 36, 32, 0.86, true, true)}
      <!-- Lower-right blossom -->
      ${rhoBlossom(70, 50, 52, 0.82, true, true)}
      <!-- Top-center grand blossom -->
      ${rhoBlossom(49, 28, -4, 0.96, false, true)}
      <!-- Front-left hero blossom -->
      ${rhoBlossom(32, 49, -18, 0.92, false, true)}
      <!-- Front-center hero blossom -->
      ${rhoBlossom(51, 49, 8, 1.0, false, true)}
    `;

    const withered = `${defs}
      <ellipse cx="50" cy="89" rx="36" ry="5.5" fill="#4e342e" opacity="0.32"/>
      <!-- Drooping dried lanceolate leaves -->
      ${lanceLeaf(38, 56, 54, 0.85, 0.82, true)}
      ${lanceLeaf(62, 56, -54, 0.85, 0.82, true)}
      ${lanceLeaf(45, 60, 20, 0.86, 0.84, true)}
      ${lanceLeaf(55, 60, -22, 0.86, 0.84, true)}
      <g opacity="0.65">
        <path d="M50 88 Q49 74 50 58" stroke="#5d4037" stroke-width="2.6" stroke-linecap="round" fill="none"/>
      </g>
      <!-- Brownish-sepia overlay on dried leaves -->
      <path d="M38 56 C27 61 17 70 15 80 C24 79 34 71 39 58 Z" fill="url(#rhoDry)" opacity="0.82"/>
      <path d="M62 56 C73 61 83 70 85 80 C76 79 66 71 61 58 Z" fill="#5d4037" opacity="0.82"/>
      <path d="M45 60 C39 69 36 80 39 89 C45 84 48 72 47 60 Z" fill="#6d4c41" opacity="0.82"/>
      <path d="M55 60 C61 69 64 80 61 89 C55 84 52 72 53 60 Z" fill="#5d4037" opacity="0.82"/>
      <!-- Wilted faded crimson-brown flower cluster -->
      <g transform="translate(50 47) rotate(12) scale(0.88)" opacity="0.9">
        <path d="M0 -4 C-8 -10 -9 -18 -2 -19 C3 -18 6 -11 0 -4 Z" fill="#7f1d1d"/>
        <path d="M-2 -1 C-11 -6 -19 -2 -16 5 C-12 8 -6 6 -2 2 Z" fill="#6d4c41"/>
        <path d="M2 -1 C11 -6 19 -2 16 5 C12 8 6 6 2 2 Z" fill="#5d4037"/>
        <path d="M-3 2 C-10 6 -12 14 -6 17 C-1 16 1 9 0 3 Z" fill="#795548"/>
        <path d="M3 2 C10 6 12 14 6 17 C1 16 -1 9 0 3 Z" fill="#4e342e"/>
        <ellipse cx="0" cy="2" rx="4" ry="3" fill="#3e2723"/>
      </g>
      <!-- Fallen petals on ground -->
      <ellipse cx="32" cy="88" rx="4.2" ry="1.6" fill="#991b1b" opacity="0.7" transform="rotate(-10 32 88)"/>
      <ellipse cx="64" cy="88" rx="3.8" ry="1.5" fill="#7f1d1d" opacity="0.65" transform="rotate(14 64 88)"/>
      <ellipse cx="48" cy="89" rx="3.2" ry="1.2" fill="#6d4c41"/>
    `;

    return {
      id: 4,
      slug: 'rhododendron',
      english: "Rhododendron",
      nepali: "लालीगुराँस",
      scientific: "Rhododendron arboreum",
      category: "Flower",
      icon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 11c-2.5-1.5-3-5 0-6.5 3 1.5 2.5 5 0 6.5z" fill="#e53935" stroke="#991b1b"/><path d="M10.5 11.5C7 9.5 4 11 4.5 14c2.5 1 5 0 6-2.5z" fill="#ef4444" stroke="#991b1b"/><path d="M13.5 11.5c3.5-2 6.5-.5 6 2.5-2.5 1-5 0-6-2.5z" fill="#ef4444" stroke="#991b1b"/><path d="M11 12.5c-2.5 2-2 5.5 1 6 1.5-1.5 1-4-1-6z" fill="#d32f2f" stroke="#991b1b"/><path d="M13 12.5c2.5 2 2 5.5-1 6-1.5-1.5-1-4 1-6z" fill="#d32f2f" stroke="#991b1b"/><circle cx="12" cy="11.5" r="1.2" fill="#fde047" stroke="none"/><path d="M10 15.5c-2.5 1.5-4.5 3.5-5 6M14 15.5c2.5 1.5 4.5 3.5 5 6" stroke="#1b5e20" stroke-width="1.8"/></svg>',
      desc: "National flower of Nepal, famed for its lush crimson-scarlet trusses of ruffled bell-shaped blossoms crowned with delicate stamens and framed by glossy dark-green lanceolate leaves.",
      stages: {
        sprout,
        growing,
        mature,
        withered
      }
    };
  }

  root.NEPAL_PLANTS_REGISTRY = root.NEPAL_PLANTS_REGISTRY || {};
  root.NEPAL_PLANTS_REGISTRY['rhododendron'] = createRhododendronDefinition();
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
