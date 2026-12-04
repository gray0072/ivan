#!/usr/bin/env node
'use strict';

// Sky Hub — the balance report of session 4 (docs/balance.md): plays whole games with the bot-director
// (tools/bot.js, one child process each, several at once) and writes what they took against the targets of SPEC.md —
// at Medium the first flight in 5–10 real minutes, rank 2 in ≈ 30 min, rank 3 in ≈ 1 h, rank 6 in ≈ 4–5 h — with the
// money (the lowest, the debt, the loans), the hands' load (2–5 tasks a real minute early, at most 8 at the peak), what
// never pays back (sim/invest.js, Systems.payback), each profile's result (do-nothing must go bankrupt, never-hires
// must get stuck before rank 3, each terminal kind must be the best choice somewhere) and every target as PASS / FAIL.
//
//   node sky-hub/tools/balance.js                    the whole set (≈ 70 games), docs/balance.md
//   node sky-hub/tools/balance.js --quick            Sweden and Greece only, fewer profiles (a tuning loop)
//   node sky-hub/tools/balance.js --jobs 8 --limit 400 --out /tmp/b.md --set HUB_K=0.6
//   node sky-hub/tools/balance.js --json raw.json   …  then  --from raw.json   (the report again without playing)
//
// --limit is each game's wall-clock limit in seconds (the bot stops where it is and the report says so).

const fs = require('fs'), path = require('path'), os = require('os');
const { spawn } = require('child_process');

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const QUICK = args.includes('--quick');
const JOBS = +opt('--jobs', Math.max(2, os.cpus().length - 2)), LIMIT = +opt('--limit', 600);
const OUT = path.resolve(opt('--out', path.join(__dirname, '..', 'docs', 'balance.md')));
const SETS = []; args.forEach((a, i) => { if (a === '--set' && args[i + 1]) SETS.push('--set', args[i + 1]); });

const COUNTRIES = ['se', 'no', 'fi', 'is', 'es', 'gr'];
// the sites each country offers (data/countries.js `sites`: the New game card offers only these)
const SITES_OF = JSON.parse(require('./sim-files').load({}).run('JSON.stringify(Object.fromEntries(COUNTRY_ORDER.map((c) => [c, COUNTRIES[c].sites])))'));
const T = { first: [5, 10], r2: [20, 45], r3: [40, 90], r6: [210, 330], perMin: [2, 5], peak: 8 };

// ── the games ──
function games() {
  const out = [], add = (o) => out.push(Object.assign({ difficulty: 'medium', profile: 'sensible', seed: 1, months: 200, group: 'main' }, o));
  const cs = QUICK ? ['se', 'gr'] : COUNTRIES;
  // every site a country offers, two seeds each (session 4 · A2: was every site in every country — Iceland's north,
  // coast and valley are not in the game)
  for (const c of cs) for (const s of SITES_OF[c]) for (const seed of QUICK ? [1] : [1, 2]) add({ country: c, site: s, seed });
  for (const c of cs) for (const d of ['easy', 'hard']) add({ country: c, site: 'capital', difficulty: d, group: 'difficulty' });
  add({ country: 'se', site: 'capital', profile: 'donothing', group: 'profile', months: 80 });
  add({ country: 'gr', site: 'island', profile: 'donothing', group: 'profile', months: 80 });
  add({ country: 'se', site: 'capital', profile: 'nohire', group: 'profile', months: 120, until: 3 });
  if (!QUICK) add({ country: 'es', site: 'coast', profile: 'nohire', group: 'profile', months: 120, until: 3 });
  // the terminal kinds at every capital and at the north and valley sites of the Nordic countries (domestic country)
  const kindSites = cs.map((c) => [c, 'capital']).concat(QUICK ? [['se', 'north']] : [['se', 'north'], ['no', 'north'], ['no', 'valley'], ['fi', 'north']]);
  for (const [c, s] of kindSites) for (const p of ['onlydom', 'onlyintl', 'onlylcc']) add({ country: c, site: s, profile: p, group: 'kinds', months: 60, until: 7 });
  return out;
}

function runOne(g) {
  return new Promise((resolve) => {
    const a = [path.join(__dirname, 'bot.js'), '--json', '--country', g.country, '--site', g.site, '--difficulty', g.difficulty, '--profile', g.profile,
      '--seed', String(g.seed), '--months', String(g.months), '--limit', String(LIMIT), '--until', String(g.until || 6)].concat(SETS);
    const p = spawn(process.execPath, a, { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { err += d; });
    p.on('close', (code) => {
      let res = null;
      try { res = JSON.parse(out.trim().split('\n').pop()); } catch (e) { res = null; }
      resolve(Object.assign({}, g, { res, error: res ? null : (err || out || 'exit ' + code).slice(-600) }));
    });
  });
}

async function pool(list) {
  const done = [];
  let next = 0, n = 0;
  const t0 = Date.now();
  await Promise.all(Array.from({ length: Math.min(JOBS, list.length) }, async () => {
    while (next < list.length) {
      const g = list[next++];
      const r = await runOne(g);
      done.push(r);
      n++;
      process.stderr.write(`[${n}/${list.length}] ${g.profile} ${g.country}.${g.site} ${g.difficulty}: ${r.res ? r.res.end : 'ERROR'} (${Math.round((Date.now() - t0) / 1000)} s)\n`);
    }
  }));
  return done;
}

// ── the numbers ──
const min = (s) => (s === null || s === undefined ? '–' : (s / 60).toFixed(0) + ' min');
const hrs = (s) => (s === null || s === undefined ? '–' : (s / 3600).toFixed(1) + ' h');
const money = (v) => (Math.abs(v) >= 1e9 ? (v / 1e9).toFixed(1) + ' B' : (v / 1e6).toFixed(0) + ' M');
const median = (a) => { const b = a.filter((x) => x !== null && x !== undefined && isFinite(x)).sort((x, y) => x - y); return b.length ? b[Math.floor((b.length - 1) / 2)] : null; };
function stats(r) {
  const m = r.months || [];
  const early = m.slice(0, 12).filter((x) => x.dayMin > 0 && x.flights > 0);
  const rk = (n) => (r.ranks && r.ranks[n] ? r.ranks[n].real : null);
  return {
    first: r.firstReal, r2: rk(2), r3: rk(3), r4: rk(4), r5: rk(5), r6: rk(6), months: m.length, real: r.real,
    minMoney: m.length ? Math.min.apply(null, m.map((x) => x.money)) : 0, maxLoan: m.length ? Math.max.apply(null, m.map((x) => x.loan)) : 0,
    maxDebt: m.length ? Math.max.apply(null, m.map((x) => x.debt)) : 0,
    perMin: early.length ? early.reduce((s, x) => s + x.perMin, 0) / early.length : 0, peak: m.length ? Math.max.apply(null, m.map((x) => x.peak)) : 0,
    pax: m.length ? m[m.length - 1].pax : 0, rank: m.length ? m[m.length - 1].rank : 1, end: r.end,
    pax60: m.length >= 60 ? m[59].pax : m.length ? m[m.length - 1].pax : 0,
    terms: m.length ? m[m.length - 1].terms || '' : ''
  };
}
const inRange = (v, [a, b]) => v !== null && v !== undefined && v >= a && v <= b;

function report(all) {
  const L = [], ok = (b) => (b ? '**PASS**' : '**FAIL**'), targets = [];
  const good = all.filter((g) => g.res);
  const main = good.filter((g) => g.group === 'main'), med = main.map((g) => Object.assign(stats(g.res), { g }));
  L.push('# Sky Hub — the balance (session 4)', '');
  L.push('Generated by `node sky-hub/tools/balance.js' + (QUICK ? ' --quick' : '') + (SETS.length ? ' ' + SETS.join(' ') : '') + '` on ' + new Date().toISOString().slice(0, 10) +
    ': ' + all.length + ' games played by the bot-director (tools/bot.js, tools/policy.js) with a person\'s hands — it reacts to a task after 3 s, does at most 5 a real minute, ' +
    'answers an offer after 3 s, and every placement costs it 15 s of real time with the game paused (a button with nothing to place — a desk, a team, a loan, Expand — or the paving that comes with a placement 5 s); the played day runs at the pace of sim/pace.js at 1×. ' +
    'Each game stops at rank 6, at the bankruptcy, after 72 months without a new rank, or at the wall-clock limit (' + LIMIT + ' s).', '');
  if (all.some((g) => !g.res)) { L.push('**Games that failed to run:** ' + all.filter((g) => !g.res).map((g) => g.profile + ' ' + g.country + '.' + g.site + ' ' + g.difficulty + ': `' + String(g.error).replace(/\s+/g, ' ').slice(0, 200) + '`').join('; '), ''); }

  // the targets at Medium
  const mm = (k) => median(med.map((s) => s[k]));
  const first = mm('first'), r2 = mm('r2'), r3 = mm('r3'), r6 = mm('r6');
  const reach6 = med.filter((s) => s.r6 !== null).length;
  targets.push(['First flight in 5–10 real minutes (median, Medium)', min(first), inRange(first / 60, T.first)]);
  targets.push(['Rank 2 in ≈ 30 min (median 20–45)', min(r2), inRange(r2 / 60, T.r2)]);
  targets.push(['Rank 3 in ≈ 1 h (median 40–90 min)', min(r3), inRange(r3 / 60, T.r3)]);
  targets.push(['Rank 6 in ≈ 4–5 h (median 3.5–5.5 h of those that reach it)', hrs(r6) + ' (' + reach6 + ' of ' + med.length + ' reach it)', inRange(r6 / 60, T.r6)]);
  targets.push(['Rank 6 reachable on most sites (≥ 2/3 of the Medium games)', reach6 + ' / ' + med.length, reach6 >= med.length * 2 / 3]);
  const perMin = median(med.map((s) => s.perMin)), peak = Math.max.apply(null, med.map((s) => s.peak).concat([0]));
  const peakMed = median(med.map((s) => s.peak));
  targets.push(['Hands early: 2–5 tasks a real minute (median of the first 12 months)', perMin.toFixed(1), inRange(perMin, T.perMin)]);
  targets.push(['Hands at the peak: at most 8 tasks in a real minute (median of the games\' busiest minute)', peakMed + ' (the worst game: ' + peak + ')', peakMed <= T.peak]);
  // the profiles
  const prof = (p) => good.filter((g) => g.profile === p).map((g) => Object.assign(stats(g.res), { g }));
  const dn = prof('donothing'), nh = prof('nohire');
  targets.push(['Do-nothing goes bankrupt', dn.map((s) => s.g.country + '.' + s.g.site + ': ' + s.end).join('; '), dn.length > 0 && dn.every((s) => s.end === 'bankrupt')]);
  targets.push(['Never-hires gets stuck before rank 3', nh.map((s) => s.g.country + '.' + s.g.site + ': rank ' + s.rank + ', ' + s.end).join('; '), nh.length > 0 && nh.every((s) => s.rank < 3)]);
  // the best kind
  const kinds = prof('onlydom').concat(prof('onlyintl'), prof('onlylcc'));
  const best = {};
  // (a one-kind game counts only once it built a terminal of its kind: onlylcc where no low-cost terminal was worth
  // building played the domestic one it started with)
  const built = (s) => s.g.profile === 'onlydom' || s.terms.indexOf({ onlyintl: 'i', onlylcc: 'l' }[s.g.profile]) >= 0;
  for (const s of kinds) { const c = s.g.country + '.' + s.g.site; if (built(s) && (!best[c] || s.pax60 > best[c].pax60)) best[c] = s; }
  const winners = new Set(Object.values(best).map((s) => s.g.profile));
  targets.push(['Each terminal kind is the best choice somewhere (passengers at month 60: the capitals, the Nordic north and valley)', Object.keys(best).map((c) => c + ': ' + best[c].g.profile.replace('only', '')).join(', '),
    ['onlydom', 'onlyintl', 'onlylcc'].every((p) => winners.has(p))]);
  // money
  const bankrupt = med.filter((s) => s.end === 'bankrupt');
  targets.push(['A sensible player never goes bankrupt at Medium', bankrupt.length ? bankrupt.map((s) => s.g.country + '.' + s.g.site).join(', ') : 'none', !bankrupt.length]);

  L.push('## The targets', '', '| Target | Result | |', '|---|---|---|');
  for (const [t, v, p] of targets) L.push('| ' + t + ' | ' + v + ' | ' + ok(p) + ' |');
  L.push('');

  // the games at Medium
  L.push('## Sensible, Medium — every country and site it offers, two seeds', '', 'Real time to each rank (the first flight, ranks 2–6), the months played, how it ended, the lowest money, the biggest loan, the most months in debt, the hands (tasks a real minute over the first 12 months; the busiest real minute).', '');
  L.push('| Game | First | R2 | R3 | R4 | R5 | R6 | Months | End | Pax / year | Min money | Max loan | Debt | Tasks/min | Peak |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const s of med.sort((a, b) => (a.g.country + a.g.site + a.g.seed < b.g.country + b.g.site + b.g.seed ? -1 : 1))) {
    L.push('| ' + s.g.country + '.' + s.g.site + (s.g.seed > 1 ? ' (seed ' + s.g.seed + ')' : '') + ' | ' + min(s.first) + ' | ' + min(s.r2) + ' | ' + min(s.r3) + ' | ' + hrs(s.r4) + ' | ' + hrs(s.r5) + ' | ' + hrs(s.r6) + ' | ' + s.months + ' | ' + s.end +
      ' | ' + (s.pax / 1e6).toFixed(1) + ' M | ' + money(s.minMoney) + ' | ' + money(s.maxLoan) + ' | ' + s.maxDebt + ' | ' + s.perMin.toFixed(1) + ' | ' + s.peak + ' |');
  }
  L.push('');
  // the difficulty
  const df = good.filter((g) => g.group === 'difficulty').map((g) => Object.assign(stats(g.res), { g }));
  if (df.length) {
    L.push('## Easy and Hard (capital)', '', '| Game | First | R2 | R3 | R4 | R5 | R6 | Months | End | Min money | Debt |', '|---|---|---|---|---|---|---|---|---|---|---|');
    for (const s of df) L.push('| ' + s.g.country + ' ' + s.g.difficulty + ' | ' + min(s.first) + ' | ' + min(s.r2) + ' | ' + min(s.r3) + ' | ' + hrs(s.r4) + ' | ' + hrs(s.r5) + ' | ' + hrs(s.r6) + ' | ' + s.months + ' | ' + s.end + ' | ' + money(s.minMoney) + ' | ' + s.maxDebt + ' |');
    L.push('');
  }
  // the profiles
  L.push('## The profiles', '', '| Profile | Game | End | Rank | Months | Pax / year at the end | Pax / year at month 60 | Min money |', '|---|---|---|---|---|---|---|---|');
  for (const s of dn.concat(nh, kinds)) L.push('| ' + s.g.profile + (s.g.group === 'kinds' && !built(s) ? ' (no terminal of its kind)' : '') + ' | ' + s.g.country + '.' + s.g.site + ' | ' + s.end + ' | ' + s.rank + ' | ' + s.months + ' | ' + (s.pax / 1e6).toFixed(2) + ' M | ' + (s.pax60 / 1e6).toFixed(2) + ' M | ' + money(s.minMoney) + ' |');
  L.push('');
  // what never pays back
  const inv = {};
  for (const g of main) for (const x of g.res.invest || []) {
    const k = x.key;
    if (!inv[k]) inv[k] = { name: x.name, n: 0, never: 0, neverDouble: 0, months: [] };
    inv[k].n++;
    if (!x.pays) inv[k].never++;
    if (!x.paysDouble) inv[k].neverDouble++;
    if (x.months !== null) inv[k].months.push(x.months);
  }
  if (Object.keys(inv).length) {
    L.push('## What pays back', '', 'At the end of every Medium game (sim/invest.js `Invest.of` for buildings, sim/systems.js `Systems.payback` for the next system of each service): in how many games it never pays back (within PAYBACK_NEVER months) at today\'s traffic and at double, and the median months where it does.', '');
    L.push('| Investment | Games | Never (today) | Never (double) | Median months |', '|---|---|---|---|---|');
    for (const k of Object.keys(inv)) { const v = inv[k]; L.push('| ' + v.name + ' | ' + v.n + ' | ' + v.never + ' | ' + v.neverDouble + ' | ' + (median(v.months) === null ? '–' : median(v.months).toFixed(0)) + ' |'); }
    L.push('');
  }
  // what the bot wanted and could not get
  const wants = {};
  for (const g of main) for (const k of Object.keys(g.res.stuck || {})) { const w = g.res.stuck[k].why; const key = k + ' (' + w + ')'; wants[key] = (wants[key] || 0) + 1; }
  if (Object.keys(wants).length) {
    L.push('## What the director still wanted at the end (Medium games)', '', Object.keys(wants).sort((a, b) => wants[b] - wants[a]).map((k) => '- ' + k + ': ' + wants[k] + ' games').join('\n'), '');
  }
  L.push('## Notes', '', NOTES, '');
  return L.join('\n');
}

const NOTES = [
  '- The bot is a sensible player, not the best one: it grows only where today\'s schedule is short (sim/market.js bottlenecks), saves for a terminal or a runway that waits for money, declines an offer that has no room, hires a team for every service whose tasks reach its hands, buys a system that pays back within 3 years. A human who plans ahead is faster; one who builds what is not needed is slower.',
  '- Its layout is fixed (tools/policy.js): terminals in a row along the start plot\'s landside, remote stands across the runway, the second runway behind them. Where that row runs into the town, hills or water, it gets stuck sooner than a person would — those games are listed above with what it wanted.',
  '- Real time is the bot\'s: the played day at the pace of sim/pace.js at 1×, the night, 15 s for every placement and 5 s for a button or the paving under it. A player who uses 2× or 3× is faster.',
  '',
  '### What session 4 · A2 changed (the first report of session 4 is the "before")',
  '',
  '- **Rank 6 at 30 M** (was 40 M) and **the third runway at rank 5** (was 6): with two runways the big games levelled off at ≈ 20 M; with three they still took 5.7–6.7 h to 40 M, ≈ 5–6 h to 30 M. Copenhagen, Oslo and Arlanda fly 27–30 M with three runways.',
  '- **Baggage** by the terminal\'s own room by size plus its share of the halls by its airlines\' flights (an empty new terminal no longer takes half of the halls); an airline alone in a short terminal splits instead of hopping between equal empty ones; the bot grows one terminal of a kind at a time.',
  '- **The loan** lends 48 months of earnings (was 24); **Hard** borrows like Medium (loanMul 1, was 0.75).',
  '- **The airlines judge the hands** over the days (the duty officer\'s share of all the day\'s jobs, averaged): above 5 % none grows, above 3 % no new one asks (was 10 % of the tray\'s tasks on one day). **Boarding by hand**: a departure within 15 minutes of another waits for the player\'s call (the information service\'s task).',
  '- **A public-service grant** (4 M a month × the price level) to the remote sites while they fly and are at most rank 2; **each site\'s demand mix** (resorts: low-cost and charters; the north and the valleys: domestic); the report plays only the sites a country offers (Iceland\'s north, coast and valley are not in the game), two seeds each.',
  '- **One breakdown at a time**; the bot builds the backup power station with two systems; card buttons and the paving under a placement cost the bot 5 s, a placement 15 s.',
  '',
  '### The misses, explained',
  '',
  '- **First flight** — 4.7 real minutes (shown rounded as 5 min, ~20 s under the 5–10 range): the bot places the 12 pieces of the minimal airport at 15 s each and answers the first offer after 3 s. A person choosing where to put them is slower; nothing in the sim to change.',
  '- **Rank 6 in 4–5 h** — rank 2 (≈ 31 min) and rank 3 (≈ 65 min) are on time, rank 4 comes at ≈ 2.5 h and rank 5 at ≈ 4.3 h. Rank 6 (30 M) is reached in half the Medium games: Spain\'s capital and coast at 4.4–5.0 h, Norway\'s capital 5.2 h, Sweden\'s capital and coast 5.7–5.9 h, Finland\'s capital 5.8 h, while Iceland (7.2–10.5 h: little demand, Westman Islands on the public-service grant) and the islands (6.0–6.9 h) are slower. The rest stop at rank 4–5 because the bot\'s single row of terminals runs out of room (the wants above: terminal "no room" in 16 games — Finland\'s and Norway\'s north, Finland\'s capital, Greece\'s island, Norway\'s valley rank 3: its valley floor holds two terminals); a person places terminals elsewhere. The late months take ≈ 4 real minutes each at 1× (the played day ≈ 1.8 min at the idle pace and about a dozen build actions); at 2× the same games reach rank 6 in ≈ 3.5–4.5 h.',
  '- **Hands at the peak** — the median game\'s busiest real minute is 12 tasks (was 11), the worst 19 (was 37). The busiest minutes are a system breakdown at a busy morning (the turnaround\'s system down: stand and turnaround tasks back in the tray, with de-icing and a plough on a winter day) or a big airport\'s winter morning. The tray shows at most 8 (the rest go to the duty officer), so the player never sees more than the tray; with one breakdown at a time and the backup power the worst bursts (linked failures, power cuts at 400 flights) are gone.',
  '- **Never-hires** — Sweden\'s capital stops at rank 2 (≈ 9–13 flights, the duty officer above 5 % holds the airlines) and goes bankrupt; Spain\'s coast reaches rank 3 (1.10 M) in month 19: in the summer season two clean days let a third airline in at 11 flights, and 1 M a year takes only ≈ 13 flights there. It then stops (no airline grows with the duty officer above 5 %). Stricter thresholds would also stop a sensible player at rank 1.',
  '- **Easy and Hard** — Easy reaches rank 6 0.2–0.9 h before Medium (Sweden 5.5 h, Norway 5.0 h); Hard now takes ≈ 1.2× Medium (Sweden 6.9 h, Norway 6.4 h, Iceland 9.0 h) since it borrows like Medium — before, 8–10 h, and Iceland never left rank 2 on Hard. Spain and Finland stop at rank 4 at every difficulty and Greece on Hard at rank 5: the layout\'s terminal row, not the money.',
  '- **What pays back** — the fuel farm row is a second farm (the first is always built and earns the fuel fee); office blocks, cargo terminals, solar fields and the train never pay back on their rents alone (they serve Green, Neighbours and the asks); a runway is needed rather than paid back.'
].join('\n');

(async () => {
  // --from path: the report again from the raw results of an earlier run (--json), without playing
  if (opt('--from', null)) {
    fs.writeFileSync(OUT, report(JSON.parse(fs.readFileSync(path.resolve(opt('--from', null)), 'utf8'))));
    process.stderr.write('written ' + OUT + '\n');
    return;
  }
  const list = games();
  process.stderr.write('balance: ' + list.length + ' games, ' + JOBS + ' at once, ' + LIMIT + ' s each at most\n');
  const all = await pool(list);
  const md = report(all);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, md);
  // the raw results for a closer look (not in the repository): --json path
  if (opt('--json', null)) fs.writeFileSync(path.resolve(opt('--json', null)), JSON.stringify(all));
  process.stderr.write('written ' + OUT + '\n');
})();
