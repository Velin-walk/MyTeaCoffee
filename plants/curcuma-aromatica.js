/**
 * Botanical Plant Definition: Wild Turmeric / Kasturi Manjal (कस्तुरी बेसार)
 * Curcuma aromatica Salisb.
 */
(function (root) {
  root.NEPAL_PLANTS_REGISTRY = root.NEPAL_PLANTS_REGISTRY || {};
  root.NEPAL_PLANTS_REGISTRY['curcuma-aromatica'] = {
    id: 45,
    slug: 'curcuma-aromatica',
    english: "Wild Turmeric (Kasturi Manjal)",
    nepali: "कस्तुरी बेसार",
    scientific: "Curcuma aromatica Salisb.",
    category: "Herb",
    icon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V6c0-2.2 1.2-3.8 2.5-4.5 1.3.7 2.5 2.3 2.5 4.5v13"/><path d="M12 6C10.5 4.2 9 2.5 7.5 1.5M12 6c1.5-1.8 3-3.5 4.5-4.5" stroke="#ec407a" stroke-width="1.3"/><path d="M8 19h8" stroke="#689f38" stroke-width="1.5"/></svg>',
    desc: "Curcuma aromatica Salisb., commonly known as wild turmeric or Kasturi Manjal, featuring a tall elongated inflorescence spike with layered green-and-pink bracts and large, prominent magenta petals crowning the top.",
    stages: {
      sprout: `
        <g transform="translate(50, 88) scale(0.9, 0.72) translate(-50, -88)">
          <!-- Young elongated spike shoot (No leaves, no soil, no roots) -->
          <path d="M50 88 Q49 72 50 56" stroke="#558b2f" stroke-width="2.2" stroke-linecap="round" fill="none"/>
          <path d="M46 62 C44 52 46 42 50 34 C54 42 56 52 54 62 Z" fill="#ec407a" opacity="0.9"/>
          <path d="M47 52 C48 44 49 38 50 32 C51 38 52 44 53 52 Z" fill="#f8bbd0"/>
        </g>
      `,
      growing: `
        <g transform="translate(50, 88) scale(0.7) translate(-50, -92)">
          <!-- Growing elongated spike (No leaves, no soil, no roots) -->
          <path d="M50 92 Q49 70 50 42" stroke="#558b2f" stroke-width="2.6" stroke-linecap="round" fill="none"/>
          <g fill="#81c784" stroke="#43a047" stroke-width="0.5">
            <path d="M45 74 C41 70 41 64 45 60 C49 64 49 70 45 74 Z"/>
            <path d="M55 74 C59 70 59 64 55 60 C51 64 51 70 55 74 Z"/>
          </g>
          <g fill="#ec407a" stroke="#c2185b" stroke-width="0.5">
            <path d="M43 62 C37 55 37 46 43 40 C49 46 49 55 43 62 Z"/>
            <path d="M57 62 C63 55 63 46 57 40 C51 46 51 55 57 62 Z"/>
            <path d="M41 44 C34 37 34 28 41 22 C48 28 48 37 41 44 Z"/>
            <path d="M59 44 C66 37 66 28 59 22 C52 28 52 37 59 44 Z"/>
          </g>
          <!-- Large top crown -->
          <path d="M42 28 C34 18 37 10 50 4 C63 10 66 18 58 28 Z" fill="#c2185b"/>
        </g>
      `,
      mature: `
        <g transform="translate(50, 89) scale(0.68) translate(-50, -95)">
          <!-- Tall elongated Curcuma aromatica inflorescence spike: layered bracts with larger showy petals at the top -->
          <path d="M50 95 L50 8" stroke="#689f38" stroke-width="3.2" stroke-linecap="round"/>
          
          <!-- Lower layered green-to-pink bracts -->
          <g stroke="#388e3c" stroke-width="0.6" fill="#81c784">
            <path d="M38 84 C28 82 26 75 35 70 C41 70 46 76 50 80 C54 76 59 70 65 70 C74 75 72 82 62 84 C54 86 46 86 38 84 Z"/>
          </g>
          <g stroke="#ad1457" stroke-width="0.6" fill="#f48fb1">
            <path d="M37 73 C27 71 25 64 34 59 C40 59 45 65 50 69 C55 65 60 59 66 59 C75 64 73 71 63 73 C55 75 45 75 37 73 Z"/>
            <path d="M36 62 C26 60 24 53 33 48 C39 48 44 54 50 58 C56 54 61 48 67 48 C76 53 74 60 64 62 C56 64 44 64 36 62 Z" fill="#f06292"/>
            <path d="M35 51 C25 49 23 42 32 37 C38 37 44 43 50 47 C56 43 62 37 68 37 C77 42 75 49 65 51 C55 53 45 53 35 51 Z" fill="#ec407a"/>
          </g>

          <!-- Large showy spread-out petals at the top (larger and more prominent crowning the spike) -->
          <g stroke="#880e4f" stroke-width="0.7">
            <path d="M32 40 C18 35 19 24 32 18 C40 16 45 22 50 26 C55 22 60 16 68 18 C81 24 82 35 68 40 C58 43 42 43 32 40 Z" fill="#e91e63"/>
            <path d="M30 27 C14 21 16 10 30 5 C39 2 45 9 50 13 C55 9 61 2 70 5 C84 10 86 21 70 27 C58 30 42 30 30 27 Z" fill="#c2185b"/>
            <!-- Majestic wide top petal tuft -->
            <path d="M35 15 C20 9 22 0 38 -5 C45 -8 47 -1 50 4 C53 -1 55 -8 62 -5 C78 0 80 9 65 15 C55 19 45 19 35 15 Z" fill="#ad1457"/>
          </g>

          <!-- Delicate fertile yellow blossoms peeking from upper petals -->
          <circle cx="43" cy="21" r="2.2" fill="#ffd54f" stroke="#ff8f00" stroke-width="0.5"/>
          <circle cx="57" cy="21" r="2.2" fill="#ffd54f" stroke="#ff8f00" stroke-width="0.5"/>
          <circle cx="46" cy="11" r="2" fill="#ffca28" stroke="#ff8f00" stroke-width="0.5"/>
          <circle cx="54" cy="11" r="2" fill="#ffca28" stroke="#ff8f00" stroke-width="0.5"/>
        </g>
      `,
      withered: `
        <g transform="translate(50, 89) scale(0.68) translate(-50, -95)">
          <!-- Withered elongated spike (No leaves, no soil, no roots) -->
          <path d="M50 95 Q49 55 52 15" stroke="#5d4037" stroke-width="2.8" stroke-linecap="round" fill="none"/>
          <g fill="#a1887f" stroke="#4e342e" stroke-width="0.5">
            <path d="M38 78 C30 76 30 70 38 66 C44 70 44 76 38 78 Z"/>
            <path d="M62 78 C70 76 70 70 62 66 C56 70 56 76 62 78 Z"/>
            <path d="M36 63 C28 61 28 55 36 51 C43 55 43 61 36 63 Z"/>
            <path d="M64 63 C72 61 72 55 64 51 C57 55 57 61 64 63 Z"/>
            <path d="M32 45 C20 40 22 30 35 24 C43 21 46 27 50 31 C54 27 57 21 65 24 C78 30 80 40 68 45 C58 48 42 48 32 45 Z"/>
          </g>
          <ellipse cx="50" cy="13" rx="6" ry="8" fill="#6d4c41"/>
        </g>
      `
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this));
