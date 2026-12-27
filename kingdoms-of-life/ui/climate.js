'use strict';

// Kingdoms of Life — chapter 6's climate and warm blood on the screen (session 16c; spec/chapter6.md › 9.2–9.3,
// sim/climate.js):
//   - ClimateUI.chip(): the HUD chip of a chapter with Temperature, a drawn thermometer and "27 °C" (the HUD's place of
//     chapter 5's Light chip); a tap opens the Temperature card (UI.views.temp): the steps of the chapter as a small
//     chart (the start and each pulse: its day, its °C as a bar, the CO₂ bar's value; today's 15 °C as a dotted bar),
//     why it gets colder (CO₂ → cold → snow stays → white ice), that it decides nothing (the pulses change the biomes),
//     what the warm-blooded creatures eat, the equation in Advanced, a fact, and the ways to the threat map and the stock;
//   - ClimateUI.pulseHtml(k): the pulse window's line "Temperature 27 °C → 20 °C, CO₂ × 4 → × 2.5";
//   - warm blood: ClimateUI.slotMark(s) (a hungry stack's mark on its slot: a drawn empty bowl and "−2"),
//     ClimateUI.battleLine(s) (the battle panel's line), ClimateUI.creatureLines(u, s) (the creature card: what it eats a
//     night, hungry since last night), ClimateUI.dayToast(warm) (the end of the day: who ate how much, who is hungry,
//     with the way to Sugar), ClimateUI.stockLine(flows) (the stock card under its table: who will be hungry tonight,
//     with the way to Sugar), ClimateUI.flowWho(e) (the stock card's "i": "Warm blood: <colony or Leader>");
//   - the mentor's hint `warmHungry` (data/hints.js) when tonight's Sugar will not feed them, with its one way out (the
//     Sugar building, else the stock card).
// The icons are inline SVG (no font glyph). Used by ui/hud.js, ui/cards.js, ui/troops.js, ui/creature.js,
// ui/battle.js, ui/results.js and game.js (the day's toast).

const ClimateUI = (() => {
  const deg = (t) => fmtNum(t) + '&nbsp;°C';
  const times = (x) => '×&nbsp;' + fmtDec(x, Number.isInteger(Math.round(x * 100) / 10) ? 1 : 2);

  // a thermometer in the text's size; its liquid red when warm, blue when cold
  function icon(t) {
    const warm = t === null || t === undefined || t >= TEMP_TODAY, col = warm ? '#ef5350' : '#42a5f5';
    const h = Math.max(2, Math.min(11, Math.round((t === null || t === undefined ? 20 : t) / 30 * 11)));
    return '<svg class="tempIco" viewBox="0 0 24 24" width="1.2em" height="1.2em" aria-hidden="true">' +
      '<path d="M9.5 4.5a2.5 2.5 0 0 1 5 0v9.3a4.5 4.5 0 1 1-5 0z" fill="#eef3f7" stroke="#6b7a88" stroke-width="1.4"/>' +
      '<rect x="11" y="' + (15 - h) + '" width="2" height="' + (h + 1) + '" fill="' + col + '"/><circle cx="12" cy="17.6" r="2.7" fill="' + col + '"/></svg>';
  }
  // an empty bowl: the mark of a hungry stack
  function bowl() {
    return '<svg class="bowlIco" viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true">' +
      '<path d="M3 11h18a9 7 0 0 1-18 0z" fill="#ffcc80" stroke="#8d5a1e" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 20h8" stroke="#8d5a1e" stroke-width="1.8" stroke-linecap="round"/></svg>';
  }

  // the HUD chip ('' in a chapter without Temperature)
  function chip() {
    if (typeof tempOn !== 'function' || !tempOn()) return '';
    const t = tempNow();
    return '<button class="chip temp' + (t < TEMP_TODAY ? ' cold' : '') + '" id="cTemp" title="' + esc(tr('Temperature: {n} °C', { n: t })) + '"><span class="ico">' + icon(t) + '</span><b>' + deg(t) + '</b></button>';
  }

  // the chart of the steps: one row a step, its bar from 0 to 30 °C; today's mean as a dotted bar
  function chart() {
    const steps = tempSteps(), max = 30, w = (t) => Math.max(4, Math.round(100 * Math.min(max, Math.max(0, t)) / max));
    let html = '<table class="tbl tempTbl"><tbody><tr><th></th><th class="num">' + tr('Day') + '</th><th>' + tr('Temperature') + '</th><th class="num">CO<sub>2</sub></th></tr>';
    for (const s of steps) {
      const name = s.i < 0 ? tr('At the start') : '<span class="ico">' + s.icon + '</span> ' + esc(tr(s.name));
      const co2 = s.now && typeof G.co2 === 'number' ? G.co2 : s.co2;
      html += '<tr class="' + (s.now ? 'now' : s.done ? 'past' : 'next') + '"><td>' + name + (s.now ? ' <small class="nowTag">' + tr('now') + '</small>' : '') + '</td><td class="num">' + s.day + '</td>' +
        '<td><span class="tBar"><i class="' + (s.temp < TEMP_TODAY ? 'cold' : 'warm') + '" style="width:' + w(s.temp) + '%"></i></span><b>' + deg(s.temp) + '</b></td>' +
        '<td class="num">' + (typeof co2 === 'number' ? times(co2) : '') + '</td></tr>';
    }
    html += '<tr class="today"><td>' + tr('Today, for comparison') + '</td><td class="num"></td><td><span class="tBar"><i class="dot" style="width:' + w(TEMP_TODAY) + '%"></i></span><b>≈&nbsp;' + deg(TEMP_TODAY) + '</b></td><td class="num">' + times(1) + '</td></tr>';
    return html + '</tbody></table>';
  }

  // ── the Temperature card ──
  UI.views.temp = () => {
    const t = tempNow(), np = nextPulse(), steps = tempSteps(), next = steps.find((s) => !s.done);
    let html = '<h2><span class="ico">' + icon(t) + '</span> ' + tr('Temperature: {n} °C', { n: t }) + '</h2>';
    html += '<p class="lead">' + tr('The mean temperature of the whole Earth. It falls step by step, as the carbon dioxide in the air falls.') + '</p>';
    html += chart();
    if (next && np && !G.after) html += '<p class="warn">' + tr('On day {d}: {name}. The Earth cools to {n} °C.', { d: next.day, name: esc(tr(next.name)), n: next.temp }) + '</p>';
    html += '<p>' + tr('Less CO₂ → colder → snow stays all summer → white ice sends the sunlight back → colder still.') + '</p>';
    html += '<p class="grey">' + tr('The temperature only tells why: the steps of the ice age change the biomes (the threat map). Your plants take a little CO₂ out of the air, but they cannot cool the planet.') + '</p>';
    const w = warmNow();
    if (w.stacks.length) html += '<p>' + tr('Your warm-blooded creatures burn {n} Sugar a night to stay warm, in any frost.', { n: fmtDec(w.food, 1) }) + '</p>';
    else html += '<p>' + tr('Warm-blooded creatures (mammals and birds) stay warm in any frost, but they burn Sugar every night.') + '</p>';
    if (Settings.get('science') === 'advanced') html += '<p class="fact">C<sub>6</sub>H<sub>12</sub>O<sub>6</sub> + 6O<sub>2</sub> → 6CO<sub>2</sub> + 6H<sub>2</sub>O + ' + tr('heat') + '</p>';
    html += '<p class="fact">' + tr('On the real Earth, rocks and buried plants took the CO₂ out of the air over millions of years.') + '</p>';
    html += '<div class="decide"><button class="btn" data-act="threat">' + tr('Threat map') + '</button><button class="btn" data-act="stock">' + tr('Atoms and molecules') + '</button></div>';
    return { html, cls: 'tempWin', actions: { threat: () => UI.open('threat'), stock: () => UI.open('stock') } };
  };

  // ── the pulse window's line: the temperature and the CO₂ of the step before and now ──
  function pulseHtml(k) {
    if (typeof tempOn !== 'function' || !tempOn()) return '';
    const P = catPulses(), p = P[k - 1];
    if (!p || typeof p.temp !== 'number') return '';
    let was = chapterData().temp, co2 = chapterData().co2Start;
    for (let i = 0; i < k - 1; i++) { if (typeof P[i].temp === 'number') was = P[i].temp; if (typeof P[i].co2 === 'number') co2 = P[i].co2; }
    return '<p><b><span class="ico">' + icon(p.temp) + '</span> ' + tr('Temperature {a} °C → {b} °C', { a: was, b: p.temp }) + '</b>' +
      (typeof p.co2 === 'number' && typeof co2 === 'number' ? ' · CO<sub>2</sub> ' + times(co2) + ' → ' + times(p.co2) : '') + '</p>';
  }

  // ── warm blood ──
  // a hungry stack's mark on its slot
  function slotMark(s) {
    return s && s.hungry ? '<span class="hg" title="' + esc(tr('Hungry: −{n} Attack', { n: HUNGRY_ATT })) + '">' + bowl() + '−' + HUNGRY_ATT + '</span>' : '';
  }
  // the battle panel's line of a hungry stack
  function battleLine(s) {
    return s && s.hungry ? '<br><span class="warn">' + bowl() + ' ' + tr('Hungry: no Sugar last night, −{n} Attack.', { n: HUNGRY_ATT }) + '</span>' : '';
  }
  // the creature card: what a warm creature eats a night (the stack's count), and its hunger
  function creatureLines(u, s) {
    if (typeof isWarm !== 'function' || !isWarm(u)) return '';
    const f = warmFoodOf(u);
    let html = '<p>' + tr('Warm blood: it eats {f} Sugar a night to stay warm.', { f: fmtDec(f, 2) }) + (s && s.n > 1 ? ' ' + tr('This stack of {n}: {t} a night.', { n: s.n, t: fmtDec(stackFood(s), 2) }) : '') + '</p>';
    if (s && s.hungry) html += '<p class="warn">' + bowl() + ' ' + tr('Hungry: no Sugar last night. −{n} Attack until a night it eats.', { n: HUNGRY_ATT }) + '</p>';
    return html;
  }
  // the name of an eater: a Leader's army or a colony
  function eaterName(e) {
    if (e.col) { const c = colonyById(e.col); return c ? esc(tr(colonyName(c))) : ''; }
    return esc(tr(e.who));
  }
  // the stock card's "i": "Warm blood: <colony or Leader>"
  function flowWho(e) { return tr('Warm blood: {name}', { name: '<b>' + eaterName(e) + '</b>' }); }
  // the way to more Sugar (the Sugar building of the capital; null when the way is only the night)
  function sugarGo() {
    const col = capital(), g = typeof sugarWay === 'function' ? sugarWay(col, 'warm') : null;
    // (sugarWay names the Algae Garden; a capital on land makes its Sugar in the Plant Meadow: the way goes there)
    if (g && g.kind === 'build' && g.key === 'garden' && !processFits(BUILDINGS.garden.process, col) && BUILDINGS.meadow && processFits(BUILDINGS.meadow.process, col)) return { kind: 'build', key: 'meadow' };
    return g && g.kind !== 'endDay' ? g : null;
  }
  // the stock card under its table: who will be hungry tonight, with the way to Sugar
  function stockLine(flows) {
    const h = flows && flows.sugar && flows.sugar.hungry;
    if (!h || !h.length) return '';
    return '<p class="warn">' + bowl() + ' ' + tr('Tonight the Sugar will not feed {list}: they will be hungry, −{n} Attack.', { list: h.map(eaterName).join(', '), n: HUNGRY_ATT }) + '</p>' +
      (sugarGo() ? '<div class="decide">' + ColonyUI.goBtns({ go: sugarGo(), missing: { sugar: 1 } }) + '</div>' : '');
  }
  // the end of the day: who ate how much, then who is hungry (a warn toast that leads to Sugar)
  function dayToast(w) {
    if (!w) return;
    const ate = w.ate.filter((e) => e.n > 0);
    if (ate.length) UI.toast(tr('Warm blood ate {n} Sugar tonight: {list}.', { n: w.used, list: ate.map((e) => eaterName(e) + '&nbsp;' + e.n).join(', ') }));
    if (w.hungry.length) {
      const go = sugarGo();
      UI.toast(tr('No Sugar for {list}: they are hungry, −{n} Attack until a night they eat.', { list: w.hungry.map(eaterName).join(', '), n: HUNGRY_ATT }), 'warn',
        () => (go ? ColonyUI.go(go) : UI.open('stock')));
    }
  }

  // the mentor's hint: tonight's Sugar will not feed the warm creatures (once a game; data/hints.js warmHungry)
  function hintCheck() {
    if (!G || G.result || G.battle || typeof warmPlan !== 'function' || (typeof Play !== 'undefined' && Play.skipping)) return;
    if (G.hints && G.hints.warmHungry) return;
    const f = dayFlows(), h = f.sugar.hungry;
    if (!h || !h.length) return;
    const go = sugarGo();
    Mentor.say('warmHungry', { list: h.map(eaterName).join(', '), a: HUNGRY_ATT }, () => (go ? ColonyUI.go(go) : UI.open('stock')));
  }
  if (typeof GameEvents !== 'undefined') {
    for (const ev of ['dayEnd', 'hired', 'built', 'transferred', 'joined']) GameEvents.on(ev, () => setTimeout(hintCheck, 0));
  }
  // the chip's tap (a listener of its own: game.js maps the older chips)
  if (typeof document !== 'undefined') document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('#cTemp'); if (b && G) UI.open('temp'); });

  return { chip, icon, bowl, pulseHtml, slotMark, battleLine, creatureLines, flowWho, stockLine, dayToast, hintCheck };
})();
