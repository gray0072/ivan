'use strict';

// Sky Hub — round 6 · group 3's screens, a steps file for tools/cdp.js: the build bar's info panel (a stand E, the bus stop, the jet-bridge stand, the cargo terminal now
// in the Terminals tab, a locked tool, a tool the money cannot pay), the card of the car park (its income and costs), of a stand (the jet bridge), of the office block,
// of a terminal (its load at the busiest hour, the Expand button with its price and what is lacking) — on a desktop (1280 × 720) and a phone in portrait (390 × 844), in
// English and (LANGS=en,ru,sv) in the other languages. After every picture it logs the elements whose text runs out of its box. Look at every picture.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-info.js <out-dir> --limit 400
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

// a working airport with a car park, a hotel, an office block, a bus stop, a stand E with and without a jet bridge, a cargo terminal, money for it and a day of flights
const SETUP = (lang) => `(() => {
  Store.clearGame(); Store.setRecords({}); Store.setCheckpoints([]); setSound(false); Hints.setOn(false);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  preview = false; showGame(); startPlaying(); Month.setSpeed(0);
  MinimalAirport.build(); Construction.finishAll();
  game.money += 900 * MIO; game.rank = 3;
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
  return 'airlines ' + Object.keys(game.airlines).length + ' · rank ' + game.rank;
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
    const pick = async (id) => { await ev(`BuildBar.pick(${JSON.stringify(id)}, true); 1`); await sleep(450); };
    // a tool picked from the bar: the info panel says why and when, what it gives now
    for (const [i, id] of ['standE', 'busStop', 'cargo', 'offices', 'terminalIntl', 'rail', 'towerL', 'fence'].entries()) {
      await pick(id);
      await snap('1' + i + '-tool-' + id);
    }
    // a locked tool: tapped, the panel says what it is for and when it opens
    await ev(`game.rank = 1; BuildBar.refresh(); 1`);
    await pick('rail');
    await snap('20-locked-rail');
    await ev(`game.rank = 3; BuildBar.pick(null); 1`);
    // a tool the money cannot pay
    await ev(`game.money = 4 * MIO; BuildBar.refresh(); 1`);
    await pick('terminalDom');
    await snap('21-poor-terminal');
    await ev(`BuildBar.pick(null); game.money = 900 * MIO; 1`);
    // the cards: an office block, a hotel, a bus stop and a cargo terminal put on the first free place each, a stand E with its jet bridge
    log(p('put') + ': ' + await ev(`(() => { const out = []; for (const id of ['offices', 'hotel', 'busStop', 'cargo', 'standE']) { let done = false; for (let y = 0; y < game.H && !done; y++) for (let x = 0; x < game.W && !done; x++) for (let d = 0; d < 4 && !done; d++) { const c = placeCheck(id, { x, y, dir: d }); if (c.ok) { const r = Actions.place(id, { x, y, dir: d }); if (r.ok) { done = true; out.push(id); } } } } Construction.finishAll(); return out.join(','); })()`));
    await ev(`Cards.open(game.buildings.find((b) => b.type === 'parking')); 1`);
    await sleep(500);
    await snap('30-card-parking');
    await ev(`Cards.open(game.buildings.find((b) => b.type === 'standC')); 1`);
    await sleep(500);
    await snap('31-card-stand');
    for (const t of ['offices', 'busStop', 'cargo', 'standE']) {
      await ev(`Cards.open(game.buildings.find((b) => b.type === '${t}') || game.buildings[0]); 1`);
      await sleep(500);
      await snap('31-card-' + t);
    }
    await ev(`Cards.open(game.buildings.find((b) => b.type === 'terminal')); 1`);
    await sleep(500);
    await snap('32-card-terminal');
    await ev(`game.money = 5 * MIO; Cards.refresh(); 1`);
    await sleep(500);
    await snap('33-card-terminal-poor');
    await ev(`Cards.close(); game.money = 900 * MIO; 1`);
  }
};
