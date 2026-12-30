'use strict';

// School Defence — the scenes of tools/sim-check.js for days 15–30: the last posts, every mastery, the zombies and the
// states of days 17–23, the bosses and their warnings, the last teachers, the night, the special days, the full yard, the
// day of a full yard and of an empty one, the dawn. The kit is made in sim-check.js.
module.exports = ({ ok, near, got, events, yard, put, run, until, place, scene }) => {
  const FAR = 20;
  const cast = (z, limit) => until(() => z.act === 'cast', limit || 40);
  // the time from the warning of a boss to its move, and whether a stone in that time cancels it
  const warned = (z, name) => {
    until(() => z.act !== 'cast', 10); events.length = 0; cast(z); const at = S.time;
    ok(got('bossCast').length === 1, name + ': a warning first');
    until(() => got('bossMove').length, 10); ok(S.time - at >= 1.2 - SIM_DT * 1.5, `${name}: the warning is long enough (${(S.time - at).toFixed(2)} s)`);
  };
  const cancelled = (z, name) => {
    until(() => z.act !== 'cast', 10); events.length = 0; cast(z); S.hero.reload = 0; throwStone(z.id); run(STONE_FLIGHT + 0.1);
    ok(got('bossCancel').length === 1 && !got('bossMove').length && z.act !== 'cast', name + ': a stone cancels it');
  };

  // ── the range ──
  yard('range', 16); {
    for (const kind of ['chalk', 'tennis', 'static', 'balloon']) {
      S.posts = []; S.zombies = []; S.shots = []; const reach = 0.5 + POSTS[kind].range, z = put('big', 2, reach + 0.6), hp = z.hp; z.speed = 0; place(kind, 2, 0); run(3);
      ok(z.hp === hp, kind + ' does not reach further than its range'); z.x = reach - 0.2; run(4); ok(z.hp < hp, kind + ' reaches as far as its range');
      ok(postStats(kind, 1).range < postStats(kind, 2).range && postStats(kind, 2).range < postStats(kind, 3).range, kind + ' reaches further with each level');
    }
    S.posts = []; S.zombies = []; const z = put('big', 2, COLS + 0.4); z.speed = 0; for (const kind of ['chalk', 'tennis', 'balloon', 'static', 'drone', 'foam', 'band', 'books']) place(kind, 2, 7); run(6); ok(z.hp === z.hpMax, 'no post hits anybody at the gate');
    throwStone(z.id); run(0.5); ok(z.hp < z.hpMax, 'the hero does');
  }

  // ── the last posts ──
  yard('static', 16); {
    const zs = [put('big', 2, 5), put('big', 2, 6.5), put('big', 1, 7.5), put('big', 1, 8.4)]; for (const z of zs) z.speed = 0; place('static', 2, 2); run(0.1);
    const lost = zs.map((z) => z.hpMax - z.hp), s = POSTS.static; near(lost[0], s.damage, 'the zap hits the first'); near(lost[1], s.damage * s.jumpKeep, 'jumps on, a bit weaker'); near(lost[2], s.damage * s.jumpKeep ** 2, 'and once more'); ok(lost[3] === 0, 'then it ends');
    ok(got('zap').length === 1 && got('zap')[0].d.points.length === 4, 'the points of the lightning are told');
    zs[0].wetUntil = S.time + 99; const hp = zs[0].hp; run(1 / s.rate); near(hp - zs[0].hp, s.damage * s.wetFactor, 'twice as strong on a wet one');
  }
  yard('band', 18); {
    const a = put('walker', 2, 4), b = put('walker', 1, 5), c = put('walker', 4, 4), d = put('walker', 2, 7); place('band', 2, 2); run(0.1);
    near(a.x, 4 + POSTS.band.push, 'pushes back', 0.05); near(b.x, 5 + POSTS.band.push, 'in the next lane too', 0.05); ok(c.hp === c.hpMax && d.hp === d.hpMax, 'not further'); near(a.hpMax - a.hp, POSTS.band.damage, 'and hurts a little');
    const x = a.x; run(1 / POSTS.band.rate + 0.1); ok(a.x < x, 'whoever holds its ears is not pushed again at once');
  }
  yard('drone', 22); {
    const s = put('sign', 1, 6), f = put('floater', 3, 5.5); s.speed = f.speed = 0; const p = place('drone', 2, 1); run(8);
    ok(p.drones.length === 1 && f.hp < f.hpMax, 'the drone finds the floating one'); ok(zombieOut(f), 'and knocks it out'); run(6); ok(s.hp < s.hpMax && s.armour === s.armourMax && isWet(s), 'it drops over the sign and makes wet');
    S.zombies = []; const far = put('walker', 2, 1.5 + POSTS.drone.range + 0.4); far.speed = 0; run(3); ok(far.hp === far.hpMax, 'it does not fly further than its range');
  }
  yard('foam', 24); {
    const zs = [put('big', 2, 4), put('big', 2, 5), put('rubber', 2, 5.2)], far = put('big', 2, 7); place('foam', 2, 2); run(0.1);
    ok(zs.every((z) => z.hp < z.hpMax) && far.hp === far.hpMax, 'hits everybody just ahead'); near(walkSpeed(zs[0]) / zs[0].speed, POSTS.foam.foamSlow, 'and slows'); near(walkSpeed(zs[2]) / zs[2].speed, 1, 'not the rubber suit');
  }

  // ── masteries ──
  yard('masteries open', 15); { const p = place('chalk', 2, 1, 3); ok(canUpgrade(p, 'a').why === 'Opens on day {day}' && canUpgrade(p, 'a').params.day === MASTERY_DAY, 'not before their day'); }
  yard('masteries', 24); {
    for (const kind of POST_IDS) for (const m of ['a', 'b']) {
      const p = place(kind, 2, 3, 3); ok(canUpgrade(p).why === 'Pick one of the two', `${kind}: has to be picked`); const price = Math.round(POSTS[kind].price * MASTERY_PRICE), had = S.parts;
      ok(upgradePost(p, m).ok && p.mastery === m && S.parts === had - price && !canUpgrade(p, 'a').ok, `${kind}.${m}: bought once`); S.posts = []; S.parts = 5000;
    }
  }
  const alone = (kind, col, mastery, title) => { yard(title, 24); return place(kind, 2, col, 3, mastery); };
  { alone('chalk', 1, 'a', 'chalk storm'); const z = put('big', 2, 5); z.speed = 0; run(4.5); near(got('hit').length, 4.5 * POSTS.chalk.a.rate, 'twice as fast', 1.5); }
  { alone('chalk', 1, 'b', 'eraser cloud'); const z = put('big', 2, 4), d = place('desk', 2, 2, 3); until(() => z.flags.cough, 20); ok(z.flags.cough && got('shoot').some((e) => e.d.shot.kind === 'eraser'), 'the dust makes it cough'); const hp = d.hp; run(POSTS.chalk.b.cough - 0.5); ok(d.hp === hp, 'and it cannot bang'); }
  { const p = alone('desk', 3, 'a', 'lockers'), z = put('jumper', 2, 4.5); run(4); ok(z.x === 4 && p.hpMax === POSTS.desk.a.hp, 'nobody jumps over them'); const c = put('cart', 2, 4.3); run(3); ok(!c.flags.cart && S.posts.includes(p), 'and a cart stops'); }
  { alone('desk', 3, 'b', 'springboard'); const z = put('walker', 2, 4.2); until(() => z.x > 5, 15); ok(z.x > 6 && got('skill').length === 1, 'throws the one that bangs far back'); }
  { alone('balloon', 1, 'a', 'big bucket'); const z = put('big', 2, 5), o = put('big', 2, 6.2); z.speed = o.speed = 0; run(1.5); ok(z.hp < z.hpMax && o.hp < o.hpMax, 'a wider splash'); }
  { alone('balloon', 1, 'b', 'paint balloons'); const z = put('sign', 2, 5), s = put('shouter', 1, 5); run(1.3); ok(z.flags.painted && s.flags.painted && isQuiet(s), 'painted, the megaphone is quiet'); near(walkSpeed(z) / z.speed, POSTS.balloon.b.paintSlow, 'walks slowly'); const hp = z.hp; damageZombie(z, 10, 'light', true); near(z.hp, hp - 10, 'the sign does not help'); S.posts = []; run(POSTS.balloon.b.paint + 1); ok(!z.flags.painted, 'for a while'); }
  { alone('soap', 5, 'a', 'long slide'); const z = put('runner', 2, 6.2); until(() => got('slip').length, 10); near(z.x, 5.6 + POSTS.soap.a.slideBack, 'slides far back', 0.15); }
  { alone('soap', 5, 'b', 'super glue'); const z = put('cart', 2, 6.2); until(() => z.flags.glued, 20); ok(z.flags.glued && !z.flags.cart, 'holds a cart, the cart is gone'); const x = z.x; run(POSTS.soap.b.glue - 0.5); ok(z.x === x, 'it stands'); run(1.5); ok(!z.flags.glued && z.x < x, 'then walks on'); }
  { alone('tennis', 2, 'a', 'football cannon'); const z = put('big', 2, 6); until(() => got('push').length, 10); ok(got('push').length === 1 && got('shoot').some((e) => e.d.shot.kind === 'football'), 'a football pushes back'); }
  { alone('tennis', 2, 'b', 'twin launcher'); const a = put('big', 1, 6), b = put('big', 3, 6), c = put('big', 0, 6); run(1.5); ok(a.hp < a.hpMax && b.hp < b.hpMax && c.hp === c.hpMax, 'the two lanes beside it'); }
  { alone('books', 3, 'a', 'dictionary'); const z = put('cart', 2, 5); z.speed = 0; z.hp = z.hpMax = 5000; until(() => got('armourBreak').length, 20); ok(got('shoot').filter((e) => e.d.shot.kind === 'dictionary').length === 1 && !z.flags.cart, 'every third book breaks armour'); }
  { alone('books', 3, 'b', 'shelf drop'); const zs = [put('big', 2, 4.5), put('big', 2, 5), put('big', 2, 5.3)]; for (const z of zs) z.speed = 0; run(0.8); ok(zs.every((z) => z.hp < z.hpMax), 'a book for everybody'); }
  { alone('static', 2, 'a', 'big coil'); const zs = []; for (let i = 0; i < 6; i++) zs.push(put('big', 2, 4 + i * 0.5)); for (const z of zs) z.speed = 0; run(0.1); ok(zs.every((z) => z.hp < z.hpMax), 'twice as many'); }
  { alone('static', 2, 'b', 'magnet'); const z = put('bucket', 2, 4), g = put('digger', 1, 4); g.speed = 0; const had = g.armour; until(() => got('magnet').length >= 2, 15); ok(!z.flags.bucket, 'the bucket flies away'); near(had - g.armour, POSTS.static.b.magnetBoss, 'of the Digger a piece'); }
  { alone('band', 2, 'a', 'tuba'); const z = put('walker', 2, 4); run(0.1); near(z.x, 4 + POSTS.band.a.push, 'pushes further', 0.05); }
  { const p = alone('band', 2, 'b', 'drums'), c = place('chalk', 1, 2), z = put('walker', 2, 4); run(0.1); ok(z.act === 'stun' && z.x < 4.01, 'stuns'); near(postPace(c, [p]), POSTS.band.b.haste, 'the post beside it is faster'); near(postPace(place('chalk', 2, 5), [p]), 1, 'not one further away'); }
  { const p = alone('drone', 1, 'a', 'second drone'); put('big', 2, 5); run(1); ok(p.drones.length === 2, 'two of them'); }
  { alone('drone', 1, 'b', 'net'); const z = put('football', 2, 6); until(() => z.flags.netted, 20); ok(z.flags.netted && !z.flags.charge, 'a net holds one, the charge is over'); const x = z.x; run(2); ok(z.x === x, 'it stands'); const b = put('digger', 1, 5); ok(!holdZombie(b, 5, 'netted'), 'a boss tears it'); }
  { alone('foam', 2, 'a', 'cola geyser'); const z = put('big', 2, 4); z.speed = 0; until(() => got('skill').length, 10); ok(S.zones.some((q) => q.kind === 'cola') && z.hpMax - z.hp >= POSTS.foam.a.burstDamage * ZOMBIES.big.takes.splash, 'a big burst'); }
  { alone('foam', 2, 'b', 'fire extinguisher'); const z = put('walker', 2, 4); z.hp = z.hpMax = 999; run(0.1); near(walkSpeed(z) / z.speed, POSTS.foam.b.foamSlow, 'slows much more'); }

  // ── the last zombies and what can happen to them ──
  yard('floater', 17); {
    const z = put('floater', 2, 5); place('desk', 2, 3); place('chalk', 2, 1); place('balloon', 2, 0); run(5); ok(z.x < 4 && z.hp === z.hpMax, 'floats over walls, shots miss');
    throwStone(z.id); run(STONE_FLIGHT + 0.1); ok(z.act === 'fall' && S.stats.balloonsPopped === 1 && got('interrupt').some((e) => e.d.what === 'balloon'), 'a stone pops the balloon'); run(FALL_TIME + 0.2); ok(z.y === 0 && !z.flags.balloon, 'and it is on the ground'); run(3); ok(z.hp < z.hpMax, 'now it can be hit');
    S.posts = []; const o = put('floater', 3, 1), lives = S.lives; until(() => o.gone, 10); ok(S.lives === lives - 1, 'over the barricade into the school');
  }
  yard('rubber', 18); { const z = put('rubber', 2, 5.9); place('soap', 2, 5); S.weather.rain = true; run(1); near(5.9 - z.x, ZOMBIES.rubber.speed, 'never slow', 0.02); ok(!isWet(z), 'never wet'); damageZombie(z, 100, 'zap'); near(z.hpMax - z.hp, 100 * ZOMBIES.rubber.takes.zap, 'a zap hardly bothers it'); paintZombie(z, 5, 0.5); ok(!z.flags.painted, 'paint does not stick'); }
  yard('shouter', 19); {
    const s = put('shouter', 2, 6), a = put('walker', 2, 5.5), c = put('walker', 2, 2); run(SIM_DT * 2); near(walkSpeed(a) / a.speed, ZOMBIES.shouter.shout, 'hurries those near it'); near(walkSpeed(c) / c.speed, 1, 'not those further away');
    throwStone(s.id); run(STONE_FLIGHT + 0.1); ok(s.flags.quiet && isQuiet(s) && got('interrupt').some((e) => e.d.what === 'megaphone'), 'a stone makes it quiet'); near(walkSpeed(a) / a.speed, 1, 'nobody hurries'); run(ZOMBIES.shouter.quiet); ok(!s.flags.quiet, 'for a while');
  }
  yard('football', 22); {
    const z = put('football', 2, 5), p = place('desk', 2, 3); ok(z.act === 'charge' && z.flags.charge, 'charges'); until(() => !z.flags.charge, 10); near(p.hpMax - p.hp, ZOMBIES.football.crash, 'hits the first post hard'); ok(got('bang')[0].d.crash === true, 'and it is told'); near(z.speed, ZOMBIES.football.speed2, 'then it is slow');
    const s = put('football', 1, 5); throwStone(s.id); run(STONE_FLIGHT + 0.1); ok(!s.flags.charge, 'a stone ends the charge');
    const o = put('football', 3, 1.5), b = S.barricades[3], hp = b.hp; until(() => !o.flags.charge, 10); near(hp - b.hp, ZOMBIES.football.crash, 'a barricade too');
  }
  yard('cart', 23); {
    const z = put('cart', 2, 5), p = place('desk', 2, 3, 3); damageZombie(z, 50, 'light', true); ok(z.hp === z.hpMax, 'the cart takes straight shots'); damageZombie(z, 50, 'splash'); near(z.hpMax - z.hp, 50, 'a splash goes over it');
    until(() => !z.flags.cart, 20); ok(!S.posts.includes(p) && got('postFall').length === 1, 'flattens the first post, however strong'); ok(z.hp > 0 && z.armour === 0 && S.stats.hats === 0, 'and leaves the cart there');
  }

  // ── bosses ──
  yard('rockstar', 15); {
    const z = put('rockstar', 2, 8), a = place('chalk', 1, 5), b = place('chalk', 4, 5), w = put('walker', 4, 4); z.hp = z.hpMax = 1e6; warned(z, 'the chord');
    ok(a.off > S.time && b.off <= S.time, 'the posts of three lanes fall silent'); near(walkSpeed(w) / w.speed, ZOMBIES.rockstar.haste, 'everybody runs'); ok(z.flags.playing, 'he plays'); run(ZOMBIES.rockstar.hasteTime + 0.2); near(walkSpeed(w) / w.speed, 1, 'for a while'); cancelled(z, 'the chord');
  }
  yard('digger', 20); {
    const z = put('digger', 2, 6), p = place('desk', 2, 3, 3); z.hp = z.hpMax = 1e6; events.length = 0; cast(z); ok(z.flags.load === 'desk' && z.x >= 4, 'takes the post into the bucket'); until(() => got('bossMove').length); ok(!S.posts.includes(p) && !z.flags.load && got('postFall').length === 1, 'and throws it away');
    place('desk', 2, 1, 3); warned(z, 'the bucket'); const q = place('desk', 2, 0, 3); cancelled(z, 'the bucket'); ok(S.posts.includes(q) && !z.flags.load, 'the post stands');
    const s = put('digger', 1, 6); damageZombie(s, 100, 'light', true); ok(s.hp === s.hpMax && s.armour < s.armourMax, 'the bucket takes straight shots'); damageZombie(s, 100, 'heavy'); near(s.hpMax - s.hp, 100, 'a book falls behind it');
  }
  yard('circus', 25); {
    const z = put('circus', 2, 9.6); z.hp = z.hpMax = 1e6; until(() => z.phase === 2, 20); near(z.x, ZOMBIES.circus.parkX, 'stops in the yard'); warned(z, 'the cannon');
    const f = S.zombies.find((o) => o.look === 'cannon'); ok(f && f.act === 'fly' && f.flight && S.zones.some((q) => q.kind === 'aim' && q.lane === f.lane), 'one flies, its place is marked'); run(1.4); ok(f.y > 1, 'high'); S.hero.reload = 0; throwStone(f.id); run(STONE_FLIGHT + FALL_TIME + 0.3); ok(f.y === 0 && f.x > ZOMBIES.circus.landX[1] && f.act === 'stun', 'a stone knocks it down, it sits there');
    until(() => S.zombies.some((o) => o.look === 'acrobat'), 30); ok(S.zombies.filter((o) => o.look === 'acrobat').length === ZOMBIES.circus.acrobats && S.zombies.some((o) => o.look === 'acrobat' && o.flags.pole), 'acrobats come');
    until(() => S.zombies.some((o) => o.look === 'stilts'), 60); ok(S.zombies.some((o) => o.look === 'stilts'), 'and the one on stilts'); S.zombies = []; const st = spawnZombie('walker', 1, 5, 1, { look: 'stilts' }); place('chalk', 1, 3).cd = 1e9; place('desk', 1, 1, 3, 'a'); run(16); near(st.x, 2, 'steps over a post, not over the Lockers', 0.05);
  }
  yard('circus, landing', 25); { const z = put('circus', 2, 7.5); z.hp = 1e6; until(() => S.zombies.some((o) => o.look === 'cannon'), 30); const f = S.zombies.find((o) => o.look === 'cannon'); until(() => !f.flight, 10); ok(f.x >= ZOMBIES.circus.landX[0] - 0.01 && f.x <= ZOMBIES.circus.landX[1] + 0.01 && f.y === 0, 'lands behind the posts'); }
  yard('circus, patience', 25); { put('circus', 1, 9.6).hp = 1e7; until(() => S.result, 400); ok(S.result && !S.result.won, 'at last it walks into the school'); }
  yard('mayor', 30, { night: true }); {
    const def = ZOMBIES.mayor, z = put('mayor', 2, 8); ok(z.phase === 1 && z.flags.balloons === def.balloons, 'behind the balloons'); damageZombie(z, 50, 'light', true); ok(z.hp === z.hpMax && z.flags.balloons === def.balloons, 'straight shots do not reach');
    throwStone(z.id); run(STONE_FLIGHT + 0.1); ok(z.flags.balloons === def.balloons - 1 && S.stats.balloonsPopped === 1, 'a stone pops one'); damageZombie(z, def.balloonHp, 'light', true); ok(z.flags.balloons === def.balloons - 2, 'enough shots pop one too'); run(def.balloonEvery + 0.2); ok(z.flags.balloons === def.balloons - 1, 'and they come back');
    warned(z, 'the march'); cancelled(z, 'the march');
    const hp = z.hp; damageZombie(z, 100, 'splash'); near(hp - z.hp, 100, 'a splash flies over the balloons'); damageZombie(z, z.hp - z.hpMax * def.walkFrom + 1, 'splash'); run(BOSS_STUMBLE + 0.2);
    ok(z.phase === 2 && z.flags.balloons === 0 && got('bossPart').some((e) => e.d.part === 2) && S.zombies.filter((o) => o.kind === 'sign').length === def.guards, 'on foot, with guards'); const guards = S.zombies.length; z.hp = z.hpMax; warned(z, 'the speech'); ok(S.zombies.length === guards + def.guardsMore, 'more guards after a speech'); cancelled(z, 'the speech');
    const w = put('walker', 1, 5); ok(S.weather.night, 'still night'); damageZombie(z, 1e6, 'heavy'); ok(z.phase === 3 && !zombieOut(z) && S.curing && !S.weather.night && got('dawn').length === 1 && z.hp === def.doses, 'dawn: nobody is knocked out');
    damageZombie(z, 1e6, 'heavy'); ok(z.hp === def.doses, 'hits do nothing any more'); run(DAWN_PAUSE + 0.2); ok(heroStats().reload <= CURE_RELOAD, 'the hero is quick now');
    S.hero.reload = 0; throwStone(w.id); ok(S.shots.some((s) => s.kind === 'vaccine'), 'throws the vaccine'); run(STONE_FLIGHT + 0.1); ok(w.act === 'cured' && S.stats.cured === 1, 'one dose cures a zombie'); ok(z.hp === def.doses - 1 && !got('dose').length, 'and counts for the town');
    for (let i = 1; i < def.doses; i++) { until(() => S.hero.reload <= 0, 5); throwStone(z.id); run(STONE_FLIGHT + 0.1); if (i === 1) near(z.flags.cure, 2 / def.doses, 'the cure grows'); }
    ok(z.act === 'cured' && got('dose').length === def.doses - 1 && !S.queue.length && S.zombies.every(zombieOut), 'the last dose cures the whole town');
  }
  // the worst morning: the sun rises with the Mayor in a broken door; whoever is tapped twice a second, the day is won, and it lasts
  for (const who of ['the Mayor', 'the others first', 'nobody']) {
    yard('cure, tapping ' + who, 30, { night: true }); for (const b of S.barricades) { b.hp = 0; b.broken = true; }
    const z = put('mayor', 2, 0.1), had = ['walker', 'cart', 'football', 'floater', 'jumper'].map((kind, lane) => put(kind, lane, 0.6 + lane)), lives = S.lives; S.waves = 1; S.cleared = 0; place('chalk', 1, 3); dawnBreaks(z);
    let most = 0, next = 0; const from = S.time;
    while (!S.result && S.time - from < 90) {
      if (who !== 'nobody' && S.time >= next) { const o = who === 'the Mayor' ? z : S.zombies.find((q) => q !== z && !zombieOut(q)) || z; throwStone(o.id); next = S.time + 0.5; }
      run(SIM_DT); most = Math.max(most, S.zombies.filter((q) => !zombieOut(q)).length);
      if (who === 'nobody' && S.time - from > CURE_TIME - 1) break;
    }
    if (who === 'nobody') { ok(S.lives === lives && !S.result && had.every((q) => !zombieOut(q)), 'nobody but the Mayor gets in, and he takes his time'); ok(got('bang').length === 0 && S.stats.knocked === 0, 'nobody bangs, no post shoots'); ok(most >= 15 && most <= CROWD_MAX, 'a last crowd comes: ' + most); continue; }
    ok(S.result && S.result.won && S.lives === lives, 'won without losing a life'); ok(S.time - from >= 17 && S.time - from <= 26, `the cure lasts ${(S.time - from).toFixed(0)} s`); ok(S.zombies.every(zombieOut) && !S.queue.length, 'everybody is well');
  }
  yard('guests', 29); { const g = spawnZombie('strongman', 2, 0.1, 1, { guest: true }); S.barricades[2].hp = 0; S.barricades[2].broken = true; const lives = S.lives; until(() => g.gone, 30); ok(S.lives === lives - GUEST_LIVES && !S.result, 'a guest takes some lives, not all'); ok(DAYS[29].waves.some((w) => w.some((q) => q.guest && q.kind === 'strongman')) && DAYS[29].waves.some((w) => w.some((q) => q.guest && q.kind === 'bus')), 'the Strongman and the School Bus come again'); const a = put('strongman', 1, 6), b = put('bus', 3, 6); knockOut(b, 'heavy'); ok(S.boss === a, 'the bar shows the one that is left'); }
  scene('warnings'); { for (const id in ZOMBIES) { const z = ZOMBIES[id]; if (z.boss) ok(z.castTime * (z.castHit || 1) >= 1.2, id + ': at least 1.2 s of warning'); } }

  // ── the last teachers ──
  yard('physics', 21, { loadout: { teachers: ['physics'] } }); { const p = place('chalk', 2, 2), q = place('chalk', 2, 6); useTeacher('physics', 2, 2); near(postPace(p, []), TEACHERS.physics.haste, 'the posts around work faster'); near(postPace(q, []), 1, 'not further away'); run(TEACHERS.physics.last + 0.1); near(postPace(p, []), 1, 'for a while'); S.up = { physics1: true, physics2: true }; ok(teacherStats('physics').last === TEACHERS.physics.up1.last && teacherStats('physics').cd === TEACHERS.physics.up2.cd, 'its upgrades'); }
  yard('head', 26, { loadout: { teachers: ['head'] } }); {
    const a = put('walker', 0, 3), b = put('floater', 4, 7), c = put('digger', 2, 4); place('desk', 2, 2, 3); cast(c); const x = c.x, xs = [a.x, b.x]; useTeacher('head', 2, 4); near(a.x, xs[0] + TEACHERS.head.push, 'everybody steps back', 0.01); near(b.x, xs[1] + TEACHERS.head.push, 'in every lane', 0.01); ok(c.x === x && c.act !== 'cast' && got('bossCancel').length === 1, 'a boss only forgets what it was doing'); run(1); ok(a.act === 'stumble', 'and stumbles');
    S.up = { head1: true, head2: true }; ok(teacherStats('head').push === TEACHERS.head.up1.push && teacherStats('head').cd === TEACHERS.head.up2.cd, 'its upgrades');
  }

  // ── the night ──
  yard('night', 16, { night: true }); {
    S.lamps = []; const z = put('walker', 2, 6); z.speed = 0; place('chalk', 2, 1); run(3); ok(z.hp === z.hpMax && isLit(2, 6) === 0 && !zombieVisible(z), 'posts do not shoot into the dark'); throwStone(z.id); run(0.5); ok(z.hp < z.hpMax, 'the hero aims at the eyes'); const hp = z.hp; S.lamps = [{ lane: 2, col: 6 }]; run(3); ok(z.hp < hp && zombieVisible(z), 'under a lamp they do'); ok(isLit(2, NIGHT_LIGHT - 0.1) === 1 && isLit(0, NIGHT_LIGHT + 0.5) === 0, 'the school lights its columns');
    S.lamps = []; const p = place('static', 0, 6); ok(isLit(0, 6.5 + POSTS.static.light) === 1 && yardLights().length === 2, 'a generator gives light'); p.kind = 'chalk'; ok(isLit(0, 6.5 + POSTS.static.light) === 0 && isLit(0, 7.4) === 1, 'another post a little');
  }
  yard('blackout', 21, { night: true, loadout: { posts: ['chalk'] } }); {
    S.lamps = []; ok(S.lanterns === DAYS[21].lanterns && S.lanterns > 0, 'lanterns are given'); ok(isLit(2, 1) === 0, 'the school is dark'); const n = S.lanterns, parts = S.parts, r = build('lantern', 2, 5); ok(r.ok && S.lanterns === n - 1 && S.parts === parts, 'a lantern is free'); ok(isLit(2, 5.5 + LANTERN_LIGHT) === 1, 'and gives light'); ok(canBuild('chalk', 2, 5).ok, 'a post can stand there');
    ok(sellPost(r.post).ok && S.lanterns === n, 'taken back'); S.lanterns = 0; ok(canBuild('lantern', 2, 5).why === 'No lanterns left', 'no more than there are'); S.up.lamps = true; ok(isLit(2, 1) === 1, 'the Yard lamps help');
  }
  yard('lantern, other day', 22); ok(!canBuild('lantern', 2, 5).ok && !POST_IDS.includes('lantern'), 'only on that day');

  // ── special days and the course of a day ──
  scene('supplies'); { startDay(28, { difficulty: 'medium', seed: 2 }); const had = S.parts; ok(DAYS[28].special === 'supplies' && had >= POSTS.books.price * 4, 'a box of parts at the start'); startWaves(); run(3); cheat(5); ok(S.parts === had, 'zombies drop nothing');
    const boxes = DAYS[28].supplies; ok(S.supplies.length === boxes.length && !S.supplies.some((b) => b.after < 1), 'the others are announced'); events.length = 0; until(() => { for (const z of S.zombies.slice()) knockOut(z, 'light'); return !S.supplies.length; }, 400); ok(S.wave === boxes[boxes.length - 1].after && got('supplies').length === boxes.length, 'and come when they were promised'); near(S.parts, had + boxes.reduce((n, b) => n + b.parts, 0), 'nobody else pays'); }
  scene('loadout'); { startDay(26, { difficulty: 'medium' }); ok(S.loadout.posts.length === LOADOUT_POSTS && S.loadout.teachers.length === LOADOUT_TEACHERS, 'six posts and three teachers'); const no = POST_IDS.find((id) => !S.loadout.posts.includes(id)); S.blocked = {}; S.parts = 9999; ok(canBuild(no, 0, 0).why === 'This post was not picked for today', 'only those can be built'); ok(useTeacher(TEACHER_IDS.find((id) => !S.teachers[id]), 2, 2).why === 'This teacher was not picked for today', 'only those can be called'); }
  scene('a full yard'); {
    yard('a full yard', 20); S.queue = []; for (let i = 0; i < CROWD_MAX + 20; i++) S.queue.push({ kind: 'walker', lane: i % 5, t: S.time + 0.1, wave: 1 }); run(1); ok(S.zombies.length === CROWD_MAX && S.queue.length === 20, 'the next ones wait outside'); for (let i = 0; i < 5; i++) knockOut(S.zombies[i], 'light'); run(0.5); ok(S.queue.length === 15, 'and come when there is room');
    S.queue = []; S.waves = 3; S.phase = 'break'; S.breakLeft = 10; run(1); near(S.breakLeft, 10 - CROWD_CLOCK, 'the clock of the break is slow', 0.05); S.zombies = []; run(1); near(S.breakLeft, 9 - CROWD_CLOCK, 'and runs again', 0.05);
    yard('an empty yard', 20); S.queue = [{ kind: 'walker', lane: 2, t: S.time + FAR, wave: 1 }, { kind: 'walker', lane: 2, t: S.time + FAR + 2, wave: 1 }]; run(INCOMING_TIME + 0.2); ok(S.zombies.length === 1 && Math.abs(S.queue[0].t - S.time - 2) < 0.3, 'the next ones hurry');
  }
  yard('slam', 20); { const z = put('walker', 2, 0.1), next = put('walker', 2, 1), boss = put('strongman', 2, 3); S.barricades[2].hp = 0; S.barricades[2].broken = true; const parts = S.parts; until(() => z.gone); ok(S.parts >= parts + SLAM_PARTS + 20 * SLAM_PARTS_DAY, 'everybody empties their pockets, more on late days'); ok(zombieOut(next), 'the lane falls asleep'); ok(boss.hp === boss.hpMax, 'not a boss'); }
  yard('slam later', 20); { S.lives = S.livesMax - S.diff.slamFull - 1; const next = put('walker', 2, 1); slamDoor(2); near(next.hpMax - next.hp, next.hpMax * SLAM_LATER, 'after a few of them the others are only hit', 1); }
  yard('a fallen post', 20, { loadout: { posts: ['chalk'] } }); { const p = build('chalk', 2, 2).post, parts = S.parts; damagePost(p, 1e6); near(S.parts - parts, Math.round(POSTS.chalk.price * FALL_SHARE), 'returns a part of its price'); near(got('postFall')[0].d.parts, S.parts - parts, 'and it is told'); }
  scene('the card of the day'); {
    // a pack in one lane against a few posts: what the new card stops, more throwers do not
    const pack = (day, kind, n, gap, posts) => {
      DAYS[99] = Object.assign({}, DAYS[day], { waves: [[waveGroup(kind, n, [2], 1, gap)]], parts: 0, blocked: [], prebuilt: posts.map(([k, col]) => [k, 2, col, 1]), tough: 1, strong: 0, slam: undefined });
      startDay(99, { difficulty: 'medium', seed: 1, loadout: { posts: ['chalk', 'desk', 'soap'] } }); startWaves(); until(() => S.result, 200);
      const lost = S.livesMax - S.lives; delete DAYS[99]; return lost;
    };
    const chalk = (...cols) => cols.map((col) => ['chalk', col]);
    ok(pack(3, 'runner', 8, 0.6, chalk(1, 2, 3)) > 0 && pack(3, 'runner', 8, 0.6, [...chalk(1, 2), ['desk', 4]]) === 0, 'day 3: a wall stops a pack of runners, one more thrower does not');
    ok(pack(8, 'runner', 10, 0.35, chalk(0, 1, 2, 3, 4)) > 0 && pack(8, 'runner', 10, 0.35, [...chalk(1, 2), ['soap', 5], ['soap', 6]]) === 0, 'day 8: soap stops runners, three more throwers do not');
    ok(pack(8, 'jumper', 9, 0.4, chalk(0, 1, 2, 3, 4)) > 0 && pack(8, 'jumper', 9, 0.4, [...chalk(1, 2), ['soap', 5], ['soap', 6]]) === 0, 'day 8: and jumpers');
  }
  scene('fewer and stronger'); { startDay(20, { difficulty: 'medium' }); const k = DAYS[20].strong, z = spawnZombie('walker', 2, 6, 1), b = spawnZombie('digger', 2, 8, 1); near(z.hpMax, Math.round(ZOMBIES.walker.hp * S.tough * k), 'more health'); near(z.parts, Math.round(ZOMBIES.walker.parts * k), 'more parts'); near(b.hpMax, Math.round(ZOMBIES.digger.hp * S.tough), 'not the boss'); }
};
