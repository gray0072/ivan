'use strict';

// Dev Life — sim/clock.js: the hour step: advances S.hour by one and runs the hour, the day, the week, the month and
// the birthday in a fixed order (routine → meters → body → money → skills → university/career → people → events →
// goals → year log), setting S.now. Used by game.js (Clock.advance each frame, ⏭ Clock.nextEvent), the bot and the
// checkers. Owner: session 1 · track A (core sim). Contract: spec/contracts.md › Time.
//
//   Clock.step()                  one game hour; emits hour / day / week / month / birthday / chapter / activity / pop
//   Clock.advance(hours) → done   steps up to `hours`; stops early when a card opens (S.events.open holds only cards
//                                 that pause — one that does not waits in S.events.queue) and never steps while one is
//                                 open; returns the hours done
//   Clock.nextEvent(maxHours)     ⏭: steps until a card opens or maxHours pass; returns the hours done
//   Clock.ensure()                the modules' own fields and the first month of a new life (run by step; call it
//                                 after S = … to read derived values before the first step)
//   Clock.now()                   S.now for the hour the clock is in (S.hour, the one the screen's time shows — the
//                                 next to be stepped): run after every step, by ensure, and by the routine when a plan
//                                 or a choice changes; an exam or a defence that hour (University.nowAt) comes first
//
// Other modules join the step by having the function (a stub `{}` is skipped): each hour, once per activity in the
// hour, `X.hour(act, frac)` (frac = the share of the hour, 0.25..1) for University and Career; at midnight after the
// core's daily effects `X.day()` for University, Career, People, Home, Computer, Market, Neglect; on Monday `X.week()`
// for People, Career and Neglect (sim/neglect.js: the steps when a warning is ignored); on the 1st after the core's
// month `X.month()` for Market, University, Career, People, Home, Computer, Goals; on the birthday `Goals.birthday()`; each hour after the activities `People.hour()` and
// `Computer.hour()` (the parcels), then the cards, then `Goals.hour()`.

const Clock = (() => {
  let ready = null;            // the S the modules' ensure() ran for (a new life, a load, a fixture)

  const has = (mod, fn) => !!mod && typeof mod[fn] === 'function';
  function each(fn, mods) { for (const m of mods) if (has(m, fn)) m[fn](); }

  function ensure() {
    if (ready === S) return;
    ready = S;
    Routine.ensure();
    Skills.ensure();
    Money.ensure();
    Events.ensure();
    Routine.fix();
    now();
    // the weekly arrows are refreshed at midnight; here only filled when missing (so a reload changes nothing)
    if (!S.calc.weekly || !Object.keys(S.calc.weekly).length) Meters.refreshWeekly();
  }

  function dayStart(h) {
    const day = h / 24;
    const d = Cal.date(day);
    // the day that ended: its slow effects
    Body.day();
    Meters.day();
    Money.day(d);
    Skills.day();
    each('day', [University, Career, People, Home, Computer, Market, Neglect]);
    // the new day: a special day may end, the fixed hours follow the situation
    Routine.day();
    // the 1st: the old month closes first, then the new one opens
    const monthStart = d.d === 1;
    if (monthStart) {
      Money.closeMonth();
      YearLog.month();
      chapter();
      Money.openMonth();
      each('month', [Market, University, Career, People, Home, Computer, Goals]);
    }
    Meters.refreshWeekly();
    Bus.emit('day', { day, dow: d.dow });
    Events.hook('day');
    if (d.dow === 0) {
      each('week', [People, Career, Neglect]);
      Bus.emit('week', { day });
      Events.hook('week');
    }
    if (monthStart) {
      Bus.emit('month', { ym: S.money.month.ym });
      Events.hook('month');
    }
    const age = Cal.age(S.hero.born, h);
    if (age !== Cal.age(S.hero.born, h - 1)) {
      YearLog.closeYear();
      Body.birthday();
      if (has(Goals, 'birthday')) Goals.birthday();
      Bus.emit('birthday', { age });
      Events.hook('birthday');
    }
  }

  // S.chapter by CHAPTERS' months; emits chapter when it changes
  function chapter() {
    const ym = Cal.ym(S.hour);
    let n = S.chapter;
    for (const c of CHAPTERS) if (ym >= c.from && (c.to === null || ym <= c.to)) n = c.n;
    if (n !== S.chapter) { S.chapter = n; Bus.emit('chapter', { n }); }
  }

  // S.now for the hour the clock is in: the activity that fills most of it (the first on a tie), its place, the
  // vignette of an 'out' one and the detail — or the exam the hero sits that hour; `trip`: a vacation's place
  // (Routine.trip: 'sea' | 'cabin' | 'home', null when none) — the scene draws the trip, the HUD's line names it
  function now() {
    if (!S || !S.now) return;
    const comp = Routine.hourComp(S.hour);
    let best = comp[0];
    for (const c of comp) if (c[1] > best[1]) best = c;
    const sit = has(University, 'nowAt') ? University.nowAt(S.hour) : null;
    const act = sit ? sit.act : best[0];
    const prev = S.now.act;
    const place = sit ? 'out' : Routine.place(act);
    const vignette = sit ? sit.vignette : place === 'out' ? Routine.vignette(act) : null;
    const until = sit ? S.hour + 1 : best[3];
    const detail = sit ? sit.detail : Routine.detail(act);
    const trip = has(Routine, 'trip') ? Routine.trip() : null;
    if (act === prev && S.now.until === until && S.now.vignette === vignette && S.now.place === place && S.now.detail === detail && S.now.trip === trip) return;
    S.now = { act, until, place, vignette, detail, trip };
    if (act !== prev) Bus.emit('activity', { act, prev, until, place, vignette });
  }

  function step() {
    ensure();
    const h = S.hour;
    if (h % 24 === 0) dayStart(h);
    const comp = Routine.hourComp(h);
    Meters.hourStart();
    Money.hourStart();
    Skills.hourStart();
    const uni = has(University, 'hour'), career = has(Career, 'hour');
    for (const c of comp) {
      const act = c[0], frac = c[1];
      Meters.hour(act, frac, c[2]);
      Body.hour(act, frac);
      Skills.hour(act, frac);
      if (uni) University.hour(act, frac);
      if (career) Career.hour(act, frac);
    }
    Meters.calc();
    if (has(People, 'hour')) People.hour();
    if (has(Computer, 'hour')) Computer.hour();
    Events.hour();
    if (has(Goals, 'hour')) Goals.hour();
    for (const c of comp) YearLog.hour(c[0], c[1]);
    S.hour = h + 1;
    now();
    pops();
    Bus.emit('hour', { hour: h });
  }

  // at most one pop of each kind an hour: the scene's icons over the hero
  function pops() {
    const m = Meters.hourPop();
    if (m) Bus.emit('pop', { kind: 'meter', id: m.id, sign: m.sign });
    const k = Money.hourPop();
    if (k) Bus.emit('pop', { kind: 'money', id: k.id, sign: k.sign });
    const s = Skills.hourPop();
    if (s) Bus.emit('pop', { kind: 'skill', id: s.id, sign: s.sign });
  }

  function advance(hours) {
    let done = 0;
    while (done < hours && !S.events.open) { step(); done++; }
    return done;
  }

  function nextEvent(maxHours) { return advance(maxHours === undefined ? 24 * 366 : maxHours); }

  return { step, advance, nextEvent, ensure, now };
})();
