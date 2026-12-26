// City Builder — plan 2 (spec/plan-2.md) tried in the bot before it is built: the rules that are not in the game yet. All its
// buildings and levels are in the game now; what is left are the fires that grow with the city. Not game code.
//
// One file, two uses:
//
//   node city-builder/tools/whatif/plan2.js                 every case below x medium x 3 seeds, up to 600 months (about 8 minutes)
//   node city-builder/tools/whatif/plan2.js --quick         2 seeds, the main cases only (about 2 minutes)
//   node city-builder/tools/whatif/plan2.js --case builder,noTowers --difficulty easy,medium,hard --seeds 5 --months 700
//   node city-builder/tools/whatif/plan2.js --timeline builder     what is bought in every ten real minutes of one city
//   node city-builder/tools/whatif/plan2.js --tune "M[5].pop = 9000; B.zoo.price = 30000"     other numbers for a run
//   node city-builder/tools/whatif/plan2.js --set HAPPY_BASE=45 --act 5    a constant of the game for a run; the seconds a build takes
//   node city-builder/tools/whatif/plan2.js --list          the cases and what each one does
//
//   node city-builder/tools/bot.js --profile careful --difficulty medium --seeds 3 --months 600 \
//        --set FIRE_SPREAD_GAP=0,FIRE_SPREAD_CHANCE=0.25 --eval @city-builder/tools/whatif/plan2.js
//                                                          the same rules under the bot's own table (the case "builder")
//
// How it works. Run by Node it is the runner: it loads tools/bot.js with this very file as its --eval and plays the
// cases in six processes. Run inside the game's context (by --eval) it is the rules: it replaces monthStep (the
// game's own steps, and a line for the runner) and the fire roll. The bot (profile careful, greedy …) builds the whole city.
//
// It stands on the game as sessions S1, R1, S2, T1, E1, H1 and S3 left it (the newcomers' flow, tight money; the region's help, close and
// open again, move, rebuild; crowded services, the levels of a building, big homes that expect more; the seven
// titles, their projects, the hall, the landmarks; the harbour, the hotels, the offices
// and the clean factory; the clinic, the hospital and the towers: the cases with a mistake, the answers to a crowd and noSave, noHall,
// oneSight, thrifty, noTowers, tall, across, stageT1, industry, offices, tourism, noEarn, noOffice are profiles of tools/bot.js now; stageT1 is its `careful`) and carries its own copy of plan 1's
// rule that is not built yet: fires that grow with the city (S5).
// The land (S3) is the game's own and played on river maps: the cases of the beach, of nature's bonus, of planted trees and
// of the kinds of map are the profiles beach, nature, inland, planter and --map of tools/bot.js. This file's own month knows
// no announced flood and grows no trees; its cases plant none.
// Not modelled, so not proven: the wishes.
// The session that builds one of these rules into the game deletes that rule here, the last one the whole file.

/* eslint-disable no-undef, no-var */
if (typeof BUILDINGS !== 'undefined') {
  // =====================================================================================================
  // the rules, run in the game's context
  // =====================================================================================================
  var NN = MAP_SIZE;
  var P2 = {
    fireBuildings: { easy: 900, medium: 500, hard: 300 }
  };

  var B = BUILDINGS;
  if (typeof console !== 'undefined' && console.__p2tune) console.__p2tune(P2, B, MILESTONES, DIFFICULTY);   // the runner's --tune
  makeLevels();

  // ---------- fires that grow with the city (plan 1, S5) ----------
  monthDisasters = function () {
    if (city.milestone < DISASTER_MILESTONE) return;
    var dif = DIFFICULTY[city.difficulty], n = 0;
    for (var i = 0; i < city.buildings.length; i++) if (canBurn(city.buildings[i])) n++;
    if (Math.random() < Math.min(0.9, n / P2.fireBuildings[city.difficulty])) startFire();
    if (!city.flood && SPRING_MONTHS.includes(cityDate().month) && Math.random() < 1 / (dif.floodYears * SPRING_MONTHS.length)) startFlood();
  };

  // ---------- the state of the what-if, kept on the city ----------
  p2Init = function () {
    var cfg = (typeof console !== 'undefined' && console.__p2cfg) || {};
    city.p2 = { cfg: cfg, log: [], debtAll: 0, titles: [0], goal: '' };
    if (typeof console !== 'undefined') console.__p2last = city.p2;
  };

  // the game's monthStep with a line for the runner
  monthStep = function () {
    if (!city.p2) p2Init();
    var p2 = city.p2, st = city.stats, i;
    run.happyDirty = true;
    refreshStats();
    var houses = city.buildings.filter(function (b) { return b.type === 'house'; });
    var pool = st.draw;
    comeHome();
    moveIn(pool);
    houses.forEach(houseMonth);
    raiseTowers();
    run.happyDirty = true;
    refreshStats();

    // money: the taxes, what the harbour and the hotels bring, the upkeep of what is open
    Object.assign(st, moneyAt(city.tax));
    city.money += st.income - st.expense;
    city.month++;
    for (i = 0; i < city.buildings.length; i++) delete city.buildings[i].cut;
    GameEvents.emit('month', { income: st.income, expense: st.expense });
    if (city.money < 0) p2.debtAll++;
    debtMonth(st.income - st.expense);

    // a title: its residents and its project
    if (titleReached()) {
      city.milestone++;
      city.titledAt[city.milestone] = p2.titles[city.milestone] = city.month;
      delete city.goal;
      GameEvents.emit('milestone', { index: city.milestone, months: city.month, record: null });
    }
    monthDisasters();
    // the project the city saves for
    var next = nextTitle(), left = next && !projectDone(next) ? projects().filter(function (p) { return !p.done; }).sort(function (a, b) { return a.cost - b.cost; }) : [];
    p2.goal = left.length ? left[0].name : '';
    refreshStats();

    // the month's line for the runner
    p2.log.push({ m: city.month, pop: st.population, money: Math.round(city.money), inc: st.income, exp: st.expense, earned: st.earnHarbour + st.earnHotels, title: city.milestone, flow: st.draw,
      away: st.turnedAway, acts: 0, buys: [], short: false, goal: p2.goal, happy: Math.round(averageHappiness()), debt: city.money < 0 ? 1 : 0, bld: city.buildings.length });
  };

} else {
  // =====================================================================================================
  // the runner (Node)
  // =====================================================================================================
  const path = require('path');
  const os = require('os');
  const { fork } = require('child_process');
  const args = process.argv.slice(2);
  const flag = (n) => args.includes(n);
  const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
  // plan 1, S5: a fire jumps only to a building that touches. --set adds to these.
  const SETS = 'FIRE_SPREAD_GAP=0,FIRE_SPREAD_CHANCE=0.25' + (opt('--set') ? ',' + opt('--set') : '');
  const ACT = +opt('--act', 3);                   // s a build (tools/bot.js counts 3)

  // a case: the bot's profile that builds the city
  const CASES = {
    builder:   { bot: 'careful', note: 'the bot\'s careful (the projects, the hall, the landmarks, every attraction, a harbour, hotels, offices, a clinic and hospitals)' },
    oneBank:   { bot: 'oneBank', note: 'builder that never crosses the river' },
    slow:      { bot: 'slow', note: 'builder on the bot that builds one home a month' },
    greedy:    { bot: 'greedy', note: 'builder on the bot that builds homes as fast as the money comes' },
    lowTax:    { bot: 'lowTax', note: 'builder at a 5 % tax' },
    highTax:   { bot: 'highTax', note: 'builder at a 14 % tax' },
    // builder without one thing of plan 2: what does ignoring it lose?
    tall:      { bot: 'tall', note: 'one bank and towers' },
    noTowers:  { bot: 'across', note: 'builder without a clinic or a hospital: no home grows into a tower' },
    spender:   { bot: 'reckless', note: 'never learns: every dollar spent at once, no look at the upkeep, nothing closed: the region has to step in' }
  };
  const MAIN = ['builder', 'oneBank', 'noTowers', 'highTax'];
  const TUNE = opt('--tune', '');

  if (flag('--worker')) {
    process.argv = [process.argv[0], path.join(__dirname, '..', 'bot.js'), '--eval', '@' + __filename, '--set', SETS];
    if (TUNE) console.__p2tune = new Function('P2', 'B', 'M', 'D', TUNE);
    const bot = require('../bot.js');
    for (const n in CASES) bot.PROFILES[CASES[n].bot].capital = true;      // every case is played on to the last title
    process.on('message', (msg) => {
      const j = msg.job, c = CASES[j.name];
      console.__p2cfg = {};
      const r = bot.playCity(c.bot, j.difficulty, j.seed, j.maxMonths, false);
      const p2 = console.__p2last;
      const log = p2.log.map((l, i) => Object.assign({}, l, { bot: r.months[i] ? r.months[i].acts : 0 }));
      process.send({ i: msg.i, result: { name: j.name, difficulty: j.difficulty, seed: j.seed, titles: p2.titles, log, rescues: r.rescues.length, debtAll: p2.debtAll,
        builtNew: {}, built: r.built, land: r.land, burnt: r.burnt, flooded: r.flooded, stalled: r.stalled, popEnd: r.popEnd } });
    });
  } else {
    const median = (list) => { const v = list.filter((x) => x !== null && x !== undefined && !Number.isNaN(x)).sort((a, b) => a - b); return v.length ? v[Math.floor((v.length - 1) / 2)] : null; };
    const km = (v) => v === null || v === undefined ? '-' : Math.abs(v) >= 10000 ? Math.round(v / 1000) + 'k' : Math.abs(v) >= 1000 ? (v / 1000).toFixed(1) + 'k' : String(Math.round(v));
    const cell = (v, w) => String(v === null || v === undefined ? '-' : v).padStart(w);
    const LAST = 5;

    function playAll(jobs, workers) {
      return new Promise((resolve, reject) => {
        const out = new Array(jobs.length);
        let next = 0, done = 0;
        for (let w = 0; w < Math.min(workers, jobs.length); w++) {
          const child = fork(__filename, ['--worker'].concat(TUNE ? ['--tune', TUNE] : [], opt('--set') ? ['--set', opt('--set')] : []));
          const give = () => { if (next < jobs.length) { const i = next++; child.send({ i, job: jobs[i] }); } else child.kill(); };
          child.on('message', (m) => { out[m.i] = m.result; if (++done === jobs.length) resolve(out); give(); });
          child.on('exit', (code) => { if (code) reject(new Error('a worker stopped with code ' + code)); });
          child.on('error', reject);
          give();
        }
      });
    }

    // one city's figures up to Metropolis (or to its end)
    function figures(r) {
      const metro = r.titles[LAST] === undefined ? null : r.titles[LAST];
      const upto = r.log.slice(0, metro === null ? r.log.length : metro);
      let play = 0, fast = 0, acts = 0, buys = 0, wait = 0, runIdle = 0, idle = 0, lastShort = 0;
      const secs = [];
      let all = 0;
      const minAt = r.log.map((l) => (all += Math.max(10, (l.acts + l.bot) * ACT)) / 60);
      const cap = r.titles[LAST + 1] === undefined ? null : r.titles[LAST + 1];
      for (const l of upto) {
        const a = l.acts + l.bot;
        play += Math.max(10, a * ACT); fast += 2.5 + a * ACT; acts += a; buys += l.buys.length;
        secs.push(play);
        if (a) runIdle = 0; else { runIdle++; idle++; wait = Math.max(wait, runIdle); }
        if (l.short) lastShort = l.m;
      }
      const at = (t) => (r.titles[t] === undefined ? null : r.log[r.titles[t] - 1]);
      const m = at(LAST);
      // months of the monthly balance in hand at each title: does the money pile up?
      const pile = [1, 2, 3, 4, 5].map((t) => { const l = at(t); return l && l.inc - l.exp > 0 ? l.money / (l.inc - l.exp) : null; });
      const kinds = new Set();
      for (const l of upto) for (const b of l.buys) kinds.add(b[0]);
      const end = r.log[r.log.length - 1];
      return { metro, titles: r.titles, play: metro === null ? null : play / 60, fast: metro === null ? null : fast / 60, acts, buys, kinds: kinds.size, wait, idle: upto.length ? idle / upto.length : 0, lastShort,
        moneyM: m ? m.money : null, netM: m ? m.inc - m.exp : null, upShare: m ? m.exp / m.inc : null, earnedShare: m ? m.earned / m.inc : null, pile, rescues: r.rescues, debt: r.debtAll,
        pop: end.pop, bld: end.bld, land: r.land, secs, minAt, cap, capMin: cap === null ? null : minAt[cap - 1], firstMin: r.titles[1] === undefined ? null : minAt[r.titles[1] - 1] };
    }

    function table(results, names, difficulties) {
      console.log('case       level   Vil Town City  Big Metro  n/N  min ▶/⏸   Cap  n min  acts  buys kinds  wait idle%  $last    $@M   $/mo  upk% earn%  pile (months)  resc debt   pop  bld land%');
      const base = {};
      for (const n of names) {
        for (const d of difficulties) {
          const rs = results.filter((r) => r.name === n && r.difficulty === d);
          if (!rs.length) continue;
          const fs = rs.map(figures), reached = fs.filter((f) => f.metro !== null);
          const t = (i) => median(fs.map((f) => (f.titles[i] === undefined ? null : f.titles[i])));
          const md = (k) => median(reached.map((f) => f[k]));
          const metro = reached.length * 2 > fs.length ? md('metro') : null;
          if (n === 'builder') base[d] = metro;
          const late = base[d] && metro && n !== 'builder' ? '  ' + (metro >= base[d] ? '+' : '') + Math.round((metro / base[d] - 1) * 100) + '%' : '';
          const pile = [0, 1, 2, 3, 4].map((i) => { const v = median(fs.map((f) => f.pile[i])); return v === null ? '-' : v.toFixed(0); }).join('/');
          console.log(n.padEnd(10) + ' ' + d.padEnd(6) + cell(t(1), 5) + cell(t(2), 5) + cell(t(3), 5) + cell(t(4), 5) + cell(metro, 6) + cell(reached.length + '/' + fs.length, 5) +
            cell(metro === null ? '-' : Math.round(md('play')) + '/' + Math.round(md('fast')), 9) +
            cell(median(fs.map((f) => f.cap)), 6) + cell(fs.filter((f) => f.cap !== null).length, 3) + cell(median(fs.map((f) => f.capMin)) === null ? '-' : Math.round(median(fs.map((f) => f.capMin))), 4) + cell(median(fs.map((f) => f.acts)), 6) + cell(median(fs.map((f) => f.buys)), 6) + cell(median(fs.map((f) => f.kinds)), 6) +
            cell(median(fs.map((f) => f.wait)), 6) + cell(Math.round(median(fs.map((f) => f.idle)) * 100), 6) + cell(median(fs.map((f) => f.lastShort)), 7) + cell(km(md('moneyM')), 7) + cell(km(md('netM')), 7) +
            cell(metro === null ? '-' : Math.round(md('upShare') * 100), 6) + cell(metro === null ? '-' : Math.round(md('earnedShare') * 100), 6) + cell(pile, 15) +
            cell(Math.max(...fs.map((f) => f.rescues)), 6) + cell(median(fs.map((f) => f.debt)), 5) +
            cell(median(fs.map((f) => f.pop)), 6) + cell(median(fs.map((f) => f.bld)), 5) + cell(Math.round(median(fs.map((f) => f.land)) * 100), 6) + late);
        }
      }
      console.log('\nCap, n, min: the month of the last title, Capital, the cities that reached it, and its real minutes at ▶. The other figures are counted up to Metropolis.');
      console.log('min ▶/⏸: real minutes to Metropolis at ▶ (a month is 10 s, or its builds at ' + ACT + ' s each when they take longer) / building under ⏸ and the months at ▶▶▶.');
      console.log('acts: the builds of the bot; wait: the longest run of months with nothing built or bought;');
      console.log('$last: the last month something wanted was too dear; upk%: upkeep / income at Metropolis; earn%: harbours and hotels / income;');
      console.log('pile: the money in hand in months of the balance at Village/Town/City/Big City/Metropolis; resc: the most rescues in one city; debt: months in debt; the last figure: Metropolis against builder.');
    }

    // what one city buys in every ten real minutes of play at ▶
    function timeline(r) {
      const f = figures(r), win = 600, names = ['Hamlet', 'Village', 'Town', 'City', 'Big City', 'Metropolis', 'Capital'];
      console.log(`\n${r.name}, ${r.difficulty}, seed ${r.seed}: Metropolis in month ${f.metro}, ${f.play ? f.play.toFixed(0) : '-'} real minutes; Capital in month ${f.cap}, ${f.capMin ? f.capMin.toFixed(0) : '-'} minutes. Titles in months ${r.titles.slice(1).join(', ')}.`);
      console.log('minutes   months  title                    residents    balance a month  in hand builds buys idle  the dearest buy = months of the balance    saving for');
      const n = f.cap || f.metro || r.log.length, secs = f.minAt.map((v) => v * 60);
      for (let w = 0; w * win < secs[n - 1]; w++) {
        const idxs = [];
        for (let i = 0; i < n; i++) if (secs[i] > w * win && secs[i] <= (w + 1) * win) idxs.push(i);
        if (!idxs.length) continue;
        const a = r.log[idxs[0]], b = r.log[idxs[idxs.length - 1]];
        const got = {}, goals = new Set();
        let dear = null, acts = 0, buys = 0, idle = 0;
        for (const i of idxs) {
          const l = r.log[i];
          acts += l.acts + l.bot; buys += l.buys.length; if (!(l.acts + l.bot)) idle++;
          if (l.goal) goals.add(l.goal);
          for (const [name, price] of l.buys) {
            const key = name;
            got[key] = got[key] || { n: 0, sum: 0 }; got[key].n++; got[key].sum += price;
            if (!dear || price > dear.price) dear = { name, price, months: price / Math.max(1, l.inc - l.exp) };
          }
        }
        console.log(cell(w * 10 + '-' + (w + 1) * 10, 7) + cell(a.m + '-' + b.m, 9) + '  ' + (names[a.title] + (b.title !== a.title ? ' > ' + names[b.title] : '')).padEnd(22) + cell(a.pop + ' > ' + b.pop, 13) +
          cell('$' + km(a.inc - a.exp) + ' > $' + km(b.inc - b.exp), 18) + cell('$' + km(b.money), 8) + cell(acts, 7) + cell(buys, 5) + cell(idle, 5) + '  ' +
          (dear ? `${dear.name} $${km(dear.price)} = ${dear.months.toFixed(1)}` : '-').padEnd(42) + [...goals].join(', '));
        console.log('          ' + Object.keys(got).sort((x, y) => got[y].sum - got[x].sum).map((k) => `${k}${got[k].n > 1 ? ' x' + got[k].n : ''} $${km(got[k].sum)}`).join(', '));
      }
    }

    (async () => {
      if (flag('--list')) { for (const n in CASES) console.log(n.padEnd(10) + '[' + CASES[n].bot + '] ' + CASES[n].note); return; }
      const quick = flag('--quick');
      const names = (opt('--case') || opt('--timeline') || (quick ? MAIN.join(',') : Object.keys(CASES).join(','))).split(',');
      for (const n of names) if (!CASES[n]) { console.error('no case "' + n + '" (see --list)'); process.exit(2); }
      const seeds = opt('--seed') ? [+opt('--seed')] : Array.from({ length: +opt('--seeds', quick ? 2 : 3) }, (_, i) => i + 1);
      const difficulties = (opt('--difficulty', 'medium')).split(',');
      const maxMonths = +opt('--months', 600);
      const jobs = [];
      for (const n of names) for (const d of difficulties) for (const s of seeds) jobs.push({ name: n, difficulty: d, seed: s, maxMonths });
      const t0 = Date.now();
      const results = await playAll(jobs, +opt('--jobs', Math.max(1, Math.min(6, os.availableParallelism() - 1))));
      console.log(`City Builder, plan 2 as a what-if: ${names.length} cases x ${difficulties.length} levels x ${seeds.length} seeds, up to ${maxMonths} months${TUNE ? '; tuned: ' + TUNE : ''}${opt('--set') ? '; set: ' + opt('--set') : ''}`);
      table(results, names, difficulties);
      if (opt('--timeline')) for (const n of names) {
        const rs = results.filter((r) => r.name === n && r.difficulty === difficulties[0]).sort((a, b) => (a.titles[LAST] || 1e9) - (b.titles[LAST] || 1e9));
        timeline(rs[Math.floor((rs.length - 1) / 2)]);
      }
      if (opt('--json')) require('fs').writeFileSync(opt('--json'), JSON.stringify(results));
      console.log(`\n${jobs.length} cities in ${((Date.now() - t0) / 1000).toFixed(0)} s.`);
    })().catch((e) => { console.error(e); process.exit(1); });
  }
}
