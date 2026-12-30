'use strict';

// ============================================================
// Aeropilot — the mail of the day: one endless run that is the same
// for everybody on this date (the seed), with a plane as it left the
// factory. Whoever delivers DAILY.letters gets the stamp of the day,
// at that very landing; a missed day costs nothing. Kept in Progress.data.daily:
// { stamps: ['2026-12-30', …], best: { '2026-12-30': { easy: n } } }.
// ============================================================

const Daily = (() => {
  const two = (n) => String(n).padStart(2, '0');
  // the player's own date
  const today = (d) => { d = d || new Date(); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()); };
  const isDay = (s) => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s);
  const isObject = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

  // the saved part, whole again when something broke it
  function data() {
    const d = Progress.data.daily = isObject(Progress.data.daily) ? Progress.data.daily : {};
    d.stamps = Array.isArray(d.stamps) ? [...new Set(d.stamps.filter(isDay))] : [];
    d.best = isObject(d.best) ? d.best : {};
    return d;
  }
  const seed = (day) => 1 + (Number(day.replace(/-/g, '')) * 2654435761) % 1000003;
  function best(day, difficulty) { const b = data().best[day]; return (isObject(b) && +b[difficulty]) || 0; }
  const has = (day) => data().stamps.includes(day);

  // letters delivered so far → true: a new stamp
  function stamp(day, letters) {
    if (letters < DAILY.letters || has(day)) return false;
    data().stamps.push(day);
    return true;
  }
  // the end of a run → { best, record }
  function done(day, difficulty, score) {
    const d = data(), old = best(day, difficulty), record = score > old;
    if (record) d.best[day] = Object.assign({}, isObject(d.best[day]) ? d.best[day] : {}, { [difficulty]: score });
    // the best of the last days only
    for (const k of Object.keys(d.best).sort().slice(0, -DAILY.keep)) delete d.best[k];
    return { best: Math.max(old, score), record };
  }

  // the picture of a day's stamp: the same for everybody, another one every day (ui/art.js draws it)
  function look(day) {
    const n = Math.floor(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8)) / 864e5);
    return { motif: n % DAILY.motifs, colour: Math.floor(n / DAILY.motifs + n) % DAILY.colours };
  }

  return { today, seed, best, has, stamp, done, look, stamps: () => data().stamps.slice().sort() };
})();
