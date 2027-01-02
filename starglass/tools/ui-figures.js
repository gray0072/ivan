'use strict';

// Starglass — the figures of creatures and the field beside the chain of turns, quickly, on a phone with a cut-out: the castle (build,
// hire, a picked stack), the cards of creatures, the four abilities of a hero opened by a tap, one strike by two real taps from beside the target. The same audit as ui-tour.js
// (cut text, overlaps, targets under 40 px), in every language; the map stands still meanwhile, so it runs on a busy computer too
// (LANGS=en only this one):
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/ui-figures.js <out-dir> --port 9347 --limit 300
// The last line is "FIGURES OK" or "FIGURES: n faults". Run it after a change of UiUnit, the castle's lists or the size of the field.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'ui-tour.js'), 'utf8'), from = src.indexOf('const AUDIT = `') + 15;
const AUDIT = new Function('return `' + src.slice(from, src.indexOf('})()`;', from)) + '})()`')();

module.exports = async ({ phone, page, ev, shot, sleep, log, send, tap }) => {
  let n = 0; const fault = (s) => { n++; log('  FAULT ' + s); };
  const until = async (js) => { for (let i = 0; i < 600; i++) { if (await ev(js) === true) return; await sleep(200); } fault('never: ' + js); };
  await phone(873, 393); await send('Emulation.setSafeAreaInsetsOverride', { insets: { left: 47, right: 47, bottom: 21 } });
  await page('starglass', 300); await until("document.readyState === 'complete' && typeof Play === 'object' && typeof BattleView === 'object'");
  await ev(`localStorage.clear(); Settings.load(); Play.start({ mission: 'm1', difficulty: 'easy' }); window.raf = window.requestAnimationFrame; 1`); await until('!!(G && Play.home()[0])');
  await ev(`window.requestAnimationFrame = () => 0; UI.clear(); const c = Play.home()[0]; for (const k of ['hall2','hall3','market','home1','home2','home3','home4','home1b','tower1']) c.built[k] = true; const S = Economy.stock('you'); for (const r in S) S[r] = 40000; 1`);
  for (const lang of (process.env.LANGS || 'ru,sv,en').split(',')) {
    await ev(`I18N.set('${lang}'); 1`);
    const look = async (name, js) => { const r = await ev(`UI.clear(); ${js}; 1`); if (r !== 1) fault(lang + ' ' + name + ' ' + r); await sleep(60); const bad = await ev(AUDIT); for (const b of Array.isArray(bad) ? bad : [String(bad)]) fault(lang + ' ' + name + ': ' + b); await shot(lang + '-' + name); };
    for (const t of ['build', 'hire']) await look(t, `UI.open('castle', { castle: Play.home()[0].id, tab: '${t}' })`);
    await look('troops', `UiTroops.pick = null; Army.add(Play.home()[0].garrison, 'lamplighter', 20); UI.open('castle', { castle: Play.home()[0].id, tab: 'troops' }); document.querySelector('.slot:not(.empty)').click(); document.querySelector('.moving').scrollIntoView({ block: 'end' })`);
    for (const k of ['drill', 'cover', 'focus', 'breath']) await look('hero-' + k, `{ const h = Play.mine()[0]; Object.assign(h, { drill: 3, cover: 1, focus: 3, gear: { main: 'ladle' }, spells: ['kindle', 'beacon'] }); UI.open('hero', { hero: h.id }); } document.querySelector('.four [data-id="${k}"]').click()`);
    for (const u of ['lanternWarden', 'prismHeron']) await look(u, `UI.open('unit', { unit: '${u}' })`);
  }
  // the battle: the first column is free of the chain, and a stack beside its target strikes from where it stands
  await ev(`UI.clear(); window.requestAnimationFrame = window.raf; const a = (l) => l.map(([u, n]) => ({ u, n })); const B = Battle.create({ att: { side: 'you', hero: null, army: a([['paperKite', 24], ['lamplighter', 46]]) }, def: { side: 'regent', hero: null, army: a([['duskPage', 200]]) }, terrain: 0, phase: 'dusk', seed: 11 }); delete B.opening; B.obstacles = []; const k = B.stacks.find((s) => s.u === 'paperKite'), e = B.stacks.find((s) => s.side === 'def'); k.h = Hex.i(6, 4); e.h = Hex.i(7, 4); BattleView.open(B, () => {}, { undo: 1 }); 1`);
  await until('!!BattleView.state.waiting');
  const f = await ev(`(() => { const v = BattleView.state, t = v.turns.getBoundingClientRect(), b = v.acts.getBoundingClientRect(), l = BattleView.hex(0, 0).x - v.w / 2, r = BattleView.hex(12, 1).x + v.w / 2, e = v.B.stacks.find((s) => s.side === 'def'), p = BattleView.spot(e.id); return { left: l - t.right, right: b.left - r, x: p.x + v.w * 0.15, y: p.y - v.w * 0.3, who: v.waiting.s.u, n: e.n, h: v.waiting.s.h }; })()`);
  log('free beside the field: left ' + Math.round(f.left) + ', right ' + Math.round(f.right) + ' px');
  if (!(f.left >= 0)) fault('the chain of turns lies over the field'); if (!(f.right >= 0)) fault('the actions lie over the field'); if (f.who !== 'paperKite') fault('on turn: ' + f.who);
  await tap(f.x, f.y); await sleep(200); await shot('strike'); if (await ev('BattleView.state.pick && BattleView.state.pick.from') !== f.h) fault('it would walk round the target');
  await tap(f.x, f.y); await until(`BattleView.state.B.stacks.find((s) => s.side === 'def').n < ${f.n}`);
  if (await ev(`BattleView.state.B.stacks.find((s) => s.u === 'paperKite').h`) !== f.h) fault('it walked round the target');
  log(n ? 'FIGURES: ' + n + ' faults' : 'FIGURES OK');
};
