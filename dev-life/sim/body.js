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
  // The hooks the core calls; empty until session 4 (spec/life.md › Illness and burnout): S.body.illness,
  // sickDaysYear, checkup, burnout (the risk 0..100: S.calc.burnoutHot above 50), lessonUntil, the cards they bring,
  // Routine.special('sick' | 'recovery', days) for the days in bed. Events.apply calls Body.illness(id) for fx.illness
  // when it exists.

  illnessHour(act, frac) { /* session 4 · track A */ },
  illnessDay() { /* session 4 · track A */ },
  burnoutDay() { /* session 4 · track A */ }
};
