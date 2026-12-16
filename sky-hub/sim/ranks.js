'use strict';

// Sky Hub — the airport's ranks (SPEC.md › Airport growth): a new rank comes at the night when the passengers of the
// last 12 months (game.paxYear) reach its threshold (data/ranks.js), one rank a night; it opens buildings, terminal
// sizes, the services' levels (teams at 2, systems at 3, integrated at 5), the second and the third runway and the
// Green meter (`opens(n)` lists them for the rank card), makes a checkpoint at the next dawn (sim/checkpoints.js) and
// keeps the time it took — months and real seconds played (game.stats.played, counted by sim/month.js) — in
// game.stats.ranks and, unless the game is cheated, in the records by difficulty (skyHub.records.v1:
// { easy: { '2': { months, played, name, code, country, site, date } … } }, the best by months then by time played).
// Rank 6 is the final: "Airport of the year" (event `finale`) and endless play after it. Used by sim/month.js (the
// night), sim/cheats.js (Shift+1…6), the HUD (progress), the rank card, the start screen (records) and the tools.
// Events: rank { rank, from, cheat, opens, name, news, final }, finale { month, played }, record { rank, entry }.

const Ranks = {
  def(n) { return RANKS[(n || game.rank) - 1] || null; },
  // (round 7 · Ж, rule 7) a rank's `opens` in the player's language with {rw}, the runway length it opens, from the data
  opensText(n) {
    const r = RANKS[n - 1], u = BUILDINGS.runway.unlock, len = Object.keys(u).find((l) => u[l] === n);
    return r ? tr(r.opens, { rw: len ? tr('{n} m', { n: fmtNum(+len) }).replace(/\s/g, ' ') : '' }) : '';
  },
  next() { return RANKS[game.rank] || null; },
  // the site's and the country's share of the thresholds (`rankK` in data/sites.js and data/countries.js): a site with
  // little demand or a capped runway reaches a rank on fewer passengers (session 5 · A1)
  k() { return (curSite().rankK || 1) * (countryDef().rankK || 1); },
  // the passengers a year rank n needs here: the thresholds of data/ranks.js scaled by k(), to a thousand
  // (the early ranks feel the scale less, RANK_K_WEIGHT: the demand of a small site is felt late, when its cap is reached)
  need(n) { const r = RANKS[n - 1]; return r ? Math.round(r.pax * (1 - (1 - this.k()) * RANK_K_WEIGHT[n - 1]) / 1000) * 1000 : 0; },
  // the HUD's bar: { rank, name, next, nextName, pax, need, share }
  progress() {
    const cur = this.def(game.rank), nx = this.next();
    const lo = cur ? this.need(cur.n) : 0, need = nx ? this.need(nx.n) : lo;
    return { rank: game.rank, name: cur.name, next: nx ? nx.n : null, nextName: nx ? nx.name : null, pax: game.paxYear || 0, need,
      share: nx ? clamp(((game.paxYear || 0) - lo) / Math.max(1, need - lo), 0, 1) : 1 };
  },
  // months until the next rank at today's pace (the average of the last two months goes on): the years' sum drops the
  // oldest month as it adds a new one; null when it does not come (the pace is too low) or there is no next rank
  // (playtest A5: `grow` is the growth a month the pace goes on with, 1 = a flat month — see growth())
  eta(grow) {
    const nx = this.next();
    if (!nx) return null;
    const pm = ((game.stats && game.stats.paxMonths) || []).slice(-MONTHS_PER_YEAR), need = this.need(nx.n);
    if (pm.length < 2) return null;
    const g = grow || 1;
    const win = new Array(MONTHS_PER_YEAR - pm.length).fill(0).concat(pm);
    let sum = win.reduce((a, b) => a + b, 0);
    if (sum >= need) return 0;
    // (round 4b · I7) at this pace: the last two months go on; with a growth: the year's average month, grown by the growth over the months it
    // lags (its middle is (n − 1) / 2 months back) — a winter or a summer month does not set the rate, and the estimate was too long by half
    const rate = grow ? sum / pm.length * Math.pow(grow, (pm.length - 1) / 2) : (pm[pm.length - 1] + pm[pm.length - 2]) / 2;
    let r = rate;
    for (let m = 1; m <= RANK_ETA_MAX; m++) {
      r *= g;
      sum += r - win.shift();
      win.push(r);
      if (sum >= need) return m;
    }
    return null;
  },
  // the growth a month of the passengers (the last three months' mean over the three before, to the 1/3), capped at
  // RANK_ETA_GROWTH_MAX; null when it is below RANK_ETA_GROWTH_MIN a quarter, or there are too few months to tell
  // (round 4b · I7) read off the year's passengers: today's paxYear over its value three months ago, to the 1/3 — the quarter-on-quarter
  // comparison of the months below read a winter dip of a seasonal country as "not growing" (13 months of 59 in one Hard game, 20 of 104
  // in another, while the year's sum grew 3–14 % a month); an old save without the log falls back to the months
  growth() {
    const log = (game.stats && game.stats.paxYearLog) || [];
    if (log.length >= 4) {
      const w = log.length > RANK_ETA_WINDOW ? RANK_ETA_WINDOW : 3, now = log[log.length - 1], was = log[log.length - 1 - w];
      if (!(now > 0) || !(now > was * RANK_ETA_YEAR_MIN)) return null;
      return Math.min(RANK_ETA_GROWTH_MAX, was > 0 ? Math.pow(now / was, 1 / w) : RANK_ETA_GROWTH_MAX);
    }
    const pm = ((game.stats && game.stats.paxMonths) || []).slice(-MONTHS_PER_YEAR);
    if (pm.length < 6) return null;
    const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length, a = mean(pm.slice(-3)), b = mean(pm.slice(-6, -3));
    if (!(a > 0) || !(a > b * RANK_ETA_GROWTH_MIN)) return null;
    return Math.min(RANK_ETA_GROWTH_MAX, b > 0 ? Math.pow(a / b, 1 / 3) : RANK_ETA_GROWTH_MAX);
  },
  // the line by the rank bar: "Rank 2 in about 9 months at this pace" (or, while the passengers are growing, "…, if the
  // growth continues"; or why it does not come)
  etaText() {
    const nx = this.next();
    if (!nx) return '';
    const m = this.eta();
    if (m === null && !(game.paxYear > 0)) return '';   // nothing has flown yet
    if (m !== null) return tr('Rank {rank} in about {t} at this pace', { rank: nx.n, t: fmtMonths(Math.max(1, m)) });
    const g = this.growth();
    if (g !== null) {
      const mg = this.eta(g);
      if (mg !== null) return tr('Rank {rank} in about {t}, if the growth continues', { rank: nx.n, t: fmtMonths(Math.max(1, mg)) });
      return tr('Rank {rank} is far off: the passengers a year are growing, but slowly', { rank: nx.n });
    }
    // (round 9 · 8: one month after the first flight it said "does not come: not growing" — growth() needs RANK_ETA log months to tell)
    const log = (game.stats && game.stats.paxYearLog) || [], pm = (game.stats && game.stats.paxMonths) || [];
    if (log.length < 4 && pm.length < 6) return tr('Too early to tell when rank {rank} comes: the estimate needs a few months of flights', { rank: nx.n });
    return tr('At this pace rank {rank} does not come: the passengers a year are not growing', { rank: nx.n });
  },
  // (round 3 · U13: months as the spec's "2 y 3 mo", no "1 months") — fmtMonths(m) in core/i18n.js, the one formatter of durations (round 7 · Ж)
  // what holds the growth back now, in a sentence, or '' : a full runway whose next one is locked by the rank, a full
  // terminal whose next size is locked, a kind of passengers with no terminal of its kind to carry them
  holdup() {
    if (!game || !game.buildings) return '';
    if (!(game.stats && game.stats.firstFlight)) return '';       // round 3 · U13: nothing is held up before the first flight (no demand is served yet)
    let short = [];
    try { short = Market.bottlenecks(); } catch (e) { short = []; }
    const rw = short.find((s) => s.res === 'runway');
    if (rw) {
      const all = game.buildings.filter((b) => b.type === 'runway'), count = all.length;
      const at = Market.hoursText(rw.hours);
      // (round 4b · I6) a runway no taxiway joins to a stand carries no flights: the full ones are the others — say which, not "a fourth opens at rank 6"
      const idle = Runways.idle();
      if (idle.length) {
        const k = Runways.list().length - idle.length;
        return k > 0 ? tr('{name} has no taxiway to a stand, so it carries no flights: the other runways are full at {at}. Join it to the apron with a taxiway', { name: Runways.label(idle[0]), at })
          : tr('{name} has no taxiway to a stand, so it carries no flights. Join it to the apron with a taxiway', { name: Runways.label(idle[0]) });
      }
      if (count < RUNWAYS_MAX && runwayCountRank(count) > game.rank) {
        const n = runwayCountRank(count);
        return count <= 1 ? tr('The runway is full at {at}: a second runway opens at rank {n}', { at, n })
          : count === 2 ? tr('The runways are full at {at}: a third runway opens at rank {n}', { at, n })
            : tr('The runways are full at {at}: a fourth runway opens at rank {n}', { at, n });
      }
      // (round 2 · T2) the rank is there: say how to get the next runway, also where the floor is narrow
      // (round 4b · I9) … and what to do when it does not fit the land: buy land, the other axis, a move — or that the map has no room
      if (count < RUNWAYS_MAX && count >= 1) {
        const room = Runways.roomForAnother(), head = count === 1 ? tr('The runway is full at {at}', { at }) : tr('The runways are full at {at}', { at });
        if (room === 'new') {
          const ways = curSite().runwayAxis ? tr('beside the existing ones (short, parallel or offset), or on land you buy') : tr('beside the existing ones (short, parallel or offset), on the other axis, or on land you buy');
          return count === 1 ? tr('The runway is full at {at}: build a second one {ways}', { at, ways }) : tr('The runways are full at {at}: build another one {ways}', { at, ways });
        }
        const tower = !game.buildings.some((b) => b.type === 'towerL') && BUILDINGS.towerL.unlock <= game.rank ? ' · ' + tr('a large control tower adds take-offs and landings') : '';
        return room === 'move' ? head + ': ' + tr('there is room for another runway only if you move one of the runways') + tower
          : head + ': ' + tr('there is no room for another runway on this map') + tower;
      }
    }
    for (const s of short) {
      if (s.res !== 'terminal') continue;
      const b = game.buildings.find((o) => o.id === s.term);
      if (!b) continue;
      // (round 9 · 10: "nothing holds rank 6 back" while the large terminals were at 203 % and 222 %) a full large terminal: its refit, the room of its kind, or another one
      if (!TERMINALS[b.kind][b.size + 1]) {
        const q = { kind: trIn('terminal', TERMINAL_KINDS[b.kind].name).toLowerCase(), at: Market.hoursText(s.hours), p: Math.round(REFIT_K * 100) };
        const refit = game.rank >= REFIT_RANK && ((b.up && b.up.refit) || 0) < REFIT_MAX, room = Market.terminalRoom(b.kind, b);
        if (room && !refit) return tr('The {kind} terminal is full at {at}: {room}', Object.assign({ room: Market.roomText(room) }, q));
        return refit ? tr('The large {kind} terminal is full at {at}: refit it (+{p} % capacity a level) or build another one of this kind', q)
          : tr('The large {kind} terminal is full at {at}: build another one of this kind', q);
      }
      if (TERMINALS[b.kind][b.size + 1].unlock <= game.rank) continue;
      // (playtest round 4 · D22) the way out that is open now: a refit of a medium or large terminal (REFIT_RANK) and another terminal of the kind
      const p = { kind: trIn('terminal', TERMINAL_KINDS[b.kind].name).toLowerCase(), at: Market.hoursText(s.hours), n: TERMINALS[b.kind][b.size + 1].unlock, p: Math.round(REFIT_K * 100) };
      const refit = b.size >= BUILDINGS.terminal.upgrades.refit.size && game.rank >= REFIT_RANK && ((b.up && b.up.refit) || 0) < REFIT_MAX;
      // (final pass) another terminal of its kind with room: the airlines go there first, so "build another one" is not the way
      const room = Market.terminalRoom(b.kind, b);
      if (room && !refit) return tr('The {kind} terminal is full at {at}: {room}', Object.assign({ room: Market.roomText(room) }, p));
      return refit ? tr('The {kind} terminal is full at {at}: a bigger one opens at rank {n}, or refit it (+{p} % capacity a level), or build another one of this kind', p)
        : tr('The {kind} terminal is full at {at}: a bigger one opens at rank {n}, or build another one of this kind', p);
    }
    const left = { dom: Market.unserved('dom'), intl: Market.unserved('intl') + Market.unserved('charter'), lcc: Market.unserved('lcc') };
    for (const k of ['intl', 'lcc', 'dom']) {
      if (TERMINALS[k][0].unlock > game.rank || left[k] < HOLDUP_KIND_MIN) continue;
      if (game.buildings.some((b) => b.type === 'terminal' && b.kind === k)) continue;
      const kind = trIn('terminal', TERMINAL_KINDS[k].name).toLowerCase();
      // (round 4b · I8) the money: a terminal costs what it costs — say what is missing and what the bank gives, so a long wait is not a mystery
      // (round 7 · Ж, rule 6: the money short in the one wording of Lacks.money, and the bank's offer, as the build banner says it)
      const price = TERMINALS[k][0].price * priceMul();
      if (game.money < price) return tr('No terminal of the {kind} kind: its passengers have nowhere to fly from.', { kind }) + ' ' + lackText(price - Math.max(0, game.money), true, price);
      return tr('No terminal of the {kind} kind: its passengers have nowhere to fly from, build one', { kind });
    }
    return '';
  },
  // what rank n opens: [{ kind: 'tool' | 'terminal' | 'level' | 'runways' | 'meter' | 'final', id, name }] (English names)
  opens(n) {
    const out = [];
    for (const t of BUILD_TOOLS) {
      if (t.type === 'terminal') continue;
      let u = t.unlock;
      if (u === undefined) u = t.type === 'runway' ? BUILDINGS.runway.unlock[t.len] : BUILDINGS[t.type] ? BUILDINGS[t.type].unlock : 1;
      if (u !== n) continue;
      if (BUILDINGS[t.type] && BUILDINGS[t.type].snowOnly && !countryDef().snow) continue;
      out.push({ kind: 'tool', id: t.id, name: t.type === 'runway' ? runwayName(t.len) : t.name || BUILDINGS[t.type].name });
    }
    for (const k of TERMINAL_KIND_ORDER) TERMINALS[k].forEach((T, s) => { if (T.unlock === n) out.push({ kind: 'terminal', id: k + s, name: T.name }); });
    for (const [key, up] of [['lights', BUILDINGS.runway.upgrades.lights], ['ils', BUILDINGS.runway.upgrades.ils], ['bridge', BUILDINGS.standC.upgrades.bridge]]) {
      if (up.unlock === n && n > 1) out.push({ kind: 'tool', id: key, name: up.name });
    }
    const lv = LEVEL_RANK.indexOf(n);
    if (lv > 0) out.push({ kind: 'level', id: 'level' + lv, name: ['', 'Teams for every service', 'The first systems', 'Integrated systems'][lv] });
    // (a tight site's second runway opens earlier: runwayCountRank)
    for (let count = 1; count < RUNWAYS_MAX; count++) {
      if (runwayCountRank(count) === n) out.push({ kind: 'runways', id: 'runway' + (count + 1), name: count === 1 ? 'A second runway' : count === 2 ? 'A third runway' : 'A fourth runway' });
    }
    if (n === SERVICE_RANK) out.push({ kind: 'level', id: 'service', name: 'The technical service: fewer breakdowns' });   // (round 6 · group 8)
    if (n === GREEN_RANK) out.push({ kind: 'meter', id: 'green', name: 'The Green score' });
    if (n === PROG_RANK) out.push({ kind: 'programmes', id: 'programmes', name: 'Grand programmes' });   // (playtest round 4 · D23: noise insulation, green, academy, sponsorship, the gala)
    if (n === FINALE_RANK) out.push({ kind: 'final', id: 'final', name: 'Airport of the year' });
    return out;
  },
  // (playtest round 4 · D7) a passengers-a-year threshold in words, rounded nicely: "190 thousand", "1 million", "13.5 million", "27 million"
  paxText(v) {
    if (v < 1e6) { const k = Math.max(10, Math.round(v / 10000) * 10); return tr('{n} thousand', { n: fmtNum(k) }); }
    const m = v / 1e6, nice = m < 20 ? Math.round(m * 2) / 2 : Math.round(m);
    return tr('{n} million', { n: fmtNum(nice, nice % 1 ? 1 : 0) });
  },
  // the local newspaper's headline of rank n (its number is this site's threshold: the capital's 30 million is 27 in Spain, 7 in the valley)
  news(n) { const r = this.def(n); return r && r.news ? tr(r.news, { name: game.name, pax: this.paxText(this.need(n)) }) : ''; },

  // ── the night: a new rank when the year's passengers reach it (one a night) ──
  night() {
    const nx = this.next();
    if (!nx || (game.paxYear || 0) < this.need(nx.n)) return null;
    return this.up(nx.n, false);
  },
  // the game reaches rank n (cheat: Shift+1…6, no record) → the event's data
  up(n, cheat) {
    n = clamp(n | 0, 1, RANKS.length);
    const from = game.rank;
    game.rank = n;
    const st = game.stats;
    if (!st.ranks) st.ranks = {};
    if (n > from) for (let k = from + 1; k <= n; k++) if (!st.ranks[k]) st.ranks[k] = { month: game.month, played: Math.round(st.played || 0), cheat: !!cheat };
    // the checkpoint of the rank's start is made at the next dawn (sim/checkpoints.js)
    if (n > from) st.rankCheckpoint = n;
    const data = { rank: n, from, cheat: !!cheat, opens: n > from ? this.opens(n) : [], name: this.def(n).name, news: n > from ? this.news(n) : '', final: n >= FINALE_RANK && n > from };
    GameEvents.emit('rank', data);
    if (n > from && !cheat && !game.cheated) this.record(n);
    if (n >= FINALE_RANK && from < FINALE_RANK && !st.finale) {
      st.finale = { month: game.month, played: Math.round(st.played || 0), cheat: !!(cheat || game.cheated) };
      GameEvents.emit('finale', Object.assign({}, st.finale));
    }
    return data;
  },

  // ── the records (skyHub.records.v1), by difficulty and rank ──
  // the months a rank took: the played months up to and with the one it came in
  record(n) {
    if (game.cheated) return null;
    const r = game.stats.ranks && game.stats.ranks[n];
    if (!r) return null;
    const entry = { months: r.month + 1, played: r.played, name: game.name, code: game.code, country: game.country, site: game.site,
      date: typeof Date === 'function' ? new Date().toISOString().slice(0, 10) : '' };
    const rec = Store.records(), d = game.difficulty;
    if (!rec[d] || typeof rec[d] !== 'object') rec[d] = {};
    const cur = rec[d][n];
    const better = !cur || typeof cur !== 'object' || entry.months < cur.months || (entry.months === cur.months && entry.played < cur.played);
    if (!better) return null;
    rec[d][n] = entry;
    Store.setRecords(rec);
    GameEvents.emit('record', { rank: n, entry });
    return entry;
  },
  records(d) { const r = Store.records(); return (r && r[d || game.difficulty]) || {}; },
  // a record's short text: "14 months · 52 min"
  recordText(e) {
    if (!e || typeof e !== 'object') return String(e || '');
    const min = Math.round((e.played || 0) / 60);
    // round 3 · U13: "2 y 3 mo · 41 min" (the spec's form; under a minute: "<1 min")
    return fmtMonths(e.months) + ' · ' + (min >= 60 ? tr('{h} h {m} min', { h: Math.floor(min / 60), m: min % 60 }) : tr('{m} min', { m: min < 1 ? '<1' : min }));
  }
};
