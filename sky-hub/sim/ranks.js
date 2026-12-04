'use strict';

// Sky Hub — the airport's ranks (SPEC.md › Рост аэропорта): a new rank comes at the night when the passengers of the
// last 12 months (game.paxYear) reach its threshold (data/ranks.js), one rank a night; it opens buildings, terminal
// sizes, the services' levels (teams at 2, systems at 3, integrated at 5), the second and the third runway and the
// Green meter (`opens(n)` lists them for the rank card), makes a checkpoint at the next dawn (sim/checkpoints.js) and
// keeps the time it took — months and real seconds played (game.stats.played, counted by sim/month.js) — in
// game.stats.ranks and, unless the game is cheated, in the records by difficulty (skyHub.records.v1:
// { easy: { '2': { months, played, name, code, country, site, date } … } }, the best by months then by time played).
// Rank 6 is the final: "Airport of the year" (event `finale`) and endless play after it. Used by sim/month.js (the
// night), sim/cheats.js (Shift+1…6), the HUD (progress), the rank card, the start screen (records) and the tools.
// Events: rank { rank, from, cheat, opens, name, news, final }, finale { month, played }, record { rank, entry }.

const Ranks = {
  def(n) { return RANKS[(n || game.rank) - 1] || null; },
  next() { return RANKS[game.rank] || null; },
  // the HUD's bar: { rank, name, next, nextName, pax, need, share }
  progress() {
    const cur = this.def(game.rank), nx = this.next();
    const lo = cur ? cur.pax : 0, need = nx ? nx.pax : lo;
    return { rank: game.rank, name: cur.name, next: nx ? nx.n : null, nextName: nx ? nx.name : null, pax: game.paxYear || 0, need,
      share: nx ? clamp(((game.paxYear || 0) - lo) / Math.max(1, need - lo), 0, 1) : 1 };
  },
  // what rank n opens: [{ kind: 'tool' | 'terminal' | 'level' | 'runways' | 'meter' | 'final', id, name }] (English names)
  opens(n) {
    const out = [];
    for (const t of BUILD_TOOLS) {
      if (t.type === 'terminal') continue;
      let u = t.unlock;
      if (u === undefined) u = t.type === 'runway' ? BUILDINGS.runway.unlock[t.len] : BUILDINGS[t.type] ? BUILDINGS[t.type].unlock : 1;
      if (u !== n) continue;
      if (BUILDINGS[t.type] && BUILDINGS[t.type].snowOnly && !countryDef().snow) continue;
      out.push({ kind: 'tool', id: t.id, name: t.type === 'runway' ? 'Runway ' + t.len + ' m' : t.name || BUILDINGS[t.type].name });
    }
    for (const k of TERMINAL_KIND_ORDER) TERMINALS[k].forEach((T, s) => { if (T.unlock === n) out.push({ kind: 'terminal', id: k + s, name: T.name }); });
    for (const [key, up] of [['lights', BUILDINGS.runway.upgrades.lights], ['ils', BUILDINGS.runway.upgrades.ils], ['bridge', BUILDINGS.standC.upgrades.bridge]]) {
      if (up.unlock === n && n > 1) out.push({ kind: 'tool', id: key, name: up.name });
    }
    const lv = LEVEL_RANK.indexOf(n);
    if (lv > 0) out.push({ kind: 'level', id: 'level' + lv, name: ['', 'Teams for every service', 'The first systems', 'Integrated systems'][lv] });
    const rw = RUNWAY_COUNT_RANK.indexOf(n);
    if (rw > 0) out.push({ kind: 'runways', id: 'runway' + (rw + 1), name: rw === 1 ? 'A second runway' : 'A third runway' });
    if (n === GREEN_RANK) out.push({ kind: 'meter', id: 'green', name: 'The Green score' });
    if (n === FINALE_RANK) out.push({ kind: 'final', id: 'final', name: 'Airport of the year' });
    return out;
  },
  // the local newspaper's headline of rank n
  news(n) { const r = this.def(n); return r && r.news ? tr(r.news, { name: game.name }) : ''; },

  // ── the night: a new rank when the year's passengers reach it (one a night) ──
  night() {
    const nx = this.next();
    if (!nx || (game.paxYear || 0) < nx.pax) return null;
    return this.up(nx.n, false);
  },
  // the game reaches rank n (cheat: Shift+1…6, no record) → the event's data
  up(n, cheat) {
    n = clamp(n | 0, 1, RANKS.length);
    const from = game.rank;
    game.rank = n;
    const st = game.stats;
    if (!st.ranks) st.ranks = {};
    if (n > from) for (let k = from + 1; k <= n; k++) if (!st.ranks[k]) st.ranks[k] = { month: game.month, played: Math.round(st.played || 0), cheat: !!cheat };
    // the checkpoint of the rank's start is made at the next dawn (sim/checkpoints.js)
    if (n > from) st.rankCheckpoint = n;
    const data = { rank: n, from, cheat: !!cheat, opens: n > from ? this.opens(n) : [], name: this.def(n).name, news: n > from ? this.news(n) : '', final: n >= FINALE_RANK && n > from };
    GameEvents.emit('rank', data);
    if (n > from && !cheat && !game.cheated) this.record(n);
    if (n >= FINALE_RANK && from < FINALE_RANK && !st.finale) {
      st.finale = { month: game.month, played: Math.round(st.played || 0), cheat: !!(cheat || game.cheated) };
      GameEvents.emit('finale', Object.assign({}, st.finale));
    }
    return data;
  },

  // ── the records (skyHub.records.v1), by difficulty and rank ──
  // the months a rank took: the played months up to and with the one it came in
  record(n) {
    if (game.cheated) return null;
    const r = game.stats.ranks && game.stats.ranks[n];
    if (!r) return null;
    const entry = { months: r.month + 1, played: r.played, name: game.name, code: game.code, country: game.country, site: game.site,
      date: typeof Date === 'function' ? new Date().toISOString().slice(0, 10) : '' };
    const rec = Store.records(), d = game.difficulty;
    if (!rec[d] || typeof rec[d] !== 'object') rec[d] = {};
    const cur = rec[d][n];
    const better = !cur || typeof cur !== 'object' || entry.months < cur.months || (entry.months === cur.months && entry.played < cur.played);
    if (!better) return null;
    rec[d][n] = entry;
    Store.setRecords(rec);
    GameEvents.emit('record', { rank: n, entry });
    return entry;
  },
  records(d) { const r = Store.records(); return (r && r[d || game.difficulty]) || {}; },
  // a record's short text: "14 months · 52 min"
  recordText(e) {
    if (!e || typeof e !== 'object') return String(e || '');
    const min = Math.round((e.played || 0) / 60);
    return tr('{m} months · {t}', { m: e.months, t: min >= 60 ? tr('{h} h {m} min', { h: Math.floor(min / 60), m: min % 60 }) : tr('{m} min', { m: min }) });
  }
};
