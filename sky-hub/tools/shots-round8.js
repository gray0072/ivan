'use strict';

// Sky Hub — round 8's screens, a steps file for tools/cdp.js: (pop) the meters' pop-up opened while the red alert chip shows (a Safety closure) — the pop-up
// lies under the HUD's left row, never over the chip; (edge) a small domestic terminal with a stand in hand — the open middle of its airside edge lit blue,
// the closed rest amber — a stand's ghost on the closed part with its refusal, the terminal's card (Apron at the terminal: 4 of 8 places open, Medium size: 6
// of 8 open), Expand's line, a closed stand's card at a terminal still built; (offers) Airlines and Development while the stands are past
// OFFER_SLOW / OFFER_STOP — in Russian on a phone in landscape (844 × 390) and in English on a desktop (1440 × 900). Look at every picture.
//
//   node --experimental-websocket tools/cdp.js sky-hub/tools/shots-round8.js <out-dir> --limit 400
//   SHOTS=phone,desktop (default both) · PARTS=pop,edge,offers (default all)

const SIZES = {
  phone: { w: 844, h: 390, touch: true, lang: 'ru' },
  desktop: { w: 1440, h: 900, touch: false, lang: 'en' }
};

const START = (rank, lang) => `(() => {
  Store.clearGame(); Store.setRecords({}); Store.setCheckpoints([]); setSound(false); Hints.setOn(false);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium', name: 'Norrvik', code: 'NRV' });
  preview = false; showGame(); startPlaying(); Month.setSpeed(0);
  MinimalAirport.build(); Construction.finishAll();
  game.money += 3000 * MIO; Cheats.rank(${rank});
  Month.skip(); game.offer = null; Cheats.offer(); Actions.answerOffer('accept');
  Day.runTo(10 * 60); NightReport.hide(); Hud.clearBanner();
  I18N.set('${lang}');
  return game.name + ' rank ' + game.rank;
})()`;
const CLOSE = `(() => { if (state === 'screen') closeScreen(); NightReport.hide(); Hud.clearBanner(); Cards.close(); return state; })()`;

module.exports = async (api) => {
  const { page, desktop, phone, ev, shot, sleep, log } = api;
  const only = (process.env.SHOTS || 'phone,desktop').split(','), parts = (process.env.PARTS || 'pop,edge,offers').split(',');
  for (const name of only) {
    const S = SIZES[name];
    if (!S) continue;
    if (S.touch) await phone(S.w, S.h); else await desktop(S.w, S.h);
    await page('sky-hub', 2500);
    await ev(`(() => { const s = document.createElement('script'); s.src = 'tools/minimal-airport.js'; document.head.appendChild(s); })(); 1`);
    await sleep(400);
    const p = (n) => S.lang + '-' + name + '-' + n;
    const snap = async (n) => { await sleep(500); await shot(p(n)); };

    if (parts.includes('pop')) {
      log(p('start') + ': ' + await ev(START(2, S.lang)));
      await sleep(1200); await ev(CLOSE);
      await ev(`(() => { const r = game.buildings.find((b) => b.type === 'runway'); game.safety.closed = { id: r.id, what: 'runway', why: 'wear' }; return 1; })()`);
      await sleep(900);
      await snap('alert');
      await ev(`(() => { Hud.showMeter('safety'); return 1; })()`);
      await snap('alert-pop');
      log(p('overlap') + ': ' + await ev(`(() => { const a = document.getElementById('alertChip').getBoundingClientRect(), q = document.getElementById('hudPop').getBoundingClientRect();
        if (document.getElementById('alertChip').hidden) return 'no alert';
        return (a.right > q.left && a.left < q.right && a.bottom > q.top && a.top < q.bottom) ? 'OVERLAP alert ' + JSON.stringify([a.left, a.top, a.right, a.bottom]) + ' pop ' + JSON.stringify([q.left, q.top, q.right, q.bottom]) : 'clear'; })()`));
      await ev(`(() => { Hud.closePop(); game.safety.closed = null; return 1; })()`);
    }

    if (parts.includes('edge')) {
      log(p('start edge') + ': ' + await ev(START(3, S.lang)));
      await sleep(1200); await ev(CLOSE);
      const t = JSON.parse(await ev(`(() => { const t = game.buildings.find((b) => b.type === 'terminal'); return JSON.stringify({ id: t.id, x: t.x, y: t.y, w: t.w, h: t.h, dir: t.dir }); })()`));
      // pave the whole airside edge, so the amber part shows on the apron too
      await ev(`(() => { const t = run.byId.get(${t.id}); const s = sideTiles(t, t.dir); const a = s[0], z = s[s.length - 1]; Actions.tiles('apron', a[0], a[1], z[0], z[1]); return 1; })()`);
      await ev(`(() => { const t = run.byId.get(${t.id}); Iso.centerOn(t.x + t.w / 2, t.y + t.h / 2, ${S.touch ? 1.1 : 1.4}); if (!BuildBar.isOpen) BuildBar.toggle(); BuildBar.pick('standC'); return 1; })()`);
      await snap('edge-tool');
      // the ghost on the closed end of the edge
      const end = JSON.parse(await ev(`(() => { const t = run.byId.get(${t.id}); const s = sideTiles(t, t.dir); return JSON.stringify(s[0]); })()`));
      const sc = JSON.parse(await ev(`JSON.stringify(Iso.mapToScreen(${end[0] + 0.5}, ${end[1] + 0.5}, 0))`));
      await ev(`(() => { Placing.onHover ? Placing.onHover(${sc[0]}, ${sc[1]}) : 0; return 1; })()`);
      await snap('edge-ghost');
      log(p('refusal') + ': ' + await ev(`(() => { const t = run.byId.get(${t.id}); const s = sideTiles(t, t.dir)[0]; return placeCheck('standC', { x: s[0], y: s[1] }).reason; })()`));
      await ev(`(() => { Placing.clear(); BuildBar.pick(null); if (BuildBar.isOpen) BuildBar.toggle(); Cards.open(run.byId.get(${t.id})); return 1; })()`);
      await snap('edge-card');
      log(p('card') + ': ' + await ev(`document.getElementById('card').innerText.replace(/\\n+/g, ' / ').slice(0, 900)`));
      // a second terminal still built, with a stand already in front of it
      const t2 = JSON.parse(await ev(`(() => {
        const t = run.byId.get(${t.id}), F = game.plot.frame;
        for (let k = 1; k < 30; k++) for (const sgn of [1, -1]) {
          const o = { x: t.x + (t.dir === 1 || t.dir === 3 ? 0 : sgn * (t.w + 1) * k), y: t.y + (t.dir === 1 || t.dir === 3 ? sgn * (t.h + 1) * k : 0), dir: t.dir, buy: true };
          const c = placeCheck('terminalLcc', o);
          if (c.ok) { const r = Actions.place('terminalLcc', o); if (r.ok) return JSON.stringify({ id: r.b.id }); }
        }
        return 'null';
      })()`));
      if (t2) {
        log(p('stand at a terminal built') + ': ' + await ev(`(() => { const t = run.byId.get(${t2.id}); const s = sideTiles(t, t.dir), m = s[Math.floor(s.length / 2)];
          Actions.tiles('apron', m[0], m[1], m[0], m[1]); const r = Actions.place('standC', { x: m[0], y: m[1] }); if (!r.ok) return 'refused ' + r.reason;
          Cards.open(r.b); return JSON.stringify(Stands.edge(r.b) && Stands.edge(r.b).why); })()`));
        await snap('edge-stand-built');
        log(p('stand card') + ': ' + await ev(`document.getElementById('card').innerText.replace(/\\n+/g, ' / ').slice(0, 500)`));
      } else log(p('t2') + ': no room for a second terminal');
      await ev(CLOSE);
    }

    if (parts.includes('offers')) {
      log(p('start offers') + ': ' + await ev(START(3, S.lang)));
      await sleep(1000); await ev(CLOSE);
      // three airlines more than the stands take
      await ev(`(() => { for (let i = 0; i < 6; i++) { game.offer = null; game.offerNext = 0; Cheats.offer(); if (game.offer) Actions.answerOffer('accept'); } const ids = Object.keys(game.airlines); for (let k = 0; k < 300 && Load.stands('C').ratio < OFFER_STOP_LOAD + 0.05; k++) { game.airlines[ids[k % ids.length]].flights += 1; game.day = null; Day.begin(10 * 60); } game.offer = null; return 1; })()`);
      log(p('crowd') + ': ' + await ev(`JSON.stringify(typeof Airlines.crowd === 'function' ? Airlines.crowd() : null)`));
      await ev(`(() => { openScreen('airlines'); return 1; })()`);
      await snap('offers-airlines');
      log(p('hold') + ': ' + await ev(`(() => { const h = Airlines.holdBack(); return h ? h.text : 'none'; })()`));
      await ev(CLOSE);
      await ev(`(() => { openScreen('development'); return 1; })()`);
      await snap('offers-development');
      await ev(CLOSE);
    }
  }
};
