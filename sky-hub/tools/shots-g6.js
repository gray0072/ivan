'use strict';

// Sky Hub — round 6 · group 6's screens, a steps file for tools/cdp.js: an airline's offer card with its three terms (full fees, a discount, a partnership: the money in 12 / 36 / 60 months and
// the chips), the Airlines screen's "Who comes if…" with the exact blockers of the cargo airlines ("Needs a runway of 3 300 m: yours is 1 800 m · unlocks at rank 4 …"), the owner's ask
// line with the first A380 flight open and its "what is missing" line (a tap opens all of them), and the shop picker of a large international terminal with the reason under each brand — on
// a desktop (1280 × 720) and a phone in portrait (390 × 844), in English and (LANGS=en,ru,sv) in the other languages. After every picture it logs the elements whose text runs out of
// its box. Look at every picture.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-g6.js <out-dir> --limit 400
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
    const cut = !scrolls && own && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && !e.closest('.tools') && !e.closest('.tabs') && !e.classList.contains('askHow') && !e.classList.contains('askText');
    const off = own && (r.right > W + 1 || r.left < -1) && !e.closest('#mapLabels');
    if (cut || off) out.push((e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '')) +
      (cut ? ' cut ' + e.scrollWidth + '>' + e.clientWidth : ' off ' + Math.round(r.left) + '..' + Math.round(r.right)) + ' «' + e.textContent.trim().slice(0, 50) + '»');
  }
  return out.slice(0, 12).join(' | ');
})()`;

// a working airport (a large international terminal with its shops open), rank 5, money, a day of flights, an offer waiting from a national airline, the A380 ask open
const SETUP = (lang) => `(() => {
  Store.clearGame(); Store.setRecords({}); Store.setCheckpoints([]); setSound(false); Hints.setOn(false);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  preview = false; showGame(); startPlaying(); Month.setSpeed(0);
  MinimalAirport.build(); Construction.finishAll();
  game.money += 900 * MIO; game.rank = 5;
  const t = Terminal.list()[0]; t.kind = 'intl'; t.size = 2; t.build = null; Terminal.ensure(t);
  Month.skip();
  for (let i = 0; i < 10 && Object.keys(game.airlines).length < 2; i++) {
    game.offer = null; game.offerNext = game.month; const o = Airlines.makeOffer();
    if (o && AIRLINES[o.airline].kind !== 'business' && AIRLINES[o.airline].kind !== 'cargo') Actions.answerOffer('accept'); else game.offer = null;
  }
  game.offer = null; game.offerNext = game.month; game.declined = {};
  const ids = Object.keys(AIRLINES).filter((id) => AIRLINES[id].kind === 'national' && Airlines.flies(id) && !game.airlines[id] && Airlines.canCome(id));
  game.offer = ids.length ? (game.offer = null, game.offerNext = game.month, Airlines.makeOffer()) : null;
  Month.skip(); NightReport.hide(); Hud.clearBanner();
  Asks.state().open = []; Asks.state().done = {}; for (const a of ASKS) if (a.id !== 'a380' && a.id !== 'cargo') Asks.state().done[a.id] = { month: 0, grant: 0 };
  Asks.open(Asks.def('a380')); Asks.open(Asks.def('cargo'));
  while (game.phase === 'day' && game.clock < 12 * 60) Day.runTo(Math.min(12 * 60, game.clock + 30));
  focusCamera(); save(); I18N.set('${lang}');
  return 'airlines ' + Object.keys(game.airlines).length + ' · rank ' + game.rank + ' · offer ' + (game.offer ? game.offer.airline : 'none') + ' · asks ' + Asks.list().map((a) => a.id + ':' + a.how.length).join(',');
})()`;

module.exports = async (api) => {
  const { page, desktop, phone, ev, shot, sleep, log } = api;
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
    // the ask line: the first missing thing in one line, then all of them
    await snap('10-ask-line');
    await ev(`(() => { const h = document.querySelector('.askHow'); if (h) h.click(); })(); 1`);
    await sleep(500);
    await snap('11-ask-how-open');
    log(p('ask-how') + ': ' + await ev(`JSON.stringify(Asks.list().map((a) => a.id + ': ' + a.how.join(' / ')))`));
    // the offer card and "Who comes if…"
    await ev(`openScreen('airlines'); 1`);
    await sleep(700);
    await snap('20-airlines-offer');
    await ev(`(() => { const p = document.querySelector('#airlinesPanel, #alPanel, .screen.open .panel') || document.scrollingElement; const e = document.querySelector('.alList.who'); if (e) e.scrollIntoView({ block: 'start' }); })(); 1`);
    await sleep(400);
    await snap('21-who-comes');
    log(p('who') + ': ' + await ev(`JSON.stringify(Airlines.whoGroups().rows.map((r) => r.labels.join(', ') + ' — ' + r.text))`));
    await ev(`closeScreen(); 1`);
    // the shop picker
    await ev(`Cards.open(Terminal.list()[0]); 1`);
    await sleep(500);
    await ev(`(() => { const b = document.querySelector('[data-act^="shop:"]'); if (b) b.click(); })(); 1`);
    await sleep(500);
    await ev(`(() => { const e = document.querySelector('#card .brandPick'); if (e) e.scrollIntoView({ block: 'start' }); })(); 1`);
    await sleep(300);
    await snap('30-brand-picker');
    await ev(`Cards.close(); 1`);
  }
};
