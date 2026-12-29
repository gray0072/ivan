'use strict';

// School Defence — the posts: building, levels, selling, aiming and shooting (SPEC › Posts). How a post works is its
// `act` in data/posts.js, an entry of POST_ACTS; the loop knows no post by name.
//
// POST_ACTS.<act>(post, stats, dt) is called when the post is ready; true: it fired and reloads for 1 / stats.rate.
// The posts of days 16–24 and what the masteries do now and then (POST_SKILLS) are in sim/posts-late.js.
const POST_ACTS = {
  none() { return false; },
  // along the lane into the first zombie; the Twin launcher in the lanes beside it too
  straight(post, stats) {
    const sides = stats.sides || 0;
    let fired = false;
    for (let lane = post.lane - sides; lane <= post.lane + sides; lane++) {
      if (!straightTarget(lane, post.col + 0.5, stats.range)) continue;
      const dusty = stats.cough && ++post.fired % stats.every === 0;
      shootStraight(post, dusty ? 'eraser' : stats.shot, lane, stats, dusty ? { cough: stats.cough } : null);
      fired = true;
    }
    return fired;
  },
  // from above, at the place where the first zombie will be
  lob(post, stats) {
    const z = firstTarget(post, stats, (t) => inLane(t, post.lane) && !isAloft(t));
    if (!z) return false;
    const x = Math.max(BARRICADE_X, z.act === 'walk' ? z.x - walkSpeed(z) * LOB_TIME : z.x);
    postShoots(post, addShot(stats.paint ? 'paint' : stats.shot, post.lane, post.col + 0.5, post.lane, x, LOB_TIME,
      { from: post.id, damage: stats.damage, hit: stats.kind, r: stats.r, wet: stats.wet, paint: stats.paint, paintSlow: stats.paintSlow }));
    return true;
  },
  // straight down on one zombie near it; the Shelf drop on everybody just ahead, the Dictionary is every third book
  drop(post, stats) {
    const fits = (t) => inLane(t, post.lane) && !isAloft(t), z = firstTarget(post, stats, fits);
    if (!z) return false;
    const big = stats.bigDamage && ++post.fired % stats.every === 0, x = post.col + 0.5;
    const on = stats.all ? S.zombies.filter((t) => t !== z && fits(t) && canAim(t) && t.x >= x - 0.5 && t.x <= x + stats.all) : [];
    for (const t of [z, ...on]) {
      postShoots(post, addShot(big ? 'dictionary' : stats.shot, post.lane, x, post.lane, t.x, DROP_TIME,
        { from: post.id, damage: big ? stats.bigDamage : stats.damage, hit: stats.kind, zombieId: t.id, breaks: !!big }));
    }
    return true;
  }
};
function shootStraight(post, kind, lane, stats, more) {
  const x = post.col + 0.5;
  postShoots(post, addShot(kind, lane, x, lane, x + stats.range, stats.range / SHOT_SPEED,
    Object.assign({ from: post.id, damage: stats.damage, hit: stats.kind, straight: true }, more)));
}

// All numbers of a post at a level: its own, the level's, the mastery's; also for the cards.
const postStatsCache = {};
function postStats(kind, level, mastery) {
  const list = postStatsCache[kind] || (postStatsCache[kind] = []), key = (level || 1) * 3 + (mastery === 'a' ? 1 : mastery === 'b' ? 2 : 0);
  if (!list[key]) {
    const def = POSTS[kind];
    list[key] = Object.freeze(Object.assign({}, def, def.levels && def.levels[(level || 1) - 1], mastery ? def[mastery] : null, { name: def.name, desc: def.desc }));
  }
  return list[key];
}

// The posts by lane, { solid, floor }, made anew when the list S.posts changed: every zombie asks in every step.
function lanePosts(lane) {
  if (S.lanesOf !== S.posts || S.lanesN !== S.posts.length) {
    S.lanesOf = S.posts;
    S.lanesN = S.posts.length;
    S.byLane = [];
    for (let l = 0; l < LANES; l++) S.byLane.push({ solid: [], floor: [] });
    for (const p of S.posts) S.byLane[p.lane][POSTS[p.kind].floor ? 'floor' : 'solid'].push(p);
  }
  return S.byLane[lane];
}

// ── aiming ──

function straightTarget(lane, x, range) {
  return S.zombies.some((z) => inLane(z, lane) && z.x > x - 0.3 && z.x <= x + range && !isFlying(z) && canAim(z));
}
// of those ahead in range the one nearest the school
function firstTarget(post, stats, fits) {
  let best = null;
  const x = post.col + 0.5;
  for (const z of S.zombies) {
    if (z.x < x - 0.5 || z.x > x + stats.range || !fits(z) || !canAim(z)) continue;
    if (!best || z.x < best.x) best = z;
  }
  return best;
}

// ── shots ──

function addShot(kind, lane, x, tlane, tx, T, more) {
  const shot = Object.assign({ id: S.nextId++, kind, lane, x, y: 0, tx, tlane, t: 0, T, x0: x }, more);
  S.shots.push(shot);
  return shot;
}
function postShoots(post, shot) {
  post.shotAt = S.time;
  GameEvents.emit('shoot', { post, shot });
}

function stepPosts(dt) {
  const drums = S.posts.filter((p) => p.kind === 'band' && p.mastery === 'b' && p.off <= S.time);
  for (const post of S.posts.slice()) {
    if (post.off > S.time || post.hp <= 0 && !POSTS[post.kind].floor) continue;
    const stats = postStats(post.kind, post.level, post.mastery);
    if (!stats.rate && !post.mastery) continue;
    const step = dt * postPace(post, drums);
    if (post.mastery) stepSkill(post, stats, step);
    if (POST_RUNS[stats.act]) { POST_RUNS[stats.act](post, stats, step); continue; }
    if (!stats.rate) continue;
    post.cd = Math.max(0, post.cd - step);
    if (post.cd <= 0 && POST_ACTS[stats.act] && POST_ACTS[stats.act](post, stats, dt)) post.cd = 1 / stats.rate;
  }
}

// how many times faster it works now: the Power surge, Drums beside it
function postPace(post, drums) {
  let pace = post.boost > S.time ? post.boostBy || 1 : 1;
  for (const d of drums) {
    if (d === post) continue;
    const s = postStats(d.kind, d.level, d.mastery);
    if (Math.abs(d.lane - post.lane) <= s.hasteRange && Math.abs(d.col - post.col) <= s.hasteRange) { pace *= s.haste; break; }
  }
  return pace;
}

function stepShots(dt) {
  const flying = S.shots;
  S.shots = [];
  const left = flying.filter((shot) => {
    shot.t += dt;
    if (shot.straight) return !stepStraight(shot, dt);
    if (shot.zombieId) { const z = zombieById(shot.zombieId); if (z) { shot.tx = z.x; shot.tlane = z.lane; } }
    shot.x = shot.x0 + (shot.tx - shot.x0) * Math.min(1, shot.t / shot.T);
    if (shot.t < shot.T) return true;
    landShot(shot);
    return false;
  });
  S.shots = left.concat(S.shots);
}
// moves a straight shot; true when it hit or left the field
function stepStraight(shot, dt) {
  const from = shot.x;
  shot.x += SHOT_SPEED * dt;
  let best = null;
  for (const z of S.zombies) {
    if (zombieOut(z) || isFlying(z) || !inLane(z, shot.lane) || z.x < from - SHOT_HIT || z.x > Math.min(TARGET_X, shot.x + SHOT_HIT / 2)) continue;
    if (!best || z.x < best.x) best = z;
  }
  if (best) {
    damageZombie(best, shot.damage * chalkFactor(shot), shot.hit, true);
    if (shot.push) pushZombie(best, shot.push);
    if (shot.cough) coughAt(shot.lane, best.x, shot.cough);
    return true;
  }
  return shot.x >= SPAWN_X || shot.t >= shot.T;
}
function chalkFactor(shot) { return (shot.kind === 'chalk' || shot.kind === 'eraser') && isRain() ? RAIN_CHALK : 1; }

// a shot that flew to its place
function landShot(shot) {
  if (shot.hero) { landStone(shot); return; }
  if (shot.postId) { const post = S.posts.find((p) => p.id === shot.postId); if (post) damagePost(post, shot.damage); return; }
  if (shot.r) { splashAt(shot.tlane, shot.tx, shot.r, shot.damage, shot.kind, shot.wet, shot); return; }
  const z = zombieById(shot.zombieId);
  if (!z || zombieOut(z)) return;
  if (shot.net) { if (holdZombie(z, shot.net, 'netted')) addZone('net', z.lane, z.x, 0.5, shot.net); return; }
  if (shot.breaks && z.armour > 0) breakArmour(z);
  if (shot.wet) wetZombie(z);
  damageZombie(z, shot.damage, shot.hit, false);
}
// more: { paint, paintSlow } of the Paint balloons
function splashAt(lane, x, r, damage, kind, wet, more) {
  GameEvents.emit('splash', { lane, x, r, kind });
  for (const z of S.zombies.slice()) {
    if (zombieOut(z) || isAloft(z) || z.x > TARGET_X || !inArea(z, lane, x, r)) continue;
    if (wet) wetZombie(z);
    if (more && more.paint) paintZombie(z, more.paint, more.paintSlow);
    damageZombie(z, inArea(z, lane, x, r / 2) ? damage : damage * SPLASH_EDGE, 'splash', false);
  }
}

// ── building ──

function postAt(lane, col, floor) {
  return S.posts.find((p) => p.lane === lane && p.col === col && !!POSTS[p.kind].floor === !!floor) || null;
}

const BLOCKED_WHY = { // why nothing can be built on such a cell
  puddle: 'Nothing can stand in a puddle',
  sandpit: 'Nothing can stand in the sandpit',
  bench: 'A bench is in the way'
};

function canBuild(kind, lane, col) {
  const def = POSTS[kind];
  if (!S || S.result) return refuse('The day is over');
  if (!def || (kind === 'lantern' && S.lanterns === null)) return refuse('There is no such post');
  if (S.def.special === 'slingshot') return refuse('No new posts today: the stones do the work');
  if (S.belt) { if (!S.belt.includes(kind)) return refuse('Wait for this box on the belt'); }
  else if (kind === 'lantern') { if (!S.lanterns) return refuse('No lanterns left'); }
  else if (def.opens > S.day && !S.loadout.posts.includes(kind)) return refuse('Opens on day {day}', { day: def.opens });
  else if (!S.loadout.posts.includes(kind)) return refuse('This post was not picked for today');
  if (!S.lanes.includes(lane)) return refuse('Nobody comes this way today');
  if (!(col >= 0 && col < BUILD_COLS)) return refuse('Too close to the gate');
  const what = S.blocked[lane + ',' + col];
  if (what) return refuse(BLOCKED_WHY[what] || 'Something stands here');
  if (postAt(lane, col, def.floor)) return refuse('Something stands here');
  if (!S.belt && S.parts < def.price) return refuse('{n} parts short', { n: def.price - S.parts });
  return { ok: true };
}
function build(kind, lane, col) {
  const can = canBuild(kind, lane, col);
  if (!can.ok) return can;
  let spent = 0;
  if (S.belt) S.belt.splice(S.belt.indexOf(kind), 1);
  else if (kind === 'lantern') S.lanterns--;
  else { spent = POSTS[kind].price; S.parts -= spent; }
  const post = placePost(kind, lane, col, 1, spent);
  S.stats.builds++;
  GameEvents.emit('build', { post });
  return { ok: true, post };
}
function placePost(kind, lane, col, level, spent) {
  const hp = postStats(kind, level).hp;
  const post = { id: S.nextId++, kind, lane, col, level, mastery: null, hp, hpMax: hp, spent, cd: 0, skillCd: 0, fired: 0, skillAt: -9, shotAt: -9, hitAt: -9, off: 0, boost: 0 };
  S.posts.push(post);
  return post;
}

function upgradePrice(post) {
  const share = post.level < LEVEL_PRICE.length ? LEVEL_PRICE[post.level] : MASTERY_PRICE;
  return Math.round(POSTS[post.kind].price * share);
}
function canUpgrade(post, mastery) {
  if (!S || S.result) return refuse('The day is over');
  if (!post || !S.posts.includes(post)) return refuse('This post is gone');
  const price = upgradePrice(post);
  let no = null;
  if (post.mastery || post.kind === 'lantern') no = refuse('This is the highest level');
  else if (post.level === LEVEL_PRICE.length) {
    if (!Progress.masteriesOpen(S.day)) no = refuse('Opens on day {day}', { day: MASTERY_DAY });
    else if (mastery !== 'a' && mastery !== 'b') no = refuse('Pick one of the two');
  } else if (Progress.maxLevel(S.day) <= post.level) no = refuse('Opens on day {day}', { day: LEVEL_DAYS[post.level] });
  if (!no && S.parts < price) no = refuse('{n} parts short', { n: price - S.parts });
  return Object.assign(no || { ok: true }, { price });
}
function upgradePost(post, mastery) {
  const can = canUpgrade(post, mastery);
  if (!can.ok) return can;
  S.parts -= can.price;
  post.spent += can.price;
  if (post.level < LEVEL_PRICE.length) post.level++; else post.mastery = mastery;
  const hp = postStats(post.kind, post.level, post.mastery).hp;
  post.hp += hp - post.hpMax;
  post.hpMax = hp;
  if (post.mastery) post.skillCd = skillEvery(post);
  GameEvents.emit('upgrade', { post });
  return { ok: true, price: can.price, post };
}

// a damaged post returns less, so that selling is not a repair
function sellValue(post) {
  const whole = post.hpMax > 0 ? post.hp / post.hpMax : 1;
  return Math.floor(post.spent * upgradeValue('sell', SELL_SHARE) * whole + 1e-9);
}
function sellPost(post) {
  if (!S || S.result) return refuse('The day is over');
  if (!post || !S.posts.includes(post)) return refuse('This post is gone');
  const parts = sellValue(post);
  S.posts = S.posts.filter((p) => p !== post); // a new list: lanePosts() sees that it changed
  S.parts += parts;
  if (post.kind === 'lantern') S.lanterns++;
  GameEvents.emit('sell', { post, parts });
  return { ok: true, parts };
}

function damagePost(post, damage) {
  if (POSTS[post.kind].floor || post.hp <= 0) return;
  post.hp = Math.max(0, post.hp - damage);
  post.hitAt = S.time;
  if (post.hp > 0) return;
  S.posts = S.posts.filter((p) => p !== post);
  const parts = Math.round(post.spent * FALL_SHARE);
  GameEvents.emit('postFall', { post, parts });
  earnParts(parts, post.lane, post.col + 0.5);
}
