'use strict';

// Kingdoms of Life — chapter 4's water on the screen (session 13c; spec/chapter4.md › 9.1–9.2, sim/water.js):
//   - WaterUI.chip(): the HUD chip of the monsoon beside the day ("🌧 Wet · ☀ in 3 d"); a tap opens the calendar;
//   - the calendar (UI.views.monsoon): every week of the chapter as a cell (its weather, this week marked, the pulses'
//     weeks with their sign), what a week changes, the colonies' Water now and next week, the licence of a week as a
//     season;
//   - WaterUI.weekHtml(out): the first lines of the week's pop-up — the weather, the colonies whose Water drops, the
//     Leaders the change moved — with the calendar's button;
//   - the drink: the toast of a drink and of a waterhole drunk already this week; the Leader card's line ("💧 3 d").
// Used by ui/hud.js, ui/evolution.js (the week's pop-up), ui/cards.js (the waterhole, the Leader), ui/colony.js and
// game.js (the chip's tap).

const WaterUI = (() => {
  const icon = (w) => (w === 'wet' ? '🌧' : '☀');
  const weekWord = (w) => tr(w === 'wet' ? 'wet week' : 'dry week');

  // the HUD chip: this week's weather and the days to the next change, or '' without a monsoon
  function chip() {
    const w = typeof weatherNow === 'function' ? weatherNow() : null;
    if (!w) return '';
    const ch = weatherChange();
    const next = ch ? '<small>' + icon(ch.weather) + '&nbsp;' + tr('in {n} d', { n: ch.left }) + '</small>' : '';
    const title = tr(w === 'wet' ? 'Wet week' : 'Dry week') + (ch ? ' · ' + tr(ch.weather === 'wet' ? 'the rain comes in {n} days' : 'the dry weeks come in {n} days', { n: ch.left }) : '');
    return '<button class="chip wx ' + w + '" id="cWx" title="' + esc(title) + '"><span class="ico">' + icon(w) + '</span><span class="wxTxt"><b>' + tr(w === 'wet' ? 'Wet' : 'Dry') + '</b>' + next + '</span></button>';
  }

  // the colonies' Water now and next week (land colonies only)
  function colonyRows() {
    const wk = weekOf(G.day);
    return G.colonies.filter((c) => !c.dead && colonyWater(c)).map((c) => {
      const a = colonyWater(c), b = colonyWater(c, wk + 1);
      const name = c.capital ? tr('Capital') : Txt.biome(biomeAt(c.x, c.y));
      return '<tr><td>' + name + '</td><td class="num">💧 ' + a.n + '</td><td class="num ' + (b.n < a.n ? 'warn' : b.n > a.n ? 'ok' : 'grey') + '">' + tr('next week: {n}', { n: b.n }) + '</td></tr>';
    }).join('');
  }

  // ── the calendar ──
  UI.views.monsoon = () => {
    const list = monsoonList(), wk = weekOf(G.day), w = weatherNow();
    const pulseWeeks = {};
    catPulses().forEach((p, i) => { pulseWeeks[weekOf(pulseDay(i))] = pulseIcon(i); });
    let html = '<h2>' + tr('The monsoon') + '</h2>';
    html += '<p class="lead">' + tr(w === 'wet' ? 'This week is wet: rain on the desert, the wadis are rivers.' : 'This week is dry: no rain on the desert, the wadis are dry sand.') + '</p>';
    html += '<div class="wxCal">' + list.map((x, i) => {
      const n = i + 1, cls = 'wxDay ' + x + (n === wk ? ' now' : n < wk ? ' past' : '');
      return '<span class="' + cls + '"><small>' + tr('Week {n}', { n }) + '</small><span class="ico">' + icon(x) + '</span>' + (pulseWeeks[n] ? '<span class="ico wxPulse">' + pulseWeeks[n] + '</span>' : '') + '</span>';
    }).join('') + '</div>';
    html += '<p>' + tr('A wet week: the desert and the Upland get more rain (Water for the Meadows), the wadis fill and become rivers, forest grows on the desert.') + ' ' +
      tr('A dry week: less Water, the wadis are dry sand that land armies can cross.') + '</p>';
    const rows = colonyRows();
    if (rows) html += '<table class="tbl"><tbody>' + rows + '</tbody></table>';
    html += '<p class="fact">' + tr('A huge continent pulls in wet sea air in summer and pushes dry air out in winter: the megamonsoon of Pangaea. In the real world a monsoon comes once a year; in the game a week stands for a season.') + '</p>';
    return { html };
  };

  // ── the week's pop-up: the weather first ──
  function weekHtml(out) {
    const W = out && out.weather;
    if (!W) return null;
    let html = '<p class="lead"><span class="ico">' + icon(W.weather) + '</span> ' +
      tr(W.weather === 'wet' ? (W.changed ? 'The rain is here: a wet week. The wadis fill with water.' : 'Another wet week.') : (W.changed ? 'The dry weeks begin. The wadis dry out.' : 'Another dry week.')) + '</p>';
    const drop = W.dry.map((d) => { const c = colonyById(d.col); return c ? tr('{name}: {a} → {b}', { name: c.capital ? tr('Capital') : Txt.biome(biomeAt(c.x, c.y)), a: d.was, b: d.n }) : ''; }).filter(Boolean);
    if (drop.length) html += '<p class="warn">' + tr('Less Water a day for the Meadows: {list}. Waterholes, the river, Roots or the Cycad Garden help.', { list: drop.join(', ') }) + '</p>';
    const up = W.wet.map((d) => { const c = colonyById(d.col); return c ? tr('{name}: {a} → {b}', { name: c.capital ? tr('Capital') : Txt.biome(biomeAt(c.x, c.y)), a: d.was, b: d.n }) : ''; }).filter(Boolean);
    if (up.length) html += '<p class="ok">' + tr('More Water a day: {list}.', { list: up.join(', ') }) + '</p>';
    for (const m of W.moved) {
      const l = G.leaders.find((x) => x.id === m.l);
      if (l) html += '<p class="warn">' + tr('{name} stood on a wadi that changed: the army moved to the nearest tile where it can breathe.', { name: esc(tr(l.name)) }) + '</p>';
    }
    return { html, btns: '<button class="btn" data-act="monsoon"><span class="ico">' + icon(W.weather) + '</span> ' + tr('Calendar') + '</button>', acts: { monsoon: () => UI.open('monsoon') } };
  }

  // ── the drink ──
  // the Leader card's line: "💧 3 d — no harm from dry land" (or nothing)
  function leaderLine(l) {
    const n = typeof drinkLeft === 'function' ? drinkLeft(l) : 0;
    if (!n) return '';
    return '<p class="ok">💧 ' + tr('{n} d', { n }) + ' — ' + tr('drank at a waterhole: no harm from dry land.') + '</p>';
  }
  // the waterhole's card body
  function waterholeLines(obj, line) {
    const l = selLeader(), T = OBJECT_TYPES.waterhole;
    let body = line(tr(T.what, { n: waterholeDays() }));
    if (drinkLeft(l)) body += line('💧 ' + tr('{n} d', { n: drinkLeft(l) }) + ' — ' + tr('{name} drank: no harm from dry land.', { name: esc(tr(l.name)) }), 'ok');
    else if (!canDrink(l)) body += line(tr('{name} drank this week already: the next drink in week {n}.', { name: esc(tr(l.name)), n: weekOf(G.day) + 1 }), 'grey');
    return body;
  }

  if (typeof GameEvents !== 'undefined') {
    GameEvents.on('drank', ({ leader, how, days }) => {
      if (typeof Play !== 'undefined' && Play.skipping) return;
      UI.toast((how === 'sea' ? tr('{name} drank sea water: the salt glands work.', { name: tr(leader.name) }) : tr('{name} drank at the waterhole.', { name: tr(leader.name) })) +
        ' ' + tr('No harm from dry land for {n} days.', { n: days }), 'good');
    });
    GameEvents.on('visited', ({ leader, res }) => {
      if (res && res.kind === 'waterhole' && res.again) UI.toast(tr('{name} drank this week already: the next drink in week {n}.', { name: tr(leader.name), n: weekOf(G.day) + 1 }));
    });
  }

  return { chip, weekHtml, weekWord, leaderLine, waterholeLines };
})();
