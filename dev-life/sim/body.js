'use strict';

// Dev Life — sim/body.js: the body: sleep debt, food and weight, the sport kinds' hours, the weight band; and the
// hooks of illness, check-ups and burnout, written by session 4. Used by sim/clock.js (hour, day, birthday),
// sim/meters.js (foodFx in the daily effects), sim/money.js (the food's shares) and the screens (S.body, S.calc).
// Owner: session 1 · track A (core sim); the section "illness and burnout" at the end: session 4 · track A (life sim).
// Contract: spec/contracts.md › The state › body.
//
//   Body.hour(act, frac)          the sport's hours by kind; then illnessHour (S4·A)
//   Body.day()                    the day that ended: sleep debt, food → Fitness / Health / Mood and weight, the band;
//                                 then illnessDay and burnoutDay (S4·A)
//   Body.birthday()               the year's counters start again (sport hours, sick days)
//   Body.weightBand() → 'fit' | 'ok' | 'heavy-ish' | 'heavy'
//   Body.foodShares() → { fast, cook, canteen, delivery }   the food eaten now ("Money is tight": the cheapest)
//   Body.foodFx() → { meter: { foodKind: points a day } }   the food's daily effects (pure)
//   Body.setpointKg() → kg        the weight the body drifts back to (BMI WEIGHT_SETPOINT_BMI at the hero's height)

const Body = {
  hour(act, frac) {
    if (act === 'sport') {
      const kind = S.routine.choices.sport || 'running';
      const s = S.body.sports[kind] || (S.body.sports[kind] = { since: S.hour, hoursYear: 0 });
      s.hoursYear += frac;
    }
    this.illnessHour(act, frac);
  },

  foodShares() {
    if (S.money.tight) { const o = { fast: 0, cook: 0, canteen: 0, delivery: 0 }; o[FOOD_CHEAPEST] = 1; return o; }
    return S.home.food;
  },

  foodFx() {
    const out = {};
    const sh = this.foodShares();
    for (const k of Object.keys(FOOD)) {
      const share = sh[k] || 0;
      if (!share) continue;
      for (const id of ['fitness', 'health', 'mood']) {
        const v = FOOD[k][id] * share;
        if (v) (out[id] || (out[id] = {}))[k] = v;
      }
    }
    return out;
  },

  setpointKg() { const m = S.hero.heightCm / 100; return WEIGHT_SETPOINT_BMI * m * m; },

  weightBand() {
    const m = S.hero.heightCm / 100;
    const bmi = S.hero.weightKg / (m * m);
    for (const b of WEIGHT_BANDS) {
      if (bmi < b[0]) {
        if (b[1] === 'fit' && S.meters.fitness < WEIGHT_FIT_MIN_FITNESS) return 'ok';
        return b[1];
      }
    }
    return 'heavy';
  },

  day() {
    const day = S.hour / 24 - 1;                  // the day that ended
    const plan = Routine.planFor(day);
    // sleep debt: hours below the need add up; hours above it pay back slowly
    const slept = plan.sleep;
    const b = S.body;
    if (slept < SLEEP_NEED_H) b.sleepDebt += SLEEP_NEED_H - slept;
    else b.sleepDebt -= (slept - SLEEP_NEED_H) * SLEEP_DEBT_PAYBACK + (b.sleepDebt > 0 ? 0.25 : 0);
    b.sleepDebt = Math.max(0, Math.min(SLEEP_DEBT_MAX, Math.round(b.sleepDebt * 100) / 100));
    // weight: the food's energy against the sport, a slower base with the years, the body's own set point
    const sh = this.foodShares();
    let kcal = 0;
    for (const k of Object.keys(FOOD)) kcal += (sh[k] || 0) * FOOD[k].kcal;
    const age = State.age();
    const surplus = kcal - WEIGHT_KCAL_NEUTRAL - plan.sport * WEIGHT_SPORT_H + Math.max(0, (age - 20) / 10) * WEIGHT_AGE_DECADE;
    let dk = surplus * WEIGHT_K + (this.setpointKg() - S.hero.weightKg) * WEIGHT_PULL;
    dk = Math.max(-WEIGHT_STEP_MAX, Math.min(WEIGHT_STEP_MAX, dk));
    S.hero.weightKg = Math.round((S.hero.weightKg + dk) * 1000) / 1000;
    S.calc.weightBand = this.weightBand();
    this.illnessDay();
    this.burnoutDay();
  },

  birthday() {
    for (const k of Object.keys(S.body.sports)) S.body.sports[k].hoursYear = 0;
    S.body.sickDaysYear = 0;
  },

  // ── illness and burnout · owner: session 4 · track A ──────────────────────────────────────────────────────────
  // spec/life.md › Illness and burnout. Illnesses (S.body.illness: cold, flu, covid — the cards' fx.illness; an
  // adult's cold is rolled here and offered as the card `adult-cold`), the ailments (back-pain: S.body.pain,
  // eye-strain: S.body.eyes) with their Focus, how a card treated them (read from S.log.cards: a doctor, the bed,
  // pushing through, physio, glasses, the 20-20-20 breaks, a check-up's `go` → S.body.checkup), sick days, and the
  // burnout risk by Calm, Rest, Mood and overtime with its phases; the burnout card itself is data/events.js'
  // (`burnout`, rolled at a risk ≥ 95), its answer starts the "lesson learned" year.
  //   Body.illness(id)         fx.illness: 'cold' | 'flu' | 'covid' | 'back-pain' | 'eye-strain'
  //   Body.lifeMods() → { focus, day }   the ailments' Focus and the breaks' Back & Eyes (sim/home.js › mods)
  //   Body.burnoutPhase() → 'fine' | 'warning' | 'hot' | 'edge' | 'burnout'
  //   Body.ill() → null | { id, daysLeft }
  // New fields (// CONTRACT: added by illnessEnsure, for the integrator to move into State.newLife): S.body.pain
  // (null | { id: 'back', until }), S.body.eyes (null | 'tired' | 'glasses' | 'breaks'), S.body.logSeen (the entries
  // of S.log.cards read), S.body.ills and S.body.burnouts (counts over the life).

  illnessEnsure() {
    const b = S.body;
    if (b.pain === undefined) b.pain = null;
    if (b.eyes === undefined) b.eyes = S.hero.glasses ? 'glasses' : null;
    if (typeof b.logSeen !== 'number') b.logSeen = S.log.cards.length;
    if (typeof b.ills !== 'number') b.ills = 0;
    if (typeof b.burnouts !== 'number') b.burnouts = 0;
  },

  illness(id) {
    this.illnessEnsure();
    const b = S.body;
    if (id === 'back-pain') {
      if (!b.pain) { b.pain = { id: 'back', until: S.hour + BACK_PAIN_IGNORE_DAYS * 24 }; Events.feed('health', 'Your back hurts', {}); Bus.emit('illness', { id }); }
      return;
    }
    if (id === 'eye-strain') {
      if (b.eyes !== 'glasses' && b.eyes !== 'breaks') { b.eyes = 'tired'; Events.feed('health', 'Your eyes are tired', {}); Bus.emit('illness', { id }); }
      return;
    }
    const def = ILLNESS[id];
    if (!def) return;
    // a cold does not replace a worse illness; a worse one replaces a cold
    if (b.illness && b.illness.until > S.hour && (id === 'cold' || b.illness.id !== 'cold')) return;
    let days = Rng.int(def.days[0], def.days[1]);
    const p = S.people.partner;
    if (p && ['living', 'engaged', 'married'].indexOf(p.stage) >= 0) days *= ILLNESS_PARTNER_X;
    b.illness = { id, from: S.hour, until: S.hour + Math.round(days * 24), treated: false };
    b.ills++;
    const T = { cold: 'You caught a cold', flu: 'You have the flu', covid: 'You have COVID' };
    Events.feed('health', T[id] || T.cold, {});
    Bus.emit('illness', { id });
    if (S.flags.doCare) this.care();
  },

  // how the illness is treated: S.flags.doCare (sim/people.js' cards) or a card's answer (data/events.js)
  care(how) {
    const F = S.flags;
    const v = how || F.doCare;
    if (!how) delete F.doCare;
    const b = S.body, ill = b.illness;
    if (v === 'advice') {
      // the doctor's advice: half the fast food becomes cooking
      const f = S.home.food;
      if (f.fast > 0 && typeof Home !== 'undefined' && typeof Home.setFood === 'function') {
        Home.setFood({ fast: f.fast / 2, cook: f.cook + f.fast / 2, canteen: f.canteen, delivery: f.delivery });
      }
      return;
    }
    if (!ill || ill.treated || !ILLNESS_CARE_X[v]) return;
    ill.until = ill.from + Math.round((ill.until - ill.from) * ILLNESS_CARE_X[v]);
    ill.treated = v !== 'push';
  },

  // a card answered (an S.log.cards entry 'cardId:choiceId'): what it means for the body
  answered(entry) {
    const i = entry.indexOf(':');
    const card = entry.slice(0, i), ch = entry.slice(i + 1);
    const b = S.body;
    if (['student-cold', 'kindergarten-cold', 'flu', 'covid'].indexOf(card) >= 0) {
      this.care(ch === 'doctor' ? 'doctor' : ch === 'classes' || ch === 'you' ? 'push' : 'rest');
    } else if (card === 'back-pain' && b.pain) {
      b.pain.until = S.hour + (ch === 'physio' ? PHYSIO_DAYS : ch === 'chair' ? 2 * PHYSIO_DAYS : BACK_PAIN_IGNORE_DAYS) * 24;
    } else if (card === 'tired-eyes') {
      if (ch === 'glasses') { S.hero.glasses = true; b.eyes = 'glasses'; }
      else if (ch === 'breaks') b.eyes = 'breaks';
    } else if ((card === 'checkup' || card === 'checkup-yearly') && ch === 'go') {
      b.checkup = S.hour;
    } else if (card === 'burnout') {
      b.lessonUntil = S.hour + BURNOUT_LESSON_DAYS * 24;
      b.burnout = Math.min(b.burnout, BURNOUT_AFTER);
      b.burnouts++;
      Meters.add('spark', BURNOUT_SPARK, { text: 'Burnout' });
      Bus.emit('burnout', {});
    }
  },

  illnessHour(act, frac) {
    const b = S.body;
    if (typeof b.logSeen !== 'number') this.illnessEnsure();
    const L = S.log.cards;
    if (b.logSeen > L.length) b.logSeen = 0;          // a new year's log
    while (b.logSeen < L.length) this.answered(L[b.logSeen++]);
    if (S.flags.doCare) this.care();
    const ill = b.illness;
    if (!ill) return;
    if (S.hour >= ill.until) {
      b.illness = null;
      Events.feed('health', 'You are well again', {});
      Bus.emit('recovered', { id: ill.id });
    } else if (act !== 'sleep' && ILLNESS[ill.id]) Meters.add('energy', ILLNESS[ill.id].energyH * frac);
  },

  illnessDay() {
    this.illnessEnsure();
    const b = S.body;
    const sp = S.routine.special;
    if (b.illness || (sp && sp.kind === 'sick')) {
      b.sickDaysYear++;
      S.log.sick = (S.log.sick || 0) + 1;
      if (b.illness && ILLNESS[b.illness.id]) Meters.add('mood', ILLNESS[b.illness.id].moodDay, { text: 'Illness' });
    }
    if (S.flags.glasses && !S.hero.glasses) { S.hero.glasses = true; b.eyes = 'glasses'; }
    if (b.pain && (S.hour >= b.pain.until || S.meters.back >= 50)) { b.pain = null; Events.feed('health', 'Your back feels fine again', {}); }
    if (b.eyes === 'tired' && S.meters.back >= 60 && State.age() < EYES_AGE) b.eyes = null;
    // an adult's cold (the student years have their own card): more likely in winter, with low Health or Rest and
    // with small kids at the kindergarten; COVID and the flu are the content's cards
    if (!b.illness && S.uni.status !== 'studying' && !(sp && sp.kind === 'sick')) {
      let p = ILLNESS.cold.chance[Cal.season(Cal.at(S.hour).m)] || 0;
      if (S.meters.health < ILLNESS_HEALTH[0]) p *= 1 + (ILLNESS_HEALTH[0] - S.meters.health) / ILLNESS_HEALTH[1];
      if (S.meters.rest < ILLNESS_REST_LOW) p *= 1 + (ILLNESS_REST_LOW - S.meters.rest) / ILLNESS_REST_LOW;
      // (a private kindergarten or a nanny brings fewer colds home: sim/kids.js › colds)
      let kg = 0;
      if (typeof Kids !== 'undefined') kg = Kids.colds();
      else for (const k of S.people.kids) { const a = Cal.age(k.born, S.hour); if (a >= KINDERGARTEN_AGES[0] && a < KINDERGARTEN_AGES[1]) kg++; }
      p *= 1 + ILLNESS_KIDS_X * kg;
      if (Rng.chance(p)) {
        if (Events.card('adult-cold') && !Events.pending('adult-cold')) Events.offer('adult-cold', {}, 'fx');
        else this.illness('cold');
      }
    }
  },

  burnoutDay() {
    this.illnessEnsure();
    const b = S.body, m = S.meters;
    const lows = (m.calm < BURNOUT_LOW ? 1 : 0) + (m.rest < BURNOUT_LOW ? 1 : 0) + (m.mood < BURNOUT_LOW ? 1 : 0);
    let d = lows === 3 ? BURNOUT_RISE_ALL : lows === 2 ? BURNOUT_RISE_TWO : -BURNOUT_FALL;
    const day = S.hour / 24 - 1;
    const plan = Routine.planFor(day);
    d += Math.max(0, (plan.work || 0) - Routine.workCore(Routine.kindOf(day))) * BURNOUT_OVERTIME;
    const sp = S.routine.special;
    if (sp && ['vacation', 'recovery', 'sick'].indexOf(sp.kind) >= 0) d = -3 * BURNOUT_FALL;
    if (d > 0 && b.lessonUntil && S.hour < b.lessonUntil) d *= BURNOUT_LESSON_X;
    const was = this.burnoutPhase();
    b.burnout = Math.max(0, Math.min(100, Math.round((b.burnout + d) * 100) / 100));
    const now = this.burnoutPhase();
    if (now !== was && d > 0 && (now === 'hot' || now === 'edge')) Events.feed('health', now === 'hot' ? 'Burnout risk is high: time to rest more' : 'Burnout is close: rest now', {});
  },

  burnoutPhase() {
    const r = S.body.burnout;
    for (const p of BURNOUT_PHASES) if (r < p[0]) return p[1];
    return 'burnout';
  },

  lifeMods() {
    const b = S.body;
    const out = { focus: 0, day: {} };
    if (b.illness) out.focus += ILLNESS_FOCUS;
    if (b.pain) out.focus += BACK_PAIN_FOCUS;
    if (b.eyes === 'tired') out.focus += EYES_FOCUS;
    if (b.eyes === 'breaks') Object.assign(out.day, EYES_BREAKS_DAY);
    return out;
  },

  ill() {
    const i = S.body.illness;
    return i ? { id: i.id, daysLeft: Math.max(0, Math.ceil((i.until - S.hour) / 24)) } : null;
  }
};
