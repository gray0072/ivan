'use strict';

// Sky Hub — the clock (SPEC.md › Время): every month the day is played from 05:00 to 23:30 at the pace (a game hour is
// HOUR_SECONDS[pace] real seconds at 1×: busy, idle, or empty — no flights at all, all of session 1), × the speed
// (SPEEDS); then the night counts the rest of the month at once — the month's upkeep and wages paid, construction one
// night on, the next month — and lasts NIGHT_SECONDS for the eye before the dawn. Events: `night` { report } and
// `dawn` { month, label }. Called by game.js every frame (`Month.update(dt)`), by sim/cheats.js (Shift+N) and the tools.

const Month = {
  // how fast the day goes: session 2 sets run.pace from the flights and the tray; with no flights it is 'empty'
  pace() { return HOUR_SECONDS[run.pace] ? run.pace : 'empty'; },
  speed() { return SPEEDS[run.speed] || 0; },
  setSpeed(i) { run.speed = clamp(i | 0, 0, SPEEDS.length - 1); GameEvents.emit('speed', { speed: run.speed }); },
  // 0..1 through the played day
  dayFraction() { return clamp((game.clock - DAY_START) / (DAY_END - DAY_START), 0, 1); },

  // dt real seconds since the last frame
  update(dt) {
    if (!game) return;
    const s = this.speed();
    if (!s || !(dt > 0)) return;
    if (game.phase === 'night') {
      run.nightLeft -= dt * s;
      if (run.nightLeft <= 0) this.dawn();
      return;
    }
    game.clock += dt * s * 60 / HOUR_SECONDS[this.pace()];
    if (game.clock >= DAY_END) { game.clock = DAY_END; this.night(); }
  },

  // the day is over: the rest of the month in one go → the night report
  night() {
    const ended = game.month;
    game.phase = 'night';
    game.clock = DAY_END;
    const books = Finance.closeMonth();         // the month as it was played: what opens tonight is paid from the next
    const finished = Construction.night();
    game.month++;
    run.nightLeft = NIGHT_SECONDS;
    const report = {
      month: ended, label: Calendar.label(ended), next: Calendar.label(game.month),
      completed: finished.map((b) => ({ id: b.id, type: b.type, name: bName(b) })),
      building: Construction.list().map((b) => ({ id: b.id, type: b.type, name: bName(b), left: b.build.left })),
      upkeep: books.out.upkeep || 0, wages: books.out.wages || 0,
      spent: books.spent, income: books.income, out: books.out, in: books.in,
      money: game.money, change: books.income - books.spent
    };
    GameEvents.emit('night', { report });
    return report;
  },
  // the next month's played day begins
  dawn() {
    game.phase = 'day';
    game.clock = DAY_START;
    run.nightLeft = 0;
    GameEvents.emit('dawn', { month: game.month, label: Calendar.label() });
  },
  // a whole month at once (Shift+N, the tools): the rest of the day, the night and the dawn → the night report
  skip() {
    let report = null;
    if (game.phase !== 'night') report = this.night();
    this.dawn();
    return report;
  }
};
