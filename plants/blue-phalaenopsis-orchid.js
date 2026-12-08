/**
 * Botanical Plant Definition: Blue Phalaenopsis Orchid (नीलो सुनाखरी)
 * Blue Moth Orchid (Phalaenopsis aphrodite)
 */
(function (root) {
  function createBluePhalaenopsisDefinition() {
    const defs = `<defs>
      <linearGradient id="bpoLeaf" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#4caf50"/>
        <stop offset="50%" stop-color="#2e7d32"/>
        <stop offset="100%" stop-color="#1b5e20"/>
      </linearGradient>
      <linearGradient id="bpoLeafDark" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#2e7d32"/>
        <stop offset="100%" stop-color="#143d19"/>
      </linearGradient>
      <linearGradient id="bpoStem" x1="0" y1="1" x2="0.4" y2="0">
        <stop offset="0%" stop-color="#1b3a1a"/>
        <stop offset="60%" stop-color="#2e5926"/>
        <stop offset="100%" stop-color="#3b6e2f"/>
      </linearGradient>
      <radialGradient id="bpoPetal" cx="42%" cy="38%" r="68%">
        <stop offset="0%" stop-color="#002b80"/>
        <stop offset="32%" stop-color="#0055ee"/>
        <stop offset="76%" stop-color="#1d7afc"/>
        <stop offset="100%" stop-color="#7dd3fc"/>
      </radialGradient>
      <radialGradient id="bpoPetalBright" cx="35%" cy="40%" r="70%">
        <stop offset="0%" stop-color="#0039a6"/>
        <stop offset="40%" stop-color="#0268ff"/>
        <stop offset="82%" stop-color="#38a3ff"/>
        <stop offset="100%" stop-color="#bae6fd"/>
      </radialGradient>
      <radialGradient id="bpoSepal" cx="50%" cy="55%" r="65%">
        <stop offset="0%" stop-color="#002266"/>
        <stop offset="55%" stop-color="#0044cc"/>
        <stop offset="100%" stop-color="#3b82f6"/>
      </radialGradient>
      <radialGradient id="bpoLip" cx="50%" cy="35%" r="70%">
        <stop offset="0%" stop-color="#38bdf8"/>
        <stop offset="35%" stop-color="#003cb3"/>
        <stop offset="100%" stop-color="#020e38"/>
      </radialGradient>
      <radialGradient id="bpoBud" cx="38%" cy="32%" r="70%">
        <stop offset="0%" stop-color="#1d6fe8"/>
        <stop offset="45%" stop-color="#0a2463"/>
        <stop offset="100%" stop-color="#030b24"/>
      </radialGradient>
      <radialGradient id="bpoBudTeal" cx="38%" cy="32%" r="70%">
        <stop offset="0%" stop-color="#2dd4bf"/>
        <stop offset="50%" stop-color="#0f3d5e"/>
        <stop offset="100%" stop-color="#030b24"/>
      </radialGradient>
      <linearGradient id="bpoDry" x1="0" y1="0" x2="0.5" y2="1">
        <stop offset="0%" stop-color="#8d6e63"/>
        <stop offset="60%" stop-color="#6d4c41"/>
        <stop offset="100%" stop-color="#4e342e"/>
      </linearGradient>
    </defs>`;

    function orchidBlossom(x, y, rot, scale, bright) {
      const petalFill = bright ? 'url(#bpoPetalBright)' : 'url(#bpoPetal)';
      return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">
        <!-- Dorsal sepal (top) -->
        <path d="M0 0 C-3.2 -4 -3.6 -10.5 0 -12.5 C3.6 -10.5 3.2 -4 0 0 Z" fill="url(#bpoSepal)" stroke="#001f66" stroke-width="0.35"/>
        <!-- Lower lateral sepals -->
        <path d="M-1 1 C-5.5 3.5 -8 8.5 -5 11.5 C-2 11 0 6.5 -0.2 1.5 Z" fill="url(#bpoSepal)" stroke="#001f66" stroke-width="0.35"/>
        <path d="M1 1 C5.5 3.5 8 8.5 5 11.5 C2 11 0 6.5 0.2 1.5 Z" fill="url(#bpoSepal)" stroke="#001f66" stroke-width="0.35"/>
        <!-- Broad moth-wing lateral petals -->
        <path d="M-0.5 0 C-4 -5.5 -12.5 -5.5 -13 1 C-13.2 6.5 -6.5 7.2 -0.8 2 Z" fill="${petalFill}" stroke="#93c5fd" stroke-width="0.35"/>
        <path d="M0.5 0 C4 -5.5 12.5 -5.5 13 1 C13.2 6.5 6.5 7.2 0.8 2 Z" fill="${petalFill}" stroke="#93c5fd" stroke-width="0.35"/>
        <!-- Subtle petal striations -->
        <g stroke="#93c5fd" stroke-width="0.26" opacity="0.45" fill="none" stroke-linecap="round">
          <path d="M-2.2 0.4 Q-7.5 -2 -11 -0.2"/>
          <path d="M-2.2 1.3 Q-7.5 1.8 -11 3.4"/>
          <path d="M2.2 0.4 Q7.5 -2 11 -0.2"/>
          <path d="M2.2 1.3 Q7.5 1.8 11 3.4"/>
        </g>
        <!-- Sculpted 3-lobed labellum (lip) & luminous rim -->
        <path d="M-3.4 -0.4 C-4.2 -2.6 -1.8 -3.5 -0.8 -1.2 C0 -2.4 0 -2.4 0.8 -1.2 C1.8 -3.5 4.2 -2.6 3.4 -0.4 C4.2 2.2 2.4 5.2 0 6.8 C-2.4 5.2 -4.2 2.2 -3.4 -0.4 Z" fill="url(#bpoLip)" stroke="#bae6fd" stroke-width="0.35"/>
        <!-- Inner chartreuse-cream column & lip crest highlight -->
        <path d="M-2.1 -1.2 C-1.4 -2.2 -0.8 -1.2 -0.5 0.4 M2.1 -1.2 C1.4 -2.2 0.8 -1.2 0.5 0.4" fill="none" stroke="#d9f99d" stroke-width="0.42" stroke-linecap="round"/>
        <ellipse cx="0" cy="-0.4" rx="1.15" ry="1.45" fill="#e0f2fe"/>
        <circle cx="0" cy="-0.1" r="0.55" fill="#002266"/>
      </g>`;
    }

    function closedBud(x, y, rot, scale, tealTint) {
      return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">
        <path d="M0 0 C-3.6 -1.6 -4.2 -6.8 0 -9.4 C4.2 -6.8 3.6 -1.6 0 0 Z" fill="${tealTint ? 'url(#bpoBudTeal)' : 'url(#bpoBud)'}" stroke="#02081c" stroke-width="0.35"/>
        <path d="M-1.5 -3.5 C-1.8 -5.8 -0.8 -7.4 0 -8.2" stroke="#60a5fa" stroke-width="0.45" fill="none" stroke-linecap="round" opacity="0.65"/>
      </g>`;
    }

    const sprout = `${defs}
      <ellipse cx="50" cy="88" rx="28" ry="4.5" fill="#4e342e" opacity="0.28"/>
      <!-- Silvery-green aerial rootlet -->
      <path d="M48 85 Q42 86 38 89" stroke="#9ccc65" stroke-width="1.5" stroke-linecap="round" fill="none"/>
      <!-- Thick glossy juvenile Phalaenopsis leaves -->
      <path d="M50 86 C40 84 31 76 32 67 C37 66 46 73 50 83 Z" fill="url(#bpoLeaf)" stroke="#1b5e20" stroke-width="0.45"/>
      <path d="M50 86 C60 84 69 76 68 67 C63 66 54 73 50 83 Z" fill="url(#bpoLeafDark)" stroke="#1b5e20" stroke-width="0.45"/>
      <path d="M48 83 Q40 76 35 69" stroke="#a5d6a7" stroke-width="0.55" fill="none" opacity="0.65"/>
      <path d="M52 83 Q60 76 65 69" stroke="#81c784" stroke-width="0.55" fill="none" opacity="0.55"/>
      <!-- Emerging central shoot -->
      <path d="M50 84 Q50 72 52 62" stroke="url(#bpoStem)" stroke-width="2.1" stroke-linecap="round" fill="none"/>
      ${closedBud(52, 62, 12, 0.65, true)}
    `;

    const growing = `${defs}
      <ellipse cx="50" cy="89" rx="34" ry="5" fill="#4e342e" opacity="0.3"/>
      <!-- Aerial roots -->
      <path d="M47 85 Q39 85 34 89 M53 86 Q60 87 65 89" stroke="#9ccc65" stroke-width="1.5" stroke-linecap="round" fill="none"/>
      <!-- Basal rosette of fleshy oblong leaves -->
      <path d="M49 87 C34 86 22 77 23 66 C31 64 43 72 49 83 Z" fill="url(#bpoLeafDark)" stroke="#143d19" stroke-width="0.5"/>
      <path d="M51 87 C66 86 78 77 77 66 C69 64 57 72 51 83 Z" fill="url(#bpoLeaf)" stroke="#1b5e20" stroke-width="0.5"/>
      <path d="M50 85 C43 79 39 70 43 62 C48 64 51 73 50 84 Z" fill="url(#bpoLeaf)" stroke="#1b5e20" stroke-width="0.45"/>
      <path d="M46 82 Q34 76 26 68 M54 82 Q66 76 74 68" stroke="#a5d6a7" stroke-width="0.6" fill="none" opacity="0.6"/>
      <!-- Upright dark-green flower spike -->
      <path d="M50 84 Q49 65 51 48 Q53 33 56 20" stroke="url(#bpoStem)" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <!-- Bud stalks & deep blue buds -->
      <path d="M55 24 Q59 22 61 19" stroke="#1b3a1a" stroke-width="1.4" stroke-linecap="round" fill="none"/>
      <path d="M53 34 Q48 31 46 28" stroke="#1b3a1a" stroke-width="1.4" stroke-linecap="round" fill="none"/>
      ${closedBud(56, 20, 18, 0.72, false)}
      ${closedBud(61, 19, 32, 0.85, true)}
      ${closedBud(46, 28, -28, 0.92, false)}
      <!-- First opening blue orchid bloom -->
      <path d="M50 52 Q56 50 61 48" stroke="#1b3a1a" stroke-width="1.6" stroke-linecap="round" fill="none"/>
      ${orchidBlossom(62, 48, 12, 0.86, true)}
    `;

    const mature = `${defs}
      <ellipse cx="50" cy="90" rx="38" ry="5.2" fill="#3e2723" opacity="0.32"/>

      <!-- Silvery-green aerial roots anchoring the rosette -->
      <path d="M46 86 Q36 86 30 90 M54 87 Q63 87 68 90 M48 88 Q43 90 39 91" stroke="#9ccc65" stroke-width="1.5" stroke-linecap="round" fill="none"/>

      <!-- Broad glossy Phalaenopsis basal leaves -->
      <path d="M48 88 C31 88 18 79 19 67 C28 65 41 73 48 84 Z" fill="url(#bpoLeafDark)" stroke="#143d19" stroke-width="0.5"/>
      <path d="M52 88 C69 88 82 79 81 67 C72 65 59 73 52 84 Z" fill="url(#bpoLeaf)" stroke="#1b5e20" stroke-width="0.5"/>
      <path d="M48 86 C36 82 28 73 32 63 C40 65 47 75 49 84 Z" fill="url(#bpoLeaf)" stroke="#1b5e20" stroke-width="0.45"/>
      <path d="M52 86 C62 81 68 72 64 64 C57 66 52 75 51 84 Z" fill="url(#bpoLeafDark)" stroke="#143d19" stroke-width="0.45"/>
      <g stroke="#a5d6a7" stroke-width="0.6" fill="none" opacity="0.55">
        <path d="M45 84 Q32 77 23 69"/>
        <path d="M55 84 Q68 77 77 69"/>
        <path d="M46 82 Q38 74 34 65"/>
      </g>

      <!-- Dark-green arching Phalaenopsis flower spike & nodal brackets -->
      <path d="M49 87 L45 73 L48 58 L51 44 L54 31 L58 19 L62 10" stroke="url(#bpoStem)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <!-- Small orchid support clip & nodal sheaths -->
      <path d="M43 79 L49 78" stroke="#142815" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M47 64 L51 63 M50 49 L54 48 M53 35 L57 34 M57 22 L61 21" stroke="#1b3a1a" stroke-width="1.2" stroke-linecap="round"/>

      <!-- Upper bud pedicels & deep midnight-blue buds (matching photo top) -->
      <path d="M62 10 Q64 8 65 6" stroke="#1b3a1a" stroke-width="1.2" stroke-linecap="round" fill="none"/>
      <path d="M58 19 Q55 17 55 15" stroke="#1b3a1a" stroke-width="1.4" stroke-linecap="round" fill="none"/>
      <path d="M54 31 Q59 29 60 26" stroke="#1b3a1a" stroke-width="1.5" stroke-linecap="round" fill="none"/>
      <path d="M51 39 Q46 36 45 33" stroke="#1b3a1a" stroke-width="1.5" stroke-linecap="round" fill="none"/>

      ${closedBud(65, 8, 22, 0.72, false)}
      ${closedBud(55, 16, -24, 0.92, true)}
      ${closedBud(60, 27, 14, 0.98, false)}
      ${closedBud(45, 34, -12, 1.0, false)}

      <!-- Side-angled upper-left blue orchid blossom behind spike -->
      <path d="M49 48 Q43 48 39 48" stroke="#1b3a1a" stroke-width="1.6" stroke-linecap="round" fill="none"/>
      <g transform="translate(38 48) rotate(-18) scale(0.84 0.76)">
        <path d="M0 0 C-4 -6 -12 -5 -12 1.5 C-12 6 -6 6.5 -0.5 2 Z" fill="url(#bpoPetal)" stroke="#93c5fd" stroke-width="0.35"/>
        <path d="M0 0 C3.5 -5 10 -4 10 1 C10 5.5 5 6 0.5 2 Z" fill="url(#bpoPetalBright)" stroke="#93c5fd" stroke-width="0.35"/>
        <path d="M-2.5 0 C-3 3 -1 5 0.5 5.5 C2 4.5 3 2 2.5 -0.5 C1 -2 -1.5 -2 -2.5 0 Z" fill="url(#bpoLip)" stroke="#bae6fd" stroke-width="0.35"/>
        <ellipse cx="0.2" cy="-0.4" rx="1" ry="1.2" fill="#e0f2fe"/>
      </g>

      <!-- Large right-facing Royal Blue Moth Orchid blossom -->
      <path d="M50 53 Q57 52 62 51" stroke="#1b3a1a" stroke-width="1.7" stroke-linecap="round" fill="none"/>
      ${orchidBlossom(62, 51, 14, 1.18, true)}

      <!-- Prominent foreground lower-center Royal Blue Moth Orchid blossom -->
      <path d="M46 69 Q45 67 45 65" stroke="#1b3a1a" stroke-width="1.8" stroke-linecap="round" fill="none"/>
      ${orchidBlossom(44, 65, -8, 1.28, true)}
    `;

    const withered = `${defs}
      <ellipse cx="50" cy="89" rx="34" ry="5" fill="#4e342e" opacity="0.3"/>
      <!-- Dried aerial root -->
      <path d="M47 86 Q39 87 35 90" stroke="#8d6e63" stroke-width="1.3" stroke-linecap="round" fill="none"/>
      <!-- Drooping withered Phalaenopsis leaves -->
      <path d="M49 87 C36 86 24 81 22 74 C29 73 41 78 49 84 Z" fill="url(#bpoDry)"/>
      <path d="M51 87 C64 86 76 81 78 74 C71 73 59 78 51 84 Z" fill="#5d4037"/>
      <path d="M50 85 C43 80 37 74 39 68 C45 71 49 77 50 84 Z" fill="#795548"/>
      <!-- Bent dried flower spike -->
      <path d="M50 85 Q48 64 52 46 Q57 32 66 26" stroke="#5d4037" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      <!-- Shriveled dry buds & wilted husks -->
      <path d="M66 26 C63 23 64 19 67 18 C69 20 68 24 66 26 Z" fill="#4e342e"/>
      <path d="M58 34 C55 31 56 27 59 26 C61 28 60 32 58 34 Z" fill="#5d4037"/>
      <g transform="translate(56 49) rotate(32) scale(0.8)">
        <path d="M0 0 C-6 -3 -9 2 -5 6 C-2 7 0 4 0 0 Z" fill="#546e7a" opacity="0.8"/>
        <path d="M0 0 C6 -2 8 3 4 7 C1 7 0 4 0 0 Z" fill="#455a64" opacity="0.8"/>
        <ellipse cx="0" cy="2" rx="1.6" ry="2.2" fill="#3e2723"/>
      </g>
      <!-- Fallen dried petals on ground -->
      <ellipse cx="37" cy="88" rx="3.4" ry="1.4" fill="#546e7a" opacity="0.75" transform="rotate(-12 37 88)"/>
      <ellipse cx="62" cy="88" rx="3.2" ry="1.3" fill="#6d4c41" transform="rotate(15 62 88)"/>
    `;

    return {
      id: 47,
      slug: 'blue-phalaenopsis-orchid',
      english: "Blue Phalaenopsis Orchid",
      nepali: "नीलो सुनाखरी",
      scientific: "Phalaenopsis aphrodite",
      category: "Flower",
      icon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 10c-1.5-3-1.5-5.5 0-7 1.5 1.5 1.5 4 0 7z"/><path d="M11.5 11C8 8 4 8.5 3.5 12c-.5 3.2 3.5 4.8 8 1.5"/><path d="M12.5 11C16 8 20 8.5 20.5 12c.5 3.2-3.5 4.8-8 1.5"/><path d="M12 13.5c-2.5 2-4 5.5-2 7 1.5 1 2-.5 2-2.5 0 2 .5 3.5 2 2.5 2-1.5.5-5-2-7z"/><circle cx="12" cy="11.5" r="1.4" fill="currentColor"/></svg>',
      desc: "Striking electric-blue Phalaenopsis moth orchid with an arching dark-green spike crowned by deep indigo buds and broad, velvety cobalt blossoms featuring luminous sky-blue edges and a sculpted sapphire lip.",
      stages: {
        sprout,
        growing,
        mature,
        withered
      }
    };
  }

  root.NEPAL_PLANTS_REGISTRY = root.NEPAL_PLANTS_REGISTRY || {};
  root.NEPAL_PLANTS_REGISTRY['blue-phalaenopsis-orchid'] = createBluePhalaenopsisDefinition();
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
