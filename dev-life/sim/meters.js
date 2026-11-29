'use strict';

// Dev Life — sim/meters.js: the meters: each hour's activity effects (ACT_FX) scaled by the difficulty's drift,
// diminishing returns past an activity's easy hours, the soft caps (above 90 is hard to keep, below 20 heals faster),
// the daily slow effects (the pull back to each meter's natural level, money worries, the home's and the desk's mods),
// the derived Focus, and the causes behind each meter for the Why? sheets. Used by sim/clock.js (hour, day), sim/events.js
// (add, from fx), sim/routine.js (the weekly preview), ui/why.js (causes) and the HUD (S.calc). Owner: session 1 ·
// track A (core sim). Contract: spec/contracts.md › The state › meters, Effects.
//
//   Meters.add(id, delta, why?)   a one-time change (fx), clamped 0..100 (love only with a partner; kids: every
//                                 child's bond); why = { text, params } lists it among the causes for a week
//   Meters.hour(act, frac, hoursBefore)   the effects of `frac` of an hour of an activity (the clock, per activity)
//   Meters.day() / Meters.week()  the slow effects (the clock at midnight; the week's are folded into the day's)
//   Meters.calc()                 S.calc.focus and burnoutHot, each hour
//   Meters.focus(where?) → number Focus now (0.3..1.3): multiplies work, learning and side projects; with 'away' the
//                                 meters' part only — the home's, the desk's and the computer's mods stay at home
//                                 (the classes at the university: a slow PC costs Focus at home only, spec/computer.md)
//   Meters.dayFx(plan, kind, by?) → { meter: per day }   an activity plan's effects (pure; `by` collects per activity)
//   Meters.dailyFx(by?) → { meter: per day }   the slow daily effects at the current values (pure)
//   Meters.weekFx(plans) → { meter: per week }   both together for a week (pure; S.calc.weekly, the routine's arrows)
//   Meters.causes(id) → [{ text, params, perWeek }]   biggest first, English keys + params (ui/why.js translates;
//                                 params `h` are hours a week, `card` a card id)
//   Meters.undoHours(act, hours)  takes back `hours` of an activity's effects (fx.hours: free time given to a card)

const Meters = (() => {
  const FX = {};
  for (const a of Object.keys(ACT_FX)) FX[a] = Object.entries(ACT_FX[a]);
  const AWAKE = Object.entries(AWAKE_FX);
  const PULL = Object.entries(METER_PULL);
  const has = (mod, fn) => !!mod && typeof mod[fn] === 'function';
  const clamp = (x) => (x < 0 ? 0 : x > 100 ? 100 : x);

  const delta = {};            // this hour's change per meter (the pop over the hero)
  const recent = {};           // meter → [{ text, params, value, h }]: card effects for the Why? sheet (display only)

  // the text of each activity among a meter's causes ({h} = hours a week)
  const CAUSE = {
    sleep: 'Sleep, {h} h a week', classes: 'Classes, {h} h a week', work: 'Work, {h} h a week', commute: 'Commute, {h} h a week',
    study: 'Learning, {h} h a week', side: 'Side project, {h} h a week', sport: 'Sport, {h} h a week', family: 'Family, {h} h a week',
    friends: 'Friends, {h} h a week', hobby: 'Hobby & rest, {h} h a week', chores: 'Chores & meals, {h} h a week'
  };
  const FOOD_CAUSE = { fast: 'Food: fast food', cook: 'Food: home cooking', canteen: 'Food: the canteen', delivery: 'Food: healthy delivery' };
  // the other causes' texts (keys of the `sim` sections of the language tables): 'It drifts back to normal',
  // 'Money worries', 'Your desk and your home', '{card}' (a card's effects; the UI turns the card id into its title)

  const drift = () => (DIFFICULTY[S.difficulty] || DIFFICULTY.medium).drift;

  // the gain / loss factor of an hour `at` hours into an activity today
  function gainX(act, at) { const e = ACT_EASY_H[act]; return e === undefined || at <= e ? 1 : 1 / (1 + DIMINISH_K * (at - e)); }
  function lossX(act, at) { const e = ACT_EASY_H[act]; return e === undefined || at <= e ? 1 : 1 + OVERLOAD_K * (at - e); }

  // the soft caps: a gain above SOFT_TOP is smaller, below SOFT_LOW bigger; a loss below SOFT_LOW smaller
  function soft(v, x) {
    if (x > 0) return x * (v > SOFT_TOP ? SOFT_TOP_X : v < SOFT_LOW ? SOFT_LOW_UP : 1);
    return v < SOFT_LOW ? x * SOFT_LOW_DOWN : x;
  }

  function low(id, was, now) { if (was >= SOFT_LOW && now < SOFT_LOW) Bus.emit('meterLow', { meter: id, value: now }); }

  // change a meter by x (soft: through the soft caps)
  function bump(id, x, isSoft) {
    if (!x) return;
    if (id === 'kids') {
      for (const k of S.people.kids) k.bond = clamp(k.bond + (isSoft ? soft(k.bond, x) : x));
      return;
    }
    const v = S.meters[id];
    if (v === null || v === undefined) return;          // love without a partner
    const nv = clamp(v + (isSoft ? soft(v, x) : x));
    S.meters[id] = nv;
    if (delta[id] !== undefined) delta[id] += nv - v;
    low(id, v, nv);
  }

  // the raw effects of `frac` of an hour of `act`, `cum` hours into it today, into fn(meter, x) — the one formula
  // shared by the hour step and the previews; `energy` is the Energy sleep refills from (now, or a preview's running
  // value)
  function actFx(act, frac, cum, d, fn, energy) {
    const list = FX[act];
    if (!list) return;
    const mid = cum + frac / 2;
    const g = gainX(act, mid), l = lossX(act, mid) * d;
    const m = S.meters;
    if (act === 'sleep') {
      const e = energy === undefined ? m.energy : energy;
      fn('energy', (100 - e) * (1 - Math.pow(1 - SLEEP_ENERGY_REFILL, frac)) * (ENERGY_REST_FLOOR + (1 - ENERGY_REST_FLOOR) * m.rest / 100));
    }
    for (const e of list) {
      const id = e[0], v = e[1];
      let x = v * frac * (v > 0 ? g : l);
      if (act === 'sleep' && id === 'rest' && S.routine.special && S.routine.special.kind === 'newborn') x *= NEWBORN_REST_X;
      else if (act === 'work' && id === 'calm' && v < 0 && S.job) x *= WORK_STRESS_BASE + (S.job.stress || 0);
      fn(id, x);
    }
    if (act !== 'sleep') for (const e of AWAKE) fn(e[0], e[1] * frac * (e[1] > 0 ? 1 : d));
  }

  function hour(act, frac, cum) { actFx(act, frac, cum, drift(), (id, x) => bump(id, x, true)); }

  function hourStart() { for (const id of METER_IDS) delta[id] = 0; }
  function hourPop() {
    let best = null, size = POP_MIN;
    for (const id of METER_IDS) {
      const a = Math.abs(delta[id] || 0);
      if (a >= size) { size = a; best = id; }
    }
    return best ? { id: best, sign: delta[best] > 0 ? 1 : -1 } : null;
  }

  function add(id, d, why) {
    if (typeof d !== 'number' || !isFinite(d) || !d) return;
    bump(id, d, false);
    if (why && why.text) {
      const list = recent[id] || (recent[id] = []);
      list.push({ text: why.text, params: why.params || {}, value: d, h: S.hour });
      while (list.length > 20) list.shift();
    }
  }

  // the home's, the desk's and the computer's daily mods (S4·A Home.mods(), S3·B Computer.deskMods() and
  // Computer.pcMods(): spec/contracts.md › mods); the desk's daily part weighs more for the work days spent at it
  // (Career.atHome(): remote or hybrid, DESK_HOME_WORK_X)
  function mods() {
    const out = [];
    if (has(Home, 'mods')) out.push(Home.mods() || {});
    if (has(Computer, 'deskMods')) {
      const dm = Computer.deskMods() || {};
      const x = 1 + DESK_HOME_WORK_X * (has(Career, 'atHome') ? Career.atHome() : 0);
      if (dm.day && x !== 1) {
        const day = {};
        for (const id of Object.keys(dm.day)) day[id] = dm.day[id] * x;
        out.push(Object.assign({}, dm, { day }));
      } else out.push(dm);
    }
    if (has(Computer, 'pcMods')) out.push(Computer.pcMods() || {});
    return out;
  }

  // the slow daily effects at the current values, into fn(meter, x, causeText); `apply` pulls each child's bond by
  // its own value (a preview gets their mean)
  function daily(fn, apply) {
    const d = drift();
    for (const e of PULL) {
      const id = e[0], v = S.meters[id];
      if (v === null || v === undefined) continue;
      const x = (e[1][0] - v) * e[1][1];
      fn(id, x < 0 ? x * d : x, 'It drifts back to normal');
    }
    let kx = 0;
    for (const k of S.people.kids) {
      let x = (KIDS_PULL[0] - k.bond) * KIDS_PULL[1];
      if (x < 0) x *= d;
      if (apply) k.bond = clamp(k.bond + x); else kx += x / S.people.kids.length;
    }
    if (kx) fn('kids', kx, 'It drifts back to normal');
    if (S.money.tight) for (const id of Object.keys(TIGHT_DAY_FX)) fn(id, TIGHT_DAY_FX[id] * d, 'Money worries');
    const fx = Body.foodFx();
    for (const id of Object.keys(fx)) for (const k of Object.keys(fx[id])) fn(id, fx[id][k], FOOD_CAUSE[k]);
    for (const m of mods()) {
      const day = m.day || {};
      for (const id of Object.keys(day)) fn(id, day[id] < 0 ? day[id] * d : day[id], 'Your desk and your home');
    }
  }

  function day() {
    daily((id, x) => bump(id, x, false), true);
    for (const id of Object.keys(recent)) {
      const list = recent[id];
      while (list.length && S.hour - list[0].h > CAUSE_RECENT_DAYS * 24) list.shift();
    }
  }

  function week() { /* the week's slow effects are folded into the day's (METER_PULL); kept for the contract */ }

  function focus(where) {
    const m = S.meters;
    let f = FOCUS_W.base + (FOCUS_W.energy * m.energy + FOCUS_W.rest * m.rest + FOCUS_W.calm * m.calm) / 100;
    if (where !== 'away') for (const x of mods()) if (typeof x.focus === 'number') f += x.focus;
    return f < FOCUS_MIN ? FOCUS_MIN : f > FOCUS_MAX ? FOCUS_MAX : f;
  }

  function calc() {
    S.calc.focus = Math.round(focus() * 1000) / 1000;
    S.calc.burnoutHot = S.body.burnout > 50;
  }

  // ── pure previews ──

  // a plan's day from 00:00, with a running Energy (sleep refills what the day took)
  function dayFx(plan, kind, by) {
    const out = {};
    const d = drift();
    let energy = S.meters.energy;
    const blocks = Routine.layout(plan, kind);
    // two passes: the first only settles the Energy the day starts with (a day of this plan after another one)
    for (let pass = 0; pass < 2; pass++) {
      for (const b of blocks) {
        let t = b.from, cum = b.cum;
        while (t < b.to - 1e-9) {
          const f = Math.min(ROUTINE_STEP_H, b.to - t);
          actFx(b.act, f, cum, d, (id, x) => {
            if (id === 'energy') energy = clamp(energy + x);
            if (!pass) return;
            out[id] = (out[id] || 0) + x;
            if (by) { const r = by[b.act] || (by[b.act] = { hours: 0 }); r[id] = (r[id] || 0) + x; }
          }, energy);
          if (pass && by) (by[b.act] || (by[b.act] = { hours: 0 })).hours += f;
          t += f;
          cum += f;
        }
      }
    }
    return out;
  }

  function dailyFx(by) {
    const out = {};
    daily((id, x, text) => {
      out[id] = (out[id] || 0) + x;
      if (by) { const r = by[text] || (by[text] = {}); r[id] = (r[id] || 0) + x; }
    });
    return out;
  }

  function weekFx(plans, byAct, byDaily) {
    const wd = dayFx(plans.weekday, 'weekday', byAct ? byAct.weekday : null);
    const we = dayFx(plans.weekend, 'weekend', byAct ? byAct.weekend : null);
    const dl = dailyFx(byDaily);
    const out = {};
    for (const id of METER_IDS) {
      const v = (wd[id] || 0) * 5 + (we[id] || 0) * 2 + (dl[id] || 0) * 7;
      if (id === 'love' && S.meters.love === null) continue;
      if (id === 'kids' && !S.people.kids.length) continue;
      out[id] = Math.round(v * 10) / 10;
    }
    return out;
  }

  function refreshWeekly() { S.calc.weekly = weekFx(S.routine.plans); }

  function causes(id) {
    const byAct = { weekday: {}, weekend: {} }, byDaily = {};
    weekFx(S.routine.plans, byAct, byDaily);
    const rows = [];
    const acts = {};
    for (const kind of ['weekday', 'weekend']) {
      const n = kind === 'weekday' ? 5 : 2;
      for (const act of Object.keys(byAct[kind])) {
        const r = byAct[kind][act];
        const a = acts[act] || (acts[act] = { v: 0, h: 0 });
        a.v += (r[id] || 0) * n;
        a.h += r.hours * n;
      }
    }
    for (const act of Object.keys(acts)) if (Math.abs(acts[act].v) >= 0.05) rows.push({ text: CAUSE[act], params: { h: acts[act].h }, perWeek: acts[act].v });
    for (const text of Object.keys(byDaily)) {
      const v = (byDaily[text][id] || 0) * 7;
      if (Math.abs(v) >= 0.05) rows.push({ text, params: {}, perWeek: v });
    }
    const merged = {};
    for (const r of recent[id] || []) {
      const key = r.text + JSON.stringify(r.params);
      if (!merged[key]) { merged[key] = { text: r.text, params: r.params, perWeek: 0 }; rows.push(merged[key]); }
      merged[key].perWeek += r.value;
    }
    for (const r of rows) r.perWeek = Math.round(r.perWeek * 10) / 10;
    rows.sort((a, b) => Math.abs(b.perWeek) - Math.abs(a.perWeek));
    return rows;
  }

  function undoHours(act, hours) {
    if (!(hours > 0)) return;
    const plan = Routine.planFor(Math.floor(S.hour / 24));
    const cum = Math.max(0, (plan[act] || 0) - hours);
    actFx(act, hours, cum, drift(), (id, x) => bump(id, -x, false));
  }

  return { add, hour, hourStart, hourPop, day, week, calc, focus, dayFx, dailyFx, weekFx, refreshWeekly, causes, undoHours };
})();
