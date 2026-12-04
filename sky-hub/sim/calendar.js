'use strict';

// Sky Hub — the calendar: a played month (game.month, 0 = March of year 1 — START_MONTH) → its month of the year,
// the airport's year, the season, the country's season demand and climate. The HUD shows "May · year 3", no clock.
// Used by sim/month.js, ui/hud.js, the night report and later the weather and the market.

const Calendar = {
  // { m: 0..11 (0 = January), year: 1.. }
  of(month) {
    const k = START_MONTH + (month === undefined ? game.month : month);
    return { m: k % MONTHS_PER_YEAR, year: 1 + Math.floor(k / MONTHS_PER_YEAR) };
  },
  monthName(month) { return MONTH_NAMES[this.of(month).m]; },
  // "May · year 3" in the current language
  label(month) {
    const c = this.of(month);
    return tr('{month} · year {year}', { month: tr(MONTH_NAMES[c.m]), year: c.year });
  },
  season(month) {
    const m = this.of(month).m;
    return m === 11 || m <= 1 ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'autumn';
  },
  winter(month) { return this.season(month) === 'winter'; },
  // the country's demand × for that month (data/countries.js season)
  seasonDemand(month) { return countryDef().season[this.of(month).m]; },
  // the country's light climate that month: { temp, snow, fog, wind, light }
  climate(month) {
    const c = countryDef().climateByMonth, m = this.of(month).m;
    return { temp: c.temp[m], snow: c.snow[m], fog: c.fog[m], wind: c.wind[m], light: c.light[m] };
  },
  // "06:30" from minutes into the day
  clock(min) {
    const m = Math.floor(min === undefined ? game.clock : min);
    return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  }
};
