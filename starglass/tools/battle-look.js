'use strict';

// Starglass — a steps file for tools/cdp.js: can a battle be read at a glance? Opens the same hard scenes on a desktop and a phone and
// for each one takes a picture and measures
//   seen   how much of every creature is not covered by those in front of it (the least of the scene, and who it is)
//   tap    a press on the count of each stack and on the middle of what one sees of it: does the card of the right creature open?
//   plate  counts that lie over another count (when BattleView.state has `plates`)
//   ms     the time of a frame, each scene in a fresh page (the clock of the page is ours)
//   node starglass/tools/t.js --experimental-websocket tools/cdp.js starglass/tools/battle-look.js <out-dir> --port <yours> --limit 300
//   LOOK=crowd,siege takes only these scenes; SIZES=desk or phone only one screen; PAGE=<url> another copy of the game (to compare)
const SETUP = `
  I18N.set('en'); document.getElementById('screens').hidden = true;
  window.S = (side, rows) => rows.map(([u, n, q, r]) => ({ side, u, n, q, r }));
  window.SCENES = {
    open:   { terrain: 0, phase: 'dusk', att: [['lamplighter', 46, 0, 0], ['paperKite', 24, 1, 2], ['clockworkRam', 14, 1, 3], ['astronomer', 7, 0, 5], ['glassHeron', 5, 1, 6], ['pendulumGuard', 2, 1, 8]], def: [['duskPage', 40, 11, 0], ['inkCrow', 15, 11, 2], ['sealbearer', 8, 11, 3], ['shadowFencer', 8, 11, 5], ['greyAuditor', 4, 12, 6], ['eclipseKnight', 2, 11, 8]] },
    crowd:  { terrain: 1, phase: 'noon', att: [['lamplighter', 46, 4, 2], ['stormKite', 24, 5, 3], ['clockworkRam', 14, 6, 4], ['astronomer', 7, 5, 5], ['auroraWhale', 1, 4, 4], ['greatPendulum', 2, 6, 6]], def: [['duskPage', 40, 7, 3], ['inkCrow', 15, 6, 2], ['sealbearer', 8, 7, 4], ['haltedColossus', 1, 7, 5], ['greyAuditor', 4, 8, 4], ['eclipseKnight', 2, 7, 6]] },
    seven:  { terrain: 2, phase: 'dawn', att: [['lamplighter', 46, 1, 0], ['paperKite', 24, 1, 1], ['clockworkRam', 14, 1, 2], ['astronomer', 7, 1, 4], ['skyWhale', 1, 1, 5], ['hedgehog', 22, 1, 6], ['pendulumGuard', 2, 1, 8]], def: [['duskPage', 40, 11, 0], ['inkCrow', 15, 11, 1], ['sealbearer', 1200, 11, 2], ['mirrorStag', 8, 11, 4], ['iceAngler', 4, 11, 5], ['greyAuditor', 4, 11, 6], ['haltedColossus', 1, 11, 8]] },
    siege:  { terrain: 0, phase: 'dusk', walls: 3, att: [['lanternWarden', 46, 0, 0], ['stormKite', 24, 7, 2], ['brassRam', 14, 8, 4], ['astronomer', 7, 0, 5], ['prismHeron', 5, 7, 6], ['auroraWhale', 1, 3, 7]], def: [['duskPage', 40, 11, 0], ['inkCrow', 15, 10, 2], ['sealbearer', 8, 10, 3], ['shadowFencer', 8, 10, 4], ['greyAuditor', 5, 12, 5], ['haltedColossus', 1, 10, 7]] },
    bog:    { terrain: 7, phase: 'eclipse', att: [['newt', 13, 1, 2], ['hedgehog', 8, 1, 4], ['paperKite', 29, 2, 6]], def: [['inkCrow', 22, 10, 3], ['shadowFencer', 8, 9, 5]] },
    stones: { terrain: 8, phase: 'dusk', att: [['lamplighter', 40, 1, 2], ['clockworkRam', 8, 4, 4], ['stargazer', 5, 0, 6]], def: [['duskPage', 22, 10, 3], ['sealbearer', 8, 7, 5]] },
    under:  { terrain: 'under', phase: 'eclipse', att: [['choirMoth', 18, 1, 1], ['deepAngler', 9, 1, 3], ['mirrorStag', 4, 1, 5], ['lamplighter', 30, 0, 7]], def: [['moth', 20, 11, 2], ['iceAngler', 12, 11, 4], ['mirrorStag', 3, 11, 6]] }
  };
  window.look = (k) => {
    const o = SCENES[k], six = (l) => l.slice(0, 6).map(([u, n]) => ({ u, n })), hero = { id: 'ilva', drill: 3, cover: 2, focus: 4, glow: 32, skills: {}, spells: Object.keys(SPELLS) };
    BattleView.close();
    const B = Battle.create({ att: { side: 'you', hero, army: six(o.att) }, def: { side: 'regent', hero: { drill: 2, cover: 2, focus: 2, glow: 0, skills: {}, spells: [] }, castle: o.walls ? { walls: o.walls } : null, army: six(o.def) }, terrain: o.terrain, phase: o.phase, seed: 11 });
    for (const side of ['att', 'def']) { const mine = B.stacks.filter((s) => s.side === side); if (o[side].length > 6) { const s = deepCopy(mine[0]), [u, n] = o[side][6]; Object.assign(s, { id: side[0] + '6', slot: 6, u, n, n0: n }); B.stacks.push(s); mine.push(s); } mine.forEach((s, i) => { s.h = Hex.i(o[side][i][2], o[side][i][3]); }); }
    const taken = new Set(B.stacks.flatMap((s) => Battle.cells(s))); B.obstacles = B.obstacles.filter((q) => !taken.has(q.h)); delete B.opening;
    BattleView.open(B, () => {}, { undo: 1 });
  };
  window.settled = () => new Promise((ok) => { const t0 = Date.now(), f = () => { const v = BattleView.state; if ((v.waiting && !v.busy && Date.now() - t0 > 1600 && !(v.scene && (v.scene.busy || v.scene.next))) || Date.now() - t0 > 9000) ok(v.waiting ? v.waiting.s.u : 'nobody asks'); else setTimeout(f, 50); }; f(); });
  // each creature as it stands on the screen: the share of its pixels nobody in front covers, and the middle of them
  window.seen = () => {
    const v = BattleView.state, B = v.B, side = v.w * (v.art || 3.1), W = v.W, H = v.H, q = 0.5, w = Math.round(W * q), h = Math.round(H * q);
    const list = B.stacks.filter((s) => s.n > 0).map((s) => { const p = BattleView.spot(s.id), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(q, q); const b = v.actors[s.id].box || { x: -side / 2 / v.w, y: -0.9 * side / v.w, w: side / v.w, h: side / v.w }; g.drawImage(v.actors[s.id].cv, p.x + b.x * v.w, p.y + (0.12 + b.y) * v.w, b.w * v.w, b.h * v.w); return { s, p, y: v.actors[s.id].y, a: g.getImageData(0, 0, w, h).data }; }).sort((a, b) => a.y - b.y);
    return list.map((L, i) => { let all = 0, free = 0, sx = 0, sy = 0; const pts = []; for (let k = 3; k < L.a.length; k += 4) if (L.a[k] > 150) { all++; let hid = false; for (let j = i + 1; j < list.length && !hid; j++) hid = list[j].a[k] > 150; if (!hid) { free++; const n = k >> 2, x = n % w, y = (n - x) / w; if ((v.plates || []).some((p) => p.id !== L.s.id && Math.abs(x / q - p.x) < p.w / 2 + 6 && Math.abs(y / q - p.y) < p.h / 2 + 6)) continue; sx += x; sy += y; pts.push([x, y]); } }
      const mx = sx / (pts.length || 1), my = sy / (pts.length || 1); let best = pts[0] || [0, 0], d = 1e9; for (const t of pts) { const e = Math.hypot(t[0] - mx, t[1] - my); if (e < d) { d = e; best = t; } }
      const pl = (v.plates || []).find((o) => o.id === L.s.id); return { id: L.s.id, u: L.s.u, share: free / all, count: pl ? [pl.x, pl.y] : null, mid: [best[0] / q, best[1] / q] }; });
  };
  window.who = (x, y) => { const v = BattleView.state; v.cv.dispatchEvent(new MouseEvent('contextmenu', { clientX: x, clientY: y, bubbles: true, cancelable: true })); const t = document.querySelector('#battle .panel h2'), s = t ? t.textContent : ''; const b = document.querySelector('#battle .panel [data-safe]'); if (b) b.click(); return s; };
  window.report = () => {
    const l = seen(), least = l.slice().sort((a, b) => a.share - b.share), wrong = [];
    for (const e of l) for (const k of ['count', 'mid']) if (e[k]) { const t = who(...e[k]); if (!t.startsWith(UNITS[e.u].name + ' ')) wrong.push(e.u + ' ' + k + ' → ' + (t || 'nobody')); }
    const v = BattleView.state, P = v.plates || [], over = []; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (Math.abs(P[i].x - P[j].x) < (P[i].w + P[j].w) / 2 && Math.abs(P[i].y - P[j].y) < (P[i].h + P[j].h) / 2) over.push(P[i].id + '/' + P[j].id);
    return 'seen least: ' + least.slice(0, 3).map((e) => e.u + ' ' + Math.round(e.share * 100) + ' %').join(', ') + ' · wrong presses: ' + (wrong.join(', ') || 'none') + (v.plates ? ' · counts over counts: ' + (over.join(', ') || 'none') : '');
  };
  // three times 50 frames with a clock of our own, then one pixel read back, so that the drawing itself is done and counted. More reads than
  // that would make Chrome keep the canvas in the slow memory and measure something no player sees
  window.frames = async () => {
    const raf = window.requestAnimationFrame, now = performance.now.bind(performance); let cb = null, t = now();
    window.requestAnimationFrame = (f) => { cb = f; return 0; }; await new Promise((ok) => setTimeout(ok, 120));
    performance.now = () => t; const cv = BattleView.state.cv, all = [], own = [];
    for (let r = 0; r < 3; r++) { const a = now(); for (let i = 0; i < 50; i++) { t += 16.7; const f = cb, b = now(); f(t); own.push(now() - b); } cv.getContext('2d').getImageData(3, 3, 1, 1); all.push((now() - a) / 50); }
    delete performance.now; window.requestAnimationFrame = raf; if (cb) raf(cb);
    own.sort((a, b) => a - b); return 'ms a frame, drawn to the end: ' + all.map((x) => x.toFixed(1)).join(' / ') + '; script alone: middle ' + own[75].toFixed(1) + ', slowest ' + own[149].toFixed(1);
  };
`;
module.exports = async ({ desktop, phone, page, ev, shot, sleep, log }) => {
  const only = process.env.LOOK && process.env.LOOK.split(',');
  for (const [tag, set, list] of [['desk', () => desktop(1280, 720), ['open', 'crowd', 'seven', 'siege', 'bog', 'stones', 'under']], ['phone', () => phone(873, 393), ['open', 'crowd', 'seven', 'siege', 'under']]]) {
    if (process.env.SIZES && process.env.SIZES !== tag) continue;
    await set();
    for (const k of list) {
      if (only && !only.includes(k)) continue;
      await page(process.env.PAGE || 'starglass', 700); for (let i = 0; i < 40 && await ev("typeof BattleView === 'object' && document.readyState === 'complete'") !== true; i++) await sleep(150); await ev(SETUP + '1');
      const e = await ev(`look('${k}'); settled()`); if (/^EXC/.test(e)) { log(tag, k, e); continue; }
      const ms = await ev('frames()'); await sleep(200); await shot(tag + '-' + k); log(tag, k, await ev('report()')); log('   ', ms);
    }
  }
};
