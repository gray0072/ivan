#!/usr/bin/env node
'use strict';

// Sky Hub — the owner's asks held against every country and site (round 6 · group 6: "I do not understand how to do the first A380 flight: check that the other asks can be done").
//   1. Static, on every country x site (30 maps): for every ask of data/asks.js, is it asked here (Asks.feasible: the map has room for its runway, an airline flies the aircraft or the
//      kind it waits for) and does it ask for nothing that unlocks only at a later rank than its own (Asks.unlockRank <= the ask's rank)? Every feasible ask has no broken "what is
//      missing" lines (Asks.how: no undefined / NaN, never throws). The A380 is asked exactly where a 3 300 m runway fits, and an airline that flies it exists in every country.
//   2. The A380 chain, built by hand: with a 3 300 m runway, an F stand and fire category 10 faked into the airport, the first airline of the type
//      (Emirates, Qatar) brings the A380 — also one that was already here with a 777 (it upgrades at the night) — and its flight is scheduled.
//   1c. (round 7 · group B) every ask and every endless template has a title of at most six words, a how line and a "Show me" target of a known kind (data/asks.js
//      `show`); Asks.target gives a valid act on an empty airport, on the minimal one and on a grown one (the tool exists, the card's building stands, the Ops centre's
//      service can take that level); the first ask's parts; the ask marked `now` (the first team) takes a place at rank 2 even when two rank 1 asks with progress hold both.
//   2b. (round 7 · A6) a put-off ask (postponed by the owner or skipped by the player) whose goal is met is paid at the night with its news line and leaves the later list; not by the hour.
//   3. Played: the bot plays to rank 6 on a few sites; at the end every ask is listed as done / failed / open (with Asks.how, what it still needs) / postponed / impossible here, with the
//      month it was done. An open ask of the airline or aircraft kind (cargo, long-haul, first A380 flight) must say what it lacks, or be ready to be done.
// Prints a table (asks x sites) and each failed check; exits 1 on a failure.
//
//   node sky-hub/tools/asks-check.js                 static + the A380 chain + the bot on se.capital, gr.island, fi.valley (about 10 minutes)
//   node sky-hub/tools/asks-check.js --static        only 1 and 2 (seconds)
//   node sky-hub/tools/asks-check.js --sites se.capital,es.coast --months 110
//   node sky-hub/tools/asks-check.js --all           the bot on six sites
// Run it after changing data/asks.js, sim/asks.js, the airlines' aircraft lists, the unlock ranks (data/buildings.js, data/terminals.js) or what an airline needs to come.

const { load } = require('./sim-files');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const STATIC = args.includes('--static'), ALL = args.includes('--all');
const SITES = opt('--sites', ALL ? 'se.capital,es.coast,gr.island,fi.valley,is.north,no.capital' : 'se.capital,gr.island,fi.valley').split(',');
const MONTHS = +opt('--months', 110);

const fails = [];
const check = (ok, what, detail) => { if (!ok) fails.push(what); console.log((ok ? 'ok   ' : 'FAIL ') + what + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); };

// ── 1. every ask on every map ──
const ctx = load({ minimal: true });
const r = (c) => ctx.run(c), j = (c) => JSON.parse(ctx.run('JSON.stringify(' + c + ')'));
r('I18N.set("en", false)');
const asks = j('ASKS.map((a) => ({ id: a.id, rank: a.rank, kind: a.goal.kind, snowOnly: !!a.snowOnly }))');
const countries = j('Object.keys(COUNTRIES)'), sites = j('SITE_ORDER');
const grid = {};        // ask id -> { 'se.capital': 'F' | '-' | 'n' }
for (const a of asks) grid[a.id] = {};
let combos = 0;
for (const c of countries) {
  for (const s of sites) {
    r(`newGame({ country: ${JSON.stringify(c)}, site: ${JSON.stringify(s)}, seed: 3, difficulty: "medium" }); MinimalAirport.build(); Construction.finishAll();`);
    combos++;
    const row = j(`ASKS.map((a) => {
      const f = Asks.feasible(a), snow = !a.snowOnly || !!countryDef().snow;
      let how = null, err = null, un = 0;
      try { how = Asks.how(a); un = Asks.unlockRank(a); } catch (e) { err = String(e && e.message || e); }
      return { id: a.id, f, snow, how, err, un, rank: a.rank };
    })`);
    for (const x of row) {
      grid[x.id][c + '.' + s] = !x.snow ? 'n' : x.f ? 'F' : '-';
      if (x.err) check(false, 'Asks.how(' + x.id + ') on ' + c + '.' + s + ' throws', x.err);
      else if (x.how && x.how.some((l) => !l || /undefined|NaN|\[object/.test(l))) check(false, 'Asks.how(' + x.id + ') on ' + c + '.' + s + ' has a broken line', x.how);
      if (x.f && x.snow && x.un > x.rank) check(false, 'ask ' + x.id + ' (rank ' + x.rank + ') on ' + c + '.' + s + ' needs something that unlocks at rank ' + x.un);
    }
    // the A380 is asked where its runway fits, and an airline for it exists
    const a380 = row.find((x) => x.id === 'a380'), reach = j('Runways.canReach(AIRCRAFT.a388.runway)');
    if (a380 && a380.f !== reach) check(false, 'the A380 ask is feasible exactly where a 3 300 m runway fits: ' + c + '.' + s, { feasible: a380.f, reach });
  }
}
// the table: a letter per ask, "F" feasible on all maps, otherwise the maps where it is not asked
console.log('\nask                rank  feasible on  not asked on');
for (const a of asks) {
  const g = grid[a.id], no = Object.keys(g).filter((k) => g[k] === '-'), n = Object.keys(g).filter((k) => g[k] === 'n').length;
  console.log(a.id.padEnd(18) + String(a.rank).padEnd(6) + String(Object.keys(g).length - no.length - n).padStart(2) + ' / ' + (Object.keys(g).length - n) + '   ' + (no.length ? no.join(' ') : ''));
}
console.log('');
check(combos === countries.length * sites.length, 'every country x site was looked at', combos);
check(asks.every((a) => Object.keys(grid[a.id]).some((k) => grid[a.id][k] === 'F')), 'every ask is feasible on at least one map');
// an ask not asked on a map must have a map reason (the runway does not fit): only the asks that name a runway length or an aircraft/airline kind may be dropped
const dropOk = new Set(['runwayLen', 'type', 'airlines', 'fireBefore']);
for (const a of asks) {
  const no = Object.keys(grid[a.id]).filter((k) => grid[a.id][k] === '-');
  if (no.length) check(dropOk.has(a.kind), 'ask ' + a.id + ' is dropped on ' + no.length + ' maps only for a map reason (' + a.kind + ')', no.slice(0, 4));
}

// ── 1c. (round 7 · group B) the asks' detail: title, how, Show me ──
{
  const cx = load({ minimal: true }), r = (q) => cx.run(q), j = (q) => JSON.parse(cx.run('JSON.stringify(' + q + ')'));
  r('I18N.set("en", false)');
  const KINDS = ['first', 'tool', 'card', 'ops', 'screen', 'meter', 'mode', 'prog'];
  const defs = j('ASKS.concat(ASK_ENDLESS.map((t, i) => Object.assign({ id: "endless-" + t.kind }, t))).map((a) => ({ id: a.id, text: a.text, how: a.how, show: a.show }))');
  for (const a of defs) {
    const words = a.text.split(/\s+/).length;
    check(words <= 6, 'ask ' + a.id + ': a title of at most six words', a.text);
    check(typeof a.how === 'string' && a.how.length > 0, 'ask ' + a.id + ' has a how line');
    check(!!a.show && Object.keys(a.show).some((k) => KINDS.indexOf(k) >= 0), 'ask ' + a.id + ' has a Show me target of a known kind', a.show);
  }
  const acts = (label) => {
    const out = j(`ASKS.map((a) => { let t = null, err = null; try { t = Asks.target(a); } catch (e) { err = String(e && e.message || e); } return { id: a.id, t, err }; })`);
    for (const x of out) {
      if (x.err) { check(false, 'Asks.target(' + x.id + ') throws ' + label, x.err); continue; }
      const t = x.t;
      if (!t) continue;
      let ok = ['tool', 'card', 'ops', 'screen', 'meter', 'mode', 'prog'].indexOf(t.type) >= 0;
      if (t.type === 'tool') ok = ok && j('!!TOOL_BY_ID[' + JSON.stringify(t.tool) + ']');
      if (t.type === 'card') ok = ok && j('!!run.byId.get(' + t.id + ')');
      if (t.type === 'ops' && t.dom) ok = ok && j('!Systems.locked(' + JSON.stringify(t.dom) + ', ' + t.step + ')');
      if (t.type === 'screen') ok = ok && ['airlines', 'development', 'finance'].indexOf(t.name) >= 0;
      if (!ok) check(false, 'Asks.target(' + x.id + ') ' + label + ' is a valid act', t);
    }
    return out;
  };
  r('newGame({ country: "se", site: "capital", seed: 3, difficulty: "medium" })');
  const empty = acts('on an empty site');
  check(JSON.stringify(empty.find((x) => x.id === 'first').t) === JSON.stringify({ type: 'tool', tool: 'terminalDom' }), 'on an empty site the first ask shows the domestic terminal tool', empty.find((x) => x.id === 'first').t);
  check(j('Asks.parts().every((p) => p.state === "missing")'), 'on an empty site every basic part is missing', j('Asks.parts()'));
  r('MinimalAirport.build(); Construction.finishAll();');
  const mini = acts('on the minimal airport');
  check(j('Asks.parts().filter((p) => p.key !== "flight").every((p) => p.state === "done")'), 'on the minimal airport every basic part is done', j('Asks.parts()'));
  // (final pass: five ticks and no reward) the sixth step, the first flight: missing with an offer to accept, Show me opens Airlines, the how line says so; an airline
  // on its way: building; flown: the ask is done
  {
    r('game.offer = null; game.airlines = {};');
    const p0 = j('Asks.parts().find((p) => p.key === "flight").state'), h0 = j('Asks.how(Asks.def("first"))');
    r('Airlines.offer && Airlines.offer(); if (!game.offer) game.offer = { id: "oT", airline: Object.keys(AIRLINES)[0], flights: 2, type: Airlines.types(Object.keys(AIRLINES)[0])[0], until: game.month + 3 };');
    const p1 = j('Asks.parts().find((p) => p.key === "flight").state'), t1 = j('Asks.target(Asks.def("first"))'), h1 = j('Asks.how(Asks.def("first"))');
    check(p0 === 'missing' && p1 === 'missing' && t1 && t1.type === 'screen' && t1.name === 'airlines' && /offer/.test(h1[0] || '') && /offer/.test(h0[0] || ''), 'the five basics stand: the sixth step, the first flight, says accept the offer and Show me opens Airlines', { p0, p1, t1, h0, h1 });
    r('game.offer = null; game.airlines[Object.keys(AIRLINES)[0]] = { flights: 2, mood: 60 };');
    check(j('Asks.parts().find((p) => p.key === "flight").state') === 'building', 'an airline on its way: the first flight is coming');
    r('game.airlines = {};');
  }
  check(mini.find((x) => x.id === 'lights').t.type === 'card' && mini.find((x) => x.id === 'runway2500').t.type === 'card', 'the runway asks open the runway\'s card', mini.filter((x) => /lights|runway2500/.test(x.id)));
  // (round 9 · 5) the fuel farm at a free place where it works, or the taxiway tool when the land as it is has none (the minimal airport)
  { const t = mini.find((x) => x.id === 'fuel').t; check((t.tool === 'fuel' && t.at) || t.tool === 'taxiway', 'the fuel ask picks the fuel farm at a free place, or the taxiway', t); }
  // rank 2: the team ask takes a place at once, its target is the busiest service at step 1
  r('game.asks = { open: [], done: { first: { month: 0, grant: 1 } }, later: [], endless: 0 }; Asks.fill();');
  const before = j('Asks.state().open.map((o) => o.id)');
  // (both holders with progress made: the team ask still comes — a count of the airport waits without loss)
  r('for (const o of Asks.state().open) o.best = 0.5; game.rank = 2; Asks.fill();');
  const after = j('Asks.state().open.map((o) => o.id)');
  check(before.length === 2 && before.indexOf('team') < 0, 'at rank 1 two rank 1 asks hold both places', before);
  check(after.indexOf('team') >= 0 && after.length === 2, 'rank 2: the first team ask takes a place at once', after);
  const team = j('Asks.target(Asks.def("team"))'), busy = j('Systems.busiest()');
  check(team && team.type === 'ops' && busy && team.dom === busy.dom && team.step === 1, 'the team ask shows the busiest service at step 1', { team, busy });
  acts('at rank 2');
  r('game.rank = 5; for (const k of Systems.ids()) game.domains[k] = 1; game.domains.checkin = 2;');
  // (final pass: the A380 ask's Show me opened Airlines while fire category 10 was missing) an aircraft or airline goal goes to its first missing part
  {
    const miss = j('Asks.missing(Asks.def("a380"))'), t = j('Asks.target(Asks.def("a380"))'), want = j('Asks.needTarget(Asks.missing(Asks.def("a380"))[0])');
    const fire = j('Asks.needTarget({ what: "fire", need: 10 })'), fireId = j('(game.buildings.find((b) => b.type === "fire") || {}).id');
    check(miss.length > 0 && JSON.stringify(t) === JSON.stringify(want) && t.type !== 'screen', 'the A380 ask shows its first missing part, not Airlines', { miss, t });
    check(fire && fire.type === 'card' && fire.id === fireId, 'a missing fire category opens the fire station\'s card (its trucks)', fire);
  }
  const sys = j('Asks.target(Asks.def("system"))'), integ = j('Asks.target(Asks.def("integrated"))');
  check(sys.type === 'ops' && sys.step === 2 && !!sys.dom, 'the system ask shows a service with a team at step 2', sys);
  check(integ.type === 'ops' && integ.dom === 'checkin' && integ.step === 3, 'the integrated ask shows the service with a system at step 3', integ);
}

// ── 2. the A380 chain, by hand ──
{
  const sub = [];
  for (const c of countries) {
    const cx = load({ minimal: true }), r = (q) => cx.run(q), j = (q) => JSON.parse(cx.run('JSON.stringify(' + q + ')'));   // a fresh context: the airport is faked
    r('I18N.set("en", false)');
    r(`newGame({ country: ${JSON.stringify(c)}, site: "capital", seed: 3, difficulty: "medium" }); MinimalAirport.build(); Construction.finishAll();`);
    // the airport as it is at rank 6: an airport that takes the A380 (the long runway, the F stand and the fire category: what the type itself needs; the terminal and the bridges are the airline's own needs, asked of the airport by Airlines.needs)
    r(`Airlines.longestRunway = () => 3600; Airlines.bestStand = () => "F"; fireCategory = () => 10;`);
    const who = j('Object.keys(AIRLINES).filter((id) => Airlines.flies(id) && Airlines.types(id).indexOf("a388") >= 0)');
    sub.push(c + ': ' + who.join('/'));
    check(who.length > 0, 'an airline flies the A380 to ' + c, who);
    const ok = j(`(() => {
      const res = {};
      for (const id of ${JSON.stringify(who)}) {
        res[id] = { type: Airlines.typeFor(id), needs: Airlines.needs(id).length };
        game.airlines[id] = { flights: 1, type: "b77w", mood: 70, since: 0, low: 0, disc: null, term: 1, fallback: false };
        const al = game.airlines[id]; game.month = 5; Airlines.month(0.9);
        res[id].after = game.airlines[id] ? game.airlines[id].type : null;
        delete game.airlines[id];
      }
      return res;
    })()`);
    for (const id of who) {
      check(ok[id].type === 'a388', 'with the airport ready ' + id + ' brings the A380 in ' + c, ok[id]);
      if (ok[id].after !== null) check(ok[id].after === 'a388', id + ' that came with a 777 turns to the A380 at the night in ' + c, ok[id]);
    }
  }
  console.log('A380 airlines by country: ' + sub.join(' | '));
}

// ── 2b. (round 7 · A6) a put-off ask whose goal is met is paid at the night and leaves the later list ──
{
  const cx = load({ minimal: true }), r = (q) => cx.run(q), j = (q) => JSON.parse(cx.run('JSON.stringify(' + q + ')'));
  r('I18N.set("en", false)');
  r('newGame({ country: "se", site: "capital", seed: 3, difficulty: "medium" }); MinimalAirport.build(); Construction.finishAll();');
  // the ask "first" is met when the first flight has landed; "runway3" (a third runway) is not met here
  r('game.asks = { open: [], done: { first: { month: 0, grant: 0, skipped: true, postponed: true }, runway3: { month: 0, grant: 0, skipped: true, dismissed: true } }, later: [{ id: "first", month: 0 }, { id: "runway3", month: 0, dismissed: true }], endless: 0 }; game.stats.firstFlight = true; globalThis.SEEN = []; GameEvents.on("askDone", (e) => SEEN.push(e));');
  const before = j('({ money: game.money, list: Asks.laterList().map((l) => ({ id: l.id, met: l.met })) })');
  check(before.list.find((l) => l.id === 'first').met === true && before.list.find((l) => l.id === 'runway3').met === false, 'the later list knows which asks are already done', before.list);
  r('Asks.check(false)');
  check(j('Asks.state().later.length') === 2, 'an hourly check does not pay a put-off ask (only the night does)');
  const pays = j('Asks.check(true)');
  const after = j('({ money: game.money, later: Asks.state().later.map((l) => l.id), done: Asks.state().done.first, seen: SEEN.map((e) => ({ id: e.ask.id, later: e.later, grant: e.grant })) })');
  check(pays.length === 1 && pays[0].id === 'first' && pays[0].later === true && pays[0].grant > 0, 'at the night the met put-off ask pays its grant', pays);
  check(after.later.length === 1 && after.later[0] === 'runway3', 'it leaves the later list, the one not met stays', after.later);
  check(after.done && after.done.grant > 0 && !after.done.skipped, 'it is recorded as done with the grant', after.done);
  check(after.seen.length === 1 && after.seen[0].later === true, 'one askDone event with later: true (the news line "The owner is pleased")', after.seen);
  check(Math.round(after.money - before.money) >= pays[0].grant, 'the grant is in the money', { before: before.money, after: after.money, grant: pays[0].grant });
  check(j('Asks.check(true)').length === 0, 'it is paid once');
}

if (STATIC) { done(); }
else bots();

// ── 3. played ──
function bots() {
  const { play } = require('./bot');
  const table = [];
  for (const s of SITES) {
    const [country, site] = s.split('.');
    console.log('\n== bot on ' + s + ' (Medium, seed 1, up to ' + MONTHS + ' months)');
    play({
      country, site, seed: 1, difficulty: 'medium', profile: 'sensible', months: MONTHS, until: 6, limit: 560, json: true,
      onEnd(c2, res) {
        const jj = (x) => JSON.parse(c2.run('JSON.stringify(' + x + ')'));
        const st = jj(`(() => {
          const s = Asks.state(), out = [];
          for (const a of ASKS) {
            const d = s.done[a.id], open = s.open.find((o) => o.id === a.id), later = s.later.some((l) => l.id === a.id);
            let how = [], prog = '';
            if (open) { how = Asks.how(a); prog = Asks.progress(a, open).text; }
            else if (d && d.postponed) { how = Asks.how(a); prog = Asks.progress(a, { run: 0 }).text; }
            out.push({ id: a.id, rank: a.rank, state: d ? (d.impossible ? 'impossible' : d.failed ? 'failed' : d.postponed ? 'postponed' : d.skipped ? 'skipped' : 'done') : open ? 'open' : later ? 'later' : (!Asks.feasible(a) ? 'impossible' : game.rank < a.rank ? 'rank' : 'waiting'),
              month: d ? d.month : null, how, prog, feasible: Asks.feasible(a) });
          }
          return { rank: game.rank, month: game.month, asks: out, types: Object.keys(game.stats.types || {}), flying: Airlines.flying() };
        })()`);
        console.log('rank ' + st.rank + ' at month ' + st.month + '; aircraft types seen: ' + st.types.join(' '));
        const line = {};
        for (const a of st.asks) {
          line[a.id] = a.state;
          console.log('  ' + a.id.padEnd(14) + ('r' + a.rank).padEnd(4) + a.state.padEnd(11) + (a.month !== null ? 'month ' + a.month : '') + (a.state === 'open' || a.state === 'later' || a.state === 'postponed' ? ' ' + a.prog + (a.how.length ? ' | ' + a.how.join('. ') : '') : ''));
          if (a.state === 'failed' && a.id !== 'fire9') check(false, 'ask ' + a.id + ' failed on ' + s);   // (fire category 9 fails by design when a long-haul airline came first)
          // an open ask of the airline / aircraft kind that has nothing to wait for must be doable: it says what it lacks, or it only waits for an offer
          if (a.state === 'open' && ['a380', 'cargo', 'longhaul', 'intl'].indexOf(a.id) >= 0) check(a.how.length > 0, 'the open ask ' + a.id + ' on ' + s + ' says what it still needs', a.how);
        }
        table.push({ s, line, rank: st.rank });
      }
    });
  }
  console.log('\nask results (D done, o open, L later/put off, F failed, . not yet / waiting, x impossible here, S skipped)');
  const ids = table.length ? Object.keys(table[0].line) : [];
  const sym = { done: 'D', open: 'o', later: 'L', postponed: 'L', failed: 'F', skipped: 'S', impossible: 'x', rank: '.', waiting: '.' };
  console.log('ask'.padEnd(14) + table.map((t) => t.s.padEnd(13)).join(''));
  for (const id of ids) console.log(id.padEnd(14) + table.map((t) => (sym[t.line[id]] || '?').padEnd(13)).join(''));
  console.log('rank'.padEnd(14) + table.map((t) => String(t.rank).padEnd(13)).join(''));
  done();
}

function done() {
  if (fails.length) { console.log('\n' + fails.length + ' failed:\n  ' + fails.join('\n  ')); process.exit(1); }
  console.log('\nasks ok');
}
