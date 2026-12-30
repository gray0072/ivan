'use strict';

// Vesper Drive — the living Board: 100 racers who race each other once a day, rise and fall, remember the player and ask for races.
// A board is plain data (it lies in the save). The same seed and the same deeds of the player give the same history: the chance of a
// day comes from the seed and the number of the day. Used by sim/career.js, the Board screen, the radio.

const YOU = 'you';

const Board = {
  // points of a place on a calm Board, 1..100, also between two places
  points(place) {
    const x = Utils.clamp((100 - place) / 99, 0, 1);
    return BOARD.low + BOARD.top * Math.pow(x, BOARD.bend);
  },

  create(seed) {
    const rows = RIVALS.map(r => ({
      id: r.id, name: r.name, car: r.car, rating: Math.round(Board.points(r.place)), power: Math.round(Utils.curve(RIVAL_POWER, r.place)),
      style: r.style, mood: { respect: 0, grudge: 0 }, district: r.district, home: r.place, form: 0, last: r.place, won: 0, lost: 0, met: null,
    }));
    rows.push({ id: YOU, name: '', car: 'pip', rating: BOARD.low, power: 150, style: null, mood: null, district: 'old', home: 100, form: 0, last: 100, won: 0, lost: 0, met: null });
    return Board.sort({ v: 1, seed: seed >>> 0, day: 0, crown: false, calls: [], news: [], rows });
  },

  // a board from a save: names and styles come from the data again, missing or broken rows are made new
  restore(raw, seed) {
    const b = Board.create(raw && Number.isFinite(raw.seed) ? raw.seed : seed);
    if (!raw || !Array.isArray(raw.rows)) return b;
    const num = (v, d, lo, hi) => (typeof v === 'number' && isFinite(v) ? Utils.clamp(v, lo, hi) : d);
    const old = {};
    for (const r of raw.rows) if (r && typeof r.id === 'string') old[r.id] = r;
    for (const r of b.rows) {
      const o = old[r.id];
      if (!o) continue;
      for (const k of ['won', 'lost']) r[k] = num(o[k], 0, 0, 1e6);
      r.rating = num(o.rating, r.rating, 0, 1e6); r.form = num(o.form, 0, -100, 100); r.last = num(o.last, r.last, 1, 100);
      if (r.mood && o.mood) for (const k of ['respect', 'grudge']) r.mood[k] = num(o.mood[k], 0, 0, 100);
      if (o.met && typeof o.met === 'object') r.met = { won: num(o.met.won, 0, 0, 1e6), lost: num(o.met.lost, 0, 0, 1e6), last: o.met.last === 'won' ? 'won' : 'lost', day: num(o.met.day, 0, 0, 1e6) };
      if (r.id === YOU) { r.power = num(o.power, r.power, 1, 1000); if (CARS[o.car]) r.car = o.car; }
    }
    b.day = num(raw.day, 0, 0, 1e6) | 0;
    b.crown = raw.crown === true;
    if (Array.isArray(raw.calls)) b.calls = raw.calls.filter(c => c && RIVAL_BY_ID[c.id] && Number.isFinite(c.until));
    if (Array.isArray(raw.news)) b.news = raw.news.filter(n => n && typeof n.key === 'string');
    return Board.sort(b);
  },

  sort(board) {
    board.rows.sort((a, b) => b.rating - a.rating || (a.id < b.id ? -1 : 1));
    return board;
  },
  row(board, id) { return board.rows.find(r => r.id === id) || null; },
  place(board, id) { return board.rows.findIndex(r => r.id === id) + 1; },
  // the rows round a racer, for the Board screen and the result card: n above and n below
  around(board, id, n) {
    const i = Board.place(board, id) - 1, from = Utils.clamp(i - n, 0, Math.max(0, 100 - 2 * n - 1));
    return board.rows.slice(from, from + 2 * n + 1).map((r, k) => ({ place: from + k + 1, row: r }));
  },
  isLeader(id) { return id === CHAMPION.id || !!LEADERS[id]; },

  // nobody but the player passes the champion, and nobody passes a crowned player
  cap(board) {
    const you = Board.row(board, YOU), noor = Board.row(board, CHAMPION.id);
    for (const r of board.rows) if (r !== noor && r !== you && r.rating >= noor.rating) r.rating = noor.rating - 2;
    if (!board.crown) { if (you.rating >= noor.rating) you.rating = noor.rating - 1; } else {
      const best = Math.max(...board.rows.filter(r => r !== you).map(r => r.rating));
      if (you.rating <= best) you.rating = best + 1;
    }
    return Board.sort(board);
  },

  // a beat b: points move from b to a. The player loses none. Returns the points won
  result(board, a, b) {
    const A = Board.row(board, a), B = Board.row(board, b);
    if (!A || !B || A === B) return 0;
    const d = Math.round(Math.min(BOARD.win.max, BOARD.win.base + BOARD.win.up * Math.max(0, B.rating - A.rating)));
    A.rating += d;
    if (b !== YOU) B.rating = Math.max(BOARD.low, B.rating - d);
    A.won++; B.lost++;
    Board.cap(board);
    return d;
  },

  // points for the player from a race
  gain(board, points) {
    const you = Board.row(board, YOU);
    you.rating += Math.max(0, Math.round(points));
    Board.cap(board);
    return Board.place(board, YOU);
  },

  // the player and a rival were in one race: won = the player was ahead; hits = the player drove dirty
  meet(board, id, won, { hits = 0 } = {}) {
    const r = Board.row(board, id);
    if (!r || !r.mood) return null;
    const m = r.mood, met = r.met || (r.met = { won: 0, lost: 0, last: 'lost', day: 0 });
    met[won ? 'won' : 'lost']++; met.last = won ? 'won' : 'lost'; met.day = board.day;
    const calm = r.style.clean;                               // a clean racer is hard to anger by a fair loss
    if (won) { m.grudge += BOARD.grudge.lost * (1.3 - calm * 0.6); m.respect += BOARD.respect.lost; } else { m.respect += BOARD.respect.beat; m.grudge *= 0.5; }
    if (hits > 2) { m.grudge += BOARD.grudge.dirty * (0.5 + calm * 0.5); m.respect *= 0.6; } else if (!hits) m.respect += BOARD.respect.clean;
    m.grudge = Math.round(Utils.clamp(m.grudge, 0, 100)); m.respect = Math.round(Utils.clamp(m.respect, 0, 100));
    return m;
  },

  // one word for the row on the screen
  mood(row) {
    if (!row.mood) return null;
    const { respect, grudge } = row.mood;
    return grudge >= BOARD.grudge.call && grudge > respect ? 'grudge' : respect >= BOARD.respect.call ? 'respect' : 'even';
  },

  chance(a, b) { return 1 / (1 + Math.exp((b.power + b.form * 9 - a.power - a.form * 9) / BOARD.win.sigma)); },

  // one day of the city: form, races between rivals, moods, who asks the player for a race, the news. Returns {news, calls}
  day(board, rng) {
    board.day++;
    rng = rng || Utils.rng((board.seed ^ Math.imul(board.day, 2654435761)) >>> 0);
    const rows = board.rows, you = Board.row(board, YOU), before = {}, upsets = [], f = BOARD.form;
    rows.forEach((r, i) => { before[r.id] = i + 1; });
    // rng is drawn for rivals in the order of the data, never of the places: the player's deeds do not change the luck of others
    for (const d of RIVALS) {
      const r = Board.row(board, d.id), calm = Board.isLeader(d.id) || d.place <= 10 ? f.calm : 1;
      r.form = Utils.clamp(r.form + (rng() + rng() - 1) * 2 * f.step * calm, -f.max * calm, f.max * calm);
    }
    for (let k = 0; k < BOARD.races; k++) {
      const a = RIVALS[1 + Math.floor(rng() * (RIVALS.length - 1))].id, step = 1 + Math.floor(rng() * BOARD.far), luck = rng();
      const i = Board.place(board, a) - 1, A = rows[i], B = rows[i + step];
      if (!B || B.id === YOU || a === CHAMPION.id) continue;
      const aWins = luck < Board.chance(A, B), W = aWins ? A : B, L = aWins ? B : A;
      const gap = before[W.id] - before[L.id];
      Board.result(board, W.id, L.id);
      if (gap >= 3) upsets.push({ a: W, b: L, gap });
    }
    for (const d of RIVALS) {
      const r = Board.row(board, d.id), goal = Board.points(Utils.clamp(d.place - r.form, 1.5, 100));
      r.rating = Math.round(r.rating + (goal - r.rating) * BOARD.pull);
      if (d.id === CHAMPION.id) r.rating = Math.round(Board.points(1));
      r.mood.grudge = Math.max(0, r.mood.grudge - BOARD.grudge.fade);
    }
    Board.cap(board);
    const now = {}, passed = [];
    rows.forEach((r, i) => { now[r.id] = i + 1; });
    for (const r of rows) {
      if (r === you || before[r.id] === undefined) continue;
      if (r.last < you.last && now[r.id] > now[YOU]) r.mood.grudge = Math.min(100, r.mood.grudge + BOARD.grudge.passed);     // the player went past since yesterday
      if (before[r.id] > before[YOU] && now[r.id] < now[YOU]) passed.push(r);
    }
    Board.askPlayer(board, now, rng);
    board.news = Board.tell(board, before, now, passed, upsets, rng);
    for (const r of rows) r.last = now[r.id];
    return { news: board.news, calls: board.calls };
  },

  // who wants to race the player, and why: grudge · rematch (they lost last time) · passed · respect · near
  askPlayer(board, now, rng) {
    const C = BOARD.calls, you = Board.row(board, YOU);
    board.calls = board.calls.filter(c => c.until >= board.day);
    const all = [];
    for (const d of RIVALS) {
      const luck = rng(), r = Board.row(board, d.id);
      if (Board.isLeader(d.id) || board.calls.some(c => c.id === d.id) || (r.met && board.day - r.met.day < 1)) continue;
      const dist = Math.abs(now[d.id] - now[YOU]), power = r.power - you.power;
      if (power > C.power || power < -C.power * 2) continue;
      let why = null, w = 0;
      if (r.mood.grudge >= BOARD.grudge.call) { why = 'grudge'; w = 3 + r.mood.grudge / 40; }
      else if (r.met && r.met.last === 'won' && dist <= C.near * 2) { why = 'rematch'; w = 2.2; }
      else if (r.last < you.last && now[d.id] > now[YOU]) { why = 'passed'; w = 2; }
      else if (r.mood.respect >= BOARD.respect.call) { why = 'respect'; w = 1.6; }
      else if (dist <= C.near && r.style.brave > 0.5) { why = 'near'; w = 1; }
      if (why) all.push({ id: d.id, why, w: w * (0.4 + luck) });
    }
    const go = rng() < C.chance;
    all.sort((a, b) => b.w - a.w || (a.id < b.id ? -1 : 1));
    if (go && all.length && board.calls.length < C.most) board.calls.push({ id: all[0].id, why: all[0].why, day: board.day, until: board.day + C.days });
  },

  // may the player ask this rival for a race? A rematch is always given to a neighbour or after a loss
  mayAsk(board, id) {
    const r = Board.row(board, id);
    if (!r || !r.mood || Board.isLeader(id)) return false;
    return board.calls.some(c => c.id === id) || (!!r.met && r.met.last === 'lost') || Math.abs(Board.place(board, id) - Board.place(board, YOU)) <= BOARD.calls.near;
  },
  endCall(board, id) { board.calls = board.calls.filter(c => c.id !== id); },

  // the radio's lines of the day: {key, params}; district is an English name for tr(), the rest are names and numbers
  tell(board, before, now, passed, upsets, rng) {
    const out = [], add = (w, key, params, id) => out.push({ w: w * (0.7 + rng() * 0.6), key: NEWS[key], params: params || {}, id: id || null });
    const you = now[YOU], was = Board.row(board, YOU).last, call = board.calls.find(c => c.day === board.day);
    const name = id => RIVAL_BY_ID[id].name, moves = RIVALS.map(r => ({ id: r.id, d: before[r.id] - now[r.id] }));
    const up = moves.reduce((a, b) => (b.d > a.d ? b : a)), down = moves.reduce((a, b) => (b.d < a.d ? b : a));
    if (call) add(9, 'call', { a: name(call.id) }, call.id);
    if (board.crown) add(3, 'first'); else if (was - you >= 3) add(8, 'youUp', { place: you, n: was - you }); else if (was === you && board.day > 2) add(1.5, 'youStay', { place: you });
    if (passed.length) { const p = passed.reduce((a, b) => (now[b.id] < now[a.id] ? b : a)); add(7, 'passed', { a: p.name, place: you }, p.id); }
    if (up.d >= 3) add(3 + up.d * 0.4, 'up', { a: name(up.id), place: now[up.id], n: up.d }, up.id);
    if (down.d <= -3) add(2 - down.d * 0.4, 'down', { a: name(down.id), place: now[down.id], n: -down.d }, down.id);
    if (upsets.length) { const u = upsets.reduce((a, b) => (b.gap > a.gap ? b : a)); add(2.5 + u.gap * 0.3, 'upset', { a: u.a.name, b: u.b.name }, u.a.id); }
    for (const r of RIVALS) if (before[r.id] > 10 && now[r.id] <= 10) add(5, 'top', { a: r.name }, r.id);
    const angry = board.rows.filter(r => r.mood && r.mood.grudge >= 50 && r.met && r.met.last === 'won').sort((a, b) => b.mood.grudge - a.mood.grudge)[0];
    if (angry) add(2.5, 'grudge', { a: angry.name }, angry.id);
    const l = LEADER_IDS[Math.floor(rng() * LEADER_IDS.length)];
    add(1.8, 'leader', { a: name(l), district: DISTRICTS[LEADERS[l].district].name }, l);
    if (!board.crown) add(1, 'noor', { a: name(CHAMPION.id) }, CHAMPION.id);
    if (out.length < 3) add(1, 'quiet');
    return out.sort((a, b) => b.w - a.w).slice(0, BOARD.news).map(({ key, params, id }) => ({ key, params, id }));
  },

  // a rival's words. when: 'ask' · 'win' (they beat the player) · 'loss' · 'again'. n picks one of the general lines
  say(id, when, n = 0) {
    const r = RIVAL_BY_ID[id];
    if (!r) return null;
    const own = RIVAL_LINES[id];
    if (own && own[when]) return { key: own[when], params: {}, id };
    const s = r.style, talk = RIVAL_TALK[s.dirty >= 0.3 ? 'dirty' : s.brave >= 0.7 ? 'brave' : 'clean'][when];
    return talk ? { key: talk[(Utils.hashText(id) + n) % talk.length], params: {}, id } : null;
  },

  // the car of a rival: parts bought in the order of the style until the rating is met. The same every time
  build(row) {
    const r = RIVAL_BY_ID[row.id], S = BUILD_STYLES[r.build], b = Build.default(r.car), order = [];
    for (let l = 1; l <= 3; l++) for (const p of S.first) order.push([p, l]);
    Object.assign(b.kind, S.kind);
    const fit = n => { for (const p of PART_IDS) b.parts[p] = 0; for (let i = 0; i < n; i++) b.parts[order[i][0]] = order[i][1]; return Build.stats(b).rating; };
    let lo = 0, hi = order.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (fit(m) < row.power) lo = m + 1; else hi = m; }
    if (lo > 0 && Math.abs(fit(lo - 1) - row.power) < Math.abs(fit(lo) - row.power)) lo--;
    fit(lo);
    // the look follows the place: the higher, the more has been spent
    const u = Utils.hashText(r.id), k = 1 - r.place / 100;
    LOOK_IDS.forEach((p, i) => { const h = Utils.hash(u % 100000, i + 1); b.look[p] = h < 0.25 + k * 0.6 ? 1 + Math.floor(Utils.hash(u % 100000, i + 20) * (LOOK[p].items.length - 1)) : 0; });
    b.look.paint = { kind: k > 0.7 ? 'matt' : k > 0.35 ? 'metal' : 'gloss', a: r.colour, b: null };
    if (Utils.hash(u % 100000, 40) < 0.2 + k * 0.5) { b.look.pattern = PATTERNS[u % PATTERNS.length].id; b.look.patternColor = Utils.hash(u % 100000, 41) < 0.5 ? '#f4f1e6' : '#141a2b'; }
    if (k > 0.5 && Utils.hash(u % 100000, 42) < 0.6) b.look.glow = GLOW.colours[u % GLOW.colours.length];
    return b;
  },
};
