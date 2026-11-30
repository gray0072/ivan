'use strict';

// Dev Life — sim/neglect.js: "When a warning is ignored" (spec/life.md › When a warning is ignored): one escalation per
// area of the life (data/neglect.js: Back & Eyes, Health and Fitness, Rest, Calm and Mood, Spark, Friends, Love, Kids),
// in steps. **Low** — the area's meter below its NEGLECT_LOW: every NEGLECT_HINT_WEEKS weeks low is a hint (a Life
// feed line), and so are a nudge of its meter closed with ✕ (sim/autopilot.js › dismiss) and an old card's answer that
// puts it off (*Hope it passes*, *Maybe later*, *Push through*); acting on it (a nudge applied, an old card's help
// taken) starts the hints again. **Warning** — after the level's hints (NEGLECT_LEVELS: Easy more, Hard fewer) a
// warning card says plainly what is coming and why, with cheap fixes (a daily habit, half an hour moved in the day
// plan, glasses…) and *Not now*. **Consequence** — still low NEGLECT_LEVELS.weeks after the warning (love has a second
// warning first), the consequence card: its cause in plain words (the card's "Why now" line: the meter, the weeks
// low, the warnings ignored), a real cost and a way back — never a game over: an operation or a course of exercises,
// a hospital stay and the doctor's plan, a week of sick leave, burnout (the existing card), a drop at work, friends
// drifting away (then an old friend reaches out), a time apart from the partner (never a divorce), a child who shuts
// the door (a family counsellor or a family weekend). A fix taken waits NEGLECT_GRACE_DAYS for it to work; the steps
// reset once the meter stays NEGLECT_RECOVER above its low for NEGLECT_RECOVER_WEEKS weeks; after a consequence the
// area rests NEGLECT_COOLDOWN_DAYS. Used by sim/clock.js (day, week), sim/events.js (fx `neglect` → act),
// sim/autopilot.js (a nudge closed or applied), sim/home.js (mods: the habits' and the courses' daily points and
// Focus; the partner away), ui/why.js and the 🏠 Health view (status), ui/card.js (describe), art/people.js and
// render/scene.js (the partner away), the bot. Owner: session 8 (group 6: neglect has consequences).
//
//   Neglect.ensure()               S.neglect (CONTRACT: new field) = { areas: { id: area state }, habits: [{ id, until,
//                                  day }], kept: { meter: a day } (the exercises kept for good after a course or an
//                                  operation, NEGLECT_KEEP_DAY), times: { id: consequences so far (the rest after
//                                  the next one is that many years, NEGLECT_COOLDOWN_MAX at most) }, seen }
//   Neglect.day() / week()         the clock: the old cards' answers, the habits and the consequences running (daily);
//                                  the steps (weekly, Monday)
//   Neglect.act(v)                 fx `neglect: 'area:what'` of the warning and consequence cards (sim/events.js)
//   Neglect.hint(meter) · Neglect.acted(meter)   a nudge of the meter closed with ✕ · applied
//   Neglect.mods() → { focus, day: { meter: a day } }   the habits' and the consequences' (sim/home.js › mods)
//   Neglect.away() → bool          the partner is away for a time apart (the scene, the trip, the love a day)
//   Neglect.status(areaId) → null | { area, icon, step, text, params }   the area's state in plain words (English
//                                  key + params: meter, n, max, next, now, way, low, left, weeks)
//   Neglect.areaOf(meterId) → area id | null · Neglect.list() → [status]   every area not fine
//   Neglect.describe(v) → null | { text, params }   what a card's fx `neglect` does (the card's effects line)
//   Neglect.ACTS → [the fx values a card may use] (tools/terms-check.js)
//
// An area's state: { step: 'ok' | 'low' | 'warned' | 'after' | 'rest', since (the hour it went low), weeks (weeks low
// since then), hints (since the last fix), ignored (hints and warnings put off: the chain), warn (warning cards shown),
// next (warned: the hour the next step comes if still low; rest: the end of the cooldown), grace (no hints before),
// good (weeks above the recovery level), way ('main' | 'eyes' | 'back'), kid (the child the cards name), cons (after:
// { kind, from, until, … }) }.

const Neglect = (() => {
  const WEEK_H = 24 * 7;
  const has = (mod, fn) => !!mod && typeof mod[fn] === 'function';
  const AREA = {};
  for (const a of NEGLECT_AREAS) AREA[a.id] = a;
  const BY_METER = { back: 'back', health: 'health', fitness: 'health', rest: 'rest', energy: 'rest', calm: 'mind', mood: 'mind',
    spark: 'spark', friends: 'friends', love: 'love', kids: 'kids' };
  const LIVING = ['living', 'engaged', 'married'];
  // the old cards (data/events.js) that belong to an area: the answers that put it off are a hint ignored, the others a fix
  const OLD = {
    'back-pain': ['back', ['wait']], 'tired-eyes': ['back', ['later']], 'help-doctor': ['health', ['later']], checkup: ['health', ['skip']],
    'checkup-yearly': ['health', ['skip']], 'help-vacation': ['rest', []], 'grey-weeks': ['mind', ['push']], 'parents-invite': ['mind', []],
    'friend-calls': ['friends', []], 'rough-patch': ['love', []], 'partner-weekend': ['love', ['home']], 'help-kid-time': ['kids', []]
  };
  // what a card's fx `neglect` may say (area:what): the fixes, the warnings put off, the ways back of a consequence
  const ACTS = [
    'back:exercises', 'back:physio', 'back:glasses', 'back:breaks', 'back:chair', 'back:later', 'back:laser', 'back:eye-course',
    'back:back-op', 'back:physio-course',
    'health:walk', 'health:cook', 'health:later', 'health:plan', 'health:trainer',
    'rest:sleep', 'rest:weekend', 'rest:later', 'rest:leave', 'rest:sleep-plan',
    'mind:talk', 'mind:weekend', 'mind:later',
    'spark:learn', 'spark:side', 'spark:later', 'spark:tasks', 'spark:course', 'spark:search',
    'friends:write', 'friends:dinner', 'friends:later', 'friends:club', 'friends:time', 'friends:back',
    'love:talk', 'love:date', 'love:later', 'love:counselling', 'love:apart-counselling', 'love:apart-visits', 'love:apart-wait',
    'kids:evening', 'kids:day', 'kids:later', 'kids:counsellor', 'kids:weekend'
  ];
  // a consequence's choice: [the kind running after it, or null (the area rests at once)]
  const CONS = {
    'back:laser': 'laser', 'back:eye-course': 'course', 'back:back-op': 'backOp', 'back:physio-course': 'course',
    'health:plan': 'plan', 'health:trainer': 'plan', 'rest:leave': null, 'rest:sleep-plan': null,
    'spark:tasks': null, 'spark:course': null, 'spark:search': null,
    'friends:club': 'drift', 'friends:time': 'drift', 'love:apart-counselling': 'apart', 'love:apart-visits': 'apart',
    'love:apart-wait': 'apart', 'kids:counsellor': 'counsel', 'kids:weekend': null
  };

  const level = () => NEGLECT_LEVELS[S.difficulty] || NEGLECT_LEVELS.medium;
  const fresh = () => ({ step: 'ok', since: null, weeks: 0, hints: 0, ignored: 0, warn: 0, next: null, grace: null, good: 0, way: 'main', kid: null, cons: null });

  function ensure() {
    if (!S.neglect || typeof S.neglect !== 'object') S.neglect = {};                   // CONTRACT: new field
    const N = S.neglect;
    if (!N.areas || typeof N.areas !== 'object') N.areas = {};
    if (!Array.isArray(N.habits)) N.habits = [];
    if (!N.kept || typeof N.kept !== 'object') N.kept = {};
    if (!N.times || typeof N.times !== 'object') N.times = {};
    if (typeof N.seen !== 'number') N.seen = S.log.cards.length;
    for (const a of NEGLECT_AREAS) if (!N.areas[a.id]) N.areas[a.id] = fresh();
    return N;
  }
  function state(id) { return ensure().areas[id]; }
  function reset(st) { Object.assign(st, fresh()); }
  // after a consequence the area rests: a year after the first, two after the second… (a life is not a string of the
  // same card; S.neglect.times counts the consequences of each area)
  function toRest(st) {
    const N = ensure();
    const id = Object.keys(N.areas).find((k) => N.areas[k] === st);
    const n = id ? (N.times[id] = (N.times[id] || 0) + 1) : 1;
    const s = fresh();
    s.step = 'rest';
    s.next = S.hour + NEGLECT_COOLDOWN_DAYS * Math.min(n, NEGLECT_COOLDOWN_MAX) * 24;
    Object.assign(st, s);
  }

  // ── what an area watches ──

  const partner = () => S.people.partner;
  function living() { const p = partner(); return !!p && LIVING.indexOf(p.stage) >= 0; }
  function kidsWatched() {
    return S.people.kids.filter((k) => { const a = Cal.age(k.born, S.hour); return a >= 3 && a < KID_LEAVES_AGE && !k.left; });
  }
  function applies(a) {
    switch (a.applies) {
      case 'adult': return S.uni.status !== 'studying';
      case 'job': return !!S.job && S.uni.status !== 'studying';
      case 'living': return living();
      case 'kids': return kidsWatched().length > 0;
      default: return true;
    }
  }
  // the area's value now: the lowest of its meters (kids: the lowest child's bond or Wellbeing) and which one
  function value(a) {
    if (a.id === 'kids') {
      let best = null;
      for (const k of kidsWatched()) {
        const v = Math.min(k.bond, k.grow ? k.grow.well : k.bond);
        if (!best || v < best.v) best = { v, meter: 'kids', kid: k };
      }
      return best || { v: 100, meter: 'kids', kid: null };
    }
    let best = null;
    for (const m of a.meters) {
      const v = S.meters[m];
      if (v === null || v === undefined) continue;
      if (!best || v < best.v) best = { v, meter: m, kid: null };
    }
    return best || { v: 100, meter: a.meters[0], kid: null };
  }
  function wayOf(a) {
    if (a.id !== 'back') return 'main';
    return S.body.eyes === 'tired' || State.age() >= NEGLECT_EYES_AGE ? 'eyes' : 'back';
  }

  // ── the cards ──

  function params(card, a, st, step) {
    const c = Events.card(card);
    const v = value(a);
    const out = { nArea: a.id, nStep: step, meter: v.meter, weeks: Math.max(1, st.weeks), warned: st.ignored };
    const size = level().size;
    for (const k of Object.keys((c && c.params) || {})) {
      if (NEGLECT_KR[k] !== undefined) out[k] = Math.round(NEGLECT_KR[k] * size / 100) * 100;
      else if (k === 'kid') { const kid = S.people.kids.find((x) => x.id === st.kid) || v.kid; out.kid = kid ? kid.name : ''; }
      else if (k === 'partner') out.partner = partner() ? partner().name : '';
    }
    return out;
  }
  function offer(card, a, st, step) {
    if (!Events.card(card) || Events.pending(card)) return false;
    Events.offer(card, params(card, a, st, step), 'fx');
    return true;
  }

  function warnNext(a, st) {
    const steps = a.ways[st.way] || a.ways.main;
    // (the step is set before the card is offered: the autopilot may answer it at once, inside Events.offer)
    if (st.warn < steps.warn.length) {
      const card = steps.warn[st.warn][0];
      if (!Events.card(card) || Events.pending(card)) return;
      st.warn++;
      st.step = 'warned';
      st.next = S.hour + level().weeks * WEEK_H;
      offer(card, a, st, 'warn');
      return;
    }
    consequence(a, st, steps);
  }

  function consequence(a, st, steps) {
    const card = steps.cons[0];
    if (!Events.card(card) || Events.pending(card)) return;
    if (card === 'burnout') S.body.burnout = Math.max(S.body.burnout, 95);   // the existing card: Calm and Mood ignored
    st.step = 'after';
    st.cons = { kind: 'card', from: S.hour, until: null };
    st.next = null;
    offer(card, a, st, 'cons');
  }

  // a hint counted: `week` writes a Life feed line (✕ and an old card put off were seen already)
  function hintOf(st, meter, week) {
    if (st.step !== 'low' || (st.grace && S.hour < st.grace)) return;
    st.hints++;
    st.ignored++;
    if (week) Events.feed('health', '⚠️ {meter} has been low for {weeks} weeks. Tap it to see what comes next.', { meter, weeks: st.weeks });
  }
  // acted on it: the hints start again, after the fix had time to work. The warnings given stay counted: a fix that
  // does not lift the meter (still low after the grace and the hints) leads on to the next warning or the consequence;
  // only a real recovery (week: NEGLECT_RECOVER_WEEKS above the level) starts the area afresh
  function fix(st) {
    if (st.step === 'ok' || st.step === 'rest' || st.step === 'after') return;
    st.step = 'low';
    st.hints = 0;
    st.next = null;
    st.grace = S.hour + NEGLECT_GRACE_DAYS * 24;
  }

  function hint(meter) { const id = BY_METER[meter]; if (id) { const st = state(id); hintOf(st, meter, false); } }
  function acted(meter) { const id = BY_METER[meter]; if (id) { const st = state(id); if (st.step === 'low') { st.hints = 0; } } }

  // ── the cheap fixes and the ways back (fx neglect) ──

  // half an hour (or `h`) more of an activity in a plan: taken from Hobby & rest first (Routine.set's order)
  function more(kind, act, h) {
    const plan = S.routine.plans[kind];
    if (!plan) return;
    Routine.set(kind, act, (plan[act] || 0) + (h || NEGLECT_PLAN_H));
  }
  function atLeast(kind, act, h) {
    const plan = S.routine.plans[kind];
    if (plan && (plan[act] || 0) < h) Routine.set(kind, act, h);
  }
  function habit(id) {
    const N = ensure();
    N.habits = N.habits.filter((x) => x.id !== id);
    N.habits.push({ id, until: S.hour + NEGLECT_HABIT_DAYS * 24, day: Object.assign({}, NEGLECT_HABITS[id]) });
  }
  const sizeWeeks = (w) => Math.max(1, Math.round(w * level().size));

  function act(v) {
    const s = String(v), i = s.indexOf(':');
    const id = s.slice(0, i), what = s.slice(i + 1);
    const a = AREA[id];
    if (!a) return false;
    const st = state(id);
    if (what === 'later') { st.ignored++; return true; }
    if (Object.prototype.hasOwnProperty.call(CONS, s)) return wayBack(a, st, s, what);
    // the fixes
    switch (s) {
      case 'back:exercises': case 'back:physio': case 'health:walk': case 'love:counselling': habit(s); break;
      case 'back:breaks': S.body.eyes = 'breaks'; break;
      case 'health:cook': if (has(Body, 'care')) Body.care('advice'); break;
      case 'rest:sleep': more('weekday', 'sleep'); break;
      case 'spark:side': more('weekday', 'side'); break;
      case 'love:date': more('weekend', 'family', 2 * NEGLECT_PLAN_H); break;
      case 'kids:evening': more('weekday', 'family'); break;
      case 'friends:back': endDrift(st, true); return true;
      default: break;
    }
    fix(st);
    return true;
  }

  function wayBack(a, st, s, what) {
    const kind = CONS[s];
    const size = level().size;
    const days = (d) => S.hour + Math.round(d * 24);
    if (s === 'rest:sleep-plan') more('weekday', 'sleep', 2 * NEGLECT_PLAN_H);
    if (s === 'spark:search' && S.career) S.career.openToOffers = true;
    if (a.id === 'kids') {
      const k = S.people.kids.find((x) => x.id === st.kid) || value(a).kid;
      if (k && k.grow) k.grow.well = Math.max(0, k.grow.well + NEGLECT_KID.well);
      if (k) st.kid = k.id;
    }
    if (!kind) { toRest(st); return true; }
    st.step = 'after';
    const c = { kind, from: S.hour, until: null };
    if (kind === 'course') { c.until = days(sizeWeeks(NEGLECT_COURSE.weeks) * 7); }
    else if (kind === 'laser' || kind === 'backOp') {
      const op = NEGLECT_OP_FOCUS[kind];
      c.until = days(op[0]);
      if (kind === 'laser') { S.hero.glasses = false; S.body.eyes = null; }
    } else if (kind === 'plan') {
      atLeast('weekday', 'sport', NEGLECT_DOCTOR_PLAN.weekday);
      atLeast('weekend', 'sport', NEGLECT_DOCTOR_PLAN.weekend);
      if (s === 'health:trainer') Routine.choose('sport', 'gym');
      c.until = days(NEGLECT_DOCTOR_PLAN.weeks * 7);
    } else if (kind === 'drift') {
      for (const f of S.people.friends) if (f.kind !== 'partner') f.bond = Math.round(f.bond * NEGLECT_DRIFT.bond * 10) / 10;
      const w = sizeWeeks(NEGLECT_DRIFT.weeks) * (what === 'club' ? 0.5 : 1);
      c.until = days(Math.round(w) * 7);
      c.last = S.meters.friends;
      S.events.later.push({ card: 'neglect-friends-back', at: c.until, from: 'fx' });
    } else if (kind === 'apart') {
      const w = sizeWeeks(NEGLECT_APART.weeks) * (what === 'apart-counselling' ? 0.5 : 1);
      c.until = days(Math.round(w) * 7);
      if (what === 'apart-visits') more('weekday', 'family', 2 * NEGLECT_PLAN_H);
      const p = partner();
      if (p) p.away = { from: S.hour, until: c.until };
      if (S.meters.love !== null) S.meters.love = Math.min(S.meters.love, NEGLECT_APART.cap);
    } else if (kind === 'counsel') {
      c.until = days(sizeWeeks(NEGLECT_KID.weeks) * 7);
      c.kid = st.kid;
    }
    st.cons = c;
    st.next = null;
    return true;
  }

  function endDrift(st, met) {
    if (!st.cons || st.cons.kind !== 'drift') { if (met) fix(st); return; }
    toRest(st);
    Events.feed('life', 'Friends are back in touch', {});
  }

  // ── the clock ──

  // the old cards answered since yesterday: a fix of their area, or a hint put off; the burnout card ends the Calm
  // and Mood escalation (it is that consequence, also when it came by itself)
  function readLog() {
    const N = ensure(), L = S.log.cards;
    if (N.seen > L.length) N.seen = 0;              // a new year's log
    while (N.seen < L.length) {
      const e = L[N.seen++], i = e.indexOf(':');
      const card = e.slice(0, i), ch = e.slice(i + 1);
      if (card === 'burnout') { const st = state('mind'); if (st.step !== 'ok') toRest(st); continue; }
      const o = OLD[card];
      if (!o) continue;
      const st = state(o[0]);
      if (st.step === 'ok' || st.step === 'rest' || st.step === 'after') continue;
      if (o[1].indexOf(ch) >= 0) hintOf(st, AREA[o[0]].meters[0], false);
      else fix(st);
    }
  }

  function day() {
    const N = ensure();
    readLog();
    N.habits = N.habits.filter((x) => x.until > S.hour);
    for (const a of NEGLECT_AREAS) {
      const st = N.areas[a.id];
      if (st.step !== 'after' || !st.cons) continue;
      const c = st.cons;
      if (c.kind === 'card') { if (S.hour - c.from > 90 * 24) toRest(st); continue; }   // the card never answered
      if (c.kind === 'apart') {
        const p = partner();
        if (!p || LIVING.indexOf(p.stage) < 0) { toRest(st); continue; }
        if (S.hour >= c.until) {
          p.away = null;
          if (S.meters.love !== null) S.meters.love = Math.max(S.meters.love, NEGLECT_APART.back);
          Events.feed('family', '{partner} came home. You start again, more carefully', { partner: p.name });
          toRest(st);
        } else if (S.meters.love !== null) S.meters.love = Math.min(S.meters.love, NEGLECT_APART.cap);
        continue;
      }
      if (c.kind === 'drift') {
        // the way back is slower: what Friends gained since yesterday counts NEGLECT_DRIFT.gain of it
        const v = S.meters.friends;
        if (typeof c.last === 'number' && v > c.last) S.meters.friends = Math.round((c.last + (v - c.last) * NEGLECT_DRIFT.gain) * 100) / 100;
        c.last = S.meters.friends;
        if (S.hour >= c.until + 21 * 24) endDrift(st, false);   // the old friend's card never answered
        continue;
      }
      if (c.kind === 'counsel') {
        const k = S.people.kids.find((x) => x.id === c.kid);
        if (k && k.grow) k.grow.well = Math.min(100, k.grow.well + NEGLECT_KID.wellDay);
      }
      if (S.hour >= c.until) {
        if (c.kind === 'laser' || c.kind === 'backOp') {
          Meters.add('back', NEGLECT_OP_BACK[c.kind], { text: 'Healed after the operation' });
          Events.feed('health', 'Healed after the operation', {});
        }
        // the exercises the course or the doctors taught stay a habit for good, a little more after each one (BALANCE
        // session 8 · group 7: a back still low after the first course does not bring the same card every few years)
        if (c.kind === 'course' || c.kind === 'laser' || c.kind === 'backOp') {
          for (const m of Object.keys(NEGLECT_KEEP_DAY)) N.kept[m] = Math.min(NEGLECT_KEEP_MAX[m] || NEGLECT_KEEP_DAY[m], Math.round(((N.kept[m] || 0) + NEGLECT_KEEP_DAY[m]) * 100) / 100);
        }
        toRest(st);
      }
    }
  }

  function week() {
    const N = ensure();
    const L = level();
    for (const a of NEGLECT_AREAS) {
      const st = N.areas[a.id];
      if (st.step === 'after') {
        const c = st.cons;
        // a course: its hours this week (taken from today's free time, as a card's)
        if (c && c.kind === 'course') Events.apply({ hours: NEGLECT_COURSE.hWeek }, { text: 'A course of exercises' });
        // a time apart: a lot of family time brings the return a week closer
        if (c && c.kind === 'apart') {
          const pl = S.routine.plans;
          const h = (pl.weekday.family || 0) * 5 + (pl.weekend.family || 0) * 2;
          if (h >= NEGLECT_APART.familyH) {
            c.until = Math.max(S.hour + 24, c.until - WEEK_H);
            const p = partner();
            if (p && p.away) p.away.until = c.until;
          }
        }
        continue;
      }
      if (st.step === 'rest') { if (S.hour >= st.next) reset(st); continue; }
      if (!applies(a)) { if (st.step !== 'ok') reset(st); continue; }
      const v = value(a);
      const low = NEGLECT_LOW[a.id];
      if (v.v >= low + NEGLECT_RECOVER) {
        if (st.step === 'ok') continue;
        if (++st.good >= NEGLECT_RECOVER_WEEKS) {
          if (st.step === 'warned' || st.ignored > 0) Events.feed('health', '✓ {meter} is fine again. The warnings stop', { meter: v.meter });
          reset(st);
        }
        continue;
      }
      st.good = 0;
      if (v.v >= low) continue;                    // between: it holds, nothing moves on
      if (st.step === 'ok') Object.assign(st, fresh(), { step: 'low', since: S.hour, way: wayOf(a) });
      st.weeks++;
      if (v.kid) st.kid = v.kid.id;
      if (st.grace && S.hour < st.grace) continue;
      if (st.step === 'low') {
        if (st.weeks % NEGLECT_HINT_WEEKS === 0) hintOf(st, v.meter, true);
        if (st.hints >= L.hints) warnNext(a, st);
      } else if (st.step === 'warned' && st.next !== null && S.hour >= st.next) warnNext(a, st);
    }
  }

  // ── what the screens and the other modules read ──

  function mods() {
    const out = { focus: 0, day: {} };
    if (!S.neglect) return out;
    const add = (m, x) => { out.day[m] = (out.day[m] || 0) + x; };
    for (const h of S.neglect.habits) if (h.until > S.hour) for (const m of Object.keys(h.day)) add(m, h.day[m]);
    for (const m of Object.keys(S.neglect.kept || {})) add(m, S.neglect.kept[m]);
    for (const id of Object.keys(S.neglect.areas)) {
      const c = S.neglect.areas[id].cons;
      if (!c || !c.until || S.hour >= c.until) continue;
      if (c.kind === 'course') { out.focus += NEGLECT_COURSE.focus; for (const m of Object.keys(NEGLECT_COURSE.day)) add(m, NEGLECT_COURSE.day[m]); }
      if (c.kind === 'laser' || c.kind === 'backOp') out.focus += NEGLECT_OP_FOCUS[c.kind][1];
    }
    return out;
  }

  function away() { const p = partner(); return !!(p && p.away && S.hour < p.away.until); }

  function areaOf(meter) { return BY_METER[meter] || null; }

  function status(id) {
    const a = AREA[id];
    if (!a || !S.neglect) return null;
    const st = S.neglect.areas[id];
    if (!st || st.step === 'ok' || st.step === 'rest') return null;
    const v = value(a);
    const steps = a.ways[st.way] || a.ways.main;
    const low = NEGLECT_LOW[id];
    const nextName = st.warn < steps.warn.length ? steps.warn[st.warn][1] : steps.cons[1];
    const base = { area: id, icon: a.icon, step: st.step, meter: v.meter };
    if (st.step === 'after') {
      const c = st.cons || {};
      const k = a.after[c.kind];
      if (!k || !c.until) return Object.assign(base, { text: '⏳ It happened: {now}.', params: { now: steps.cons[1] } });
      return Object.assign(base, { text: '⏳ {now}: about {left} weeks left. The way back: {way}.',
        params: { now: k[0], way: k[1], left: Math.max(1, Math.ceil((c.until - S.hour) / WEEK_H)) } });
    }
    if (st.grace && S.hour < st.grace) {
      return Object.assign(base, { step: 'grace', text: '✓ You acted on it. If {meter} stays below {low}, the warnings start again in {left} weeks.',
        params: { meter: v.meter, low, left: Math.max(1, Math.ceil((st.grace - S.hour) / WEEK_H)) } });
    }
    if (st.step === 'warned') {
      return Object.assign(base, { text: '⚠️ You were warned. If {meter} stays below {low}, in about {left} weeks: {next}.',
        params: { meter: v.meter, low, next: nextName, left: Math.max(1, Math.ceil(((st.next || S.hour) - S.hour) / WEEK_H)) } });
    }
    return Object.assign(base, { text: '⚠️ {n} of {max} warnings ignored — next: {next}. Keep {meter} above {low}.',
      params: { n: st.hints, max: level().hints, next: nextName, meter: v.meter, low } });
  }
  function list() { const out = []; for (const a of NEGLECT_AREAS) { const s = status(a.id); if (s) out.push(s); } return out; }

  // a card's fx `neglect`, in words for its effects line
  function describe(v) {
    const s = String(v);
    const size = S ? level().size : 1;
    if (NEGLECT_HABITS[s]) return { text: 'A daily habit for {weeks} weeks', params: { weeks: Math.round(NEGLECT_HABIT_DAYS / 7) } };
    switch (s) {
      case 'rest:sleep': return { text: 'Day plan: +{h} h {act} on weekdays', params: { h: NEGLECT_PLAN_H, act: 'sleep' } };
      case 'rest:sleep-plan': return { text: 'Day plan: +{h} h {act} on weekdays', params: { h: 2 * NEGLECT_PLAN_H, act: 'sleep' } };
      case 'spark:side': return { text: 'Day plan: +{h} h {act} on weekdays', params: { h: NEGLECT_PLAN_H, act: 'side' } };
      case 'kids:evening': return { text: 'Day plan: +{h} h {act} on weekdays', params: { h: NEGLECT_PLAN_H, act: 'family' } };
      case 'love:date': return { text: 'Day plan: +{h} h {act} at weekends', params: { h: 2 * NEGLECT_PLAN_H, act: 'family' } };
      case 'back:breaks': return { text: 'A break every hour from now on', params: {} };
      case 'back:eye-course': case 'back:physio-course':
        return { text: '{h} h a week for {weeks} weeks, Focus a little lower', params: { h: NEGLECT_COURSE.hWeek, weeks: Math.max(1, Math.round(NEGLECT_COURSE.weeks * size)) } };
      case 'back:laser': case 'back:back-op':
        return { text: 'Focus lower for {weeks} weeks, then Back & Eyes much better', params: { weeks: Math.max(1, Math.round(NEGLECT_OP_FOCUS[s === 'back:laser' ? 'laser' : 'backOp'][0] / 7)) } };
      case 'health:plan': case 'health:trainer':
        return { text: 'Sport at least {h} h a weekday for {weeks} weeks', params: { h: NEGLECT_DOCTOR_PLAN.weekday, weeks: NEGLECT_DOCTOR_PLAN.weeks } };
      case 'friends:club': case 'friends:time':
        return { text: 'Friends grow back slower for about {weeks} weeks', params: { weeks: Math.max(1, Math.round(NEGLECT_DRIFT.weeks * size * (s === 'friends:club' ? 0.5 : 1))) } };
      case 'love:apart-counselling': case 'love:apart-visits': case 'love:apart-wait':
        return { text: 'Apart for about {weeks} weeks', params: { weeks: Math.max(1, Math.round(NEGLECT_APART.weeks * size * (s === 'love:apart-counselling' ? 0.5 : 1))) } };
      case 'kids:counsellor': return { text: 'Wellbeing helped for {weeks} weeks', params: { weeks: Math.max(1, Math.round(NEGLECT_KID.weeks * size)) } };
      case 'spark:search': return { text: 'Open to offers', params: {} };
      default: return null;
    }
  }

  return { ensure, day, week, act, hint, acted, mods, away, status, list, areaOf, describe, ACTS };
})();
