'use strict';

// Dev Life — sim/gallery.js: a finished (or unfinished) life turned into a Life Gallery entry, the Gallery kept under
// its own key with its own checksum (devLife.gallery), the records across lives, the comparison of two lives and the
// Memoir's book made from an entry (spec/saves.md › The Life Gallery, spec/screens.md › The Memoir). Everything is
// facts and ids, never text or pictures: the UI redraws and translates. Used by ui/start.js and ui/pause.js (add,
// entry), ui/gallery.js and ui/memoir.js (S5·C), sim/goals.js (collected), tools/life-bot.js. Owner: session 5 ·
// track A (goals and the Gallery). Contract: spec/contracts.md › Saves.
//
//   Gallery.entry(state?) → entry          the life (S, or a saved state) as an entry, ≤ GALLERY_ENTRY_MAX characters
//   Gallery.add(entry, { replace }?) → { ok, full, id }   stores it: an entry with the same id (the same life saved
//                                          again, Keep living) is replaced; with GALLERY_MAX_LIVES kept a new one is
//                                          refused ({ ok: false, full: true }) unless `replace` names the life to drop
//   Gallery.list() → [entries], the newest first · Gallery.get(id) · Gallery.remove(id) → bool
//   Gallery.records(lives?) → [{ id, value, life, name }]   across the lives without 🧪 (cheated): balance, dreams,
//                                          friends (at the party), pcs (built), title (the highest step), worth (2010)
//   Gallery.compare(a, b) → { wheels: [a, b], numbers: [{ id, a, b, d }], hours: [{ act, a, b, d }] }  (d = b − a)
//   Gallery.memoir(entry) → the book: { name, title, bal, wheel, finished, cheated, levels, chapters: [{ n, from, to,
//                                          goals: { ids, res } | null, photos: [photo], lines: [{ y, age, t, p }] }],
//                                          pcs, jobs, people, dreams, achievements, numbers }   (t, p as Goals.factText)
//   Gallery.photo(entry, i) → an album photo { kind, year, age, event, place, who, home, season, title, kg, glasses, id }
//   Gallery.collected() → { words, codex }  the Dictionary's and the Codex's opened counts (kept across lives)
//
// An entry (v 1): { v, id, seq, name, born, start, difficulty, levels, from, to, age, finished, cheated, look18, look50,
// title: { t, style, noun }, bal, wheel: [8], wheels: [[age, …8]], n: { top, title, company, worth, worth10, skills:
// [[id, lvl]], kg18, kg, sports, talks, lands, partner, partnerName, kids: [names], friends, pcs, codex, words, hours:
// { act: h }, stars }, pcs: [[model, kind, built 0|1, year, [part ids]]], jobs: [[title, company, kind, fromYear,
// toYear]], dreams: { chosen, done, missed }, goals: [{ n, ids, res }], achievements: [ids], album: [[kind, year, age,
// event, place, 'who,…', home, season, title, kg, glasses 0|1, id]], memoir: [[year, age, [facts]]] }.

const Gallery = (() => {
  const VERSION = 1;
  const sumOf = (lives) => Rng.hash(JSON.stringify(lives)).toString(16).padStart(8, '0');
  const PHOTO_KINDS = ['year', 'dream', 'chapter'];

  // ── storage ──

  function read() {
    const box = Store.json(KEYS.gallery, null);
    if (!box || !Array.isArray(box.lives) || box.sum !== sumOf(box.lives)) return [];
    return box.lives;
  }
  function write(lives) { return Store.setJson(KEYS.gallery, { v: VERSION, sum: sumOf(lives), lives }); }

  function list() { return read().slice().sort((a, b) => (b.seq || 0) - (a.seq || 0)); }
  function get(id) { return read().find((e) => e.id === id) || null; }

  function add(entry, opts) {
    if (!entry || !entry.id) return { ok: false, full: false, id: null };
    let lives = read();
    const old = lives.find((e) => e.id === entry.id);
    const o = opts || {};
    if (!old && lives.length >= GALLERY_MAX_LIVES) {
      if (!o.replace || !lives.some((e) => e.id === o.replace)) return { ok: false, full: true, id: entry.id };
      lives = lives.filter((e) => e.id !== o.replace);
    }
    const seq = lives.reduce((m, e) => Math.max(m, e.seq || 0), 0) + 1;
    const e = Object.assign({}, entry, { seq: old ? old.seq : seq });
    lives = lives.filter((x) => x.id !== entry.id);
    lives.push(e);
    return { ok: write(lives), full: false, id: entry.id };
  }

  function remove(id) {
    const lives = read();
    const left = lives.filter((e) => e.id !== id);
    return left.length !== lives.length && write(left);
  }

  function collected() {
    const c = Store.json(KEYS.codex, null), d = Store.json(KEYS.dictionary, null);
    return { codex: c && Array.isArray(c.opened) ? c.opened.length : 0, words: d && Array.isArray(d.opened) ? d.opened.length : 0 };
  }

  // ── an entry ──

  const round = (x) => Math.round(x);
  function partsOf(m) {
    const out = [];
    for (const k of Object.keys(m.parts || {})) for (const id of [].concat(m.parts[k] || [])) if (id) out.push(id);
    return out;
  }
  function packPhoto(p) {
    const a = [PHOTO_KINDS.indexOf(p.kind), p.year, p.age, p.event, p.place, (p.who || []).join(','), p.home, p.season, p.title || '',
      p.kg, p.glasses ? 1 : 0];
    if (p.id !== undefined) a.push(p.id);
    return a;
  }
  function photo(entry, i) {
    const a = entry && entry.album ? entry.album[i] : null;
    if (!a) return null;
    const p = { kind: PHOTO_KINDS[a[0]] || 'year', year: a[1], age: a[2], event: a[3], place: a[4], who: a[5] ? a[5].split(',') : [],
      home: a[6], season: a[7], title: a[8] || null, kg: a[9], glasses: !!a[10] };
    if (a.length > 11) p.id = a[11];
    return p;
  }

  // the facts a year keeps for the Memoir: its highlights first, then the weightiest others, at most `max`
  function memoirFacts(y, max) {
    const out = [];
    const key = (f) => f[1] + JSON.stringify(f[2] || {});
    const seen = new Set();
    const push = (f) => { const k = key(f); if (!seen.has(k) && out.length < max) { seen.add(k); out.push(f.length > 2 ? [f[1], f[2]] : [f[1]]); } };
    for (const f of y.hl || []) push(f);
    const rest = (y.facts || []).filter((f) => (FACT_WEIGHT[f[1]] || 1) >= FACT_WEIGHT.pc).sort((a, b) => (FACT_WEIGHT[b[1]] || 1) - (FACT_WEIGHT[a[1]] || 1));
    for (const f of rest) push(f);
    return out;
  }

  function build() {
    Goals.ensure();
    const past = YearLog.past();
    const G = S.goals, R = G.records;
    // this year so far, as a year of the log (an unfinished life, or the 50th birthday's fifty)
    const cur = { from: S.log.from, turned: State.age() + 1, facts: (S.log.facts || []).map((f) => (Object.keys(f.p || {}).length ? [f.h, f.k, f.p] : [f.h, f.k])),
      hours: S.log.hours, wheel: WHEEL_IDS.map((id) => G.wheel[id]) };
    cur.hl = cur.facts.slice().sort((a, b) => (FACT_WEIGHT[b[1]] || 1) - (FACT_WEIGHT[a[1]] || 1)).slice(0, YEAR_HIGHLIGHTS);
    const years = past.concat(cur.facts.length ? [cur] : []);
    const hours = {};
    for (const y of past.concat([cur])) for (const k of Object.keys(y.hours || {})) hours[k] = round((hours[k] || 0) + y.hours[k]);
    const t = Goals.title();
    const first = past[0] && past[0].months && past[0].months[0];
    const P = S.people;
    const best = SKILL_IDS.filter((k) => S.skills[k].lvl > 0).sort((a, b) => S.skills[b].lvl - S.skills[a].lvl || SKILL_IDS.indexOf(a) - SKILL_IDS.indexOf(b))
      .slice(0, 3).map((k) => [k, S.skills[k].lvl]);
    const homeVal = typeof Home !== 'undefined' && typeof Home.value === 'function' ? Home.value() || 0 : 0;
    const worth = Money.worth() + homeVal;
    const levels = [];
    for (const d of S.difficultyLog || []) if (levels.indexOf(d.level) < 0) levels.push(d.level);
    const sports = Object.keys(R.sp ? R.sp.run : {}).filter((k) => R.sp.run[k] >= 12);
    const col = collected();
    const goals = G.history.slice();
    if (!goals.some((h) => h.n === G.chapter.n)) goals.push({ n: G.chapter.n, ids: G.chapter.ids, res: { career: G.chapter.career, health: G.chapter.health, life: G.chapter.life } });
    const start = S.difficultyLog && S.difficultyLog[0] ? S.difficultyLog[0].from : S.log.from;
    const jobs = (S.career.history || []).map((j) => [j.title, j.company, j.kind, Cal.at(j.from).y, Cal.at(j.to).y]);
    if (S.job) jobs.push([S.job.title, S.job.company, S.job.kind, Cal.at(S.job.titleSince || S.job.since || S.hour).y, null]);
    const e = {
      v: VERSION, id: 'L' + Rng.hash(S.seed, S.hero.name, S.hero.born.y, S.hero.born.m, S.hero.born.d, start).toString(36),
      name: S.hero.name, born: S.hero.born, start: S.start, difficulty: S.difficulty, levels, from: start, to: S.hour,
      age: State.age(), finished: State.age() >= STORY_END_AGE, cheated: !!S.cheated,
      look18: { look: S.hero.look, heightCm: S.hero.heightCm, kg: first ? round(first.kg) : round(START_WEIGHT_KG) },
      look50: { look: S.hero.look, heightCm: S.hero.heightCm, kg: round(S.hero.weightKg), glasses: !!S.hero.glasses, age: State.age() },
      title: { t: t.t, style: t.style, noun: t.noun }, bal: G.balance, wheel: WHEEL_IDS.map((id) => G.wheel[id]),
      wheels: past.filter((y) => Array.isArray(y.wheel)).map((y) => [y.turned].concat(y.wheel.map(round))),
      n: { top: R.top || (S.job ? S.job.title : null), title: S.job ? S.job.title : null, company: S.job ? S.job.company : null,
        worth, worth10: round(worth / S.money.priceIndex), skills: best, kg18: first ? round(first.kg) : round(START_WEIGHT_KG), kg: round(S.hero.weightKg),
        sports, talks: Goals.metric('talks'), lands: (R.lands || []).length, partner: P.partner ? P.partner.stage : null,
        partnerName: P.partner ? P.partner.name : null, kids: (P.kids || []).map((k) => k.name),
        friends: (P.friends || []).filter((f) => (f.bond || 0) >= 40).length, pcs: Goals.metric('pc-built'),
        codex: col.codex, words: col.words, hours, stars: G.stars },
      pcs: S.computer.machines.map((m) => [m.model || null, m.kind, m.built ? 1 : 0, Cal.at(m.since || start).y, m.built ? partsOf(m) : []]),
      jobs, dreams: { chosen: G.dreams.slice(), done: G.dreamsDone.slice(), missed: G.dreamsMissed.slice() }, goals,
      achievements: S.cheated ? [] : G.achievements.slice(),
      album: G.album.filter((p) => p.kind !== 'chapter').map(packPhoto),
      memoir: years.map((y) => [Cal.at(y.from).y, y.turned - 1, memoirFacts(y, 4)])
    };
    // the budget: the album and the Memoir's lines shrink first (the year's photos stay, every year keeps its highlights)
    for (const max of [3, 2]) {
      if (JSON.stringify(e).length <= GALLERY_ENTRY_MAX) break;
      e.memoir = years.map((y) => [Cal.at(y.from).y, y.turned - 1, memoirFacts(y, max)]);
    }
    if (JSON.stringify(e).length > GALLERY_ENTRY_MAX) e.album = e.album.filter((a) => a[0] !== 1);
    return e;
  }

  // S or a saved state (ui/start.js keeps the old life when a new one replaces it)
  function entry(state) {
    const s0 = S;
    if (state && state !== S) S = state;
    try { return build(); } finally { S = s0; }
  }

  // ── records, comparison ──

  function records(lives) {
    const L = (lives || read()).filter((e) => !e.cheated);
    const defs = [
      ['balance', (e) => e.bal || 0], ['dreams', (e) => (e.dreams && e.dreams.done ? e.dreams.done.length : 0)],
      ['friends', (e) => (e.n ? e.n.friends || 0 : 0)], ['pcs', (e) => (e.n ? e.n.pcs || 0 : 0)],
      ['title', (e) => (e.n && e.n.top ? TITLE_RANK[e.n.top] || 0 : 0)], ['worth', (e) => (e.n ? e.n.worth10 || 0 : 0)]
    ];
    const out = [];
    for (const [id, f] of defs) {
      let best = null;
      for (const e of L) if (!best || f(e) > f(best)) best = e;
      if (best) out.push({ id, value: f(best), life: best.id, name: best.name });
    }
    return out;
  }

  function compare(a, b) {
    const num = (e, f) => { try { return f(e) || 0; } catch (x) { return 0; } };
    const ids = [['bal', (e) => e.bal], ['worth10', (e) => e.n.worth10], ['stars', (e) => e.n.stars], ['dreams', (e) => e.dreams.done.length],
      ['pcs', (e) => e.n.pcs], ['friends', (e) => e.n.friends], ['kids', (e) => e.n.kids.length], ['kg', (e) => e.n.kg],
      ['talks', (e) => e.n.talks], ['achievements', (e) => e.achievements.length]];
    const numbers = ids.map(([id, f]) => { const x = num(a, f), y = num(b, f); return { id, a: x, b: y, d: y - x }; });
    const ha = (a.n && a.n.hours) || {}, hb = (b.n && b.n.hours) || {};
    const acts = Object.keys(Object.assign({}, ha, hb));
    const hours = acts.map((act) => ({ act, a: ha[act] || 0, b: hb[act] || 0, d: (hb[act] || 0) - (ha[act] || 0) }))
      .sort((x, y) => Math.abs(y.d) - Math.abs(x.d));
    return { wheels: [a.wheel, b.wheel], numbers, hours };
  }

  // ── the Memoir's book ──

  function memoir(e) {
    const chapters = CHAPTERS.map((c) => ({ n: c.n, from: +c.from.slice(0, 4), to: c.to ? +c.to.slice(0, 4) : null,
      goals: (e.goals || []).find((g) => g.n === c.n) || null, photos: [], lines: [] }));
    const chOf = (year, month) => {
      const ym = year + '-' + String(month || 9).padStart(2, '0');
      let n = 1;
      for (const c of CHAPTERS) if (ym >= c.from) n = c.n;
      return chapters[n - 1];
    };
    for (const [y, age, facts] of e.memoir || []) {
      const ch = chOf(y, 9);
      for (const f of facts) {
        const tx = Goals.factText([0, f[0], f[1] || {}]);
        ch.lines.push({ y, age, t: tx.t, p: tx.p });
      }
    }
    (e.album || []).forEach((a, i) => { const p = photo(e, i); chOf(p.year, 9).photos.push(p); });
    return {
      name: e.name, title: e.title, bal: e.bal, wheel: e.wheel, finished: e.finished, cheated: e.cheated, levels: e.levels,
      chapters: chapters.filter((c) => c.lines.length || c.photos.length || c.goals),
      pcs: (e.pcs || []).map((p) => ({ model: p[0], kind: p[1], built: !!p[2], year: p[3], parts: p[4] })),
      jobs: (e.jobs || []).map((j) => ({ title: j[0], company: j[1], kind: j[2], from: j[3], to: j[4] })),
      people: { partner: e.n.partner, partnerName: e.n.partnerName, kids: e.n.kids, friends: e.n.friends },
      dreams: e.dreams, achievements: e.achievements, numbers: e.n
    };
  }

  return { entry, add, list, get, remove, records, compare, memoir, photo, collected };
})();
