'use strict';

// School Defence — the yard behind the start screen: a quiet morning, the hero on the roof, a few zombies who sleep or
// stroll by and never arrive. Only drawn while a screen that lets it through is open.

const Backdrop = (() => {
  const yard = { lanes: [0, 1, 2, 3, 4], blocked: {}, weather: { rain: false, night: false }, day: 1 };
  const SCREENS = ['start', 'hero', 'help'];
  // kind, lane, x, seed, act: 'ko' sleeps where it sits, 'walk' strolls along its lane, 'bang' knocks at a wall of desks
  // (between the logo and the paper with the buttons)
  const WHO = [['walker', 0, 6.4, 2, 'walk'], ['runner', 2, 4.2, 1, 'ko'], ['walker', 3, 5, 4, 'walk'], ['big', 4, 4.1, 1, 'ko'], ['walker', 4, 9.6, 5, 'ko']];
  const SPEED = 0.11;                    // cells a second
  function draw(pic, t) {
    const ctx = View.ctx, g = View.geo;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(pic, 0, 0);
    for (let lane = 0; lane < LANES; lane++) { const p = View.toPx(lane, 0); View.at(p.x, p.y); Art.fast.barricade(ctx, { level: 0, hp: 1, seed: lane }); }
    const p = Prefs.progress;
    // before the pick both heroes stand under the logo
    if (p.named) View.at(g.hero.x, g.hero.y, g.hero.s / g.s);
    if (p.named) Art.hero(ctx, { t, look: p.look, throw: 1, weapon: 'stone', aim: 0.2, mood: 'calm' });
    for (const [kind, lane, x0, seed, act] of WHO) {
      const walk = act === 'walk', far = COLS + 2.4, x = walk ? far - ((far - x0 + t * SPEED) % (far + 0.2)) : x0, at = View.toPx(lane, walk ? Math.max(0.6, x) : x);
      if (walk && x < 0.6) continue;
      View.at(at.x, at.y);
      if (walk) Art.fast.zombie(ctx, kind, { t, act, walk: (t * SPEED) / 0.42 + seed * 0.3, seed, armour: 1, flags: {} });
      else Art.zombie(ctx, kind, { t: t + seed, act, k: 0.5, seed, armour: 1, flags: {}, solid: true });
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  return { yard, draw, shown: () => SCREENS.includes(Flow.screen) };
})();
