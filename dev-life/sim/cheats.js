'use strict';

// Dev Life — sim/cheats.js: the debug cheats' sim side (SPEC.md › Cheats): +1 year, a chapter's start (a typical life
// up to it), pass the exam, money, meters, a job offer, an event now, the birthday now, the shop and the Codex open.
// Each cheat marks the life S.cheated = true (the Memoir and the Gallery leave it out of the records) and emits
// `cheat` { text, params } — the banner (ui/hud.js). No DOM: the keys are read by game.js (keyboard only, Shift + a
// key, never while typing). Owner: the integrator. Contract: spec/contracts.md › Events (cheat).
//
//   Cheats.KEYS                   { code: id } — KeyY year, Digit1..7 chapter1..7, KeyX exam, KeyM money, KeyF meters,
//                                 KeyO offer, KeyE event, KeyB birthday, KeyH shop (each with Shift)
//   Cheats.forKey(code) → id | null
//   Cheats.run(id, { later }?) → { text, params, job? } | null   does it, marks the life, emits cheat; null when there
//                                 is no life. With later: true a chapter's typical life is not run here: the result
//                                 carries its job, the caller (game.js) runs it a slice a frame (forwardStep) and then
//                                 emits `cheat` with the result's text and params
//   Cheats.fastForward(hours) → hours done     steps the clock with every card answered as the autopilot would (the
//                                 card's `auto` choice, else its `ignore`, else the last one that can be taken), the
//                                 Bus muted (no banners or sounds for a year of hours)
//   Cheats.forward(toHour) → job · Cheats.forwardStep(job, ms) → true when done   a TYPICAL life up to the hour: as
//                                 fastForward, with the autopilot on and the Balanced bot's standing answers (the
//                                 doctor, the birthdays, love, kids up to two, a pet, the parents), and once a month
//                                 the moves of tools/life-bot.js's Balanced policy (the summer job and the internship,
//                                 the shared flat in the 3rd year, furniture and helpers, savings, a home to buy for
//                                 the family, a family car, a maths tutor for a child from ten, a new PC when the old one
//                                 is slow; with no skill in focus, TYPICAL_FOCUS, then TYPICAL_FOCUS_NEXT once they are at
//                                 the top; the paid vacation days taken, TYPICAL_DAYS_OFF)
//                                 — so a chapter starts with a job, a home, maybe a partner and kids. The player's autopilot settings come back after it.
//                                 job.done / job.total: hours, for a progress banner.
//
// CONTRACT: University.cheatPass() → { subject } is used for Shift+X when the university sim offers it, else the
// first subject without a grade gets Excellent here. Shift+1 starts the same hero's life again (a new S: game.js
// sees it and clears the old saves).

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

  // ── a typical life (Shift+2…7): the Balanced bot's habits, once a month ──

  const TYPICAL_RULES = ['doctor', 'birthdays', 'love-yes', 'kids-yes', 'parents', 'pet-yes'];
  const studying = () => S.uni.status === 'studying' || S.uni.status === 'leave';
  function costs() {
    let kr = has(Money, 'foodMonth') ? Money.foodMonth() : 0;
    for (const f of S.money.fixed) if (f.kind !== 'food') kr += f.amount;
    return kr;
  }
  // a new computer when the old one is slow: the shop's build for the money, put together when the box comes
  function typicalPc(y) {
    if (!has(Computer, 'main') || !has(Computer, 'recommend') || !has(Computer, 'order')) return;
    if (!S.computer.orders.length && (S.job || S.uni.year >= 2)) {
      const main = Computer.main();
      if (main && main.perf && main.perf.build < TYPICAL_PC_SLOW) {
        const r = Computer.recommend(y, S.job ? 'mid' : 'budget');
        const ids = [];
        for (const k of Object.keys(r.parts || {})) { const v = r.parts[k]; if (Array.isArray(v)) ids.push(...v); else if (v) ids.push(v); }
        if (r.ok !== 'no' && ids.length && S.money.cash > r.price + 2 * costs()) Computer.order(ids, { for: 'new' });
      }
    }
    for (const b of S.computer.boxes.slice()) {
      const r = Computer.install(b.id, b.for || 'new');
      if (r && r.machine && has(Computer, 'setMain')) Computer.setMain(r.machine.id);
    }
  }
  // its days off (session 8): the paid vacation as the Balanced bot takes it — a week by the sea in July (the 💼 *Plan
  // time off* card), then two weeks at a cabin, a long weekend at a cabin in February, the days between Christmas and
  // New Year at home (TYPICAL_DAYS_OFF); a freelancer only the week by the sea; never while a special day runs
  function typicalDaysOff(job) {
    if (!S.job || S.routine.special || S.events.open || S.body.illness || studying() || !has(Career, 'vacationInfo')) return;
    const a = Cal.at(S.hour), T = job.trips || (job.trips = {}), D = TYPICAL_DAYS_OFF;
    const who = Career.vacationInfo().who, left = Career.vacationInfo().left;
    const trip = (choice) => { const i = Events.offer('time-off'); if (i && !Events.choose(i.iid, choice, true) && S.events.open === i) S.events.open = null; return !!i; };
    if (T.summer2 === a.y) { T.summer2 = null; Money.bill('fun', Money.price(D.summer[1])); Routine.special('vacation', D.summer[0], 'cabin'); return; }
    if (who !== 'employee' && who !== 'freelancer') return;
    if (a.m === 7 && T.sea !== a.y) { T.sea = a.y; if (trip('sea') && who === 'employee') T.summer2 = a.y; return; }
    if (who !== 'employee') return;
    if (a.m === 2 && T.feb !== a.y && left >= 2) { T.feb = a.y; trip('cabin'); return; }
    if (a.m === 12 && a.d >= 20 && T.xmas !== a.y && left >= 3) { T.xmas = a.y; Routine.special('vacation', D.xmas, 'home'); }
  }
  function typicalMonth() {
    const at = Cal.at(S.hour);
    if (S.people.kids.length >= 2 && has(Autopilot, 'setRule')) Autopilot.setRule('kids-yes', false);
    if (studying()) {
      if (has(University, 'internship')) {
        const it = University.internship();
        if (it && !it.taken && !it.result && it.offers && it.offers.length) University.takeInternship(it.offers[0].id);
        if (at.m === 5 && !S.uni.job && !(it && it.taken && !it.result)) University.takeJob('cafe', 'summer');
      }
      if (S.home.id === 'dorm' && S.uni.year >= 3) Home.move('shared-flat');
    }
    typicalPc(at.y);
    if (studying() || !S.job) return;
    // after the studies: comfort, money that buys time, savings, a home of one's own for the family
    for (const x of ['good-mattress', 'sofa', 'dining-table']) Home.buyFurniture(x);
    if (S.desk.items.chair !== 'ergonomic-chair' && has(Computer, 'buyDesk')) Computer.buyDesk('ergonomic-chair');
    Home.buyHelper('dishwasher');
    Home.buyHelper('robot-vacuum');
    if (S.people.kids.length) Home.buyHelper('cleaner');
    // the skills in focus all at the top: a few more of the Balanced bot's direction (session 8)
    if (has(Skills, 'focus') && Skills.focus().length && !Skills.focus().some((k) => Skills.learnable(k))) {
      const more = TYPICAL_FOCUS_NEXT.filter((k) => Skills.learnable(k) && Skills.focus().indexOf(k) < 0).slice(0, TYPICAL_FOCUS.length);
      if (more.length) Skills.setFocus(Skills.focus().concat(more));
    }
    // the kids (session 8, the 🧸 Kids view): the public kindergarten and school, a maths tutor from ten
    if (has(Kids, 'set')) for (const k of Kids.home()) { const a = People.kidAge(k); if (k.pick.tutor === 'none' && a >= 10) Kids.set(k.id, 'tutor', 'maths'); }
    // a family buys a family car once the money is there (session 8: the garage)
    if (S.people.kids.length && has(Garage, 'buy')) {
      const liq = S.money.cash + S.money.savings + S.money.fund, c = Garage.cars()[0];
      if (liq > 3 * Garage.price('family') && (!c || c.id !== 'family')) { if (c) Garage.swap(0, 'family'); else Garage.buy('family'); }
    }
    const extra = S.money.cash - Math.round(TYPICAL_CUSHION_MONTHS * costs());
    if (extra > 1000) { const fund = Math.round(extra / 2); Money.move('cash', 'fund', fund); Money.move('cash', 'savings', extra - fund); }
    const p = S.people.partner, living = !!p && ['living', 'engaged', 'married'].indexOf(p.stage) >= 0;
    const h = Home.def();
    if (living && (!h || !h.buy || h.fits < Home.size() + (S.people.kids.length ? 1 : 0))) {
      const id = Home.pick('buy');
      if (id && (!h || !h.buy || Home.def(id).fits > h.fits)) Home.move(id);
    } else if (h && h.id === 'parents') {
      const id = Home.pick('leave');
      if (id && id !== 'parents') Home.move(id);
    }
  }

  // the job: { from, to, total, done, ym, saved: the player's autopilot }
  function forward(to) {
    const ap = S.autopilot;
    const job = { from: S.hour, to, total: Math.max(0, to - S.hour), done: 0, ym: Cal.ym(S.hour), saved: { on: ap.on, rules: (ap.rules || []).slice() } };
    ap.on = true;
    // with no skill in focus, the Balanced bot's ones (they grow in turns, the lowest first)
    if (has(Skills, 'focus') && !Skills.focus().length) Skills.setFocus(TYPICAL_FOCUS);
    if (has(Autopilot, 'setRule')) for (const r of TYPICAL_RULES) if (!(r === 'kids-yes' && S.people.kids.length >= 2)) Autopilot.setRule(r, true);
    return job;
  }
  function forwardStep(job, ms) {
    const t0 = Date.now();
    Bus.mute(true);
    try {
      while (S.hour < job.to && Date.now() - t0 < ms) {
        if (S.events.open) { autoAnswer(S.events.open); continue; }
        Clock.advance(Math.min(24 * 7, job.to - S.hour));
        while (S.events.open) autoAnswer(S.events.open);
        const ym = Cal.ym(S.hour);
        if (ym !== job.ym) { job.ym = ym; typicalMonth(); }
        typicalDaysOff(job);
      }
      while (S.events.open) autoAnswer(S.events.open);
    } finally { Bus.mute(false); }
    job.done = Math.min(job.total, S.hour - job.from);
    S.frac = 0;
    if (S.hour < job.to) return false;
    S.autopilot.on = job.saved.on;
    S.autopilot.rules = job.saved.rules;
    return true;
  }

  // a new life of the same hero, on the first day of university
  function restart() {
    const h = S.hero;
    S = State.newLife({ seed: S.seed, name: h.name, look: h.look, born: h.born, background: S.uni.background, dreams: S.goals.dreams,
      difficulty: S.difficulty, start: S.start });
    YearLog.clear();
    Clock.ensure();
  }

  function chapter(n, later) {
    if (n === 1) { restart(); return { text: 'Cheat: a new life from chapter 1, {date}.', params: { date: ymd(S.hour) } }; }
    const ch = CHAPTERS.find((c) => c.n === n);
    if (!ch) return null;
    const target = Cal.parse(ch.from);
    if (target <= S.hour) return { text: 'Cheat: chapter {n} has already begun.', params: { n } };
    const job = forward(target + 8);              // past the 1st's midnight step (the clock turns the chapter there): 08:00
    const r = { text: 'Cheat: a typical life up to chapter {n}, {date}.', params: { n, date: ymd(target) } };
    if (later) { r.job = job; return r; }
    while (!forwardStep(job, 1e9));
    return r;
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
    // an offer through the list like any other (its feed line, the Bus `offer`: game.js opens its card)
    offer() {
      const o = has(Offers, 'roll') ? Offers.roll({ source: 'cheat' }) : null;
      if (!o) return { text: 'Cheat: job offers are not in the game yet.', params: {} };
      if (has(Offers, 'receive')) Offers.receive(o);
      else { S.career.offers.push(o); Bus.emit('offer', { offer: o }); }
      return { text: 'Cheat: a job offer now.', params: {} };
    },
    event,
    birthday() {
      const age = State.age();
      Bus.emit('birthday', { age });
      Events.hook('birthday');
      return { text: 'Cheat: the birthday now ({n}). The report comes later.', params: { n: age } };
    },
    // the shop already shows every part of the year; the Codex opens every card (game.js: CodexUI.showAll)
    shop() { return { text: 'Cheat: every part of this year is in the shop, and the Codex is open in full.', params: {} }; }
  };

  function run(id, opts) {
    if (!S || !id) return null;
    const later = !!(opts && opts.later);
    const r = id.indexOf('chapter') === 0 ? chapter(+id.slice(7), later) : RUN[id] ? RUN[id]() : null;
    if (!r) return null;
    S.cheated = true;
    if (!r.job) Bus.emit('cheat', { text: r.text, params: r.params });
    return r;
  }

  return { KEYS, forKey, run, fastForward, forward, forwardStep };
})();
