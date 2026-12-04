'use strict';

// Sky Hub — the bar at the top (SPEC.md › Экраны › Игра): the money with 🪙, the month and year ("May · year 3"),
// the rank with its progress bar to the next, the pace badge 🐢 / 🐇 with its reason, the speeds ⏸ ½ 1 2 4, the
// Noise map switch and the pause; the banner line for events and cheats; the night summary as a small card in a
// corner that does not stop the game (what was finished, what is still being built, the month's spending); the noise
// legend. game.js calls Hud.update every frame and wires the buttons.

const Hud = (() => {
  const el = (id) => document.getElementById(id);
  const last = {};
  const set = (id, text) => { if (last[id] !== text) { last[id] = text; el(id).textContent = text; } };
  let nightTimer = 0;

  const PACE = {
    busy: ['🐢', 'Tasks waiting: normal pace'],
    idle: ['🐇', 'Nothing to do: time runs fast'],
    empty: ['🐇', 'No flights yet: the months fly by']
  };

  function update() {
    if (!game) return;
    set('money', fmtMoney(game.money));
    el('moneyChip').classList.toggle('debt', game.money < 0);
    set('date', Calendar.label());
    const r = RANKS[game.rank - 1], next = RANKS[game.rank];
    set('rankN', String(game.rank));
    set('rankName', tr(r.name));
    const p = next ? clamp(((game.paxYear || 0) - r.pax) / (next.pax - r.pax), 0, 1) : 1;
    const w = (p * 100).toFixed(1) + '%';
    if (last.rankFill !== w) { last.rankFill = w; el('rankFill').style.width = w; }
    const tip = next ? tr('{pax} passengers a year to become {name}', { pax: fmtNum(next.pax), name: tr(next.name) }) : tr('The top rank');
    if (last.rankTip !== tip) { last.rankTip = tip; el('rankChip').title = tip; }
    const pc = PACE[Month.pace()] || PACE.empty;
    set('paceIcon', pc[0]);
    set('paceText', tr(pc[1]));
    if (last.paceTip !== pc[1]) { last.paceTip = pc[1]; el('paceChip').title = tr(pc[1]); }
    const sp = String(run.speed);
    if (last.speed !== sp) {
      last.speed = sp;
      document.querySelectorAll('#speeds button').forEach((b) => b.classList.toggle('on', b.dataset.speed === sp));
    }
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

  // the night's summary in its corner: the month that ended, what was finished, what goes on, the money
  function night(r) {
    const card = el('nightCard');
    const done = r.completed.map((c) => '<li>✅ ' + tr('{name} is ready', { name: tr(c.name) }) + '</li>').join('');
    const going = r.building.slice(0, 4).map((c) => '<li>🏗️ ' + tr('{name}: {n} nights left', { name: tr(c.name), n: c.left }) + '</li>').join('');
    card.innerHTML = '<h3>🌙 ' + tr('{label} is over', { label: r.label }) + '<button class="x" data-act="close" aria-label="Close">✖</button></h3>' +
      (done || going ? '<ul>' + done + going + '</ul>' : '') +
      '<div class="row"><span>' + tr('Upkeep') + '</span><b>' + fmtMoney(-r.upkeep) + '</b></div>' +
      '<div class="row"><span>' + tr('Wages') + '</span><b>' + fmtMoney(-r.wages) + '</b></div>' +
      '<div class="row"><span>' + tr('Spent this month') + '</span><b>' + fmtMoney(-r.spent) + '</b></div>' +
      '<div class="row"><span>' + tr('Money') + '</span><b>🪙 ' + fmtMoney(r.money) + '</b></div>';
    card.hidden = false;
    clearTimeout(nightTimer);
    nightTimer = setTimeout(() => { card.hidden = true; }, NIGHT_CARD_MS);
  }
  el('nightCard').addEventListener('click', (e) => { if (e.target.closest('[data-act="close"]')) { el('nightCard').hidden = true; clearTimeout(nightTimer); } });

  function noiseLegend(on) {
    const L = el('noiseLegend');
    el('noiseBtn').classList.toggle('on', on);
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
    if (!on) { el('nightCard').hidden = true; el('noiseLegend').hidden = true; el('banner').style.opacity = '0'; clearTimeout(banner.t); }
    refresh();
  }

  return { update, refresh, banner, night, noiseLegend, setVisible };
})();
