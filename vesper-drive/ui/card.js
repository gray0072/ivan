'use strict';

// Vesper Drive — the race card: what the race is, its line through the city, the rivals, the prizes, and one button to start. The same screen
// serves the races of a district (with the way to the next one), a leader, the champion, a rival's duel, an own route and the Last Lap.
// data: { district } | { race: id } | { leader: id } | { duel: id } | { lap: true }. What it knows comes from ui/trips.js and sim/career.js.

(() => {
  let list = [], at = 0, card = null, built = null;
  const save = () => Save.data;

  // the cards of a district: its leader first when the leader may be asked, else last; the races between
  function cards(district) {
    const L = Career.leader(save(), DISTRICTS[district].leader), races = Career.district(save(), district).ok ? Trips.races(district).map((r) => ({ type: 'race', def: r })) : [];
    const lead = { type: 'leader', id: DISTRICTS[district].leader }, all = L.beaten ? races : L.ok ? [lead, ...races] : [...races, lead];
    if (district === 'coast' && save().career.lap !== 'won' && Career.canLap(save()).ok) all.unshift({ type: 'lap' });
    if (district === 'glass' && Career.leaders(save()) >= LEADER_IDS.length && !save().board.crown) all.unshift({ type: 'leader', id: CHAMPION.id });
    save().routes.forEach((r, i) => { const d = Trips.race('route-' + i); if (d && d.district === district) all.push({ type: 'race', def: d }); });
    return all;
  }
  function choose(data) {
    if (data.lap) { list = [{ type: 'lap' }]; at = 0; }
    else if (data.duel) { list = [{ type: 'duel', id: data.duel }]; at = 0; }
    else {
      const def = data.race && Trips.race(data.race), d = data.leader ? Trips.leaderDistrict(data.leader) : def ? def.district : data.district || (data.id ? String(data.id).replace('race-', '') : 'old');
      list = cards(DISTRICTS[d] ? d : 'iron');
      at = Math.max(0, list.findIndex((c) => (data.leader ? c.id === data.leader : def && c.type === 'race' && c.def.id === def.id)));
    }
    build();
  }
  // everything the card shows, worked out once
  function build() {
    const c = list[at], s = save(), night = (h) => Career.isNight(h);
    card = c; built = { go: null, refusal: null, field: [], prizes: [], def: null, line: null, needs: null, best: null };
    const B = built;
    if (c.type === 'race') {
      const def = B.def = c.def, rule = Trips.rule(def), info = Career.raceInfo(s, rule, Career.now(Flow.world)), hour = Trips.hourOf(def), of = def.kind === 'trial' || def.kind === 'drift' ? 4 : (def.count || RACE.field[def.kind]);
      B.hour = hour; B.info = info; B.refusal = info.ok ? null : info.refusal; B.line = Trips.line(def); B.best = info.best; B.wins = info.wins;
      B.prizes = (of === 2 ? [1, 2] : [1, 2, 3]).map((p) => Career.prize(s, rule, p, { night: night(hour), of, dark: info.dark }));
      if (info.ok) { B.field = Trips.field(def); B.go = { type: 'race', def, rule, rivals: B.field }; }
    } else if (c.type === 'leader') {
      const L = Career.leader(s, c.id), def = B.def = Trips.leaderDef(c.id);
      B.leader = L; B.needs = L.needs; B.refusal = L.refusal; B.hour = Trips.hourOf(def); B.line = Trips.line(def); B.field = Trips.leaderField(c.id);
      B.prizes = [{ credits: Career.round(L.pay * CAREER.difficulty[s.difficulty].pay), points: L.points }];
      if (L.ok) B.go = { type: 'leader', leader: c.id, def, rule: Trips.rule(def), rivals: B.field };
    } else if (c.type === 'lap') {
      const can = Career.canLap(s), def = B.def = Trips.lapDef();
      B.needs = Career.goals(s); B.refusal = can.ok ? null : can; B.hour = def.hours[0]; B.line = Trips.line(def); B.prizes = [{ credits: Career.round(CAREER.lap.pay * CAREER.difficulty[s.difficulty].pay), points: 0 }];
      if (can.ok) { B.field = Trips.lapField(); B.go = { type: 'lap', def, rule: null, rivals: B.field }; }
    } else {
      const g = Trips.duel(c.id); B.def = { kind: 'duel', laps: 0, night: null }; B.field = g.rivals; B.hour = Flow.world.clock.hour; B.go = g; B.call = !!g.call;
      B.prizes = [1, 2].map((p) => Career.prize(s, g.rule, p, { night: night(B.hour), of: 2, call: B.call }));
    }
  }

  // ---------- pieces ----------
  const title = () => (card.type === 'race' ? (card.def.route !== undefined ? esc(card.def.name) : tr(card.def.name)) : card.type === 'lap' ? tr('The Last Lap') : tr(Board.row(save().board, card.id).name));
  function facts() {
    const B = built, d = B.def, L = B.line, out = [];
    out.push([Words.KIND_GLYPH[d.kind], Words.kind(d.kind)]);
    if (L) out.push(['map', d.laps > 1 ? d.laps + ' × ' + Words.dist(L.length) : Words.dist(L.length)]);
    out.push([Career.isNight(B.hour) ? 'moon' : 'sun', UI.clock(B.hour)]);
    if (B.info && B.info.dark) out.push(['bulb', tr('no light, more money')]);
    if (d.tide) out.push(['tide', tr('over the sea floor')]);
    return '<div class="facts">' + out.map(([g, t]) => '<span class="chip">' + Glyph.svg(g, 18) + '<b>' + t + '</b></span>').join('') + '</div>';
  }
  function people() {
    const B = built, mine = Career.rating(Career.car(save()));
    if (B.def.kind === 'trial' || B.def.kind === 'drift') {              // alone: the three marks to reach
      const P = B.info.targets || B.def.par || [], f = (v) => (B.def.kind === 'trial' ? UI.time(v, 0) : UI.count(v) + ' ' + tr('points'));
      return '<table class="tab"><tr><th>' + tr('Place') + '</th><th>' + (B.def.kind === 'trial' ? tr('Time') : tr('Drift')) + '</th></tr>' + P.map((v, i) => '<tr><td>' + medal(i + 1) + (i + 1) + '</td><td>' + f(v) + '</td></tr>').join('') + '</table>';
    }
    const row = (name, car, r, cls, tag) => '<tr class="' + cls + '"><td>' + name + (tag || '') + '</td><td>' + esc(CARS[car].name) + '</td><td class="n">' + r + '</td></tr>';
    const mood = (id) => { const m = Board.mood(Board.row(save().board, id)); return m === 'grudge' ? ' <i class="mood bad" title="' + tr('wants revenge') + '">' + Glyph.svg('swords', 14) + '</i>' : m === 'respect' ? ' <i class="mood good" title="' + tr('respects you') + '">' + Glyph.svg('star', 14) + '</i>' : ''; };
    const all = B.field.map((q) => ({ name: esc(tr(q.name)), car: q.build.car, r: Career.rating(q.build), tag: mood(q.id) }));
    all.push({ name: tr('You'), car: Career.car(save()).car, r: mine, me: true });
    return '<table class="tab"><tr><th>' + tr('Driver') + '</th><th>' + tr('Car') + '</th><th class="n">' + tr('Strength') + '</th></tr>' + all.sort((a, b) => b.r - a.r).map((q) => row(q.name, q.car, q.r, q.me ? 'me' : '', q.tag)).join('') + '</table><p class="note">' + tr('Strength is how fast the car is. The driver counts as much.') + '</p>';
  }
  const medal = (n) => '<i class="medal m' + n + '"></i>';
  const prizes = () => (built.prizes.length ? '<div class="prizes">' + built.prizes.map((p, i) => '<span>' + medal(i + 1) + (built.prizes.length > 1 ? (i + 1) + '. ' : '') + UI.credits(p.credits) + (p.points ? ' <small>+' + p.points + ' ' + tr('points') + '</small>' : '') + '</span>').join('') + '</div>' : '');
  const needs = () => (built.needs && !(built.leader && built.leader.beaten) ? Words.needs(built.needs) : '');
  // the Last Lap: the six districts in their order, each with the leader who stands at the road there
  const stages = () => '<ol class="stages">' + Trips.LAP_WAY.map((d, i) => '<li>' + Faces.svg(Words.face(DISTRICTS[d].leader), 44, 'glad') + '<b>' + tr(DISTRICTS[d].name) + '</b><small>' + (i === 0 ? tr('the start, at dusk') : i === 5 ? tr('the last bend, at dawn') : esc(tr(RIVAL_BY_ID[DISTRICTS[d].leader].name))) + '</small></li>').join('') + '</ol>';
  // one honest line about the chance
  function chance() {
    const B = built, i = B.info;
    if (i && i.hard === 'hard') return '<p class="note bad">' + tr('Hard for this car: the race needs strength {n} or more', { n: i.range[0] }) + '</p>';
    if (B.call) return '<p class="note good">' + tr('You earn more when a rival calls you to a race') + '</p>';
    if (B.wins && B.def.route === undefined) return '<p class="note">' + tr('Wins: {n}. If you win a race often, it pays less for some days', { n: B.wins }) + '</p>';
    if (B.best) return '<p class="note">' + tr('Your best here: place {n}', { n: B.best.place }) + '</p>';
    return '';
  }

  UI.define('card', {
    html(data) {
      if (!built || data !== UI.lastCard) { choose(data || {}); UI.lastCard = data; }
      const B = built, who = card.type === 'leader' || card.type === 'duel', line = who && Board.say(card.id, card.type === 'leader' && save().career.tries[card.id] ? 'again' : 'ask');
      return '<div class="page cardPage' + (card.type === 'lap' ? ' lapCard' : '') + '"><div class="bar">' + UI.btn('close', '', { glyph: 'back', title: tr('Back') }) + '<div class="ttl"><h2>' + title() + '</h2><small>' + (card.type === 'duel' ? (B.call ? tr('asks you for a duel') : tr('a duel, from where you stand')) : card.type === 'lap' ? tr('through all six districts') : card.type === 'leader' ? (card.id === CHAMPION.id ? tr('number 1 of the Board') : tr('the leader of this district')) : tr(DISTRICTS[card.def.district].name)) + '</small></div><span class="grow"></span>' +
        (list.length > 1 ? '<span class="turner">' + UI.btn('prev', '', { glyph: 'left', title: tr('The race before') }) + '<b>' + (at + 1) + ' / ' + list.length + '</b>' + UI.btn('next', '', { glyph: 'right', title: tr('The next race') }) + '</span>' : '') + '</div>' +
        '<div class="cols"><div class="col mapCol">' + (B.line ? '<canvas class="routeMap"></canvas>' : who ? '<div class="versus">' + Faces.svg(Words.face(card.id), 150, B.call ? 'cross' : 'calm') + '</div>' : '') + facts() + '</div>' +
        '<div class="col scroll">' + (line ? '<div class="quote">' + Faces.svg(Words.face(card.id), 52) + '<p>' + esc(tr(line.key)) + '</p></div>' : '') + '<p class="lead">' + (card.type === 'lap' ? tr('From the beach to the garage, six cars, one night. The roads are closed: only you six and the lamps.') : Words.rule(B.def)) + '</p>' + (card.type === 'lap' ? stages() : '') + (B.refusal ? needs() || '' : '') + prizes() + chance() + (card.type === 'race' && !B.refusal ? Ghosts.card(B.def, B.info.targets || B.def.par) : '') + (B.refusal && B.needs ? '' : people()) + '</div></div>' +
        '<div class="foot">' + (B.refusal ? Words.refusal(B.refusal) : UI.difficulty() + '<span class="grow"></span>' + UI.btn('start', card.type === 'lap' ? tr('Start the Last Lap') : tr('Start'), { cls: 'go big', def: true, glyph: 'play' })) + '</div></div>';
    },
    after(root) { const cv = root.querySelector('.routeMap'); if (cv && built.line) Plan.route(cv, Flow.world.city, built.line.pts, built.line.loop); if (built.refusal) Guide.hint('locked'); },
    acts: {
      prev() { at = (at + list.length - 1) % list.length; build(); UI.refresh(true); }, next() { at = (at + 1) % list.length; build(); UI.refresh(true); },
      difficulty(d) { Save.data.difficulty = d; Save.write(); Flow.difficultyChanged(); build(); UI.refresh(true); },
      ghost() { Ghosts.toggle(); UI.refresh(true); },
      goto(a) { Flow.go(JSON.parse(a)); },
      start() { const g = built.go; built = null; if (g) Flow.race(g); }
    },
    key(e) { if (e.code === 'KeyQ' || e.code === 'KeyE') { if (list.length > 1) UI.press(e.code === 'KeyQ' ? 'prev' : 'next'); return true; } return false; },
    leave() { built = null; UI.lastCard = null; },
    back: () => Flow.back()
  });
})();
