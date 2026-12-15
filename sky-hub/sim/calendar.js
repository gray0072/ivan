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
  // (round 7 · A7) the month's name in the form the sentence needs: 'gen' — "until May", "from May" (Russian: до мая, с мая), 'loc' — "in May" (в мае);
  // no form: the plain name. English keeps one form; a table without the entry "May [gen]" falls back to the plain name (trIn)
  monthIn(month, form) {
    const n = MONTH_NAMES[this.of(month).m];
    return form ? trIn(form, n) : tr(n);
  },
  // "May · year 3" in the current language; `form`: 'gen' for "until {date}" (до мая · год 3), see monthIn
  label(month, form) {
    const c = this.of(month);
    return tr('{month} · year {year}', { month: this.monthIn(month, form), year: c.year });
  },
  season(month) {
    const m = this.of(month).m;
    return m === 11 || m <= 1 ? 'winter' : m <= 4 ? 'spring' : m <= 7 ? 'summer' : 'autumn';
  },
  winter(month) { return this.season(month) === 'winter'; },
  // the country's demand × for that month (data/countries.js season), × PROMO_DEMAND in the months of a promotion
  seasonDemand(month) { return this.baseSeason(month) * (this.promoOn(month) ? PROMO_DEMAND : 1) * (this.campaignOn(month) ? CAMPAIGN_DEMAND : 1) * Programmes.demandK(month); },
  baseSeason(month) { return countryDef().season[this.of(month).m]; },
  // the year ahead of the season from this month: [{ month, m, k (demand ×), rel (against the year's mean) }]
  outlook(n) {
    const out = [], s = countryDef().season, mean = s.reduce((a, b) => a + b, 0) / s.length;
    for (let i = 0; i < (n || MONTHS_PER_YEAR); i++) { const mo = game.month + i, k = this.baseSeason(mo); out.push({ month: mo, m: this.of(mo).m, k, rel: k / mean }); }
    return out;
  },
  // a country that has a real season: some month is a rush or quiet
  seasonal() { const s = countryDef().season, mean = s.reduce((a, b) => a + b, 0) / s.length; return s.some((k) => k / mean >= SEASON_BIG || k / mean <= SEASON_QUIET); },
  // the season's class of a month: 'peak' | 'quiet' | 'normal' (against the year's mean)
  kindOf(rel) { return rel >= SEASON_BIG ? 'peak' : rel <= SEASON_QUIET ? 'quiet' : 'normal'; },
  // what to tell the player: { now: { k, kind }, ahead: { month, kind, k } | null (the next change of kind within SEASON_WARN_MONTHS), quietFrom: month | null }
  note() {
    const o = this.outlook(), now = o[0], kind = this.kindOf(now.rel);
    let ahead = null;
    for (let i = 1; i <= SEASON_WARN_MONTHS; i++) if (this.kindOf(o[i].rel) !== kind && !ahead) ahead = { month: o[i].month, kind: this.kindOf(o[i].rel), k: o[i].k, in: i };
    return { now: { k: this.seasonDemand(), kind }, ahead };
  },
  // the off-season promotion (Finance): PROMO_MONTHS months of PROMO_DEMAND × the demand for PROMO_COST a month
  promoOn(month) { const p = game.promo, mo = month === undefined ? game.month : month; return !!p && mo >= p.from && mo < p.until; },
  promoCost() { return Math.round(PROMO_COST * countryDef().price); },
  startPromo() {
    if (game.promo && game.month < game.promo.until) return { ok: false, reason: tr('A promotion is already running') };
    if (game.money < this.promoCost()) return { ok: false, reason: tr('Not enough money'), cost: this.promoCost() };
    game.promo = { from: game.month, until: game.month + PROMO_MONTHS };
    GameEvents.emit('promo', { promo: game.promo });
    return { ok: true, reason: null };
  },
  // the marketing campaign (round 2 · T2; Finance, from rank CAMPAIGN_RANK): CAMPAIGN_MONTHS months of CAMPAIGN_DEMAND × the demand, a
  // month costs CAMPAIGN_SHARE of what the airport earned a month lately (Finance.earned)
  campaignOn(month) { const p = game.campaign, mo = month === undefined ? game.month : month; return !!p && mo >= p.from && mo < p.until; },
  campaignCost() { return Math.max(Math.round(CAMPAIGN_MIN * countryDef().price), Math.round(Finance.earned() * CAMPAIGN_SHARE)); },
  campaignCheck() {
    if (game.rank < CAMPAIGN_RANK) return { ok: false, reason: tr('Locked: rank {n}', { n: CAMPAIGN_RANK }) };
    if (this.campaignOn()) return { ok: false, reason: tr('A campaign is already running') };
    if (game.money < this.campaignCost()) return { ok: false, reason: tr('Not enough money'), cost: this.campaignCost() };
    return { ok: true, reason: null };
  },
  startCampaign() {
    const c = this.campaignCheck();
    if (!c.ok) return c;
    game.campaign = { from: game.month, until: game.month + CAMPAIGN_MONTHS };
    GameEvents.emit('campaign', { campaign: game.campaign });
    return { ok: true, reason: null, cost: this.campaignCost() };
  },
  // the night: a month of the promotion and of the campaign is paid
  night() {
    if (this.promoOn()) Finance.spend('promo', this.promoCost());
    if (this.campaignOn()) Finance.spend('campaign', this.campaignCost());
  },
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
