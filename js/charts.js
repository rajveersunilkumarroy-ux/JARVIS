/* =====================================================================
   JARVIS — Warm Zen Horizontal Bars + Thick Donut + 365-Day Heatmap
   ===================================================================== */

window.JARVIS_CHARTS = (function() {
  const ZEN_PALETTE = ['#D48E7A', '#929EB3', '#A897A6', '#D9CFC1', '#B7A48F'];

  function escapeText(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function renderHorizontalBars(container, items) {
    if (!container) return;
    const top = items.slice(0, 3);
    if (!top.length) {
      container.innerHTML = `<div class="tiny-muted">Add subjects in Profile to track hours</div>`;
      return;
    }
    const maxVal = Math.max(1, ...top.map(d => d.hours));
    container.innerHTML = top.map((item, idx) => {
      const pct = item.hours > 0 ? Math.max(8, Math.round((item.hours / maxVal) * 100)) : 0;
      const fill = item.color || ZEN_PALETTE[idx % ZEN_PALETTE.length];
      return `
        <div class="zen-hbar-item">
          <div class="zen-hbar-head">
            <span class="zen-hbar-name">${escapeText(item.label)}</span>
            <span class="zen-hbar-val">${item.hours.toFixed(1)}h</span>
          </div>
          <div class="zen-hbar-track">
            <div class="zen-hbar-fill" style="width:${pct}%;background:${fill};"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderZenDonut(container, items) {
    if (!container) return;
    const total = items.reduce((s, d) => s + d.hours, 0);
    const cx = 64, cy = 64, r = 46, strokeW = 24;
    const circ = 2 * Math.PI * r;

    if (total <= 0) {
      container.innerHTML = `
        <svg viewBox="0 0 128 128" width="114" height="114">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--border)" stroke-width="${strokeW}"/>
        </svg>
      `;
      return;
    }

    const active = items.filter(d => d.hours > 0).slice(0, 5);
    let offset = 0;
    const segs = active.map((item, idx) => {
      const frac = item.hours / total;
      const len = Math.max(2, frac * circ - 2.5);
      const color = item.color || ZEN_PALETTE[idx % ZEN_PALETTE.length];
      const seg = `
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none"
          stroke="${color}" stroke-width="${strokeW}"
          stroke-dasharray="${len.toFixed(2)} ${(circ - len).toFixed(2)}"
          stroke-dashoffset="${(-offset).toFixed(2)}"
          transform="rotate(-90 ${cx} ${cy})">
          <title>${escapeText(item.label)}: ${item.hours.toFixed(1)}h (${Math.round(frac * 100)}%)</title>
        </circle>
      `;
      offset += frac * circ;
      return seg;
    }).join('');

    container.innerHTML = `
      <svg viewBox="0 0 128 128" width="118" height="118">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--border)" stroke-width="${strokeW}" opacity="0.45"/>
        ${segs}
      </svg>
    `;
  }

  // GitHub-style 365-Day Consistency Heatmap in Warm Terracotta
  function renderConsistencyHeatmap(container, sessions) {
    if (!container) return { activeDays: 0, totalMins: 0 };
    const dayTotals = {};
    sessions.forEach(s => {
      if (s.withered || !s.minutes) return;
      const d = new Date(s.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      dayTotals[key] = (dayTotals[key] || 0) + s.minutes;
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(today.getTime() - 364 * 86400000);
    // Align start to Sunday so rows map Sun..Sat cleanly
    start.setDate(start.getDate() - start.getDay());

    let cells = '';
    let activeDays = 0;
    let totalMins = 0;
    const cur = new Date(start);

    while (cur <= today) {
      const key = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
      const mins = dayTotals[key] || 0;
      if (mins > 0) {
        activeDays++;
        totalMins += mins;
      }
      const lvl = mins === 0 ? 0 : mins < 30 ? 1 : mins < 75 ? 2 : mins < 150 ? 3 : 4;
      const label = cur.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
      cells += `<span class="hm-cell hm-${lvl}" title="${label}: ${mins} mins (${(mins / 60).toFixed(1)}h)"></span>`;
      cur.setDate(cur.getDate() + 1);
    }

    container.innerHTML = `<div class="heatmap-grid">${cells}</div>`;
    return { activeDays, totalMins };
  }

  return { renderHorizontalBars, renderZenDonut, renderConsistencyHeatmap };
})();
