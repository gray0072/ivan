'use strict';

// School Defence — can a crowd be read? A steps file for tools/cdp.js (about 40 s a day):
//   node --experimental-websocket tools/cdp.js school-defence/tools/crowd-check.js <out-dir> --limit 240
// The bot of tools/page-bot.js plays a day three times with the same dice: first it looks for the fullest moment (full) and the
// one with the most knocked out at once (busy), then it stops at each, takes a picture and measures it:
//   taps      of the points where a zombie is seen, the share where a tap throws at that very zombie   (goal: GOAL.taps)
//   posts     how many posts are covered by more than half, and the share of the worst one that is seen
//   heads     how many zombies are seen by less than a quarter
//   numbers   how many numbers stand in the yard, and how many pairs of them lie on each other        (goal: none)
//   danger    the lane that is marked as the worst one, and where the first zombie of each lane is
// DAYS (12,14,24,28), PLAYER (human), DIFF (medium), SEED (3), SIZE (873x393), URL (another copy of the game, for a look at
// "before"), AT (seconds: the moments to stop at, instead of looking for them: full/busy for each day). Ends with "N problems".

const Watch = require('./page-bot.js');
const GOAL = { taps: 0.9 };

// runs in the page
const code = `var CrowdLook = {
  dice(n) { let s = n; Math.random = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; },
  go(day, player, difficulty, seed) { this.dice(seed * 77 + day); Prefs.speed = 0; return Watch.go(day, { player, difficulty, seed }); },
  // how full the yard is now: pairs of zombies that stand on each other, in a lane or in the next one
  full() {
    const l = S.zombies.filter((z) => !zombieOut(z) && z.x < COLS); let n = 0;
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (Math.abs(l[i].x - l[j].x) < 0.6 && Math.abs(l[i].lane - l[j].lane) < 2) n += l[i].lane === l[j].lane ? 1 : 0.6;
    return n + 3 * l.filter((z) => Crowd.tall(z) > 115).length;
  },
  // the fullest moment, and the one with the most knocked out and hit hard just before it: that is when the numbers come
  search() {
    let best = 0, at = 0, most = 0, busy = 0; const now = [];
    const note = () => { now.push(S.time); }, hard = (d) => { if (d.damage >= 100) note(); };
    GameEvents.on('ko', note); GameEvents.on('hit', hard);
    this.seen = () => {
      if (S.time * 30 % 15 < 1) { const n = this.full(); if (n > best) { best = n; at = S.time; } }
      while (now.length && now[0] < S.time - 0.6) now.shift();
      if (now.length > most) { most = now.length; busy = S.time; }
      return false;
    };
    Watch.until('CrowdLook.seen()', 1500);
    return [at, busy, best, most];
  },
  stop(at) { Watch.until('S.time >= ' + (at - 1)); Prefs.speed = 1; Watch.run(1); Prefs.speed = 0; for (const n of document.querySelectorAll('.plus')) n.remove(); return Watch.line(); },
  // a point on a zombie in the thick of it
  target() { const l = S.zombies.filter((z) => !zombieOut(z) && !z.boss && z.x < COLS - 1).sort((a, b) => a.x - b.x), z = l[l.length >> 1], b = z && View.headPx(z); return b ? [b.x, b.y - b.tall * 0.6] : null; },
  // the picture once more: who is on which point of the screen, and the numbers that are written
  measure() {
    const W = innerWidth, H = innerHeight, k = View.size.k, own = document.createElement('canvas'), one = document.createElement('canvas');
    for (const c of [own, one]) { c.width = W; c.height = H; }
    const a = own.getContext('2d', { willReadFrequently: true }), b = one.getContext('2d', { willReadFrequently: true }), who = new Int16Array(W * H).fill(-1), list = [], words = [];
    const real = { zombie: Art.fast.zombie, post: Art.fast.post, text: View.ctx.fillText };
    const put = (what, z, ctx, draw) => {
      const m = ctx.getTransform(), n = list.length; let all = 0;
      b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, W, H); b.setTransform(m.a / k, m.b / k, m.c / k, m.d / k, m.e / k, m.f / k); draw(b);
      const d = b.getImageData(0, 0, W, H).data, thin = ctx.globalAlpha < 0.7;
      for (let i = 0; i < W * H; i++) if (d[i * 4 + 3] > 120) { all++; if (!thin || who[i] < 0) who[i] = n; }
      list.push({ what, z, all, seen: 0 });
    };
    Art.fast.zombie = function (ctx, kind, o) { if (ctx === View.ctx && o.act !== 'ko') { const z = S.zombies.find((q) => q.kind === kind && q.seed === o.seed && !zombieOut(q)); if (z) put('zombie', z, ctx, (g) => Art.zombie(g, kind, Object.assign({}, o, { seed: o.seed % (o.boss ? 1 : kind === 'walker' && !o.look ? 6 : 2), noShadow: true, solid: true, hurt: 0 }))); } return real.zombie.apply(this, arguments); };
    Art.fast.post = function (ctx, kind, o) { const p = S.posts.find((q) => q.kind === kind && q.id === o.seed); if (ctx === View.ctx && p && !POSTS[kind].floor) put('post', p, ctx, (g) => Art.post(g, kind, o)); return real.post.apply(this, arguments); };
    View.ctx.fillText = function (t, x, y) { const w = this.measureText(t).width, h = parseFloat(this.font.match(/([\\d.]+)px/)[1]); words.push([t, x - w / 2, y - h / 2, x + w / 2, y + h / 2, this.globalAlpha]); return real.text.apply(this, arguments); };
    // a hard blow shakes the picture by some px for a moment: the crowd is measured where it stands
    const shaken = Effects.shaken; Effects.shaken = () => ({ x: 0, y: 0 });
    View.draw(0.0001);
    Effects.shaken = shaken;
    Art.fast.zombie = real.zombie; Art.fast.post = real.post; delete View.ctx.fillText;
    for (const n of who) if (n >= 0) list[n].seen++;
    // taps, with the real listeners of the yard: who gets the stone?
    const f = Hud.field(), cv = View.ctx.canvas, throwIt = throwStone, x1 = View.toPx(0, COLS).x, miss = {}; let hit = null, n = 0, good = 0;
    throwStone = (id) => { hit = id; return { ok: true }; };
    for (let y = Math.ceil(f.y) + 3; y < f.y + f.h - 2; y += 7) for (let x = 60; x < x1; x += 7) {
      const q = list[who[y * W + x]];
      if (!q || q.what !== 'zombie') continue;
      hit = null; n++;
      for (const type of ['pointerdown', 'pointercancel']) cv.dispatchEvent(new PointerEvent(type, { pointerId: 77, clientX: x + 0.5, clientY: y + 0.5, pointerType: 'touch', bubbles: true }));
      if (hit === q.z.id) good++; else { const t = S.zombies.find((z) => z.id === hit), name = (z) => z ? z.kind + (z.look ? '/' + z.look : '') + ' ' + z.act + ' ' + z.lane : 'nobody', pair = name(q.z) + ' > ' + name(t); miss[pair] = (miss[pair] || 0) + 1; }
    }
    throwStone = throwIt;
    const posts = list.filter((q) => q.what === 'post').map((q) => q.seen / q.all), heads = list.filter((q) => q.what === 'zombie' && q.all > 50 && q.z.x < COLS).map((q) => q.seen / q.all), w = words.filter((q) => q[5] > 0.3);
    let pairs = 0;
    for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) if (Math.min(w[i][3], w[j][3]) - Math.max(w[i][1], w[j][1]) > 3 && Math.min(w[i][4], w[j][4]) - Math.max(w[i][2], w[j][2]) > 3) pairs++;
    return { taps: +(good / Math.max(1, n)).toFixed(3), points: n, miss: Object.entries(miss).sort((p, q) => q[1] - p[1]).slice(0, 5).map((p) => p.join(' × ')), posts: posts.length, hidden: posts.filter((q) => q < 0.5).length, worst: +Math.min(1, ...posts).toFixed(2), zombies: heads.length, heads: heads.filter((q) => q < 0.25).length,
      numbers: w.map((q) => q[0]).join(' '), pairs, danger: typeof Danger === 'undefined' ? null : Danger.worst(), first: S.lanes.map((l) => +Math.min(9, ...S.zombies.filter((z) => !zombieOut(z) && z.lane === l).map((z) => z.x)).toFixed(1)).join(' ') };
  }
}; 1`;

module.exports = async ({ tap, page, phone, desktop, ev, shot, sleep, log }) => {
  const env = process.env, [w, h] = (env.SIZE || '873x393').split('x').map(Number), days = (env.DAYS || '12,14,24,28').split(','), at = env.AT ? env.AT.split(',') : [];
  let bad = 0;
  await (w < 1100 ? phone(w, h) : desktop(w, h));
  await page(env.URL || 'school-defence', 900);
  for (let i = 0; i < 100 && (await ev('document.readyState === "complete" && typeof Flow !== "undefined" && typeof View !== "undefined"')) !== true; i++) await sleep(100);      // a busy machine loads the page slower
  await ev(`I18N.set('en', false)`);
  for (const js of [Watch.code, code]) { const r = await ev(js); if (r !== 1) { log('FAIL ' + r); process.exitCode = 1; return; } }
  for (const [i, d] of days.entries()) {
    const go = async () => { const r = await ev(`CrowdLook.go(${d}, '${env.PLAYER || 'human'}', '${env.DIFF || 'medium'}', ${env.SEED || 3})`); if (typeof r === 'string' && r.startsWith('EXC')) { bad++; log('FAIL day ' + d + ' does not start: ' + r); } };
    let list = (at[i] || '').split('/').filter(Boolean).map(Number);
    if (!list.length) { await go(); const r = await ev('CrowdLook.search()'); if (!Array.isArray(r)) { bad++; log('FAIL day ' + d + ': ' + r); continue; } list = r.slice(0, 2); }
    for (const [j, t] of list.entries()) {
    const name = d + '-' + ['full', 'busy'][j];
    await go();
    // measured at once: the picture goes on while the clock of the day stands
    const [line, m] = await ev(`[CrowdLook.stop(${t}), CrowdLook.measure()]`);
    log('day ' + name + ' at ' + t.toFixed(1) + ' s: ' + line);
    await shot('crowd-' + name + '-' + w);
    log('   ' + JSON.stringify(m));
    { const p = await ev('CrowdLook.target()'); if (Array.isArray(p) && !env.URL) { await tap(p[0], p[1]); await ev('View.draw(0.05)'); await shot('crowd-' + name + '-tap-' + w); } }
    if (typeof m === 'string') { bad++; continue; }
    if (!m.points) log('day ' + name + ': no zombie in the yard to tap at this moment, the taps are not measured');
    else if (m.taps < GOAL.taps) { bad++; log('FAIL day ' + d + ': only ' + Math.round(m.taps * 100) + ' % of the taps reach the zombie that is seen'); }
    if (m.pairs) { bad++; log('FAIL day ' + d + ': numbers lie on each other: ' + m.numbers); }
    }
  }
  log('crowd-check: ' + bad + ' problems');
  if (bad) process.exitCode = 1;
};
