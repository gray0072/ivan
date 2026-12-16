'use strict';

// Sky Hub — round 7 · К's screens, a steps file for tools/cdp.js: the meters' pop-up with each meter open (what it is made of, "To raise it" with
// its buttons, the locked line) at rank 2 after a played day and at rank 4 with worn runways and a fire category short, a "To raise it" button
// pressed (the place it opens), the night report with its meter links, and the Buy houses tool on a quiet house (its info panel and the tip of a
// drag over it) — in Russian on a phone in landscape (844 × 390) and in English on a desktop (1440 × 900). After every picture it logs the
// elements whose text runs out of its box. Look at every picture.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-meters.js <out-dir> --limit 500
//   SHOTS=phone,desktop (default both)

const SIZES = {
  phone: { w: 844, h: 390, touch: true, lang: 'ru' },
  desktop: { w: 1440, h: 900, touch: false, lang: 'en' }
};

const OVERFLOW = `(() => {
  const out = [], W = innerWidth;
  for (const e of document.querySelectorAll('#hudPop *, #nightCard *, #toolInfo *, #tip *')) {
    if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') continue;
    if (['svg', 'path', 'IMG'].includes(e.tagName) || e.closest('svg') || e.closest('g-ico')) continue;
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const cut = own && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && !/(auto|scroll)/.test(getComputedStyle(e).overflowY);
    const off = own && (r.right > W + 1 || r.left < -1);
    if (cut || off) out.push(e.tagName.toLowerCase() + (cut ? ' cut' : ' off') + ' «' + e.textContent.trim().slice(0, 40) + '»');
  }
  return out.slice(0, 8).join(' | ');
})()`;

// a game at a rank with a played day behind it (the meters have their causes), the night report put away
const START = (rank, lang) => `(() => {
  Store.clearGame(); Store.setRecords({}); Store.setCheckpoints([]); setSound(false); Hints.setOn(false);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  preview = false; showGame(); startPlaying(); Month.setSpeed(0);
  MinimalAirport.build(); Construction.finishAll();
  game.money += 3000 * MIO; Cheats.rank(${rank});
  Month.skip(); game.offer = null; Cheats.offer(); Actions.answerOffer('accept');
  Day.runTo(16 * 60); Month.skip(); NightReport.hide(); Hud.clearBanner();
  I18N.set('${lang}');
  return game.name + ' rank ' + game.rank;
})()`;
// the rank card the cheat brought up, put away (it is a screen: the pop-up would lie under it)
const CLOSE = `(() => { if (state === 'screen') closeScreen(); NightReport.hide(); Hud.clearBanner(); return state; })()`;

module.exports = async (api) => {
  const { page, desktop, phone, ev, shot, sleep, log } = api;
  const only = (process.env.SHOTS || 'phone,desktop').split(',');
  for (const name of only) {
    const S = SIZES[name];
    if (!S) continue;
    if (S.touch) await phone(S.w, S.h); else await desktop(S.w, S.h);
    await page('sky-hub', 2500);
    await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
    await sleep(400);
    const p = (n) => S.lang + '-' + name + '-' + n;
    const snap = async (n) => { await sleep(500); await shot(p(n)); const o = await ev(OVERFLOW); if (o) log('overflow ' + p(n) + ': ' + o); };
    const meters = async (tag, keys) => {
      for (const k of keys) {
        await ev(`(() => { Hud.closePop(); Hud.showMeter('${k}'); return 1; })()`);
        await snap(tag + '-' + k);
        log(p(tag + '-' + k) + ': ' + await ev(`document.querySelector('#hudPop .popM.on') ? document.querySelector('#hudPop .popM.on').innerText.replace(/\\n+/g, ' / ') : 'none'`));
      }
      await ev(`Hud.closePop(); 1`);
    };

    // rank 2 after a played day
    log(p('start') + ': ' + await ev(START(2, S.lang)));
    await sleep(1500);
    await ev(CLOSE);
    await meters('r2', ['safety', 'airlines', 'passengers', 'staff', 'neighbours']);

    // rank 4: worn runways, a fire category short (a 777 flying), high fees
    log(p('start4') + ': ' + await ev(START(4, S.lang)));
    await ev(`(() => { for (const b of game.buildings) if (b.type === 'runway') b.since = game.month - SAFETY_WEAR_MONTHS; const a = Object.keys(game.airlines)[0]; if (a) game.airlines[a].type = 'b77w'; game.charges.dom = 'high'; game.charges.intl = 'high'; return 1; })()`);
    await sleep(1500);
    await ev(CLOSE);
    await meters('r4', ['safety', 'airlines', 'passengers', 'staff', 'neighbours', 'green']);
    // a "To raise it" button pressed: the place it opens
    await ev(`(() => { Hud.showMeter('safety'); return 1; })()`);
    await sleep(600);
    log(p('press') + ': ' + await ev(`(() => { const b = document.querySelector('#hudPop [data-mgo]'); if (!b) return 'no button'; const t = b.textContent; b.click(); return t; })()`));
    await snap('r4-pressed');
    log(p('after press') + ': card ' + await ev(`!document.getElementById('card').hidden`) + ' · screen ' + await ev(`state + ' ' + (Screens.current || '')`) + ' · pop ' + await ev(`!document.getElementById('hudPop').hidden`));
    await ev(`(() => { Cards.close(); if (state === 'screen') closeScreen(); return 1; })()`);

    // the night report: its meters and "How to raise it" are links to the pop-up
    await ev(`(() => { game.meters.safety = SAFETY_WARN - 5; Month.skip(); return 1; })()`);
    await sleep(900);
    await snap('r4-night');
    log(p('night links') + ': ' + await ev(`[...document.querySelectorAll('#nightCard [data-act="meter"]')].map((b) => b.dataset.meter + ':' + b.textContent.trim()).join(' | ')`));
    await ev(`(() => { const b = document.querySelector('#nightCard [data-act="meter"][data-meter="safety"]'); if (b) b.click(); return 1; })()`);
    await snap('r4-night-to-pop');
    await ev(`(() => { Hud.closePop(); NightReport.hide(); return 1; })()`);

    // Buy houses on a quiet house: the info panel, then a drag over it
    const quiet = JSON.parse(await ev(`(() => {
      updateZones();
      const P = game.plot, cx = P.x + P.w / 2, cy = P.y + P.h / 2;
      let best = null;
      for (let i = 0; i < game.terrain.length; i++) {
        if (game.terrain[i] !== T_TOWN || run.noise[i] > 0) continue;
        const x = i % game.W, y = (i - x) / game.W, d = Math.hypot(x - cx, y - cy);
        if (!best || d < best.d) best = { x, y, d };
      }
      return JSON.stringify(best);
    })()`) || 'null');
    if (quiet) {
      await ev(`(() => { Iso.centerOn(${quiet.x + 0.5}, ${quiet.y + 0.5}, ${S.touch ? 0.7 : 0.9}); if (!BuildBar.isOpen) BuildBar.toggle(); BuildBar.pick('buyHouses'); return 1; })()`);
      await snap('houses-info');
      log(p('info') + ': ' + await ev(`document.getElementById('toolInfo').innerText.replace(/\\n+/g, ' / ')`));
      const s = JSON.parse(await ev(`JSON.stringify(Iso.mapToScreen(${quiet.x + 0.5}, ${quiet.y + 0.5}, 0))`));
      await ev(`Placing.onDragStart(${s[0]}, ${s[1]}, ${S.touch}); Placing.onDragMove(${s[0] + 1}, ${s[1] + 1}); 1`);
      await snap('houses-quiet-drag');
      log(p('tip') + ': ' + await ev(`document.getElementById('tip').innerText.replace(/\\n+/g, ' / ')`));
      await ev(`(() => { Placing.clear(); BuildBar.pick(null); return 1; })()`);
    } else log(p('houses') + ': no quiet house');
  }
};
