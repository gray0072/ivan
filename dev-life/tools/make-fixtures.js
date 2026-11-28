#!/usr/bin/env node
'use strict';

// Dev Life — tools/make-fixtures.js: writes tools/fixtures/*.js from a bot life instead of by hand, keeping their names
// and moments (spec/plan.md › Rules 5, spec/contracts.md › Fixtures). One headless life (the Balanced policy of
// tools/life-bot.js: the Balanced preset, a web → backend → databases plan, a summer job and the best internship as a
// student, the autopilot answering the cards and finding the job) runs from 1 September 2010 to each fixture's moment;
// the state there becomes the fixture. The parts of the life whose sims are still stubs in this build (no functions
// in sim/people.js, home.js, goals.js) or that the bot does not play yet (it buys no PC: the life still has only its
// first machine) are kept from the fixture on disk — the partner and the kids, the home and the money, the machines
// and the desk, the goals, the hero's look — so the screens keep what they draw; once a sim exists and the bot uses
// it, its part comes from the life too. The card open at the moment is answered first.
// It prints each fixture side by side with the one on disk (the date, the job and salary, the money, the top skills,
// the meters), writes the new files and runs tools/fixtures-check.js on them; when the check fails, the old files are
// put back and it exits 1. Owner: session 3 · track A (career sim).
// Usage: node dev-life/tools/make-fixtures.js [--dry] [--seed 1] [--only flat-2016]
//   --dry   compare only, write nothing

const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const { load, root } = require('./sim-files');

const MOMENTS = [
  { name: 'dorm-2010',   at: [2010, 10, 13, 21], frac: 0.5,  title: 'the dorm in 2010' },
  { name: 'flat-2016',   at: [2016, 3, 14, 21],  frac: 0.67, title: 'a flat in 2016' },
  { name: 'family-2025', at: [2025, 6, 18, 19],  frac: 0.2,  title: 'a family in 2025' },
  { name: 'house-2038',  at: [2038, 10, 2, 10],  frac: 0.4,  title: 'a house in 2038' }
];
// the state's areas, the sim/ module that makes each and when the life's own part is not used yet: from the fixture on
// disk while the module is a stub or the test holds (the money follows the home: without homes, rents and a mortgage
// a life's money only piles up)
const STUB_AREAS = [['People', ['people'], null], ['Home', ['home', 'money'], null],
  ['Computer', ['computer', 'desk'], 'S.computer.machines.length <= 1'], ['Goals', ['goals'], null]];

const SETUP = "S.autopilot.on = true; Routine.preset('balanced'); S.routine.choices.uniShare = 0.6; S.routine.choices.learn = 'web';" +
  " S.learn.queue = [{ skill: 'web', target: 4, method: 'free' }, { skill: 'backend', target: 4, method: 'free' }, { skill: 'db', target: 3, method: 'free' }];";
const STUDENT = "if (S.uni.status === 'studying') { const it = University.internship();" +
  " if (it && !it.taken && !it.result && it.offers.length) University.takeInternship(it.offers[0].id);" +
  " if (Cal.at(S.hour).m === 5 && !S.uni.job && !(it && it.taken && !it.result)) University.takeJob('cafe', 'summer'); }";
const ANSWER = `(function () {
  const inst = S.events.open, c = Events.card(inst.id);
  const ok = (ch) => !ch.needs || Events.test(ch.needs);
  const ch = (c.choices || []).find((x) => x.auto && ok(x)) || (c.choices || []).find(ok);
  if (!ch || !Events.choose(inst.iid, ch.id, false)) S.events.open = null;
})()`;

function args() {
  const a = process.argv.slice(2);
  const get = (k, d) => { const i = a.indexOf('--' + k); return i >= 0 && a[i + 1] !== undefined ? a[i + 1] : d; };
  return { dry: a.includes('--dry'), seed: +get('seed', 1), only: get('only', null) };
}

// the life's state at each moment (one life, stepped forward)
function generate(o) {
  const ctx = load({ storage: true });
  ctx.run('Bus.clear(); S = State.newLife({ seed: ' + o.seed + " }); Bus.emit('lifeStart', { hour: S.hour }); Clock.ensure();");
  ctx.run(SETUP);
  const out = {};
  for (const m of MOMENTS) {
    const target = ctx.run('Cal.hourOf(' + m.at.join(', ') + ')');
    for (let guard = 0; ctx.run('S.hour') < target || ctx.run('!!S.events.open'); guard++) {
      if (guard > 200000) throw new Error('the life does not move toward ' + m.name);
      if (ctx.run('!!S.events.open')) { ctx.run(ANSWER); continue; }
      ctx.run('Clock.advance(' + Math.min(24 * 7, target - ctx.run('S.hour')) + ')');
      ctx.run(STUDENT);
    }
    ctx.run('S.frac = ' + m.frac);
    const keep = STUB_AREAS.filter(([mod, , test]) => ctx.run('Object.keys(' + mod + ').length === 0') || (test && ctx.run(test)));
    out[m.name] = { json: ctx.run('JSON.stringify(S)'), keep: keep.map(([mod, keys]) => ({ mod, keys })) };
  }
  return { states: out };
}

const n = (x) => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
function line(s, ctx) {
  ctx.run('S = ' + JSON.stringify(s));
  const job = s.job ? s.job.title + ' at ' + s.job.company + ' (' + s.job.kind + ') ' + n(s.job.salary) : 'student ' + s.uni.status;
  const skills = Object.entries(s.skills).filter(([, v]) => v.lvl > 0).sort((a, b) => b[1].lvl - a[1].lvl).slice(0, 5).map(([k, v]) => k + ' ' + v.lvl).join(', ');
  const m = s.meters;
  return ctx.run('fmtDate(S.hour) + " " + fmtTime(S.hour, S.frac)') + ' · ch ' + s.chapter + ' · ' + s.now.act + ' · ' + job + ' · cash ' + n(s.money.cash) +
    ' · worth ' + n(ctx.run('Money.worth()')) + ' · ' + skills + ' · E' + Math.round(m.energy) + ' R' + Math.round(m.rest) + ' M' + Math.round(m.mood) + ' C' + Math.round(m.calm) +
    ' · rep ' + Math.round(s.career.reputation);
}

function source(m, gen, hand, seed) {
  const s = JSON.parse(gen.json);
  const stubs = gen.keep;
  const from = [];
  if (hand) {
    for (const st of stubs) for (const k of st.keys) { s[k] = hand[k]; from.push(k); }
    s.hero.look = hand.hero.look;
    s.hero.name = hand.hero.name;
    s.hero.glasses = hand.hero.glasses;
    s.flags = Object.assign({}, hand.flags, s.flags);
    if (s.people.partner && (s.meters.love === null || s.meters.love === undefined)) s.meters.love = hand.meters.love === null ? 60 : hand.meters.love;
    if (!s.people.partner) s.meters.love = null;
  }
  // the ids kept from the fixture on disk (machines m2, orders, boxes) must stay below the next id the life hands out
  let top = 0;
  for (const m of JSON.stringify(s).matchAll(/"(?:id|iid|main|machine)":"[a-z]+(\d+)"/g)) top = Math.max(top, +m[1]);
  if (!(s.nextId > top)) s.nextId = top + 1;
  const keys = Object.keys(s);
  const body = keys.map((k) => '  s.' + k + ' = ' + JSON.stringify(s[k]) + ';').join('\n');
  return "'use strict';\n\n" +
    '// Dev Life — fixture: ' + m.title + ' (spec/contracts.md › Fixtures). GENERATED by tools/make-fixtures.js from a bot life\n' +
    '// (seed ' + seed + ', the Balanced policy) at ' + m.at.slice(0, 3).join('-') + ' ' + m.at[3] + ':00' +
    (from.length ? ';\n// kept from the fixture before while the bot does not play them: ' + from.join(', ') : '') + '.\n' +
    '// Do not edit by hand: run `node dev-life/tools/make-fixtures.js` again. A function, so every call gives a fresh copy:\n' +
    "//   Node:    const ctx = require('../sim-files').load({ fixtures: true }); ctx.run(\"S = FIXTURES['" + m.name + "']()\")\n" +
    "//   browser: a tools/cdp.js steps file: await ev(fs.readFileSync('dev-life/tools/fixtures/" + m.name + ".js', 'utf8'));\n" +
    "//            await ev(\"S = FIXTURES['" + m.name + "'](); Scene.frame(S, 0)\")\n\n" +
    "(globalThis.FIXTURES = globalThis.FIXTURES || {})['" + m.name + "'] = function () {\n" +
    '  const s = State.newLife({ seed: ' + seed + ' });\n' + body + '\n  return s;\n};\n';
}

function main() {
  const o = args();
  try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch (e) { /* not allowed here */ }
  const t0 = Date.now();
  const g = generate(o);
  const hand = load({ fixtures: true, texts: true, storage: true });
  const fresh = load({ texts: true, storage: true });
  const dir = path.join(root, 'tools/fixtures');
  const old = {}, next = {};
  console.log('one life, seed ' + o.seed + ', ' + (Date.now() - t0) + ' ms');
  for (const m of MOMENTS) {
    if (o.only && o.only !== m.name) continue;
    const file = path.join(dir, m.name + '.js');
    old[m.name] = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
    const h = old[m.name] ? hand.run("FIXTURES['" + m.name + "']()") : null;
    next[m.name] = source(m, g.states[m.name], h, o.seed);
    console.log(m.name + ' (kept: ' + (g.states[m.name].keep.map((x) => x.keys.join(', ')).join(', ') || 'nothing') + ')');
    if (h) console.log('  on disk:   ' + line(h, fresh));
    fresh.run(next[m.name]);
    console.log('  generated: ' + line(fresh.run("FIXTURES['" + m.name + "']()"), fresh));
  }
  if (o.dry) { console.log('--dry: nothing written'); return; }
  for (const k of Object.keys(next)) fs.writeFileSync(path.join(dir, k + '.js'), next[k]);
  const r = cp.spawnSync(process.execPath, [path.join(__dirname, 'fixtures-check.js')], { encoding: 'utf8' });
  process.stdout.write(r.stdout.split('\n').filter((l) => /FAIL|fixtures,/.test(l)).join('\n') + '\n');
  if (r.status !== 0) {
    for (const k of Object.keys(old)) if (old[k] !== null) fs.writeFileSync(path.join(dir, k + '.js'), old[k]);
    console.log('fixtures-check failed: the old fixtures are back');
    process.exit(1);
  }
  console.log('written: ' + Object.keys(next).join(', '));
}

main();
