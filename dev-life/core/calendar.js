'use strict';

// Dev Life — core/calendar.js: the game's calendar as plain arithmetic, no rules and no JS Date (no time zones,
// no daylight saving: the same on every device and in Node). Time is counted in whole hours since the epoch,
// 1 January 2010 00:00 (`S.hour`); a day number is days since the epoch (negative before 2010, e.g. a birthday).
// Weeks start on Monday (dow 0 = Monday … 6 = Sunday). Used by sim/ (the clock, ages, months), render/ (the
// season, the light) and ui/ (dates through core/i18n.js fmtDate). Owner: the integrator (spec/contracts.md › Time).
//
//   Cal.hourOf(2010, 9, 1, 8) → the hour of 1 Sep 2010 08:00     Cal.at(S.hour) → { y, m, d, h, dow, day, doy }
//   Cal.parse('2014-06') / Cal.parse('2022-11-30') → that day's 00:00 as an hour
//   Cal.age(S.hero.born, S.hour) → whole years                    Cal.season(m) → 'winter' | 'spring' | …

const Cal = (() => {
  const H = 24;
  // days from 1970-01-01 to a civil date (Howard Hinnant's algorithm), then shifted to the 2010 epoch
  function civil(y, m, d) {
    y -= m <= 2 ? 1 : 0;
    const era = Math.floor(y / 400);
    const yoe = y - era * 400;
    const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
    const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe - 719468;
  }
  const EPOCH = civil(2010, 1, 1);

  function dayOf(y, m, d) { return civil(y, m, d) - EPOCH; }
  function hourOf(y, m, d, h) { return dayOf(y, m, d) * H + (h || 0); }

  // a day number → { y, m, d, dow, doy }
  function date(day) {
    const z = day + EPOCH + 719468;
    const era = Math.floor(z / 146097);
    const doe = z - era * 146097;
    const yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
    const doyM = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
    const mp = Math.floor((5 * doyM + 2) / 153);
    const d = doyM - Math.floor((153 * mp + 2) / 5) + 1;
    const m = mp < 10 ? mp + 3 : mp - 9;
    const y = yoe + era * 400 + (m <= 2 ? 1 : 0);
    return { y, m, d, dow: dow(day), doy: day - dayOf(y, 1, 1) };
  }
  // 1 Jan 2010 was a Friday (dow 4)
  function dow(day) { return (((day + 4) % 7) + 7) % 7; }

  // an hour → { y, m, d, h, dow, day, doy }
  function at(hour) {
    const day = Math.floor(hour / H);
    const r = date(day);
    r.h = hour - day * H;
    r.day = day;
    return r;
  }
  const dayOfHour = (hour) => Math.floor(hour / H);
  const hourOfDay = (hour) => ((hour % H) + H) % H;
  const isWeekend = (day) => dow(day) >= 5;

  function daysInMonth(y, m) { return m === 12 ? 31 : dayOf(y, m + 1, 1) - dayOf(y, m, 1); }
  // months since January 2010 (0 = Jan 2010): handy for month-to-month arithmetic
  function monthIndex(hour) { const a = at(hour); return (a.y - 2010) * 12 + a.m - 1; }
  // 'YYYY-MM' of an hour (the money's months, the logs)
  function ym(hour) { const a = at(hour); return a.y + '-' + (a.m < 10 ? '0' : '') + a.m; }
  // 'YYYY', 'YYYY-MM' or 'YYYY-MM-DD' (data/ dates) → that day's 00:00 as an hour
  function parse(s) {
    const p = String(s).split('-').map((x) => parseInt(x, 10));
    return hourOf(p[0], p[1] || 1, p[2] || 1, 0);
  }
  // whole years of age at an hour, from a birth date { y, m, d }
  function age(born, hour) {
    const a = at(hour);
    let years = a.y - born.y;
    if (a.m < born.m || (a.m === born.m && a.d < born.d)) years--;
    return years;
  }
  // the hour of the n-th birthday (00:00); a 29 February birthday falls on 1 March in a common year
  function birthday(born, n) {
    const y = born.y + n;
    if (born.m === 2 && born.d === 29 && daysInMonth(y, 2) === 28) return hourOf(y, 3, 1, 0);
    return hourOf(y, born.m, born.d, 0);
  }
  function season(m) { return m === 12 || m <= 2 ? 'winter' : m <= 5 ? 'spring' : m <= 8 ? 'summer' : 'autumn'; }
  // the game year as a float (2016.5 = about July 2016): the market's and the prices' curves
  function yearF(hour) { const a = at(hour); return a.y + (a.doy + a.h / H) / (dayOf(a.y + 1, 1, 1) - dayOf(a.y, 1, 1)); }

  return { H, dayOf, hourOf, date, dow, at, dayOfHour, hourOfDay, isWeekend, daysInMonth, monthIndex, ym, parse, age, birthday, season, yearF };
})();
