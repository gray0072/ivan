'use strict';

// Sky Hub — the random events of the played day and the peaks (SPEC.md › Events and weather; the list in
// data/events.js): at most one random event a month — rolled at dawn among those that may happen (the month, the
// country, the rank, what the airport has), EVENT_CHANCE (a trouble × the difficulty's trouble), none in the
// EVENT_GAP months after one — started at its minute of the played day: a team's strike, the handling contractor's
// strike (slow turnarounds), flu (teams away, slow desks), a power cut (slow desks without a backup station, the
// systems down), a failed update, a cyber attack (late ranks: every system down, the clean-up), stuck baggage belts (a
// task: call the technicians), a fuel shortage (slow fuelling), an elk on the runway (closed until the wildlife patrol
// chases it), birds (chase them before a strike), volcanic ash (Iceland: every runway closed), a VIP flight and a
// medical landing (an extra flight and its fee), a lost child at security (a task, always a happy end). The peaks —
// Christmas every December, a big concert or a sports final — raise the month's demand (sim/market.js demand).
// game.events = { next (the earliest month of the next random event), peak: { id, month } | null, log: [{ id, month }] };
// the day's event in game.day.ev = { id, at, until, on, over, rw?, term?, flight?, done? }.
// Used by sim/month.js (Day.begin, Day.step), sim/market.js (peakK), sim/runways.js (closedWhy 'animal'),
// sim/turnaround.js and sim/passengers.js (k: the slow-downs), sim/tasks.js (fix, child, animal), sim/cheats.js
// (Shift+E) and the screens. Events: event { ev: { id, name, icon, kind, text } }, eventEnd { ev, text },
// birdStrike { cost }.

const Events = {
  state() {
    if (!game.events) game.events = { next: 0, peak: null, log: [] };
    return game.events;
  },
  def(id) { return EVENTS[id] || null; },
  // the event of the played day, or null
  today() { return game.day && game.day.ev ? game.day.ev : null; },
  // its line for the HUD and the banner: { id, name, icon, kind, text, on }
  info(ev) {
    const D = this.def(ev.id);
    return { id: ev.id, name: D.name, icon: D.icon, kind: D.kind, text: tr(D.text), on: !!ev.on && !ev.over };
  },

  // ── which may happen ──
  can(id, D) {
    const m = Calendar.of().m;
    if (D.months && D.months.indexOf(m) < 0) return false;
    if (D.countries && D.countries.indexOf(game.country) < 0) return false;
    if (game.rank < (D.rank || 1)) return false;
    // (rolled at dawn before the day's schedule is made: the airlines flying stand for the flights)
    const day = game.day, flying = !!day && Airlines.flying().length > 0 && Runways.list().length > 0;
    switch (D.needs) {
      case 'flights': return flying;
      case 'teams': return flying && People.teams().some((k) => People.canStrike(k));
      case 'systems': return !!day && Systems.list().length > 0;
      case 'stand': return flying && Stands.list().length > 0;
      default: return true;
    }
  },
  candidates() { return Object.keys(EVENTS).filter((id) => this.can(id, EVENTS[id])); },
  pick(list, r) {
    const sum = list.reduce((s, id) => s + EVENTS[id].weight, 0);
    let x = r * sum;
    for (const id of list) { x -= EVENTS[id].weight; if (x <= 0) return id; }
    return list[list.length - 1] || null;
  },

  // ── the month's peak: × the demand (sim/market.js) ──
  peakK(month) {
    if (month === undefined) month = game.month;
    const s = this.state(), m = Calendar.of(month).m;
    let k = 1;
    if (YEAR_PEAKS[m]) k *= PEAK_K[YEAR_PEAKS[m].demand] || 1;
    if (s.peak && s.peak.month === month) k *= PEAK_K[EVENTS[s.peak.id].demand] || 1;
    return k;
  },

  // ── the dawn (Day.begin, before the schedule): the month's event rolled ──
  dawn() {
    const d = game.day, s = this.state();
    if (!d || d.ev !== undefined) return d ? d.ev : null;
    d.ev = null;
    if (game.month < s.next) return null;
    const rnd = seededRandom(hashString('event:' + game.seed + ':' + game.month));
    const r = rnd(), list = this.candidates();
    if (!list.length) return null;
    const id = this.pick(list, rnd());
    const D = EVENTS[id], chance = EVENT_CHANCE * (D.kind === 'trouble' ? diff().trouble : 1);
    if (r >= chance) return null;
    return this.plan(id, rnd);
  },
  // the event of the day, at its minute
  plan(id, rnd, now) {
    const d = game.day, D = EVENTS[id], s = this.state();
    const at = now !== undefined ? now : Math.round((D.at[0] * 60 + rnd() * (D.at[1] - D.at[0]) * 60) / 5) * 5;
    d.ev = { id, at, until: D.minutes ? at + D.minutes : null, on: false, over: false, seed: Math.floor(rnd() * 1e9) };
    s.next = game.month + 1 + EVENT_GAP;
    s.log.push({ id, month: game.month });
    if (s.log.length > 24) s.log.splice(0, s.log.length - 24);
    if (D.kind === 'peak') s.peak = { id, month: game.month };
    return d.ev;
  },
  // the dawn, after the schedule: an event at dawn starts now; the peaks are told
  afterSchedule() {
    const ev = this.today();
    if (ev && ev.at <= game.clock && !ev.on) this.start(ev, game.clock);
    this.chainDawn();
    const m = Calendar.of().m;
    if (YEAR_PEAKS[m]) GameEvents.emit('event', { ev: { id: YEAR_PEAKS[m].id, name: YEAR_PEAKS[m].name, icon: YEAR_PEAKS[m].icon, kind: 'peak', text: tr(YEAR_PEAKS[m].text), on: true } });
  },

  // ── the played day ──
  step(t) {
    this.chainStep(t);
    const ev = this.today();
    if (!ev || ev.over) return;
    if (!ev.on && t >= ev.at) this.start(ev, t);
    else if (ev.on && ev.until !== null && t >= ev.until && !ev.taskOpen) this.end(ev, t);
  },
  start(ev, t) {
    const D = EVENTS[ev.id], d = game.day, rnd = seededRandom(ev.seed || 1);
    ev.on = true;
    switch (ev.id) {
      case 'strike': {
        const id = People.strikeTarget('event:' + game.month, true);
        if (!id || !People.strike(id, 'event')) { ev.over = true; return; }
        ev.dept = id;
        break;
      }
      case 'flu': {
        for (const k of People.list()) if (d.away && d.away[k] !== undefined) d.away[k] += FLU_SHARE;
        if (game.people) game.people.flu = game.month;
        ev.until = DAY_END;
        break;
      }
      case 'power':
        Systems.powerCut(t);
        if (Systems.backup()) ev.saved = true;
        break;
      case 'update': {
        const list = Systems.list().filter((k) => !Systems.down(k));
        if (!list.length) { ev.over = true; return; }
        Systems.fail(list[Math.floor(rnd() * list.length)], 'update', UPDATE_FIX_MIN, t);
        break;
      }
      case 'cyber':
        for (const k of Systems.list()) if (!Systems.down(k)) Systems.fail(k, 'cyber', CYBER_MIN, t);
        Finance.spend('incidents', CYBER_COST * countryDef().price);
        break;
      case 'bags':
        ev.taskOpen = true;
        ev.term = (Terminal.list()[0] || {}).id || null;
        Tasks.need('fix', 'bags');
        break;
      case 'elk': case 'birds': {
        const rws = Runways.list();
        if (!rws.length) { ev.over = true; return; }
        ev.rw = rws[Math.floor(rnd() * rws.length)].id;
        ev.taskOpen = true;
        Tasks.need('animal', ev.rw);
        break;
      }
      case 'ash': {
        const wx = Weather.wx();
        if (wx) {
          const h0 = Weather.hour(t), h1 = Math.min(23, Math.floor(ev.until / 60));
          for (let h = h0; h <= h1; h++) wx.ash[h] = 1;
          wx.events.push(['ash', h0, h1 + 1]);
        }
        break;
      }
      case 'child': {
        const terms = Terminal.list();
        if (!terms.length) { ev.over = true; return; }
        ev.term = terms[Math.floor(rnd() * terms.length)].id;
        ev.taskOpen = true;
        Tasks.need('child', ev.term);
        break;
      }
      case 'vip': case 'medical': {
        const f = this.extraFlight(ev, t, rnd);
        if (!f) { ev.over = true; return; }
        ev.flight = f.id;
        break;
      }
    }
    this.chainStart(ev, t);
    GameEvents.emit('event', { ev: this.info(ev) });
  },
  end(ev, t) {
    if (ev.over) return;
    ev.over = true;
    ev.taskOpen = false;
    const D = EVENTS[ev.id];
    GameEvents.emit('eventEnd', { ev: this.info(ev), text: D.end ? tr(D.end) : '' });
  },
  // a VIP jet or a medical landing: an extra arrival from 40 minutes on, its fee (the line `special`)
  extraFlight(ev, t, rnd) {
    const d = game.day;
    const vip = ev.id === 'vip';
    const ids = Object.keys(AIRLINES).filter((id) => vip ? AIRLINES[id].kind === 'business' : AIRLINES[id].kind === 'network' && Airlines.flies(id));
    const al = ids[Math.floor(rnd() * ids.length)];
    if (!al) return null;
    const type = vip ? 'gl7t' : Airlines.types(al).find((ty) => !Airlines.typeMissing(ty).length);
    if (!type || Airlines.typeMissing(type).length) return null;
    const sta = Math.min(DAY_END - 90, Math.round((t + 40) / 5) * 5), std = sta + (vip ? 120 : 60);
    if (sta < t + 15) return null;
    const f = Schedule.flight(al, type, null, vip ? 900 + Math.floor(rnd() * 90) : 7700 + Math.floor(rnd() * 90), sta, std, rnd, false);
    f.booked = 0; f.paxArr = 0; f.special = ev.id; f.eta = sta;
    d.flights.push(f);
    d.flights.sort((a, b) => a.eta - b.eta);
    d.st.scheduled++;
    Finance.earn('special', (vip ? VIP_FEE : MEDICAL_FEE) * countryDef().price);
    return f;
  },

  // ── what an event does meanwhile ──
  // × a rate or a time now: 'turn' (the turnaround's fuel and bags times), 'fuel' (fuelling), 'desks' (the counters',
  // lanes' and booths' rates), 'bags' (the baggage sorting rate)
  k(what, t) {
    const ev = this.today();
    if (!ev || !ev.on || ev.over) return 1;
    if (t === undefined) t = game.clock;
    if (ev.until !== null && t >= ev.until && !ev.taskOpen) return 1;
    switch (ev.id) {
      case 'handlers': return what === 'turn' ? CONTRACT_STRIKE_X : 1;
      case 'fuel': return what === 'fuel' ? FUEL_SHORT_X : 1;
      case 'flu': return what === 'desks' && !People.list().length ? FLU_DESKS_X : 1;
      case 'power': return what === 'desks' && !ev.saved ? POWER_DESKS_X : 1;
      case 'cyber': return what === 'desks' ? 0.7 : 1;
      case 'bags': return what === 'bags' ? BAGS_STUCK_X : 1;
    }
    return 1;
  },
  // the runway an elk closes now: 'animal' or null (sim/runways.js closedWhy)
  closedWhy(b) {
    const ev = this.today();
    return ev && ev.id === 'elk' && ev.on && !ev.over && ev.rw === b.id ? 'animal' : null;
  },

  // ── event chains (round 2 · T2; data/events.js EVENT_CHAINS) ──
  // game.events.chains = [{ id, kind (the chain), step, month (the played day it comes), at (its minute), raised (its task is out) }], .seq
  chainList() { const s = this.state(); if (!s.chains) { s.chains = []; s.seq = s.seq || 0; } return s.chains; },
  chainSteps(kind) { const c = EVENT_CHAINS[kind]; return c ? (c.like ? EVENT_CHAINS[c.like].steps : c.steps) : null; },
  chainStart(ev, t) { if (this.chainSteps(ev.id)) this.chainAdd(ev.id, 0, t); },
  // step `step` of chain `kind`: on a later played day (its window of hours) or, `days` 0, `at` minutes after minute t
  chainAdd(kind, step, t) {
    const S = this.chainSteps(kind)[step], list = this.chainList(), s = this.state();
    const rnd = seededRandom(hashString('chain:' + game.seed + ':' + kind + ':' + step + ':' + game.month));
    const at = S.days === 0 ? Math.min(DAY_END - 45, Math.round(t + S.at[0] + rnd() * (S.at[1] - S.at[0])))
      : Math.round((S.at[0] * 60 + rnd() * (S.at[1] - S.at[0]) * 60) / 5) * 5;
    list.push({ id: ++s.seq, kind, step, month: game.month + S.days, at, raised: false });
  },
  find(id) { return this.chainList().find((c) => c.id === id) || null; },
  // the minute comes: the follow-up goes to the tray
  chainStep(t) {
    for (const c of this.chainList()) {
      if (c.raised || c.month !== game.month || t < c.at) continue;
      c.raised = true;
      Tasks.need('chain', c.id);
    }
  },
  // the dawn: a follow-up of a day that is gone (a skipped month) falls away
  chainDawn() {
    const s = this.state();
    if (s.chains) s.chains = s.chains.filter((c) => c.month >= game.month);
  },
  // a follow-up is done (by the player) or missed (the duty officer, the night): its meter moves, the next step is set
  chainResolve(c, done, t) {
    const S = this.chainSteps(c.kind)[c.step], v = done ? S.done : S.missed;
    this.chainMeter(S.meter, v);
    const s = this.state();
    s.chains = this.chainList().filter((x) => x !== c);
    if (c.step + 1 < this.chainSteps(c.kind).length) this.chainAdd(c.kind, c.step + 1, t);
    GameEvents.emit('chainDone', { kind: c.kind, step: c.step, done, text: tr(S.text), meter: S.meter, value: v });
  },
  chainMeter(meter, v) {
    const m = game.meters;
    if (meter === 'airlines') {
      for (const id of Object.keys(game.airlines)) game.airlines[id].mood = clamp(game.airlines[id].mood + v, 0, 100);
      Meters.updateAirlines();
    } else if (meter === 'staff') {
      if (game.people) for (const id of People.list()) { const d = People.dept(id); d.morale = clamp(d.morale + v, 0, 100); }
      People.updateMeter();
    } else if (m[meter] !== undefined && m[meter] !== null) m[meter] = clamp(m[meter] + v, 0, 100);
  },
  chainText(id) { const c = this.find(id); return c ? tr(this.chainSteps(c.kind)[c.step].text) : ''; },

  // ── its tray task (sim/tasks.js): fix (the belts), child, animal ──
  taskValid(kind, target) {
    if (kind === 'chain') { const c = this.find(target); return !!c && c.raised && c.month === game.month; }
    const ev = this.today();
    if (!ev || !ev.on || ev.over) return false;
    if (kind === 'fix') return ev.id === 'bags';
    if (kind === 'child') return ev.id === 'child' && ev.term === target;
    if (kind === 'animal') return (ev.id === 'elk' || ev.id === 'birds') && ev.rw === target;
    return false;
  },
  taskDo(kind, target, by, right, t) {
    if (kind === 'chain') { const c = this.find(target); if (c) this.chainResolve(c, by === 'player', t === undefined ? game.clock : t); return true; }
    const ev = this.today();
    if (!ev) return true;
    ev.taskOpen = false;
    if (kind === 'child') {
      game.meters.passengers = clamp(game.meters.passengers + (by === 'player' || by === 'team' || by === 'system' ? 2 : 0.5), 0, 100);
    }
    if (kind === 'animal' && ev.id === 'birds' && by === 'duty') {
      // chased too late: a bird strike — the engine's inspection, a scare
      Finance.spend('incidents', BIRD_STRIKE_COST * countryDef().price);
      game.meters.safety = clamp(game.meters.safety - 3, 0, 100);
      game.stats.birdStrikes = (game.stats.birdStrikes || 0) + 1;
      GameEvents.emit('birdStrike', { cost: Math.round(BIRD_STRIKE_COST * countryDef().price) });
    }
    if (kind === 'animal' && by === 'duty') game.stats.missedSafety = (game.stats.missedSafety || 0) + 1;
    this.end(ev, t === undefined ? game.clock : t);
    return true;
  },
  taskText(kind, target) {
    if (kind === 'chain') return this.chainText(target);
    if (kind === 'fix') return tr('The baggage belts are stuck — call the technicians');
    if (kind === 'child') return tr('A child is lost at security — call the parents over the speakers');
    const ev = this.today();
    if (ev && ev.id === 'elk') return tr('An elk on the runway — send the wildlife patrol');
    return tr('Birds by the runway — send the bird patrol');
  },

  // ── the night: the month's event for the report ──
  night() {
    // (a follow-up that came and was not done by nightfall is missed)
    for (const c of this.chainList().slice()) if (c.raised && c.month === game.month) this.chainResolve(c, false, game.clock);
    const ev = this.today(), out = [];
    if (ev && ev.on) out.push(this.info(ev));
    const m = Calendar.of().m;
    if (YEAR_PEAKS[m]) out.push({ id: YEAR_PEAKS[m].id, name: YEAR_PEAKS[m].name, icon: YEAR_PEAKS[m].icon, kind: 'peak', text: tr(YEAR_PEAKS[m].text), on: false });
    if (ev && ev.on && !ev.over) { ev.over = true; ev.taskOpen = false; }
    return out;
  },

  // ── the cheat: Shift+E ── the next random event now (any that may happen, regardless of the chance)
  next() {
    const d = game.day;
    if (!d || game.phase !== 'day') return null;
    if (d.ev && d.ev.on && !d.ev.over) this.end(d.ev, game.clock);
    const list = this.candidates().filter((id) => EVENTS[id].kind !== 'peak' || !(this.state().peak && this.state().peak.month === game.month));
    if (!list.length) return null;
    const rnd = seededRandom(hashString('cheatEvent:' + game.seed + ':' + game.month + ':' + this.state().log.length));
    const id = this.pick(list, rnd());
    const ev = this.plan(id, rnd, game.clock);
    this.start(ev, game.clock);
    return ev;
  }
};
