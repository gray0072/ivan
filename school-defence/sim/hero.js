'use strict';

// School Defence — the hero on the roof: the stone, the stumble, the upgrades of the shot (SPEC › The hero).

function isSlingDay() { return S.def.special === 'slingshot'; }

// the hero's numbers now, with the upgrades and the special day; also for the cards
function heroStats() {
  const sling = isSlingDay();
  return {
    damage: sling ? SLING_BASE * SLING_DAMAGE : upgradeValue('damage', STONE_DMG),
    reload: S.curing ? Math.min(CURE_RELOAD, upgradeValue('reload', HERO_RELOAD)) : upgradeValue('reload', HERO_RELOAD) * (sling ? SLING_RELOAD : 1),
    flight: STONE_FLIGHT * upgradeValue('flight', 1),
    stumble: S.diff.stumble + upgradeValue('stumble', 0),
    bounce: upgradeValue('bounce', 0),
    every: upgradeValue('every', 0), bigDamage: upgradeValue('bigDamage', 0) * (sling ? SLING_DAMAGE : 1), bigPush: upgradeValue('bigPush', 0)
  };
}

function throwStone(zombieId) {
  if (!S || S.result) return refuse('The day is over');
  const z = zombieById(zombieId);
  if (!z || zombieOut(z)) return refuse('Too late: already asleep');
  if (S.hero.reload > 0) return refuse('');
  const h = heroStats();
  S.hero.reload = h.reload;
  S.hero.shots++;
  S.stats.stones++;
  const big = !S.curing && h.every > 0 && S.hero.shots % h.every === 0;
  const kind = S.curing ? 'vaccine' : big ? 'chestnut' : S.up.marbles ? 'marble' : 'stone';
  const shot = addShot(kind, z.lane, -0.5, z.lane, z.x, h.flight, {
    from: 'hero', hero: true, zombieId: z.id, damage: big ? h.bigDamage : h.damage, push: big ? h.bigPush : 0, bounce: h.bounce
  });
  GameEvents.emit('stone', { shot });
  return { ok: true };
}

function landStone(shot) {
  const z = zombieById(shot.zombieId);
  if (!z || zombieOut(z)) return;
  if (S.curing) { cureZombie(z); return; }
  interruptZombie(z);
  damageZombie(z, shot.damage, 'light', false);
  stumbleZombie(z, heroStats().stumble);
  if (shot.push) pushZombie(z, shot.push);
  if (shot.bounce) bounceStone(shot, z);
}
// the Ricochet: on to the nearest other zombie, once
function bounceStone(shot, from) {
  let best = null, near = shot.bounce + 1e-9;
  for (const z of S.zombies) {
    if (z === from || zombieOut(z)) continue;
    const d = Math.hypot(z.x - from.x, laneGap(z, from.lane));
    if (d <= near) { near = d; best = z; }
  }
  if (best) addShot(shot.kind, from.lane, from.x, best.lane, best.x, RICOCHET_FLIGHT, { from: from.id, hero: true, zombieId: best.id, damage: shot.damage });
}

function stepHero(dt) { S.hero.reload = Math.max(0, S.hero.reload - dt); }
