/**
 * Botanical Plant Definition: Black Hellebore (कालो हेलेबोर)
 * Double-flowered Helleborus niger
 */
(function (root) {
  function createBlackHelleboreDefinition() {
    const defs = `<defs>
      <linearGradient id="bhLeaf" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#4d7c43"/>
        <stop offset="55%" stop-color="#2c5429"/>
        <stop offset="100%" stop-color="#173317"/>
      </linearGradient>
      <linearGradient id="bhLeafRedEdge" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#6b7f3e"/>
        <stop offset="65%" stop-color="#3b5e2e"/>
        <stop offset="100%" stop-color="#4a2025"/>
      </linearGradient>
      <linearGradient id="bhStem" x1="0" y1="1" x2="0.3" y2="0">
        <stop offset="0%" stop-color="#2a1d21"/>
        <stop offset="55%" stop-color="#4a3035"/>
        <stop offset="100%" stop-color="#3b5228"/>
      </linearGradient>
      <radialGradient id="bhPetalOuter" cx="46%" cy="40%" r="68%">
        <stop offset="0%" stop-color="#0b1017"/>
        <stop offset="52%" stop-color="#151e2b"/>
        <stop offset="86%" stop-color="#243244"/>
        <stop offset="100%" stop-color="#334155"/>
      </radialGradient>
      <radialGradient id="bhPetalInner" cx="44%" cy="38%" r="68%">
        <stop offset="0%" stop-color="#090d14"/>
        <stop offset="55%" stop-color="#182230"/>
        <stop offset="90%" stop-color="#28374a"/>
        <stop offset="100%" stop-color="#3b4c63"/>
      </radialGradient>
      <radialGradient id="bhCoreGlow" cx="50%" cy="50%" r="55%">
        <stop offset="0%" stop-color="#4c0519"/>
        <stop offset="55%" stop-color="#3f6212"/>
        <stop offset="100%" stop-color="#0f172a" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="bhBud" cx="38%" cy="34%" r="68%">
        <stop offset="0%" stop-color="#293548"/>
        <stop offset="60%" stop-color="#111827"/>
        <stop offset="100%" stop-color="#05080f"/>
      </radialGradient>
      <linearGradient id="bhDry" x1="0" y1="0" x2="0.5" y2="1">
        <stop offset="0%" stop-color="#7c6652"/>
        <stop offset="60%" stop-color="#5d4037"/>
        <stop offset="100%" stop-color="#3e2723"/>
      </linearGradient>
    </defs>`;

    function helleboreLeaf(x, y, rot, sx, sy, reddish) {
      const fill = reddish ? 'url(#bhLeafRedEdge)' : 'url(#bhLeaf)';
      return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sx} ${sy})">
        <path d="M0 0 C-5 -6 -8 -16 -3 -24 C-1 -27 0 -29 0 -30 C0 -29 1 -27 3 -24 C8 -16 5 -6 0 0 Z" fill="${fill}" stroke="#1a2e16" stroke-width="0.45"/>
        <path d="M0 -1 L0 -28" stroke="#7f1d1d" stroke-width="0.45" opacity="0.65" fill="none"/>
        <path d="M0 -8 L-3.8 -13 M0 -14 L-4.5 -19 M0 -8 L3.8 -13 M0 -14 L4.5 -19" stroke="#7f1d1d" stroke-width="0.32" opacity="0.55" fill="none"/>
      </g>`;
    }

    function blackHelleboreBlossom(x, y, scale, rot) {
      const outerAngles = [0, 51, 103, 154, 206, 257, 309];
      const midAngles = [24, 76, 128, 180, 232, 284, 336];
      const innerAngles = [8, 68, 128, 188, 248, 308];

      const outerPetals = outerAngles.map((a) => `
        <g transform="rotate(${a})">
          <path d="M0 -2 C-9 -6 -13.5 -19 -6.5 -24.5 C-2 -27.5 2 -27.5 6.5 -24.5 C13.5 -19 9 -6 0 -2 Z" fill="url(#bhPetalOuter)" stroke="#3b4d63" stroke-width="0.45"/>
          <path d="M-4.5 -21.5 Q0 -25 4.5 -21.5" fill="none" stroke="#475569" stroke-width="0.45" opacity="0.55" stroke-linecap="round"/>
        </g>`).join('');

      const midPetals = midAngles.map((a) => `
        <g transform="rotate(${a})">
          <path d="M0 -2 C-7.5 -5.5 -11.2 -16 -5.2 -20.5 C-1.5 -23 1.5 -23 5.2 -20.5 C11.2 -16 7.5 -5.5 0 -2 Z" fill="url(#bhPetalInner)" stroke="#334155" stroke-width="0.4"/>
          <path d="M-3.5 -17.8 Q0 -20.5 3.5 -17.8" fill="none" stroke="#64748b" stroke-width="0.38" opacity="0.5" stroke-linecap="round"/>
        </g>`).join('');

      const innerPetals = innerAngles.map((a) => `
        <g transform="rotate(${a})">
          <path d="M0 -1.5 C-5.8 -4.5 -8.5 -12.5 -4 -16 C-1.2 -17.8 1.2 -17.8 4 -16 C8.5 -12.5 5.8 -4.5 0 -1.5 Z" fill="url(#bhPetalOuter)" stroke="#475569" stroke-width="0.35"/>
        </g>`).join('');

      // Radiant starburst of lime-chartreuse filaments tipped with creamy-yellow anthers
      const outerStamens = [];
      for (let i = 0; i < 16; i++) {
        const ang = i * 22.5 + (i % 2 === 0 ? 4 : -3);
        const len = 8.4 + (i % 3) * 1.1;
        outerStamens.push(`
          <g transform="rotate(${ang})">
            <line x1="0" y1="-2.2" x2="0" y2="${(-len).toFixed(1)}" stroke="#a3e635" stroke-width="0.72" stroke-linecap="round"/>
            <ellipse cx="0" cy="${(-len - 0.5).toFixed(1)}" rx="0.95" ry="1.45" fill="#fef9c3" stroke="#eab308" stroke-width="0.22"/>
          </g>`);
      }

      const innerStamens = [];
      for (let i = 0; i < 12; i++) {
        const ang = i * 30 + 11;
        const len = 4.6 + (i % 2) * 1.1;
        innerStamens.push(`
          <g transform="rotate(${ang})">
            <line x1="0" y1="-1.4" x2="0" y2="${(-len).toFixed(1)}" stroke="#84cc16" stroke-width="0.6" stroke-linecap="round"/>
            <circle cx="0" cy="${(-len - 0.3).toFixed(1)}" r="0.88" fill="#fef08a"/>
          </g>`);
      }

      return `<g transform="translate(${x} ${y}) rotate(${rot || 0}) scale(${scale || 1})">
        ${outerPetals}
        ${midPetals}
        ${innerPetals}
        <circle cx="0" cy="0" r="8.2" fill="url(#bhCoreGlow)"/>
        ${outerStamens.join('')}
        ${innerStamens.join('')}
        <!-- Dense golden-cream central anther cushion & dark burgundy pistils -->
        <circle cx="0" cy="0" r="3.4" fill="#fde047" opacity="0.9"/>
        <circle cx="-1.5" cy="-1.1" r="0.85" fill="#fef9c3"/>
        <circle cx="1.6" cy="-0.8" r="0.85" fill="#fef9c3"/>
        <circle cx="-0.9" cy="1.7" r="0.85" fill="#fef9c3"/>
        <circle cx="1.2" cy="1.5" r="0.85" fill="#fef9c3"/>
        <circle cx="0" cy="-2.1" r="0.85" fill="#fef9c3"/>
        <path d="M-0.5 0.4 Q-1.8 -1.8 -2.5 -3.1 M0.3 0.2 Q1.7 -1.6 2.3 -2.9 M0 0.6 Q0.4 2.4 0.1 3.4" stroke="#4c0519" stroke-width="0.72" stroke-linecap="round" fill="none"/>
      </g>`;
    }

    const sprout = `${defs}
      <ellipse cx="50" cy="88" rx="26" ry="4.5" fill="#3e2723" opacity="0.28"/>
      ${helleboreLeaf(49, 86, -38, 0.72, 0.72, true)}
      ${helleboreLeaf(51, 86, 36, 0.74, 0.74, false)}
      ${helleboreLeaf(49, 84, -12, 0.62, 0.65, true)}
      <path d="M50 85 Q49 71 52 59" stroke="url(#bhStem)" stroke-width="2.1" stroke-linecap="round" fill="none"/>
      <!-- Nodding dark charcoal bud -->
      <g transform="translate(52 59) rotate(18)">
        <path d="M0 0 C-4 -2 -4.5 -8.5 0 -11 C4.5 -8.5 4 -2 0 0 Z" fill="url(#bhBud)" stroke="#475569" stroke-width="0.4"/>
      </g>
    `;

    const growing = `${defs}
      <ellipse cx="50" cy="89" rx="33" ry="5" fill="#3e2723" opacity="0.3"/>
      ${helleboreLeaf(46, 86, -54, 0.92, 0.9, true)}
      ${helleboreLeaf(48, 86, -24, 0.98, 0.95, false)}
      ${helleboreLeaf(52, 86, 26, 0.98, 0.95, true)}
      ${helleboreLeaf(54, 86, 56, 0.9, 0.88, false)}
      <path d="M50 85 Q48 64 51 45" stroke="url(#bhStem)" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <path d="M49 62 Q61 55 67 48" stroke="#4a3035" stroke-width="1.6" stroke-linecap="round" fill="none"/>
      <g transform="translate(67 48) rotate(32) scale(0.85)">
        <path d="M0 0 C-4 -2 -4.5 -8.5 0 -11 C4.5 -8.5 4 -2 0 0 Z" fill="url(#bhBud)" stroke="#475569" stroke-width="0.4"/>
      </g>
      ${blackHelleboreBlossom(51, 44, 0.72, -6)}
    `;

    const mature = `${defs}
      <ellipse cx="50" cy="90" rx="37" ry="5.2" fill="#3e2723" opacity="0.32"/>

      <!-- Palmate burgundy-veined dark green hellebore foliage framing the flower -->
      ${helleboreLeaf(44, 85, -62, 1.05, 1.02, true)}
      ${helleboreLeaf(47, 84, -32, 1.15, 1.1, false)}
      ${helleboreLeaf(53, 84, 30, 1.15, 1.1, true)}
      ${helleboreLeaf(56, 85, 62, 1.05, 1.02, false)}
      ${helleboreLeaf(64, 48, 32, 0.96, 0.92, true)}
      ${helleboreLeaf(35, 50, -35, 0.92, 0.9, true)}

      <!-- Sturdy purplish-olive stems -->
      <path d="M49 86 Q47 68 50 47" stroke="url(#bhStem)" stroke-width="2.8" stroke-linecap="round" fill="none"/>
      <path d="M49 67 Q63 61 71 54" stroke="#4a3035" stroke-width="1.8" stroke-linecap="round" fill="none"/>

      <!-- Secondary side bud peeking out -->
      <g transform="translate(71 54) rotate(38)">
        <path d="M0 0 C-4.8 -2.5 -5.4 -9.5 0 -12.5 C5.4 -9.5 4.8 -2.5 0 0 Z" fill="url(#bhBud)" stroke="#475569" stroke-width="0.4"/>
      </g>

      <!-- Hero Double-Flowered Black Hellebore Blossom -->
      ${blackHelleboreBlossom(50, 44, 1.14, 0)}
    `;

    const withered = `${defs}
      <ellipse cx="50" cy="89" rx="34" ry="5" fill="#3e2723" opacity="0.3"/>
      <path d="M48 86 C36 84 26 78 24 71 C31 71 41 77 48 83 Z" fill="url(#bhDry)"/>
      <path d="M52 86 C64 84 74 78 76 71 C69 71 59 77 52 83 Z" fill="#5d4037"/>
      <path d="M49 85 Q46 66 52 50 Q58 41 66 43" stroke="#5d4037" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      <!-- Drooping wilted dark charcoal flower head -->
      <g transform="translate(65 46) rotate(42) scale(0.76)" opacity="0.9">
        <path d="M0 0 C-7 -4 -9 -14 -4 -17 C0 -19 4 -17 4 -17 C9 -14 7 -4 0 0 Z" fill="#1f2937" stroke="#4b5563" stroke-width="0.4"/>
        <path d="M-2 -1 C-8 -2 -12 -9 -7 -13 C-3 -14 0 -10 0 -1 Z" fill="#374151"/>
        <path d="M2 -1 C8 -2 12 -9 7 -13 C3 -14 0 -10 0 -1 Z" fill="#111827"/>
        <circle cx="0" cy="-6" r="2.2" fill="#a8a29e" opacity="0.75"/>
      </g>
      <!-- Fallen dark petals -->
      <ellipse cx="38" cy="88" rx="3.8" ry="1.6" fill="#1f2937" transform="rotate(-10 38 88)"/>
      <ellipse cx="62" cy="88" rx="3.5" ry="1.4" fill="#374151" transform="rotate(14 62 88)"/>
    `;

    return {
      id: 49,
      slug: 'black-hellebore',
      english: "Black Hellebore",
      nepali: "कालो हेलेबोर",
      scientific: "Helleborus niger",
      category: "Flower",
      icon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M12 9.5C10 6 10.5 3.5 12 3c1.5.5 2 3 0 6.5z"/><path d="M14.2 10.6C17 7.5 19.8 8 20.5 9.8c-.7 1.6-3.2 2.2-6.3.8z"/><path d="M13.8 13.6c3 1.4 4.5 3.8 3.2 5.4-1.6.5-3.4-1.3-3.2-5.4z"/><path d="M10.2 13.6c.2 4.1-1.6 5.9-3.2 5.4-1.3-1.6.2-4 3.2-5.4z"/><path d="M9.8 10.6c-3.1 1.4-5.6.8-6.3-.8C4.2 8 7 7.5 9.8 10.6z"/></svg>',
      desc: "Double-flowered Black Hellebore (Helleborus niger) showcasing layered velvety obsidian-black petals, burgundy-veined serrated leaves, and a luminous starburst of creamy-yellow stamens on lime filaments.",
      stages: {
        sprout,
        growing,
        mature,
        withered
      }
    };
  }

  root.NEPAL_PLANTS_REGISTRY = root.NEPAL_PLANTS_REGISTRY || {};
  root.NEPAL_PLANTS_REGISTRY['black-hellebore'] = createBlackHelleboreDefinition();
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
