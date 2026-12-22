/* =====================================================================
   JARVIS — 3D Floating Zen Bonsai Forest Sanctuary + Grove Pagination
   • Outer <g> locks exact island coordinates; inner <g> sways gently
   • Unique SVG gradient IDs per render (never conflicts across views)
   ===================================================================== */

window.JARVIS_TREES = [
  { id: 'peach-blossom', name: 'Peach Blossom Bonsai', price: 0, unlockLevel: 1, crown1: '#F9CDD4', crown2: '#F2A9B8', crown3: '#FCE4E8', pot: '#B97E65', potRim: '#CE937A', emoji: '🌸' },
  { id: 'sakura-celadon', name: 'Sakura Celadon Bonsai', price: 0, unlockLevel: 1, crown1: '#F7C4CF', crown2: '#E893A6', crown3: '#FDE6EB', pot: '#9AA88D', potRim: '#B1BF9F', emoji: '🌺' },
  { id: 'kyoto-cobalt', name: 'Kyoto Cobalt Bonsai', price: 120, unlockLevel: 2, crown1: '#FACBD2', crown2: '#EB98AA', crown3: '#FFF0F2', pot: '#6E88A6', potRim: '#88A2C0', emoji: '🪴' },
  { id: 'autumn-maple', name: 'Warm Maple Bonsai', price: 180, unlockLevel: 4, crown1: '#F0AE94', crown2: '#D47F63', crown3: '#FBE0D3', pot: '#8B7B72', potRim: '#A5958C', emoji: '🍁' },
  { id: 'golden-ginkgo', name: 'Golden Zen Bonsai', price: 240, unlockLevel: 6, crown1: '#F6DCA0', crown2: '#DFB664', crown3: '#FDF2D6', pot: '#7B665A', potRim: '#978073', emoji: '✨' },
  { id: 'wisteria-mist', name: 'Wisteria Mist Bonsai', price: 320, unlockLevel: 8, crown1: '#DBC8E8', crown2: '#B59CC9', crown3: '#F2E9F7', pot: '#8D8494', potRim: '#A89FB0', emoji: '🪻' }
];

window.JARVIS_FOREST = (function() {
  const GROVE_SIZE = 12;
  let renderSeq = 0;

  function getTreeMeta(treeId) {
    return window.JARVIS_TREES.find(t => t.id === treeId) || window.JARVIS_TREES[0];
  }

  function renderSeedlingStageSVG(stage, treeId) {
    const t = getTreeMeta(treeId);
    const s = Math.min(3, Math.max(0, stage));
    const gid = 'sd_' + (++renderSeq);

    let plantTop = '';
    if (s === 0) {
      plantTop = `
        <path d="M36 41 C36 33 35.5 29 36 25" stroke="#6E9350" stroke-width="2.8" stroke-linecap="round" fill="none"/>
        <path d="M36 31 C28 31 22 25 23 20 C29 19 35 24 36 31 Z" fill="#88B064"/>
        <path d="M36 31 C30 29 26 25 25 22" stroke="#6D944D" stroke-width="1" fill="none"/>
        <path d="M36 28 C44 27 50 21 49 16 C42 16 37 21 36 28 Z" fill="#99BE73"/>
        <path d="M36 28 C42 25 46 21 47 18" stroke="#769C55" stroke-width="1" fill="none"/>
      `;
    } else if (s === 1) {
      plantTop = `
        <path d="M36 41 C35 32 37 25 35 19" stroke="#7A5A45" stroke-width="3.2" stroke-linecap="round" fill="none"/>
        <path d="M35 28 C27 26 22 21 24 17 C30 17 34 22 35 28 Z" fill="#88B064"/>
        <path d="M36 24 C44 22 49 17 47 13 C41 13 37 18 36 24 Z" fill="#9AC075"/>
        <circle cx="35" cy="17" r="4" fill="${t.crown1}"/>
      `;
    } else if (s === 2) {
      plantTop = `
        <path d="M36 41 C34 32 39 27 36 18" stroke="#76513C" stroke-width="3.8" stroke-linecap="round" fill="none"/>
        <path d="M36 29 L26 23 M36 25 L45 20" stroke="#76513C" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="25" cy="21" r="6" fill="${t.crown2}"/>
        <circle cx="46" cy="19" r="6" fill="${t.crown2}"/>
        <circle cx="36" cy="15" r="8" fill="${t.crown1}"/>
      `;
    } else {
      plantTop = `
        <path d="M36 41 C33 34 40 27 35 19" stroke="#734D38" stroke-width="4.2" stroke-linecap="round" fill="none"/>
        <path d="M35 30 L24 24 M37 26 L48 21" stroke="#734D38" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="22" cy="22" r="7.5" fill="${t.crown2}"/>
        <circle cx="25" cy="19" r="6" fill="${t.crown1}"/>
        <circle cx="49" cy="20" r="7.5" fill="${t.crown2}"/>
        <circle cx="46" cy="17" r="6" fill="${t.crown1}"/>
        <circle cx="36" cy="14" r="9.5" fill="${t.crown1}"/>
        <circle cx="33" cy="11" r="4" fill="${t.crown3}" opacity="0.9"/>
      `;
    }

    return `
      <svg viewBox="0 0 72 72" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="potBody_${gid}" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#C88E72"/>
            <stop offset="45%" stop-color="#B97B5F"/>
            <stop offset="100%" stop-color="#9B6249"/>
          </linearGradient>
          <linearGradient id="potRim_${gid}" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#D69C80"/>
            <stop offset="100%" stop-color="#AF7256"/>
          </linearGradient>
        </defs>
        <ellipse cx="36" cy="63" rx="17" ry="4" fill="rgba(102, 84, 68, 0.22)"/>
        <path d="M23 44 L49 44 L45.5 60 C45 62 41 63 36 63 C31 63 27 62 26.5 60 Z" fill="url(#potBody_${gid})"/>
        <rect x="20" y="39" width="32" height="6" rx="3" fill="url(#potRim_${gid})"/>
        <ellipse cx="36" cy="40" rx="12" ry="3.2" fill="#6F513D"/>
        ${plantTop}
      </svg>
    `;
  }

  function drawPottedBonsai(x, y, scale, meta, session, idx) {
    const delay = ((idx % 6) * 0.45).toFixed(2);
    const flip = idx % 2 === 1 ? -1 : 1;
    const noteTip = session.note ? ` — "${session.note}"` : '';
    // IMPORTANT: Outer <g> holds SVG translate/scale ONLY (no CSS transform!).
    // Inner <g class="bonsai-canopy-sway"> handles the gentle breeze rotation around the trunk base!
    return `
      <g class="bonsai-tree-unit" data-session-id="${session.id}" transform="translate(${x}, ${y}) scale(${scale})">
        <title>${meta.name} • ${session.subject} (${session.minutes}m)${noteTip}</title>
        <!-- Grounded Ceramic Pot & Shadow (stays firmly on the meadow bed) -->
        <ellipse cx="0" cy="7" rx="28" ry="10" fill="rgba(76, 92, 54, 0.30)"/>
        <path d="M-24 -6 L24 -6 L20 6 C18 10 10 12 0 12 C-10 12 -18 10 -20 6 Z" fill="${meta.pot}"/>
        <ellipse cx="0" cy="-6" rx="25" ry="7.5" fill="${meta.potRim}"/>
        <ellipse cx="0" cy="-6" rx="20" ry="5.2" fill="#6C5240"/>
        <ellipse cx="-6" cy="-6" rx="8" ry="2.6" fill="#9BB178" opacity="0.85"/>
        <ellipse cx="7" cy="-5.5" rx="7" ry="2.2" fill="#A9BF86" opacity="0.85"/>
        <!-- Gently Swaying Trunk & Blossom Canopy -->
        <g class="bonsai-canopy-sway" style="animation-delay:${delay}s">
          <g transform="scale(${flip}, 1)">
            <path d="M-4 -5 C-7 -18 8 -26 4 -38 C2 -44 -5 -48 -10 -53" stroke="#6C4834" stroke-width="9" stroke-linecap="round" fill="none"/>
            <path d="M-3 -6 C-5 -18 7 -25 3 -37 C1 -43 -4 -47 -9 -52" stroke="#8A5E46" stroke-width="4" stroke-linecap="round" fill="none"/>
            <path d="M-1 -23 C-12 -26 -20 -31 -27 -37" stroke="#6C4834" stroke-width="5.5" stroke-linecap="round" fill="none"/>
            <path d="M3 -32 C14 -36 22 -41 28 -47" stroke="#6C4834" stroke-width="5" stroke-linecap="round" fill="none"/>
            <path d="M2 -37 C-2 -47 4 -54 11 -60" stroke="#6C4834" stroke-width="4.5" stroke-linecap="round" fill="none"/>
            <g>
              <circle cx="-30" cy="-42" r="14" fill="${meta.crown2}"/>
              <circle cx="-19" cy="-44" r="13" fill="${meta.crown1}"/>
              <circle cx="-36" cy="-46" r="11" fill="${meta.crown1}"/>
              <circle cx="-26" cy="-50" r="11" fill="${meta.crown3}" opacity="0.92"/>
            </g>
            <g>
              <circle cx="29" cy="-50" r="14" fill="${meta.crown2}"/>
              <circle cx="20" cy="-53" r="13" fill="${meta.crown1}"/>
              <circle cx="35" cy="-54" r="11" fill="${meta.crown1}"/>
              <circle cx="26" cy="-58" r="10" fill="${meta.crown3}" opacity="0.9"/>
            </g>
            <g>
              <circle cx="-6" cy="-58" r="15" fill="${meta.crown2}"/>
              <circle cx="8" cy="-63" r="16" fill="${meta.crown1}"/>
              <circle cx="-2" cy="-68" r="14" fill="${meta.crown1}"/>
              <circle cx="15" cy="-66" r="12" fill="${meta.crown1}"/>
              <circle cx="3" cy="-73" r="11" fill="${meta.crown3}" opacity="0.95"/>
              <circle cx="-11" cy="-64" r="9" fill="${meta.crown3}" opacity="0.88"/>
            </g>
            <circle cx="-24" cy="-53" r="2.2" fill="#FFFFFF" opacity="0.7"/>
            <circle cx="5" cy="-75" r="2.5" fill="#FFFFFF" opacity="0.75"/>
            <circle cx="27" cy="-60" r="2.1" fill="#FFFFFF" opacity="0.7"/>
          </g>
        </g>
      </g>
    `;
  }

  // Verified 12 scenic positions firmly inside the lush green meadow bed around the winding path
  const GARDEN_SPOTS = [
    { x: 168, y: 206, s: 0.94 }, { x: 216, y: 168, s: 0.96 }, { x: 364, y: 166, s: 0.94 }, { x: 418, y: 204, s: 0.90 },
    { x: 272, y: 154, s: 0.84 }, { x: 138, y: 190, s: 0.80 }, { x: 320, y: 152, s: 0.82 }, { x: 198, y: 224, s: 0.82 },
    { x: 430, y: 188, s: 0.78 }, { x: 174, y: 168, s: 0.78 }, { x: 392, y: 174, s: 0.78 }, { x: 226, y: 194, s: 0.82 }
  ];

  function renderBonsaiIsland(container, sessions, onSelectSession, grovePage) {
    if (!container) return { page: 0, totalPages: 1, totalCount: 0, startNum: 0, endNum: 0 };
    const gid = (container.id || 'isl') + '_' + (++renderSeq);
    const valid = sessions.filter(s => !s.withered);
    const totalCount = valid.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / GROVE_SIZE));
    const safePage = Math.max(0, Math.min(totalPages - 1, Number(grovePage) || 0));
    const startIdx = safePage * GROVE_SIZE;
    const shown = valid.slice(startIdx, startIdx + GROVE_SIZE);

    const placed = shown.map((sess, i) => ({ sess, idx: i, spot: GARDEN_SPOTS[i] }))
      .sort((a, b) => a.spot.y - b.spot.y);

    const treesMarkup = placed.length
      ? placed.map(item => drawPottedBonsai(item.spot.x, item.spot.y, item.spot.s, getTreeMeta(item.sess.treeId), item.sess, item.idx)).join('')
      : `<g opacity="0.65">
          <ellipse cx="168" cy="206" rx="22" ry="8" fill="none" stroke="#859A64" stroke-width="1.5" stroke-dasharray="4 4"/>
          <ellipse cx="216" cy="168" rx="24" ry="8.5" fill="none" stroke="#859A64" stroke-width="1.5" stroke-dasharray="4 4"/>
          <ellipse cx="364" cy="166" rx="22" ry="8" fill="none" stroke="#859A64" stroke-width="1.5" stroke-dasharray="4 4"/>
          <ellipse cx="418" cy="204" rx="22" ry="8" fill="none" stroke="#859A64" stroke-width="1.5" stroke-dasharray="4 4"/>
        </g>`;

    container.innerHTML = `
      <svg class="bonsai-island-svg" viewBox="0 0 560 320" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="shadow_${gid}" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="rgba(105, 86, 68, 0.28)"/>
            <stop offset="70%" stop-color="rgba(105, 86, 68, 0.10)"/>
            <stop offset="100%" stop-color="rgba(105, 86, 68, 0)"/>
          </radialGradient>
          <linearGradient id="cliff_${gid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#A67E5F"/>
            <stop offset="55%" stop-color="#8A6449"/>
            <stop offset="100%" stop-color="#6B4C37"/>
          </linearGradient>
          <linearGradient id="meadow_${gid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#C8D6A4"/>
            <stop offset="55%" stop-color="#B0C38A"/>
            <stop offset="100%" stop-color="#8FA66A"/>
          </linearGradient>
          <linearGradient id="path_${gid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#EFE4D0"/>
            <stop offset="100%" stop-color="#DDD0B8"/>
          </linearGradient>
        </defs>
        <ellipse cx="280" cy="296" rx="185" ry="18" fill="url(#shadow_${gid})"/>
        <path d="M90 218 C96 248 136 266 176 276 C214 286 248 294 282 292 C320 290 362 282 400 268 C442 254 468 238 472 215 Z" fill="url(#cliff_${gid})"/>
        <path d="M132 238 C160 258 192 268 232 278 L215 244 Z" fill="#9D7659" opacity="0.5"/>
        <path d="M312 246 L340 278 C382 266 420 250 444 230 Z" fill="#77553D" opacity="0.45"/>
        <ellipse cx="281" cy="204" rx="194" ry="70" fill="#899E65"/>
        <ellipse cx="281" cy="197" rx="191" ry="66" fill="url(#meadow_${gid})"/>
        <path d="M236 260 C252 242 286 232 288 214 C290 198 258 188 264 172 C268 158 296 150 326 144 L350 148 C318 156 296 164 294 176 C292 190 326 200 324 220 C322 242 292 252 276 264 Z" fill="url(#path_${gid})" stroke="#D0C2AA" stroke-width="1.5"/>
        <g>
          <ellipse cx="272" cy="242" rx="12" ry="5.2" fill="#C4BEB6"/>
          <ellipse cx="298" cy="224" rx="10.5" ry="4.6" fill="#BBB4AC"/>
          <ellipse cx="286" cy="204" rx="11" ry="4.5" fill="#C7C1B8"/>
          <ellipse cx="278" cy="182" rx="9" ry="4" fill="#BDB6AE"/>
          <ellipse cx="305" cy="162" rx="8.5" ry="3.6" fill="#C7C1B8"/>
          <path d="M132 222 C132 211 148 206 160 212 C168 216 170 225 162 228 C150 231 132 229 132 222 Z" fill="#A5A09A"/>
          <path d="M138 216 C144 211 154 211 159 215" stroke="#C5C0BA" stroke-width="2" stroke-linecap="round" fill="none"/>
          <ellipse cx="176" cy="228" rx="9" ry="5.5" fill="#928D86"/>
          <ellipse cx="322" cy="166" rx="13" ry="8" fill="#9A958E"/>
          <ellipse cx="338" cy="171" rx="8" ry="5" fill="#B2ADA6"/>
          <ellipse cx="428" cy="220" rx="11" ry="6" fill="#A09B94"/>
          <ellipse cx="410" cy="225" rx="7" ry="4" fill="#B7B2AB"/>
        </g>
        <g stroke="#7C9457" stroke-width="1.6" stroke-linecap="round" fill="none" opacity="0.8">
          <path d="M188 238 L185 231 M188 238 L191 232"/>
          <path d="M352 246 L349 239 M352 246 L356 240"/>
          <path d="M398 236 L395 229 M398 236 L402 230"/>
          <path d="M236 184 L234 178 M236 184 L239 179"/>
        </g>
        <g opacity="0.9">
          <circle cx="196" cy="236" r="2.8" fill="#F5B4C1"/>
          <circle cx="204" cy="239" r="2.2" fill="#FAD2DA"/>
          <circle cx="344" cy="238" r="2.6" fill="#F5B4C1"/>
          <circle cx="337" cy="242" r="2.1" fill="#FAD2DA"/>
          <circle cx="388" cy="234" r="2.5" fill="#F5B4C1"/>
          <circle cx="242" cy="198" r="2" fill="#FAD2DA"/>
        </g>
        ${treesMarkup}
        <g transform="translate(342, 186) rotate(7)">
          <rect x="27" y="25" width="7" height="24" rx="2.5" fill="#9E7354"/>
          <rect x="0" y="0" width="64" height="28" rx="4.5" fill="#D5B08B" stroke="#AD835E" stroke-width="1.6"/>
          <line x1="6" y1="7" x2="58" y2="7" stroke="#C69D76" stroke-width="0.9" opacity="0.7"/>
          <line x1="6" y1="22" x2="58" y2="22" stroke="#C69D76" stroke-width="0.9" opacity="0.7"/>
          <text x="32" y="18" text-anchor="middle" font-size="11.5" font-weight="700" fill="#463325" font-family="Plus Jakarta Sans, Inter, sans-serif">${totalCount} ${totalCount === 1 ? 'Tree' : 'Trees'}</text>
        </g>
      </svg>
    `;

    container.querySelectorAll('.bonsai-tree-unit').forEach(node => {
      node.addEventListener('click', () => {
        const sid = node.getAttribute('data-session-id');
        const found = sessions.find(s => s.id === sid);
        if (found && onSelectSession) onSelectSession(found);
      });
    });

    return { page: safePage, totalPages, totalCount, startNum: totalCount ? startIdx + 1 : 0, endNum: Math.min(totalCount, startIdx + shown.length) };
  }

  return { getTreeMeta, renderSeedlingStageSVG, renderBonsaiIsland, GROVE_SIZE };
})();
