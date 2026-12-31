'use strict';

// Vesper Drive — the three seconds before a race: the camera flies along the grid from the first car to the player's own and ends exactly where it
// stays while driving, with the name of the race on the screen. The world stands still. Enter, Space, a tap or the button go on at once.
//   Intro.start(world, trip) · Intro.step(dt, input) → true while it runs · Intro.look() puts the camera · Intro.stop()
// Used by game.js; a race driven again and a duel in the street begin without it.

const Intro = (() => {
  let run = null;
  const $ = (id) => document.getElementById(id), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  // where the eye stands and what it looks at: beside the first car, beside the middle of the grid, behind the player
  function shots(world, mode) {
    const race = world.race, me = race.me, C = CAMERA[mode] || CAMERA.near, first = race.cars.reduce((a, c) => (c.dist > a.dist ? c : a), me), k = me.car, s = Math.sin(k.a), c = Math.cos(k.a);
    const beside = (dist, side, up) => { const p = Race.at(race, dist, 0), q = Race.at(race, dist, Math.min(side, p.w / 2 - 0.8)); return [q.x, Math.max(p.y, City.ground(world.city, q.x, q.z, p.y + 1).y) + up, q.z]; };
    const at = (car, up) => [car.x, car.y + up, car.z];
    return [
      { eye: beside(first.dist + 9, INTRO.side, 1.0), to: at(first.car, 0.6), fov: 40 },
      { eye: beside((first.dist + me.dist) / 2 + 3, INTRO.side, 1.9), to: at(k, 0.7), fov: 46 },
      { eye: [k.x - s * C.back, k.y + C.up, k.z - c * C.back], to: [k.x + s * C.ahead, k.y + C.look, k.z + c * C.ahead], fov: C.fov }
    ];
  }
  // the Last Lap begins with the way itself: high over the beach road, down along the people with their lamps, to the first car
  function road(world) {
    const race = world.race, at = (m, up, side = 0) => { const p = Race.at(race, race.line + m, side); return [p.x, p.y + up, p.z]; };
    return [{ eye: at(560, 95, 60), to: at(230, 0), fov: 52 }, { eye: at(230, 26, 18), to: at(40, 1), fov: 48 }, { eye: at(70, 3.2, 6), to: at(0, 0.8), fov: 42 }];
  }
  function start(world, trip, mode) {
    stop();
    if (!world.race || trip.type === 'duel' || typeof Camera === 'undefined') return;
    const def = trip.def, L = Trips.line(def), d = L ? (def.laps > 1 ? def.laps + ' × ' : '') + Words.dist(L.length) : '';
    const big = trip.type === 'lap'; run = { t: 0, time: big ? INTRO.lap : INTRO.time, shots: shots(world, mode === 'bonnet' ? 'near' : mode) }; if (big) run.shots.unshift(...road(world));
    $('introName').textContent = def.route !== undefined ? def.name : tr(def.name);
    $('introWhat').textContent = big ? tr('through all six districts') + (d ? ' · ' + d : '') : [Words.kind(def.kind), d].filter(Boolean).join(' · ');
    $('introKey').innerHTML = esc(tr('Skip')) + (Input.device === 'touch' ? '' : ' <kbd>' + (Input.device === 'pad' ? 'X' : 'Enter') + '</kbd>');
    $('intro').hidden = false;
    document.documentElement.classList.add('intro');
  }
  function stop() { if (!run) return; run = null; $('intro').hidden = true; document.documentElement.classList.remove('intro'); if (typeof Camera !== 'undefined') Camera.reset(); }
  function step(dt, input) {
    if (!run) return false;
    run.t += dt;
    if (run.t >= run.time || (run.t > INTRO.hold && (input.pressed.act || input.hand || input.nitro))) stop();
    return !!run;
  }
  function look() {
    if (!run) return false;
    const u = Math.min(1, run.t / run.time) * (run.shots.length - 1), i = Math.min(run.shots.length - 2, Math.floor(u)), a = run.shots[i], b = run.shots[i + 1], t = Utils.smooth(u - i), e = mix(a.eye, b.eye, t), q = mix(a.to, b.to, t);
    Camera.look(...e, ...q, a.fov + (b.fov - a.fov) * t);
    return true;
  }
  return { start, step, look, stop, get on() { return !!run; } };
})();
