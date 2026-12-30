'use strict';

// ============================================================
// Aeropilot — a mission: runs its steps one after another, keeps
// the checkpoint, brings the plane back after a crash, counts the
// stars. The step types register themselves in Steps (sim/steps/).
// ============================================================

const Steps = {};

const Mission = (() => {
  let lostAt = -99;        // when a life was lost
  let check = null, from = null, crashT = 0, idle = { n: 0 };

  function start(id, difficulty) {
    const m = MISSIONS.find((x) => x.id === id);
    clearWorld();
    if (typeof Weather !== 'undefined') Weather.stop();
    seedRnd(1000 + MISSIONS.indexOf(m));
    G.kind = 'story'; G.mission = m; G.mode = 'play';
    G.difficulty = G.paid = difficulty; G.D = DIFFICULTY[difficulty];
    G.env = m.env || 'day';
    G.time = G.score = G.combo = G.comboT = G.crashes = 0;
    lostAt = -99;
    G.cheated = false; G.landField = G.dropKind = null; G.noGuns = !!m.noGuns; G.safe = !!m.safe; G.chain = 0;
    G.stats = newStats();
    crashT = 0;
    idle = { n: 0 };
    G.show = null;
    P.cargo = null;
    Progress.fitPlane();
    if (m.start.field) Plane.onRunway(m.start.field, m.start.end);
    else Plane.reset({ x: m.start.x, y: m.start.y, z: m.start.z, heading: m.start.heading || 0 });
    P.hp = P.hpMax;
    P.boost = 1;
    beginStep(0);
  }

  function beginStep(i) {
    G.stepIndex = i;
    G.step = G.mission.steps[i];
    G.s = {};
    G.landField = null;
    if (i > 0 && P.state === 'ground') { P.t = 0; Plane.onRunway(P.field.id, Math.abs(angDiff(P.heading, P.field.heading)) > 1.6); }
    begin();
    GameEvents.emit('stepStart', { step: G.step, index: i });
    say(G.step.say);
    if (G.step.hint) GameEvents.emit('hint', { text: G.step.hint, teach: G.step.teach });
  }

  function begin() {
    from = { x: P.x, y: P.y, z: P.z, heading: P.heading, speed: P.speed, state: P.state, field: P.field };
    Steps[G.step.type].start(G.s, G.step);
    check = { x: P.x, y: P.y, z: P.z, heading: P.heading };
  }

  // time ran out: the same step from its beginning, as long as there are lives left. It costs one, like a crash
  function stepAgain(why) {
    // just after a crash it costs nothing more: one mistake, one life
    if (G.time - lostAt > LOST_TOGETHER_S && ++G.crashes > G.D.lives) return fail(why);
    lostAt = G.time;
    const t = Steps[G.step.type];
    if (t.clear) t.clear(G.s, G.step);
    G.s = {};
    Plane.reset(Object.assign({}, from, { invuln: INVULN_S }));
    P.hp = P.hpMax;
    P.boost = 1;
    begin();
    GameEvents.emit('respawn', { x: P.x, y: P.y, z: P.z });
    say([['bolt', why]]);
  }

  // radio lines: [[who, 'text'], …]
  // idle: a joke of the moment, it need not be heard
  function say(lines, idle) { for (const [who, text] of lines || []) GameEvents.emit('radio', { who, text, idle }); }
  // a step calls it after its n-th ring, parcel, fire …: the lines of step.at[n] are said
  function note(n) { if (G.step.at) say(G.step.at[n]); }

  function endStep() {
    const t = Steps[G.step.type];
    if (t.clear) t.clear(G.s, G.step);
    GameEvents.emit('stepDone', { step: G.step, index: G.stepIndex });
    if (G.stepIndex + 1 < G.mission.steps.length) beginStep(G.stepIndex + 1);
    else finish();
  }

  // the seconds of a time goal, on the level the mission counts for
  function timeOf(g) { return g.s * DIFFICULTY[G.paid || G.difficulty].time; }
  // one star for finishing, one for each of the mission's two goals
  function goalMet(g) {
    const s = G.stats;
    if (g.type === 'time') return G.time <= timeOf(g);
    if (g.type === 'damage') return s.damage <= g.n;
    if (g.type === 'pops') return s.pops >= g.n;
    if (g.type === 'landing') return s.landing === 'perfect' || (g.grade === 'good' && s.landing === 'good');
    if (g.type === 'stat') return (s[g.key] || 0) >= g.n;
    if (g.type === 'max') return (s[g.key] || 0) <= g.n;
    return false;
  }

  // a goal in the player's words, with this difficulty's numbers
  function goalText(g, difficulty) {
    const D = DIFFICULTY[difficulty] || G.D;
    return tr(g.text, { n: g.n, s: g.s && Math.round(g.s * D.time) });
  }

  // the points for a clean flight, added at its end: the landing (not when the mission ends in the air), few hits, the seconds left
  function points() {
    const s = G.stats, t = G.mission.goals.find((g) => g.type === 'time'), list = [];
    if (!G.mission.air) list.push({ key: 'landing', grade: s.landing, n: SCORE_LANDING[s.landing] || 0 });
    list.push({ key: 'hits', hits: s.damage, n: SCORE_HITS[s.damage] || 0 });
    if (t) list.push({ key: 'time', n: Math.max(0, Math.floor(timeOf(t) - G.time)) * SCORE_SECOND });
    return list;
  }

  // stars: all collected on this level; a goal has `met` (now) and `had` (in a flight before); was: this level's log before the flight
  function finish() {
    G.stats.time = G.time;
    G.mode = 'over';
    const bonus = points(), level = G.paid || G.difficulty, had = Progress.logOf(G.mission.id, level);
    for (const b of bonus) G.score += b.n;
    const goals = G.mission.goals.map((g, i) => ({ goal: g, met: goalMet(g), had: !!had && had.met[i] }));
    const run = { met: goals.map((g) => g.met), score: G.score, time: Math.ceil(G.time) };
    const done = Progress.missionDone(G.mission, run);
    // and the coins found on the way
    if (G.stats.coins && !G.cheated) { done.coins += G.stats.coins; Progress.data.coins += G.stats.coins; Progress.save(); }
    GameEvents.emit('missionDone', Object.assign({ mission: G.mission, level, goals, bonus, score: run.score, time: run.time, stats: G.stats }, done));
  }

  function fail(why) {
    G.mode = 'over';
    GameEvents.emit('missionFailed', { mission: G.mission, why });
  }

  function respawn() {
    G.crashes++;
    if (G.crashes > G.D.lives) return fail('The Swift needs a day in the workshop.');
    const n = nav(), y = Math.max(check.y, Terrain.ground(check.x, check.z) + 140);
    Plane.reset({ x: check.x, y, z: check.z, heading: n ? headingTo(check.x, check.z, n.x, n.z) : check.heading, invuln: INVULN_S * 1.5 });
    P.hp = P.hpMax;
    lostAt = G.time;
    const t = Steps[G.step.type];
    if (t.respawn) t.respawn(G.s, G.step);
    GameEvents.emit('respawn', { x: P.x, y: P.y, z: P.z });
  }

  function update(dt) {
    if (!P.hold) G.time += dt;
    if (P.state === 'crashed') {
      crashT += dt;
      if (crashT > CRASH_S) { crashT = 0; respawn(); }
      return;
    }
    const t = Steps[G.step.type];
    // a landing nobody asked for: after the stop the plane turns round and takes off again
    if (P.state === 'ground' && P.t < 0 && !(t.lands && t.lands(G.s, G.step))) return offAgain();
    nudge(dt);
    const r = t.update(G.s, dt, G.step);
    if (r === true) endStep();
    else if (typeof r === 'string' && r.startsWith('again:')) stepAgain(r.slice(6));
    else if (typeof r === 'string') fail(r.replace(/^fail:/, ''));
  }

  function offAgain() { Plane.onRunway(P.field.id, Math.abs(angDiff(P.heading, P.field.heading)) > Math.PI / 2); }

  // nothing new for a long time (the count, the way to the goal): a friendly word about what helps
  const NUDGES = [['marta', 'Follow the yellow arrow, pilot. It always knows the way.'], ['bolt', 'No hurry. Fly a wide circle and come at it again, calm and straight.'], ['kid', 'Slower is easier! Let go of the boost for a moment.']];
  function nudge(dt) {
    const p = progress() || {}, n = nav(), key = G.stepIndex + '/' + p.text + '/' + p.n, d = n ? dist3(n, P) : 0;
    if (key !== idle.key || d < idle.d - 150) { idle.key = key; idle.d = d; idle.t = 0; }
    if (P.state !== 'fly' || p.rival !== undefined || (idle.t += dt) < NUDGE_S) return;
    idle.t = 0; idle.d = d;
    // (who circles over a small thing on the ground knows the way: first the wide circle)
    say([NUDGES[(idle.n++ + (n && n.low ? 1 : 0)) % NUDGES.length]], true);
  }

  // a big moment: the picture leaves the plane for `s` seconds and looks at the thing; the plane waits in the air
  function show(kind, o, s) { G.show = { kind, x: o.x, y: o.y, z: o.z, r: o.r || 20, t: 0, s }; }

  // a step may move the checkpoint on (after each ring, each parcel…)
  function checkpoint() { if (P.state === 'fly') check = { x: P.x, y: P.y, z: P.z, heading: P.heading }; }
  function nav() { const t = G.step && Steps[G.step.type]; return t && t.nav ? t.nav(G.s, G.step) : null; }
  function progress() { const t = G.step && Steps[G.step.type]; return t && t.progress ? t.progress(G.s, G.step) : null; }

  return { start, update, nav, progress, checkpoint, endStep, fail, goalMet, goalText, say, note, show };
})();

// one step of the whole simulation
const Sim = {
  update(dt) {
    if (G.mode !== 'play') return;
    if (G.show && (G.show.t += dt) >= G.show.s) G.show = null;
    if (!G.show) {
      Plane.update(dt);
      Guns.update(dt);
      Targets.update(dt);
      if (typeof Drops !== 'undefined') Drops.update(dt);
    }
    if (G.kind === 'story') Mission.update(dt);
    else if (G.kind === 'endless' && typeof Endless !== 'undefined') Endless.update(dt);
    CTRL.action = false;
  }
};
