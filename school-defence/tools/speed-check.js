'use strict';

// School Defence — how long a frame takes, a steps file for tools/cdp.js (about two minutes):
//   node --experimental-websocket tools/cdp.js school-defence/tools/speed-check.js <out-dir> --limit 200
// A yard with 25 posts and 40, then 70 zombies who never lie down, at pixel ratio 2, on a phone and a desktop size; the
// kinds and posts of a dry day (12), of a rainy one (13) and of a night with rain (24, with 40 and 60 zombies). For each it
// prints the ms of a frame: `rules` (simStep, the strip and the bar), `draw` (View.draw: the script that draws), `paint` (the same frame until its pixels are ready) as
// mean / 90 % / worst, then the time between two frames of the running game, and the memory of the kept frames.
// The goals on this computer: rules + draw under 6 ms with 40 zombies, under 60 MB of frames on a phone.

const GOAL_MS = 6, GOAL_MB = 60, FRAMES = 240;
const CASES = [[873, 393, 1, 12, 40], [873, 393, 1, 12, 70], [873, 393, 1, 13, 40], [873, 393, 1, 24, 40], [873, 393, 1, 24, 60],
  [1366, 768, 0, 12, 40], [1366, 768, 0, 12, 70], [1366, 768, 0, 24, 60]];

// runs in the page
function scene(day, n) {
  const p = Progress.empty();
  Object.assign(p, { named: true, hintsOff: true }); p.seen.intro = true;
  for (let d = 1; d < day; d++) p.stars.easy[d] = 3;
  Prefs.progress = p; Prefs.locked = true; Prefs.speed = 1;
  Flow.play(day);
  while (View.warm(6) > 0) { /* what the player gives it while he builds */ }
  const kinds = Progress.dayZombies(day).filter((k) => !ZOMBIES[k].boss && k !== 'floater'), posts = S.loadout.posts;
  for (let i = 0; S.posts.length < 25 && i < 60; i++) { const lane = i % 5, col = Math.floor(i / 5), kind = posts[i % posts.length]; if (!S.blocked[lane + ',' + col] && !postAt(lane, col)) placePost(kind, lane, col, 1 + (i % 2), 0); }
  startWaves(); S.queue = [];
  window.fill = () => {
    let k = S.zombies.filter((z) => !zombieOut(z)).length;
    for (let i = 0; k < n; k++, i++) { const z = spawnZombie(kinds[(k * 7 + i) % kinds.length], (k * 3 + i) % 5, 9.4 - ((k * 37) % 50) / 10, 1); z.stay = true; }
    for (const z of S.zombies) if (z.stay && !zombieOut(z)) z.hp = Math.max(z.hp, z.hpMax * 0.4);
    for (const q of S.posts) q.hp = Math.max(q.hp, q.hpMax * 0.5);
    for (const b of S.barricades) if (b.hp < b.hpMax * 0.3) { b.hp = b.hpMax * 0.6; b.broken = false; }
    S.lives = S.livesMax;
  };
  fill();
  return S.posts.length + ' posts, ' + S.zombies.length + ' zombies: ' + kinds.join(' ');
}
async function measure(frames) {
  const t = { rules: [], draw: [], paint: [], gap: [] }, ctx = View.ctx, now = () => performance.now();
  // by hand, one after another: the loop of the game stands
  const run = Flow.run; cancelAnimationFrame(0);
  const one = (deep) => {
    fill();
    const a = now(); simStep(SIM_DT); View.stepped(); View.blend = 0.5; Hud.update(1 / 60);
    const b = now(); View.draw(1 / 60); const c = now();
    if (deep) { ctx.getImageData(0, 0, 1, 1); t.paint.push(now() - b); } else { t.rules.push(b - a); t.draw.push(c - b); }
  };
  for (let i = 0; i < 60; i++) one(false);
  const made0 = Art.fast.stats().made;
  t.rules.length = t.draw.length = 0;
  await new Promise((done) => { let i = 0; const f = () => { one(false); if (++i < frames) requestAnimationFrame(f); else done(); }; f(); });
  await new Promise((done) => { let last = 0, i = 0; const f = (x) => { fill(); if (last) t.gap.push(x - last); last = x; if (++i < frames) requestAnimationFrame(f); else done(); }; requestAnimationFrame(f); });
  for (let i = 0; i < 30; i++) one(true);
  const say = (l) => { l.sort((a, b) => a - b); return [l.reduce((s, x) => s + x, 0) / l.length, l[Math.floor(l.length * 0.9)], l[l.length - 1]].map((x) => +x.toFixed(1)); };
  const s = Art.fast.stats();
  return { rules: say(t.rules), draw: say(t.draw), paint: say(t.paint), gap: say(t.gap), mb: s.mb, frames: s.frames, made: s.made - made0, walking: S.zombies.filter((z) => !zombieOut(z)).length, zoneShots: [S.zones.length, S.shots.length] };
}

module.exports = async ({ send, page, phone, ev, shot, sleep, log }) => {
  let bad = 0;
  for (const [w, h, touch, day, n] of CASES) {
    await phone(w, h);
    if (!touch) { await send('Emulation.setTouchEmulationEnabled', { enabled: false }); await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: false }); }
    await page('school-defence', 900);
    for (let i = 0; i < 100 && (await ev('document.readyState === "complete" && typeof Flow !== "undefined" && typeof View !== "undefined"')) !== true; i++) await sleep(100);      // a busy machine loads the page slower
    const what = await ev(`(${scene})(${day}, ${n})`), r = await ev(`(${measure})(${FRAMES})`);
    if (typeof r === 'string') { log('FAIL ' + what + ' ' + r); bad++; continue; }
    log(`${w}×${h} day ${day}, ${what.split(':')[0]}`);
    log(`   rules ${r.rules.join(' / ')} ms   draw ${r.draw.join(' / ')} ms   with the pixels ${r.paint.join(' / ')} ms   between frames ${r.gap.join(' / ')} ms   ${r.mb} MB, ${r.frames} frames kept, ${r.made} made while playing`);
    if (n <= 40 && r.rules[0] + r.draw[0] > GOAL_MS) { log('FAIL over ' + GOAL_MS + ' ms'); bad++; }
    if (touch && r.mb > GOAL_MB) { log('FAIL over ' + GOAL_MB + ' MB'); bad++; }
    await shot(`speed-${w}-day${day}-${n}`);
  }
  log('speed-check: ' + (bad ? bad + ' problems' : 'all goals are met'));
  if (bad) process.exitCode = 1;
};
