'use strict';

// Sky Hub — the bar at the top (SPEC.md › Экраны › Игра): the money with 🪙 (a button: Finance), the month and year
// with the clock of the played day ("May · year 3 · 07:40"), the rank with its progress bar to the next, the pace badge
// 🐢 / 🐇 with its reason (Month.paceInfo().text) and the tasks waiting, the Airlines and Passengers meters in stars
// (Meters.stars) and session 3's Staff meter, a red badge while a team strikes or a system is down (a button: the Ops
// centre), the speeds ⏸ ½ 1 2 4, the Airlines screen, the roofless view, the map modes and the pause; the banner
// line for events and cheats (and `news`: event lines queued one after another); the noise legend. The night's
// summary is ui/nightreport.js. game.js calls Hud.update every frame and wires the buttons.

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
    set('mStaff', st(m.staff));
    title('metersChip', tr('Airlines {a} ★ · Passengers {p} ★ · Staff {s} ★ (of 5)', { a: st(m.airlines), p: st(m.passengers), s: st(m.staff) }));
    el('metersChip').classList.toggle('low', Math.min(Meters.stars(m.airlines || 60), Meters.stars(m.passengers || 60), Meters.stars(m.staff || 60)) <= 2);
    alerts();
    hudBottom();
    // an offer waiting: the Airlines button glows
    el('airlinesBtn').classList.toggle('glow', !!game.offer);
    const sp = String(run.speed);
    if (last.speed !== sp) {
      last.speed = sp;
      document.querySelectorAll('#speeds button').forEach((b) => b.classList.toggle('on', b.dataset.speed === sp));
    }
  }
  // the strike and the systems down now: a red badge (a button: the Ops centre) naming the services it hits
  function alerts() {
    const parts = [], tips = [];
    const s = game.people && game.people.strike;
    if (s && People.striking(s.dept)) {
      parts.push('✊ ' + tr('{dept} on strike', { dept: tr(People.name(s.dept)) }));
      tips.push(tr('{dept} on strike until the night: its tasks come to your tray ({service})', { dept: tr(People.name(s.dept)), service: DOMAINS[s.dept] ? tr(DOMAINS[s.dept].name) : '' }));
    }
    const down = game.day && game.phase === 'day' ? Systems.list().filter((k) => Systems.down(k)) : [];
    if (down.length) {
      parts.push('🔧 ' + (down.length === 1 ? tr('{name} down', { name: tr(DOMAINS[down[0]].name) }) : tr('{n} systems down', { n: down.length })));
      for (const k of down) tips.push(tr('{name} down until {time}', { name: tr(Systems.def(k).name), time: Calendar.clock(Systems.down(k).until) }));
    }
    const text = parts.join(' · ');
    set('alertText', text);
    el('alertChip').hidden = !text;
    title('alertChip', tips.join(' · '));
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

  // a line at once (an answer to the player's own action: it replaces whatever shows)
  let showing = false;
  const queue = [];
  function banner(text) {
    const b = el('banner');
    b.textContent = text;
    b.style.opacity = '1';
    showing = true;
    clearTimeout(banner.t);
    banner.t = setTimeout(() => {
      showing = false;
      if (queue.length) banner(queue.shift()); else b.style.opacity = '0';
    }, queue.length ? NEWS_MS : BANNER_MS);
  }
  // the news (session 3's events, several at one dawn): one after the other, the oldest dropped past NEWS_QUEUE
  function news(text) {
    if (!showing) { banner(text); return; }
    if (queue.indexOf(text) >= 0) return;
    queue.push(text);
    if (queue.length > NEWS_QUEUE) queue.shift();
  }
  // the banner taken away at once (the night report replaces the day's last news)
  function clearBanner() { clearTimeout(banner.t); queue.length = 0; showing = false; el('banner').style.opacity = '0'; }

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
    if (!on) { el('noiseLegend').hidden = true; el('bottleLegend').hidden = true; clearBanner(); }
    refresh();
  }

  return { update, refresh, banner, news, clearBanner, noiseLegend, setVisible };
})();
