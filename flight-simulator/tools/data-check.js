#!/usr/bin/env node
'use strict';

// Checks every mission of data/missions-*.js without a page: the fields, the step types, the people of the radio and the length of
// their lines, the goals; then starts each step and looks at what it puts into the air (rings, balloons, drones: clear of the ground
// and inside the world; circles on land: not in the sea). Prints FAIL lines and one last line; exits 1 on a FAIL. About two seconds.
//   node flight-simulator/tools/data-check.js
const { run } = require('./sim-load.js').load();
const RADIO_MAX = 90, BRIEF_MAX = 220, HINT_MAX = 60, GOAL_MAX = 60;

const out = JSON.parse(run(`(() => {
  const bad = [], WHO = ['marta', 'bolt', 'baron', 'kid'], GOALS = ['time', 'damage', 'pops', 'landing', 'stat', 'max'], ENVS = ['morning', 'day', 'evening', 'night', 'fog', 'ash', 'storm'];
  let lines = 0;
  // every [who, 'text'] anywhere in a mission is a radio line
  const texts = (o, where) => {
    if (Array.isArray(o) && o.length === 2 && typeof o[0] === 'string' && typeof o[1] === 'string') {
      lines++;
      if (!WHO.includes(o[0])) bad.push(where + ': nobody is called ' + o[0]);
      if (o[1].length > ${RADIO_MAX}) bad.push(where + ': a radio line of ' + o[1].length + ' letters: ' + o[1]);
    } else if (o && typeof o === 'object') for (const k of Object.keys(o)) texts(o[k], where);
  };
  const ids = {};
  for (const m of MISSIONS.slice()) {
    const w = m.id;
    if (ids[w]) bad.push(w + ': the id is there twice');
    ids[w] = 1;
    for (const k of ['id', 'chapter', 'title', 'who', 'brief', 'env', 'start', 'steps', 'goals', 'end']) if (!m[k]) bad.push(w + ': no ' + k);
    if (!CHAPTERS.some((c) => c.n === m.chapter)) bad.push(w + ': no chapter ' + m.chapter);
    if (m.who && !WHO.includes(m.who)) bad.push(w + ': the briefing by ' + m.who);
    if (m.env && !ENVS.includes(m.env)) bad.push(w + ': env ' + m.env);
    if ((m.brief || '').length > ${BRIEF_MAX}) bad.push(w + ': the briefing has ' + m.brief.length + ' letters');
    if (m.start && (m.start.field ? !AIRFIELDS[m.start.field] : !(m.start.y > Terrain.ground(m.start.x, m.start.z) + 40))) bad.push(w + ': the start');
    if ((m.goals || []).length !== 2) bad.push(w + ': not two goals');
    for (const g of m.goals || []) {
      if (!GOALS.includes(g.type)) bad.push(w + ': goal type ' + g.type);
      if (!g.text || g.text.length > ${GOAL_MAX}) bad.push(w + ': the text of the goal ' + g.type);
      if ((g.type === 'stat' || g.type === 'max') && !(g.key in newStats())) bad.push(w + ': no stat ' + g.key + ' in newStats()');
    }
    if (typeof m.end !== 'string') texts(m.end, w);
    texts(m.steps, w);
    // (air: the mission ends in the air)
    if (m.steps && !m.steps[m.steps.length - 1].field && !m.air) bad.push(w + ': does not end with a landing');
    (m.steps || []).forEach((s, i) => {
      const at = w + ' step ' + (i + 1) + ' (' + s.type + ')';
      if (!Steps[s.type]) return bad.push(at + ': no such step type');
      for (const k of ['start', 'update', 'nav', 'progress', 'clear']) if (!Steps[s.type][k]) bad.push(at + ': the step type has no ' + k + '()');
      if (s.hint && s.hint.length > ${HINT_MAX}) bad.push(at + ': a long hint');
      if (s.field && !AIRFIELDS[s.field]) bad.push(at + ': no airfield ' + s.field);
    });
    // each step alone, from the mission's start
    for (const diff of DIFFICULTIES) for (let i = 0; i < (m.steps || []).length; i++) {
      if (!Steps[m.steps[i].type]) continue;
      const at = w + ' step ' + (i + 1) + ' (' + m.steps[i].type + ', ' + diff + ')';
      try {
        MISSIONS.push(Object.assign({}, m, { id: 'check', steps: [m.steps[i]] }));
        try { Mission.start('check', diff); } finally { MISSIONS.pop(); }
        const n = Mission.nav();
        if (n ? !isFinite(n.x + n.y + n.z) : Mission.progress().signal === undefined) bad.push(at + ': no marker');
        for (const o of targets.concat(props)) {
          if (!isFinite(o.x + o.y + o.z)) { bad.push(at + ': a ' + o.kind + ' without a place'); continue; }
          const g = Terrain.ground(o.x, o.z), p = o.kind + ' at ' + [o.x, o.y, o.z].map(Math.round);
          if (Math.hypot(o.x, o.z) > WORLD_R) bad.push(at + ': outside the world: ' + p);
          if ((o.kind === 'ring' || TARGET_KINDS[o.kind]) && !o.fixed && o.y - (o.r || 0) < g + 8) bad.push(at + ': too near to the ground (' + Math.round(g) + '): ' + p);
          if (o.kind === 'mark' && (o.on === 'boat') !== Terrain.isWater(o.x, o.z)) bad.push(at + ': land and water mixed up: ' + p);
          if (o.kind === 'fire' && Terrain.isWater(o.x, o.z)) bad.push(at + ': a fire in the sea: ' + p);
          if (o.kind === 'scoop' && !Terrain.isWater(o.x, o.z)) bad.push(at + ': nothing to scoop: ' + p);
          if (o.track) for (let d = 0; d < o.track.len; d += 20) {
            const q = o.track.at(d);
            if (o.kind === 'mark' ? !Terrain.isWater(q.x, q.z) : q.y < Terrain.ground(q.x, q.z) + 25) { bad.push(at + ': the way of the ' + p + ' meets the ' + (o.kind === 'mark' ? 'land' : 'ground') + ' at ' + Math.round(q.x) + ',' + Math.round(q.z)); break; }
          }
        }
      } catch (e) { bad.push(at + ': ' + e.message); }
    }
  }
  return JSON.stringify({ bad: [...new Set(bad)], n: MISSIONS.length, lines });
})()`));
for (const b of out.bad) console.log('FAIL ' + b);
console.log(out.bad.length ? `FAIL: ${out.bad.length} problems` : `data: ok (${out.n} missions, ${out.lines} radio lines)`);
process.exit(out.bad.length ? 1 : 0);
