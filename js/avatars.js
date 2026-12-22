/* =====================================================================
   JARVIS — 8 Animated Dragon Ball Z Inspired Anime Avatars
   ===================================================================== */

window.JARVIS_AVATARS = [
  { id: 'classic-goku', name: 'Classic Goku', unlockLevel: 1, unlockTrees: 0, auraFrom: '#f5ece2', auraTo: '#e5d4c2', hairMain: '#232024', hairShade: '#111013', eyeColor: '#1f1d20', skin: '#f6cbb1', skinShade: '#e1a98b', giPrimary: '#e47a3f', giSecondary: '#2d3f68', style: 'goku', accessory: 'classic' },
  { id: 'ssj-goku', name: 'Super Saiyan Goku', unlockLevel: 1, unlockTrees: 0, auraFrom: '#fae6be', auraTo: '#e6b27d', hairMain: '#f5d259', hairShade: '#d99b38', eyeColor: '#5c93c4', skin: '#f6cbb1', skinShade: '#e3ac8e', giPrimary: '#e47a3f', giSecondary: '#294072', style: 'goku', accessory: 'gold-aura' },
  { id: 'ssjb-vegeta', name: 'SSJ Blue Vegeta', unlockLevel: 1, unlockTrees: 0, auraFrom: '#d2e2f2', auraTo: '#8fa3c4', hairMain: '#5aa7d8', hairShade: '#356c9e', eyeColor: '#5aa7d8', skin: '#f5c7ad', skinShade: '#dfa585', giPrimary: '#2c4170', giSecondary: '#f8fafc', style: 'vegeta', accessory: 'armor' },
  { id: 'ssj2-gohan', name: 'SSJ2 Teen Gohan', unlockLevel: 3, unlockTrees: 5, auraFrom: '#f7e4b6', auraTo: '#d6a493', hairMain: '#f7da6e', hairShade: '#d49d35', eyeColor: '#5c93c4', skin: '#f7ceb6', skinShade: '#e2ab8d', giPrimary: '#6d5487', giSecondary: '#c45b67', style: 'gohan', accessory: 'lightning' },
  { id: 'future-trunks', name: 'Future Trunks SSJ', unlockLevel: 5, unlockTrees: 10, auraFrom: '#e8e0ef', auraTo: '#c8b4cf', hairMain: '#f5d259', hairShade: '#cf9333', eyeColor: '#5c93c4', skin: '#f7d0ba', skinShade: '#e0aa8c', giPrimary: '#5b6a94', giSecondary: '#2d3247', style: 'trunks', accessory: 'sword' },
  { id: 'ui-goku', name: 'Ultra Instinct Goku', unlockLevel: 8, unlockTrees: 15, auraFrom: '#e9ecf7', auraTo: '#b4bfd9', hairMain: '#eef2fb', hairShade: '#a4b0c9', eyeColor: '#b7c3db', skin: '#f6cbb1', skinShade: '#e3ac8e', giPrimary: '#e47a3f', giSecondary: '#363b63', style: 'goku', accessory: 'ui-sparks' },
  { id: 'rose-black', name: 'SSJ Rosé Goku Black', unlockLevel: 12, unlockTrees: 24, auraFrom: '#f5d2dc', auraTo: '#cf889c', hairMain: '#e288a4', hairShade: '#b35b77', eyeColor: '#d97896', skin: '#f2c7b1', skinShade: '#d8a388', giPrimary: '#2c2633', giSecondary: '#a84258', style: 'goku', accessory: 'potara' },
  { id: 'gogeta-blue', name: 'Gogeta Blue', unlockLevel: 15, unlockTrees: 36, auraFrom: '#cde0f5', auraTo: '#94a6c9', hairMain: '#5aa7d8', hairShade: '#34699c', eyeColor: '#5aa7d8', skin: '#f6cbb1', skinShade: '#dfaa8b', giPrimary: '#2a2d4a', giSecondary: '#e59457', style: 'gogeta', accessory: 'vest' }
];

window.renderDBZAvatarSVG = function(avatarId, uniqueSuffix) {
  const a = window.JARVIS_AVATARS.find(x => x.id === avatarId) || window.JARVIS_AVATARS[0];
  const uid = (uniqueSuffix || 'av') + '_' + a.id.replace(/[^a-z0-9]/gi, '');

  let hairBack = '', hairFront = '';
  if (a.style === 'vegeta') {
    hairBack = `<path d="M22 50 L18 22 L32 28 L42 8 L50 22 L58 8 L68 28 L82 22 L78 50 Z" fill="${a.hairShade}"/>`;
    hairFront = `<path d="M25 48 L22 25 L35 31 L44 12 L50 25 L56 12 L65 31 L78 25 L75 48 C66 36 57 38 50 45 C43 38 34 36 25 48 Z" fill="${a.hairMain}"/>`;
  } else if (a.style === 'trunks') {
    hairBack = `<path d="M18 54 L16 26 L30 22 L46 10 L54 10 L70 22 L84 26 L82 54 Z" fill="${a.hairShade}"/>`;
    hairFront = `<path d="M22 52 L24 28 L38 22 L49 14 L50 38 L37 44 L29 52 Z M78 52 L76 28 L62 22 L51 14 L50 38 L63 44 L71 52 Z" fill="${a.hairMain}"/>`;
  } else if (a.style === 'gohan') {
    hairBack = `<path d="M16 48 L12 24 L28 24 L38 6 L50 18 L62 6 L72 24 L88 24 L84 48 Z" fill="${a.hairShade}"/>`;
    hairFront = `<path d="M22 46 L18 26 L33 27 L41 11 L50 24 L59 11 L67 27 L82 26 L78 46 L64 36 L52 50 L49 38 L36 36 Z" fill="${a.hairMain}"/>`;
  } else if (a.style === 'gogeta') {
    hairBack = `<path d="M18 48 L14 22 L32 26 L44 6 L56 6 L68 26 L86 22 L82 48 Z" fill="${a.hairShade}"/>`;
    hairFront = `<path d="M23 46 L21 24 L36 28 L46 10 L54 10 L64 28 L79 24 L77 46 L62 35 L50 48 L47 36 L34 36 Z" fill="${a.hairMain}"/>`;
  } else {
    hairBack = `<path d="M14 50 L8 32 L25 32 L18 16 L37 24 L46 6 L55 22 L70 10 L69 27 L88 24 L78 39 L90 48 L74 52 Z" fill="${a.hairShade}"/>`;
    hairFront = `<path d="M19 48 L14 33 L29 33 L24 19 L40 26 L47 11 L54 25 L67 14 L66 29 L82 27 L74 41 L82 48 L67 42 L57 49 L50 37 L42 48 L32 41 Z" fill="${a.hairMain}"/>`;
  }

  let outfitExtra = '';
  if (a.accessory === 'armor') {
    outfitExtra = `
      <path d="M24 79 L36 74 L38 96 L22 96 Z" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>
      <path d="M76 79 L64 74 L62 96 L78 96 Z" fill="#f8fafc" stroke="#cbd5e1" stroke-width="1"/>
      <path d="M36 78 L64 78 L61 98 L39 98 Z" fill="#f8fafc"/>
      <rect x="38" y="83" width="24" height="4" rx="2" fill="#e5a349"/>`;
  } else if (a.accessory === 'vest') {
    outfitExtra = `
      <path d="M26 78 Q38 74 43 98 L24 98 Z" fill="#e59457"/>
      <path d="M74 78 Q62 74 57 98 L76 98 Z" fill="#e59457"/>
      <path d="M35 80 L43 98 L38 98 L31 82 Z M65 80 L57 98 L62 98 L69 82 Z" fill="#2a2d4a"/>`;
  } else if (a.accessory === 'sword') {
    outfitExtra = `
      <rect x="74" y="18" width="6" height="30" rx="2" fill="#475569" transform="rotate(16 74 18)"/>
      <rect x="70" y="25" width="14" height="4" rx="1.5" fill="#e5b349" transform="rotate(16 74 18)"/>
      <path d="M34 78 L66 78 L62 98 L38 98 Z" fill="#2d3247"/>`;
  } else if (a.accessory === 'potara') {
    outfitExtra = `
      <circle cx="29" cy="60" r="3.2" fill="#f5d259" stroke="#9e6d24" stroke-width="0.8"/>
      <path d="M35 76 L65 76 L60 98 L40 98 Z" fill="#a84258"/>`;
  } else {
    outfitExtra = `<path d="M35 76 L50 88 L65 76 L62 98 L38 98 Z" fill="${a.giSecondary}"/>`;
  }

  const sparks = a.accessory === 'lightning'
    ? `<path d="M18 34 L24 44 L19 46 L26 58" stroke="#85a8d4" stroke-width="2" fill="none" class="dbz-ki-spark"/>
       <path d="M82 32 L76 43 L81 45 L74 56" stroke="#cf8874" stroke-width="2" fill="none" class="dbz-ki-spark"/>`
    : `<circle cx="19" cy="24" r="2.2" fill="#ffffff" opacity="0.85" class="dbz-ki-spark"/>
       <circle cx="82" cy="26" r="2.4" fill="#ffffff" opacity="0.8" class="dbz-ki-spark"/>`;

  return `
    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <defs>
        <radialGradient id="aura_${uid}" cx="50%" cy="46%" r="54%">
          <stop offset="0%" stop-color="${a.auraFrom}" stop-opacity="0.98"/>
          <stop offset="100%" stop-color="${a.auraTo}" stop-opacity="0.95"/>
        </radialGradient>
      </defs>
      <rect width="100" height="100" fill="url(#aura_${uid})"/>
      <path d="M12 96 Q8 55 24 30 Q36 8 50 4 Q64 8 76 30 Q92 55 88 96 Z" fill="${a.auraFrom}" opacity="0.45" class="dbz-aura-pulse"/>
      ${sparks}
      <path d="M18 98 C20 80 31 74 50 74 C69 74 80 80 82 98 Z" fill="${a.giPrimary}"/>
      ${outfitExtra}
      <rect x="43" y="65" width="14" height="14" rx="4" fill="${a.skinShade}"/>
      ${hairBack}
      <ellipse cx="32" cy="54" rx="4" ry="6.5" fill="${a.skinShade}"/>
      <ellipse cx="68" cy="54" rx="4" ry="6.5" fill="${a.skinShade}"/>
      <path d="M33 43 C33 35 67 35 67 43 L66 57 C65 65 56 71 50 72 C44 71 35 65 34 57 Z" fill="${a.skin}"/>
      <path d="M34 57 C36 65 44 71 50 72 C45 69 39 63 38 56 Z" fill="${a.skinShade}" opacity="0.42"/>
      <path d="M36 48 L47 51 L46 53 L36 50 Z" fill="${a.hairShade}"/>
      <path d="M64 48 L53 51 L54 53 L64 50 Z" fill="${a.hairShade}"/>
      <path d="M38 52 L46 53 L45 56 L39 56 Z" fill="#ffffff"/>
      <path d="M62 52 L54 53 L55 56 L61 56 Z" fill="#ffffff"/>
      <circle cx="42.5" cy="54.2" r="1.9" fill="${a.eyeColor}"/>
      <circle cx="57.5" cy="54.2" r="1.9" fill="${a.eyeColor}"/>
      <circle cx="42.5" cy="54.2" r="0.8" fill="#0f172a"/>
      <circle cx="57.5" cy="54.2" r="0.8" fill="#0f172a"/>
      <path d="M50 55 L48.5 60 L51.5 60" stroke="${a.skinShade}" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      <path d="M43.5 64 Q50 68 56.5 64" stroke="#8a503a" stroke-width="1.6" fill="none" stroke-linecap="round"/>
      ${hairFront}
    </svg>
  `;
};
