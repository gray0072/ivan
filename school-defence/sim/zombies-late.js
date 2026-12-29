'use strict';

// School Defence — the zombies of days 17–23 (SPEC › Zombies): entries of ZOMBIE_MOVES (what each part does is said in
// sim/zombies.js). The Rubber suit has none: its flag `rubber` in data/zombies.js is read where things slow, wet or glue.

// floats over posts, walls and floors until its balloon pops; lands inside the school
ZOMBIE_MOVES.floater = {
  spawn(z) { z.flags.balloon = true; z.y = z.def.height; setAct(z, 'fly', 0); },
  step(z, dt) {
    if (!z.flags.balloon) return false;
    setAct(z, 'fly', 0);
    z.x -= walkSpeed(z) * dt;
    if (z.x <= THROUGH_X) zombieThrough(z);
    return true;
  },
  stone(z) {
    if (!z.flags.balloon) return null;
    z.flags.balloon = false;
    S.stats.balloonsPopped++;
    dropZombie(z);
    return 'balloon';
  },
  ground(z, why) { if (why === 'stun') interruptZombie(z); },
  ko(z) { z.flags.balloon = false; }
};

// hurries everybody near it (hurry() in sim/zombies.js); a stone makes it quiet, paint too
ZOMBIE_MOVES.shouter = {
  spawn(z) { z.flags.megaphone = true; },
  stone(z) {
    const was = isQuiet(z);
    z.quietUntil = S.time + z.def.quiet;
    z.flags.quiet = true;
    return was ? null : 'megaphone';
  }
};

// charges: the first thing it runs into takes `crash` at once, then it is slow
ZOMBIE_MOVES.football = {
  spawn(z) { z.flags.charge = true; setAct(z, 'charge', 0); },
  lose(z) { z.flags.charge = false; z.speed = z.baseSpeed * z.def.speed2 / z.def.speed; },
  stone(z) { if (!z.flags.charge) return null; this.lose(z); return 'charge'; },
  crash(z, target) {
    if (!z.flags.charge) return false;
    this.lose(z);
    z.x = Math.max(z.x, target.kind ? target.col + 1 : BARRICADE_X);
    GameEvents.emit('bang', { target, z, crash: true });
    if (target.kind) damagePost(target, z.def.crash); else damageBarricade(target, z.def.crash);
    return true;
  },
  block(z, post) { return this.crash(z, post); },
  wall(z, barricade) { return this.crash(z, barricade); }
};

// the cart flattens the first post it reaches and is left behind; Lockers and Super glue stop it
ZOMBIE_MOVES.cart = {
  block(z, post) {
    if (!z.flags.cart) return false;
    GameEvents.emit('bang', { target: post, z, crash: true });
    if (!postStats(post.kind, post.level, post.mastery).stopsCart) damagePost(post, post.hp);
    breakArmour(z);
    return true;
  },
  wall(z, barricade) {
    if (!z.flags.cart) return false;
    GameEvents.emit('bang', { target: barricade, z, crash: true });
    damageBarricade(barricade, z.def.crash);
    breakArmour(z);
    return true;
  }
};
