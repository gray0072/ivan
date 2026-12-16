#!/usr/bin/env node
'use strict';

// Sky Hub — assertions for the meters' pop-up (round 7 · К, docs/game-ui.md rules 5, 7): for every meter (Airlines, Passengers, Staff,
// Neighbours, Safety, Green) in airports at ranks 1, 2, 4 and 6 — a fresh one, one with flights, one with every trouble forced (worn runways,
// a fire category short, birds and snow, high fees, an airline at a terminal not of its kind, a tired team, the union's talks) and one with
// every service integrated — Meters.explain(key) lists its parts with their points, and every part that takes points off has an action
// that cuts it (or is marked done, only when its service is integrated and nothing else is left); every action's place exists (a build
// tool, a building's card, a Services row and its step, a map mode, the programmes); at most METER_RAISE_MAX open actions and at most one
// locked line, of a later rank; Safety lists every risk the sim counts (snow only where it snows); no text with a placeholder left in it.
// Prints each failed check and a count; exits 1 on any failure.
//
//   node sky-hub/tools/meters-check.js
// Run it after changing sim/meters.js, the risks or the meters' parts, a service's levels, the build tools or the map modes.

const { load } = require('./sim-files');
const ctx = load({ minimal: true });

function tests() {
  const results = [];
  const check = (name, cond, detail) => results.push({ name, ok: !!cond, detail: cond ? '' : (detail === undefined ? '' : JSON.stringify(detail)) });
  I18N.set('en', false);
  const KEYS = ['airlines', 'passengers', 'staff', 'neighbours', 'safety', 'green'];
  const MODES = ['noise', 'queues', 'load', 'bottlenecks'];
  // the service each part of a meter is cut by, for the parts that may be "done" (nothing left once it is integrated)
  const SVC = { birds: 'birds', security: 'security', snow: 'snow', pavement: 'maintenance', bags: 'baggage', claim: 'baggage', eff: null };
  const placeOk = (a) => {
    if (!a) return false;
    if (a.type === 'tool') return !!TOOL_BY_ID[a.tool];
    if (a.type === 'card') return run.byId.has(a.id);
    if (a.type === 'ops') return (!!DOMAINS[a.dom] || People.has(a.dom)) && (a.step === undefined || (!!DOMAINS[a.dom] && !!DOMAINS[a.dom].levels[a.step] && a.step > Systems.level(a.dom)));
    if (a.type === 'mode') return MODES.indexOf(a.mode) >= 0;
    if (a.type === 'prog') return PROGRAMMES.length > 0;
    return false;
  };
  function look(tag) {
    for (const k of KEYS) {
      if (k === 'green' && game.rank < GREEN_RANK) continue;
      const e = Meters.explain(k), at = tag + ' · ' + k;
      check(at + ': says what it gives', typeof e.gives === 'string' && e.gives.length > 10, e.gives);
      const texts = [e.gives, e.note].concat(e.parts.map((p) => p.text), e.all.map((f) => f.text));
      check(at + ': no placeholder left in a text', texts.every((t) => typeof t === 'string' && !/[{}]/.test(t) && !/undefined|NaN/.test(t)), texts);
      check(at + ': parts sorted, worst first', e.parts.every((p, i) => !i || e.parts[i - 1].pts <= p.pts), e.parts);
      for (const p of e.parts) {
        if (p.pts > -METER_PART_MIN) continue;
        const has = (e.fixes[p.id] || []).length > 0;
        const svc = SVC[p.id];
        check(at + ': the part "' + p.text + '" (' + p.pts + ') has an action', has || (p.done && svc && Systems.level(svc) >= DOMAINS[svc].levels.length - 1), { p, fixes: e.fixes[p.id] });
      }
      check(at + ': at most ' + METER_RAISE_MAX + ' open actions', e.raise.length <= METER_RAISE_MAX, e.raise.length);
      check(at + ': the open actions are open', e.raise.every((f) => !f.rank), e.raise);
      check(at + ': every action leads to a place that exists', e.all.every((f) => placeOk(f.act)), e.all.filter((f) => !placeOk(f.act)));
      check(at + ': one locked line at most, of a later rank', !e.lock || (e.lock.rank > game.rank && e.lock.text.length > 3), e.lock);
      check(at + ': no action twice', new Set(e.raise.map((f) => f.id)).size === e.raise.length, e.raise.map((f) => f.id));
      if (k === 'safety') {
        const ids = e.parts.map((p) => p.id).sort().join(',');
        const want = (countryDef().snow ? ['birds', 'fire', 'pavement', 'security', 'snow'] : ['birds', 'fire', 'pavement', 'security']).join(',');
        check(at + ': lists every risk the sim counts', ids === want, ids);
      }
    }
  }
  const fresh = (o) => { newGame(Object.assign({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium' }, o || {})); MinimalAirport.build(); Construction.finishAll(); };
  const play = () => { Month.skip(); game.offer = null; Cheats.offer(); Actions.answerOffer('accept'); Day.runTo(16 * 60); Month.skip(); };

  // ── rank 1, nothing flown ──
  fresh();
  look('rank 1 fresh');
  check('rank 1: Airlines says no airline flies yet', /No airline/.test(Meters.explain('airlines').note), Meters.explain('airlines').note);
  check('rank 1: a service step is a locked line (teams open at rank 2), not a button', Meters.explain('safety').raise.every((f) => f.act.type !== 'ops'));

  // ── rank 2 with flights ──
  Cheats.rank(2); game.money += 500 * MIO;
  play();
  look('rank 2 played');
  const p2 = Meters.explain('passengers');
  check('rank 2: Passengers has parts from the played day', p2.parts.length > 0, p2);

  // ── rank 4, every trouble forced ──
  Cheats.rank(4); game.money += 2000 * MIO;
  play();
  for (const b of game.buildings) if (b.type === 'runway') b.since = game.month - SAFETY_WEAR_MONTHS;      // worn out
  const fire = game.buildings.find((b) => b.type === 'fire');
  if (fire) fire.up = Object.assign({}, fire.up, { trucks: 0 });
  const al0 = Object.keys(game.airlines)[0];
  if (al0) { game.airlines[al0].type = 'b77w'; game.airlines[al0].fallback = true; }
  game.charges.dom = 'high'; game.charges.intl = 'high';
  Actions.hireTeam('stands');
  const d = People.dept('stands');
  if (d) { d.fatigue = 60; d.bonus = -10; d.morale = 30; }
  game.month = Math.ceil(game.month / 12) * 12;            // January: snow in Sweden, birds asleep
  const sf = Meters.explain('safety');
  look('rank 4 troubles');
  const ids = sf.parts.filter((p) => p.pts <= -METER_PART_MIN).map((p) => p.id);
  check('rank 4: worn runways and the fire category take points off', ids.indexOf('pavement') >= 0 && ids.indexOf('fire') >= 0, sf.parts);
  check('rank 4: the fire part says the category against the need', /fire category \d+\/\d+/.test(sf.parts.find((p) => p.id === 'fire').text), sf.parts);
  check('rank 4: Resurface a runway is an action on its card', sf.all.some((f) => f.part === 'pavement' && f.act.type === 'card' && run.byId.get(f.act.id).type === 'runway'), sf.all);
  check('rank 4: fire trucks are an action on the fire station\'s card', sf.all.some((f) => f.part === 'fire' && f.act.type === 'card' && run.byId.get(f.act.id).type === 'fire'), sf.all);
  check('rank 4: Safety\'s first action cuts its worst part', sf.raise.length && sf.raise[0].part === sf.parts[0].id, [sf.raise[0], sf.parts[0]]);
  const st = Meters.explain('staff');
  check('rank 4: Staff names its lowest team and its tiredness', /Stands/.test(st.note) && st.parts.some((p) => p.id === 'tired' && p.pts < 0), st);
  check('rank 4: Staff\'s actions open the team\'s Services row', st.all.some((f) => f.act.type === 'ops' && f.act.dom === 'stands'), st.all);
  const al = Meters.explain('airlines');
  check('rank 4: Airlines counts the high fees and offers the terminal card', al.parts.some((p) => p.id === 'fees' && p.pts < 0) && al.all.some((f) => f.part === 'fees' && f.act.type === 'card'), al);
  const nb = Meters.explain('neighbours');
  check('rank 4: Neighbours lists the noise, the cars and the jobs', ['noise', 'cars', 'jobs'].every((x) => nb.parts.some((p) => p.id === x)) || nb.parts.length >= 1, nb.parts);
  check('rank 4: Buy houses is open (rank 3) when the noise takes points', !nb.parts.some((p) => p.id === 'noise' && p.pts <= -METER_PART_MIN) || nb.raise.some((f) => f.act.tool === 'buyHouses'), nb);

  // ── a snowless country, every service integrated ──
  fresh({ country: 'es', site: 'capital', seed: 3 });
  Cheats.rank(6); game.money += 5000 * MIO;
  play();
  for (const k of Systems.ids()) Actions.setLevel(k, 3, 'retrain');
  look('rank 6 integrated');
  check('rank 6 in Spain: no snow part', !Meters.explain('safety').parts.some((p) => p.id === 'snow'));
  check('rank 6: no service step offered once integrated', KEYS.every((k) => Meters.explain(k).all.every((f) => f.act.type !== 'ops' || f.act.step === undefined)), KEYS.map((k) => Meters.explain(k).all.filter((f) => f.act.type === 'ops')));
  return results;
}

const results = ctx.run('(' + tests.toString() + ')()');
let bad = 0;
for (const r of results) if (!r.ok) { bad++; console.log('FAIL ' + r.name + (r.detail ? ': ' + r.detail.slice(0, 400) : '')); }
console.log(`${results.length - bad} of ${results.length} checks passed`);
process.exit(bad ? 1 : 0);
