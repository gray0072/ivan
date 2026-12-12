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
  targets.push(['Never-hires gets stuck at rank 3 at the latest', nh.map((s) => s.g.country + '.' + s.g.site + ': rank ' + s.rank + ', ' + s.end).join('; '), nh.length > 0 && nh.every((s) => s.rank <= 3)]);
  // (round 3 · BAL) Hard: every capital reaches rank 6 and takes at most 1.35 × the same capital at Medium (the mean of its seeds)
  const hardGames = good.filter((g) => g.group === 'difficulty' && g.difficulty === 'hard').map((g) => Object.assign(stats(g.res), { g }));
  const hardK = hardGames.map((h) => {
    const m = med.filter((s) => s.g.country === h.g.country && s.g.site === 'capital' && s.r6 !== null).map((s) => s.r6);
    return { c: h.g.country, k: h.r6 !== null && m.length ? h.r6 / (m.reduce((x, y) => x + y, 0) / m.length) : null };
  });
  targets.push(['Hard reaches rank 6 on every capital, in at most 1.35 × Medium', hardK.map((r) => r.c + ' ' + (r.k === null ? 'no rank 6' : r.k.toFixed(2) + ' ×')).join(', '),
    hardK.length > 0 && hardK.every((r) => r.k !== null && r.k <= 1.35)]);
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
  '### What round 2 · T1 changed (balance integration after the playtest fixes)',
  '',
  '- **Greet tasks** thinned: charter groups 25 % → 10 % of the peak-season flights, delegations 10 % → 3 % (`GREET_CHARTER`, `GREET_DELEGATION`). The greets kept the busy pace on all day: they alone cost Sweden\'s capital ≈ 50 min of real time to rank 6 (414 → 363 min with none). The loan cap (0.3 / 36 months / 12), the seasons (`SEASON_FLIGHT_SHARE`) and HUB_K did not cost anything measurable at Sweden\'s capital (±5 min each, inside the run-to-run noise of ≈ ±15 min).',
  '- **Pace**: an idle game hour 6 → 4 real seconds, the calm moment after the tray empties 5 → 4 game minutes (`HOUR_SECONDS.idle`, `PACE_COOLDOWN`); 3 minutes broke Hard (the tasks came in a faster pace and the duty officer\'s share held every airline). `PACE_LOOKAHEAD` stays 10: 6 made a strike month reach 8 tasks in the busiest minute (tools/people-check.js).',
  '- **Flights** by the hour blended 40 % with a flat day (`WAVE_FLAT`): the peaks are ≈ 1.8 × the mean instead of 2.4 ×.',
  '- **Delay fines** capped at `DELAY_FINE_CAP_MIN` = 90 minutes per flight: a jammed runway (Spain\'s and Greece\'s capitals at rank 5, three runways of which two short) cost 1 B a month in fines and a sensible game went bankrupt.',
  '- **Sites**: the island\'s `rankK` 0.9 → 0.65 (the terminal row on the island runs out of room, reclaiming land opens at rank 3 now: `RECLAIM_RANK` 4 → 3), the valley\'s 0.45 → 0.27 (one runway and \'not enough airlines or flights\': the demand of the valley is served only a half).',
  '- **The bot** (tools/policy.js): a refused Reclaim pass is not an action and is not retried in the same month (it was called 63 times a month and each cost 5 s of the bot\'s time: Greece\'s island seed 2 lost 5 hours to it).',
  '',
  '### What round 3 · BAL changed (the "before" is the round 2 report)',
  '',
  '- **Hands**: the tray takes at most 6 tasks in any 60 game minutes (`TRAY_RATE_MAX`, `TRAY_RATE_WINDOW`); greet tasks at most 4 a played day (`GREET_DAY_MAX`; on islands they were 97 % of the tray at rank 4–5, and the cap alone took Greece\'s island seed 2 from 7 h to ≈ 5 h to rank 6).',
  '- **The loan**: its floor grows with the rank (`LOAN_MIN_RANK_STEP`), from rank 4 the rate rises with the debt in years of income (`LOAN_LEVERAGE_*`: 4 % up to 10 %), Hard\'s `loanMul` 1.25. Delay fines are capped by the flight\'s own fees (`DELAY_FINE_FEE_X`) and the month\'s fines by half of its income (`FINES_MONTH_MAX`): one disastrous played day, multiplied by the other 29, bankrupted Spain\'s capital seed 1.',
  '- **Sites and countries**: the valley\'s `rankK` 0.27 → 0.24 (Norway\'s valley seed 1 stopped at 7.1 of 8.1 M), Spain 0.9, Greece\'s demand lcc 0.25 → 0.32 and charter 0.35 → 0.28 (an only-low-cost airport needs 12.3 M passengers for rank 5 and had 11).',
  '- **The bot**: builds a low-cost terminal after a terminal has waited for money 2 months if low-cost is at least 30 % of the demand (Iceland\'s capital rank 3 in 59 min instead of 90), starts a marketing campaign when growth has stalled for 6 months and the demand, not the room, is short, lengthens the shortest runway at rank 4+ when rich.',
  '- **Left (round 3)**: Spain\'s capital seed 1 at rank 5 and Spain on Hard — both fixed in round 4 (below); empty months on the only-low-cost airports are the airlines\' wait for a first terminal of their kind, not worth a rule.',
  '- **Round 4 (playtest, 2026-12-11)**: the bot still plays with the game paused while it builds (15 s a piece); a person\'s clock now waits too while a tool is in hand and the airport is not yet working (`Month.held`), so the first flight is a person\'s decisions, not the clock\'s. The payback of a building counts only the flights an airline would really bring (sim/invest.js), the loan\'s ceiling is lower at ranks 1–3 (`LOAN_VALUE_SHARE_LOW` 0.2) and tied to years of earnings, and High charges cost more mood (`CHARGE_MOOD.high` −11). 47 → 95 airlines and 30 → 64 shop brands change the mix of offers and the shops\' takings, not the demand: the ranks come at the same hours as before.',
  '',
  '### The misses, explained',
  '',
  '- **First flight** — 4.5 real minutes (shown as 5 min): the bot places the 12 pieces of the minimal airport at 15 s each and answers the first offer after 3 s. A person choosing where to put them is slower; nothing in the sim to change.',
  '- **Hands at the peak** — round 3 · BAL cut the median game\'s busiest real minute from 13 to 9 and the worst from 17 to 10 (the tray takes at most `TRAY_RATE_MAX` = 6 tasks in 60 game minutes, the rest go straight to the duty officer; greets are capped at `GREET_DAY_MAX` = 4 a day). The median is still 1 above the target of 8: a real minute can hold several game hours when the pace jumps, and a lower cap only moves tasks to the duty officer, whose share the airlines judge. The early load and the typical minute are in range.',
  '- **Never-hires** — round 4 · B: a small dip (up to `DEBT_TOLERANCE` = 0.5 months of costs) and a month the season covers no longer count towards the owner\'s patience, so the airport that never hires survives its first winters instead of going bankrupt at rank 2: Sweden\'s capital reaches rank 3 in month 35 and stays at 1.04 M a year, Spain\'s coast reaches rank 3 in month 14 (0.98 M) and stays. Both are stuck at rank 3 for good (the target is now "stuck at rank 3 at the latest"): without a team the tasks go to the duty officer, airlines hold back (`AIRLINE_DUTY_MAX`) and the passengers do not grow.',
  '- **Rank 6 by site** — 30 of 30 Medium games reach it, 4.8 h in the median, nobody goes bankrupt. Round 5 · group 4: Norway\'s north seed 2, which round 5 · group 3 left "stuck at rank 5" with 14.9 of 15 M at the 7 h limit, was not a limit of the game but of the bot\'s fixed layout: its one runway lies on the map\'s edge (x = 4), the terminals and the highway lie between it and the only free land, so no second runway had a straight taxiway column ("runway 2: no room" from month 52 on, one runway carrying 14.9 M for 40 months). `Policy.runwayRouted` now lays the link as a person would, round what is in the way: when the usual search finds nothing it takes the cheapest place that fits (a Dijkstra over the free tiles from the runway\'s side to the nearest taxiway or apron, round buildings, the highway, towns and hills) and paves that route; here a second runway of 1 800 m end to end with the first, linked at its near end — rank 6 at 5.2 h (month 94, 15.2 M). The other 29 games find their runway by the usual search first and are unchanged. The vehicles\' routes of round 5 · group 4 (pavement, no straight legs) move no result: the median stays 4.8 h.',
  '- **Easy and Hard** — round 4: Hard takes 1.01 × (Sweden), 1.13 × (Norway), 1.20 × (Iceland), 1.19 × (Spain), 1.22 × (Greece), 1.24 × (Finland) of Medium and every capital reaches rank 6. Spain on Hard no longer stops at rank 5: its stall was a runway whose taxiway did not reach a stand (aircraft queued on it for hours); `Runways.serves` now leaves such a runway out and the bot does not build one. Hard is slower, not a dead end; the bank lends by years of earnings (`DIFFICULTY.loanYears` 8 / 6 / 4.5), so borrowing to the limit no longer replaces earning.',
  '- **Terminal kinds** — round 4 · second pass: the domestic terminal is the best kind nowhere any more (Norway\'s valley was its one site). Since the grants and the public-service grant no longer count towards what the bank lends on (`Finance.ops`), the valley\'s limit at rank 1–2 falls to the floor, the international-only bot cannot buy its international terminal in month 9 and builds two domestic ones first, so it ends as a mixed airport and beats the domestic-only one. A tuning of the valley\'s international demand, or another measure for this target, is left to the owner. Also: the bot\'s rank-2 rule that waits for earnings before a first team now gives way when the airlines hold back for the duty officer (the grants were the only earnings of a young Iceland capital and the game stalled at rank 2: a sensible Medium game went bankrupt before this); 30 of 30 Medium games reach rank 6.',
  '- **What pays back** — the fuel farm row is a second farm (the first is always built and earns the fuel fee); office blocks, cargo terminals, solar fields and the train never pay back on their rents alone (they serve Green, Neighbours and the asks); a runway is needed rather than paid back.',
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
