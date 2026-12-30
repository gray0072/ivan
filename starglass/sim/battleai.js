'use strict';

// Starglass — who decides for a stack: the Regent's captains, the neutral guards and the player's own auto-battle play by
// the same head. It looks one action ahead and counts everything in gold: what a hit takes, what the answer costs, what the
// enemies could do to it where it would stand, whom it covers there. Used by Battle.auto and render/battleview.js.

const BattleAI = (() => {
  const W = {                       // how much the head minds each thing (shares of the gold in question)
    answer: 0.95, threat: 0.3, block: 0.5, kill: 0.15, fresh: 0.12, cover: 0.06, approach: 0.5, mark: 0.6, later: 0.72, spell: 0.012
  };
  const worth = (s) => unitWorth(s.u) * (s.vet ? BATTLE.veteranHp : 1);
  const stackWorth = (s) => worth(s) * Battle.totalHp(s) / Battle.maxHp(s);
  // the gold a hit of `dmg` takes from a stack; a stack that is gone or has not acted yet counts more
  function taken(t, dmg) {
    const all = Battle.totalHp(t), d = Math.min(all, Math.max(0, dmg - (t.fx.ward ? t.fx.ward.n : 0)));
    return d / Battle.maxHp(t) * worth(t) * (1 + (d >= all ? W.kill : 0) + (t.acted ? 0 : W.fresh * d / Math.max(1, all)));
  }
  const mid = (r) => (r.min + r.max) / 2;

  // what the enemies could take from s next turn at each hex: a map built once for a turn
  function threats(B, s) {
    const m = new Float32Array(Hex.N);
    for (const e of Battle.alive(B, Battle.other(s.side))) {
      const shoots = e.shots > 0, v = taken(s, mid(Battle.range(B, e, s, shoots ? 'shoot' : 'strike')));
      if (shoots) continue;                                 // a shot reaches everywhere: no place is safer
      const far = Battle.speed(B, e) + 1, wall = B.castle && s.side === 'def' && B.castle.gate > 0 && !Battle.unit(e).fly;
      for (let h = 0; h < Hex.N; h++) {
        if (wall && h % FIELD_W > BATTLE.wallColumn) continue;
        if (Hex.dist(e.h, h) <= far) m[h] += v;
      }
    }
    return m;
  }

  // steps from every hex to a place beside t, round what stands in the way (for one who walks)
  function wayTo(B, s, t) {
    const d = new Int16Array(Hex.N).fill(-1), todo = [], m = Battle.blocked(B, s), fly = Battle.unit(s).fly;
    if (fly) { for (let h = 0; h < Hex.N; h++) d[h] = Math.max(0, Battle.gap(s, t, h) - 1); return d; }
    const fits = (h) => !m[h] && (!Battle.unit(s).wide || Battle.cells(s, h).every((c) => c >= 0 && !m[c]));
    for (let h = 0; h < Hex.N; h++) if (fits(h) && Battle.gap(s, t, h) === 1) { d[h] = 0; todo.push(h); }
    for (let i = 0; i < todo.length; i++) for (const n of Hex.near(todo[i])) if (d[n] < 0 && fits(n)) { d[n] = d[todo[i]] + 1; todo.push(n); }
    return d;
  }

  // the gold per round a side's shots take: who has more of it can let the other come
  function shotPower(B, side) {
    const foes = Battle.alive(B, Battle.other(side));
    let v = 0;
    for (const s of Battle.alive(B, side)) if (s.shots > 0) v += Math.max(...foes.map((t) => taken(t, mid(Battle.range(B, s, t, 'shoot')))));
    if (B.castle && side === 'def') for (const r of BATTLE.turretRows[B.castle.level]) v += r >= 0 ? BATTLE.turretDamage[B.castle.level] * 4 : 0;
    return v;
  }

  // the gain of a hit on t beside its damage: what the ability does to the rest of the fight
  function extra(B, s, t, v) {
    let x = 0;
    const T = stackWorth(t);
    if (Battle.has(s, 'mark') || Battle.has(s, 'brightMark')) if (!t.fx.mark) x += v * 0.1;
    if (Battle.has(s, 'static') && !t.fx.static && !Battle.has(t, 'halted')) x += T * 0.02;
    if (Battle.has(s, 'blot') && (t.fx.blot || 0) < ABILITIES.blot.max) x += T * 0.02;
    if (Battle.has(s, 'seal') && !t.answered) x += T * 0.03;
    if (Battle.has(s, 'burn')) x += v * ABILITIES.burn.n * (t.fx.burn ? 0.6 : 1.6);
    if (Battle.has(s, 'tithe') && B.sides[t.side].glow > 0) x += 20;
    return x;
  }

  function choose(B) {
    if (B.stage === 'deploy') return { t: 'ready' };
    const s = Battle.active(B);
    if (!s) return { t: 'defend' };
    return spell(B, s) || ability(B, s) || turn(B, s);
  }

  // the best spell when it is worth its glow
  function spell(B, s) {
    const P = B.sides[s.side];
    if (!P.spells.length || P.cast === B.round) return null;
    const mine = Battle.alive(B, s.side), foes = Battle.alive(B, Battle.other(s.side)), field = foes.concat(mine).reduce((v, x) => v + stackWorth(x), 0);
    let best = null, most = 0;
    for (const id of P.spells) {
      if (!Battle.canCast(B, s.side, id).ok) continue;
      const p = Battle.spellPower(B, s.side, id), cost = Battle.glowCost(B, s.side, id);
      for (const t of SPELLS[id].on === 'enemy' ? foes : mine) {
        if (!Battle.canCast(B, s.side, id, t).ok) continue;
        const T = stackWorth(t), near = Math.min(...Battle.alive(B, Battle.other(t.side)).map((e) => Battle.gap(t, e)));
        let v = 0;
        if (id === 'kindle') v = taken(t, p * (Battle.has(t, 'glint') && !t.fx.glinted ? 0.5 : 1));
        else if (id === 'mend') v = Math.min(p, t.n0 * Battle.maxHp(t) - Battle.totalHp(t)) / Battle.maxHp(t) * worth(t);
        else if (id === 'lensWard') v = t.fx.ward ? 0 : Math.min(p, Battle.totalHp(t)) / Battle.maxHp(t) * worth(t) * (near <= 6 ? 0.7 : 0.3);
        else if (id === 'rime') v = t.fx.rime || t.shots || near < 2 ? 0 : T * 0.02 * Math.min(p, Battle.speed(B, t) - 1);
        else if (id === 'windUp') v = t !== s || t.fx.windUp || t.shots || near < 2 ? 0 : T * 0.02 * p;
        else if (id === 'whisper') v = t.fx.whisper ? 0 : T * 0.045 * p;
        v /= cost;
        if (v > most) { most = v; best = { t: 'spell', id, target: t.id }; }
      }
    }
    return most * 5 >= Math.max(30, field * W.spell) ? best : null;
  }

  // the abilities that do not come by themselves
  function ability(B, s) {
    if (Battle.has(s, 'forecast') && Battle.canUse(B, s, 'forecast').ok) {
      const late = Battle.alive(B, Battle.other(s.side)).filter((t) => Battle.canUse(B, s, 'forecast', t).ok);
      const t = late.sort((a, b) => stackWorth(b) - stackWorth(a))[0], all = Battle.alive(B, Battle.other(s.side)).reduce((v, x) => v + stackWorth(x), 0);
      // worth it when a heavy enemy could reach us this round
      if (t && stackWorth(t) > all * 0.25 && (t.shots > 0 || Battle.alive(B, s.side).some((o) => Battle.gap(t, o) <= Battle.speed(B, t) + 1))) return { t: 'ability', id: 'forecast', target: t.id };
    }
    if (Battle.has(s, 'swingPick') && Battle.canUse(B, s, 'swingPick').ok) {
      const plan = turn(B, s), mode = plan.t === 'strike' ? 'strike' : 'guard';
      return { t: 'ability', id: 'swingPick', mode };
    }
    return null;
  }

  // the turn itself
  function turn(B, s) {
    const foes = Battle.alive(B, Battle.other(s.side)), mine = Battle.alive(B, s.side).filter((x) => x !== s), R = Battle.reach(B, s), T = threats(B, s);
    const shooters = mine.filter((x) => x.shots > 0), U = Battle.unit(s), here = Math.min(...foes.map((e) => Battle.gap(s, e)));
    const stay = T[s.h], inside = (h) => h % FIELD_W > BATTLE.wallColumn;
    // the defenders of a standing wall do not walk out of it, except those who fly or step back
    const holdWall = B.castle && s.side === 'def' && B.castle.gate > 0 && B.round < 15 && inside(s.h);
    const patient = B.round < 7 && (holdWall || shotPower(B, s.side) > shotPower(B, Battle.other(s.side)) * 1.15);
    // whom it covers when it stands on h
    const cover = (h) => { let v = 0; if (!s.shots) for (const x of shooters) if (Battle.gap(s, x, h) === 1) v += stackWorth(x) * W.cover; return v; };
    const song = (h) => { let v = 0; if (Battle.has(s, 'song')) for (const x of mine) if (Battle.gap(s, x, h) === 1) v += stackWorth(x) * 0.02; return v; };
    let best = null, most = -Infinity;
    const offer = (a, v) => { if (v > most) { most = v; best = a; } };

    if (Battle.canShoot(B, s)) for (const t of foes) {
      const v = taken(t, mid(Battle.range(B, s, t, 'shoot')));
      offer({ t: 'shoot', target: t.id }, v + extra(B, s, t, v) + (shooters.some((x) => Battle.gap(t, x) === 1) ? v * 0.2 : 0) + (t.shots ? v * 0.08 : 0));
    }

    const aurora = Battle.has(s, 'auroraMend') && Battle.canUse(B, s, 'auroraMend').ok;
    if (aurora) for (const t of mine.concat(s)) if (Battle.canUse(B, s, 'auroraMend', t).ok) {
      const v = Math.min(ABILITIES.auroraMend.n * s.n, t.n0 * Battle.maxHp(t) - Battle.totalHp(t)) / Battle.maxHp(t) * worth(t);
      if (v > ABILITIES.auroraMend.n * s.n * 5) offer({ t: 'ability', id: 'auroraMend', target: t.id }, v);
    }

    // strikes: the same target from every side
    const bold = Math.max(0, 1 - Math.max(0, B.round - 5) * 0.12);
    for (const t of foes) {
      const free = Battle.has(s, 'seal') || t.answered || t.fx.seal === B.round;
      for (let h = 0; h < Hex.N; h++) {
        if (R.d[h] < 0 || Battle.gap(s, t, h) !== 1) continue;
        if (holdWall && !inside(h) && !U.fly) continue;
        const r = Battle.range(B, s, t, 'strike', R.d[h]), dealt = mid(r), v = taken(t, dealt);
        let cost = 0;
        if (!free && Battle.answers(B, t, s, h)) {
          const left = t.n - Battle.fallen(t, dealt);
          if (left > 0) cost = taken(s, mid(Battle.range(B, t, s, 'answer', 0, left)));
        }
        if (Battle.has(t, 'thorns')) cost += taken(s, dealt * ABILITIES.thorns.n);
        const end = Battle.has(s, 'stepBack') && R.d[h] > 0 && !(t.shots > 0) ? s.h : h, risk = Math.max(0, T[end] - stay) * (U.shots ? 1 : W.threat);
        const beside = shooters.some((x) => Battle.gap(t, x) === 1) ? v * 0.25 : 0, silence = t.shots > 0 && !Battle.crowded(B, t) && end === h ? taken(foesFriend(s, mine), mid(Battle.range(B, t, foesFriend(s, mine), 'shoot'))) * W.block : 0;
        const p = Battle.prismTarget(B, s, h, t), prism = p ? taken(p, mid(Battle.range(B, s, p, 'strike', R.d[h]))) : 0;
        offer({ t: 'strike', target: t.id, from: Hex.at(h) }, v + extra(B, s, t, v) + beside + silence + prism + cover(end) + song(end) - (cost * W.answer + risk) * bold);
      }
    }
    const hits = most;                                      // the longer it lasts, the less the head minds an answer (`bold` below)

    // moves: how good the strike it leads to is, how dangerous the place
    const canWait = !s.waited && !s.again && !s.fx.late;
    if (!Battle.canShoot(B, s) || hits < 0) {
      const goals = foes.map((t) => {
        const v = taken(t, mid(Battle.range(B, s, t, 'strike'))), left = Math.max(0, t.n - Battle.fallen(t, mid(Battle.range(B, s, t, 'strike'))));
        const c = left && !Battle.has(s, 'seal') ? taken(s, mid(Battle.range(B, t, s, 'answer', 0, left))) : 0;
        return { way: wayTo(B, s, t), v: Math.max(v * 0.1, v - c * W.answer + (t.shots ? v * 0.2 : 0)) };
      });
      const sp = Battle.speed(B, s), haste = 1 + Math.min(2, B.round * 0.12);
      const hope = (h) => { let b = 0; for (const g of goals) if (g.way[h] >= 0) b = Math.max(b, g.v * Math.pow(W.later, g.way[h] / sp)); return b * Math.min(0.8, W.approach * haste); };
      const place = (h) => (patient ? hope(h) * 0.15 : hope(h)) + cover(h) * (patient ? 2 : 1) + song(h) - T[h] * W.threat * (patient ? 1.2 : Math.max(0, 0.9 - B.round * 0.15));
      for (let h = 0; h < Hex.N; h++) if (R.d[h] > 0 && !(holdWall && !inside(h))) offer({ t: 'move', to: Hex.at(h) }, place(h));
      const calm = hits > -Infinity ? place(s.h) * bold : place(s.h);
      offer({ t: 'defend' }, calm + stay * W.threat * 0.2 + 0.01);
      // the enemy comes nearer while it waits: a wait costs nothing as long as nobody is beside it
      if (canWait && here > 1 && best && best.t !== 'strike' && best.t !== 'shoot' && foes.some((t) => !t.acted)) return { t: 'wait' };
    }
    return best || { t: 'defend' };
  }
  // the friend a silenced shooter would most likely have hit
  function foesFriend(s, mine) { return mine.reduce((b, x) => (stackWorth(x) > stackWorth(b) ? x : b), s); }

  return { choose };
})();
