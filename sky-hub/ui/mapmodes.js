'use strict';

// Sky Hub — the map's modes (SPEC.md › Screens › Game: "Map modes: noise, queues, bottlenecks, roofless"): one of
// Noise (key N: the runways' noise footprints, session 1), Queues (a badge over each terminal with its check-in,
// security and passport waits in minutes, green / amber / red) and Bottlenecks (the places of the bottleneck line
// outlined on the map, one line in a legend: served of demand, how many, and the list's place — Development; round 7 · Д+Е), picked from the 🗺️ button's little menu; and the
// roofless view (key R, its own button) on top of any of them: the terminals drawn with their roof off, the crowds
// inside. The badges are page elements placed over the map every frame. game.js reads MapModes.view() for the map.

const MapModes = (() => {
  const el = (id) => document.getElementById(id);
  const labels = el('mapLabels');
  const menu = el('modeMenu');
  let mode = null;          // null | 'noise' | 'queues' | 'bottlenecks'
  let roofless = false;
  let short = [], shortT = -1e9, line = '';
  const badges = new Map(); // terminal id → element

  function set(m) {
    mode = mode === m ? null : m;
    sync();
    Sfx.click();
  }
  function toggleRoofless() { roofless = !roofless; sync(); Sfx.click(); if (roofless) Hud.banner(tr('🏢 Roofless: the buildings from inside (R)')); }
  function sync() {
    el('modeBtn').classList.toggle('on', !!mode);
    el('roofBtn').classList.toggle('on', roofless);
    menu.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === mode || (b.dataset.mode === 'roofless' && roofless)));
    Hud.noiseLegend(mode === 'noise');
    if (mode !== 'queues') clearBadges();
    if (mode !== 'bottlenecks') el('bottleLegend').hidden = true;
    shortT = -1e9;
  }
  function clearBadges() { for (const b of badges.values()) b.remove(); badges.clear(); }
  function reset() { mode = null; roofless = false; menu.hidden = true; sync(); }

  el('modeBtn').addEventListener('click', (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; Sfx.click(); });
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mode]');
    if (!b) return;
    if (b.dataset.mode === 'roofless') toggleRoofless(); else set(b.dataset.mode);
    menu.hidden = true;
  });
  document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !e.target.closest('#modeMenu, #modeBtn')) menu.hidden = true; });
  el('roofBtn').addEventListener('click', toggleRoofless);

  // ---------- every frame ----------
  const colour = (m) => (m <= QUEUE_BADGE_OK ? 'ok' : m <= QUEUE_BADGE_BAD ? 'mid' : 'bad');
  function update(playing) {
    labels.hidden = !playing;
    if (!playing || !game) { clearBadges(); el('bottleLegend').hidden = true; return; }
    if (mode === 'queues') queues();
    if (mode === 'bottlenecks') {
      const now = performance.now() / 1000;
      if (now - shortT > BOTTLENECK_REFRESH_S) {
        shortT = now;
        // (round 7 · Д+Е, rule 6) the places are outlined on the map; the legend is one line, the list lives in Development (D)
        try { const s = Market.summary(), B = Market.blocks(); short = s.short; line = B.head + ' · ' + (B.none || tr('{n} bottleneck|{n} bottlenecks', { n: B.count }) + ' · ' + tr('the list: Development (D)')); } catch (e) { short = []; line = ''; }
        const L = el('bottleLegend');
        if (L.textContent !== '🚧 ' + line) L.textContent = '🚧 ' + line;
        L.hidden = false;
      }
    }
  }
  function queues() {
    const seen = new Set();
    for (const b of Terminal.list()) {
      seen.add(b.id);
      let e = badges.get(b.id);
      if (!e) { e = document.createElement('div'); e.className = 'qBadge'; labels.appendChild(e); badges.set(b.id, e); }
      const [x, y] = Iso.mapToScreen(b.x + b.w / 2, b.y + b.h / 2, Airport.height(b, null) + 8);
      e.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%, -100%)';
      const w = game.day && game.phase === 'day' ? Terminal.crowd(b).waits : { checkin: 0, security: 0, passport: 0 };
      const parts = [['🧳', w.checkin], ['🛂', w.security]];
      if (Terminal.hasPassport(b)) parts.push(['🛃', w.passport]);
      // (round 7 · Д+Е) the terminal's number when two of its kind and size stand, as on its card and in the advice
      const no = bNumber(b);
      let html = (no ? '<b class="qNo">' + no + '</b>' : '') + parts.map(([i, m]) => '<span class="' + colour(m) + '">' + i + ' ' + tr('{m} min', { m: Math.round(m) }) + '</span>').join('');
      // (round 6 · group 3) the terminal's load at its busiest hour, with its queues: a glance says which one to expand
      try { const L = Market.terminalLoad(b); if (L.rows.some((r) => r.need > 0)) html += '<span class="' + L.state + '" title="' + tr('Load at the busiest hour: {what}', { what: L.worst.label }) + '">📊 ' + Math.round(L.ratio * 100) + ' %</span>'; } catch (e) { /* no flights yet */ }
      if (e.dataset.h !== html) { e.dataset.h = html; e.innerHTML = html; }
    }
    for (const [id, e] of badges) if (!seen.has(id)) { e.remove(); badges.delete(id); }
  }

  // what render/map.js needs: { noise, roofless, bottlenecks }
  function view() {
    return { noise: mode === 'noise', roofless, bottlenecks: mode === 'bottlenecks' ? short : null };
  }

  return { set, toggleRoofless, update, view, reset, sync, get mode() { return mode; }, get roofless() { return roofless; } };
})();
