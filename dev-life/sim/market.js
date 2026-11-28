'use strict';

// Dev Life — sim/market.js: the job market by year (spec/career.md › The market): each skill's demand and the juniors'
// factor from data/market.js's curves, the shocks on top of them (the pandemic, the remote boom, the layoffs, the AI
// shift, the invented ones after 2026; scaled by the difficulty, Hard adds small random dips), the history of the
// trade (data/eras.js HISTORY: its market steps, remote share, juniors, shocks and options, on the event's day), the
// news lines and the chart's series and tags. Used by sim/clock.js (month), sim/offers.js and sim/career.js (demand, layoffs), the
// 📈 Market chart (ui/market-chart.js: chart, tags) and the Why? sheets. Owner: session 3 · track A (career sim).
// Contract: spec/contracts.md › The state › market, data/market.js.
//
//   Market.month()                the clock on the 1st: the shocks that begin and end, S.market.demand / juniors, the
//                                 news (S.market.news, a feed line, the Bus event `market`)
//   Market.day()                  the clock at midnight: the HISTORY events of the day — `market` and `juniors` as
//                                 steps on top of the curves that fade over MARKET_STEP_MONTHS (the curves carry the
//                                 trend: an event is the day the news arrives), `remote` the share of remote offers from
//                                 then on, `shock` starts that MARKET.shocks entry, `opens` the options (S.market.opens);
//                                 `prices` is the computer sim's (PRICE_SPIKES), never read here
//   Market.remoteShare() → 0..1 | null   the share of remote offers the history set (null: none yet)
//   Market.opened(id) → bool      an option of HISTORY's `opens` (ai, containers, remote, agents, fourday, robot,
//                                 ar-glasses, tutor) is open
//   Market.ensure()               fills S.market for a new life or an old state (run by month(); the career's ensure)
//   Market.demand(skill, year?) → 0.5..2   now (S.market.demand, with the shocks) or the curve of a year (no shocks)
//   Market.curve(skill, year) → the curve's value · Market.juniors(year?) → the juniors' factor
//   Market.stackDemand(stack) → the mean demand of a job's stack skills (stack: [{ skill }] or [ids])
//   Market.layoffs() → the running shocks' added chance of layoffs a year (already scaled by the difficulty)
//   Market.forecast(year) → bool  an invented year (MARKET.forecastFrom)
//   Market.tags() → { skill: 'hot' | 'cooling' | null }   by the change against a year ago
//   Market.chart(opts?) → { from, to, now, forecastFrom, series: { skill: [[year, value], …] }, hero: { skill: lvl },
//                         tags, news }   the 📈 chart: a point a quarter from 2010 to now (opts.to: further, the
//                         forecast after forecastFrom), the past shocks folded in where they ran
//
// S.market: { demand: { skill: 0.5..2 }, juniors, shocks: [{ id, from: hour, until: hour, all, skills, layoffs }] (the
// running ones), news: [{ h, k: 'hot' | 'cooling' | 'shock', skill, id, v }] (newest last, MARKET_NEWS_MAX) }.
// CONTRACT: S.market.seen (skill → the demand at its last news line), started (the shock ids that began), history (the
// HISTORY ids applied), steps ([{ id, from: hour, skills: { skill: step }, juniors }], fading), remote (0..1 | null),
// opens ([option ids]) are new fields, added by ensure(); the Bus event `market` { news } is new.

const Market = (() => {
  const clamp = (x) => Math.max(MARKET_MIN, Math.min(MARKET_MAX, x));
  const r3 = (x) => Math.round(x * 1000) / 1000;
  const MONTH_H = 730;

  function lerp(keys, y) {
    if (!keys || !keys.length) return 1;
    if (y <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (y <= keys[i][0]) {
        const a = keys[i - 1], b = keys[i];
        return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]);
      }
    }
    return keys[keys.length - 1][1];
  }

  const yearNow = () => Cal.yearF(S.hour);
  const STEP_H = MARKET_STEP_MONTHS * MONTH_H;
  const EVENTS = (typeof HISTORY !== 'undefined' ? HISTORY : []).map((e) => ({ e, at: Cal.parse(e.at) })).sort((a, b) => a.at - b.at);
  const BY_EVENT = new Set(EVENTS.filter((x) => x.e.shock).map((x) => x.e.shock));   // shocks a history event starts
  const fade = (from, hour) => Math.max(0, 1 - (hour - from) / STEP_H);
  const scale = () => (DIFFICULTY[S.difficulty] || DIFFICULTY.medium).shocks;

  function curve(skill, year) { return clamp(lerp(MARKET.demand[skill], year)); }

  function juniors(year) {
    if (year === undefined && S && typeof S.market.juniors === 'number') return S.market.juniors;
    return lerp(MARKET.juniors, year === undefined ? yearNow() : year);
  }

  function forecast(year) { return year >= MARKET.forecastFrom; }

  function shockAdd(skill) {
    let d = 0;
    for (const s of S.market.shocks) d += (s.all || 0) + ((s.skills && s.skills[skill]) || 0);
    return d;
  }

  function stepAdd(skill) {
    let d = 0;
    for (const st of S.market.steps) d += ((st.skills && st.skills[skill]) || 0) * fade(st.from, S.hour);
    return d;
  }

  function compute() {
    const y = yearNow();
    const M = S.market;
    M.steps = M.steps.filter((st) => fade(st.from, S.hour) > 0);
    const out = {};
    for (const id of SKILL_IDS) out[id] = r3(clamp(curve(id, y) + shockAdd(id) + stepAdd(id)));
    M.demand = out;
    let jx = lerp(MARKET.juniors, y);
    for (const s of M.shocks) jx += (s.all || 0) / 2;
    for (const st of M.steps) jx += (st.juniors || 0) * fade(st.from, S.hour);
    M.juniors = r3(Math.max(0.3, jx));
  }

  function startShock(def) {
    const M = S.market;
    if (M.started.indexOf(def.id) >= 0) return;
    const x = scale();
    M.started.push(def.id);
    const skills = {};
    for (const k of Object.keys(def.skills || {})) skills[k] = r3(def.skills[k] * x);
    M.shocks.push({ id: def.id, from: S.hour, until: S.hour + Math.round(def.months * MONTH_H), all: r3((def.all || 0) * x), skills, layoffs: r3((def.layoffs || 0) * x) });
    news('shock', null, def.id, def.all || 0);
    if (def.news) Events.feed('market', def.news, {});
  }

  // a history event's data (its card comes by itself through sim/events.js); `quiet`: an old state catching up
  function applyEvent(e, at, quiet) {
    const M = S.market;
    M.history.push(e.id);
    if ((e.market && Object.keys(e.market).length) || e.juniors) {
      const step = { id: e.id, from: at, skills: Object.assign({}, e.market || {}), juniors: e.juniors || 0 };
      if (fade(at, S.hour) > 0) M.steps.push(step);
    }
    if (typeof e.remote === 'number') M.remote = e.remote;
    for (const o of e.opens || []) if (M.opens.indexOf(o) < 0) M.opens.push(o);
    if (e.shock && !quiet) {
      const def = MARKET.shocks.find((x) => x.id === e.shock);
      if (def) startShock(def);
    }
  }

  function day() {
    ensure();
    let any = false;
    for (const x of EVENTS) {
      if (x.at > S.hour) break;
      if (S.market.history.indexOf(x.e.id) >= 0) continue;
      applyEvent(x.e, x.at, false);
      any = true;
    }
    if (any) compute();
  }

  function remoteShare() { return S.market && typeof S.market.remote === 'number' ? S.market.remote : null; }
  function opened(id) { return !!(S.market && Array.isArray(S.market.opens) && S.market.opens.indexOf(id) >= 0); }

  function demand(skill, year) {
    if (year !== undefined) return curve(skill, year);
    const d = S.market.demand && S.market.demand[skill];
    return typeof d === 'number' ? d : curve(skill, yearNow());
  }

  function stackDemand(stack) {
    const ids = (stack || []).map((s) => (typeof s === 'string' ? s : s.skill)).filter((id) => SKILL_FIELDS[id] && SKILL_FIELDS[id].main);
    if (!ids.length) return 1;
    let t = 0;
    for (const id of ids) t += demand(id);
    return t / ids.length;
  }

  function layoffs() {
    let p = 0;
    for (const s of S.market.shocks) p += s.layoffs || 0;
    return p;
  }

  function news(k, skill, id, v) {
    const n = S.market.news;
    const entry = { h: S.hour, k, skill: skill || null, id: id || null, v: v === undefined || v === null ? null : r3(v) };
    n.push(entry);
    while (n.length > MARKET_NEWS_MAX) n.shift();
    Bus.emit('market', { news: entry });
    return entry;
  }

  function ensure() {
    const M = S.market;
    if (!M.demand || typeof M.demand !== 'object') M.demand = {};
    if (!Array.isArray(M.shocks)) M.shocks = [];
    if (!Array.isArray(M.news)) M.news = [];
    if (!M.seen || typeof M.seen !== 'object') M.seen = {};          // CONTRACT: new field
    if (!Array.isArray(M.started)) {                                  // CONTRACT: new field
      M.started = [];
      // the shocks already over at this state's date never start late (a fixture, an old save)
      for (const s of MARKET.shocks) if (Cal.parse(s.from) + s.months * MONTH_H <= S.hour) M.started.push(s.id);
    }
    if (!Array.isArray(M.steps)) M.steps = [];                        // CONTRACT: new fields
    if (!Array.isArray(M.opens)) M.opens = [];
    if (M.remote === undefined) M.remote = null;
    if (!Array.isArray(M.history)) {
      // an old state: the history before its date is caught up quietly (its steps still fading, its options, the
      // remote share), so nothing of it comes again
      M.history = [];
      for (const x of EVENTS) if (x.at < S.hour - 24) applyEvent(x.e, x.at, true);
    }
    if (SKILL_IDS.some((id) => typeof M.demand[id] !== 'number')) compute();
    for (const id of SKILL_IDS) if (typeof M.seen[id] !== 'number') M.seen[id] = M.demand[id];
  }

  function month() {
    ensure();
    const M = S.market;
    const x = scale();
    const before = M.shocks.length;
    M.shocks = M.shocks.filter((s) => s.until > S.hour);
    if (before && !M.shocks.length) news('shock', null, 'calm', 0);
    for (const s of MARKET.shocks) {
      if (M.started.indexOf(s.id) >= 0 || Cal.parse(s.from) > S.hour) continue;
      // a shock a history event starts waits for its day (a month late at most, if the event never came)
      if (BY_EVENT.has(s.id) && Cal.parse(s.from) + MONTH_H > S.hour) continue;
      startShock(s);
    }
    // Hard: a small dip on a few skills now and then
    if (S.difficulty === 'hard' && Rng.chance(MARKET_HARD_SHOCK.chance)) {
      const pool = SKILL_IDS.filter((id) => SKILL_FIELDS[id] && SKILL_FIELDS[id].main && Skills.isOpen(id));
      const skills = {};
      for (let i = 0; i < MARKET_HARD_SHOCK.skills && pool.length; i++) {
        const k = pool.splice(Rng.int(0, pool.length - 1), 1)[0];
        skills[k] = -r3(Rng.range(MARKET_HARD_SHOCK.size[0], MARKET_HARD_SHOCK.size[1]));
      }
      M.shocks.push({ id: 'dip-' + Cal.ym(S.hour), from: S.hour, until: S.hour + Rng.int(MARKET_HARD_SHOCK.months[0], MARKET_HARD_SHOCK.months[1]) * MONTH_H,
        all: 0, skills, layoffs: 0 });
    }
    compute();
    // a news line for each skill that moved far enough since its last one
    for (const id of SKILL_IDS) {
      if (!Skills.isOpen(id) || !SKILL_FIELDS[id] || !SKILL_FIELDS[id].chart) continue;
      const v = M.demand[id], was = M.seen[id];
      if (Math.abs(v - was) < MARKET_NEWS_STEP) continue;
      M.seen[id] = v;
      const up = v > was;
      news(up ? 'hot' : 'cooling', id, null, v);
      Events.feed('market', up ? 'Hot: companies want more {skill}' : 'Cooling: fewer jobs want {skill}', { skill: id });
    }
  }

  function tags() {
    const y = yearNow();
    const out = {};
    for (const id of SKILL_IDS) {
      const d = demand(id) - curve(id, y - 1);
      out[id] = !Skills.isOpen(id) ? null : d >= MARKET_TREND ? 'hot' : d <= -MARKET_TREND ? 'cooling' : null;
    }
    return out;
  }

  function chart(opts) {
    const o = opts || {};
    const now = yearNow();
    const from = o.from || 2010, to = o.to || now;   // up to today unless asked further (the forecast)
    const series = {};
    for (const s of SKILLS) {
      const id = s.id;
      if (!SKILL_FIELDS[id] || !SKILL_FIELDS[id].chart) continue;
      const opens = Cal.yearF(Cal.parse(s.opens || '2010'));
      const pts = [];
      for (let y = Math.max(from, Math.ceil(opens * 4) / 4); y <= to + 1e-9; y += 0.25) {
        let v = curve(id, y);
        if (y <= now) for (const sh of MARKET.shocks) {
          const a = Cal.yearF(Cal.parse(sh.from)), b = a + sh.months / 12;
          if (y >= a && y < b) v += ((sh.all || 0) + ((sh.skills && sh.skills[id]) || 0)) * scale();
        }
        if (y <= now) for (const ev of EVENTS) {
          const a = Cal.yearF(ev.at);
          if (ev.e.market && ev.e.market[id] && y >= a) v += ev.e.market[id] * Math.max(0, 1 - (y - a) * 12 / MARKET_STEP_MONTHS);
        }
        pts.push([Math.round(y * 100) / 100, r3(clamp(v))]);
      }
      if (now >= opens && now <= to) pts.push([Math.round(now * 100) / 100, demand(id)]);
      pts.sort((a, b) => a[0] - b[0]);
      series[id] = pts;
    }
    const hero = {};
    for (const id of Object.keys(series)) hero[id] = S.skills[id] ? S.skills[id].lvl : 0;
    return { from, to, now: Math.round(now * 100) / 100, forecastFrom: MARKET.forecastFrom, series, hero, tags: tags(), news: S.market.news.slice() };
  }

  return { ensure, month, day, demand, curve, juniors, stackDemand, layoffs, forecast, tags, chart, lerp, remoteShare, opened };
})();
