'use strict';

// Sky Hub — the technical service (round 6 · group 8; SPEC.md › "Playtest round 6 · group 8"; the ladder is data/service.js, the
// numbers SERVICE_* in constants.js). The owner: "at ranks 4 and 5 there are many failures of the systems: a repair service, or
// some way to reduce them". Three levels bought in the Ops centre from rank SERVICE_RANK, with a crew that grows with the systems
// it looks after (wages) and spare parts (a monthly sum):
//   · preventive maintenance — `failK`: × the chance of a breakdown and of a failed update (Systems.step, Systems.dawn);
//   · a quicker repair — `fixK`: × the minutes a breakdown or a failed update takes (Systems.fail); a power cut is the grid's and a cyber attack comes
//     from outside: neither is rarer or shorter (the backup power station is the answer to the first);
//   · an express repair of a failure that has happened — `expressCheck` / `express`: the crew mends it in SERVICE_EXPRESS_MIN
//     minutes for a price per minute saved; an integrated failure's linked systems come back with their cause.
// game.service = { level, since (month), saved (game minutes of repair the service has cut, with the express ones), express (how
// many express repairs), spent (the express repairs' money), log: [{ m, n (breakdowns and failed updates), min (their minutes) }] for
// the last SERVICE_LOG_MONTHS months } — made at the first look (an old save has none). `forecast(level)` is the expectation the card
// shows (breakdowns a year, minutes to mend) and tools/failures-check.js holds against many played months. No DOM, no sound.
// Used by sim/systems.js (the rates, the repairs, the remedies), sim/finance.js (the wages), sim/advice.js, sim/actions.js, ui/opscenter.js,
// ui/news.js, ui/hints.js and tools/policy.js. Events: serviceSet { from, to, cost }, repaired { dom, cost, save, linked }.

const TechService = {
  fresh() { return { level: 0, since: null, saved: 0, express: 0, spent: 0, log: [] }; },
  state() { if (!game.service) game.service = this.fresh(); return game.service; },
  level() { return game.service ? game.service.level | 0 : 0; },
  def(lv) { return SERVICE_LEVELS[lv === undefined ? this.level() : lv]; },
  open() { return game.rank >= SERVICE_RANK; },
  // the factors of a level (the current one by default)
  failK(lv) { lv = lv === undefined ? this.level() : lv; return lv ? SERVICE_LEVELS[lv].fail : 1; },
  fixK(lv) { lv = lv === undefined ? this.level() : lv; return lv ? SERVICE_LEVELS[lv].fix : 1; },
  expressK(lv) { lv = lv === undefined ? this.level() : lv; return lv ? SERVICE_LEVELS[lv].express : SERVICE_LEVELS[1].express; },

  // ── what it costs a month: the crew (jobs by the systems it looks after) and the parts ──
  jobs(lv, n) {
    if (!lv) return 0;
    n = n === undefined ? Systems.list().length : n;
    return Math.max(SERVICE_CREW_MIN, Math.ceil(n * SERVICE_LEVELS[lv].perSystem - 1e-9));
  },
  monthlyAt(lv, n) { return lv ? Math.round(this.jobs(lv, n) * People.wage() + SERVICE_LEVELS[lv].month * countryDef().price) : 0; },
  monthly() { return this.monthlyAt(this.level()); },

  // ── the ladder ──
  // what going to level `to` costs: { ok, reason, from, to, price, refund, cost, monthly: { from, to }, jobs: { from, to } }; a lower level gives back DEMOLISH_REFUND of what it cost
  check(to) {
    to = to | 0;
    const from = this.level(), pm = countryDef().price;
    const out = { ok: false, reason: null, from, to, price: 0, refund: 0, cost: 0, monthly: { from: this.monthlyAt(from), to: this.monthlyAt(to) }, jobs: { from: this.jobs(from), to: this.jobs(to) } };
    if (!SERVICE_LEVELS[to] || to === from) { out.reason = to === from ? tr('Already at this level') : tr('No such level'); return out; }
    for (let lv = from + 1; lv <= to; lv++) out.price += Math.round(SERVICE_LEVELS[lv].price * pm);
    for (let lv = to + 1; lv <= from; lv++) out.refund += Math.round(SERVICE_LEVELS[lv].price * pm * DEMOLISH_REFUND);
    out.cost = out.price - out.refund;
    if (to > from) {
      if (!this.open()) out.reason = tr('Locked: rank {n}', { n: SERVICE_RANK });
      else if (!Systems.list().length) out.reason = tr('No system to look after yet');
    }
    if (!out.reason && out.cost > 0 && game.money < out.cost) out.reason = tr('Not enough money');
    out.ok = !out.reason;
    return out;
  },
  setLevel(to) {
    const c = this.check(to);
    if (!c.ok) return c;
    const s = this.state();
    if (c.price) Finance.spend('systems', c.price);
    if (c.refund) Finance.earn('refund', c.refund);
    s.level = c.to;
    if (s.since === null && c.to > 0) s.since = game.month;
    GameEvents.emit('serviceSet', { from: c.from, to: c.to, cost: c.cost });
    return c;
  },

  // ── the expectation: what the systems do at a level of the service, a year of played days (a month is one played day) ──
  // { fails (breakdowns + failed updates a year), breakdowns, updates, fix (the minutes a failure lasts on average), down (hours down a year, the failures alone) }
  // The breakdowns are those of Systems.step: a chance DAY_STEP / (mtbf × the factor) × trouble per system, none while a system is down
  // (a renewal process: λ / (1 + λ × the hours a failure lasts) an hour); the failed updates are those of Systems.dawn.
  forecast(lv, n) {
    lv = lv === undefined ? this.level() : lv;
    const list = n === undefined ? Systems.list() : Systems.list().slice(0, n), trouble = diff().trouble, hours = (DAY_END - DAY_START) / 60;
    const fitK = People.perk('it', 'fix'), fx = this.fixK(lv), fk = this.failK(lv), mk = Systems.mtbfK(lv);
    let lam = 0, fixSum = 0;
    for (const k of list) {
      const L = Systems.def(k), l = trouble / (L.mtbf * mk);
      lam += l; fixSum += l * L.fix * fitK * fx;
    }
    const d = lam > 0 ? fixSum / lam : 0;                 // minutes
    const brk = lam * hours / (1 + lam * d / 60);          // breakdowns a played day
    const upd = list.length * UPDATE_FAIL * trouble * People.perk('it', 'update') * fk;
    const fix = brk + upd > 0 ? (brk * d + upd * UPDATE_FIX_MIN * fx) / (brk + upd) : 0;
    return { fails: (brk + upd) * MONTHS_PER_YEAR, breakdowns: brk * MONTHS_PER_YEAR, updates: upd * MONTHS_PER_YEAR, fix: Math.round(fix), down: (brk + upd) * MONTHS_PER_YEAR * fix / 60 };
  },
  // the breakdowns and failed updates of the last `months` months of the log, and the minutes they took (the played months only)
  history(months) {
    const log = this.state().log.slice(-(months || SERVICE_LOG_MONTHS));
    return { months: log.length, n: log.reduce((s, e) => s + e.n, 0), min: log.reduce((s, e) => s + e.min, 0) };
  },
  // a failure has started (Systems.fail): count it for the played day; `short` the minutes the service took off its repair
  noteFail(minutes, short) {
    const d = game.day;
    if (!d) return;
    d.nFail = (d.nFail || 0) + 1;
    d.minFail = (d.minFail || 0) + minutes;
    if (short > 0) this.state().saved += short;
  },
  // the night: the played day's failures go into the log
  night() {
    const d = game.day, s = this.state();
    if (!d) return;
    s.log.push({ m: game.month, n: d.nFail || 0, min: Math.round(d.minFail || 0) });
    if (s.log.length > SERVICE_LOG_MONTHS) s.log.splice(0, s.log.length - SERVICE_LOG_MONTHS);
  },

  // ── the express repair of a failure that has happened ──
  // → { ok, reason, cost, save (minutes it takes off), left (minutes to the end now), until (the new end) }
  expressCheck(dom) {
    const x = Systems.down(dom), out = { ok: false, reason: null, cost: 0, save: 0, left: 0, until: 0 };
    if (!x) { out.reason = tr('It is working'); return out; }
    out.left = Math.max(0, Math.round(x.until - game.clock));
    out.save = Math.max(0, out.left - SERVICE_EXPRESS_MIN);
    out.until = Math.round(game.clock + Math.min(out.left, SERVICE_EXPRESS_MIN));
    out.cost = Math.round(Math.max(SERVICE_EXPRESS_FLOOR, out.save * SERVICE_EXPRESS_PER_MIN * this.expressK()) * countryDef().price);
    if (x.why === 'power') out.reason = tr('A power cut ends when the grid is back');
    else if (x.why === 'cyber') out.reason = tr('The clean-up after a cyber attack cannot be hurried');
    else if (x.why === 'linked') out.reason = tr('Mend {name} first, it takes this one down', { name: tr(Systems.def(x.by).name) });
    else if (!this.level()) out.reason = tr('Needs the technical service');
    else if (x.express) out.reason = tr('The engineers are already on their way');
    else if (out.save < 5) out.reason = tr('It is back in a few minutes anyway');
    else if (game.money < out.cost) out.reason = tr('Not enough money');
    out.ok = !out.reason;
    return out;
  },
  express(dom) {
    const c = this.expressCheck(dom);
    if (!c.ok) return c;
    const d = game.day, x = d.down[dom], linked = [];
    Finance.spend('repairs', c.cost);
    x.until = c.until; x.express = true;
    for (const k of Object.keys(d.down)) if (d.down[k].by === dom && game.clock < d.down[k].until) { d.down[k].until = Math.min(d.down[k].until, c.until); linked.push(k); }
    const s = this.state();
    s.express++; s.spent += c.cost; s.saved += c.save;
    GameEvents.emit('repaired', { dom, cost: c.cost, save: c.save, linked });
    return Object.assign({}, c, { linked });
  }
};
