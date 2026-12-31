'use strict';

// Vesper Drive — the ghost of a race: in a time trial and on an own route a see-through car drives the player's best run, or, before there is one, the
// next mark. It is only a picture (render/ghost3d.js): the world does not know it. The numbers are in sim/ghost.js, the runs in save.ghosts.
//   Ghosts.step(world, dt) after the steps of the world: records, makes the ghost of a mark in slices, says the gap at every gate
//   Ghosts.look(world, dt, still) before the picture (still: a screen is open) · Ghosts.card(def, marks) the lines of the race card · Ghosts.gap the last gap in s or null
// It finds a new race by itself. Used by game.js, ui/card.js, ui/result.js.

const Ghosts = (() => {
  let race = null, rec = null, work = null, run = null, who = null, shown = 0, said = 0, holds = 0, gap = null;      // who: 'own' or 0…2, the place of the mark
  const O = { x: 0, y: 0, z: 0, a: 0, pitch: 0 }, $ = (id) => document.getElementById(id), COLOURS = ['#ffc94d', '#cfd8ea', '#e09a62'], OWN = '#8fe6ff';
  const on = () => Save.data.ghost !== false;

  function change(world) {
    race = world.race; rec = work = run = who = null; shown = said = holds = 0; gap = null; $('raceGhostBox').hidden = true; Ghost3D.drop();
    if (!race || !Ghost.may(race.def)) return;
    rec = Ghost.recorder(race); if (!on()) return;
    const s = Save.data, build = Career.car(s), mine = Ghost.stored(s, race, world.city);
    if (mine) { ready(mine, 'own', { car: mine.car, look: mine.car === build.car ? build.look : {} }); return; }
    work = mark(world, build);
  }
  // the ghost of the next mark, in slices while the grid waits
  function* mark(world, build) {
    const r = race, marks = r.par || (yield* Ghost.measure(world, r, build)), k = Ghost.next(marks, Ghost.best(Save.data, r.def)), g = yield* Ghost.pace(world, r, build, marks[k]); yield; ready(g, k, build);
  }
  function ready(g, k, build) { run = g; who = k; Ghost3D.wear(build, k === 'own' ? OWN : COLOURS[k]); }

  function step(world, dt) {
    if (world.race !== race) change(world);
    if (!rec) return;
    Ghost.note(rec, race);
    if (work) { const t0 = performance.now(); try { while (work && performance.now() - t0 < 1.5) if (work.next().done) work = null; } catch (e) { work = null; console.error('the ghost: ' + e.message); } }
    if (!run) return;
    const n = race.me.gate; if (n < said) said = n;                    // a rewind
    if (n > said) { said = n; holds = GHOST.hold; gap = rec.gates[n - 1] - run.gates[n - 1]; tell(); }
    if (holds > 0 && (holds -= dt) <= 0 && !race.me.done) $('raceGhostBox').hidden = true;
  }
  const sign = (v) => (v < 0 ? '−' : '+') + I18N.num(Math.abs(v), 2);
  const badge = (k) => (k === 'own' ? Glyph.svg('eye', 16) : '<i class="medal m' + (k + 1) + '"></i>');
  function tell() {
    const b = $('raceGhostBox'); b.hidden = false; b.classList.toggle('bad', gap > 0); b.classList.toggle('good', gap <= 0);
    $('raceGhostWho').innerHTML = badge(who); $('raceGhost').textContent = sign(gap); b.title = tr('Gap to the ghost');
  }
  // the run is kept at the line, before the career writes the save
  Events.on('raceEnd', () => {
    const w = Flow.world; if (!rec || !w || w.race !== race || race.me.retired) return;
    Ghost.note(rec, race); const e = Ghost.entry(rec, race, Save.data); if (e) Ghost.keep(Save.data, Ghost.id(race.def), e);
  });

  // the clock of the ghost runs smoothly between the steps of the race and is led by its time
  function look(world, dt, still) {
    if (!run || !race || world.race !== race || still) { Ghost3D.hide(); return; }
    if (race.state === 'run') { shown += dt; const d = race.t - shown; shown = Math.abs(d) > 0.06 ? race.t : shown + d * 0.15; } else if (race.state === 'done') shown += dt; else shown = 0;
    Ghost.at(run, shown, O); const me = race.me.car, d = Math.hypot(O.x - me.x, O.z - me.z, (O.y - me.y) * 2), k = Utils.clamp((d - GHOST.near) / (GHOST.far - GHOST.near), 0, 1), end = shown > run.t ? Math.max(0, 1 - (shown - run.t)) : 1;
    Ghost3D.pose(O, GHOST.alpha * k * k * (3 - 2 * k) * end);
  }

  // which ghost would drive, for the race card: the own run or the next mark
  function next(def, marks) {
    const e = Save.data.ghosts[Ghost.id(def)]; if (e && Ghost.whole(e)) return { who: 'own', t: e.t };
    if (!marks) return { who: null, t: 0 }; const k = Ghost.next(marks, Ghost.best(Save.data, def)); return { who: k, t: marks[k] };
  }
  function card(def, marks) {
    if (!Ghost.may(def)) return ''; const g = next(def, marks);
    return '<div class="ghostRow">' + UI.toggle('ghost', on(), 'eye', tr('Ghost')) + '<p class="note">' + (!on() ? tr('A see-through car that shows you a good drive. It touches nothing.') : g.who === 'own' ? tr('It drives your best run: {time}', { time: UI.time(g.t) }) : g.who === null ? tr('It drives a time that this car can reach') : tr('It drives the time for place {n}: {time}', { n: g.who + 1, time: UI.time(g.t, 0) })) + '</p></div>';
  }
  function toggle() { Save.data.ghost = !on(); Save.write(); }
  // the line of the result
  function result() { return gap === null || !race || !race.me.done ? '' : who === 'own' ? (gap <= 0 ? tr('{n} s faster than your best run', { n: I18N.num(-gap, 2) }) : tr('{n} s slower than your best run', { n: I18N.num(gap, 2) })) : gap <= 0 ? tr('{n} s ahead of the ghost of place {p}', { n: I18N.num(-gap, 2), p: who + 1 }) : tr('{n} s behind the ghost of place {p}', { n: I18N.num(gap, 2), p: who + 1 }); }
  return { step, look, card, toggle, result, next, get run() { return run; }, get who() { return who; }, get gap() { return gap; }, get rec() { return rec; } };
})();
