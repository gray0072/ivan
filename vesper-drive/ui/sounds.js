'use strict';

// Vesper Drive — game events turned into sounds, in one place: what is heard, how loud, how often, from which side. Sounds.frame(world,
// input, dt) moves the held sounds of the player's car (core/engine.js); Sounds.on switches the sounds of the city. The recipes are in
// core/audio.js, the music in core/music.js. Checked by tools/sound-check.js.

// how the engine of a car sounds: 'four' | 'six' | 'eight' | 'electric'
function carVoice(car) {
  const id = car && car.build ? car.build.car : 'pip', data = typeof CARS !== 'undefined' && CARS ? (Array.isArray(CARS) ? CARS.find((c) => c.id === id) : CARS[id]) : null;
  return (data && data.voice) || CAR_VOICE[id] || 'four';
}

const Sounds = (() => {
  let active = false, me = null, gear = 0, gas = 0, boost = 0, scrape = 0;
  const lastAt = {};
  function often(name, gap) {
    const now = performance.now() / 1000;
    if (now - (lastAt[name] === undefined ? -9 : lastAt[name]) < gap) return false;
    lastAt[name] = now;
    return true;
  }
  // from the player: { volume 0…1, pan −1…1 }
  function from(x, z) {
    if (!me || x === undefined) return { volume: 1, pan: 0 };
    const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz);
    return { volume: Math.pow(Math.max(0, 1 - d / HEAR_M), 1.6), pan: d < 2 ? 0 : (-dx * Math.cos(me.a) + dz * Math.sin(me.a)) / d * 0.7 };
  }
  const play = (name, k = 1, gap = 0.05) => { if (active && often(name, gap)) Audio.play(name, { k }); };
  // the same event of the player's car and of another one, further away
  function near(name, e, k = 1, gap = 0.08) {
    if (!active) return;
    const own = !e.car || e.car === me, p = own ? { volume: 1, pan: 0 } : from(e.x === undefined ? e.car.x : e.x, e.z === undefined ? e.car.z : e.z);
    if (p.volume > 0.05 && often(name + (own ? '' : '.far'), gap)) Audio.play(name, { k, volume: p.volume * (own ? 1 : 0.7), pan: p.pan });
  }
  Events.on('hit', (e) => { const k = Math.min(1, (e.force || 0) / 12); if (k > 0.04) near(e.kind === 'prop' ? 'knock' : e.kind === 'rail' ? 'rail' : 'hit', e, k, 0.12); });
  Events.on('land', (e) => near('land', e, Math.min(1, (e.force || 0) / 10), 0.2));
  Events.on('shift', (e) => { if (!e.car || e.car === me) play(boost > 0.4 ? 'blowoff' : 'shift', Math.max(0.4, boost), 0.15); });
  Events.on('nitro', (e) => { if (e.on) near('nitro', e, 1, 0.4); });
  Events.on('splash', (e) => near('splash', e, 0.8, 0.4));
  Events.on('count', () => play('count', 1, 0.3));
  Events.on('go', () => play('go', 1, 1));
  Events.on('gate', () => play('gate', 1, 0.2));
  Events.on('lap', () => play('lap', 1, 1));
  Events.on('place', (e) => play(e.n < e.was ? 'up' : 'down', 1, 0.8));
  Events.on('raceEnd', (e) => play(e.result && e.result.place > 3 ? 'over' : 'win', 1, 2));
  Events.on('money', (e) => { if (e.sum > 0) play('money', 1, 0.3); });
  Events.on('found', () => play('found', 1, 0.5));
  Events.on('buy', () => { if (often('buy', 0.2)) Audio.play('buy'); });
  Events.on('driftEnd', (e) => { if ((!e.car || e.car === me) && e.score >= 100) play('gate', 0.6, 0.4); });

  function frame(world, input, dt) {
    if (!active) return;
    const car = me = world.player.car, stats = car.stats || {}, wet = car.wet || 0;
    let slip = 0, on = 0, surface = 'asphalt';
    for (const w of car.wheels || []) { slip = Math.max(slip, Math.abs(w.slip || 0)); if (w.surface) { on++; surface = w.surface; } }
    const v = Math.abs(car.speed || 0), air = car.air > 0.05;
    // off the gas with a full turbo: the air goes out
    if (gas > 0.5 && input.gas < 0.2 && boost > 0.45) play('blowoff', boost, 0.5);
    gas = input.gas; boost = car.boost || 0; gear = car.gear;
    Audio.engine({
      voice: carVoice(car), rpm: car.rpm || 0, load: input.gas * (input.hand ? 0.6 : 1), gear, boost, nitro: !!input.nitro && (car.nitro || 0) > 0 && v > 1,
      speed: v, slip: air ? 0 : Math.min(1, slip), surface, wet, air, big: !!(car.build && car.build.kind && car.build.kind.turbo === 'big'), power: stats.power
    });
    Audio.rain(world.weather && world.weather.kind === 'rain' ? 1 : (world.weather && world.weather.wet || 0) * 0.3);
    if (input.horn && often('horn', 0.42)) Audio.play('horn');
    if (input.lights && often('lights', 0.42)) Audio.play('tick');
    scrape = 0;
    // the nearest rival is heard as a soft second engine
    let best = null, bd = HEAR_M;
    for (const r of world.race ? world.race.cars : world.rivals || []) { const c = r.car || r; if (!c || c === car || c.x === undefined) continue; const d = Math.hypot(c.x - car.x, c.z - car.z); if (d < bd) { bd = d; best = c; } }
    Audio.rival(best ? { voice: carVoice(best), rpm: best.rpm || 0.4, ...from(best.x, best.z) } : null);
  }
  // a sound of the streets, at a place or beside the player (ui/flair.js)
  function at(name, x, z, k = 1, volume = 1) { if (!active) return; const p = from(x, z); if (p.volume > 0.03) Audio.play(name, { k, volume: p.volume * volume, pan: p.pan }); }
  return {
    frame, at, voice: carVoice,
    get on() { return active; },
    set on(v) { active = v; if (!v) { Audio.quiet(); boost = gas = 0; } }
  };
})();
