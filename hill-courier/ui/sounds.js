'use strict';

// Hill Courier — game events turned into sounds, in one place: what is heard, how loud, how often. Sounds.frame(run, input, dt) moves
// the held sounds (the engine follows the wheels and the load, the wind the speed); Sounds.on switches the driving sounds on.

const Sounds = (() => {
  let active = false, rev = 0;
  const susp = [];
  const lastAt = {};
  // the same sound at most once per `gap` seconds
  function often(name, gap) {
    const now = performance.now() / 1000;
    if (now - (lastAt[name] || -9) < gap) return false;
    lastAt[name] = now;
    return true;
  }
  const say = (name, k, gap = 0.05) => { if (active && often(name, gap)) Sound.play(name, k); };
  const KNOCK = { crate: 'wood', melon: 'soft', cake: 'soft', anvil: 'metal', pipes: 'metal', eggs: 'egg', sheep: 'soft', aquarium: 'glass', balloons: 'egg', bear: 'soft', fireworks: 'wood', lamp: 'glass', drone: 'metal', bell: 'metal', spare: 'soft' };

  Events.on('land', (e) => { const k = Math.min(1, (e.speed || 0) / 8); if (k > 0.12) say('land', k, 0.12); });
  Events.on('knock', (e) => {
    const k = Math.min(1, (e.force || 0) / 8);
    if (k < 0.08) return;
    say(KNOCK[e.kind] || 'wood', k, 0.09);
    if (e.kind === 'sheep' && k > 0.4) say('baa', 1, 2.5);
  });
  Events.on('cargoLost', () => say('cargoLost', 1, 0.3));
  Events.on('crash', () => say('crash', 1, 1));
  Events.on('coin', () => say('coin', 1, 0.05));
  Events.on('can', () => say('can', 1, 0.2));
  Events.on('parcel', () => say('gift', 1, 0.5));
  Events.on('mailbox', () => say('mailbox', 1, 0.5));
  Events.on('horn', () => say('horn', 1, 0.35));
  Events.on('moo', () => say('moo', 1, 1.2));
  Events.on('flip', () => say('flip', 1, 0.3));
  Events.on('crack', () => say('crack', 0.5, 0.15));
  Events.on('bridgeBreaks', () => { say('crack', 1, 0); say('rumble', 1, 1); });
  Events.on('eventStart', () => say('rumble', 1, 2));
  Events.on('splash', (e) => say('splash', Math.min(1, (e.speed || 2) / 8), 0.3));
  Events.on('wash', () => say('splash', 0.2, 0.6));
  Events.on('overheat', () => say('hiss', 1, 2));
  Events.on('energyLow', () => say('low', 1, 5));
  Events.on('gadget', (e) => say(e.type === 'spring' ? 'twang' : e.type === 'winch' ? 'metal' : 'whoosh', 0.6, 0.4));
  Events.on('bellRing', (e) => say('dong', e.k === undefined ? 0.6 : e.k, 0.35));
  Events.on('gateBell', () => say('bell', 1, 1));
  Events.on('gateKnock', () => say('knock2', 1, 0.3));
  Events.on('gateNo', () => say('no', 1, 1));
  Events.on('gateHit', (e) => say('boing', Math.min(1, (e.speed || 0) / 14), 0.4));
  Events.on('beamHit', (e) => say('donk', Math.min(1, 0.3 + (e.speed || 0) / 14), 0.4));
  Events.on('stumpHit', (e) => say('donk', Math.min(1, 0.2 + (e.speed || 0) / 14), 0.4));
  Events.on('gridHit', (e) => say('clank', Math.min(1, 0.3 + (e.speed || 0) / 14), 0.4));
  Events.on('barPassed', () => say('stamp', 1, 0.3));
  Events.on('gateShut', () => say('wood', 0.8, 0.5));
  Events.on('fenceHit', (e) => { say('boing', Math.min(1, (e.speed || 0) / 14), 0.4); say('cluck', 1, 1.5); });
  Events.on('fenceHop', () => say('cluck', 1, 1.5));
  Events.on('cough', (e) => say('cough', Math.min(1, 0.4 + (e.n || 0) * 0.2), 0.25));
  Events.on('delivered', () => say('win', 1, 1));
  Events.on('failed', () => say('fail', 1, 1));

  function frame(run, input, dt) {
    if (!active) return;
    const c = run.car, wh = c.wheels, body = c.body;
    // the engine turns with its wheels; in the air and on ice they run free and it howls
    let spin = 0, move = 0;
    wh.forEach((w, i) => {
      spin += Math.abs(w.w * w.r) / wh.length;
      if (susp[i] !== undefined && dt > 0) move = Math.max(move, Math.abs(w.susp - susp[i]) / dt);
      susp[i] = w.susp;
    });
    const gas = Math.max(input.gas, input.brake && Math.abs(run.speed) < 1.5 ? 0.5 : 0), dead = run.over === 'failed' || run.energy <= 0;
    const want = dead ? 0 : Math.min(1, Math.max(gas * 0.28, spin / 17));
    rev += (want - rev) * Math.min(1, dt * (gas ? 6 : 3.5));
    const type = run.build ? run.build.engine : 'petrol';
    if (dead && rev < 0.03) Sound.engine(null); else Sound.engine(type, type === 'turbo' ? rev * 0.7 + c.spool * 0.3 : rev, dead ? 0 : gas);
    const v = Math.hypot(body.vx, body.vy);
    Sound.wind(Math.min(1, Math.max(0, (v - 6) / 16)) * (c.grounded ? 0.7 : 1));
    // the springs creak when they move fast
    if (move > 1.2 && often('spring', 0.16)) Sound.play('spring', Math.min(1, move / 4));
  }
  return {
    frame,
    get on() { return active; },
    set on(v) { active = v; if (!v) { Sound.quiet(); rev = 0; susp.length = 0; } }
  };
})();
