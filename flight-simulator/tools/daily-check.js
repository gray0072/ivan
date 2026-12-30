#!/usr/bin/env node
'use strict';

// The mail of the day and the choice of letters, without a page: the same letters on every try, whatever the pilot did before
// and whatever the plane has bought; another route another day; two different airfields and letters to choose from; the stamp
// once a day and only for enough letters; a damaged save is mended; every stamp's picture exists and neighbours differ.
//   node flight-simulator/tools/daily-check.js
// Exits 1 on a failure.
const { load } = require('./sim-load.js');
const { run } = load();
let bad = 0;
const ok = (what, good, more) => { if (!good) { bad++; console.log('FAIL ' + what + (more === undefined ? '' : ': ' + more)); } };

run(`var offers = [];
GameEvents.on('letterChoice', (e) => { offers.push(e.list.map((o) => o.letter.id + '>' + o.to).join('|')); });
// a run without flying: the landing is said to be done, the pilot takes the letter number pick
function fakeRun(day, pick, legs, grade, difficulty) {
  offers = [];
  Endless.start(difficulty || 'medium', undefined, day);
  offers.push(G.s.letter.id + '>' + G.s.to);
  const old = Steps.land.update;
  for (let i = 0; i < legs; i++) {
    Steps.land.update = () => true; P.state = 'fly'; P.grade = grade; Endless.update(1 / 30);
    Steps.land.update = old;
    G.mode = 'play';
    const wait = Endless.choose; for (let k = 0; k < 90 && G.s.wait > 0; k++) { if (G.s.wait <= 1 / 30) G.mode = 'choose'; Endless.update(1 / 30); }
    G.mode = 'play'; Endless.choose(typeof pick === 'function' ? pick(i) : pick);
  }
  return offers.slice();
}
function stop() { G.s.clock = 0.001; P.state = 'fly'; Endless.update(1 / 30); }
var last = null; GameEvents.on('endlessDone', (e) => { last = e; }); 1`);

const A = JSON.parse(run(`JSON.stringify(fakeRun('2027-01-05', 0, 6, 'good'))`)), B = JSON.parse(run(`JSON.stringify(fakeRun('2027-01-05', 0, 6, 'bumpy', 'hard'))`));
ok('the same day, the same letters', A.length === 7 && A.join() === B.join(), A.join(' ') + ' / ' + B.join(' '));
run(`Progress.data.upgrades = { engine: 3, boost: 3, gun: 3, body: 3 }; 1`);
const plane = JSON.parse(run(`JSON.stringify((fakeRun('2027-01-05', 0, 1, 'good'), [P.engine, P.boostTank, P.gunRate, P.gunDmg, P.aim, P.hpMax === G.D.hp]))`));
ok('the plane of the day is as from the factory', plane.join() === '1,1,1,1,1,true', plane.join());
const C = JSON.parse(run(`JSON.stringify(fakeRun('2027-01-06', 0, 6, 'good'))`));
ok('another day, other letters', A.join() !== C.join());
for (let d = 1; d <= 28; d++) for (const pick of [0, 1]) {
  const list = JSON.parse(run(`JSON.stringify(fakeRun('2027-02-${String(d).padStart(2, '0')}', ${pick}, 7, 'good'))`));
  for (const o of list.slice(1)) { const [a, b] = o.split('|').map((x) => x.split('>')); ok('two different letters to two airfields', a[0] !== b[0] && a[1] !== b[1], o); }
}

run(`Progress.data.daily = undefined; 1`);
const end = (legs) => JSON.parse(run(`JSON.stringify((fakeRun('2027-01-05', 0, ${legs}, 'good'), stop(), { stamp: last.stamp, legs: last.legs, day: last.day, has: Daily.has('2027-01-05'), record: last.record, best: last.best, coins: last.coins }))`));
const need = run('DAILY.letters'), few = end(need - 1), enough = end(need), more = end(need + 2);
ok('too few letters, no stamp', !few.stamp && !few.has && few.legs === need - 1, JSON.stringify(few));
ok('the stamp', enough.stamp && enough.has && enough.record, JSON.stringify(enough));
ok('one stamp a day', !more.stamp && more.has && more.record && run('Daily.stamps().length') === 1, JSON.stringify(more));
ok('the endless record is another one', !(+run(`(Progress.data.records.endless || {}).medium`) > 0));
run(`GameEvents.on('stepStart', () => { G.cheated = !!this.cheatNow; }); this.cheatNow = true; fakeRun('2027-01-07', 0, ${need}, 'good'); stop(); this.cheatNow = G.cheated = false; 1`);
ok('a cheated run has no stamp', !run(`Daily.has('2027-01-07')`));

// the stamp comes with the landing, not with the end of the run; who goes home is paid once
const early = JSON.parse(run(`JSON.stringify((() => { let got = 0; GameEvents.on('dayStamp', () => { got++; }); const c0 = Progress.data.coins; fakeRun('2027-01-09', 0, ${need}, 'good'); const o = { got, has: Daily.has('2027-01-09'), coins: Progress.data.coins - c0 }; last = null; o.paid = Endless.finish(); o.again = Endless.finish(); o.legs = last.legs; o.stamp = last.stamp; o.sum = last.coins; o.all = Progress.data.coins - c0; return o; })())`));
ok('the stamp at the landing', early.got === 1 && early.has && early.coins === run('DAILY.coins'), JSON.stringify(early));
ok('going home pays once', early.paid && !early.again && early.legs === need && early.stamp && early.sum === early.all && early.sum > early.coins, JSON.stringify(early));
ok('no letter, no sheet', run(`(fakeRun('2027-01-10', 0, 0, 'good'), Endless.finish())`) === false);

for (const broken of ['null', '7', '"x"', '[]', '{ stamps: 5, best: [] }', '{ stamps: ["x", null, "2027-01-05", "2027-01-05"], best: { "2027-01-05": 3 } }']) {
  let r; try { r = run(`Progress.data.daily = ${broken}; Daily.stamp('2027-01-08', 9); Daily.done('2027-01-08', 'easy', 100); Daily.best('2027-01-08', 'easy') + ':' + Daily.stamps().length`); } catch (e) { r = String(e); }
  ok('a damaged save ' + broken, r === '100:' + (broken.includes('2027') ? 2 : 1), r);
}

const looks = JSON.parse(run(`JSON.stringify(Array.from({ length: 60 }, (_, i) => Daily.look(Daily.today(new Date(2027, 0, 1 + i)))))`)), kinds = new Set(looks.map((l) => l.motif + ':' + l.colour));
ok('sixty days, sixty stamps', kinds.size === 60, kinds.size);
const art = require('fs').readFileSync(require('path').join(__dirname, '..', 'ui', 'art.js'), 'utf8'), stamps = /const STAMPS = \[([\s\S]*?)\n  \];/.exec(art), letters = /const LETTER = \{([\s\S]*?)\n  \};/.exec(art);
ok('the motifs drawn', (stamps[1].match(/^ {4}'/gm) || []).length === run('DAILY.motifs'));
for (const id of JSON.parse(run('JSON.stringify(LETTERS.map((l) => l.id))'))) ok('the picture of ' + id, new RegExp('^ {4}' + id + ':', 'm').test(letters[1]));
console.log(bad ? `FAIL: ${bad} problems` : 'daily: ok');
process.exit(bad ? 1 : 0);
