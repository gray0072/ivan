'use strict';

// Sky Hub — the services' ladder and the systems (SPEC.md › Hands, people, automation): each service's level
// (game.domains[id] 0 by hand · 1 people · 2 a system · 3 integrated, opened at the ranks of LEVEL_RANK), changing it
// (`check` → what it costs and does, `setLevel`: a team hired with its recruiting, a system bought at its price — the
// jobs it frees are let go with their severance or retrained for other work —, a system dropped for a team again, a
// team let go), who does a service's tasks now (`route`: the system, the team as far as its absence and strikes let
// it, the player's tray), the systems' licences and IT jobs, their breakdowns on the played day (a mean time between
// breakdowns, × the difficulty's trouble, IT's morale and chief), failed updates at dawn, power cuts (none for the
// systems with a backup power station built), an integrated system's failure taking every other integrated one down
// with it, the drill (выучка, %: how well the staff still know the manual way; it fades every month, a drill day
// brings it back) that decides how a broken system's work is done meanwhile, each service's share of the month's
// efficiency, and the payback of the next system at today's traffic and at double (`payback`). Records:
// game.systems[id] = { since, drill, fails, downMin, how } for a service at level 2–3; the played day's breakdowns in
// game.day.down[id] = { why, from, until, by }, its scheduled troubles in game.day.sched, minutes down in
// game.day.downMin. Used by sim/tasks.js, sim/pace.js, sim/month.js, sim/finance.js, sim/actions.js, sim/cheats.js and
// the Ops centre. Events: levelSet { dom, from, to, how, cost, freed }, cantLevel { dom, to, reason }, systemDown { dom,
// why: 'breakdown' | 'update' | 'power' | 'linked', until, by }, systemUp { dom }, powerCut { saved, systems },
// drill { dom, cost }. Round 7 · group B: `jobsADay` (a service's tasks a day) and `busiest` (the service to hand to the first team). Round 6 · group 2: `failure` (what a system down means now) and `remedies` (what helps). Round 6 · group 8: the technical service (sim/service.js) divides the chance of a breakdown and of a failed update (`mtbfK`, `dawn`) and shortens their repair (`fail`; a power cut is the grid's, untouched), `remedies` lists its express repair (`{ id: 'repair' }`) and the standing service (`{ id: 'service' }`), `night` logs the played day's failures.
// Round 7 · Л (the owner: "the integrated one goes down and all 13 are down at once"): the backup servers (sim/service.js `Redundancy`) make breakdowns and failed
// updates rarer and keep an integrated failure to its own service (`fail` takes no linked ones), `remedies` lists them (`{ id: 'backup', shared }`); the drill
// shortens a breakdown and a failed update (`drillFix`); the record keeps `last` ({ m, t }: the last time the service stopped) and `risk(dom)` is a system's
// row on the Services screen: its failures a year, the times its service stops, how many one failure stops.

const Systems = {
  level(dom) { return (game.domains && game.domains[dom]) || 0; },
  rec(dom) { return (game.systems && game.systems[dom]) || null; },
  def(dom, lv) { return DOMAINS[dom].levels[lv === undefined ? this.level(dom) : lv]; },
  // the services there are in this country (snow and de-icing only where it snows)
  ids() { return Object.keys(DOMAINS).filter((k) => !DOMAINS[k].snowOnly || countryDef().snow); },
  // the services at level 2–3
  list() { return this.ids().filter((k) => this.level(k) >= 2); },
  drillOf(dom) { const r = this.rec(dom); return r ? r.drill : 100; },
  down(dom) {
    const d = game.day, x = d && d.down && d.down[dom];
    return x && game.clock < x.until ? x : null;
  },
  itJobs() { let n = 0; for (const k of this.list()) n += this.def(k).it || 0; return n; },
  licences() { let m = 0; for (const k of this.list()) m += (this.def(k).month || 0) * countryDef().price; return Math.round(m); },
  // the backup power station keeps the systems going in a power cut
  backup() { return game.buildings.some((b) => b.type === 'power' && !b.build); },

  // ── the ladder ──
  // why level `to` cannot be had now, or null
  locked(dom, to) {
    const D = DOMAINS[dom];
    if (!D || !D.levels[to]) return tr('No such level');
    if (D.snowOnly && !countryDef().snow) return tr('Only in countries with snow');
    if (to > this.level(dom) && game.rank < LEVEL_RANK[to]) return Lacks.locked(LEVEL_RANK[to]);
    return null;
  },
  // what going to level `to` costs and does: { ok, reason, from, to, price, hire, severance, retrain, refund, cost,
  // jobs: { from, to }, freed, how, monthly: { from, to } (the service's wages, IT and licence a month) }
  // how: 'retrain' (the jobs freed retrained for other work) or 'fire' (let go with their severance)
  check(dom, to, how) {
    const D = DOMAINS[dom];
    to = to | 0;
    how = how === 'fire' ? 'fire' : 'retrain';
    const out = { ok: false, reason: null, from: this.level(dom), to, price: 0, hire: 0, severance: 0, retrain: 0, refund: 0, cost: 0,
      jobs: { from: 0, to: 0 }, freed: 0, how, monthly: { from: 0, to: 0 } };
    if (!D) { out.reason = tr('No such service'); return out; }
    const from = out.from;
    out.reason = this.locked(dom, to);
    if (!out.reason && to === from) out.reason = tr('Already at this level');
    if (!out.reason && People.striking(dom)) out.reason = tr('Not during a strike');
    const jf = People.jobsAt(dom, from), jt = People.jobsAt(dom, to);
    out.jobs = { from: jf, to: jt };
    out.monthly = { from: this.monthlyAt(dom, from), to: this.monthlyAt(dom, to) };
    const pm = countryDef().price;
    for (let lv = Math.max(2, from + 1); lv <= to; lv++) out.price += Math.round((D.levels[lv].price || 0) * pm);
    for (let lv = Math.max(2, to + 1); lv <= from; lv++) out.refund += Math.round((D.levels[lv].price || 0) * pm * DEMOLISH_REFUND);
    if (jt > jf) out.hire = Math.round((jt - jf) * HIRE_COST * countryDef().wage);
    out.freed = Math.max(0, jf - jt);
    if (out.freed) {
      if (how === 'fire') out.severance = People.severance(dom, out.freed);
      else out.retrain = People.retrainCost(out.freed);
    }
    // a department closed: its chief is paid off
    if (to === 0 && People.has(dom)) out.severance += People.chiefSalary(dom) * CHIEF_SEVERANCE_MONTHS;
    out.cost = out.price + out.hire + out.severance + out.retrain - out.refund;
    if (!out.reason && out.cost > 0 && game.money < out.cost) out.reason = tr('Not enough money');
    out.ok = !out.reason;
    return out;
  },
  // a service's people, IT and licence a month at a level (with today's traffic or another)
  monthlyAt(dom, lv, traffic) {
    if (!lv) return 0;
    const L = this.def(dom, lv), d = People.dept(dom), it = People.dept('it');
    let m = People.jobsAt(dom, lv, traffic) * People.wage() * (d ? d.wageX : 1);
    if (lv >= 2) m += (L.it || 0) * IT_WAGE_X * People.wage() * (it ? it.wageX : 1) + (L.month || 0) * countryDef().price;
    return Math.round(m);
  },
  setLevel(dom, to, how) {
    const c = this.check(dom, to, how);
    if (!c.ok) { GameEvents.emit('cantLevel', { dom, to, reason: c.reason }); return Object.assign({}, c, { ok: false }); }
    const from = c.from;
    if (c.price) Finance.spend('systems', c.price);
    if (c.hire) Finance.spend('hiring', c.hire);
    if (c.severance) Finance.spend('severance', c.severance);
    if (c.retrain) Finance.spend('retraining', c.retrain);
    if (c.refund) Finance.earn('refund', c.refund);
    game.domains[dom] = to;
    if (to === 0) People.close(dom);
    else if (to === 1) People.newTeam(dom);
    else People.open(dom);
    if (c.freed) { if (c.how === 'fire') People.laidOff(dom, c.freed); else People.retrained(dom, c.freed); }
    // the system's record: a new one starts with the drill its people bring
    if (to >= 2) {
      if (!game.systems[dom]) {
        const drill = from === 1 ? (c.how === 'fire' ? DRILL_FIRED : DRILL_RETRAINED) : DRILL_FROM_HANDS;
        game.systems[dom] = { since: game.month, drill, fails: 0, downMin: 0, how: from === 1 ? c.how : 'none' };
      }
    } else delete game.systems[dom];
    if (to < 2 && game.day && game.day.down) delete game.day.down[dom];
    People.syncIT();
    People.updateMeter();
    GameEvents.emit('levelSet', { dom, from, to, how: c.how, cost: c.cost, freed: c.freed });
    return c;
  },

  // ── who does a task (sim/tasks.js): null = the player's tray, else { by: 'team' | 'system', delay, right } ──
  // the roll that decides it: one per flight and kind for the day (so sim/pace.js can see a task coming to the tray
  // before it comes), one per half hour for a terminal's queue
  roll(kind, target) {
    const flight = kind === 'stand' || kind === 'turn';
    return hash2(flight ? 0 : Math.floor(game.clock / 30), hashString(kind + ':' + target), game.month * 7919 + game.seed);
  },
  route(dom, kind, target) {
    const lv = this.level(dom);
    if (!lv) return null;
    const roll = this.roll(kind, target);
    if (lv >= 2) {
      const L = this.def(dom, lv);
      if (!this.down(dom)) return { by: 'system', delay: L.delay, right: L.right };
      // a broken system: its staff by hand, as far as their drill lets them
      const drill = this.drillOf(dom) / 100;
      if (roll >= drill) return null;
      const w = People.work(dom, this.def(dom, 1));
      return { by: 'team', delay: w.delay * (2 - drill), right: w.right * (0.5 + 0.5 * drill) };
    }
    if (!People.ready(dom) || roll >= People.capacity(dom)) return null;
    const w = People.work(dom);
    return { by: 'team', delay: w.delay, right: w.right };
  },
  // this task would come to the player's tray now (sim/pace.js: the busy pace before it appears)
  toTray(kind, target) { return this.route(TASK_DOMAIN[kind], kind, target) === null; },

  // ── the month's efficiency of a service (sim/month.js) ──
  eff(dom) {
    const D = DOMAINS[dom], lv = this.level(dom), L0 = D.levels[0].eff;
    if (!lv) return L0;
    const L1 = D.levels[1].eff;
    if (lv === 1) {
      if (!People.ready(dom)) return L0;
      const d = People.dept(dom), skillK = 0.8 + 0.2 * (d ? d.skill : SKILL_START) / 100;
      return L0 + (L1 - L0) * People.capacity(dom) * skillK;
    }
    const dd = game.day, down = dd && dd.downMin ? clamp((dd.downMin[dom] || 0) / (DAY_END - DAY_START), 0, 1) : 0;
    const fb = L0 + (L1 - L0) * this.drillOf(dom) / 100;
    return D.levels[lv].eff * (1 - down) + fb * down;
  },
  effAll() {
    const ids = this.ids();
    return ids.reduce((s, k) => s + this.eff(k), 0) / ids.length;
  },

  // ── (round 7 · group B) the tasks a day of a service, and the service to hand to a team first ──
  // the last played day's jobs of a service, or today's so far when that is more (playtest round 4 · D47: the Ops centre's "tasks a day by hand ≈ N")
  jobsADay(dom) {
    const a = (game.stats && game.stats.jobs && game.stats.jobs[dom]) || 0, b = (game.day && game.day.st && game.day.st.jobs && game.day.st.jobs[dom]) || 0;
    return Math.max(a, b);
  },
  // the service still by hand, with tray tasks, whose team can be hired now, that has the most tasks a day: { dom, n } (n is 0 before a day was played;
  // ties go by the order of the list), or null when no team can be hired (before rank LEVEL_RANK[1], or every such service has one). The Ops centre's callout,
  // the team hint, the rank card, Departments and the advice all name this one
  busiest() {
    let best = null;
    for (const k of this.ids()) {
      if (this.level(k) !== 0 || !DOMAINS[k].tasks.length || this.locked(k, 1)) continue;
      const n = this.jobsADay(k);
      if (!best || n > best.n) best = { dom: k, n };
    }
    return best;
  },

  // ── breakdowns on the played day ──
  // the dawn (Day.begin): a failed update, a power cut, scheduled for their minute
  dawn() {
    const d = game.day;
    if (!d) return;
    d.down = d.down || {};
    d.downMin = d.downMin || {};
    d.sched = [];
    const list = this.list();
    if (!list.length) return;
    const r = seededRandom(hashString('systems:' + game.seed + ':' + game.month)), trouble = diff().trouble;
    for (const k of list) {
      if (r() < UPDATE_FAIL * trouble * People.perk('it', 'update') * TechService.failK() * Redundancy.failK()) d.sched.push({ at: DAY_START + Math.round(r() * 120), kind: 'update', dom: k });
    }
    if (r() < POWER_CUT_CHANCE * trouble) d.sched.push({ at: DAY_START + 60 + Math.round(r() * (DAY_END - DAY_START - 180)), kind: 'power' });
    d.sched.sort((a, b) => a.at - b.at);
  },
  // the factor on the time between breakdowns: IT's chief and its morale, and the technical service's level (round 6 · group 8: its
  // preventive maintenance divides the chance of a breakdown; `lv` another level, for the card's forecast)
  mtbfK(lv, red) {
    const it = People.dept('it'), morale = it ? it.morale : MORALE_START;
    return People.perk('it', 'mtbf') / (1 + Math.max(0, IT_LOW_MORALE - morale) / IT_LOW_MORALE) / TechService.failK(lv) / Redundancy.failK(red);   // (round 7 · Л: and the backup servers, `red` another state)
  },
  // (round 7 · Л) a breakdown or a failed update is mended sooner when the staff know the fallback: × (1 − DRILL_FIX_CUT × the drill)
  drillFix(dom) { return 1 - DRILL_FIX_CUT * this.drillOf(dom) / 100; },
  // (round 7 · Л) the risk of one system for the Services screen: { fails (its own breakdowns and failed updates a year), stopped (times a year its
  // service stops: with the other integrated systems' failures too, when there is no backup), atOnce (services one of its failures stops), last ({ m, t }
  // the last time it stopped, or null) } — null for a service that is not a system
  risk(dom) {
    if (this.level(dom) < 2) return null;
    const f = TechService.forecast(), own = f.by[dom] || 0, r = this.rec(dom);
    const shared = this.level(dom) >= 3 && f.integ > 1;
    const stopped = shared ? this.list().filter((k) => this.level(k) >= 3).reduce((s, k) => s + (f.by[k] || 0), 0) : own;
    return { fails: own, stopped, atOnce: shared ? f.integ : 1, last: r && r.last ? r.last : null };
  },
  // (round 7 · Л) the breakdowns and failed updates a year of a service's system at level `lv` (2–3), with the technical service and the backup the airport
  // has: the ladder's detail before it is bought (the forecast's own number once it is)
  failsAt(dom, lv) {
    const L = this.def(dom, lv);
    if (!L || !L.mtbf) return 0;
    const f = TechService.forecast(), trouble = diff().trouble, hours = (DAY_END - DAY_START) / 60;
    return (trouble / (L.mtbf * this.mtbfK()) * hours / (f.block || 1) + f.upd1) * MONTHS_PER_YEAR;
  },
  // every step of the played day: repairs, the scheduled troubles, random breakdowns, the minutes down
  step(t) {
    const d = game.day;
    if (!d) return;
    if (!d.down) d.down = {};
    if (!d.downMin) d.downMin = {};
    // (round 7 · Л) the systems back at one moment say so together: `n` of them, this one the `i`-th (ui/news.js makes one line of them)
    const up = Object.keys(d.down).filter((k) => t >= d.down[k].until);
    up.forEach((k, i) => { delete d.down[k]; GameEvents.emit('systemUp', { dom: k, n: up.length, i }); });
    while (d.sched && d.sched.length && d.sched[0].at <= t) {
      const s = d.sched.shift();
      if (s.kind === 'power') this.powerCut(t);
      else if (this.level(s.dom) >= 2) this.fail(s.dom, 'update', UPDATE_FIX_MIN, t);
    }
    const list = this.list();
    if (!list.length) return;
    const trouble = diff().trouble, mk = this.mtbfK();
    // (session 4 · A2: one trouble at a time — no random breakdown while a system is already down, so the tasks that
    // come back to the tray do not pile up from two at once)
    const calm = !Object.keys(d.down).length;
    for (const k of list) {
      if (d.down[k]) { d.downMin[k] = (d.downMin[k] || 0) + DAY_STEP; continue; }
      if (!calm) continue;
      const L = this.def(k), p = DAY_STEP / (L.mtbf * 60 * mk) * trouble;
      if (hash2(Math.round(t * 4), hashString('fail:' + k), game.month * 104729 + game.seed) < p) this.fail(k, 'breakdown', 0, t);
    }
  },
  // a system goes down for `minutes` (its fix time by default); an integrated one takes the other integrated ones with it
  fail(dom, why, minutes, t) {
    const d = game.day;
    if (!d || this.level(dom) < 2 || this.down(dom)) return false;
    t = t === undefined ? game.clock : t;
    if (!d.down) d.down = {};
    // (round 6 · group 8) the technical service shortens a breakdown and a failed update (not the grid's power cut)
    // (round 7 · Л) and the drill: staff who know the fallback restart it sooner
    const L = this.def(dom), base = minutes || Math.round(L.fix * People.perk('it', 'fix')), external = why === 'power' || why === 'cyber', fixK = external ? 1 : TechService.fixK();   // a power cut and a cyber attack come from outside: the service neither prevents nor shortens them
    const drilled = external ? base : Math.round(base * this.drillFix(dom));
    const length = Math.max(1, Math.round(drilled * fixK)), until = t + length, short = drilled - length;   // `short`: what the technical service took off
    d.down[dom] = { why, from: t, until, by: null, short, express: false };
    if (!external) TechService.noteFail(length, short);
    const r = this.rec(dom);
    if (r) { r.fails++; r.last = { m: game.month, t: Math.round(t) }; }      // (round 7 · Л: the Services row's "last: …")
    const linked = [];
    // (round 7 · Л) the backup servers keep the other integrated systems going: the failure stops only its own service
    if (this.level(dom) >= 3 && why !== 'power' && !Redundancy.on()) {
      for (const k of this.list()) {
        if (k === dom || this.level(k) < 3 || this.down(k)) continue;
        d.down[k] = { why: 'linked', from: t, until, by: dom };
        if (this.rec(k)) { this.rec(k).fails++; this.rec(k).last = { m: game.month, t: Math.round(t) }; }
        linked.push(k);
      }
    }
    GameEvents.emit('systemDown', { dom, why, until, by: null, linked, short });
    for (const k of linked) GameEvents.emit('systemDown', { dom: k, why: 'linked', until, by: dom, linked: [], short: 0 });
    return true;
  },
  // (round 6 · group 2) what a system that is down means now, for the screens (ui/news.js failureText, the HUD's badge, the
  // Ops centre): { dom, why, by, from, until, left (minutes to the repair), drill (%), tray (the share of its tasks that
  // come to the player's tray: the staff's drill covers the rest, `route`), tasks (the service has tasks at all), linked
  // (the services taken down with it), remedies } — null when it is up
  failure(dom) {
    const x = this.down(dom);
    if (!x) return null;
    const drill = this.drillOf(dom), d = game.day;
    return { dom, why: x.why, by: x.by, from: x.from, until: x.until, left: Math.max(0, Math.round(x.until - game.clock)), drill: Math.round(drill),
      tray: clamp(1 - drill / 100, 0, 1), tasks: DOMAINS[dom].tasks.length > 0, short: x.short || 0, express: !!x.express,
      linked: Object.keys(d.down).filter((k) => d.down[k].by === dom && game.clock < d.down[k].until), remedies: this.remedies(dom) };
  },
  // what the player can do about a failing system: a drill day (now: the next failure costs fewer tasks), IT's chief and
  // morale (the next ones come more rarely and are fixed sooner); round 6 · group 8: the technical service (sim/service.js) —
  // { id: 'repair', cost, ok, reason, save (minutes), until } an express repair of this failure now (a refusal says what is lacking),
  // { id: 'service', level, next } the standing answer: preventive maintenance and quicker repairs for the next ones;
  // round 7 · Л: { id: 'backup', shared, price } the backup servers — right after the repair for an integrated failure that takes the others with it (the
  // HUD badge's tip reads the first help), for a lone one after the technical service, once the airport has its first level (one remedy at a time to read)
  remedies(dom) {
    const out = [], c = this.drillCheck(dom), x = this.down(dom);
    const by = x && x.why === 'linked' ? x.by : dom, shared = this.level(by) >= 3 && this.list().filter((k) => this.level(k) >= 3).length > 1;
    const bk = Redundancy.open() && !Redundancy.on() ? { id: 'backup', shared, price: Redundancy.price() } : null;
    if (x && x.why !== 'power' && x.why !== 'cyber' && x.why !== 'linked') { const e = TechService.expressCheck(dom); out.push({ id: 'repair', cost: e.cost, ok: e.ok, reason: e.reason, save: e.save, until: e.until }); }
    if (bk && shared) out.push(bk);
    if (this.drillOf(dom) < 100) out.push({ id: 'drill', cost: c.cost, ok: c.ok, reason: c.reason });
    if (TechService.level() < SERVICE_LEVELS.length - 1) out.push({ id: 'service', level: TechService.level(), open: TechService.open() });
    if (bk && !shared && TechService.level() >= 1) out.push(bk);
    out.push({ id: 'it', cost: 0, ok: true, reason: null });
    return out;
  },
  // a power cut: every system down, unless the backup power station runs them
  powerCut(t) {
    const list = this.list();
    if (!list.length) return false;
    const saved = this.backup();
    if (!saved) for (const k of list) this.fail(k, 'power', POWER_CUT_MIN, t);
    GameEvents.emit('powerCut', { saved, systems: list.length });
    return true;
  },
  // the night: the drill fades, the minutes down are kept → { down: { dom: minutes down today }, drill: { dom: % } }
  night() {
    const d = game.day, out = { down: {}, drill: {} };
    TechService.night();
    for (const k of this.list()) {
      const r = this.rec(k);
      if (!r) continue;
      const m = d && d.downMin ? d.downMin[k] || 0 : 0;
      if (m) out.down[k] = m;
      r.downMin += m;
      r.drill = Math.max(0, r.drill - DRILL_DECAY);
      out.drill[k] = r.drill;
    }
    return out;
  },
  // a drill day: the staff practise the manual way again
  drillCheck(dom) {
    if (this.level(dom) < 2) return { ok: false, reason: tr('No system here'), cost: 0 };
    if (this.drillOf(dom) >= 100) return { ok: false, reason: tr('The staff know the manual way'), cost: 0 };
    const cost = Math.round(DRILL_COST * countryDef().wage);
    if (game.money < cost) return { ok: false, reason: tr('Not enough money'), cost };
    return { ok: true, reason: null, cost };
  },
  drill(dom) {
    const c = this.drillCheck(dom);
    if (!c.ok) return c;
    Finance.spend('drills', c.cost);
    this.rec(dom).drill = 100;
    GameEvents.emit('drill', { dom, cost: c.cost });
    return c;
  },

  // ── payback (the system's card) ──
  // the next system of a service against what it replaces (a system against the team; integrated against the system),
  // at today's traffic and at double (or at `traffic`): { dom, to, base, price, now, double }, each
  // { traffic, before, after (a month), saving, months (Infinity: never), pays (within PAYBACK_NEVER) }
  payback(dom, traffic) {
    const lv = this.level(dom), to = lv >= 2 ? lv + 1 : 2, base = to - 1;
    const D = DOMAINS[dom];
    if (!D || !D.levels[to]) return null;
    const price = Math.round(D.levels[to].price * countryDef().price);
    const t0 = traffic || People.traffic();
    const at = (t) => {
      const before = this.monthlyAt(dom, base, t), after = this.monthlyAt(dom, to, t), saving = before - after;
      const months = saving > 0 ? price / saving : Infinity;
      return { traffic: t, before, after, saving, months, pays: months <= PAYBACK_NEVER };
    };
    const dbl = { flights: t0.flights * 2, pax: t0.pax * 2, intl: t0.intl * 2 };
    return { dom, to, base, price, now: at(t0), double: at(dbl) };
  }
};
