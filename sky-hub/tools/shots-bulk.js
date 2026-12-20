'use strict';

// Sky Hub — round 6 · group 5's screens, a steps file for tools/cdp.js: the terminal card of a large terminal with its one buy button per desk kind (round 7 · Д+Е, rule 13:
// "Buy all (N)" when the money covers all, else "Buy 10", else "Buy 1" — the check-in counters), the result of each step, the button when the money covers only three, the
// jet bridges' row (every contact stand, 2026-12-20: "Buy all" with the money, then dim with what is short) and a fuel farm's trucks; and the Development screen — "Best things to do
// now" at the top, then the folds closed, then opened — on a desktop (1280 × 720) and a phone in portrait (390 × 844), in English and (LANGS=en,ru,sv) in the other languages. After
// every picture it logs the elements whose text runs out of its box. Look at every picture.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-bulk.js <out-dir> --limit 400
//   LANGS=en,ru,sv (default en), SHOTS=desktop,portrait (default both)

const SIZES = {
  desktop: { w: 1280, h: 720, touch: false },
  portrait: { w: 390, h: 844, touch: true }
};

const OVERFLOW = `(() => {
  const out = [], W = innerWidth;
  for (const e of document.querySelectorAll('body *')) {
    if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') continue;
    if (['CANVAS', 'svg', 'path', 'IMG', 'INPUT', 'OPTION', 'SELECT'].includes(e.tagName) || e.closest('svg') || e.closest('g-ico')) continue;
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const cs = getComputedStyle(e);
    const scrolls = /(auto|scroll)/.test(cs.overflowX + cs.overflowY);
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const cut = !scrolls && own && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && !e.closest('.tools') && !e.closest('.tabs');
    const off = own && (r.right > W + 1 || r.left < -1) && !e.closest('#mapLabels');
    if (cut || off) out.push((e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '')) +
      (cut ? ' cut ' + e.scrollWidth + '>' + e.clientWidth : ' off ' + Math.round(r.left) + '..' + Math.round(r.right)) + ' «' + e.textContent.trim().slice(0, 50) + '»');
  }
  return out.slice(0, 12).join(' | ');
})()`;

// a working airport whose domestic terminal is large (many counters and lanes left to buy), a fuel farm, rank 4, money, a day of flights
const SETUP = (lang) => `(() => {
  Store.clearGame(); Store.setRecords({}); Store.setCheckpoints([]); setSound(false); Hints.setOn(false);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  preview = false; showGame(); startPlaying(); Month.setSpeed(0);
  MinimalAirport.build(); Construction.finishAll();
  game.money += 900 * MIO; game.rank = 4;
  const t = Terminal.list()[0]; t.size = 2; t.build = null; Terminal.ensure(t); Reserve.arrange(t);   // (the stands into the gates: three contact stands for the jet bridges' row)
  addBuilding({ type: 'fuel', x: 2, y: 2, w: 3, h: 2, dir: 0, value: 15 * MIO });
  Month.skip();
  if (game.offer) Actions.answerOffer('accept');
  for (let i = 0; i < 10 && Object.keys(game.airlines).length < 3; i++) {
    game.offer = null; game.offerNext = game.month; const o = Airlines.makeOffer();
    if (o && AIRLINES[o.airline].kind !== 'business' && AIRLINES[o.airline].kind !== 'cargo') Actions.answerOffer('accept'); else game.offer = null;
  }
  Month.skip(); NightReport.hide(); Hud.clearBanner();
  while (game.phase === 'day' && game.clock < 12 * 60) Day.runTo(Math.min(12 * 60, game.clock + 30));
  Flights.updatePos(Month.now()); Vehicles.updatePos(Month.now());
  focusCamera(); save(); I18N.set('${lang}');
  return 'airlines ' + Object.keys(game.airlines).length + ' · rank ' + game.rank + ' · counters ' + t.desks.counters + ' of ' + Terminal.max(t).counters;
})()`;

module.exports = async (api) => {
  const { page, desktop, phone, ev, shot, click, tap, sleep, log } = api;
  const langs = (process.env.LANGS || 'en').split(',');
  const only = (process.env.SHOTS || 'desktop,portrait').split(',');
  for (const lang of langs) for (const name of only) {
    const S = SIZES[name];
    if (!S) continue;
    if (S.touch) await phone(S.w, S.h); else await desktop(S.w, S.h);
    await page('sky-hub', 2500);
    await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
    await sleep(400);
    const p = (n) => lang + '-' + name + '-' + n;
    const snap = async (n) => { await shot(p(n)); const o = await ev(OVERFLOW); if (o) log('overflow ' + p(n) + ': ' + o); };
    log(p('setup') + ': ' + await ev(SETUP(lang)));
    await sleep(1200);
    // the terminal's card, scrolled to the counters
    const scrollTo = async (sel) => { await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (e) e.scrollIntoView({ block: 'start' }); })(); 1`); await sleep(300); };
    await ev(`Cards.open(Terminal.list()[0]); 1`);
    await sleep(500);
    await scrollTo('#card .desks');
    await snap('10-card-desks');
    const bar = () => ev(`(() => { const b = document.querySelector('#banner, .banner'); return b ? b.textContent.trim() : ''; })()`);
    // the counters' one button (money for all: "Buy all"); with money for ten and a bit: "Buy 10"
    const btn = `document.querySelector('#card [data-act^="buyn:counters:"]')`;
    log(p('step-rich') + ': ' + await ev(`(() => { const b = ${btn}; return b ? b.dataset.act + ' · ' + b.textContent : 'no button'; })()`));
    await ev(`game.money = Math.round(DESK_PRICE.counters * priceMul() * 10.5); Cards.refresh(); 1`);
    await sleep(300);
    log(p('buy10') + ': ' + await ev(`(() => { const b = ${btn}; if (!b || b.dataset.act !== 'buyn:counters:10') return 'not Buy 10: ' + (b && b.dataset.act); b.click(); return Terminal.list()[0].desks.counters + ' counters'; })()`));
    await sleep(400);
    log(p('banner') + ': ' + await bar());
    await scrollTo('#card .desks');
    await snap('11-after-buy10');
    // Buy all with the money for only a few
    await ev(`game.money = Math.round(DESK_PRICE.counters * priceMul() * 3.5); Cards.refresh(); 1`);
    await sleep(400);
    await snap('12-money-for-3');
    log(p('step-poor') + ': ' + await ev(`(() => { const b = ${btn}; if (!b) return 'no button'; return b.dataset.act + (b.disabled ? ' disabled: ' : ' enabled: ') + b.textContent; })()`));
    await ev(`game.money = 900 * MIO; Cards.refresh(); 1`);
    await sleep(300);
    log(p('buyall') + ': ' + await ev(`(() => { const b = ${btn}; if (!b || b.dataset.act !== 'buyn:counters:all') return 'not Buy all: ' + (b && b.dataset.act); b.click(); return Terminal.list()[0].desks.counters + ' of ' + Terminal.max(Terminal.list()[0]).counters; })()`));
    await sleep(400);
    log(p('banner2') + ': ' + await bar());
    await scrollTo('#card .desks');
    await snap('13-after-buy-all');
    // the jet bridges' row: every contact stand (2026-12-20); with the money "Buy all (N)", with money for two it stays, dim with what is short
    const bridgesRow = `(() => [...document.querySelectorAll('#card [data-act^="bridges:"]')].map((b) => b.dataset.act + (b.disabled ? ' disabled: ' : ' enabled: ') + b.textContent).join(' | ') || 'no row')()`;
    await ev(`Cards.refresh(); 1`);
    await sleep(400);
    await scrollTo('#card [data-act^="bridges:"]');
    await snap('20-card-bridges');
    log(p('bridges-rich') + ': ' + await ev(bridgesRow));
    await ev(`game.money = Math.round(BUILDINGS.standC.upgrades.bridge.price * priceMul() * 2.5); Cards.refresh(); 1`);
    await sleep(400);
    await scrollTo('#card [data-act^="bridges:"]');
    await snap('21-card-bridges-poor');
    log(p('bridges-poor') + ': ' + await ev(bridgesRow));
    await ev(`game.money = 900 * MIO; Cards.close(); 1`);
    // the fuel farm's trucks
    await ev(`Cards.open(game.buildings.find((b) => b.type === 'fuel')); 1`);
    await sleep(500);
    await snap('30-card-fuel');
    await ev(`Cards.close(); 1`);
    // the Development screen
    await ev(`game.stats.firstFlight = game.stats.firstFlight || 1; openScreen('development'); 1`);
    await sleep(600);
    await snap('40-development-top');
    await ev(`document.querySelector('#devPanel').scrollTop = 99999; 1`);
    await sleep(300);
    await snap('41-development-folds');
    await ev(`(() => { const d = document.querySelectorAll('#devPanel details.devFold'); for (const x of d) { if (x.dataset.fold === 'pays' || x.dataset.fold === 'notworth' || x.dataset.fold === 'lock5') x.open = true; } })(); 1`);
    await sleep(400);
    await snap('42-development-opened');
    log(p('advice') + ': ' + await ev(`JSON.stringify(Advice.top().map((r) => r.kind + ' · ' + r.title + ' · ' + r.why))`));
    await ev(`closeScreen(); 1`);
  }
};
