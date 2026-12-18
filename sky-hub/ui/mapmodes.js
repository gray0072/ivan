'use strict';

// Sky Hub — the map's modes (SPEC.md › Screens › Game: "Map modes: noise, queues, load, bottlenecks, roofless"): one of
// Noise (key N: the runways' noise footprints, session 1), Queues (a badge over each terminal with the check-in, security and passport
// waits now in minutes — only the ones that are queuing, green / amber / red — and a one-line legend of the icons), Load (round 7 · М: a
// label over every building with a load — the terminals, the runways, the stands of each code, the car parks, the fuel farm, the baggage
// halls, the tower — its load at the busiest hour in %, green / amber / red, and its tightest part when it is filling up; a tap opens the
// building's card; the figures are sim/load.js's, the same as on the terminal's card and in Development) and Bottlenecks (the places of the
// bottleneck line outlined on the map, one line in a legend: served of demand, how many, and the list's place — Development; round 7 · Д+Е),
// picked from the 🗺️ button's little menu; and the roofless view (key R, its own button) on top of any of them: the terminals drawn with
// their roof off, the crowds inside. The badges are page elements placed over the map every frame. game.js reads MapModes.view() for the map.

const MapModes = (() => {
  const el = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const labels = el('mapLabels');
  const menu = el('modeMenu');
  const legend = el('modeLegend');
  // (as ui/hints.js and ui/tray.js) a phone gets the legends' short form: one line under the HUD, not two over the labels
  const phone = () => isCoarsePointer || window.innerHeight < 520 || window.innerWidth < 760;
  let mode = null;          // null | 'noise' | 'queues' | 'load' | 'bottlenecks'
  let roofless = false;
  let short = [], shortT = -1e9, line = '';
  let loads = [], loadT = -1e9;
  const badges = new Map(); // building id → element (the Queues or the Load mode's)
  // (final pass: on a phone the labels slid under the HUD's chips, half hidden) the boxes of the HUD's chips, the tray, the asks and the legend,
  // read every HUD_RECTS_S; a label whose box meets one of them steps out of sight until the map moves it clear
  const HUD_RECTS_S = 0.3;
  let hudRects = [], hudT = -1e9;
  function readHud(now) {
    if (now - hudT < HUD_RECTS_S) return;
    hudT = now;
    // (round 9 · 43) the tray's cards, not the tray: it stands full height and empty
    hudRects = [...document.querySelectorAll('#hud .hudRow > *, #trayList > .task, #trayTeams, #askLine, #laterChip, #modeLegend')]
      .filter((e) => !e.hidden && e.getClientRects().length).map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0);
  }
  function clearOfHud(e) {
    if (e.dataset.wh !== e.dataset.h) { e.dataset.wh = e.dataset.h; e._w = e.offsetWidth; e._h = e.offsetHeight; }
    const l = e._x - e._w / 2, r = e._x + e._w / 2, t = e._y - e._h, b = e._y;
    const under = hudRects.some((h) => l < h.right && r > h.left && t < h.bottom && b > h.top);
    const v = under ? 'hidden' : '';
    if (e.style.visibility !== v) e.style.visibility = v;
    return !under;
  }
  // (round 9 · 43) labels over each other: the one that matters more (red, then amber) stays, the other steps out of sight
  function unstack(list) {
    const rank = (e) => (e.dataset.state === 'bad' ? 0 : e.dataset.state === 'mid' ? 1 : 2), kept = [];
    list.sort((a, b) => rank(a) - rank(b));
    for (const e of list) {
      const box = { l: e._x - e._w / 2, r: e._x + e._w / 2, t: e._y - e._h, b: e._y };
      if (kept.some((k) => box.l < k.r && box.r > k.l && box.t < k.b && box.b > k.t)) { e.style.visibility = 'hidden'; continue; }
      kept.push(box);
    }
  }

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
    clearBadges();
    if (mode !== 'bottlenecks' && mode !== 'queues' && mode !== 'load') legend.hidden = true;
    shortT = -1e9; loadT = -1e9;
  }
  function clearBadges() { for (const b of badges.values()) b.remove(); badges.clear(); }
  function reset() { mode = null; roofless = false; menu.hidden = true; sync(); }
  function setLegend(cls, text) {
    if (legend.className !== cls) legend.className = cls;
    if (legend.textContent !== text) legend.textContent = text;
    legend.hidden = false;
  }

  el('modeBtn').addEventListener('click', (e) => { e.stopPropagation(); menu.hidden = !menu.hidden; Sfx.click(); });
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-mode]');
    if (!b) return;
    if (b.dataset.mode === 'roofless') toggleRoofless(); else set(b.dataset.mode);
    menu.hidden = true;
  });
  document.addEventListener('pointerdown', (e) => { if (!menu.hidden && !e.target.closest('#modeMenu, #modeBtn')) menu.hidden = true; });
  el('roofBtn').addEventListener('click', toggleRoofless);
  // (round 7 · М) a tap on a building's load label opens its card. Round 10: a drag that starts on a label pans the map (core/input.js Input.relay),
  // the wheel over it zooms the map, and the click that ends such a drag opens nothing
  labels.addEventListener('pointerdown', (e) => { if (e.target.closest('[data-card]')) Input.relay(e); });
  labels.addEventListener('wheel', (e) => { if (e.target.closest('[data-card]')) Input.wheel(e); }, { passive: false });
  labels.addEventListener('contextmenu', (e) => e.preventDefault());
  labels.addEventListener('click', (e) => {
    if (Input.justPanned()) return;
    const t = e.target.closest('[data-card]');
    const b = t && run.byId.get(+t.dataset.card);
    if (!b) return;
    BuildBar.pick(null);
    Cards.open(b);
    Sfx.click();
  });

  // ---------- every frame ----------
  const colour = (m) => (m <= QUEUE_BADGE_OK ? 'ok' : m <= QUEUE_BADGE_BAD ? 'mid' : 'bad');
  function update(playing) {
    labels.hidden = !playing;
    if (!playing || !game) { clearBadges(); legend.hidden = true; return; }
    if (mode === 'queues' || mode === 'load') readHud(performance.now() / 1000);
    if (mode === 'queues') queues();
    if (mode === 'load') load();
    if (mode === 'bottlenecks') {
      const now = performance.now() / 1000;
      if (now - shortT > BOTTLENECK_REFRESH_S) {
        shortT = now;
        // (round 7 · Д+Е, rule 6) the places are outlined on the map; the legend is one line, the list lives in Development (D)
        try { const s = Market.summary(), B = Market.blocks(); short = s.short; line = B.head + ' · ' + (B.none || tr('{n} bottleneck|{n} bottlenecks', { n: B.count }) + ' · ' + tr('the list: Development (D)')); } catch (e) { short = []; line = ''; }
        setLegend('bottle', '🚧 ' + line);
      }
    }
  }
  // a badge over building b (made once, moved every frame); `tag` a button for a label that opens the card
  function badge(b, tag, cls) {
    let e = badges.get(b.id);
    if (!e) {
      e = document.createElement(tag); e.className = cls; labels.appendChild(e); badges.set(b.id, e);
      if (tag === 'button') { e.type = 'button'; e.dataset.card = b.id; }
    }
    const [x, y] = Iso.mapToScreen(b.x + b.w / 2, b.y + b.h / 2, Airport.height(b, null) + 8);
    e.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%, -100%)';
    e._x = x; e._y = y;
    return e;
  }
  function drop(seen) { for (const [id, e] of badges) if (!seen.has(id)) { e.remove(); badges.delete(id); } }
  // the Queues mode: the waits now, only those that are queuing (round 7 · М: the load moved to its own mode)
  function queues() {
    const seen = new Set(), list = Terminal.list();
    for (const b of list) {
      seen.add(b.id);
      const e = badge(b, 'div', 'qBadge');
      const w = game.day && game.phase === 'day' ? Terminal.crowd(b).waits : { checkin: 0, security: 0, passport: 0 };
      const parts = [['🧳', w.checkin], ['🛂', w.security]];
      if (Terminal.hasPassport(b)) parts.push(['🛃', w.passport]);
      const q = parts.filter(([, m]) => Math.round(m) >= 1);
      // (round 7 · Д+Е) the terminal's number when two of its kind and size stand, as on its card and in the advice
      const no = bNumber(b);
      let html = (no ? '<b class="qNo">' + no + '</b>' : '');
      html += q.length ? q.map(([i, m]) => '<span class="' + colour(m) + '">' + i + ' ' + tr('{m} min', { m: Math.round(m) }) + '</span>').join('') : '<span class="ok">' + esc(tr('no queue')) + '</span>';
      if (e.dataset.h !== html) { e.dataset.h = html; e.innerHTML = html; }
      clearOfHud(e);
    }
    drop(seen);
    const pp = list.some((b) => Terminal.hasPassport(b));
    setLegend('queues', pp ? tr('⏳ Queues now, minutes: 🧳 check-in · 🛂 security · 🛃 passport control') : tr('⏳ Queues now, minutes: 🧳 check-in · 🛂 security'));
  }
  // the Load mode: every building's load at the busiest hour (sim/load.js), worked out once every BOTTLENECK_REFRESH_S
  function load() {
    const now = performance.now() / 1000;
    if (now - loadT > BOTTLENECK_REFRESH_S) {
      loadT = now;
      try { loads = Load.all(); } catch (e) { loads = []; }
      setLegend('load', phone() ? tr('📊 Load at the busy hour · tap a building') : tr('📊 Load at the busy hour: green fine · amber filling up · red short — tap a building'));
    }
    const seen = new Set(), shown = [];
    for (const L of loads) {
      if (!run.byId.has(L.b.id)) continue;
      seen.add(L.b.id);
      const e = badge(L.b, 'button', 'qBadge lBadge');
      const no = bNumber(L.b), stand = !!STAND_TYPES[L.b.type], named = stand || L.b.type === 'runway' || /^tower/.test(L.b.type);
      // the part beside the figure: the stands' code, the runway's and the tower's part always (round 9 · 43: "📊 17 %" alone named nothing), the tightest part of the others once they fill up
      const part = L.part && (named || L.state !== 'ok' || L.empty) ? '<small>' + esc(L.part) + '</small>' : '';
      const fig = '<span class="' + L.state + '">' + (stand ? '' : '📊 ') + L.pct + NBSP + '%</span>';
      const html = (no ? '<b class="qNo">' + no + '</b>' : '') + (stand ? part + fig : fig + part);
      if (e.dataset.h !== html) { e.dataset.h = html; e.innerHTML = html; }
      if (e.title !== L.detail) e.title = L.detail || '';
      if (e.dataset.state !== L.state) e.dataset.state = L.state;
      if (clearOfHud(e)) shown.push(e);
    }
    unstack(shown);
    drop(seen);
  }

  // what render/map.js needs: { noise, roofless, bottlenecks }
  function view() {
    return { noise: mode === 'noise', roofless, bottlenecks: mode === 'bottlenecks' ? short : null };
  }

  return { set, toggleRoofless, update, view, reset, sync, get mode() { return mode; }, get roofless() { return roofless; } };
})();
