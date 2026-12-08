/**
 * Botanical Plant Definition: Vibrant Phalaenopsis Moth Orchid (रङ्गीन सुनाखरी)
 * Iridescent Tessellated Moth Orchid (Phalaenopsis × hybrida)
 */
(function (root) {
  function createVibrantPhalaenopsisDefinition() {
    const defs = `<defs>
      <linearGradient id="vpoLeaf" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#66bb6a"/>
        <stop offset="55%" stop-color="#2e7d32"/>
        <stop offset="100%" stop-color="#1b5e20"/>
      </linearGradient>
      <linearGradient id="vpoStem" x1="0" y1="1" x2="0.4" y2="0">
        <stop offset="0%" stop-color="#33691e"/>
        <stop offset="60%" stop-color="#558b2f"/>
        <stop offset="100%" stop-color="#7cb342"/>
      </linearGradient>
      <!-- Dorsal sepal: luminous emerald-green center to electric cyan-aqua tip -->
      <radialGradient id="vpoDorsalGrad" cx="50%" cy="52%" r="62%">
        <stop offset="0%" stop-color="#86efac"/>
        <stop offset="45%" stop-color="#2dd4bf"/>
        <stop offset="78%" stop-color="#06b6d4"/>
        <stop offset="100%" stop-color="#0284c7"/>
      </radialGradient>
      <!-- Lower lateral sepals: mint-emerald inner glow to cobalt-indigo tips -->
      <radialGradient id="vpoLowerGrad" cx="28%" cy="35%" r="76%">
        <stop offset="0%" stop-color="#6ee7b7"/>
        <stop offset="42%" stop-color="#22d3ee"/>
        <stop offset="78%" stop-color="#2563eb"/>
        <stop offset="100%" stop-color="#3730a3"/>
      </radialGradient>
      <!-- Lateral petals: rich magenta-rose base sweeping to violet, cyan & icy lavender rim -->
      <radialGradient id="vpoPetalGrad" cx="18%" cy="62%" r="82%">
        <stop offset="0%" stop-color="#be185d"/>
        <stop offset="32%" stop-color="#a21caf"/>
        <stop offset="64%" stop-color="#6366f1"/>
        <stop offset="86%" stop-color="#67e8f9"/>
        <stop offset="100%" stop-color="#e9d5ff"/>
      </radialGradient>
      <!-- Sculpted spade labellum (lip): deep royal indigo with magenta-violet highlights -->
      <linearGradient id="vpoLipGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#581c87"/>
        <stop offset="48%" stop-color="#312e81"/>
        <stop offset="100%" stop-color="#1e1b4b"/>
      </linearGradient>
      <!-- Lower secondary magenta-pink blossom -->
      <radialGradient id="vpoPinkBud" cx="45%" cy="40%" r="65%">
        <stop offset="0%" stop-color="#f472b6"/>
        <stop offset="60%" stop-color="#d946ef"/>
        <stop offset="100%" stop-color="#7e22ce"/>
      </radialGradient>
      <!-- Dried withered palette -->
      <linearGradient id="vpoDry" x1="0" y1="0" x2="0.5" y2="1">
        <stop offset="0%" stop-color="#8d6e63"/>
        <stop offset="60%" stop-color="#6d4c41"/>
        <stop offset="100%" stop-color="#4e342e"/>
      </linearGradient>
    </defs>`;

    function vibrantBlossom(x, y, scale, rot) {
      return `<g transform="translate(${x} ${y}) rotate(${rot || 0}) scale(${scale || 1})">
        <!-- Dorsal sepal (upright emerald-cyan tessellated blade) -->
        <path d="M0 -2 C-5.5 -8 -9.5 -20 -6.2 -30 C-3.6 -36.5 -1 -39.5 0 -41 C1 -39.5 3.6 -36.5 6.2 -30 C9.5 -20 5.5 -8 0 -2 Z" fill="url(#vpoDorsalGrad)" stroke="#1e1b4b" stroke-width="0.6"/>
        <!-- Dorsal sepal dark indigo longitudinal veins & tessellation bars -->
        <g stroke="#1e1b4b" fill="none" opacity="0.72" stroke-linecap="round">
          <path d="M0 -3 L0 -40" stroke-width="0.48"/>
          <path d="M-1.3 -4 Q-3.8 -19 -2.3 -36 M1.3 -4 Q3.8 -19 2.3 -36" stroke-width="0.45"/>
          <path d="M-2.4 -6 Q-6.4 -20 -4.3 -33 M2.4 -6 Q6.4 -20 4.3 -33" stroke-width="0.45"/>
          <path d="M-4.6 -14 L4.6 -14 M-6.4 -20 L6.4 -20 M-6.5 -26 L6.5 -26 M-5 -32 L5 -32 M-3 -36.5 L3 -36.5" stroke-width="0.34" opacity="0.75"/>
        </g>

        <!-- Lower lateral sepals (pointed emerald-cyan-blue tessellated wings) -->
        <path d="M-2 1 C-11 4 -24 14 -30 28 C-23 23 -11 20 -3 8 Z" fill="url(#vpoLowerGrad)" stroke="#1e1b4b" stroke-width="0.6"/>
        <path d="M2 1 C11 4 24 14 30 28 C23 23 11 20 3 8 Z" fill="url(#vpoLowerGrad)" stroke="#1e1b4b" stroke-width="0.6"/>
        <!-- Lower sepal tessellated net-veining -->
        <g stroke="#1e1b4b" fill="none" opacity="0.75" stroke-linecap="round">
          <path d="M-3 2 Q-15 10 -28.5 26.5 M-4 4.5 Q-15 14 -25.5 24 M-3.5 6.5 Q-13 17 -21.5 21.5" stroke-width="0.45"/>
          <path d="M-9 5.5 L-7.5 11.5 M-14 9 L-11.5 16 M-19 13 L-16 19 M-24 18 L-21 23" stroke-width="0.34"/>
          <path d="M3 2 Q15 10 28.5 26.5 M4 4.5 Q15 14 25.5 24 M3.5 6.5 Q13 17 21.5 21.5" stroke-width="0.45"/>
          <path d="M9 5.5 L7.5 11.5 M14 9 L11.5 16 M19 13 L16 19 M24 18 L21 23" stroke-width="0.34"/>
        </g>

        <!-- Broad ruffled lateral petals (magenta -> violet -> cyan -> lavender margin) -->
        <path d="M-1.5 -1 C-6 -8 -10 -17 -16 -17.5 C-22 -18 -27 -10 -31 -2 C-28 2 -20 4 -14 6.5 C-9 8 -4 5 -1.5 1 Z" fill="url(#vpoPetalGrad)" stroke="#4c1d95" stroke-width="0.55"/>
        <path d="M1.5 -1 C6 -8 10 -17 16 -17.5 C22 -18 27 -10 31 -2 C28 2 20 4 14 6.5 C9 8 4 5 1.5 1 Z" fill="url(#vpoPetalGrad)" stroke="#4c1d95" stroke-width="0.55"/>
        <!-- Petal fine radiating purple veins -->
        <g stroke="#3b0764" fill="none" opacity="0.65" stroke-linecap="round">
          <path d="M-3 -1 Q-15 -10 -28.5 -3 M-3 0 Q-14 -4 -26.5 1 M-3 1.2 Q-12 2 -20 4.5 M-4 -2.5 Q-12 -14 -17.5 -16" stroke-width="0.42"/>
          <path d="M3 -1 Q15 -10 28.5 -3 M3 0 Q14 -4 26.5 1 M3 1.2 Q12 2 20 4.5 M4 -2.5 Q12 -14 17.5 -16" stroke-width="0.42"/>
        </g>
        <!-- Icy lavender highlight along ruffled edges -->
        <path d="M-15.5 -16.8 C-21 -17.2 -26 -9.8 -29.8 -2.2" fill="none" stroke="#f3e8ff" stroke-width="0.7" opacity="0.7" stroke-linecap="round"/>
        <path d="M15.5 -16.8 C21 -17.2 26 -9.8 29.8 -2.2" fill="none" stroke="#f3e8ff" stroke-width="0.7" opacity="0.7" stroke-linecap="round"/>

        <!-- Sculpted 3-lobed deep indigo spade labellum (lip) -->
        <path d="M-4.6 3.2 C-6.8 1.5 -7.8 4.8 -7 9.5 C-9.2 14.5 -5.8 22.5 0 29 C5.8 22.5 9.2 14.5 7 9.5 C7.8 4.8 6.8 1.5 4.6 3.2 C2.8 5.2 1.4 6.5 0 6.5 C-1.4 6.5 -2.8 5.2 -4.6 3.2 Z" fill="url(#vpoLipGrad)" stroke="#c4b5fd" stroke-width="0.55"/>
        <!-- Luminous pale-lavender lip veins & central ridge -->
        <path d="M0 7 L0 27.5" stroke="#ddd6fe" stroke-width="0.65" stroke-linecap="round"/>
        <g stroke="#c4b5fd" stroke-width="0.42" fill="none" opacity="0.85" stroke-linecap="round">
          <path d="M-0.8 10 Q-4.5 13 -5.6 18 M-0.8 14 Q-4 17 -4.4 22"/>
          <path d="M0.8 10 Q4.5 13 5.6 18 M0.8 14 Q4 17 4.4 22"/>
          <path d="M-4.8 4.5 Q-6 7.5 -5.5 10.5 M4.8 4.5 Q6 7.5 5.5 10.5"/>
        </g>
        <!-- Golden-speckled callus throat -->
        <ellipse cx="0" cy="4.2" rx="2.6" ry="2.2" fill="#7e22ce"/>
        <circle cx="-1" cy="3.6" r="0.5" fill="#fde047"/>
        <circle cx="1" cy="3.6" r="0.5" fill="#fde047"/>
        <circle cx="0" cy="4.8" r="0.55" fill="#fbbf24"/>
        <circle cx="-1.3" cy="5" r="0.4" fill="#fde047"/>
        <circle cx="1.3" cy="5" r="0.4" fill="#fde047"/>
        <!-- Pearlescent lavender-white central column with magenta cap -->
        <ellipse cx="0" cy="-1.2" rx="2.7" ry="3.1" fill="#a21caf"/>
        <ellipse cx="0" cy="-0.4" rx="2.1" ry="2.2" fill="#f5f3ff" stroke="#c084fc" stroke-width="0.35"/>
        <path d="M-1.5 -2.3 Q0 -3.8 1.5 -2.3" fill="#e879f9" opacity="0.85"/>
      </g>`;
    }

    const sprout = `${defs}
      <ellipse cx="50" cy="88" rx="28" ry="4.5" fill="#4e342e" opacity="0.26"/>
      <!-- Young glossy strap leaves -->
      <path d="M50 86 C39 83 31 73 33 63 C39 65 46 73 50 83 Z" fill="url(#vpoLeaf)" stroke="#1b5e20" stroke-width="0.45"/>
      <path d="M50 86 C61 83 69 73 67 63 C61 65 54 73 50 83 Z" fill="url(#vpoLeaf)" stroke="#1b5e20" stroke-width="0.45"/>
      <path d="M47 83 Q39 74 36 66 M53 83 Q61 74 64 66" stroke="#a5d6a7" stroke-width="0.55" fill="none" opacity="0.65"/>
      <!-- Emerging slender flower stem & vibrant bud -->
      <path d="M50 85 Q48 73 51 62" stroke="url(#vpoStem)" stroke-width="2" stroke-linecap="round" fill="none"/>
      <path d="M51 62 C47 59 47 53 51 49 C55 53 55 59 51 62 Z" fill="url(#vpoPinkBud)" stroke="#4c1d95" stroke-width="0.4"/>
    `;

    const growing = `${defs}
      <ellipse cx="50" cy="89" rx="33" ry="5" fill="#4e342e" opacity="0.28"/>
      <!-- Basal rosette leaves -->
      <path d="M49 87 C33 86 21 76 23 64 C31 63 43 72 49 83 Z" fill="#1b5e20" stroke="#143d19" stroke-width="0.45"/>
      <path d="M51 87 C67 86 79 76 77 64 C69 63 57 72 51 83 Z" fill="url(#vpoLeaf)" stroke="#1b5e20" stroke-width="0.45"/>
      <path d="M50 85 C43 77 39 67 44 57 C49 61 51 73 50 84 Z" fill="url(#vpoLeaf)" stroke="#1b5e20" stroke-width="0.45"/>
      <!-- Curving green stem -->
      <path d="M50 86 Q45 71 49 56 Q52 44 50 36" stroke="url(#vpoStem)" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      <!-- Secondary lower magenta bud -->
      <path d="M48 64 Q56 67 62 71" stroke="#558b2f" stroke-width="1.4" stroke-linecap="round" fill="none"/>
      <path d="M62 71 C65 68 69 71 67 76 C63 77 60 74 62 71 Z" fill="url(#vpoPinkBud)" stroke="#4c1d95" stroke-width="0.4"/>
      <!-- Opening vibrant orchid flower -->
      ${vibrantBlossom(50, 36, 0.72, 0)}
    `;

    const mature = `${defs}
      <ellipse cx="50" cy="90" rx="38" ry="5.2" fill="#3e2723" opacity="0.3"/>

      <!-- Strap-like glossy green basal leaves -->
      <path d="M46 88 C30 88 18 79 20 67 C28 65 40 74 47 84 Z" fill="#1b5e20" stroke="#143d19" stroke-width="0.5"/>
      <path d="M52 88 C68 88 80 79 78 67 C70 65 58 74 51 84 Z" fill="url(#vpoLeaf)" stroke="#1b5e20" stroke-width="0.5"/>
      <path d="M45 86 C35 76 31 62 35 49 C40 58 45 72 48 84 Z" fill="url(#vpoLeaf)" stroke="#1b5e20" stroke-width="0.45"/>
      <path d="M36 53 Q40 68 46 82" stroke="#a5d6a7" stroke-width="0.6" fill="none" opacity="0.55"/>

      <!-- Slender sinuous arching stems (matching photo) -->
      <path d="M48 87 C45 77 42 70 46 61 C49 54 45 45 50 38" stroke="url(#vpoStem)" stroke-width="2.1" stroke-linecap="round" fill="none"/>
      <path d="M48 63 C51 70 57 74 62 79" stroke="#558b2f" stroke-width="1.5" stroke-linecap="round" fill="none"/>

      <!-- Secondary lower magenta-violet blossom curving off the stem -->
      <g transform="translate(63 80) rotate(28) scale(0.75)">
        <path d="M0 0 C-5 -5 -10 -1 -8 5 C-5 8 -1 5 0 0 Z" fill="url(#vpoPinkBud)" opacity="0.9"/>
        <path d="M0 0 C5 -5 10 -1 8 5 C5 8 1 5 0 0 Z" fill="#d946ef" opacity="0.9"/>
        <path d="M-2 1 C-3 5 0 9 2 8 C4 6 3 2 0 0 Z" fill="#7e22ce"/>
        <circle cx="0" cy="0.5" r="1.2" fill="#f5d0fe"/>
      </g>

      <!-- Hero Vibrant Iridescent Tessellated Phalaenopsis Moth Orchid -->
      ${vibrantBlossom(50, 39, 0.92, 0)}
    `;

    const withered = `${defs}
      <ellipse cx="50" cy="89" rx="34" ry="5" fill="#4e342e" opacity="0.28"/>
      <!-- Drooping dried basal leaves -->
      <path d="M48 87 C34 86 22 81 21 73 C28 72 40 78 48 84 Z" fill="url(#vpoDry)"/>
      <path d="M52 87 C66 86 78 81 79 73 C72 72 60 78 52 84 Z" fill="#5d4037"/>
      <path d="M47 84 C39 78 35 71 38 65 C43 69 47 76 49 83 Z" fill="#795548"/>
      <!-- Bent dried flower stem -->
      <path d="M49 86 Q44 68 50 51 Q54 41 61 38" stroke="#5d4037" stroke-width="2" stroke-linecap="round" fill="none"/>
      <!-- Wilted faded star-shaped orchid husk -->
      <g transform="translate(61 40) rotate(28) scale(0.75)" opacity="0.88">
        <path d="M0 -2 C-4 -8 -5 -18 0 -22 C5 -18 4 -8 0 -2 Z" fill="#6d4c41"/>
        <path d="M-1 0 C-8 -2 -16 3 -18 9 C-11 9 -5 5 -1 2 Z" fill="#5d4037"/>
        <path d="M1 0 C8 -2 16 3 18 9 C11 9 5 5 1 2 Z" fill="#5d4037"/>
        <path d="M-2 2 C-6 8 -6 16 0 19 C6 16 6 8 2 2 Z" fill="#4e342e"/>
      </g>
      <!-- Fallen dried petals -->
      <ellipse cx="38" cy="88" rx="3.4" ry="1.3" fill="#6d4c41" transform="rotate(-12 38 88)"/>
      <ellipse cx="64" cy="88" rx="3.2" ry="1.3" fill="#5d4037" transform="rotate(14 64 88)"/>
    `;

    return {
      id: 48,
      slug: 'vibrant-phalaenopsis-orchid',
      english: "Vibrant Phalaenopsis Moth Orchid",
      nepali: "रङ्गीन सुनाखरी",
      scientific: "Phalaenopsis × hybrida",
      category: "Flower",
      icon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10c-2-3-2.5-6.5 0-8.5 2.5 2 2 5.5 0 8.5z"/><path d="M10.5 11C7 7.5 3.5 8 2.5 12c3 .8 6 0 8-1z"/><path d="M13.5 11c3.5-3.5 7-3 8 1-3 .8-6 0-8-1z"/><path d="M10.5 13c-3.5 1-6.5 4-7.5 7 3-1 6-3 7.5-7z"/><path d="M13.5 13c3.5 1 6.5 4 7.5 7-3-1-6-3-7.5-7z"/><path d="M12 13.5c-2.5 2-2.5 6 0 8.5 2.5-2.5 2.5-6.5 0-8.5z" fill="currentColor"/></svg>',
      desc: "Iridescent tessellated Phalaenopsis moth orchid displaying emerald-and-cyan net-veined sepals, ruffled magenta-to-lavender lateral petals, and a sculpted deep indigo spade lip.",
      stages: {
        sprout,
        growing,
        mature,
        withered
      }
    };
  }

  root.NEPAL_PLANTS_REGISTRY = root.NEPAL_PLANTS_REGISTRY || {};
  root.NEPAL_PLANTS_REGISTRY['vibrant-phalaenopsis-orchid'] = createVibrantPhalaenopsisDefinition();
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
