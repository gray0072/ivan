'use strict';

// Kingdoms of Life — chapter 5's light and the dark on the screen (session 14c; spec/chapter5.md › 9.1–9.2, sim/light.js):
//   - LightUI.chip(): the HUD chip beside O₂, a drawn sun and "100 %" (after the impact a sun behind a grey cloud and
//     "5 %"); a tap opens the Light card (UI.views.light): what Light feeds — each colony's Sugar a day from light now
//     and at full Light, chlorophyll on a Leader, the forest of Flora —, the day of the impact, the dark week's order
//     (plant eaters first, then hunters), and the store as the seed bank, with the ways to the survival list and the
//     threat map;
//   - LightUI.pulseHtml(L): the impact's part of the pulse window — Light was → now and the colonies whose Sugar stopped;
//   - LightUI.threatLines(k): the threat card's lines for a step that brings 🌑 or the fall of the Light;
//   - LightUI.survLine(e) / LightUI.fateText(e): the survival list's and the result's words for the dark (who lives in it
//     and why: sim/habitat.js darkReasons), LightUI.darkLine(u, v): the creature card's survival line in the dark;
//   - the toasts of the dark week (`starve`: the plant eaters are gone, then the hunters).
// The icon is drawn as an inline SVG (no font glyph). Used by ui/hud.js, ui/cards.js, ui/evolution.js, ui/results.js,
// ui/colony.js and game.js (the chip's tap).

const LightUI = (() => {
  const colName = (c) => (c.capital ? tr('Capital') : Txt.biome(biomeAt(c.x, c.y)));
  const pct = (n) => fmtNum(n) + '&nbsp;%';

  // the sun, or (dim) the sun behind a grey cloud: an inline SVG in the text's size
  function icon(dim) {
    let rays = '';
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, x1 = 12 + Math.cos(a) * 7.5, y1 = 12 + Math.sin(a) * 7.5, x2 = 12 + Math.cos(a) * 10.5, y2 = 12 + Math.sin(a) * 10.5;
      rays += '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"/>';
    }
    const sun = '<g stroke="#ffb300" stroke-width="2" stroke-linecap="round">' + rays + '</g><circle cx="12" cy="12" r="5.5" fill="#ffd54f" stroke="#ffb300" stroke-width="1"/>';
    const cloud = dim ? '<path d="M5 21h14a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.4-1.6A4.2 4.2 0 0 0 5 21z" fill="#8d939a" stroke="#5f656b" stroke-width="1"/>' : '';
    return '<svg class="lightIco" viewBox="0 0 24 24" width="1.2em" height="1.2em" aria-hidden="true">' + (dim ? '<g opacity="0.55">' + sun + '</g>' : sun) + cloud + '</svg>';
  }

  // the HUD chip ('' in a chapter without Light)
  function chip() {
    if (typeof lightOn !== 'function' || !lightOn()) return '';
    const l = lightNow(), dim = lightLow();
    return '<button class="chip light' + (dim ? ' dim' : '') + '" id="cLight" title="' + esc(tr('Light: {n} %', { n: l })) + '"><span class="ico">' + icon(dim) + '</span><b>' + pct(l) + '</b></button>';
  }

  // what Light feeds now: [{ name, n, full }] — the colonies' photosynthesis, chlorophyll on the Leaders, the armies' algae
  function feeds() {
    const rows = [];
    for (const c of G.colonies) {
      if (c.dead) continue;
      const p = colonyPhoto(c, lightNow());
      if (p.full) rows.push({ name: colName(c), n: p.n, full: p.full });
    }
    for (const l of G.leaders) {
      const night = leaderBonus(l, 'sugarNight');
      if (night && armyCount(l.army)) rows.push({ name: Txt.mol('chlorophyll') + ' · ' + esc(tr(l.name)), n: Math.round(night * lightMult()), full: night });
      const algae = l.army.reduce((a, s) => a + (UNITS[s.u].traits.includes('sugarDaily') ? s.n * SUGAR_DAILY : 0), 0);
      if (algae) rows.push({ name: tr('Algae in the army of {name}', { name: esc(tr(l.name)) }), n: Math.round(algae * lightMult()), full: algae });
    }
    return rows;
  }

  // ── the Light card ──
  UI.views.light = () => {
    const l = lightNow(), dim = lightLow(), lp = lightPulse(), before = lp && pulsesDone() <= lp.i;
    let html = '<h2><span class="ico">' + icon(dim) + '</span> ' + tr('Light: {n} %', { n: l }) + '</h2>';
    html += '<p class="lead' + (dim ? ' warn' : '') + '">' + (dim ? tr('Dust from the asteroid hides the sun: no light, no sugar.') : tr('Plants and algae make sugar from light. Light is one number for the whole planet, like oxygen.')) + '</p>';
    if (before && !G.after) html += '<p class="warn">' + tr('On day {d} the asteroid falls: Light drops to {n} %, and every garden, Meadow and plant makes almost no Sugar.', { d: lp.day, n: lp.light }) + '</p>';
    const rows = feeds();
    if (rows.length) {
      html += '<table class="tbl"><tbody><tr><th></th><th class="num">' + tr('Sugar a day from light') + '</th></tr>' + rows.map((r) => '<tr><td>' + r.name + '</td><td class="num ' + (r.n < r.full ? 'warn' : 'ok') + '">' +
        (r.n < r.full ? tr('{n} of {full}', { n: r.n, full: r.full }) : '+' + r.n) + '</td></tr>').join('') + '</tbody></table>';
    }
    html += '<p>' + tr('Every garden, Meadow and Flora\'s Nest makes Sugar × Light. Photosynthesis also makes the oxygen: in the dark the oxygen falls, and breathing goes on.') + '</p>';
    if (KINGDOMS[G.kingdom].trait.forest) html += '<p class="' + (dim ? 'warn' : 'grey') + '">' + tr('Forest grows round your colonies only while Light is {n} % or more.', { n: LIGHT_LOW }) + '</p>';
    if (dim) {
      const ns = nextStarve();
      html += '<p class="warn">' + (ns ? (ns.k === 0 ? tr('On day {d} the wild plant eaters starve: the herds leave the map. Then the hunters.', { d: ns.day }) : tr('On day {d} the wild hunters starve: they leave the map.', { d: ns.day }))
        : tr('The wild plant eaters and hunters starved. Only eaters of dead things, the small in burrows and the life of the deep are left.')) + '</p>';
      html += '<p>' + tr('The Sugar in your store is your seed bank now: spend it on creatures that live in the dark.') + '</p>';
    }
    if (Settings.get('science') === 'advanced') html += '<p class="fact">6CO<sub>2</sub> + 6H<sub>2</sub>O + ' + tr('light') + ' → C<sub>6</sub>H<sub>12</sub>O<sub>6</sub> + 6O<sub>2</sub></p>';
    html += '<p class="fact">' + tr('The sun is the source of almost all food: plants catch its light with green chlorophyll and make sugar from carbon dioxide and water. Plant eaters eat the plants, and hunters eat the plant eaters.') + '</p>';
    html += '<div class="decide"><button class="btn" data-act="surv">' + tr('Will survive') + '</button><button class="btn" data-act="threat">' + tr('Threat map') + '</button></div>';
    return { html, actions: { surv: () => UI.open('survival'), threat: () => UI.open('threat') } };
  };

  // ── the impact's part of the pulse window ──
  function pulseHtml(L) {
    if (!L) return '';
    let html = '<p class="warn"><b><span class="ico">' + icon(true) + '</span> ' + tr('Light {a} % → {b} %: plants and algae stop making sugar.', { a: L.was, b: L.now }) + '</b></p>';
    const cut = L.cols.map((e) => { const c = colonyById(e.col); return c ? tr('{name}: {a} → {b}', { name: colName(c), a: e.was, b: e.now }) : ''; }).filter(Boolean);
    if (cut.length) html += '<p class="warn">' + tr('Sugar a day from light: {list}.', { list: cut.join(', ') }) + '</p>';
    if (G.starve) html += '<p>' + tr('Tomorrow the wild plant eaters starve, in three days the hunters. Your creatures change only at the end.') + '</p>';
    const end = nextPulse();
    if (end && end.last) html += '<p>' + tr('In {n} days the dark winter: only creatures that live in 🌑 stay in your settlements.', { n: end.left }) + '</p>';
    return html;
  }

  // ── the threat card's lines for a step: 🌑 comes, or the Light falls ──
  function threatLines(k) {
    const P = catPulses(), p = P[k - 1];
    if (!p) return '';
    let html = '';
    if (p.light !== undefined && lightOn()) html += '<p class="warn">' + tr('Light falls to {n} %: plants make almost no Sugar, and the wild plant eaters and then the hunters starve.', { n: lightOf(p) }) + '</p>';
    const dark = Object.keys(chapterData().cat.changes).some((b) => { const a = condStage(b, k), w = condStage(b, k - 1); return a && a.includes('dark') && !(w && w.includes('dark')); });
    if (dark) html += '<p class="warn">' + tr('🌑 Dark: only creatures that eat dead things, wait as seeds, spores or eggs, or hide underground live on here.') + '</p>';
    return html;
  }

  // the reasons of a list of stacks, translated: "eats dead things, hides in a burrow"
  const reasons = (list) => darkReasons(list).map((w) => tr(w)).join(', ');

  // the survival list's line of a colony that the dark empties (or null: the list's own words)
  function survLine(e) {
    if (e.ok || !e.cond || !e.cond.includes('dark')) return null;
    const col = colonyById(e.colony), f = colonyFate(col), die = f.die.filter((s) => !tolOf(s).includes('dark'));
    const w = wayToLive(e.cond);
    return '<span class="warn">🌑 ' + (die.length ? tr('{list} need fresh food.', { list: die.map(Txt.count).join(', ') }) + ' ' : '') +
      tr('Put {n} creatures that live in the dark into the garrison: now {m}.', { n: SETTLE_MIN, m: e.n }) + '</span>' +
      (w ? ColonyUI.goBtn(w.kind === 'evolve' ? { kind: 'evolve', tier: w.tier } : { kind: 'build', key: 'nest' + w.tier, unit: w.u }) : '');
  }
  // the survival list's lead from day 3 of a chapter with 🌑
  function survLead() {
    if (!darkChapter() || G.after || G.day < 3) return '';
    return '<p class="warn">' + tr('At the end everything with light becomes 🌑 Dark: in each settlement and in the capital {n} creatures must live in the dark.', { n: SETTLE_MIN }) + '</p>';
  }

  // the result's words for a colony in the dark (or null)
  function fateText(e) {
    if (!e.cond || !e.cond.includes('dark')) return null;
    let t = '';
    if (e.live.length) t += tr('{list} lived through the dark: {why}.', { list: e.live.map(Txt.count).join(', '), why: reasons(e.live) || tr('the conditions here') });
    if (e.die.length) t += (t ? ' ' : '') + tr('{list} starved in the dark: they need fresh food.', { list: e.die.map(Txt.count).join(', ') });
    return t;
  }

  // the creature card's survival line in a chapter with 🌑
  function darkLine(u, v) {
    if (!darkChapter()) return '';
    const why = darkWhyOf(u);
    if (tolOf(u, v).includes('dark') && why) return '<p class="ok">🌑 ' + tr('Lives through the dark winter: {why}.', { why: tr(DARK_WHY_WORDS[why]) }) + '</p>';
    return '<p class="warn">🌑 ' + tr('Dies in the dark winter: it needs fresh food.') + '</p>';
  }

  // ── the dark week's toasts ──
  if (typeof GameEvents !== 'undefined') {
    GameEvents.on('starve', (rec) => {
      if (typeof Play !== 'undefined' && Play.skipping) return;
      const n = rec.gone.length;
      UI.toast((rec.k === 0 ? tr('No light, no plants: the wild plant eaters are starving.') : tr('Now the hunters starve: no plant eaters are left to eat.')) +
        ' ' + tr('Wild groups gone from the map: {n}.', { n }) + (rec.gone.some((g) => g.boss) ? ' ' + tr('The Master of the Era starved too.') : ''), 'warn');
      if (typeof Render !== 'undefined') Render.dirty();
    });
  }

  return { chip, icon, pulseHtml, threatLines, survLine, survLead, fateText, darkLine };
})();
