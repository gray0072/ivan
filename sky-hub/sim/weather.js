'use strict';

// Sky Hub — the weather of the played day (SPEC.md › Events and weather), by the country and the month (the climate of
// data/countries.js, the rest of data/weather.js, the site's changes) and the difficulty's `weather`: snowfalls (snow
// lies on the runways mm by mm: at SNOW_TASK_MM "send the snow ploughs" — the depot's ploughs, or a hired contractor
// without one — and at SNOW_CLOSE_MM the runway closes until it is ploughed; ploughing closes it for its minutes),
// freezing rain and frost (every departure needs de-icing: at its stand, or quicker at a de-icing pad; the fluid costs),
// fog (a runway without ILS closes in dense fog; with ILS it takes fewer movements), thunderstorms (fewer movements,
// the ramp stops while lightning is overhead), gales (strong wind for hours: a crosswind closes a runway sooner —
// Iceland, Norway), heat (tired people, air conditioning, jets lighter on a short runway), volcanic ash (an event:
// every runway closed), the northern lights. Made at dawn into game.day.wx (deterministic from the seed and the
// month), stepped with the day (Day.step), the snow cover on the ground kept across the months in game.snowCover.
// The renderer reads `Weather.now(t)` (the options of render/sky.js Sky.draw: snow, rain, fog, wind, windDir, storm,
// heat, ash, aurora) and `Weather.cover()` (snow on the ground 0..1).
// Used by sim/month.js (Day.begin, Day.step), sim/runways.js (closedWhy, movesHour), sim/turnaround.js (de-icing, the
// ramp in a storm), sim/tasks.js (plough, deice), sim/schedule.js (heat), sim/meters.js, sim/cheats.js (Shift+S), the
// renderer and the night report. Events: weather { kind, from, to, text } (announced WEATHER_TELL_MIN ahead),
// ploughed { rw, minutes, by }, deiced { f }.

const WX_KINDS = ['snow', 'frz', 'rain', 'fog', 'storm', 'gale', 'ash'];

const Weather = {
  // the country's and the site's weather numbers: { lat, … , site }
  def() { return WEATHER[game.country] || WEATHER.se; },
  site() { return WEATHER_SITES[game.site] || WEATHER_SITES.capital; },
  lat() { return this.def().lat + this.site().lat; },
  wx() { return game.day && game.day.wx ? game.day.wx : null; },
  hour(t) { return clamp(Math.floor((t === undefined ? game.clock : t) / 60), 0, 23); },
  at(kind, t) { const w = this.wx(); return w && w[kind] ? w[kind][this.hour(t)] || 0 : 0; },

  // ── the day's weather (Day.begin) ──
  make(month) {
    if (month === undefined) month = game.month;
    const rnd = seededRandom(hashString('weather:' + game.seed + ':' + month));
    const c = Calendar.climate(month), m = Calendar.of(month).m, W = this.def(), S = this.site(), k = diff().weather;
    const z = () => new Array(24).fill(0);
    const wx = { temp: 0, top: 0, snow: z(), frz: z(), rain: z(), fog: z(), storm: z(), gale: z(), ash: z(), heat: 0, aurora: 0,
      rw: {}, plough: {}, told: {}, events: [] };
    wx.temp = Math.round((c.temp + S.temp + (rnd() - 0.5) * 6) * 10) / 10;
    wx.top = Math.round((wx.temp + 6 + rnd() * 3) * 10) / 10;
    const chance = (days, mul) => clamp(days / DAYS_PER_MONTH * mul * k, 0, 0.92);
    // a spell of `hours` from a start hour between h0 and h1: fn(hour, share through it)
    const spell = (h0, h1, hours, fn) => {
      const from = h0 + Math.floor(rnd() * Math.max(1, h1 - h0 + 1));
      for (let h = from; h < Math.min(24, from + hours); h++) fn(h, (h - from) / Math.max(1, hours));
      return [from, Math.min(24, from + hours)];
    };
    // snow (cold enough) or rain
    if (rnd() < chance(c.snow, S.snow) && wx.temp <= 2) {
      const hours = SNOW_HOURS[0] + Math.floor(rnd() * (SNOW_HOURS[1] - SNOW_HOURS[0] + 1));
      const rate = (SNOW_RATE[0] + rnd() * (SNOW_RATE[1] - SNOW_RATE[0])) * Math.max(1, k);
      wx.events.push(['snow'].concat(spell(3, 20, hours, (h, s) => { wx.snow[h] = Math.round(rate * (0.6 + 0.8 * Math.sin(Math.PI * Math.min(1, s + 0.1))) * 10) / 10; })));
    } else if (rnd() < chance(W.rain[m] || 0, 1)) {
      spell(5, 20, 2 + Math.floor(rnd() * 6), (h) => { wx.rain[h] = 0.4 + 0.4 * rnd(); });
    }
    if (rnd() < chance(W.freezing[m] || 0, S.snow) && wx.temp <= 1) {
      wx.events.push(['frz'].concat(spell(4, 16, 2 + Math.floor(rnd() * 3), (h) => { wx.frz[h] = 1; wx.rain[h] = Math.max(wx.rain[h], 0.5); })));
    }
    // fog: mostly the morning
    if (rnd() < chance(c.fog, S.fog)) {
      const dense = 0.55 + rnd() * 0.45;
      wx.events.push(['fog'].concat(spell(4, rnd() < 0.75 ? 6 : 18, 2 + Math.floor(rnd() * 4), (h, s) => { wx.fog[h] = Math.round(dense * (1 - 0.5 * s) * 100) / 100; })));
    }
    // a thunderstorm in the afternoon
    if (rnd() < chance(W.thunder[m] || 0, S.thunder)) {
      wx.events.push(['storm'].concat(spell(13, 18, 1 + Math.floor(rnd() * 3), (h) => { wx.storm[h] = 0.7 + 0.3 * rnd(); wx.rain[h] = 1; })));
    }
    // a gale: hours of strong wind
    if (rnd() < chance(W.gale[m] || 0, S.wind)) {
      wx.events.push(['gale'].concat(spell(GALE_START[0], GALE_START[1], GALE_HOURS[0] + Math.floor(rnd() * (GALE_HOURS[1] - GALE_HOURS[0] + 1)), (h) => { wx.gale[h] = 0.75 + 0.25 * rnd(); })));
    }
    // heat
    if (wx.top >= HEAT_TEMP || rnd() < chance(W.heat[m] || 0, 1)) {
      wx.top = Math.max(wx.top, HEAT_TEMP + rnd() * 6);
      wx.heat = Math.round(clamp((wx.top - HEAT_TEMP + 1) / 7, 0.15, 1) * 100) / 100;
    }
    // the northern lights on a clear night (far north, the dark months)
    const lat = this.lat();
    if (W.aurora && lat >= 59 && (m >= 8 || m <= 3) && rnd() < W.aurora * (lat >= 64 ? 2 : 1)) wx.aurora = Math.round((0.4 + 0.6 * rnd()) * 100) / 100;
    for (const b of game.buildings) if (b.type === 'runway') wx.rw[b.id] = 0;
    return wx;
  },
  // the dawn: the day's weather, the snow cover the month left, the gale's hours into the day's wind
  dawn() {
    const d = game.day;
    if (!d) return null;
    if (!d.wx) d.wx = this.make();
    const wx = d.wx, c = Calendar.climate();
    // the ground: winter keeps its snow, a warm month melts it
    let cover = game.snowCover || 0;
    if (c.temp + this.site().temp <= 0) cover = Math.max(cover * 0.8, clamp(c.snow * this.site().snow / 12, 0, 1));
    else if (c.temp + this.site().temp <= 3) cover *= 0.4;
    else cover = 0;
    game.snowCover = Math.round(cover * 100) / 100;
    // the runways start the day with the snow the night left (cleared at night, it lies only where it falls now)
    for (const b of game.buildings) if (b.type === 'runway' && wx.rw[b.id] === undefined) wx.rw[b.id] = 0;
    if (d.wind && d.wind.strong) for (let h = 0; h < 24; h++) if (wx.gale[h]) d.wind.strong[h] = true;
    return wx;
  },
  // every step of the played day: the snow on the runways and the ground, the ploughs, the announcements
  step(t) {
    const wx = this.wx();
    if (!wx) return;
    const h = this.hour(t), fall = wx.snow[h] || 0, dt = DAY_STEP / 60;
    const warm = wx.temp > 1 && !fall;
    for (const b of Runways.list()) {
      const id = b.id;
      if (wx.rw[id] === undefined) wx.rw[id] = 0;
      if (wx.plough[id] !== undefined) {
        if (t >= wx.plough[id]) { delete wx.plough[id]; wx.rw[id] = 0; }
        continue;
      }
      if (fall) wx.rw[id] = Math.round((wx.rw[id] + fall * dt) * 1000) / 1000;
      else if (warm && wx.rw[id] > 0) wx.rw[id] = Math.max(0, wx.rw[id] - SNOW_MELT_MM * dt * Math.min(5, wx.temp - 1));
      if (wx.rw[id] >= SNOW_TASK_MM && !Tasks.pending('plough', id)) Tasks.need('plough', id);
    }
    // the snow on the ground
    if (fall) game.snowCover = clamp((game.snowCover || 0) + fall * dt * COVER_PER_MM, 0, 1);
    else if (wx.temp > 1 && game.snowCover > 0) game.snowCover = Math.max(0, game.snowCover - COVER_MELT * dt * Math.min(5, wx.temp - 1));
    // a weather turn ahead: told once
    for (const e of wx.events) {
      const key = e[0] + e[1];
      if (!wx.told[key] && t >= e[1] * 60 - WEATHER_TELL_MIN && t < e[2] * 60) {
        wx.told[key] = true;
        GameEvents.emit('weather', { kind: e[0], from: e[1] * 60, to: e[2] * 60, text: this.text(e[0]) });
      }
    }
    this.tellWind(t);
  },
  // (playtest A35) a strong crosswind that closes a runway, told like a weather turn WEATHER_TELL_MIN ahead — its hours are known from the
  // dawn (game.day.wind.strong); a spell inside a gale is told by the gale
  tellWind(t) {
    const w = game.day && game.day.wind;
    if (!w) return;
    if (!w.told) w.told = {};
    for (const s of Runways.windSpells()) {
      if (s.gale || w.told[s.from] || t < s.from - WEATHER_TELL_MIN || t >= s.to) continue;
      w.told[s.from] = true;
      const total = Runways.list().length;
      const what = s.all ? (total === 1 ? tr('the runway is closed') : tr('every runway is closed')) : tr('some runways are closed');
      GameEvents.emit('weather', { kind: 'wind', from: s.from, to: s.to, text: tr('Strong crosswind until {to}: {what}', { to: Calendar.clock(s.to), what }) });
    }
  },
  text(kind) {
    return {
      snow: tr('Snow is coming: the runways will need the ploughs'),
      frz: tr('Freezing rain: every departure needs de-icing'),
      fog: tr('Fog: without ILS the runway closes'),
      storm: tr('A thunderstorm: work on the apron stops while lightning is overhead'),
      gale: tr('A gale: a crosswind closes the runway sooner'),
      ash: tr('Volcanic ash: the sky is closed'),
      rain: tr('Rain')
    }[kind] || kind;
  },

  // ── what the weather does to the airport ──
  // why runway b is closed by the weather at minute t, or null: 'ash', 'plough' (being cleared), 'snow' (too deep), 'fog'
  closedWhy(b, t) {
    const wx = this.wx();
    if (!wx) return null;
    const h = this.hour(t);
    if (wx.ash[h]) return 'ash';
    if (wx.plough[b.id] !== undefined && t < wx.plough[b.id]) return 'plough';
    if ((wx.rw[b.id] || 0) >= SNOW_CLOSE_MM) return 'snow';
    if (wx.fog[h] >= FOG_DENSE && !(b.up && b.up.ils)) return 'fog';
    return null;
  },
  // × a runway's movements an hour now: fog (with ILS), a storm overhead, snow falling
  movesK(b, t) {
    const wx = this.wx();
    if (!wx) return 1;
    const h = this.hour(t);
    let k = 1;
    if (wx.fog[h] >= FOG_DENSE) k *= FOG_MOVES_X;
    else if (wx.fog[h] > 0.3) k *= 0.85;
    if (wx.storm[h] >= 0.5) k *= STORM_MOVES_X;
    if (wx.snow[h] > 0) k *= 0.85;
    return k;
  },
  // the crosswind sine that closes a runway now (a gale closes it sooner)
  crossLimit(t) { return this.at('gale', t) >= 0.5 ? CROSSWIND_SIN_GALE : CROSSWIND_SIN; },
  // lightning overhead: the ramp stops (sim/turnaround.js)
  lightning(t) { return this.at('storm', t) >= 0.5; },
  // a departure at minute t needs de-icing: snow or freezing rain, or frost (a cold morning or fog)
  icing(t) {
    const wx = this.wx();
    if (!wx) return false;
    const h = this.hour(t);
    if (wx.snow[h] > 0 || wx.frz[h]) return true;
    return wx.temp <= FROST_TEMP && (h < 9 || wx.fog[h] > 0.3);
  },
  // a heat day: 0..1
  heat() { const wx = this.wx(); return wx ? wx.heat : 0; },
  // jets lighter on a short runway in the heat (sim/schedule.js): × their passengers
  payload(type) {
    if (!this.heat() || AIRCRAFT[type].engines !== 'jet') return 1;
    return Airlines.longestRunway() < HEAT_RUNWAY ? HEAT_PAYLOAD : 1;
  },
  snowOn(rwId) { const wx = this.wx(); return wx ? wx.rw[rwId] || 0 : 0; },
  ploughing(rwId) { const wx = this.wx(); return !!(wx && wx.plough[rwId] !== undefined && game.clock < wx.plough[rwId]); },

  // ── the hands: ploughs and de-icing (sim/tasks.js) ──
  // the ploughs sent to runway id: its minutes closed, the cost → true when started
  plough(rwId, t) {
    const wx = this.wx(), rw = run.byId.get(rwId);
    if (!wx || !rw || this.ploughing(rwId)) return false;
    const depot = game.buildings.find((b) => b.type === 'snowDepot' && !b.build);
    const ploughs = depot ? (depot.up && depot.up.ploughs) || 0 : 0;
    const min = depot ? PLOUGH_MIN / (1 + PLOUGH_PER * ploughs) * (rw.len / 1800) : PLOUGH_HIRED_MIN * (rw.len / 1800);
    Finance.spend('winter', (depot ? PLOUGH_COST : PLOUGH_HIRED_COST) * countryDef().price);
    wx.plough[rwId] = t + min;
    GameEvents.emit('ploughed', { rw: rwId, minutes: Math.round(min), by: depot ? 'depot' : 'contractor' });
    return true;
  },
  // the de-icing of a departure: its minutes and the fluid
  deice(f, t) {
    const pad = game.buildings.some((b) => b.type === 'deice' && !b.build);
    const min = pad ? DEICE_PAD_MIN : DEICE_STAND_MIN;
    const recover = Systems.level('deice') >= 3 ? 0.6 : 1;
    Finance.spend('winter', AIRCRAFT[f.type].mtow * DEICE_FLUID_PER_T * countryDef().price * recover);
    game.stats.fluid = (game.stats.fluid || 0) + AIRCRAFT[f.type].mtow * recover;
    GameEvents.emit('deiced', { f, pad });
    return min;
  },

  // ── for the drawing and the screens ──
  // the weather now as render/sky.js Sky.draw takes it: { snow, rain, fog, wind, windDir, storm, heat, ash, aurora,
  // temp, cover } — 0..1 each but the temperature (°C) and windDir (radians on the screen, where the wind blows to)
  now(t) {
    if (t === undefined) t = Month.now();
    const wx = this.wx(), w = Runways.wind();
    const blank = { snow: 0, rain: 0, fog: 0, wind: 0.2, windDir: 0, storm: 0, heat: 0, ash: 0, aurora: 0, temp: 10, cover: this.cover() };
    const to = ((w.from || 0) * 45 + 180) * Math.PI / 180;
    blank.windDir = Math.atan2(-Math.cos(to), Math.sin(to));
    if (!wx) return blank;
    // between two hours: blend
    const h = clamp(t / 60 - 0.5, 0, 23), h0 = Math.floor(h), h1 = Math.min(23, h0 + 1), s = h - h0;
    const v = (k) => (wx[k][h0] || 0) * (1 - s) + (wx[k][h1] || 0) * s;
    const strong = w.strong && w.strong[this.hour(t)];
    return {
      snow: clamp(v('snow') / 3, 0, 1), rain: clamp(Math.max(v('rain'), v('frz') * 0.7), 0, 1), fog: clamp(v('fog'), 0, 1),
      wind: clamp(Math.max(strong ? 0.7 : 0.2, v('gale'), v('storm') * 0.8), 0, 1), windDir: blank.windDir,
      storm: clamp(v('storm'), 0, 1), heat: wx.heat, ash: clamp(v('ash'), 0, 1), aurora: wx.aurora, temp: wx.temp, cover: this.cover()
    };
  },
  cover() { return clamp(game ? game.snowCover || 0 : 0, 0, 1); },
  // the day's weather in a few words for the HUD and the night report: [{ kind, from, to, text }]
  today() {
    const wx = this.wx();
    if (!wx) return [];
    const out = wx.events.map((e) => ({ kind: e[0], from: e[1] * 60, to: e[2] * 60, text: this.text(e[0]) }));
    if (wx.heat) out.push({ kind: 'heat', from: 11 * 60, to: 18 * 60, text: tr('Heat: tired people, the air conditioning works hard') });
    return out;
  },
  // what next month usually brings (the night report's "what awaits"): [{ kind, days, text }]
  outlook(month) {
    if (month === undefined) month = game.month;
    const c = Calendar.climate(month), m = Calendar.of(month).m, W = this.def(), S = this.site(), out = [];
    // (A2: "1 day" in the singular — the texts are whole sentences for the translations, one for each form)
    const add = (kind, days, one, many) => {
      const n = Math.round(days);
      if (n >= 1) out.push({ kind, days: n, text: n === 1 ? tr(one) : tr(many, { n }) });
    };
    if (c.temp + S.temp <= 2) add('snow', c.snow * S.snow, 'Snow on about 1 day: ploughs and de-icing', 'Snow on about {n} days: ploughs and de-icing');
    add('fog', c.fog * S.fog, 'Fog on about 1 day: ILS (landing in fog) keeps the runway open', 'Fog on about {n} days: ILS (landing in fog) keeps the runway open');
    add('gale', (W.gale[m] || 0) * S.wind, 'Gales on about 1 day', 'Gales on about {n} days');
    add('storm', (W.thunder[m] || 0) * S.thunder, 'Thunderstorms on about 1 day', 'Thunderstorms on about {n} days');
    add('heat', W.heat[m] || 0, 'Heat on about 1 day', 'Heat on about {n} days');
    return out;
  },

  // ── the cheat: Shift+S ── snow from now for four hours, cold enough to lie
  snowNow() {
    const d = game.day;
    if (!d || game.phase !== 'day') return false;
    if (!d.wx) this.dawn();
    const wx = d.wx, h = this.hour(game.clock);
    wx.temp = Math.min(wx.temp, -2);
    for (let k = h; k < Math.min(24, h + 4); k++) wx.snow[k] = Math.max(wx.snow[k], 2.5);
    wx.events.push(['snow', h, Math.min(24, h + 4)]);
    return true;
  }
};
