'use strict';

// Sky Hub — round 7 · group G's screens ("show a thing when it can matter", docs/game-ui.md rule 3), a steps file for tools/cdp.js. It puts the game into
// each state, logs what the screen shows and says FAIL where it is not what the rule wants, and takes a picture:
//   00 the first minute of a new game (the banner, the bar on the Terminals tab, the guide) — and the clock: a tool picked and put back keeps the start's
//      pause, the first thing built ends it;
//   10–15 the build bar at rank 1 on an empty site, every tab: the open tools and the next rank's, one chip "🔒 +N at rank K" for the later ones;
//   20 the Runways tab at rank 2 with one 1 800 m runway: 2 500 m "Lengthen: on its card", one chip "🔒 2nd runway: rank 4"; 21 a tap on it opens the card;
//   30 Finance at rank 1 (no Departments, no Analytics tab, no programmes); 31 Finance at rank 5 with 1 M: the programmes folded;
//   40 the first airline offer (one deal); 50 Airlines at rank 1 ("Who comes if…" with the later kinds in one line);
//   60 Development at rank 2 (at most DEV_NEXT_CHIPS chips + "and N more ▸"), 61 unfolded.
// Russian on a phone 844 × 390 and English on a desktop 1440 × 900 (RUNS=ru-phone,en-desktop). Look at every picture.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-reveal.js <out-dir> --limit 400

const RUNS = {
  'ru-phone': { lang: 'ru', w: 844, h: 390, touch: true },
  'en-desktop': { lang: 'en', w: 1440, h: 900, touch: false }
};

const BAR = `JSON.stringify({ tab: BuildBar.tab, tools: [...document.querySelectorAll('#tools .tool')].filter((b) => !b.hidden).map((b) => b.dataset.tool + (b.classList.contains('locked') ? '🔒' : '') + '=' + b.querySelector('.price').textContent),
  chip: [...document.querySelectorAll('#tools .toolMore')].filter((b) => !b.hidden).map((b) => b.textContent + ' →' + b.dataset.rank) })`;

const FRESH = (lang, hints) => `(() => {
  Store.clearGame(); Store.setRecords({}); Store.setCheckpoints([]); setSound(false); Hints.setOn(${hints ? 'true' : 'false'}); I18N.set('${lang}');
  NewGame.onStart({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  return 'ok';
})()`;

module.exports = async (api) => {
  const { page, desktop, phone, ev, shot, sleep, log } = api;
  const runs = (process.env.RUNS || 'ru-phone,en-desktop').split(',');
  const fail = (what, v) => log('FAIL ' + what + ' ' + v);
  for (const name of runs) {
    const R = RUNS[name];
    if (!R) continue;
    if (R.touch) await phone(R.w, R.h); else await desktop(R.w, R.h);
    await page('sky-hub', 2500);
    await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
    await sleep(400);
    const p = (n) => name + '-' + n;

    // ── 00: the first minute, and the clock ──
    log(p('fresh') + ': ' + await ev(FRESH(R.lang, true)));
    await sleep(1800);
    await shot(p('00-start'));
    const s0 = await ev(`JSON.stringify({ tab: BuildBar.tab, hold: run.startHold, speed: run.speed, clock: game.clock, banner: (document.getElementById('banner') || {}).textContent })`);
    log(p('start') + ': ' + s0);
    if (JSON.parse(s0).tab !== 'terminals') fail('the bar does not open on the Terminals tab', s0);
    await ev(`BuildBar.pick('terminalDom', true); 1`);
    await sleep(600);
    await ev(`BuildBar.pick(null); BuildBar.setTab('runways'); 1`);
    await sleep(2500);
    const s1 = await ev(`JSON.stringify({ hold: run.startHold, speed: run.speed, clock: game.clock })`);
    log(p('picked and put back') + ': ' + s1);
    if (JSON.parse(s1).clock !== JSON.parse(s0).clock || !JSON.parse(s1).hold) fail('the clock ran with nothing built', s1);
    await ev(`MinimalAirport.build(); 1`);
    await sleep(800);
    const s2 = await ev(`JSON.stringify({ hold: run.startHold, speed: run.speed })`);
    log(p('built') + ': ' + s2);
    if (JSON.parse(s2).hold || !JSON.parse(s2).speed) fail('the first building did not end the start pause', s2);

    // ── 10–15: the build bar at rank 1, an empty site ──
    await ev(FRESH(R.lang, false));
    await sleep(600);
    let i = 10;
    for (const tab of ['runways', 'terminals', 'apron', 'services', 'roads', 'other']) {
      await ev(`Hud.clearBanner(); BuildBar.setTab('${tab}'); BuildBar.refresh(); 1`);
      await sleep(300);
      const b = await ev(BAR);
      log(p('bar ' + tab) + ': ' + b);
      const o = JSON.parse(b);
      if (o.tools.some((t) => /🔒/.test(t) && !/(2|ранг 2|rang 2)$/.test(t))) fail('a tool of a rank beyond the next is shown at rank 1', tab);
      if (o.chip.length > 1) fail('more than one chip in a tab', tab);
      await shot(p(i++ + '-bar-' + tab));
    }

    // ── 20, 21: rank 2 with one runway ──
    await ev(`(() => { MinimalAirport.build(); Construction.finishAll(); game.rank = 2; game.money = 400 * MIO; Hud.clearBanner(); BuildBar.setTab('runways'); BuildBar.refresh(); return 1; })()`);
    await sleep(400);
    const rw = await ev(BAR);
    log(p('bar runways rank 2') + ': ' + rw);
    { const o = JSON.parse(rw); if (o.chip.length !== 1 || !o.tools.some((t) => /^runway2500=/.test(t)) || o.tools.some((t) => /^runway1800=|^runway3300=/.test(t))) fail('rank 2 runways tab', rw); }
    await shot(p('20-bar-runways-rank2'));
    await ev(`document.querySelector('#tools [data-tool="runway2500"]').click(); 1`);
    await sleep(700);
    const card = await ev(`JSON.stringify({ card: !document.getElementById('card').hidden, text: (document.getElementById('card').textContent || '').slice(0, 120) })`);
    log(p('tap 2500') + ': ' + card);
    if (!JSON.parse(card).card) fail('a tap on "Lengthen: on its card" did not open the runway card', card);
    await shot(p('21-runway-card'));
    await ev(`Cards.close(); 1`);

    // ── 30: Money at rank 1 (no tabs, no programmes, no Charts yet); 31: the Grand programmes at rank 5 ──
    await ev(`(() => { game.rank = 1; openScreen('finance'); return 1; })()`);
    await sleep(500);
    const ft = await ev(`JSON.stringify({ tabs: document.querySelectorAll('#financePanel .finTabs button').length, prog: !!document.querySelector('#financePanel .progTable'), charts: !!document.querySelector('#financePanel details[data-fold="charts"]') })`);
    log(p('finance rank 1') + ': ' + ft);
    { const o = JSON.parse(ft); if (o.tabs || o.prog || o.charts) fail('Money at rank 1 shows tabs, the programmes or the Charts', ft); }
    await shot(p('30-finance-rank1'));
    await ev(`(() => { closeScreen(); game.rank = 5; game.money = 1 * MIO; openScreen('programmes'); return 1; })()`);
    await sleep(500);
    const fp = await ev(`JSON.stringify({ screen: Screens.current, rows: document.querySelectorAll('#progPanel .progTable td.progName').length, n: Programmes.list().length, head: (document.querySelector('#progPanel .progHead') || {}).textContent, def: document.querySelectorAll('#progPanel .default').length })`);
    log(p('finance rank 5') + ': ' + fp);
    { const o = JSON.parse(fp); if (o.screen !== 'programmes' || o.rows !== o.n || o.def) fail('the Grand programmes screen: its own screen, one row a programme, no keyboard default', fp); }
    await shot(p('31-programmes-rank5'));
    await ev(`closeScreen(); 1`);

    // ── 40, 50: the first offer, Airlines at rank 1 ──
    await ev(FRESH(R.lang, false));
    await ev(`(() => { MinimalAirport.build(); Construction.finishAll(); game.rank = 1; game.offersMade = 0; game.offer = null; game.offerNext = game.month; Airlines.makeOffer(); Hud.clearBanner(); openScreen('airlines'); return 1; })()`);
    await sleep(700);
    const of = await ev(`JSON.stringify({ simple: !!document.querySelector('.offerTerms.simple'), buttons: [...document.querySelectorAll('#airlinesPanel [data-offer]')].map((b) => b.textContent), words: document.querySelector('#airlinesPanel .offer').textContent.split(/\\s+/).length })`);
    log(p('first offer') + ': ' + of);
    if (!JSON.parse(of).simple) fail('the first offer is not one deal', of);
    await shot(p('40-first-offer'));
    await ev(`(() => { const h = [...document.querySelectorAll('#airlinesPanel h3')].pop(); const w = document.querySelector('#airlinesPanel .who'); (w || h).scrollIntoView({ block: 'start' }); return 1; })()`);
    await sleep(300);
    log(p('who') + ': ' + await ev(`JSON.stringify([...document.querySelectorAll('#airlinesPanel .who .al .need, #airlinesPanel .whoLater')].map((e) => e.textContent))`));
    await shot(p('50-airlines-who-rank1'));
    await ev(`closeScreen(); 1`);

    // ── 60, 61: Development at rank 2 ──
    await ev(`(() => { game.rank = 2; game.offer = null; Hud.clearBanner(); openScreen('development'); return 1; })()`);
    await sleep(600);
    const dv = await ev(`JSON.stringify({ chips: [...document.querySelectorAll('#devPanel .devNext > .badge')].map((b) => b.textContent), more: (document.querySelector('#devPanel .devMore > summary') || {}).textContent })`);
    log(p('development rank 2') + ': ' + dv);
    if (JSON.parse(dv).chips.length > 5) fail('Development shows more than DEV_NEXT_CHIPS chips', dv);
    await shot(p('60-development-rank2'));
    await ev(`(() => { const s = document.querySelector('#devPanel .devMore > summary'); if (s) s.click(); return 1; })()`);
    await sleep(400);
    await shot(p('61-development-rank2-more'));
    await ev(`closeScreen(); 1`);
  }
};
