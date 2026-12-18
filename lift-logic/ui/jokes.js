'use strict';

// Lift Logic — the comic lines of a run's results and the building's newspaper. The first line is about the
// run's most notable trait (someone gave up, a long wait, empty trips, the full lift, the prankster, rides
// the wrong way first, a chatty lift, an energy record), measured against JOKE in constants.js; with nothing
// rough, a good-run or a ★★★ line. The second is about a moment of the day (the cake, an emergency, a lift
// out of order, a bed, lunch, Tommy's buttons cancelled, the wind, an announcement, changing lifts…) or the
// building. The pick is a
// hash of the mission and the run's numbers, so the same run always shows the same lines (also after a
// language switch). Texts in data/jokes.js. Used by ui/results.js.

const Jokes = (() => {
  // the entry at h, or the next one not in avoid (the keys of lines already shown: the newspaper never repeats
  // the results' lines)
  function pickFrom(list, h, avoid) {
    for (let i = 0; i < list.length; i++) { const e = list[(h + i) % list.length]; if (!avoid || !avoid.has(Array.isArray(e) ? e[1] : e)) return e; }
    return list[h % list.length];
  }
  // the lines a run can have: Grandpa Gears, the client and any neighbour speak anywhere; a character (Grandma
  // Rosa, Tommy, a bellboy, a kid…) only on a day they are in. A list with no such line keeps them all
  function fits(list, r) {
    const there = (w) => w === 'gears' || w === 'client' || w === 'neighbour' || r.people.some((p) => p.who === w);
    const ok = list.filter((e) => there(e[0]));
    return ok.length ? ok : list;
  }
  function who(w, m) {
    if (w === 'gears') return { icon: '👴', name: tr('Grandpa Gears') };
    if (w === 'client') return { icon: '💬', name: tr(BUILDING[m.building].client.name) };
    const c = PEOPLE[w] || PEOPLE.neighbour;
    return { icon: '💬', name: c.name ? tr(c.name) : '' };
  }
  function line(entry, params, m) {
    const w = who(entry[0], m);
    return { icon: w.icon, name: w.name, text: tr(entry[1], params), key: entry[1] };
  }

  // [{ icon, name, text, key }] for a finished run: two lines, three for the newspaper (count), which passes the
  // keys of the results' lines as avoid. A failed run gets no happy line: only a rough trait and a moment of the
  // day, never the good-run or the building's praise
  function forRun(r, stars, pass = true, count = 2, avoid = null) {
    const m = r.mission, st = Stats.compute(r);
    const h = hashOf(m.id, st.delivered, st.gaveUp, Math.round(st.avgWait * 10), st.energy, st.blocks);
    const pick = (list, k) => pickFrom(list, k, avoid);
    const JOKES_MOMENT = (k, hh) => pick(MOMENTS[k], hh >>> 5);
    const out = [];
    const longest = st.waits.reduce((a, b) => (!a || b.wait > a.wait ? b : a), null);
    const gave = r.people.find((p) => p.state === 'gaveup' || p.furious);
    let first = null;
    if (gave) first = line(pick(fits(JOKES.gaveUp, r), h), { name: tr(gave.name) }, m);
    else if (longest && longest.wait >= JOKE.longWait) first = line(pick(fits(JOKES.longWait, r), h), { name: tr(longest.name), s: Math.round(longest.wait), f: longest.from }, m);
    else if (st.emptyTrips >= JOKE.emptyTrips) first = line(pick(fits(JOKES.emptyTrips, r), h), { n: st.emptyTrips }, m);
    else if (st.fullStops >= JOKE.fullPass) first = line(pick(fits(JOKES.fullPass, r), h), {}, m);
    else if (st.pranks > 0) first = line(pick(fits(JOKES.prank, r), h), {}, m);
    else if (st.wrongWay >= JOKE.wrongWay) first = line(pick(fits(JOKES.wrongWay, r), h), { n: st.wrongWay }, m);
    else if (st.says >= JOKE.says) first = line(pick(fits(JOKES.says, r), h), { n: st.says }, m);
    else if (pass && stars >= 3) first = line(pick(fits(JOKES.perfect, r), h), {}, m);
    else if (pass) first = line(pick(fits(JOKES.good, r), h), {}, m);
    if (first) out.push(first);
    // a moment of the day, else the building's own line
    const has = (who) => r.people.some((p) => p.who === who && p.state === 'done');
    const served = r.log.filter((e) => e.type === 'emergencyServed');
    const broken = r.lifts.find((L) => !L.working);
    let moment = null, params = {};
    if (has('chef')) moment = JOKES_MOMENT('cake', h);
    else if (has('courier')) moment = JOKES_MOMENT('pizza', h);
    else if (has('postman')) moment = JOKES_MOMENT('postman', h);
    else if (has('grandson')) moment = JOKES_MOMENT('moving', h);
    else if (served.length) { moment = JOKES_MOMENT('emergency', h); params = { s: Math.round(served.reduce((a, e) => Math.max(a, e.waited), 0)) }; }
    else if (broken) { moment = JOKES_MOMENT('broken', h); params = { l: broken.letter }; }
    else if (has('bed')) moment = JOKES_MOMENT('bed', h);
    else if (has('cook')) moment = JOKES_MOMENT('lunch', h);
    else if (r.counters.cancels > 0) moment = JOKES_MOMENT('prankster', h);
    else if (r.log.some((e) => e.type === 'weather')) moment = JOKES_MOMENT('wind', h);
    else if (r.log.some((e) => e.type === 'buildingMsg')) moment = JOKES_MOMENT('closing', h);
    else if (r.people.some((p) => p.legs > 0 && p.state === 'done')) { moment = JOKES_MOMENT('transfer', h); params = { n: r.people.filter((p) => p.legs > 0).length }; }
    if (moment) out.push(line(moment, params, m));
    else if (pass && BUILDING_LINES[m.building]) out.push(line(pick(BUILDING_LINES[m.building], h >>> 3), {}, m));
    // the newspaper's third line: the building's own (another one than above), else a good-run line
    if (count >= 3 && pass) {
      const fresh = (l) => !out.some((o) => o.text === l.text) && !(avoid && avoid.has(l.key));
      const own = (BUILDING_LINES[m.building] || []).map((e) => line(e, {}, m)).filter(fresh);
      const more = own.length ? own : fits(JOKES.good, r).map((e) => line(e, {}, m)).filter(fresh);
      // another speaker than the lines above, where there is one
      const other = more.filter((l) => !out.some((o) => o.name === l.name));
      const from = other.length ? other : more;
      if (from.length) out.push(from[(h >>> 7) % from.length]);
    }
    return out;
  }

  // the newspaper's front page after an exam
  function paper(r) {
    const m = r.mission, b = BUILDING[m.building], st = Stats.compute(r);
    const h = hashOf(m.id, st.delivered, st.energy);
    const fitsDay = { noStairs: st.gaveUp === 0 && st.furious === 0, team: r.lifts.length > 1 };
    fitsDay.noEmpty = fitsDay.noStairs && r.counters.nobodyStops === 0;
    const heads = HEADLINES.filter((x) => !x.when || fitsDay[x.when]);
    const head = tr(heads[h % heads.length].t, { n: st.delivered, b: tr(b.name).toUpperCase() });
    // not the lines the results just showed (with whatever stars they had)
    const shown = new Set();
    for (const s of [1, 2, 3]) for (const l of forRun(r, s, true)) shown.add(l.key);
    const lines = forRun(r, 3, true, 3, shown);
    const star = happiest(r);
    const next = BUILDINGS.find((x) => x.chapter === b.chapter + 1);
    return '<div class="paperName">' + escapeHtml(tr(b.paper || b.name)) + '</div>' +
      '<div class="paperDate">' + tr('Special edition') + ' · ' + escapeHtml(tr(m.name)) + '</div>' +
      '<h2 class="headline">' + escapeHtml(head) + '</h2>' +
      '<div class="paperCols"><div>' + lines.map((l) => '<p><i>' + escapeHtml(quote(l.text)) + '</i>' + (l.name ? ' — ' + escapeHtml(l.name) : '') + '</p>').join('') + '</div>' +
      '<div>' + (star ? '<canvas class="paperPhoto" width="480" height="300"></canvas><p class="paperCaption">' + escapeHtml(tr('Lifty and {name}', { name: tr(star.name) })) + '</p>' : '') + (b.client.interview ? '<p><b>' + escapeHtml(tr(b.client.name)) + ':</b> ' + escapeHtml(quote(tr(b.client.interview))) + '</p>' : '') +
      // a building that is not built yet is not teased: it is still under construction
      (next ? '<p class="fine">' + (next.ready ? tr('Tomorrow\'s forecast: big things at {b}.', { b: tr(next.name) }) : tr('Next: {b}. It is still being built. To be continued…', { b: tr(next.name) })) + '</p>' : '') + '</div></div>';
  }

  // the happiest passenger of the day: delivered after the shortest wait (the first of them)
  function happiest(r) {
    let best = null;
    for (const p of r.people) if (p.state === 'done' && p.tBoard !== null && (!best || p.tBoard - p.t0 < best.tBoard - best.t0)) best = p;
    return best;
  }
  // the newspaper's photo: the lift and the happiest passenger in front of it, smiling
  function photo(canvas, r) {
    const p = happiest(r);
    if (!canvas || !p) return;
    const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height, b = BUILDING[r.mission.building];
    ctx.fillStyle = b.wall || '#e8dcc8'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = shade(b.trim || '#8d6e63', 0.2); ctx.fillRect(0, h - 26, w, 26);
    const L0 = r.lifts[0];
    const cw = 150, ch = 200, cx = 70, cy = h - 26 - ch;
    ctx.fillStyle = '#2c3440'; ctx.fillRect(cx - 10, cy - 40, cw + 20, ch + 40);
    Art.cabin(ctx, cx, cy, cw, ch, { look: L0.look, riders: [], doors: 1 }, {});
    Art.display(ctx, cx + cw / 2, cy - 6, p.to, 'none', 26, '');
    Art.person(ctx, cx + cw + 80, h - 26, 190, p, { mood: 0, item: null });
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, w - 6, h - 6);
  }

  return { forRun, paper, photo };
})();
