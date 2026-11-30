'use strict';

// Dev Life — sim/autopilot.js: the player's standing answers to cards (SPEC.md › Idle play) and the gentle nudges.
// With S.autopilot.on, sim/events.js asks Autopilot.answer(instance) for every card that comes (and for a small card
// whose wait ran out); the answer goes into the Life feed as an 'auto' line with its Undo (sim/events.js writes it).
// The rules the player switched on (S.autopilot.rules: rule ids, in RULES' order of priority) answer the cards they
// are about — a card that always pauses (a real decision) only by a rule made for it; without a rule a card that does
// not always pause gets its `auto` choice. Used by sim/events.js, sim/cheats.js, sim/people.js (week), the 🏠 Life
// tab (S4·D: the rules' switches, the nudges) and the bot. Owner: session 4 · track A (life sim). Contract:
// spec/contracts.md › Event cards.
//
//   Autopilot.answer(instance) → choiceId | null   null = the card waits for the player
//   Autopilot.RULES → [{ id, text }]   the standing answers (text: an English key of the `life` sections)
//   Autopilot.has(id) → bool · Autopilot.setRule(id, on) → bool · Autopilot.setOn(on)
//   Autopilot.why(instance) → rule id | null   the rule that answers it (null: the card's own `auto`)
//   Autopilot.nudges() → [{ meter, text, params, apply: { kind, from, to, hours } }]   a meter falling NUDGE_WEEKS
//                                     weeks in a row, with the half hour to move; Autopilot.apply(nudge) → bool;
//                                     Autopilot.dismiss(nudge) closes it (a low meter's nudge closed is a hint
//                                     ignored, applied a hint heeded: sim/neglect.js); Autopilot.planned() (Routine.set and
//                                     Routine.preset: any change of the day plan) drops every nudge and starts every
//                                     meter's falling weeks again, measured on the new plan
//   Autopilot.week()                  the meters' trend for the nudges (sim/people.js › week)
//
// New field (// CONTRACT: added by Autopilot.ensure(), for the integrator to move into State.newLife):
// S.autopilot.trend { meter: [last week's value, weeks falling] }.

const Autopilot = (() => {
  const RULES = [
    { id: 'doctor', text: 'See a doctor at the first symptom' },
    { id: 'rest-first', text: 'Rest when ill or worn out' },
    { id: 'birthdays', text: "Go to friends' birthdays if Friends < 60" },
    { id: 'no-abroad', text: 'Decline conferences abroad' },
    { id: 'love-yes', text: 'Say yes to love' },
    { id: 'kids-yes', text: 'Say yes to a child' },
    { id: 'no-kids', text: 'Not ready for children' },
    { id: 'big-wedding', text: 'A big wedding' },
    { id: 'pet-yes', text: 'Say yes to a pet' },
    { id: 'parents', text: 'Help the parents when they ask' },
    { id: 'cheapest', text: 'Pick the answer that costs least' },
    { id: 'treat', text: 'Treat yourself' }
  ];
  const RULE_IDS = RULES.map((r) => r.id);

  // the cards a rule is about: card id → its choice
  const SICK = { 'student-cold': 'doctor', 'adult-cold': 'doctor', flu: 'doctor', covid: 'doctor', 'back-pain': 'physio',
    'tired-eyes': 'glasses', checkup: 'go', 'checkup-yearly': 'go', 'help-doctor': 'follow',
    // when a warning is ignored (sim/neglect.js): the professional's way
    'neglect-eyes-warn': 'glasses', 'neglect-back-warn': 'physio', 'neglect-health-warn': 'walk', 'neglect-eyes-cons': 'laser',
    'neglect-back-cons': 'physio', 'neglect-health-cons': 'plan' };
  const REST = { 'student-cold': 'bed', 'adult-cold': 'rest', flu: 'bed', covid: 'home', burnout: 'doctor', 'help-vacation': 'week',
    'grey-weeks': 'talk', 'partner-weekend': 'go', 'neglect-rest-warn': 'weekend', 'neglect-mind-warn': 'weekend', 'neglect-rest-cons': 'leave' };
  const LOVE = { crush: 'coffee', 'crush-coffee': 'again', 'meet-at-party': 'number', 'meet-at-hobby': 'coffee',
    'meet-at-conference': 'dinner', 'meet-on-app': 'meet', 'meet-colleague': 'lunch', 'move-in-together': 'yes', proposal: 'ask',
    'love-pause': 'try', 'uni-goodbye': 'stay', 'neglect-love-talk': 'talk', 'neglect-love-divorce': 'counselling',
    'neglect-love-apart': 'counselling' };
  const PARENTS = { 'parents-garden': 'go', 'parents-hospital': 'visit', 'parents-invite': 'go' };
  const KIDS_ASK = ['ready-for-child', 'ready-for-second', 'ready-for-third'];   // "Are we ready?" by the kids there are
  const DECLINE = ['videos', 'decline', 'no', 'skip', 'pass', 'later', 'contact', 'stay'];
  const OPPOSITE = { 'kids-yes': 'no-kids', 'no-kids': 'kids-yes', cheapest: 'treat', treat: 'cheapest' };

  function ensure() {
    const A = S.autopilot;
    if (!Array.isArray(A.rules)) A.rules = [];
    if (!A.trend || typeof A.trend !== 'object') A.trend = {};          // CONTRACT: new field
  }

  const ok = (ch) => !!ch && (!ch.needs || Events.test(ch.needs));
  function choice(c, id) { const ch = (c.choices || []).find((x) => x.id === id); return ok(ch) ? ch.id : null; }
  // the money a choice takes (2010 money) — with the pay its days off miss (Career.daysOffQuote: unpaid days, sick
  // days, a freelancer's hours not billed), the same number its effects line shows — and what it gives the mood and the people
  function cost(ch) {
    const f = ch.fx || {}, sp = f.special;
    let kr = -(typeof f.money === 'number' ? f.money : 0);
    if (sp && sp.kind && typeof Career !== 'undefined' && typeof Career.daysOffQuote === 'function') {
      const q = Career.daysOffQuote(sp.kind, sp.days || 1);
      if (q && q.missed > 0) kr += q.missed / (S.money.priceIndex || 1);
    }
    return kr;
  }
  function joy(ch) { const f = ch.fx || {}; return (f.mood || 0) + (f.friends || 0) + (f.love || 0) + (f.kids || 0) + (f.spark || 0) / 2; }

  // one rule's answer to a card (null: not its card)
  function byRule(rule, c) {
    const id = c.id, tags = c.tags || [];
    switch (rule) {
      case 'doctor': return SICK[id] ? choice(c, SICK[id]) : null;
      case 'rest-first': return REST[id] ? choice(c, REST[id]) : null;
      case 'birthdays': {
        if (id.indexOf('birthday') < 0 || tags.indexOf('friends') < 0) return null;
        const ch = c.choices[S.meters.friends < 60 ? 0 : 1];
        return ch ? choice(c, ch.id) : null;
      }
      case 'no-abroad':
        if (tags.indexOf('conference') < 0 && tags.indexOf('abroad') < 0) return null;
        for (const d of DECLINE) { const x = choice(c, d); if (x) return x; }
        return null;
      case 'love-yes': return LOVE[id] ? choice(c, LOVE[id]) : null;
      case 'kids-yes': return KIDS_ASK.indexOf(id) >= 0 ? choice(c, 'yes') : null;
      case 'no-kids': return KIDS_ASK.indexOf(id) >= 0 ? choice(c, 'later') : null;
      case 'big-wedding': return id === 'wedding-plans' ? choice(c, 'big') : null;
      case 'pet-yes': return id === 'adopt-cat' ? choice(c, 'adopt') : null;
      case 'parents': return PARENTS[id] ? choice(c, PARENTS[id]) : null;
      case 'cheapest':
      case 'treat': {
        if ((c.pause || 'important') === 'always') return null;
        const list = (c.choices || []).filter(ok);
        if (list.length < 2) return null;
        let best = list.find((x) => x.auto) || list[0];
        for (const ch of list) {
          const better = rule === 'cheapest' ? cost(ch) < cost(best) : joy(ch) > joy(best) || (joy(ch) === joy(best) && cost(ch) > cost(best));
          if (better) best = ch;
        }
        return best.id;
      }
      default: return null;
    }
  }

  function why(inst) {
    ensure();
    const c = Events.card(inst.id);
    if (!c) return null;
    for (const r of RULE_IDS) if (S.autopilot.rules.indexOf(r) >= 0 && byRule(r, c)) return r;
    return null;
  }

  function answer(inst) {
    ensure();
    const c = Events.card(inst.id);
    if (!c) return null;
    for (const r of RULE_IDS) {
      if (S.autopilot.rules.indexOf(r) < 0) continue;
      const id = byRule(r, c);
      if (id) return id;
    }
    if ((c.pause || 'important') === 'always') return null;
    const a = (c.choices || []).find((ch) => ch.auto && ok(ch));
    return a ? a.id : null;
  }

  function hasRule(id) { ensure(); return S.autopilot.rules.indexOf(id) >= 0; }
  function setRule(id, on) {
    ensure();
    if (RULE_IDS.indexOf(id) < 0) return false;
    const R = S.autopilot.rules;
    const i = R.indexOf(id);
    if (on && i < 0) {
      R.push(id);
      const j = OPPOSITE[id] ? R.indexOf(OPPOSITE[id]) : -1;
      if (j >= 0) R.splice(j, 1);
    }
    if (!on && i >= 0) R.splice(i, 1);
    return true;
  }
  function setOn(on) { S.autopilot.on = !!on; return true; }

  // ── the nudges: a meter falling for weeks, and the half hour that would help ──

  const NUDGE = {                                   // meter → [the activity that gives the half hour, the one that helps]
    rest: ['hobby', 'sleep'], energy: ['study', 'sleep'], fitness: ['hobby', 'sport'], back: ['hobby', 'sport'], health: ['hobby', 'sport'],
    mood: ['study', 'hobby'], calm: ['side', 'hobby'], spark: ['hobby', 'side'], friends: ['hobby', 'friends'], love: ['hobby', 'family'],
    kids: ['hobby', 'family']
  };

  function week() {
    ensure();
    const T = S.autopilot.trend;
    for (const id of Object.keys(NUDGE)) {
      let v = S.meters[id];
      if (id === 'kids') v = S.people.kids.length ? Math.min.apply(null, S.people.kids.map((k) => k.bond)) : null;
      if (v === null || v === undefined) { delete T[id]; continue; }
      const t = T[id];
      const r = Math.round(v * 10) / 10;
      if (!t) { T[id] = [r, 0]; continue; }
      t[1] = r <= t[0] - NUDGE_FALL ? t[1] + 1 : 0;
      t[0] = r;
    }
  }

  // the screen says it: the text with params { meter, less, more: the activities' ids, h } (ui/why.js names them)
  function nudges() {
    ensure();
    const out = [];
    const T = S.autopilot.trend;
    const plan = S.routine.plans.weekday;
    for (const id of Object.keys(T)) {
      if (T[id][1] < NUDGE_WEEKS || !NUDGE[id]) continue;
      let from = NUDGE[id][0];
      const to = NUDGE[id][1];
      if ((plan[from] || 0) < NUDGE_STEP_H) from = (plan.hobby || 0) >= NUDGE_STEP_H ? 'hobby' : 'study';
      if (from === to || (plan[from] || 0) < NUDGE_STEP_H) continue;
      out.push({ meter: id, text: '{meter} is falling: move {h} h from {less} to {more}?', params: { meter: id, less: from, more: to, h: NUDGE_STEP_H },
        apply: { kind: 'weekday', from, to, hours: NUDGE_STEP_H } });
    }
    return out;
  }

  // a nudge closed with ✕: its meter starts counting the falling weeks again; for a meter already low it is a hint
  // ignored (sim/neglect.js: the warnings' count)
  function dismiss(n) {
    ensure();
    const t = n && S.autopilot.trend[n.meter];
    if (t) t[1] = 0;
    if (n && typeof Neglect !== 'undefined') Neglect.hint(n.meter);
    return !!t;
  }

  // the day plan changed (Routine.set / Routine.preset: a slider, a ready plan, Crunch, a nudge applied, a weekday or
  // a weekend): every nudge was built from the old plan, so all of them go and every meter's trend starts again — the
  // next week() takes the first value on the new plan, and a nudge comes only after NUDGE_WEEKS falling weeks of it
  function planned() {
    ensure();
    S.autopilot.trend = {};
  }

  function apply(n) {
    const a = n && n.apply;
    if (!a) return false;
    const plan = S.routine.plans[a.kind];
    if (!plan || (plan[a.from] || 0) < a.hours) return false;
    if (!Routine.set(a.kind, a.from, plan[a.from] - a.hours)) return false;
    Routine.set(a.kind, a.to, plan[a.to] + a.hours);
    if (S.autopilot.trend[n.meter]) S.autopilot.trend[n.meter][1] = 0;
    if (typeof Neglect !== 'undefined') Neglect.acted(n.meter);   // acted on it: the warnings' count starts again
    return true;
  }

  return { answer, RULES, has: hasRule, setRule, setOn, why, nudges, apply, dismiss, planned, week, ensure };
})();
