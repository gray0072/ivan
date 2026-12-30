'use strict';

// Starglass — a steps file for tools/cdp.js: opens sample battles and takes their pictures on a desktop and a phone, then
// plays one to its end and measures the frame time.
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/battle-demo.js <out-dir> --port <yours>
// By hand in the console of the page: BattleView.open(Battle.create({ att:{ hero, army, side:'you' }, def:{ … }, seed:1 }), console.log)
const SETUP = `
  I18N.set('en');
  window.demo = (o = {}) => {
    const hero = { id: 'ilva', drill: 3, cover: 2, focus: 4, glow: 32, skills: { tactics: o.tactics || 0 }, spells: Object.keys(SPELLS) };
    BattleView.open(Battle.create({
      att: { side: 'you', hero, army: o.att || [{ u: 'lamplighter', n: 34 }, { u: 'paperKite', n: 18 }, { u: 'clockworkRam', n: 14 }, { u: 'astronomer', n: 7 }, { u: 'glassHeron', n: 5 }, { u: 'pendulumGuard', n: 2 }] },
      def: { side: 'regent', hero: { drill: 2, cover: 2, focus: 2, glow: 16, skills: {}, spells: ['kindle', 'rime'] }, castle: o.walls ? { walls: o.walls } : null, army: o.def || [{ u: 'duskPage', n: 40 }, { u: 'inkCrow', n: 20 }, { u: 'sealbearer', n: 13 }, { u: 'shadowFencer', n: 8 }, { u: 'greyAuditor', n: 4 }, { u: 'eclipseKnight', n: 2 }] },
      terrain: o.terrain || 'snow', phase: o.phase || 'dusk', seed: o.seed || 7 }), (r) => { window.result = r; }, { undo: 1 });
  };
  window.ready = () => new Promise((ok, no) => { const t0 = Date.now(), f = () => { const v = BattleView.state; if (v && ((v.waiting && !v.busy) || v.B.result)) ok(v.waiting ? v.waiting.s.u : 'done'); else if (Date.now() - t0 > 25000) no(new Error('nobody asks')); else setTimeout(f, 60); }; f(); });
  // the stack of the player whose turn it is acts by the AI until 'want' is on turn (or somebody is in reach, when want is 'strike')
  window.until = async (want) => { for (let i = 0; i < 60; i++) { const u = await ready(), v = BattleView.state; if (u === 'done' || u === want) return u; if (want === 'strike' && !v.waiting.shoot && Object.keys(v.waiting.places).length) return u; const a = BattleAI.choose(v.B); v.waiting.done(a.t === 'ability' && a.id === 'forecast' ? { t: 'defend' } : a); } return 'no'; };
  window.target = () => { const v = BattleView.state, id = v.waiting.targets()[0], p = BattleView.spot(id); return { x: p.x, y: p.y - 6, id }; };
`;
module.exports = async ({ desktop, phone, page, ev, shot, tap, click, send, sleep, key, log }) => {
  const move = (x, y) => send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  const start = async (o) => { const r = await ev('BattleView.close(); demo(' + JSON.stringify(o || {}) + '); ready()'); if (/^EXC/.test(r)) log('open', r); await sleep(250); return r; };
  await desktop(1280, 720);
  await page('starglass', 700);
  log('setup', await ev(SETUP + '1'));
  log('on turn', await start()); await shot('d1-start');
  // a move being chosen
  const m = await ev('(() => { const v = BattleView.state, R = v.waiting.R; let best = null; for (let h = 0; h < Hex.N; h++) if (R.d[h] > 0) { const p = Hex.at(h); if (!best || p.q > best.q) best = p; } return BattleView.hex(best.q, best.r); })()');
  await move(m.x, m.y); await sleep(150); await shot('d2-move');
  // a forecast
  log('forecast by', await ev(`BattleView.state.speed = 4; until('strike')`));
  let t = await ev('target()'); await move(t.x - 30, t.y); await sleep(150); await shot('d3-forecast');
  await click(t.x - 30, t.y); await sleep(120); await shot('d4-strike');
  log('next', await ev('ready()')); await key('s', 'KeyS'); await sleep(100); await shot('d5-book'); await key('Escape', 'Escape');
  await ev(`BattleView.state.waiting && (() => { const b = document.querySelector('[data-id=auto]'); b.click(); })()`); await sleep(3000);
  log('frame ms', await ev(`new Promise((ok) => { let n = 0, t0 = performance.now(), long = 0, last = t0; const f = (t) => { long = Math.max(long, performance.now() - last); last = performance.now(); if (++n < 60) requestAnimationFrame(f); else ok(((performance.now() - t0) / 60).toFixed(1) + ' mean, ' + long.toFixed(0) + ' worst'); }; requestAnimationFrame(f); })`));
  await shot('d6-auto');
  await ev(`document.querySelector('[data-id=end]') && document.querySelector('[data-id=end]').click()`); await sleep(1500); await shot('d7-end');
  await key('Enter', 'Enter'); await sleep(200); log('result', await ev('JSON.stringify(result).slice(0, 200)'), 'closed', await ev('BattleView.state === null'));
  await start({ walls: 2, terrain: 'meadow', phase: 'dawn', def: [{ u: 'duskPage', n: 40 }, { u: 'greyAuditor', n: 5 }, { u: 'sealbearer', n: 13 }, { u: 'haltedColossus', n: 1 }, null, null], att: [{ u: 'lanternWarden', n: 34 }, { u: 'stormKite', n: 18 }, { u: 'brassRam', n: 14 }, { u: 'prismHeron', n: 4 }, { u: 'greatPendulum', n: 2 }, { u: 'auroraWhale', n: 1 }] }); await shot('d8-siege');

  await phone(873, 393); await sleep(300);
  await page('starglass', 700); await ev(SETUP + '1');
  await start(); await shot('p1-start');
  await tap(m.x * 0.62, m.y * 0.55);
  log('phone forecast by', await ev(`BattleView.state.speed = 4; until('strike')`));
  t = await ev('target()'); await tap(t.x, t.y); await sleep(200); await shot('p2-forecast');
  await tap(t.x, t.y); await sleep(900); log('struck', await ev('BattleView.state.news.textContent'), await ev('ready()')); await ev(`document.querySelector('[data-id=spells]').click()`); await sleep(100); await shot('p3-book');
  await start({ walls: 3, phase: 'eclipse', tactics: 0, def: [{ u: 'duskPage', n: 40 }, { u: 'greyAuditor', n: 5 }, { u: 'shadowFencer', n: 13 }, { u: 'eclipseKnight', n: 3 }, null, null], att: [{ u: 'lamplighter', n: 34 }, { u: 'skyWhale', n: 1 }, { u: 'brassRam', n: 14 }, { u: 'astronomer', n: 4 }, null, null] }); await shot('p4-siege');
  await ev(`BattleView.close(); demo({ tactics: 2, terrain: 'wood' })`); await sleep(400); await shot('p5-deploy');
};
