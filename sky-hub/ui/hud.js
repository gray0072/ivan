'use strict';

// Sky Hub — the bar at the top (SPEC.md › Экраны › Игра): the money with 🪙 (a button: Finance), the month and year
// with the clock of the played day ("May · year 3 · 07:40"), the rank with its progress bar to the next, the pace badge
// 🐢 / 🐇 with its reason (Month.paceInfo().text) and the tasks waiting, the Airlines and Passengers meters in stars
// (Meters.stars), the speeds ⏸ ½ 1 2 4, the Airlines screen, the roofless view, the map modes and the pause; the banner
// line for events and cheats; the noise legend. The night's summary is ui/nightreport.js. game.js calls Hud.update
// every frame and wires the buttons.

const Hud = (() => {
  const el = (id) => document.getElementById(id);
  const last = {};
  const set = (id, text) => { if (last[id] !== text) { last[id] = text; el(id).textContent = text; } };
  const title = (id, text) => { if (last['t:' + id] !== text) { last['t:' + id] = text; el(id).title = text; } };

  function update() {
    if (!game) return;
    set('money', fmtMoney(game.money));
    el('moneyChip').classList.toggle('debt', game.money < 0);
    set('date', Calendar.label());
    set('clock', game.phase === 'night' ? '🌙' : Calendar.clock(Month.now()));
    const r = RANKS[game.rank - 1], next = RANKS[game.rank];
    set('rankN', String(game.rank));
    set('rankName', tr(r.name));
    const p = next ? clamp(((game.paxYear || 0) - r.pax) / (next.pax - r.pax), 0, 1) : 1;
    const w = (p * 100).toFixed(1) + '%';
    if (last.rankFill !== w) { last.rankFill = w; el('rankFill').style.width = w; }
    title('rankChip', next ? tr('{pax} passengers a year to become {name}', { pax: fmtNum(next.pax), name: tr(next.name) }) : tr('The top rank'));
    // the pace
    const pi = Month.paceInfo() || { pace: 'empty', text: PACE_WHY.empty, n: 0 };
    set('paceIcon', pi.pace === 'busy' ? '🐢' : '🐇');
    set('paceText', tr(pi.text));
    set('paceN', pi.n ? String(pi.n) : '');
    el('paceN').hidden = !pi.n;
    title('paceChip', tr(pi.text));
    // the meters
    const m = game.meters || {};
    const st = (v) => String(Meters.stars(v === null || v === undefined ? 60 : v));
    set('mAir', st(m.airlines));
    set('mPax', st(m.passengers));
    title('metersChip', tr('Airlines {a} ★ · Passengers {p} ★ (of 5)', { a: st(m.airlines), p: st(m.passengers) }));
    el('metersChip').classList.toggle('low', Math.min(Meters.stars(m.airlines || 60), Meters.stars(m.passengers || 60)) <= 2);
    hudBottom();
    // an offer waiting: the Airlines button glows
    el('airlinesBtn').classList.toggle('glow', !!game.offer);
    const sp = String(run.speed);
    if (last.speed !== sp) {
      last.speed = sp;
      document.querySelectorAll('#speeds button').forEach((b) => b.classList.toggle('on', b.dataset.speed === sp));
    }
  }
  // the HUD's bottom edge as --hudB (twice a second): its rows wrap on a narrow screen, and the banner, the legends,
  // the tray and the mode menu sit under it
  let hudAt = 0;
  function hudBottom() {
    const now = performance.now();
    if (now - hudAt < 500) return;
    hudAt = now;
    const h = el('hud').getBoundingClientRect();
    if (!h.height) return;
    const v = Math.round(h.bottom) + 'px';
    if (last.hudB !== v) { last.hudB = v; document.documentElement.style.setProperty('--hudB', v); }
  }
  // the language changed: everything is written again
  function refresh() { for (const k in last) delete last[k]; }

  function banner(text) {
    const b = el('banner');
    b.textContent = text;
    b.style.opacity = '1';
    clearTimeout(banner.t);
    banner.t = setTimeout(() => { b.style.opacity = '0'; }, BANNER_MS);
  }
  // the banner taken away at once (the night report replaces the day's last news)
  function clearBanner() { clearTimeout(banner.t); el('banner').style.opacity = '0'; }

  function noiseLegend(on) {
    const L = el('noiseLegend');
    if (!on || !game) { L.hidden = true; return; }
    const n = MapView.noiseCount();
    const runways = game.buildings.some((b) => b.type === 'runway');
    L.textContent = !runways ? tr('👂 Noise: no runway yet') : n.tiles
      ? tr('👂 Noise: {n} town tiles hit, about {h} houses', { n: n.tiles, h: n.houses * 10 })
      : tr('👂 Noise: no houses in the footprint');
    L.hidden = false;
  }

  function setVisible(on) {
    el('hud').hidden = !on;
    if (!on) { el('noiseLegend').hidden = true; el('bottleLegend').hidden = true; el('banner').style.opacity = '0'; clearTimeout(banner.t); }
    refresh();
  }

  return { update, refresh, banner, clearBanner, noiseLegend, setVisible };
})();
