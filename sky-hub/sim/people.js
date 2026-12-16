'use strict';

// Sky Hub — the people (SPEC.md › Hands, people, automation, › Meters: Staff): a department for every service run
// by people or by a system (its team, or a system's operators) and IT while there are systems, each with its morale,
// fatigue, skill, wage level, union and chief (game.people.depts[id]); a team's jobs grow with the traffic
// (data/domains.js unit / per). Chiefs come as pairs of candidates (two strengths and one weakness each, data/people.js
// CHIEF_TRAITS; a portrait `look` for PortraitArt, made here without the art: seed, country, gender, age, the role's
// outfit, mood); the player hires one, or passes for another pair at the next dawn; a chief retires or is taken by
// another airport. The played day's absence (sick leave by season, morale and fatigue, July's holidays, a winter flu
// wave) decides the share of a team's tasks that come to the player's tray instead (`capacity`); a strike leaves almost
// all of them there; new security, baggage and border staff are vetted VETTING_MONTHS before they count. Every 1–2
// years a union asks for a raise: the player offers a percentage (the union takes it or not: `chance`), a refusal
// risks a strike at the next dawn, as does low morale or people let go. A strike lasts the played day (= the month)
// and ends at the night with the demand given. The Staff meter is the departments' morale weighted by their jobs.
// Deterministic from the game's seed and month. Used by sim/tasks.js (through Systems.route), sim/systems.js,
// sim/finance.js (wages), sim/month.js (the dawn, the night), sim/actions.js, sim/cheats.js and the Departments screen.
// Events: chiefCandidates { dept, cands }, chiefHired { dept, chief }, chiefLeft { dept, chief, why: 'retired' |
// 'poached' | 'dismissed' }, talksDue { talk }, talksAnswered { talk, offer, accepted, chance, strike, auto },
// strikeStart { dept, why: 'talks' | 'morale' | 'layoffs' | 'cheat', demand }, strikeEnd { dept, raise }, holidays
// { share }, fluWave { share }, vettingDone { dept }, trained { dept, cost }.

const People = {
  // game.people of a new game (migrateGame gives it to an older save)
  fresh() {
    return { depts: {}, cands: {}, talks: [], strike: null, strikeNext: null, flu: null, traffic: null, seq: 0, dawn: -1,
      stats: { strikes: 0, talks: 0, refused: 0, hired: 0, fired: 0, retrained: 0, chiefs: 0, chiefsLeft: 0 } };
  },
  // a stable 0..1 number for this month and a key
  rnd(key) { return seededRandom(hashString('people:' + game.seed + ':' + game.month + ':' + key))(); },
  list() { return Object.keys(game.people.depts); },
  has(id) { return !!game.people.depts[id]; },
  dept(id) { return game.people.depts[id] || null; },
  def(id) { return id === 'it' ? DEPT_IT : DOMAINS[id]; },
  // (round 7 · group В, docs/game-ui.md rule 6) a department is called by its service's name everywhere ("Stands", "Turnaround"); its own name
  // ("Stand planning", "Ground handling") is only the subtitle of its card (`unit`)
  name(id) { const d = this.def(id); return d ? d.name : id; },
  unit(id) { const d = this.def(id); return d ? d.dept : id; },
  // the departments of teams (level 1): those that can strike
  teams() { return this.list().filter((id) => id !== 'it' && (game.domains[id] || 0) === 1); },

  // ── the work ──
  // the traffic a team's size follows: { flights (departures a day), pax (departing passengers a day), intl (of them
  // international) } — the last played day's, or an estimate from the airlines before one is played
  traffic() {
    const t = game.people.traffic;
    if (t) return t;
    let flights = 0, intl = 0;
    for (const id of Object.keys(game.airlines || {})) { const al = game.airlines[id]; flights += al.flights; if (Airlines.intl(id)) intl += al.flights; }
    return { flights, pax: flights * 110, intl: intl * 110 };
  },
  // the work a service has with a traffic (its unit: flights, passengers, international passengers a day)
  load(dom, traffic) {
    const D = DOMAINS[dom], t = traffic || this.traffic();
    return D.unit === 'flights' ? t.flights : D.unit === 'intl' ? t.intl : t.pax;
  },
  // jobs of a service at a level with a traffic (level 1 a team, 2–3 a system's operators who reach further)
  jobsAt(dom, lv, traffic) {
    if (!lv) return 0;
    const D = DOMAINS[dom], L = D.levels[lv];
    if (!L || !L.staff) return 0;
    const reach = lv >= 2 ? (L.reach || 1) : 1;
    return Math.ceil(L.staff * Math.max(1, this.load(dom, traffic) / (D.per * reach)) - 1e-9);
  },
  jobs(id) { return id === 'it' ? Systems.itJobs() : this.jobsAt(id, game.domains[id] || 0); },
  wage() { return WAGE_MONTH * countryDef().wage; },
  // one job's wage a month in a department (its wage level from the union's deals)
  jobWage(id) { const d = this.dept(id); return (id === 'it' ? IT_WAGE_X : 1) * this.wage() * (d ? d.wageX : 1); },
  chiefSalary(id) { const d = this.dept(id); return d && d.chief ? Math.round(CHIEF_SALARY * countryDef().wage * (1 + this.perk(id, 'salary'))) : 0; },
  // the wages a month: { depts: { id: { jobs, wages, chief } }, teams (the services' people and chiefs), it, jobs, total }
  wages() {
    const out = { depts: {}, teams: 0, it: 0, jobs: 0, total: 0 };
    for (const id of this.list()) {
      const jobs = this.jobs(id), w = Math.round(jobs * this.jobWage(id)), c = this.chiefSalary(id);
      out.depts[id] = { jobs, wages: w, chief: c };
      if (id === 'it') out.it += w + c; else out.teams += w + c;
      out.jobs += jobs + (c ? 1 : 0);
    }
    out.total = out.teams + out.it;
    return out;
  },

  // ── a department opens, closes ──
  open(id) {
    const p = game.people;
    if (!p.depts[id]) {
      p.depts[id] = { morale: MORALE_START, fatigue: 0, skill: SKILL_START, wageX: 1, bonus: 0, chief: null, since: game.month,
        vetting: null, union: { next: game.month + TALKS_FIRST[0] + Math.floor(this.rnd('first:' + id) * (TALKS_FIRST[1] - TALKS_FIRST[0] + 1)), mood: 60 } };
      this.offer(id);
    }
    return p.depts[id];
  },
  // a team hired anew (the service from the hands, or back from a system): new people, vetted where they must be
  newTeam(id) {
    const d = this.open(id);
    d.skill = Math.min(d.skill, SKILL_START);
    if (DOMAINS[id] && DOMAINS[id].vetting) d.vetting = game.month + VETTING_MONTHS;
    game.people.stats.hired++;
    return d;
  },
  close(id) {
    const p = game.people;
    delete p.depts[id];
    delete p.cands[id];
    p.talks = p.talks.filter((t) => t.dept !== id);
    if (p.strike && p.strike.dept === id) p.strike = null;
    if (p.strikeNext && p.strikeNext.dept === id) p.strikeNext = null;
  },
  // IT exists while a system needs it
  syncIT() {
    if (Systems.itJobs() > 0) this.open('it'); else if (this.has('it')) this.close('it');
  },
  // the vetting of new people: ready to count (security, baggage, the border)
  ready(id) { const d = this.dept(id); return !!d && (d.vetting === null || d.vetting === undefined || game.month >= d.vetting); },

  // ── chiefs ──
  // a perk of the department's chief (CHIEF_TRAITS): a factor (1 with none) or an addition (0 with none)
  MULT: ['absence', 'strike', 'mtbf', 'fix', 'update', 'fatigue', 'poach'],
  perk(id, key) {
    const mult = this.MULT.indexOf(key) >= 0;
    const d = this.dept(id), c = d && d.chief;
    let v = mult ? 1 : 0;
    if (!c) return v;
    for (const t of c.traits) {
      const x = CHIEF_TRAITS[t] && CHIEF_TRAITS[t].perks[key];
      if (x !== undefined) v = mult ? v * x : v + x;
    }
    return v;
  },
  // a candidate for a department's chief: a name of the country, two strengths and one weakness, a portrait's look
  makeChief(id, n) {
    const r = seededRandom(hashString('chief:' + game.seed + ':' + id + ':' + n));
    const N = PEOPLE_NAMES[game.country] || PEOPLE_NAMES.se;
    const gender = r() < 0.5 ? 'f' : 'm';
    const pick = (a) => a[Math.floor(r() * a.length) % a.length];
    const first = pick(N[gender]);
    let last;
    if (N.lastF) { const i = Math.floor(r() * N.lastM.length); last = (gender === 'f' ? N.lastF : N.lastM)[i]; }
    else { last = pick(N.last); if (N.two) { let l2 = pick(N.last); if (l2 === last) l2 = pick(N.last); last += ' ' + l2; } }
    const age = CHIEF_AGE[0] + Math.floor(r() * (CHIEF_AGE[1] - CHIEF_AGE[0] + 1));
    const role = id === 'it' ? 'it' : 'team';
    const fits = (t) => CHIEF_TRAITS[t].for === 'any' || CHIEF_TRAITS[t].for === role;
    const goods = Object.keys(CHIEF_TRAITS).filter((t) => CHIEF_TRAITS[t].good && fits(t));
    const bads = Object.keys(CHIEF_TRAITS).filter((t) => !CHIEF_TRAITS[t].good && fits(t));
    const s1 = pick(goods);
    const s2 = pick(goods.filter((t) => CHIEF_TRAITS[t].group !== CHIEF_TRAITS[s1].group));
    const groups = [CHIEF_TRAITS[s1].group, CHIEF_TRAITS[s2].group];
    const w = pick(bads.filter((t) => groups.indexOf(CHIEF_TRAITS[t].group) < 0));
    const seed = hashString('look:' + game.seed + ':' + id + ':' + n);
    return {
      id: n, first, last, name: first + ' ' + last, gender, age, traits: [s1, s2, w], strengths: [s1, s2], weakness: w,
      salary: Math.round(CHIEF_SALARY * countryDef().wage * (1 + [s1, s2, w].reduce((s, t) => s + (CHIEF_TRAITS[t].perks.salary || 0), 0))),
      look: { seed, country: game.country, gender, age, outfit: this.def(id).outfit, mood: 0.4 }
    };
  },
  // a pair of candidates for a department without a chief (two with different strengths)
  offer(id) {
    const p = game.people;
    const a = this.makeChief(id, ++p.seq);
    let b = this.makeChief(id, ++p.seq);
    for (let k = 0; k < 6 && b.strengths.slice().sort().join() === a.strengths.slice().sort().join(); k++) b = this.makeChief(id, ++p.seq);
    p.cands[id] = { list: [a, b], made: game.month };
    GameEvents.emit('chiefCandidates', { dept: id, cands: p.cands[id].list });
    return p.cands[id].list;
  },
  candidates(id) { const c = game.people.cands[id]; return c ? c.list : []; },
  hireChief(id, i) {
    const d = this.dept(id), c = this.candidates(id)[i];
    if (!d || !c) return null;
    d.chief = Object.assign({}, c, { since: game.month });
    delete game.people.cands[id];
    game.people.stats.chiefs++;
    this.updateMeter();
    GameEvents.emit('chiefHired', { dept: id, chief: d.chief });
    return d.chief;
  },
  // neither: another pair comes at the next dawn
  passChiefs(id) {
    if (!this.has(id) || this.dept(id).chief) return false;
    game.people.cands[id] = { list: [], made: game.month };
    return true;
  },
  chiefLeaves(id, why) {
    const d = this.dept(id), c = d && d.chief;
    if (!c) return;
    d.chief = null;
    game.people.stats.chiefsLeft++;
    GameEvents.emit('chiefLeft', { dept: id, chief: c, why });
    this.offer(id);
  },
  // a chief's age now
  age(c) { return c.age + Math.floor((game.month - (c.since || game.month)) / MONTHS_PER_YEAR); },
  // the department's mood for its portraits, −1..1
  mood(id) { const d = this.dept(id); return d ? clamp((d.morale - 50) / 40, -1, 1) : 0; },

  // ── the played day: absence, strikes ──
  // the share of a department away on the played day: the season, morale and fatigue, July, a flu wave, the chief
  absence(id) {
    const d = this.dept(id);
    if (!d) return 0;
    const m = Calendar.of(game.month).m;
    let a = ABSENCE_BASE * ABSENCE_MONTH[m] * (1 + Math.max(0, 60 - d.morale) / 40 + d.fatigue / 100) * diff().trouble * this.perk(id, 'absence');
    if (m === HOLIDAY_MONTH) a += HOLIDAY_SHARE;
    if (game.people.flu === game.month) a += FLU_SHARE;
    return clamp(a, 0, 0.9);
  },
  away(id) {
    const dd = game.day;
    if (dd && dd.away && dd.away[id] !== undefined) return dd.away[id];
    return this.absence(id);
  },
  // a strike today (from its minute; through the night that ends it)
  striking(id) {
    const s = game.people.strike;
    return !!s && s.dept === id && s.month === game.month && (game.phase === 'night' || game.clock >= s.from);
  },
  // the share of a team's tasks it does itself now (the rest come to the tray)
  capacity(id) {
    if (this.striking(id)) return STRIKE_CAPACITY;
    return clamp(1 - Math.max(0, this.away(id) - ABSENCE_SLACK) * SHORT_K, CAPACITY_MIN, 1);
  },
  // how a team does a task: its level's delay and share of good choices with its skill, fatigue, morale and chief
  work(id, L) {
    const d = this.dept(id);
    L = L || DOMAINS[id].levels[1];
    const skill = d ? d.skill : SKILL_START, fatigue = d ? d.fatigue : 0, morale = d ? d.morale : MORALE_START;
    const delay = L.delay * (1.3 - 0.6 * skill / 100) * (1 + fatigue / 200) * Math.max(0.2, 1 - this.perk(id, 'fast') + this.perk(id, 'slow'));
    const right = clamp(L.right + (skill - 60) / 400 + Math.min(0, morale - 50) / 300 + this.perk(id, 'right'), 0.3, 1);
    return { delay, right };
  },
  // a strike starts now (or at the dawn): only a team (level 1) strikes, one at a time
  canStrike(id) { return this.teams().indexOf(id) >= 0 && !game.people.strike; },
  strike(id, why, demand) {
    if (!this.canStrike(id)) return false;
    const p = game.people;
    p.strike = { dept: id, month: game.month, from: game.phase === 'day' ? game.clock : DAY_START, why, demand: demand || TALKS_DEMAND[1] };
    p.stats.strikes++;
    GameEvents.emit('strikeStart', { dept: id, why, demand: p.strike.demand });
    return true;
  },
  // (round 7 · Л) a team's risk of a strike for the Services screen, from what the sim decides a strike by: { level: 'low' | 'medium' | 'high', why:
  // 'called' (a strike tomorrow), 'morale' (under STRIKE_MORALE a strike may come any month; under STRIKE_RISK_MORALE it is close), 'talks' (the union's
  // talks wait: a refusal may bring a strike), 'soon' (they come in `months`, at most STRIKE_RISK_TALKS), morale, months } — null for a department
  // that is not a team (a system's operators, IT) or one on strike now
  strikeRisk(id) {
    const p = game.people, d = this.dept(id);
    if (!d || this.teams().indexOf(id) < 0 || this.striking(id)) return null;
    const morale = Math.round(d.morale), months = Math.max(0, d.union.next - game.month);
    if (p.strikeNext && p.strikeNext.dept === id) return { level: 'high', why: 'called', morale, months };
    if (d.morale < STRIKE_MORALE) return { level: 'high', why: 'morale', morale, months };
    if (this.talk(id)) return { level: 'medium', why: 'talks', morale, months };
    if (d.morale < STRIKE_RISK_MORALE) return { level: 'medium', why: 'morale', morale, months };
    if (months <= STRIKE_RISK_TALKS) return { level: 'medium', why: 'soon', morale, months };
    return { level: 'low', why: null, morale, months };
  },
  // the team most likely to strike: one of the two biggest (`tasks`: of those with tray tasks, when there are any)
  strikeTarget(key, tasks) {
    let t = this.teams();
    if (tasks && t.some((id) => DOMAINS[id].tasks.length)) t = t.filter((id) => DOMAINS[id].tasks.length);
    if (!t.length) return null;
    return t.slice().sort((a, b) => this.jobs(b) - this.jobs(a) || (a < b ? -1 : 1))[Math.floor(this.rnd(key) * Math.min(2, t.length))];
  },

  // ── the unions ──
  talksGap(id) { return TALKS_EVERY[0] + Math.floor(this.rnd('gap:' + id) * (TALKS_EVERY[1] - TALKS_EVERY[0] + 1)); },
  talk(id) { return game.people.talks.find((t) => t.dept === id) || null; },
  // the chance the union takes an offer (a share, 0.03 = 3 %)
  chance(id, offer) {
    const t = this.talk(id), d = this.dept(id);
    if (!t || !d) return 0;
    if (offer >= t.demand - 1e-9) return 1;
    const k = Math.max(0, offer) / t.demand;
    return clamp(0.1 + 0.8 * k * k + (d.union.mood - 60) / 100 + (1 - this.perk(id, 'strike')) * 0.2, 0, 1);
  },
  // the player's offer to a union → { ok, accepted, chance, strike }; `auto`: the talks ran out unanswered
  answer(id, offer, auto) {
    const p = game.people, t = this.talk(id), d = this.dept(id);
    if (!t || !d) return { ok: false, reason: tr('No talks with this union') };
    offer = clamp(+offer || 0, 0, 0.2);
    const chance = auto ? 0 : this.chance(id, offer);
    const accepted = chance >= 1 || (chance > 0 && this.rnd('talks:' + id + ':' + Math.round(offer * 1000)) < chance);
    p.talks = p.talks.filter((x) => x !== t);
    p.stats.talks++;
    let strike = false;
    if (accepted) {
      d.wageX *= 1 + offer;
      d.bonus += offer >= t.demand - 1e-9 ? 6 + Math.round((offer - t.demand) * 200) : 2;
      d.union.mood = clamp(d.union.mood + 10, 0, 100);
      d.union.next = game.month + this.talksGap(id);
    } else {
      p.stats.refused++;
      d.bonus -= 8;
      d.union.mood = clamp(d.union.mood - 15, 0, 100);
      d.union.next = game.month + TALKS_RETRY;
      if (this.teams().indexOf(id) >= 0 && !p.strikeNext && this.rnd('refused:' + id) < STRIKE_REFUSED * diff().trouble * this.perk(id, 'strike')) {
        p.strikeNext = { dept: id, why: 'talks', demand: t.demand };
        strike = true;
      }
    }
    this.updateMeter();
    GameEvents.emit('talksAnswered', { talk: t, offer, accepted, chance, strike, auto: !!auto });
    return { ok: true, reason: null, accepted, chance, strike };
  },

  // ── what freeing jobs does ──
  // people let go: their severance (paid by the caller), every team's morale and union down, the Neighbours meter
  // down, and a strike may follow at the next dawn
  laidOff(id, jobs) {
    const p = game.people;
    p.stats.fired += jobs;
    for (const k of this.list()) { const d = p.depts[k]; d.bonus -= FIRE_MORALE; d.morale = clamp(d.morale - FIRE_MORALE, 0, 100); d.union.mood = clamp(d.union.mood - FIRE_UNION, 0, 100); }
    game.meters.neighbours = clamp(game.meters.neighbours - Math.min(FIRE_NEIGHBOURS_MAX, FIRE_NEIGHBOURS + FIRE_NEIGHBOURS_JOB * jobs), 0, 100);
    if (!p.strikeNext && !p.strike && this.rnd('layoff:' + id + ':' + jobs) < FIRE_STRIKE * diff().trouble) {
      const who = this.strikeTarget('layoff');
      if (who) p.strikeNext = { dept: who, why: 'layoffs', demand: TALKS_DEMAND[1] };
    }
    this.updateMeter();
  },
  // people retrained for other work: the department's morale up, the others' a little
  retrained(id, jobs) {
    const p = game.people;
    p.stats.retrained += jobs;
    for (const k of this.list()) { const d = p.depts[k], x = k === id ? RETRAIN_MORALE : 1; d.bonus += x; d.morale = clamp(d.morale + x, 0, 100); }
    this.updateMeter();
  },
  severance(id, jobs) { return Math.round(jobs * this.jobWage(id) * SEVERANCE_MONTHS); },
  retrainCost(jobs) { return Math.round(jobs * RETRAIN_COST * countryDef().wage); },
  // training a team: skill up, a little morale
  trainCheck(id) {
    const d = this.dept(id), jobs = d ? this.jobs(id) : 0;
    if (!d || !jobs) return { ok: false, reason: tr('No team to train'), cost: 0 };
    if (d.skill >= SKILL_MAX) return { ok: false, reason: tr('The team knows its work'), cost: 0 };
    const cost = Math.round(TRAIN_COST * jobs * countryDef().wage);
    if (game.money < cost) return { ok: false, reason: tr('Not enough money'), cost };
    return { ok: true, reason: null, cost };
  },
  // (round 7 · Ж) what a training changes, said before the press: { from, to } the skill, `quicker` % off a task's time, `right` points more of the
  // good choices (Infinity-free: the same formula as work()), `morale` +TRAIN_MORALE — null when there is nothing to train
  trainGain(id) {
    const d = this.dept(id);
    if (!d || d.skill >= SKILL_MAX) return null;
    const a = d.skill, b = Math.min(SKILL_MAX, a + TRAIN_SKILL), k = (s) => 1.3 - 0.6 * s / 100;
    return { from: Math.round(a), to: Math.round(b), quicker: Math.round((1 - k(b) / k(a)) * 100), right: Math.round((b - a) / 4), morale: TRAIN_MORALE };
  },
  // the words of trainGain: "Skill 50 → 65: tasks 12 % quicker, 4 % fewer mistakes, morale +3" ('' with nothing to train)
  trainText(id) {
    const g = this.trainGain(id);
    return g ? tr('Skill {a} → {b}: tasks {q} % quicker, {r} % fewer mistakes, morale +{m}', { a: g.from, b: g.to, q: g.quicker, r: g.right, m: g.morale }) : '';
  },
  train(id) {
    const c = this.trainCheck(id);
    if (!c.ok) return c;
    Finance.spend('training', c.cost);
    const d = this.dept(id);
    d.skill = Math.min(SKILL_MAX, d.skill + TRAIN_SKILL);
    d.bonus += TRAIN_MORALE; d.morale = clamp(d.morale + TRAIN_MORALE, 0, 100);
    this.updateMeter();
    GameEvents.emit('trained', { dept: id, cost: c.cost });
    return c;
  },

  // ── the Staff meter ──
  updateMeter() {
    let s = 0, w = 0;
    for (const id of this.list()) { const n = this.jobs(id) + 1; s += this.dept(id).morale * n; w += n; }
    if (w) game.meters.staff = Math.round(s / w * 10) / 10;
  },

  // ── the dawn and the night ──
  // the dawn of a played day (Day.begin): vetting done, a flu wave, July, a strike called, new candidates; the day's
  // absence of each department (game.day.away). Once a month; a day begun again (a load) only gets its absence back.
  dawn() {
    const p = game.people, dd = game.day;
    if (!p || !dd) return;
    const first = p.dawn !== game.month;
    if (first) {
      p.dawn = game.month;
      const m = Calendar.of(game.month).m, any = this.list().length > 0;
      for (const id of this.list()) {
        const d = p.depts[id];
        if (d.vetting !== null && d.vetting !== undefined && game.month >= d.vetting) { d.vetting = null; GameEvents.emit('vettingDone', { dept: id }); }
      }
      if (any && FLU_MONTHS.indexOf(m) >= 0 && p.flu !== game.month && this.rnd('flu') < Math.min(0.9, FLU_CHANCE * diff().trouble)) {
        p.flu = game.month;
        GameEvents.emit('fluWave', { share: FLU_SHARE });
      }
      if (any && m === HOLIDAY_MONTH) GameEvents.emit('holidays', { share: HOLIDAY_SHARE });
      if (p.strikeNext) { const s = p.strikeNext; p.strikeNext = null; this.strike(s.dept, s.why, s.demand); }
      for (const id of this.list()) {
        const c = p.cands[id];
        if (!p.depts[id].chief && (!c || (!c.list.length && game.month > c.made))) this.offer(id);
      }
    }
    dd.away = {};
    for (const id of this.list()) dd.away[id] = this.absence(id);
  },
  // the night (sim/month.js, before the books close): the month's traffic (the teams' size), a strike settled, morale,
  // fatigue and skill, the talks due or run out, a strike called for the dawn, the chiefs' age and the poachers
  night() {
    const p = game.people, dd = game.day;
    if (!p) return {};
    if (dd) {
      let intl = 0;
      for (const f of dd.flights) if (f.intl && f.offBlock !== null) intl += f.checked || 0;
      // a day without departures (a month of building) leaves the estimate from the airlines
      p.traffic = dd.st.dep > 0 ? { flights: dd.st.dep, pax: Math.round(dd.st.paxDep), intl: Math.round(intl) } : null;
    }
    const out = { strikeEnded: null, talks: [], left: [], away: Object.assign({}, dd && dd.away) };
    if (p.strike && p.strike.month <= game.month) {
      const s = p.strike, d = this.dept(s.dept);
      const raise = s.demand * STRIKE_SETTLE;
      if (d) { d.wageX *= 1 + raise; d.union.mood = clamp(d.union.mood + 10, 0, 100); d.bonus -= 4; d.union.next = game.month + this.talksGap(s.dept); }
      p.talks = p.talks.filter((t) => t.dept !== s.dept);
      p.strike = null;
      out.strikeEnded = { dept: s.dept, raise };
      GameEvents.emit('strikeEnd', { dept: s.dept, raise });
    }
    for (const id of this.list()) {
      const d = p.depts[id], away = this.away(id);
      d.fatigue = clamp(d.fatigue + (clamp(away * FATIGUE_AWAY * this.perk(id, 'fatigue'), 0, 100) - d.fatigue) * FATIGUE_DRIFT, 0, 100);
      d.bonus *= MORALE_BONUS_KEEP;
      const target = MORALE_BASE + d.bonus + this.perk(id, 'morale') - d.fatigue * MORALE_FATIGUE + Programmes.moralePts();   // (round 3 · LATE: the staff academy)
      d.morale = clamp(d.morale + (target - d.morale) * MORALE_DRIFT, 0, 100);
      if (this.ready(id)) d.skill = Math.min(SKILL_MAX, d.skill + SKILL_MONTH * (1 + this.perk(id, 'skill')));
      d.union.mood = clamp(d.union.mood + (60 - d.union.mood) * 0.1, 0, 100);
    }
    // talks left unanswered count as a refusal; new ones fall due
    for (const t of p.talks.slice()) if (game.month >= t.until) this.answer(t.dept, 0, true);
    for (const id of this.list()) {
      const d = p.depts[id];
      if (game.month >= d.union.next && !this.talk(id) && !(p.strike && p.strike.dept === id)) {
        const r = this.rnd('demand:' + id);
        const demand = Math.round((TALKS_DEMAND[0] + r * (TALKS_DEMAND[1] - TALKS_DEMAND[0]) + (d.morale < 45 ? 0.02 : 0)) * 200) / 200;
        const talk = { dept: id, demand, until: game.month + TALKS_KEEP, made: game.month };
        p.talks.push(talk);
        out.talks.push(talk);
        GameEvents.emit('talksDue', { talk });
      }
    }
    // an unhappy team strikes
    if (!p.strikeNext) {
      for (const id of this.teams()) {
        if (p.depts[id].morale >= STRIKE_MORALE) continue;
        if (this.rnd('morale:' + id) < STRIKE_MORALE_CHANCE * diff().trouble * this.perk(id, 'strike')) { p.strikeNext = { dept: id, why: 'morale', demand: TALKS_DEMAND[1] }; break; }
      }
    }
    // the chiefs: a pension, a poacher
    for (const id of this.list()) {
      const d = p.depts[id], c = d.chief;
      if (!c) continue;
      if (this.age(c) >= CHIEF_RETIRE_AGE) { this.chiefLeaves(id, 'retired'); out.left.push({ dept: id, why: 'retired' }); continue; }
      if (d.morale < CHIEF_POACH_MORALE && this.rnd('poach:' + id) < CHIEF_POACH * this.perk(id, 'poach')) { this.chiefLeaves(id, 'poached'); out.left.push({ dept: id, why: 'poached' }); }
    }
    this.updateMeter();
    out.wages = this.wages();
    out.strikeNext = p.strikeNext ? Object.assign({}, p.strikeNext) : null;
    return out;
  }
};
