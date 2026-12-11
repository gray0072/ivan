'use strict';

// Sky Hub — the pace of the played day (SPEC.md › Время: "Темп подстраивается"): while the player has tasks in the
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
  hold: 'Time waits while you build: press a speed or Space to let it run'
};
// the icon of each (a slow turtle while your hands are needed, a fast rabbit when nothing is, the moon when the day's
// flights are over, an hourglass while there are no flights yet): the HUD, its popup and the pause (Icons engine)
const PACE_ICON = { tasks: '🐢', soon: '🐢', after: '🐢', slow: '🐢', idle: '🐇', dayOver: '🌙', empty: '⏳', hold: '⏸' };

const Pace = {
  // { pace, why (a PACE_WHY key), text, n (tasks in the tray), slow (× the hour) }
  mode() {
    const d = game.day;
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
