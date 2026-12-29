'use strict';

// School Defence — the weather: rain, puddles and the light at night (SPEC › Weather).

function isRain() { return S.weather.rain; }
function isWet(z) { return !ZOMBIES[z.kind].rubber && (S.weather.rain || z.wetUntil > S.time); }

// what the ground does to the speed of a walking zombie
function groundFactor(z) {
  const what = S.blocked[z.lane + ',' + Math.floor(z.x)];
  return what === 'puddle' && !ZOMBIES[z.kind].rubber ? PUDDLE_SPEED : 1;
}

// how lit a place is, 0…1: all of it by day; at night near the school and around the posts
function isLit(lane, x) {
  if (!S || !S.weather.night) return 1;
  if (x <= upgradeValue('light', NIGHT_LIGHT)) return 1;
  for (const post of S.posts) {
    if (POSTS[post.kind].floor) continue;
    const r = (POSTS[post.kind].light || POST_LIGHT) + 0.5;
    if (Math.hypot(post.col + 0.5 - x, (post.lane - lane)) <= r) return 1;
  }
  return 0;
}
// in the dark only the eyes of a zombie are seen, not its kind
function zombieVisible(z) { return isLit(z.lane, z.x) > 0; }
