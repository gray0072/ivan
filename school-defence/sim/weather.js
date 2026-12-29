'use strict';

// School Defence — the weather: rain, puddles and the light at night (SPEC › Weather).

function isRain() { return S.weather.rain; }
function isWet(z) { return !z.def.rubber && (S.weather.rain || z.wetUntil > S.time); }

// what the ground does to the speed of a walking zombie
function groundFactor(z) {
  return S.puddles[z.lane * COLS + Math.floor(z.x)] && z.x >= 0 && z.x < COLS && !z.def.rubber && !isFlying(z) ? PUDDLE_SPEED : 1;
}

// how lit a place is, 0…1: all of it by day; at night near the school and around the posts
function isLit(lane, x) {
  if (!S || !S.weather.night) return 1;
  if (x <= schoolLight()) return 1;
  for (const l of yardLights()) if (Math.hypot(l.x - x, l.lane - lane) <= l.r) return 1;
  return 0;
}
// how many columns the school lights itself: none in the Blackout, unless the Yard lamps were bought
function schoolLight() {
  const bought = upgradeValue('light', NIGHT_LIGHT);
  return S.def.special === 'blackout' ? bought - NIGHT_LIGHT : bought;
}
// everything else that gives light at night: [{ lane, x, r }], r in cells (also for the drawing)
function yardLights() {
  const list = S.lamps.map((l) => ({ lane: l.lane, x: l.col + 0.5, r: LAMP_LIGHT + 0.5 }));
  for (const post of S.posts) {
    const def = POSTS[post.kind];
    if (!def.floor || def.light) list.push({ lane: post.lane, x: post.col + 0.5, r: (def.light || POST_LIGHT) + 0.5 });
    for (const d of post.drones || []) list.push({ lane: d.lane, x: d.x, r: DRONE_LIGHT });
  }
  return list;
}
// once a step: which zombies the posts can see (canAim reads it)
function lightZombies() {
  if (!S.weather.night) return;
  const reach = schoolLight(), lights = yardLights();
  for (const z of S.zombies) z.lit = z.x <= reach || lights.some((l) => Math.hypot(l.x - z.x, l.lane - z.lane) <= l.r);
}
// in the dark only the eyes of a zombie are seen, not its kind
function zombieVisible(z) { return isLit(z.lane, z.x) > 0; }
