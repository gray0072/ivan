'use strict';

// Starglass — the rules of a battle (spec/rules.md › Battle, the API: spec/code.md). A battle B is one plain object with its
// own seeded randomness: the same seed and the same actions give the same battle, and a deepCopy(B) is a save or an undo.
// Nothing here draws or decides: sim/battleai.js chooses, render/battleview.js shows the events that act() returns.
// A stack of B: { id, side:'att'|'def', slot, u, n, n0, hp (of the first creature), h (head hex, Hex.i), shots, fx, … };
// a wide creature also stands on the hex behind its head (Battle.cells).

const Battle = (() => {
  const other = (side) => (side === 'att' ? 'def' : 'att');
  const unit = (s) => UNITS[s.u];
  // Reflection (the Mirror Stag): beside its own abilities a stack has those of the creature it last faced (fx.copy), except the ones used by hand
  const passive = (id) => !ABILITIES[id].target && !ABILITIES[id].modes && id !== 'reflect' && id !== 'foreseen';
  const abilities = (s) => (s.fx.copy ? [...new Set(UNITS[s.u].abilities.concat(UNITS[s.fx.copy].abilities.filter(passive)))] : UNITS[s.u].abilities);
  const has = (s, id) => UNITS[s.u].abilities.includes(id) || (!!s.fx.copy && UNITS[s.fx.copy].abilities.includes(id) && passive(id));
  // two stacks meet hand to hand: who reflects takes the look of the other; ev: tell of it
  function face(a, t, ev) {
    for (const [x, y] of [[a, t], [t, a]]) if (UNITS[x.u].abilities.includes('reflect') && x.fx.copy !== y.u) { x.fx.copy = y.u; if (ev && UNITS[y.u].abilities.some(passive)) ev.push({ e: 'effect', id: x.id, by: y.id, what: 'copy', u: y.u }); }
  }
  const byId = (B, id) => B.stacks.find((s) => s.id === id);
  const alive = (B, side) => B.stacks.filter((s) => s.n > 0 && (!side || s.side === side));
  const maxHp = (s) => Math.round(unit(s).hp * (s.vet ? BATTLE.veteranHp : 1));
  const totalHp = (s) => (s.n > 0 ? (s.n - 1) * maxHp(s) + s.hp : 0);

  // mulberry32 on B.rng
  function rnd(B) {
    let t = B.rng = (B.rng + 0x6D2B79F5) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const rint = (B, a, b) => a + Math.floor(rnd(B) * (b - a + 1));

  // ── setting up ──
  const ROWS = [[], [4], [3, 5], [2, 4, 6], [1, 3, 5, 7], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  // what a hero's trait (data/heroes.js) and gear do in a battle, as mods
  function traitMods(h, side) {
    const t = h.trait || {}, own = { people: SIDE_PEOPLE[side] || null, tier: t.tier }, out = [];
    if (t.k === 'unitSpeed') out.push({ ...own, stat: 'speed', add: t.n });
    if (t.k === 'unitHit') out.push({ ...own, stat: 'hit', add: t.pct });
    if (t.k === 'school') out.push({ school: t.school, stat: 'school', add: t.pct });
    if (t.k === 'sieges') out.push({ stat: 'sieges', add: t.pct });
    if (h.spirit) out.push({ stat: 'spirit', add: h.spirit });
    return out;
  }
  const NO_HERO = { drill: 0, cover: 0, focus: 0, glow: 0, skills: {}, spells: [] };

  // { att:{ hero, army, side, mods?, siege? }, def:{ …, castle? }, terrain, phase, seed }
  // mods: [{ u or people, stat:'speed'|'att'|'def', add }] (a hero's trait, gear); siege: { rammer, cannon } from the forge;
  // castle: { walls:1…3 }; a stack may carry vet:true
  function create(spec) {
    const B = {
      v: 1, seed: spec.seed >>> 0, rng: (spec.seed >>> 0) || 1, round: 0, stage: 'fight', terrain: spec.terrain || 'snow', phase: spec.phase || 'dusk',
      sides: {}, stacks: [], obstacles: [], castle: null, active: null, lastSide: 'def', result: null
    };
    for (const side of ['att', 'def']) {
      const p = spec[side], h = p.hero || NO_HERO;
      B.sides[side] = {
        side: p.side || null, hero: p.hero ? { id: h.id, who: h.who } : null, drill: h.drill || 0, cover: h.cover || 0, focus: h.focus || 0, glow: h.glow || 0,
        skills: Object.assign({}, h.skills), spells: (h.spells || []).filter((id) => SPELLS[id] && !SPELLS[id].map), mods: (p.mods || []).concat(traitMods(h, p.side)), cast: 0, columns: BATTLE.tacticsColumns * ((h.skills || {}).tactics || 0)
      };
      const list = p.army.map((s, slot) => s && s.n > 0 && { s, slot }).filter(Boolean);
      const rows = ROWS[list.length];
      list.forEach(({ s, slot }, i) => {
        const U = UNITS[s.u], back = U.shots && !U.wide ? 0 : 1;
        const st = { id: (side === 'att' ? 'a' : 'd') + slot, side, slot, u: s.u, n: s.n, n0: s.n, hp: 0, h: Hex.i(side === 'att' ? back : FIELD_W - 1 - back, rows[i]), shots: U.shots || 0, fx: {} };
        if (s.vet) st.vet = true;
        st.hp = maxHp(st);
        B.stacks.push(st);
      });
      const kinds = new Set(list.map(({ s }) => UNITS[s.u].people)).size;
      B.sides[side].mixed = Math.max(0, kinds - BATTLE.peoplesFree - ((h.skills || {}).diplomacy || 0));
    }
    const level = spec.def.castle ? spec.def.castle.walls || 0 : 0;
    if (level) {
      const tools = spec.att.siege || {};
      B.castle = { level, gate: BATTLE.gateHits[level], walls: BATTLE.wallParts.map(() => BATTLE.wallHits[level]), rammer: tools.rammer || 0, cannon: tools.cannon || 0 };
    }
    for (const s of B.stacks) if (has(s, 'foreseen')) { const foe = alive(B, other(s.side)).sort((a, b) => b.n * unitWorth(b.u) - a.n * unitWorth(a.u) || a.slot - b.slot)[0]; if (foe) s.fx.copy = foe.u; }
    scatter(B);
    if (B.sides.att.columns || B.sides.def.columns) B.stage = 'deploy';
    if (!finish(B, [])) { if (B.stage === 'fight') { B.opening = []; advance(B, B.opening); } }
    return B;
  }

  // the obstacles: never so that a wide creature could not cross the field
  function scatter(B) {
    const [lo, hi] = BATTLE.obstacles, right = B.castle ? BATTLE.wallColumn - 2 : FIELD_W - 4;
    for (let attempt = 0; attempt < 30; attempt++) {
      const n = rint(B, lo, hi), list = [];
      for (let i = 0; i < n * 4 && list.length < n; i++) {
        const h = Hex.i(rint(B, 3, right), rint(B, 0, FIELD_H - 1));
        if (B.castle && h % FIELD_W >= BATTLE.wallColumn - 3 && Math.abs(Hex.at(h).r - BATTLE.gateRow) <= 1) continue;   // the way to the gate
        if (!list.some((o) => o.h === h)) list.push({ h, k: rint(B, 0, 3) });
      }
      const wall = new Set(list.map((o) => o.h)), free = (h) => h >= 0 && !wall.has(h) && h % FIELD_W > 0 && !wall.has(h - 1);
      const start = Hex.i(1, 4), seen = new Set([start]), todo = [start];
      while (todo.length) for (const m of Hex.near(todo.pop())) if (free(m) && !seen.has(m)) { seen.add(m); todo.push(m); }
      let open = 0, all = 0;
      for (let h = 0; h < Hex.N; h++) if (free(h)) { all++; if (seen.has(h)) open++; }
      if (open === all) { B.obstacles = list; return; }
    }
  }

  // ── places ──
  const tail = (s, h) => { const q = h % FIELD_W + (s.side === 'att' ? -1 : 1); return q >= 0 && q < FIELD_W ? h + (s.side === 'att' ? -1 : 1) : -1; };
  const cells = (s, h = s.h) => (unit(s).wide ? [h, tail(s, h)] : [h]);
  const partOfRow = (r) => BATTLE.wallParts.findIndex((p) => p.includes(r));
  // the part of the castle that stands on the hex: -1 none, 'gate', 0…4
  function wallAt(B, h) {
    if (!B.castle || h % FIELD_W !== BATTLE.wallColumn) return -1;
    const r = (h / FIELD_W) | 0;
    return r === BATTLE.gateRow ? 'gate' : partOfRow(r);
  }
  const stands = (B, part) => part !== -1 && (part === 'gate' ? B.castle.gate > 0 : B.castle.walls[part] > 0);

  // 1 where the stack can neither stand nor (walking) pass
  function blocked(B, s) {
    const m = new Uint8Array(Hex.N);
    for (const o of B.obstacles) m[o.h] = 1;
    if (B.castle) for (let r = 0; r < FIELD_H; r++) {
      const h = Hex.i(BATTLE.wallColumn, r), part = wallAt(B, h);
      if (stands(B, part) && !(part === 'gate' && s.side === 'def')) m[h] = 1;
    }
    for (const o of B.stacks) if (o.n > 0 && o.id !== s.id) for (const c of cells(o)) m[c] = 1;
    return m;
  }
  const fits = (s, h, m) => { if (h < 0 || m[h]) return false; if (!unit(s).wide) return true; const t = tail(s, h); return t >= 0 && !m[t]; };

  // where the stack can go: { d: hexes to each head place or -1, prev } within `far` hexes (its speed)
  function reach(B, s, far = s.fx.frost ? 0 : speed(B, s), m = blocked(B, s)) {
    const d = new Int16Array(Hex.N).fill(-1), prev = new Int16Array(Hex.N).fill(-1);
    d[s.h] = 0;
    if (unit(s).fly) {
      for (let h = 0; h < Hex.N; h++) if (h !== s.h && Hex.dist(s.h, h) <= far && fits(s, h, m)) { d[h] = Hex.dist(s.h, h); prev[h] = s.h; }
      return { d, prev };
    }
    const todo = [s.h];
    if (has(s, 'bound')) return leap(B, s, far, m, d, prev);
    for (let i = 0; i < todo.length; i++) {
      const h = todo[i];
      if (d[h] >= far) continue;
      for (const n of Hex.near(h)) if (d[n] < 0 && fits(s, n, m)) { d[n] = d[h] + 1; prev[n] = h; todo.push(n); }
    }
    return { d, prev };
  }
  // Bound: over stacks and stones, not over a standing wall; it lands only where there is room
  function leap(B, s, far, m, d, prev) {
    const todo = [s.h], wall = (h) => stands(B, wallAt(B, h)) && !(wallAt(B, h) === 'gate' && s.side === 'def');
    for (let i = 0; i < todo.length; i++) if (d[todo[i]] < far) for (const n of Hex.near(todo[i])) if (d[n] < 0 && !wall(n)) { d[n] = d[todo[i]] + 1; prev[n] = todo[i]; todo.push(n); }
    for (const h of todo) if (h !== s.h && !fits(s, h, m)) d[h] = -1;
    return { d, prev };
  }
  function pathTo(R, h) { const p = [h]; while (R.prev[h] >= 0) p.unshift(h = R.prev[h]); return p; }
  // hexes between two stacks (1 = side by side), the first standing on `h`
  function gap(a, b, h = a.h) {
    const wa = unit(a).wide, wb = unit(b).wide;
    if (!wa && !wb) return Hex.dist(h, b.h);
    let best = 99;
    for (const x of cells(a, h)) for (const y of cells(b)) best = Math.min(best, Hex.dist(x, y));
    return best;
  }
  const crowded = (B, s) => alive(B, other(s.side)).some((e) => gap(s, e) === 1);   // an enemy beside a shooter stops its shots

  // ── the figures of a stack ──
  const step = (B, side, id) => B.sides[side].skills[id] || 0;
  const skill = (B, side, id) => (step(B, side, id) ? SKILLS[id].by[step(B, side, id) - 1] / 100 : 0);        // the figure of the skill's text, as a share
  // a mod counts for a stack when each thing it names (creature, people, tier) is the stack's
  const mod = (B, s, stat) => B.sides[s.side].mods.reduce((v, m) => v + (m.stat === stat && (!m.u || m.u === s.u) && (!m.people || m.people === unit(s).people) && (!m.tier || m.tier === unit(s).tier) ? m.add : 0), 0);
  const sideMod = (B, side, stat, school) => B.sides[side].mods.reduce((v, m) => v + (m.stat === stat && (!m.school || m.school === school) ? m.add : 0), 0);
  function speed(B, s) {
    const f = s.fx, slow = has(s, 'halted') ? 0 : (f.rime ? f.rime.n : 0) + (f.static ? f.static.n : 0) + (f.glacierShield ? 1 : 0);
    return Math.max(1, unit(s).speed + mod(B, s, 'speed') + (f.windUp ? f.windUp.n : 0) - slow);
  }
  const attack = (B, s) => Math.max(0, unit(s).att + B.sides[s.side].drill + mod(B, s, 'att') + (s.fx.overwind ? s.fx.overwind.n : 0) - (s.fx.blot || 0));
  const defence = (B, s) => Math.max(0, unit(s).def + B.sides[s.side].cover + mod(B, s, 'def') + (s.fx.crust || 0) - (s.fx.loosenBolts ? s.fx.loosenBolts.n : 0) - (s.fx.overwind ? Math.round(s.fx.overwind.n / 2) : 0));
  function spirit(B, s) {
    let v = -B.sides[s.side].mixed + mod(B, s, 'spirit') + (B.phase === 'dawn' && B.sides[s.side].side === 'you' ? BATTLE.dawnSpirit : 0) - (s.fx.whisper ? s.fx.whisper.n : 0);
    if (alive(B, s.side).some((o) => o.id !== s.id && has(o, 'song') && gap(s, o) === 1)) v += ABILITIES.song.n;
    return clamp(v, -BATTLE.spiritMax, BATTLE.spiritMax);
  }
  // 'strike' or 'guard': which half of its swing a pendulum is in, null for the others
  const swing = (B, s) => (has(s, 'swing') ? (B.round % 2 ? 'strike' : 'guard') : has(s, 'swingPick') ? s.fx.swing || (B.round % 2 ? 'strike' : 'guard') : null);

  // ── damage ──
  // what changes a hit: { k: the factor, list: [[name, percent]…] } — the list is shown in the forecast
  function modifiers(B, a, t, kind, walked) {
    const list = [];
    let k = 1;
    const add = (name, f) => { if (f !== 1) { k *= f; list.push([name, Math.round((f - 1) * 100)]); } };
    if (kind === 'shoot') {
      if (gap(a, t) > BATTLE.farHexes) add('Far away', BATTLE.farShot);
      if (behindWall(B, a, t)) add('Behind the wall', BATTLE.wallShot);
      add('Archery', 1 + skill(B, a.side, 'archery'));
      if (B.phase === 'noon') add('Noon', 1 + BATTLE.noonShot);
    } else {
      if (unit(a).shots) add('By hand', BATTLE.shooterMelee);
      if (kind === 'answer') add('Answer', BATTLE.answer);
      if (kind === 'strike' && has(a, 'runup') && walked) add('Run-up', 1 + ABILITIES.runup.n * walked);
    }
    add('Hero', 1 + mod(B, a, 'hit') / 100);
    if (a.fx.dust && kind !== 'answer') add('Wing dust', 1 - a.fx.dust);
    if (t.fx.frost && t.fx.frost.k) add('Brittle', 1 + t.fx.frost.k);
    if (kind === 'shoot' && has(t, 'hollow')) add('Hollow', 1 - ABILITIES.hollow.n);
    if (swing(B, a) === 'strike') add('Swing', 1 + ABILITIES.swing.n);
    if (t.fx.mark && kind !== 'answer') add('Mark', 1 + t.fx.mark);
    if (t.fx.burn && has(a, 'stoke')) add('Stoke', 1 + ABILITIES.stoke.n);
    if (B.phase === 'eclipse') {
      if (unit(a).people === 'regency') add('Eclipse', 1 + BATTLE.eclipseRegency);
      if (has(a, 'eclipse')) add('Dark hour', 1 + ABILITIES.eclipse.n);
      if (has(t, 'eclipse')) add('Dark hour', 1 - ABILITIES.eclipse.n);
    }
    if (swing(B, t) === 'guard') add('Guarded swing', 1 - ABILITIES.swing.n);
    if (t.fx.defend) add('Defends', BATTLE.defend);
    if (t.fx.glacierShield) add('Glacier Shield', 1 - t.fx.glacierShield.n / 100);
    if (has(t, 'glint') && !t.fx.glinted) add('Glint', ABILITIES.glint.n);
    add('Shieldwork', 1 - skill(B, t.side, 'shieldwork'));
    return { k, list };
  }
  function behindWall(B, a, t) {
    if (!B.castle || a.side !== 'att') return false;
    const wc = BATTLE.wallColumn, r = (t.h / FIELD_W) | 0;
    return a.h % FIELD_W < wc && t.h % FIELD_W > wc && stands(B, wallAt(B, Hex.i(wc, r)));
  }
  const ratio = (B, a, t) => clamp((10 + attack(B, a)) / (10 + defence(B, t)), BATTLE.ratioMin, BATTLE.ratioMax);
  // the least and the most damage of `n` creatures of a
  function range(B, a, t, kind, walked = 0, n = a.n, m = modifiers(B, a, t, kind, walked)) {
    const k = ratio(B, a, t) * m.k, U = unit(a);
    return { min: n > 0 ? Math.max(1, Math.round(n * U.min * k)) : 0, max: n > 0 ? Math.max(1, Math.round(n * U.max * k)) : 0, mods: m.list };
  }
  function roll(B, a, t, kind, walked) {
    const U = unit(a), dice = Math.min(a.n, 10), m = modifiers(B, a, t, kind, walked);
    let sum = 0;
    for (let i = 0; i < dice; i++) sum += rint(B, U.min, U.max);
    return Math.max(1, Math.round((a.n * sum / dice) * (ratio(B, a, t) * m.k)));
  }
  function fallen(s, dmg) {
    const left = totalHp(s) - Math.max(0, dmg - (s.fx.ward ? s.fx.ward.n : 0));
    return s.n - (left <= 0 ? 0 : Math.ceil(left / maxHp(s)));
  }
  // takes the damage: { dmg, fell, ward: what the shell took, lost: health really lost }
  function hurt(s, dmg) {
    let ward = 0;
    if (s.fx.ward) { ward = Math.min(dmg, s.fx.ward.n); s.fx.ward.n -= ward; if (s.fx.ward.n <= 0) delete s.fx.ward; }
    if (has(s, 'glint')) s.fx.glinted = true;
    const was = totalHp(s), left = was - (dmg - ward), before = s.n;
    if (dmg > ward) delete s.fx.sleep;
    s.n = left <= 0 ? 0 : Math.ceil(left / maxHp(s));
    s.hp = s.n ? left - (s.n - 1) * maxHp(s) : 0;
    return { dmg, fell: before - s.n, ward, lost: Math.min(was, dmg - ward) };
  }
  // gives health back and wakes the fallen, never more than came: { healed, woke }
  function mend(s, hp) {
    const all = s.n0 * maxHp(s), was = totalHp(s), now = Math.min(all, was + hp), before = s.n;
    s.n = Math.ceil(now / maxHp(s)); s.hp = now - (s.n - 1) * maxHp(s);
    return { healed: now - was, woke: s.n - before };
  }

  // ── a strike's geometry ──
  // the direction from a (standing on h) into t, and the target's hex that is hit
  function contact(a, h, t) {
    for (const x of cells(a, h)) for (const y of cells(t)) if (Hex.dist(x, y) === 1) return { d: Hex.dir(x, y), c: y };
    return null;
  }
  function pushTo(B, a, h, t) {
    if (!has(a, 'push') || has(t, 'halted')) return -1;
    const c = contact(a, h, t), to = Hex.step(t.h, c.d);
    if (to < 0) return -1;
    const m = blocked(B, t);
    if (a.h !== h) { for (const x of cells(a)) m[x] = 0; for (const x of cells(a, h)) m[x] = 1; }
    if (!fits(t, to, m)) return -1;
    return gap(a, Object.assign({}, t, { h: to }), h) > 1 ? to : -1;
  }
  function prismTarget(B, a, h, t) {
    if (!has(a, 'prism')) return null;
    const c = contact(a, h, t);
    let x = Hex.step(c.c, c.d);
    if (x >= 0 && cells(t).includes(x)) x = Hex.step(x, c.d);
    return x < 0 ? null : alive(B, other(a.side)).find((e) => e.id !== t.id && cells(e).includes(x)) || null;
  }
  // Long breath: who stands on the hex behind the target, seen from the shooter
  function gustTarget(B, a, t) {
    if (!has(a, 'gust')) return null;
    const xy = (h) => { const p = Hex.at(h); return [p.q + (p.r & 1) / 2, p.r * 0.866]; }, far = cells(t).sort((x, y) => Hex.dist(a.h, y) - Hex.dist(a.h, x))[0], [ax, ay] = xy(a.h), [tx, ty] = xy(far);
    let best = -1, most = -Infinity;
    for (let d = 0; d < 6; d++) { const h = Hex.step(far, d); if (h < 0 || cells(t).includes(h)) continue; const [x, y] = xy(h), v = (x - tx) * (tx - ax) + (y - ty) * (ty - ay); if (v > most) { most = v; best = h; } }
    return best < 0 ? null : alive(B, other(a.side)).find((e) => e.id !== t.id && cells(e).includes(best)) || null;
  }
  const answers = (B, t, a, h) => !t.answered && !t.fx.sleep && t.fx.seal !== B.round && !has(a, 'seal') && !(has(a, 'unasked') && !a.fx.met) && pushTo(B, a, h, t) < 0;

  // ── spells ──
  function glowCost(B, side, id) {
    const S = SPELLS[id], sc = SCHOOLS[S.school];
    return Math.max(1, S.glow - (sc.phase === B.phase ? BATTLE.phaseGlow : 0) - step(B, side, sc.skill));
  }
  function spellPower(B, side, id) {
    const S = SPELLS[id], v = (S.base + S.per * B.sides[side].focus) * (1 + skill(B, side, SCHOOLS[S.school].skill) + sideMod(B, side, 'school', S.school) / 100) * (B.phase === 'noon' && S.school === 'light' ? 1 + BATTLE.noonLight : 1);
    return Math.max(1, Math.min(S.most || Infinity, Math.round(v)));
  }
  const refuse = (why, params) => ({ ok: false, why, params });
  const OK = { ok: true };
  // may the side cast the spell now, and (with a target) on this stack
  function canCast(B, side, id, t) {
    const P = B.sides[side], S = SPELLS[id];
    if (!P.spells.includes(id)) return refuse('The hero does not know this spell.');
    if (P.cast === B.round) return refuse('One spell a round: the next one in round {n}.', { n: B.round + 1 });
    if (P.hush >= B.round) return refuse('Hushed: no spells until round {n}.', { n: P.hush + 1 });
    const c = glowCost(B, side, id);
    if (P.glow < c) return refuse('It takes {n} glow, the hero has {have}.', { n: c, have: P.glow });
    if (!t) return OK;
    if (t.n <= 0 || (t.side === side) !== (S.on === 'friend')) return refuse(S.on === 'friend' ? 'This spell is for your own stacks.' : 'This spell is for an enemy stack.');
    return (SpellRules[id].no && SpellRules[id].no(B, side, t, spellPower(B, side, id))) || OK;
  }

  // ── order of turns ──
  const phaseOf = (s) => (s.fx.late ? 2 : s.waited ? 1 : 0);
  // who comes first: the quick ones; those who waited in the opposite order; ties go to the side that did not act last
  function before(B, a, b, last, key) {
    const pa = key ? 0 : phaseOf(a), pb = key ? 0 : phaseOf(b);
    if (pa !== pb) return pa < pb;
    const va = speed(B, a), vb = speed(B, b);
    if (va !== vb) return pa === 1 ? va < vb : va > vb;
    if (a.side !== b.side) return a.side !== last;
    return a.slot < b.slot;
  }
  function pickNext(B, list, last, fresh) { let best = null; for (const s of list) if (!best || before(B, s, best, last, fresh)) best = s; return best; }
  // the coming turns for the queue on the screen: [{ id, round }…], the active stack first
  function queue(B, n = 12) {
    const out = [], live = alive(B);
    let last = B.lastSide, list = live.filter((s) => !s.acted), r = B.round;
    const act = B.active && byId(B, B.active);
    if (act && act.n > 0) { out.push({ id: act.id, round: r }); last = act.side; list = list.filter((s) => s.id !== act.id); }
    while (out.length < n && live.length) {
      if (!list.length) { list = live.slice(); r++; }
      const s = pickNext(B, list, last, r !== B.round);
      out.push({ id: s.id, round: r }); last = s.side; list = list.filter((x) => x !== s);
    }
    return out;
  }

  function finish(B, ev) {
    if (B.result) return true;
    const a = alive(B, 'att').length, d = alive(B, 'def').length;
    if (a && d && B.round <= BATTLE.maxRounds) return false;
    return end(B, ev, a && !d ? 'att' : 'def', a && d ? 'long' : null);
  }
  function end(B, ev, winner, why, fled) {
    const left = {}, lost = {};
    for (const side of ['att', 'def']) {
      left[side] = new Array(ARMY_SLOTS).fill(null); lost[side] = [];
      for (const s of B.stacks) if (s.side === side) {
        const n = fled === side ? 0 : s.n;
        if (n > 0) left[side][s.slot] = Object.assign({ u: s.u, n }, s.vet ? { vet: true } : null);
        if (s.n0 > n) lost[side].push({ u: s.u, n: s.n0 - n });
      }
    }
    B.stage = 'done'; B.active = null;
    B.result = { winner, left, lost, fled: fled || null, why: why || null, rounds: B.round, glow: { att: B.sides.att.glow, def: B.sides.def.glow } };
    ev.push({ e: 'done', winner, fled: fled || null });
    return true;
  }

  // the next stack gets its turn (or a new round begins)
  function advance(B, ev) {
    for (;;) {
      if (finish(B, ev)) return;
      const s = B.round ? pickNext(B, alive(B).filter((x) => !x.acted), B.lastSide) : null;
      if (!s) { newRound(B, ev); continue; }
      B.active = s.id; B.lastSide = s.side; B.free = {};
      delete s.fx.defend; if (!s.waited) delete s.fx.swing;
      if (s.fx.sleep) { delete s.fx.sleep; s.acted = true; ev.push({ e: 'effect', id: s.id, what: 'asleep' }); continue; }
      if (!s.tested) {
        s.tested = true;
        const v = spirit(B, s);
        if (v < 0 && rnd(B) < -v * BATTLE.spiritChance) { ev.push({ e: 'spirit', id: s.id, what: 'hesitate' }); s.acted = true; continue; }
      }
      return;
    }
  }
  function newRound(B, ev) {
    B.round++; B.active = null;
    if (B.round > BATTLE.maxRounds) return;
    ev.push({ e: 'roundStart', round: B.round });
    for (const s of B.stacks) {
      s.acted = s.waited = s.answered = s.tested = s.again = false;
      for (const k in s.fx) if (s.fx[k] && s.fx[k].until && s.fx[k].until < B.round) delete s.fx[k];
      delete s.fx.late;
      if (s.n && s.fx.burn) { const x = hurt(s, s.fx.burn.n); ev.push({ e: 'effect', id: s.id, what: 'burn', dmg: x.dmg, fell: x.fell, ward: x.ward }); if (!s.n) ev.push({ e: 'fell', id: s.id }); }
    }
    if (B.round > 1) for (const s of alive(B)) {
      if (has(s, 'sap')) heals(ev, s, s, mend(s, ABILITIES.sap.n * s.n));
      if (has(s, 'shade')) for (const t of alive(B, s.side)) if (t !== s && gap(s, t) === 1) heals(ev, s, t, mend(t, Math.min(ABILITIES.shade.n * s.n, t.n * maxHp(t) - totalHp(t))));
    }
    if (B.castle) siege(B, ev);
  }
  function heals(ev, by, t, r) { if (r.healed > 0) ev.push({ e: 'effect', id: t.id, by: by.id, what: 'mend', n: r.healed, woke: r.woke }); }
  // the machines of the attacker and the turrets of the castle, at the start of a round
  function siege(B, ev) {
    const C = B.castle, steps = step(B, 'att', 'sieges');
    const blow = (part, n, tool) => {
      const left = Math.max(0, (part === 'gate' ? C.gate : C.walls[part]) - n);
      if (part === 'gate') C.gate = left; else C.walls[part] = left;
      ev.push({ e: 'siege', tool, part, left });
    };
    const wallsUp = () => C.walls.map((v, i) => (v > 0 ? i : -1)).filter((i) => i >= 0);
    if (B.round > 1) {
      const force = 1 + (C.rammer ? 1 : 0) + (steps > 1 ? 1 : 0);
      if (C.gate > 0) blow('gate', force, 'ram');
      else { const near = wallsUp().sort((x, y) => Math.abs(x - 2.5) - Math.abs(y - 2.5)); if (near.length) blow(near[0], force, 'ram'); }
      if (C.cannon) { const up = wallsUp(), first = up.filter((i) => i === 1 || i === 3); if (up.length) { const l = first.length ? first : up; blow(l[rint(B, 0, l.length - 1)], 1 + (steps ? 1 : 0), 'cannon'); } }
    }
    for (const r of BATTLE.turretRows[C.level]) {
      if (!stands(B, r === BATTLE.gateRow ? 'gate' : partOfRow(r))) continue;
      const foes = alive(B, 'att');
      if (!foes.length) break;
      const base = BATTLE.turretDamage[C.level] * Math.max(0.2, 1 - skill(B, 'att', 'sieges') - sideMod(B, 'att', 'sieges') / 100), dmgTo = (t) => base * 14 / (10 + defence(B, t)) * (has(t, 'glint') && !t.fx.glinted ? 0.5 : 1);
      const val = (t) => Math.min(dmgTo(t), totalHp(t)) / maxHp(t) * unitWorth(t.u);
      const t = foes.reduce((b, x) => (val(x) > val(b) ? x : b)), x = hurt(t, Math.max(1, Math.round(dmgTo(t) * (0.85 + 0.3 * rnd(B)))));
      ev.push({ e: 'turret', row: r, target: t.id, dmg: x.dmg, fell: x.fell });
      if (!t.n) ev.push({ e: 'fell', id: t.id });
    }
  }
  function endTurn(B, s, ev, worked) {
    if (worked && s.n > 0 && !s.again && !B.result) {
      const v = spirit(B, s);
      if (v > 0 && rnd(B) < v * BATTLE.spiritChance) {
        s.again = true; B.free = {};
        if (alive(B, other(s.side)).length) { ev.push({ e: 'spirit', id: s.id, what: 'again' }); return; }
      }
    }
    s.acted = true;
    advance(B, ev);
  }

  // ── actions ──
  const active = (B) => (B.stage === 'fight' && B.active ? byId(B, B.active) : null);
  const canShoot = (B, s) => s.shots > 0 && !crowded(B, s);

  // the abilities the player starts by hand
  function canUse(B, s, id, t) {
    const A = ABILITIES[id];
    if (!has(s, id) || !(A.target || A.modes)) return refuse('Nothing to use here.');
    if (A.once && s.used && s.used[id]) return refuse('Used already: once a battle.');
    if (A.modes) return B.free.swing ? refuse('The swing is chosen for this turn.') : OK;
    if (!t) return OK;
    if (t.n <= 0 || (t.side === s.side) !== (A.target === 'friend')) return refuse(A.target === 'friend' ? 'This is for your own stacks.' : 'This is for an enemy stack.');
    if (id === 'forecast' && (t.acted || t.fx.late)) return refuse('It has already had its turn.');
    if (id === 'auroraMend' && totalHp(t) >= t.n0 * maxHp(t)) return refuse('Nobody here needs mending.');
    return OK;
  }

  // every legal action of the active stack
  function actions(B) {
    const out = [];
    if (B.stage === 'deploy') {
      for (const s of B.stacks) for (const h of deployHexes(B, s)) if (h !== s.h) out.push({ t: 'deploy', id: s.id, to: Hex.at(h) });
      out.push({ t: 'ready' });
      return out;
    }
    const s = active(B);
    if (!s) return out;
    const R = reach(B, s), foes = alive(B, other(s.side)), shoot = canShoot(B, s);
    for (let h = 0; h < Hex.N; h++) if (R.d[h] >= 0) {
      if (h !== s.h) out.push({ t: 'move', to: Hex.at(h) });
      for (const e of foes) if (gap(s, e, h) === 1) out.push({ t: 'strike', target: e.id, from: Hex.at(h) });
    }
    if (shoot) for (const e of foes) out.push({ t: 'shoot', target: e.id });
    if (!s.waited && !s.again && !s.fx.late) out.push({ t: 'wait' });
    out.push({ t: 'defend' });
    for (const id of unit(s).abilities) {
      const A = ABILITIES[id];
      if (A.modes) { if (canUse(B, s, id).ok) for (const mode of A.modes) out.push({ t: 'ability', id, mode }); }
      else if (A.target) for (const t of alive(B)) if (canUse(B, s, id, t).ok) out.push({ t: 'ability', id, target: t.id });
    }
    for (const id of B.sides[s.side].spells) if (canCast(B, s.side, id).ok) for (const t of alive(B)) if (canCast(B, s.side, id, t).ok) out.push({ t: 'spell', id, target: t.id });
    return out;
  }
  // where a stack may be put before the fight
  function deployHexes(B, s) {
    const cols = B.sides[s.side].columns, out = [];
    if (B.stage !== 'deploy' || !cols) return out;
    const far = B.castle && s.side === 'def' ? Math.min(1 + cols, FIELD_W - BATTLE.wallColumn - 2) : 1 + cols, m = new Uint8Array(Hex.N);
    for (const o of B.obstacles) m[o.h] = 1;
    for (let h = 0; h < Hex.N; h++) {
      const col = s.side === 'att' ? h % FIELD_W : FIELD_W - 1 - h % FIELD_W;
      if (col > far || !fits(s, h, m)) continue;
      const there = B.stacks.filter((o) => o.id !== s.id && cells(s, h).some((c) => cells(o).includes(c)));
      if (!there.length || (there.length === 1 && !unit(s).wide && !unit(there[0]).wide)) out.push(h);   // an occupied hex: they change places
    }
    return out;
  }

  // is the action legal: { ok } or { ok:false, why, params }
  function check(B, a) {
    if (B.stage === 'done') return refuse('The battle is over.');
    if (a.t === 'retreat') return a.side && B.sides[a.side] ? OK : active(B) ? OK : refuse('Not now.');
    if (B.stage === 'deploy') {
      if (a.t === 'ready') return OK;
      const d = a.t === 'deploy' && byId(B, a.id);
      return d && deployHexes(B, d).includes(Hex.i(a.to.q, a.to.r)) ? OK : refuse('Not there: your lines end before it.');
    }
    const s = active(B);
    if (!s) return refuse('Not now.');
    const t = a.target && byId(B, a.target);
    if (a.t === 'move') { const h = Hex.inside(a.to.q, a.to.r) ? Hex.i(a.to.q, a.to.r) : -1; return h >= 0 && h !== s.h && reach(B, s).d[h] > 0 ? OK : s.fx.frost ? refuse('Frozen to the ground until the end of round {n}.', { n: s.fx.frost.until }) : refuse('Too far: this stack goes {n} hexes.', { n: speed(B, s) }); }
    if (a.t === 'strike' || a.t === 'shoot') {
      if (!t || t.n <= 0 || t.side === s.side) return refuse('Nobody to fight there.');
      if (a.t === 'shoot') return !unit(s).shots ? refuse('This creature does not shoot.') : s.shots <= 0 ? refuse('No shots left.') : crowded(B, s) ? refuse('An enemy stands too close to shoot.') : OK;
      const f = a.from || Hex.at(s.h), h = Hex.inside(f.q, f.r) ? Hex.i(f.q, f.r) : -1;
      return h >= 0 && gap(s, t, h) === 1 && reach(B, s).d[h] >= 0 ? OK : refuse('Too far: this stack goes {n} hexes.', { n: speed(B, s) });
    }
    if (a.t === 'wait') return s.waited || s.again || s.fx.late ? refuse('This stack has waited already.') : OK;
    if (a.t === 'defend') return OK;
    if (a.t === 'ability') { const c = canUse(B, s, a.id, t); return !c.ok || (ABILITIES[a.id].modes ? ABILITIES[a.id].modes.includes(a.mode) : t) ? c : refuse('Choose a target.'); }
    if (a.t === 'spell') return SPELLS[a.id] ? (t ? canCast(B, s.side, a.id, t) : refuse('Choose a target.')) : refuse('The hero does not know this spell.');
    return refuse('Not now.');
  }

  // what an aimed action will do: { min, max, fallMin, fallMax, mods, answer, also? } (heal, wake, effect for the kind ones); null when it does not hurt or help
  function forecast(B, a) {
    if (!check(B, a).ok) return null;
    let s = active(B), t = a.target && byId(B, a.target);
    if (a.t === 'strike') { s = Object.assign({}, s, { fx: Object.assign({}, s.fx) }); t = Object.assign({}, t, { fx: Object.assign({}, t.fx) }); face(s, t); }      // what Reflection will have made of them
    const hit = (x, y, kind, walked, n) => { const r = range(B, x, y, kind, walked, n); return { min: r.min, max: r.max, fallMin: fallen(y, r.min), fallMax: fallen(y, r.max), mods: r.mods }; };
    const mirrored = (out) => { if (t.fx.mirrorWound) { const r = [out.min, out.max].map((v) => reflect(t, Math.min(totalHp(t), Math.max(0, v - (t.fx.ward ? t.fx.ward.n : 0))))); out.mirror = { min: r[0], max: r[1], fallMin: fallen(s, r[0]), fallMax: fallen(s, r[1]) }; } return out; };
    if (a.t === 'shoot') { const out = Object.assign(hit(s, t, 'shoot'), { answer: null }), g = gustTarget(B, s, t); if (g) out.also = Object.assign(hit(s, g, 'shoot'), { id: g.id }); return mirrored(out); }
    if (a.t === 'strike') {
      const h = a.from ? Hex.i(a.from.q, a.from.r) : s.h, walked = reach(B, active(B)).d[h], out = hit(s, t, 'strike', walked);
      out.answer = null;
      if (answers(B, t, s, h) && out.fallMin < t.n) {
        // an ink blot lands before the answer
        const T = has(s, 'blot') ? Object.assign({}, t, { fx: Object.assign({}, t.fx, { blot: Math.min(ABILITIES.blot.max, (t.fx.blot || 0) + ABILITIES.blot.n) }) }) : t;
        const most = range(B, T, s, 'answer', 0, t.n - out.fallMin), least = range(B, T, s, 'answer', 0, t.n - out.fallMax);
        out.answer = { min: least.min, max: most.max, fallMin: least.min ? fallen(s, least.min) : 0, fallMax: fallen(s, most.max), mods: most.mods };
      }
      const p = prismTarget(B, s, h, t);
      if (p) out.also = Object.assign(hit(s, p, 'strike', walked), { id: p.id });
      if (has(t, 'thorns')) { const r = [out.min, out.max].map(prick); out.thorns = { min: r[0], max: r[1], fallMin: fallen(s, r[0]), fallMax: fallen(s, r[1]) }; }
      out.push = pushTo(B, s, h, t) >= 0;
      return mirrored(out);
    }
    if (a.t === 'ability' && a.id === 'auroraMend') return healing(t, ABILITIES.auroraMend.n * s.n);
    if (a.t === 'spell') {
      const p = spellPower(B, s.side, a.id);
      return SpellRules[a.id].tell ? SpellRules[a.id].tell(B, s.side, t, p) : { effect: a.id, n: p };
    }
    return null;
  }
  function healing(t, hp) { const c = Object.assign({}, t), r = mend(c, hp); return { heal: r.healed, wake: r.woke }; }

  // plays the action: the list of what happened. An illegal one changes nothing and returns [{ e:'refused', why, params }]
  function act(B, a) {
    const c = check(B, a), ev = [];
    if (!c.ok) return [{ e: 'refused', why: c.why, params: c.params }];
    if (a.t === 'retreat') { const side = a.side || active(B).side; end(B, ev, other(side), 'fled', side); return ev; }
    if (a.t === 'ready') { B.stage = 'fight'; advance(B, ev); return ev; }
    if (a.t === 'deploy') {
      const s = byId(B, a.id), to = Hex.i(a.to.q, a.to.r), o = B.stacks.find((x) => x.id !== s.id && cells(x).includes(to));
      if (o) { o.h = s.h; ev.push({ e: 'moved', id: o.id, path: [Hex.at(to), Hex.at(o.h)], put: true }); }
      ev.push({ e: 'moved', id: s.id, path: [Hex.at(s.h), a.to], put: true });
      s.h = to;
      return ev;
    }
    const s = active(B), t = a.target && byId(B, a.target);
    const walk = (h, R = reach(B, s)) => { const p = pathTo(R, h), d = R.d[h]; if (h !== s.h) { s.h = h; ev.push({ e: 'moved', id: s.id, path: p.map(Hex.at), fly: !!unit(s).fly }); } return { p, d }; };
    const fell = (x) => { if (!x.n) ev.push({ e: 'fell', id: x.id }); };
    if (a.t === 'wait') { s.waited = true; ev.push({ e: 'wait', id: s.id }); advance(B, ev); return ev; }
    if (a.t === 'defend') { s.fx.defend = true; ev.push({ e: 'effect', id: s.id, what: 'defend' }); endTurn(B, s, ev, false); return ev; }
    if (a.t === 'move') { walk(Hex.i(a.to.q, a.to.r)); endTurn(B, s, ev, true); return ev; }
    if (a.t === 'shoot') {
      const also = gustTarget(B, s, t), x = hurt2(B, s, t, 'shoot', 0), y = also && hurt2(B, s, also, 'shoot', 0);
      s.shots--;
      ev.push({ e: 'shot', id: s.id, target: t.id, dmg: x.dmg, fell: x.fell, ward: x.ward });
      if (y) ev.push({ e: 'struck', id: s.id, target: also.id, dmg: y.dmg, fell: y.fell, ward: y.ward, through: true });
      onHit(B, s, t, ev, x.dmg); fell(t); if (also) { crust(also, ev); fell(also); } mirror(s, t, x, ev);
      endTurn(B, s, ev, true);
      return ev;
    }
    if (a.t === 'strike') {
      const w0 = reach(B, s); face(s, t, ev);
      const w = walk(a.from ? Hex.i(a.from.q, a.from.r) : s.h, w0), also = prismTarget(B, s, s.h, t), answer = answers(B, t, s, s.h), to = pushTo(B, s, s.h, t);
      const x = hurt2(B, s, t, 'strike', w.d), y = also && hurt2(B, s, also, 'strike', w.d);
      ev.push({ e: 'struck', id: s.id, target: t.id, dmg: x.dmg, fell: x.fell, ward: x.ward });
      if (has(s, 'unasked')) s.fx.met = true;
      if (y) ev.push({ e: 'struck', id: s.id, target: also.id, dmg: y.dmg, fell: y.fell, ward: y.ward, through: true });
      onHit(B, s, t, ev, x.dmg); fell(t); if (also) { crust(also, ev); fell(also); }
      if (t.n && to >= 0) { ev.push({ e: 'moved', id: t.id, path: [Hex.at(t.h), Hex.at(to)], pushed: true }); t.h = to; }
      if (t.n && answer) {
        t.answered = true;
        const z = hurt2(B, t, s, 'answer', 0);
        ev.push({ e: 'answered', id: t.id, target: s.id, dmg: z.dmg, fell: z.fell, ward: z.ward });
        onHit(B, t, s, ev, z.dmg); fell(s); if (t.n) mirror(t, s, z, ev);
      }
      mirror(s, t, x, ev);                                   // after the answer, as the forecast counts it
      if (s.n && has(t, 'thorns')) { const z = hurt(s, prick(x.dmg)); ev.push({ e: 'effect', id: s.id, by: t.id, what: 'thorns', dmg: z.dmg, fell: z.fell, ward: z.ward }); fell(s); }
      if (s.n && has(t, 'hotShell')) { const A = ABILITIES.hotShell; alight(s, Math.max(1, Math.round(x.dmg * A.n)), B.round + A.rounds, ev); }
      if (s.n && has(t, 'snag') && !has(s, 'halted')) { s.fx.static = { n: ABILITIES.snag.n, until: B.round + 1 }; ev.push({ e: 'effect', id: s.id, by: t.id, what: 'static', n: ABILITIES.snag.n }); }
      if (s.n && has(s, 'stepBack') && w.d > 0 && !(t.n && t.shots > 0)) { s.h = w.p[0]; ev.push({ e: 'moved', id: s.id, path: w.p.slice().reverse().map(Hex.at), back: true }); }
      endTurn(B, s, ev, true);
      return ev;
    }
    if (a.t === 'ability') {
      const A = ABILITIES[a.id];
      if (A.once) (s.used = s.used || {})[a.id] = true;
      if (A.modes) { s.fx.swing = a.mode; B.free.swing = true; ev.push({ e: 'effect', id: s.id, what: 'swing', mode: a.mode }); return ev; }
      if (a.id === 'forecast') { t.fx.late = true; ev.push({ e: 'effect', id: t.id, by: s.id, what: 'forecast' }); return ev; }
      const r = mend(t, A.n * s.n);
      ev.push({ e: 'effect', id: t.id, by: s.id, what: 'mend', n: r.healed, woke: r.woke });
      endTurn(B, s, ev, true);
      return ev;
    }
    // a spell: does not take the turn
    const P = B.sides[s.side], S = SPELLS[a.id], p = spellPower(B, s.side, a.id), until = S.rounds ? B.round + S.rounds - (t.acted ? 0 : 1) : 0;
    P.glow -= glowCost(B, s.side, a.id); P.cast = B.round;
    ev.push({ e: 'cast', side: s.side, spell: a.id, target: t.id });
    const R = SpellRules[a.id];
    if (R.cast) { R.cast(B, s.side, t, p, ev, until); finish(B, ev); }
    else { t.fx[a.id] = { n: p, until }; ev.push({ e: 'effect', id: t.id, what: a.id, n: p }); }
    return ev;
  }
  function hurt2(B, a, t, kind, walked) {
    const dmg = roll(B, a, t, kind, walked);
    if (kind !== 'answer') { delete t.fx.mark; delete a.fx.dust; }
    return hurt(t, dmg);
  }
  // Mirror Wound: who hurt t feels a part of it
  function mirror(a, t, x, ev) {
    if (!t.fx.mirrorWound || !a.n || !x.lost) return;
    const y = hurt(a, reflect(t, x.lost));
    ev.push({ e: 'effect', id: a.id, by: t.id, what: 'mirrored', dmg: y.dmg, fell: y.fell, ward: y.ward });
    if (!a.n) ev.push({ e: 'fell', id: a.id });
  }
  const reflect = (t, lost) => Math.max(1, Math.round(lost * t.fx.mirrorWound.n / 100));
  const prick = (dmg) => Math.max(1, Math.round(dmg * ABILITIES.thorns.n));
  const alight = (t, n, until, ev) => { if (!t.fx.burn || t.fx.burn.n <= n) t.fx.burn = { n, until }; ev.push({ e: 'effect', id: t.id, what: 'alight', n }); };
  // Slag crust: the hit it has taken sets hard
  function crust(t, ev) { const A = ABILITIES.crust; if (t.n && has(t, 'crust') && (t.fx.crust || 0) < A.max) { t.fx.crust = (t.fx.crust || 0) + A.n; ev.push({ e: 'effect', id: t.id, what: 'crust', n: t.fx.crust }); } }
  // what a hit of `dmg` leaves behind
  function onHit(B, a, t, ev, dmg) {
    if (!t.n) return;
    crust(t, ev);
    for (const id of abilities(a)) {
      const A = ABILITIES[id];
      if (id === 'dust') { t.fx.dust = A.n; ev.push({ e: 'effect', id: t.id, by: a.id, what: 'dust', n: Math.round(A.n * 100) }); }
      else if (id === 'freeze' && !has(t, 'halted')) { t.fx.frost = { n: 1, k: has(a, 'brittle') ? ABILITIES.brittle.n : 0, until: B.round + 1 }; ev.push({ e: 'effect', id: t.id, by: a.id, what: 'frost' }); }
      else if (id === 'mark' || id === 'brightMark') { t.fx.mark = A.n; ev.push({ e: 'marked', id: t.id, n: A.n }); }
      else if (id === 'static' && !has(t, 'halted')) { t.fx.static = { n: A.n, until: B.round + 1 }; ev.push({ e: 'effect', id: t.id, what: 'static', n: A.n }); }
      else if (id === 'blot' && (t.fx.blot || 0) < A.max) { t.fx.blot = (t.fx.blot || 0) + A.n; ev.push({ e: 'effect', id: t.id, what: 'blot', n: t.fx.blot }); }
      else if (id === 'burn' || id === 'embers') alight(t, Math.max(1, Math.round(dmg * A.n)), B.round + A.rounds, ev);
      else if (id === 'seal') { t.fx.seal = B.round; ev.push({ e: 'effect', id: t.id, what: 'seal' }); }
      else if (id === 'tithe') {
        const P = B.sides[t.side], n = Math.min(P.glow, A.n + Math.floor(a.n / A.per));
        if (n > 0) { P.glow -= n; ev.push({ e: 'effect', id: t.id, by: a.id, what: 'tithe', n }); }
      }
    }
  }

  // ── whole battles ──
  // both sides played by BattleAI to the end
  function auto(B) {
    let guard = 0;
    if (B.stage === 'deploy') for (const side of ['att', 'def']) BattleAI.place(B, side);
    while (!B.result && guard++ < 4000) act(B, BattleAI.choose(B));
    return B.result;
  }
  // the strength of an army in gold: what the estimate and the Regent compare
  function strength(army, hero, castle) {
    let v = 0;
    for (const s of army) if (s) v += s.n * unitWorth(s.u) * (s.vet ? BATTLE.veteranHp : 1);
    const h = hero || NO_HERO;
    return v * Math.sqrt((1 + 0.05 * (h.drill || 0)) * (1 + 0.05 * (h.cover || 0))) * BATTLE.wallStrength[(castle && castle.walls) || 0];
  }
  // before a fight, without playing it: ctx = { attHero, defHero, castle }
  function estimate(attArmy, defArmy, ctx = {}) {
    const a = strength(attArmy, ctx.attHero), d = strength(defArmy, ctx.defHero, ctx.castle), r = d / Math.max(1, a);
    const word = r <= FORESEE.easy ? 'easy' : r <= FORESEE.fair ? 'fair' : r <= FORESEE.hard ? 'hard' : 'hopeless';
    return { word, ratio: r, lossShare: clamp(BATTLE.lossK * Math.pow(r, BATTLE.lossPow), 0, 1) };
  }

  return {
    create, active, actions, check, forecast, act, auto, estimate, strength, queue, done: (B) => B.result,
    // for the AI and the screen
    byId, alive, cells, reach, blocked, pathTo, gap, crowded, canShoot, canUse, canCast, glowCost, spellPower, speed, attack, defence, spirit, swing, range, maxHp, totalHp, fallen, has, unit,
    hurt, mend, healing, fits, deployHexes, wallAt, stands, behindWall, answers, prismTarget, gustTarget, other
  };
})();
