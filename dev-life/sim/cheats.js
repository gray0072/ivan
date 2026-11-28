'use strict';

// Dev Life — sim/cheats.js: the debug cheats' sim side (SPEC.md › Cheats): +1 year, a chapter's start, pass the exam,
// money, meters, an event now, the birthday now; the offer and the shop are stubs until their sims exist. Each cheat
// marks the life S.cheated = true (the Memoir and the Gallery leave it out of the records) and emits `cheat` { text,
// params } — the banner (ui/hud.js). No DOM: the keys are read by game.js (keyboard only, Shift + a key, never while
// typing). Owner: the integrator. Contract: spec/contracts.md › Events (cheat).
//
//   Cheats.KEYS                   { code: id } — KeyY year, Digit1..7 chapter1..7, KeyX exam, KeyM money, KeyF meters,
//                                 KeyO offer, KeyE event, KeyB birthday, KeyH shop (each with Shift)
//   Cheats.forKey(code) → id | null
//   Cheats.run(id) → { text, params } | null   does it, marks the life, emits cheat; null when there is no life
//   Cheats.fastForward(hours) → hours done     steps the clock with every card answered as the autopilot would (the
//                                 card's `auto` choice, else its `ignore`, else the last one that can be taken), the
//                                 Bus muted (no banners or sounds for a year of hours)
//
// CONTRACT: the `cheat` event carries `params` too (the banner's numbers and ids); Shift+2…7 run a typical life up to
// the chapter's first day when it is at most CHEAT_FORWARD_MAX_YEARS ahead, and beyond that only move the date (the
// career and the later chapters' sims do not exist yet), saying so in the banner; Shift+1 starts the same hero's
// life again (a new S: game.js sees it and clears the old saves); University.cheatPass() → { subject } is used for
// Shift+X when S2·A offers it, else the first subject without a grade gets Excellent here.

const Cheats = (() => {
  const KEYS = {
    KeyY: 'year', KeyX: 'exam', KeyM: 'money', KeyF: 'meters', KeyO: 'offer', KeyE: 'event', KeyB: 'birthday', KeyH: 'shop',
    Digit1: 'chapter1', Digit2: 'chapter2', Digit3: 'chapter3', Digit4: 'chapter4', Digit5: 'chapter5', Digit6: 'chapter6', Digit7: 'chapter7'
  };
  const has = (mod, fn) => !!mod && typeof mod[fn] === 'function';

  function forKey(code) { return KEYS[code] || null; }

  // the date as numbers (a banner's param: the sim has no tr())
  function ymd(hour) {
    const a = Cal.at(hour);
    return a.y + '-' + String(a.m).padStart(2, '0') + '-' + String(a.d).padStart(2, '0');
  }

  // the answer the autopilot would give an open card; a card nobody can answer is dropped
  function autoAnswer(inst) {
    const c = Events.card(inst.id);
    if (!c) { S.events.open = null; return; }
    const ok = (ch) => ch && (!ch.needs || Events.test(ch.needs));
    const list = c.choices || [];
    let id = has(Autopilot, 'answer') ? Autopilot.answer(inst) : null;
    if (!id) { const a = list.find((ch) => ch.auto && ok(ch)); if (a) id = a.id; }
    if (!id && c.ignore && ok(list.find((ch) => ch.id === c.ignore))) id = c.ignore;
    if (!id) { const l = list.filter(ok); if (l.length) id = l[l.length - 1].id; }
    if (!id || !Events.choose(inst.iid, id, true)) S.events.open = null;
  }

  function fastForward(hours) {
    let left = Math.max(0, Math.round(hours)), done = 0;
    Bus.mute(true);
    try {
      while (left > 0) {
        if (S.events.open) { autoAnswer(S.events.open); continue; }
        const n = Clock.advance(left);
        left -= n;
        done += n;
      }
      while (S.events.open) autoAnswer(S.events.open);
    } finally { Bus.mute(false); }
    S.frac = 0;
    return done;
  }

  // a new life of the same hero, on the first day of university
  function restart() {
    const h = S.hero;
    S = State.newLife({ seed: S.seed, name: h.name, look: h.look, born: h.born, background: S.uni.background, dreams: S.goals.dreams,
      difficulty: S.difficulty, start: S.start });
    YearLog.clear();
    Clock.ensure();
  }

  function chapter(n) {
    if (n === 1) { restart(); return { text: 'Cheat: a new life from chapter 1, {date}.', params: { date: ymd(S.hour) } }; }
    const ch = CHAPTERS.find((c) => c.n === n);
    if (!ch) return null;
    const target = Cal.parse(ch.from);
    if (target <= S.hour) return { text: 'Cheat: chapter {n} has already begun.', params: { n } };
    if (Cal.yearF(target) - Cal.yearF(S.hour) <= CHEAT_FORWARD_MAX_YEARS) {
      fastForward(target - S.hour);
      return { text: 'Cheat: a typical life up to chapter {n}, {date}.', params: { n, date: ymd(S.hour) } };
    }
    // too far for the sims there are: only the date moves, to the chapter's first midnight
    S.events.open = null;
    S.events.queue = [];
    S.events.later = [];
    S.hour = target;
    S.frac = 0;
    S.chapter = n;
    return { text: 'Cheat: moved to chapter {n}, {date}. The years before it are not simulated yet.', params: { n, date: ymd(S.hour) } };
  }

  // the current exam passed with Excellent, or the thesis defended
  function exam() {
    if (has(University, 'cheatPass')) {
      const r = University.cheatPass();
      if (r) return { text: 'Cheat: {subject} passed with Excellent.', params: { subject: r.subject || String(r) } };
    }
    const u = S.uni;
    if (['studying', 'evening', 'master'].indexOf(u.status) < 0) return { text: 'Cheat: no exam to pass now.', params: {} };
    const s = u.subjects.find((x) => x.grade === null || x.grade === undefined);
    if (!s) {
      if (u.thesis && typeof u.thesis === 'object' && !u.thesis.defended) {
        u.thesis.defended = true;
        u.thesis.grade = 5;
        return { text: 'Cheat: the thesis defended with Excellent.', params: {} };
      }
      return { text: 'Cheat: no exam to pass now.', params: {} };
    }
    s.progress = 100;
    s.tries = (s.tries || 0) + 1;
    s.grade = 5;
    u.grades.push({ id: s.id, grade: 5, term: Cal.at(S.hour).y + '-' + u.term, try: s.tries });
    const graded = u.grades.filter((g) => g.grade > 0);
    u.avg = graded.length ? Math.round(graded.reduce((n, g) => n + g.grade, 0) / graded.length * 100) / 100 : null;
    u.debts = (u.debts || []).filter((id) => id !== s.id);
    Bus.emit('exam', { subject: s.id, grade: 5, try: s.tries });
    return { text: 'Cheat: {subject} passed with Excellent.', params: { subject: s.id } };
  }

  function meters() {
    for (const id of Object.keys(S.meters)) if (S.meters[id] !== null) S.meters[id] = CHEAT_METERS_TO;
    for (const k of S.people.kids) k.bond = CHEAT_METERS_TO;
    Meters.calc();
    return { text: 'Cheat: every meter to {n}.', params: { n: CHEAT_METERS_TO } };
  }

  // a random card that can come now (its dates and conditions hold), one that pauses when there is one
  function event() {
    const today = ymd(S.hour);
    const inRange = (w) => !w.at && !(w.from && today < String(w.from)) && !(w.to && today.slice(0, String(w.to).length) > String(w.to));
    const can = EVENT_CARDS.filter((c) => c.when && c.when.chance > 0 && inRange(c.when) && !Events.pending(c.id) && Events.test(c.when.if));
    const pausing = can.filter((c) => c.pause !== 'never');
    const pool = pausing.length ? pausing : can;
    if (!pool.length) return { text: 'Cheat: no card can come now.', params: {} };
    const c = Rng.pick(pool);
    Events.offer(c.id, null, 'cheat');
    return { text: 'Cheat: a card now — {card}.', params: { card: c.id } };
  }

  const RUN = {
    year() {
      const a = Cal.at(S.hour);
      fastForward(Cal.hourOf(a.y + 1, a.m, Math.min(a.d, 28), a.h) - S.hour);
      return { text: 'Cheat: one year later, {date}.', params: { date: ymd(S.hour) } };
    },
    exam,
    money() { Money.add('gift', CHEAT_MONEY); return { text: 'Cheat: +{n} money.', params: { n: CHEAT_MONEY } }; },
    meters,
    offer() {
      const o = has(Offers, 'roll') ? Offers.roll() : null;
      if (o) { S.career.offers.push(o); Bus.emit('offer', { offer: o }); return { text: 'Cheat: a job offer now.', params: {} }; }
      return { text: 'Cheat: job offers are not in the game yet.', params: {} };
    },
    event,
    birthday() {
      const age = State.age();
      Bus.emit('birthday', { age });
      Events.hook('birthday');
      return { text: 'Cheat: the birthday now ({n}). The report comes later.', params: { n: age } };
    },
    shop() { return { text: 'Cheat: the shop and the Codex are not in the game yet.', params: {} }; }
  };

  function run(id) {
    if (!S || !id) return null;
    const r = id.indexOf('chapter') === 0 ? chapter(+id.slice(7)) : RUN[id] ? RUN[id]() : null;
    if (!r) return null;
    S.cheated = true;
    Bus.emit('cheat', r);
    return r;
  }

  return { KEYS, forKey, run, fastForward };
})();
