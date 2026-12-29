'use strict';

// School Defence — the teachers: free abilities on a cooldown (SPEC › Teachers). What an ability does is an entry of
// TEACHER_ACTS(lane, x, stats); the numbers are in data/teachers.js.
const TEACHER_ACTS = {
  chemistry(lane, x, t) { addZone('sticky', lane, x, t.r, t.last).slow = t.slow; },
  craft(lane, x, t) {
    for (const l of S.lanes) {
      const share = l === lane ? 1 : Math.abs(l - lane) === 1 ? t.beside : 0;
      if (!share) continue;
      const b = S.barricades[l];
      mendBarricade(b, share === 1 ? 1 : (1 - b.hp / b.hpMax) * share);
      for (const p of S.posts) if (p.lane === l) p.hp += (p.hpMax - p.hp) * share;
      GameEvents.emit('repair', { lane: l });
    }
  },
  pe(lane, x, t) {
    addZone('burst', lane, x, t.r, 0.6);
    for (const z of S.zombies.slice()) {
      if (zombieOut(z) || !inArea(z, lane, x, t.r)) continue;
      stunZombie(z, t.stun);
      damageZombie(z, t.damage, 'splash', false);
    }
  },
  cook(lane, x, t) { addZone('soup', lane, x, t.r, t.last).sides = t.sides; },
  physics(lane, x, t) {
    addZone('surge', lane, x, t.r, t.last);
    for (const p of S.posts) {
      const dx = p.col + 0.5 - x, dl = (p.lane - lane) * AREA_LANE;
      if (dx * dx + dl * dl > t.r * t.r + 1e-9) continue;
      p.boost = S.time + t.last;
      p.boostBy = t.haste;
    }
  },
  // everybody: no immunity helps, a boss forgets what it was doing
  head(lane, x, t) {
    addZone('bell', lane, x, t.r, 0.8);
    for (const z of S.zombies.slice()) {
      if (zombieOut(z)) continue;
      cancelCast(z);
      pushZombie(z, t.push);
      z.stumbleUntil = Math.max(z.stumbleUntil, S.time + (z.boss ? BOSS_STUMBLE : t.stumble));
      z.immuneUntil = Math.max(z.immuneUntil, z.stumbleUntil + STUMBLE_IMMUNE);
      S.stats.stumbles++;
      GameEvents.emit('stumble', { z });
    }
  }
};

// a teacher's numbers with the upgrades bought; also for the cards
function teacherStats(id) {
  const def = TEACHERS[id], t = Object.assign({}, def);
  if (S.up[id + '1']) Object.assign(t, def.up1);
  if (S.up[id + '2']) Object.assign(t, def.up2);
  if (isSlingDay()) t.cd *= SLING_TEACHERS;
  return Object.assign(t, { name: def.name, desc: def.desc });
}

function useTeacher(id, lane, x) {
  if (!S || S.result) return refuse('The day is over');
  const def = TEACHERS[id], state = S.teachers[id];
  if (!def) return refuse('There is no such teacher');
  if (!state) return def.opens > S.day ? refuse('Opens on day {day}', { day: def.opens }) : refuse('This teacher was not picked for today');
  if (!TEACHER_ACTS[id]) return refuse('This teacher is still drinking tea');
  if (state.cd > 0) return refuse('Ready in {s} s', { s: Math.ceil(state.cd) });
  if (!(lane >= 0 && lane < LANES) || !(x >= 0 && x <= COLS)) return refuse('Pick a place in the yard');
  if (def.lane && !S.lanes.includes(lane)) return refuse('Nobody comes this way today');
  const t = teacherStats(id);
  state.cd = state.cdMax = t.cd;
  S.stats.usedTeachers[id] = (S.stats.usedTeachers[id] || 0) + 1;
  GameEvents.emit('teacher', { id, lane, x, r: t.r });
  TEACHER_ACTS[id](lane, x, t);
  return { ok: true };
}

function stepTeachers(dt) {
  for (const id in S.teachers) {
    const t = S.teachers[id];
    if (t.cd <= 0) continue;
    t.cd = Math.max(0, t.cd - dt);
    if (t.cd === 0) GameEvents.emit('teacherReady', { id });
  }
}
