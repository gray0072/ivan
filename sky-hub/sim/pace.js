'use strict';

// Sky Hub — the pace of the played day (SPEC.md › Time: "The pace adjusts"): while the player has tasks in the
// tray — or one is a few game minutes away (PACE_LOOKAHEAD: an arrival about to want a stand, an aircraft about to
// reach its stand and want its turnaround) — a game hour lasts HOUR_SECONDS.busy real seconds at 1× (🐢); while flights
// run but nothing needs the hands — PACE_COOLDOWN game minutes after the tray empties — HOUR_SECONDS.idle (🐇); with no flights left today (or none at all: a month of
// building), HOUR_SECONDS.empty. On Easy, AUTO_SLOW_TASKS tasks in the tray slow the game down AUTO_SLOW_X more.
// The pace changes only how real seconds map to game minutes: the sim steps in fixed DAY_STEP game minutes, so the
// result of a day never depends on it. Sets run.pace ('busy' | 'idle' | 'empty') and run.paceWhy, read by
// Month.pace() and the HUD's pace badge (PACE_ICON). Used by sim/month.js.

const PACE_WHY = {
  tasks: 'Tasks waiting: time runs slowly',
  soon: 'A task is coming: time runs slowly',
  after: 'Tasks just done: a calm moment, then time speeds up',
  slow: 'Many tasks: slowed down (Easy)',
  idle: 'Nothing to do: time runs fast',
  dayOver: 'The day\'s flights are over: on to the night',
  empty: 'No flights yet: days pass quickly while you build',
  night: 'The night: the day\'s flights are over',
  // the clock stands (Month.waitWhy): this is the one place that says so; a touch screen has no Space
  start: 'Paused: pick a tool below and build, the clock waits for you',
  hold: 'Time waits while you build: press a speed or Space to let it run',
  holdTouch: 'Time waits while you build: tap a speed to let it run'
};
// the icon of each (a slow turtle while your hands are needed, a fast rabbit when nothing is, the moon when the day's
// flights are over, an hourglass while there are no flights yet): the HUD, its popup and the pause (Icons engine)
const PACE_ICON = { tasks: '🐢', soon: '🐢', after: '🐢', slow: '🐢', idle: '🐇', dayOver: '🌙', night: '🌙', empty: '⏳', start: '✋', hold: '✋', holdTouch: '✋' };   // (round 7 · З: not ⏸, which the speed's ⏸ beside it is)

const Pace = {
  // { pace, why (a PACE_WHY key), text, n (tasks in the tray), slow (× the hour) }
  mode() {
    const d = game.day;
    // the night of an airport that has had flights: its day is over (not "no flights yet")
    if (game.phase === 'night' && (game.stats.firstFlight || Market.works().ok)) return this.res('empty', 'night', 0, 1);
    if (!d || game.phase !== 'day') return this.res('empty', 'empty', 0, 1);
    const n = d.tasks.length;
    if (n) {
      run.busyUntil = game.clock + PACE_COOLDOWN;
      const slow = diff().autoSlow && n >= AUTO_SLOW_TASKS;
      if (slow) return this.res('busy', 'slow', n, AUTO_SLOW_X);
      return this.res('busy', 'tasks', n, 1);
    }
    const t = game.clock, ahead = t + PACE_LOOKAHEAD;
    let live = false;
    for (const f of d.flights) {
      if (Flights.over(f)) continue;
      live = true;
      // (only for a task that will come to the tray: a team's or a system's keep the pace fast)
      if (f.st === 'sched' && f.eta - STAND_TASK_LEAD <= ahead && !f.stand && Systems.toTray('stand', f.id)) return this.res('busy', 'soon', 0, 1);
      if (f.st === 'taxiIn' && f.trackEnd <= ahead && f.tr === null && Systems.toTray('turn', f.id)) return this.res('busy', 'soon', 0, 1);
    }
    if (live && game.clock < (run.busyUntil || 0)) return this.res('busy', 'after', 0, 1);
    if (live) return this.res('idle', 'idle', 0, 1);
    return this.res('empty', d.flights.length ? 'dayOver' : 'empty', 0, 1);
  },
  res(pace, why, n, slow) { return { pace, why, text: PACE_WHY[why], n, slow }; },
  // sets run.pace → real seconds a game hour lasts at 1× now
  update() {
    const m = this.mode();
    run.pace = m.pace; run.paceWhy = m.why;
    return HOUR_SECONDS[m.pace] * m.slow;
  }
};
