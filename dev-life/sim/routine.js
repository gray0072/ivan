'use strict';

// Dev Life — sim/routine.js: the day's routine: the two plans (weekday, weekend), the fixed hours from the situation
// (classes, the job, commute, chores), presets, special days, the day laid out as blocks from waking to sleep, and the
// live preview of a plan's weekly effects. Used by sim/clock.js (the hour's activities), the other sim modules (the
// plan of a day), ui/routine.js (set, presets, preview) and the scene (S.now). Owner: session 1 · track A (core sim).
// Contract: spec/contracts.md › The state › routine.
//
//   Routine.fix()                 recomputes the fixed hours of both plans and keeps each sum at 24
//   Routine.set(kind, act, hours) → bool   kind 'weekday' | 'weekend'; a free activity takes / gives hours from / to
//                                 the others (ROUTINE_TAKE_ORDER / ROUTINE_GIVE_TO); 'classes' below the timetable is
//                                 skipping, 'work' above the core hours is overtime; commute and chores are not set
//   Routine.preset(id)            ROUTINE_PRESETS: balanced | crunch | sprint | family | recovery | session
//   Routine.choose(key, value) → bool   a choice inside the activities (S.routine.choices): method (the skills in focus: Skills.toggle),
//                                 uniShare (0..1, the learning hours that go to the university), sport, hobby, side
//   Routine.special(kind, days, place?)   a special day: sick | vacation | recovery | session | newborn (ROUTINE_SPECIAL);
//                                 a vacation's place: 'sea' | 'cabin' | 'home' (default; TRIP_VIGNETTE draws the trips). A
//                                 vacation, a sick day or a recovery tells Career.daysOff first (the pay: paid days, sick pay)
//   Routine.trip(hour?) → 'sea' | 'cabin' | 'home' | null   the vacation's place that hour (null: no vacation then)
//   Routine.planFor(day) → plan   the plan a day follows (its weekday / weekend plan, or the special day's)
//   Routine.blocks(day) → [{ act, from, to }]   the day as blocks in hours of the day (0.5 steps), from 00:00
//   Routine.hourComp(hour) → [[act, frac, hoursBefore, until]]   the activities of one hour (the clock's step)
//   Routine.preview(plans) → { meters: { id: per week }, money: per month, xp: { skill: per week } }  pure, no S.rng
//   Routine.timetable() · Routine.fixedFor(kind) · Routine.freeHours(kind)
//   Routine.place(act) · Routine.vignette(act) · Routine.detail(act)   S.now's fields (sim/clock.js › now): 'home' |
//                                 'out', the place of an 'out' activity (never null), the subject / skill / kind; on a
//                                 trip away (Routine.trip: sea, cabin) every activity is 'out' at the trip's place
// A change of a plan or a choice (set, preset, choose, special) puts S.now right at once (Clock.now). A change of the
// plans' hours (set, preset) also drops the autopilot's nudges and starts their trend again (Autopilot.planned).
//
// S.routine.choices has `skip` (hours of classes skipped a weekday) and `overtime` ({ weekday, weekend }:
// hours of work above the core) — the plan's classes / work are derived from them, so the timetable and the job can
// change without losing the player's choice (added by Routine.ensure()).

const Routine = (() => {
  const FREE = ['sleep', 'study', 'side', 'sport', 'family', 'friends', 'hobby'];
  const FIXED = ['classes', 'work', 'commute', 'chores'];
  const ACT = {};
  for (const a of ACTIVITIES) ACT[a.id] = a;
  const has = (mod, fn) => !!mod && typeof mod[fn] === 'function';
  const r2 = (x) => Math.round(x / ROUTINE_STEP_H) * ROUTINE_STEP_H;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  let cache = { day: null, sig: null, table: null };   // the hour table of one day (derived from S, never saved)

  function ensure() {
    const c = S.routine.choices;
    if (typeof c.skip !== 'number') c.skip = 0;                            // session 2 (spec/contracts.md › The state)
    if (!c.overtime || typeof c.overtime !== 'object') c.overtime = { weekday: 0, weekend: 0 };   // session 2
  }

  const studying = () => S.uni.status === 'studying';

  // hours of classes on a weekday now (University's timetable; until S2·A, the year's hours in the term months)
  function timetable() {
    if (has(University, 'classesH')) return University.classesH();
    if (!studying()) return 0;
    const y = UNI.years[S.uni.year] || UNI.years[1];
    const m = Cal.at(S.hour).m;
    return CLASS_MONTHS_FALLBACK.indexOf(m) >= 0 && y ? y.classesH : 0;
  }

  // the job's hours on a day of this kind before overtime: the job's core on weekdays, a student job's own hours
  function workCore(kind) {
    let w = 0;
    if (S.job) w += kind === 'weekday' ? (S.job.hours || 8) : 0;
    if (S.uni.job && S.uni.job.hours) w += S.uni.job.hours[kind] || 0;
    return w;
  }

  function household() {
    const p = S.people.partner;
    const baby = S.people.kids.some((k) => Cal.age(k.born, S.hour) < 1);
    if (baby) return 'baby';
    return p && ['living', 'engaged', 'married'].indexOf(p.stage) >= 0 ? 'partner' : 'alone';
  }

  // { classes, work, commute, chores } of a day of this kind
  function fixedFor(kind) {
    const c = S.routine.choices;
    const classes = kind === 'weekday' && studying() ? Math.max(0, r2(timetable() - (c.skip || 0))) : 0;
    const core = workCore(kind);
    let work = core > 0 ? r2(core + ((c.overtime && c.overtime[kind]) || 0)) : 0;
    let commute;
    if (has(Home, 'commuteHours')) commute = Home.commuteHours(kind, classes, work);
    else {
      commute = 0;
      if (classes > 0) commute = COMMUTE_H[S.home.commute.dist] || 0.5;
      if (S.job && kind === 'weekday' && work > 0 && S.job.where !== 'remote') {
        const days = S.job.where === 'hybrid' ? (S.job.officeDays || 3) / 5 : 1;
        commute = Math.max(commute, (COMMUTE_H[S.job.dist] || COMMUTE_H.inner) * days);
      }
    }
    let chores = has(Home, 'choresHours') ? Home.choresHours(kind)
      : CHORES_H[household()] + (kind === 'weekend' ? CHORES_WEEKEND_EXTRA_H : 0);
    commute = r2(commute);
    chores = r2(chores);
    // the fixed part never leaves less than the minimum sleep
    const room = 24 - SLEEP_MIN_H - classes - commute - chores;
    if (work > room) work = Math.max(0, r2(room - 0.25));
    return { classes, work, commute, chores };
  }

  function freeHours(kind) {
    const f = fixedFor(kind);
    return 24 - f.classes - f.work - f.commute - f.chores;
  }

  // set the fixed hours into a plan and keep the sum at 24 by moving free hours
  function rebalance(plan, fixed) {
    for (const k of FIXED) plan[k] = fixed[k];
    let sum = 0;
    for (const k of ACTIVITY_IDS) sum += plan[k] || 0;
    const diff = 24 - sum;
    if (diff > 0) plan[ROUTINE_GIVE_TO] += diff;
    else if (diff < 0) {
      let need = -diff;
      for (const a of ROUTINE_TAKE_ORDER) {
        const floor = a === 'sleep' ? SLEEP_MIN_H : 0;
        const t = Math.min(need, Math.max(0, plan[a] - floor));
        plan[a] -= t;
        need -= t;
        if (need <= 0) break;
      }
    }
  }

  function fix() {
    for (const kind of ['weekday', 'weekend']) {
      const plan = S.routine.plans[kind];
      for (const a of ACTIVITY_IDS) if (typeof plan[a] !== 'number') plan[a] = 0;
      rebalance(plan, fixedFor(kind));
    }
  }

  // the plans' hours as a string: a change of the day plan is told by it (the nudges built on the old plan go)
  const sig = () => (S.routine ? JSON.stringify(S.routine.plans) : '');
  function planChanged(before) { if (sig() !== before && typeof Autopilot !== 'undefined' && has(Autopilot, 'planned')) Autopilot.planned(); }

  function set(kind, act, hours) {
    const before = sig();
    const ok = setPlan(kind, act, hours);
    if (ok) { nowChanged(); planChanged(before); }
    return ok;
  }
  function setPlan(kind, act, hours) {
    ensure();
    const plan = S.routine.plans[kind];
    if (!plan || typeof hours !== 'number' || !isFinite(hours)) return false;
    const c = S.routine.choices;
    if (act === 'classes') {
      if (kind !== 'weekday' || !studying()) return false;
      const tt = timetable();
      c.skip = clamp(r2(tt - hours), 0, tt);
      fix();
      S.routine.preset = null;
      return true;
    }
    if (act === 'work') {
      const core = workCore(kind);
      if (core <= 0) return false;
      c.overtime[kind] = clamp(r2(hours - core), 0, OVERTIME_MAX_H);
      fix();
      S.routine.preset = null;
      return true;
    }
    if (FREE.indexOf(act) < 0) return false;
    const floor = act === 'sleep' ? SLEEP_MIN_H : 0;
    let delta = clamp(r2(hours), floor, 24) - plan[act];
    if (delta > 0) {
      for (const a of ROUTINE_TAKE_ORDER) {
        if (a === act || delta <= 0) continue;
        const aFloor = a === 'sleep' ? SLEEP_MIN_H : 0;
        const t = Math.min(delta, Math.max(0, plan[a] - aFloor));
        plan[a] -= t;
        plan[act] += t;
        delta -= t;
      }
    } else if (delta < 0) {
      plan[act] += delta;
      plan[act === ROUTINE_GIVE_TO ? 'sleep' : ROUTINE_GIVE_TO] -= delta;
    }
    S.routine.preset = null;
    return true;
  }

  // a preset's free hours for `free` hours: sleep as written, the rest shared by the weights in 0.5 steps
  function distribute(q, free) {
    const out = {};
    const sleep = Math.min(r2(q.sleep), Math.max(0, free));
    out.sleep = sleep;
    const rest = free - sleep;
    const others = FREE.filter((a) => a !== 'sleep');
    let total = 0;
    for (const a of others) total += q[a] || 0;
    let given = 0;
    const fracs = [];
    for (const a of others) {
      const exact = total > 0 ? rest * (q[a] || 0) / total : 0;
      const v = Math.floor(exact / ROUTINE_STEP_H) * ROUTINE_STEP_H;
      out[a] = v;
      given += v;
      fracs.push([a, exact - v]);
    }
    let left = rest - given;
    fracs.sort((x, y) => y[1] - x[1]);
    for (const f of fracs) {
      if (left < ROUTINE_STEP_H - 1e-9) break;
      if (f[1] <= 0) continue;
      out[f[0]] += ROUTINE_STEP_H;
      left -= ROUTINE_STEP_H;
    }
    if (left > 0) out[ROUTINE_GIVE_TO] += left;
    return out;
  }

  function preset(id) {
    const p = ROUTINE_PRESETS[id];
    if (!p) return false;
    ensure();
    const before = sig();
    const c = S.routine.choices;
    for (const kind of ['weekday', 'weekend']) {
      const q = p[kind];
      c.overtime[kind] = workCore(kind) > 0 ? clamp(q.overtime || 0, 0, OVERTIME_MAX_H) : 0;
      const plan = S.routine.plans[kind];
      const fixed = fixedFor(kind);
      for (const k of FIXED) plan[k] = fixed[k];
      Object.assign(plan, distribute(q, freeHours(kind)));
    }
    S.routine.preset = id;
    nowChanged();
    planChanged(before);
    return true;
  }

  // the setter of S.routine.choices (ui/routine.js)
  const CHOICE_KEYS = ['method', 'uniShare', 'sport', 'hobby', 'side'];
  function choose(key, value) {
    if (CHOICE_KEYS.indexOf(key) < 0) return false;
    ensure();
    let v = value;
    if (key === 'uniShare') {
      v = Number(value);
      if (!isFinite(v)) return false;
      v = Math.round(clamp(v, 0, 1) * 10) / 10;
    } else {
      if (typeof v !== 'string' || !v) return false;
    }
    S.routine.choices[key] = v;
    nowChanged();
    return true;
  }

  function special(kind, days, place) {
    if (!ROUTINE_SPECIAL[kind]) return false;
    const sp = { kind, from: S.hour, until: S.hour + Math.max(1, Math.round((days || 1) * 24)) };
    if (kind === 'vacation') sp.place = TRIP_VIGNETTE[place] ? place : 'home';
    // the pay of the days off (paid vacation days, unpaid ones, sick pay) is counted when they begin
    if (['vacation', 'sick', 'recovery'].indexOf(kind) >= 0 && has(Career, 'daysOff')) Career.daysOff(sp);
    S.routine.special = sp;
    nowChanged();
    return true;
  }
  // the vacation's place at an hour (an old save's vacation has none: at home)
  function trip(hour) {
    const sp = S.routine.special, h = hour === undefined ? S.hour : hour;
    if (!sp || sp.kind !== 'vacation' || h < sp.from || h >= sp.until) return null;
    return sp.place || 'home';
  }
  // S.now follows a plan or a choice changed between two steps at once (the scene, the "now" line)
  function nowChanged() { if (has(Clock, 'now')) Clock.now(); }

  // the end of a special day; the fixed hours for the new day (sim/clock.js at midnight)
  function day() {
    const sp = S.routine.special;
    if (sp && S.hour >= sp.until) S.routine.special = null;
    fix();
  }

  const kindOf = (day) => (Cal.isWeekend(day) ? 'weekend' : 'weekday');

  function planFor(day) {
    const kind = kindOf(day);
    const base = S.routine.plans[kind];
    const sp = S.routine.special;
    if (!sp) return base;
    const d0 = day * 24;
    if (d0 + 24 <= sp.from || d0 >= sp.until) return base;
    const def = ROUTINE_SPECIAL[sp.kind];
    if (!def || !def.preset) return base;
    const plan = Object.assign({}, base);
    for (const k of def.off) plan[k] = 0;
    let fixed = 0;
    for (const k of FIXED) fixed += plan[k];
    Object.assign(plan, distribute(ROUTINE_PRESETS[def.preset][kind], 24 - fixed));
    return plan;
  }

  // a plan laid out from waking: [{ act, from, to, cum, end }] with from/to in hours of the day (0..24, the night's
  // sleep split at midnight), cum = hours of the same activity earlier in the day, end = where the whole block ends
  // counted from this day's 00:00 (past 24 for a sleep that goes on into the next day)
  function layout(plan, kind) {
    const W = WAKE_HOUR[kind];
    const am = Math.min(CHORES_MORNING_H, plan.chores);
    const go = Math.min(plan.commute, Math.ceil(plan.commute) / 2);   // the way there: half, in whole half hours
    const segs = [];
    for (const tok of ROUTINE_DAY_ORDER) {
      const i = tok.indexOf(':');
      const act = i < 0 ? tok : tok.slice(0, i), part = i < 0 ? '' : tok.slice(i + 1);
      const h = part === 'am' ? am : part === 'pm' ? plan.chores - am : part === 'to' ? go : part === 'back' ? plan.commute - go : plan[act];
      if (h > 0) segs.push([act, h]);
    }
    if (plan.sleep > 0) segs.push(['sleep', plan.sleep]);
    const out = [];
    const cum = {};
    let t = W;
    for (const s of segs) {
      const act = s[0], h = s[1];
      const c = cum[act] || 0;
      const from = t, to = t + h;
      if (to <= 24) out.push({ act, from, to, cum: c, end: to });
      else if (from >= 24) out.push({ act, from: from - 24, to: to - 24, cum: c, end: to - 24 });
      else {
        out.push({ act, from, to: 24, cum: c, end: to });
        out.push({ act, from: 0, to: to - 24, cum: c + 24 - from, end: to - 24 });
      }
      cum[act] = c + h;
      t = to;
    }
    out.sort((a, b) => a.from - b.from);
    return out;
  }

  function blocks(day) {
    return layout(planFor(day), kindOf(day)).map((b) => ({ act: b.act, from: b.from, to: b.to }));
  }

  // the 24 hours of a day: each a list of [act, frac, hoursBefore, until (absolute hour the block ends)]
  function table(day, plan) {
    const d0 = day * 24;
    const bl = layout(plan, kindOf(day));
    const out = [];
    for (let i = 0; i < 24; i++) {
      const row = [];
      for (const b of bl) {
        const lo = Math.max(b.from, i), hi = Math.min(b.to, i + 1);
        if (hi > lo) row.push([b.act, hi - lo, b.cum + (lo - b.from), d0 + Math.ceil(b.end)]);
      }
      if (!row.length) row.push(['hobby', 1, 0, d0 + i + 1]);   // never: a plan sums to 24
      out.push(row);
    }
    return out;
  }

  function hourComp(hour) {
    const day = Math.floor(hour / 24);
    const plan = planFor(day);
    const sig = JSON.stringify(plan);
    if (cache.day !== day || cache.sig !== sig) cache = { day, sig, table: table(day, plan) };
    return cache.table[hour - day * 24];
  }

  // where an activity happens now: 'home' | 'out' (remote work is at home)
  function place(act) {
    const t = trip();
    if (t && TRIP_VIGNETTE[t]) return 'out';
    if (act === 'work' && S.job && S.job.where === 'remote') return 'home';
    const a = ACT[act];
    return a ? a.place : 'home';
  }

  // the place of an 'out' activity (S.now.vignette, a render/vignettes.js id): the sport by its kind, a student's
  // friends at the campus café, classes in the exam room during a session, a student job at its own place
  function vignette(act) {
    const t = trip();
    if (t && TRIP_VIGNETTE[t]) return TRIP_VIGNETTE[t];
    if (act === 'sport') return SPORT_VIGNETTE[S.routine.choices.sport] || 'park';
    if (act === 'friends') return studying() ? ACT_VIGNETTE.friendsStudent : ACT_VIGNETTE.friends;
    if (act === 'classes' && S.uni.phase === 'session') return ACT_VIGNETTE.classesSession;
    if (act === 'work' && !S.job && S.uni.job) return UNI_JOB_VIGNETTE[S.uni.job.id] || ACT_VIGNETTE.work;
    return ACT_VIGNETTE[act] || ACT_VIGNETTE.other;
  }

  // what exactly the hero does: the subject or the skill being learnt (Skills.target: the lowest of the focus), the sport, the hobby, the side project
  function detail(act) {
    const c = S.routine.choices;
    if (act === 'study') {
      if (studying() && c.uniShare >= 0.5 && S.uni.subjects.length) {
        let low = S.uni.subjects[0];
        for (const s of S.uni.subjects) if (s.progress < low.progress) low = s;
        return low.id;
      }
      return Skills.target().skill;
    }
    if (act === 'sport') return c.sport || null;
    if (act === 'hobby') return c.hobby || null;
    if (act === 'side') return c.side || null;
    return null;
  }

  // the week a pair of plans would give: meters per week (activities and the slow daily effects), money per month,
  // XP per week; reads S for the current situation, changes nothing
  function preview(plans) {
    const p = plans || S.routine.plans;
    return { meters: Meters.weekFx(p), money: Money.previewMonth(p), xp: Skills.previewWeek(p) };
  }

  return { ensure, timetable, workCore, fixedFor, freeHours, fix, set, preset, choose, special, day, planFor, layout, blocks,
    hourComp, place, vignette, detail, preview, kindOf, trip, FREE, FIXED };
})();
