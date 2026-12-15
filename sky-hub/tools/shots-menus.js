'use strict';

// Sky Hub — round 7 · group В's screens (the menus regrouped: 🪙 Money, 👷 Services, 🏆 Grand programmes, the pause; docs/game-ui.md rules 1, 3, 5,
// 6, 12), a steps file for tools/cdp.js. It puts the game into each state, logs what the screen shows, says FAIL where it is not what the group
// wants, and takes a picture:
//   00 the HUD at rank 1 (no 👷 button), 01 at rank 2 (the 👷 button, glowing until first opened);
//   10 Services at rank 2 with no team (the callout, the busiest first, one action a row); 11 the team hint's button landing on the busiest row;
//   20 Services at rank 3: teams, a system, a failure (the failed service first), 21 a row unfolded with "More about the team" open;
//   30 Services at rank 5 (chiefs, a strike next, the technical service last);
//   40 Money at rank 1 before the first night (no tabs, no "this month" zeros); 41 Money at rank 4 after a few months, 42 its folds and Charts open;
//   50 the Grand programmes at rank 5 (one line "Each: … · you have …", the table, no keyboard default); 51 Development's header with its button;
//   60 the pause (no Finance button).
// Russian on a phone 844 × 390 and English on a desktop 1440 × 900 (RUNS=ru-phone,en-desktop). Look at every picture.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-menus.js <out-dir> --limit 400

const RUNS = {
  'ru-phone': { lang: 'ru', w: 844, h: 390, touch: true },
  'en-desktop': { lang: 'en', w: 1440, h: 900, touch: false }
};

const FRESH = (lang) => `(() => {
  Store.clearGame(); Store.setRecords({}); Store.setCheckpoints([]); setSound(false); Hints.setOn(false); I18N.set('${lang}');
  NewGame.onStart({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  MinimalAirport.build(); Construction.finishAll(); Hud.clearBanner();
  return 'ok';
})()`;

// what the Services screen shows: the rows in order with their one action, the open row, the summary line
const SVC = `JSON.stringify({ screen: Screens.current, sum: (document.querySelector('#servicesPanel .svcSum') || {}).textContent,
  rows: [...document.querySelectorAll('#servicesPanel .svc')].map((r) => r.dataset.dom + (r.classList.contains('open') ? '*' : '') + ':' + ((r.querySelector('.svcAct') || {}).textContent || '').trim()),
  defaults: document.querySelectorAll('#servicesPanel .default').length })`;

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
    const btnSize = async (sel) => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (!b || b.offsetParent === null) return null; const r = b.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; })()`);

    // ── 00, 01: the HUD at ranks 1 and 2 ──
    log(p('fresh') + ': ' + await ev(FRESH(R.lang)));
    await ev(`Month.setSpeed(0); game.rank = 1; 1`);
    await sleep(900);
    const h1 = await ev(`JSON.stringify({ btn: !document.getElementById('servicesBtn').hidden })`);
    log(p('hud rank 1') + ': ' + h1);
    if (JSON.parse(h1).btn) fail('the 👷 button shows at rank 1', h1);
    await shot(p('00-hud-rank1'));
    await ev(`(() => { game.rank = 2; game.money = 300 * MIO; game.ui = game.ui || {}; game.ui.servicesSeen = false; Hud.clearBanner(); return 1; })()`);
    await sleep(900);
    const h2 = await ev(`(() => { const b = document.getElementById('servicesBtn'); return JSON.stringify({ btn: !b.hidden, glow: b.className, fits: [...document.querySelectorAll('#hud button')].filter((x) => x.offsetParent !== null).every((x) => { const r = x.getBoundingClientRect(); return r.right <= innerWidth + 1 && r.bottom <= innerHeight; }) }); })()`);
    log(p('hud rank 2') + ': ' + h2 + ' size ' + JSON.stringify(await btnSize('#servicesBtn')));
    { const o = JSON.parse(h2); if (!o.btn || !/glow/.test(o.glow) || !o.fits) fail('the 👷 button at rank 2: shown, glowing, the HUD fits', h2); }
    await shot(p('01-hud-rank2'));

    // ── 10, 11: Services at rank 2, no team; the team hint's button ──
    await ev(`document.getElementById('servicesBtn').click(); 1`);
    await sleep(600);
    const s10 = await ev(SVC);
    log(p('services rank 2') + ': ' + s10);
    { const o = JSON.parse(s10); if (o.screen !== 'services' || o.defaults || !o.rows.length) fail('Services at rank 2', s10); }
    log(p('seen') + ': ' + await ev(`JSON.stringify({ seen: game.ui.servicesSeen, glow: document.getElementById('servicesBtn').className })`));
    await shot(p('10-services-rank2'));
    await ev(`closeScreen(); OpsCenter.openHire(); 1`);
    await sleep(600);
    const s11 = await ev(`JSON.stringify({ screen: Screens.current, busiest: (Systems.busiest() || {}).dom, open: [...document.querySelectorAll('#servicesPanel .svc.open')].map((r) => r.dataset.dom), top: (() => { const r = document.querySelector('#servicesPanel .svc.open'); return r ? Math.round(r.getBoundingClientRect().top) : null; })() })`);
    log(p('hint lands') + ': ' + s11);
    { const o = JSON.parse(s11); if (o.screen !== 'services' || o.open.indexOf(o.busiest) < 0) fail('the team hint does not land on the busiest row unfolded', s11); }
    await shot(p('11-services-hint-lands'));
    await ev(`closeScreen(); 1`);

    // ── 20, 21: rank 3: teams, a system, a failure ──
    await ev(`(() => {
      game.rank = 3; game.money = 2000 * MIO;
      for (const d of ['stands', 'turnaround', 'checkin', 'security', 'baggage']) if (!Systems.locked(d, 1)) Actions.hireTeam(d);
      for (const id of People.list()) if (!People.dept(id).chief && People.candidates(id).length && id !== 'security') Actions.hireChief(id, 1);
      Actions.buySystem('checkin', 'retrain'); Systems.fail('checkin', 'breakdown'); Hud.clearBanner(); return 1; })()`);
    await sleep(600);
    await ev(`openScreen('services'); 1`);
    await sleep(600);
    const s20 = await ev(SVC);
    log(p('services rank 3') + ': ' + s20);
    { const o = JSON.parse(s20); if (!/^checkin/.test(o.rows[0] || '')) fail('the failed service is not the first row', s20); }
    await shot(p('20-services-rank3'));
    await ev(`(() => { const b = document.querySelector('#servicesPanel [data-ops="open:stands"]'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); return 1; })()`);
    await sleep(300);
    await ev(`(() => { const d = document.querySelector('#servicesPanel .svc[data-dom="stands"] details[data-team]'); if (d) d.open = true; const r = document.querySelector('#servicesPanel .svc[data-dom="stands"]'); if (r) r.scrollIntoView({ block: 'start' }); return 1; })()`);
    await sleep(400);
    log(p('row unfolded') + ': ' + await ev(`(document.querySelector('#servicesPanel .svc[data-dom="stands"]') || {}).textContent.slice(0, 300)`));
    await shot(p('21-services-row-team'));
    await ev(`closeScreen(); 1`);

    // ── 30: rank 5 ──
    await ev(`(() => {
      game.day.down = {}; game.rank = 5; game.money = 3000 * MIO;
      for (const d of Systems.ids()) if (!Systems.level(d) && !Systems.locked(d, 1)) Actions.hireTeam(d);
      for (const id of People.list()) if (!People.dept(id).chief && People.candidates(id).length) Actions.hireChief(id, 1);
      Actions.buySystem('security', 'retrain'); Actions.setService(1); Hud.clearBanner(); return 1; })()`);
    await sleep(400);
    await ev(`openScreen('services'); 1`);
    await sleep(600);
    const s30 = await ev(SVC);
    log(p('services rank 5') + ': ' + s30);
    { const o = JSON.parse(s30); if (o.rows[o.rows.length - 1].indexOf('service') !== 0) fail('the technical service is not the last row', s30); }
    await shot(p('30-services-rank5'));
    for (const sel of ['#servicesPanel .svcAct button', '#servicesPanel .svcName', '#servicesPanel [data-act="close"]']) log(p('size ' + sel) + ': ' + JSON.stringify(await btnSize(sel)));
    await ev(`closeScreen(); 1`);

    // ── 40–42: Money ──
    await ev(FRESH(R.lang));
    await ev(`Month.setSpeed(0); 1`);
    await ev(`openScreen('finance'); 1`);
    await sleep(600);
    const m40 = await ev(`JSON.stringify({ screen: Screens.current, tabs: document.querySelectorAll('#financePanel .finTabs').length, sum: (document.querySelector('#financePanel .finSum') || {}).textContent, folds: [...document.querySelectorAll('#financePanel details[data-fold]')].map((d) => d.dataset.fold), heads: [...document.querySelectorAll('#financePanel th')].map((t) => t.textContent) })`);
    log(p('money rank 1') + ': ' + m40);
    { const o = JSON.parse(m40); if (o.tabs || o.folds.indexOf('charts') >= 0) fail('Money at rank 1: tabs or Charts', m40); }
    await shot(p('40-money-rank1'));
    await ev(`closeScreen(); 1`);
    await ev(`(() => { game.rank = 4; game.money = 500 * MIO; for (let i = 0; i < 3; i++) { Month.night(); NightReport.hide(); Month.dawn(); } Hud.clearBanner(); return 1; })()`);
    await sleep(600);
    await ev(`openScreen('finance'); 1`);
    await sleep(600);
    const m41 = await ev(`JSON.stringify({ sum: (document.querySelector('#financePanel .finSum') || {}).textContent, folds: [...document.querySelectorAll('#financePanel details[data-fold]')].map((d) => d.dataset.fold) })`);
    log(p('money rank 4') + ': ' + m41);
    if (JSON.parse(m41).folds.indexOf('charts') < 0) fail('Money at rank 4 has no Charts', m41);
    await shot(p('41-money-rank4'));
    await ev(`(() => { for (const d of document.querySelectorAll('#financePanel details[data-fold]')) d.open = true; const c = document.querySelector('#financePanel details[data-fold="out"]'); if (c) c.scrollIntoView({ block: 'start' }); return 1; })()`);
    await sleep(400);
    await shot(p('42-money-folds'));
    await ev(`(() => { const c = document.querySelector('#financePanel details[data-fold="charts"]'); if (c) c.scrollIntoView({ block: 'start' }); return 1; })()`);
    await sleep(300);
    await shot(p('43-money-charts'));
    await ev(`closeScreen(); 1`);

    // ── 50, 51: the Grand programmes, Development's header ──
    await ev(`(() => { game.rank = 5; game.money = 40 * MIO; Hud.clearBanner(); return 1; })()`);
    await ev(`openScreen('programmes'); 1`);
    await sleep(600);
    const g50 = await ev(`JSON.stringify({ screen: Screens.current, head: (document.querySelector('#progPanel .progHead') || {}).textContent, rows: [...document.querySelectorAll('#progPanel .progTable tr')].map((r) => r.textContent.slice(0, 120)), def: document.querySelectorAll('#progPanel .default').length, inf: /Infinity/.test(document.getElementById('progPanel').textContent) })`);
    log(p('programmes') + ': ' + g50);
    { const o = JSON.parse(g50); if (o.screen !== 'programmes' || o.def || o.inf || !o.head) fail('the Grand programmes screen', g50); }
    await shot(p('50-programmes-rank5'));
    await ev(`closeScreen(); openScreen('development'); 1`);
    await sleep(600);
    log(p('development') + ': ' + await ev(`JSON.stringify({ btn: !!document.querySelector('#devPanel [data-programmes]') })`));
    await shot(p('51-development-header'));
    await ev(`(() => { const b = document.querySelector('#devPanel [data-programmes]'); if (b) b.click(); return Screens.current; })()`);
    await sleep(400);
    log(p('development → programmes') + ': ' + await ev(`Screens.current`));
    await ev(`closeScreen(); 1`);

    // ── 60: the pause ──
    await ev(`document.getElementById('pauseBtn').click(); 1`);
    await sleep(500);
    const pz = await ev(`JSON.stringify([...document.querySelectorAll('#pausePanel button')].filter((b) => b.offsetParent !== null).map((b) => b.textContent.trim()))`);
    log(p('pause') + ': ' + pz);
    await shot(p('60-pause'));
  }
};
