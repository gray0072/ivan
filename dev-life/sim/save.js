'use strict';

// Dev Life — sim/save.js: the save (spec/saves.md): the two rotating slots (devLife.life.v1.a / .b) with a sequence
// number and a checksum, the birthday slot (.bday) the game falls back to, the state's version and its migrations,
// export and import, a full device (the quota: room made in this game's own keys only), the two-tab lock
// (devLife.lock), and *While away* (the life run on for the time away, the autopilot answering, and its summary).
// The sim saves nothing by itself: game.js calls Save.write() (every AUTOSAVE_SECONDS, after every decision, on the
// page being hidden) and Save.birthday() on the birthday; the bot and tools/save-check.js call them directly.
// Owner: session 1 · track A (core sim); hardened by session 5 · track B (saves hardened). Contract:
// spec/contracts.md › Saves and storage.
//
//   Save.write() → bool           the slot with the lower seq (or an empty / broken one) gets seq + 1; emits save
//                                 { slot: 'a' | 'b' } or saveFailed { why: 'quota' | 'blocked' | 'locked' }; a full
//                                 device first makes room (Save.squeeze), never touching another app's keys
//   Save.load() → state | null    the newest slot that is whole (parses, this game's, the sum matches, a life's shape),
//                                 else the birthday slot; migrated. Save.lastLoad = { slot: 'a' | 'b' | 'bday', seq,
//                                 savedAt (ms), v (the version it was saved in), fallback (the birthday slot) }
//   Save.birthday() → bool        the birthday slot (game.js after the birthday's step)
//   Save.valid(state) → bool      the shape of a life (the fields every screen reads)
//   Save.migrate(state) → state   Save.migrations[v](state) lifts v to v + 1, step by step; then the fields a newer
//                                 State.newLife has and the save lacks are filled in (Save.fill); unknown fields are
//                                 kept and written back (a save of a newer version on an older cached copy)
//   Save.export() → text          the export file: { game, v, exportedAt, sum, state, log: [years], codex, dictionary }
//   Save.import(text) → state | null   checked (the game, the sum when there is one, a life's shape) and migrated;
//                                 the file's log and collections wait in Save.imported until Save.adopt(state)
//   Save.adopt(state)             the imported life taken (game.js › continueLife): its past years under
//                                 devLife.life.v1.log, its Codex and Dictionary merged into the ones kept across lives
//   Save.squeeze(protect) → step | null   one step of making room on a full device: the birthday slot dropped, the
//                                 year log's older years made smaller, the oldest Gallery life's photos dropped
//   Save.sizes() → { state, keys: { key: chars }, all }   the size budget (spec/saves.md › Size), in characters
//   Save.sum(text) → 8 hex digits · Save.read(key) → envelope | null (checked) · Save.clear() (a new life)
//   Save.newest() → envelope | null   the newest whole rotating slot, as it is (the cloud's copy, sim/cloudsave.js)
//   Save.take(env) → bool         another device's envelope written as the running life (the older slot, seq + 1, its
//                                 savedAt kept, from: 'cloud'; Save.lastLoad.cloud is then true) · Save.mergeKept(mine,
//                                 theirs) the Codex's / the Dictionary's merge of an import, used by the cloud too
//
// The two-tab lock (devLife.lock = { tab, at }: game.js gives the tab's id in Save.tab and the time in ms):
//   Save.lockOther(now) → { tab, at } | null   another tab's heartbeat younger than LOCK_STALE_MS
//   Save.lockBeat(now) → bool     the heartbeat: false when another tab holds the lock (this one must stop saving)
//   Save.lockTake(now) · Save.lockRelease()   take it over ("Use here") · let it go (the page closing)
// While Save.tab is set and another live tab holds the lock, Save.write() writes nothing (saveFailed 'locked').
//
// While away (game.js decides when: the setting on, the time away at least WHILE_AWAY_MIN_SECONDS):
//   Save.awayHours(seconds, pace) → game hours   the time away at WHILE_AWAY_SPEED and the pace (GAME_PACES, 1 if
//                                 none), at most WHILE_AWAY_MAX_DAYS
//   Save.awayBegin(hours) → job · Save.awayStep(job, hours) → bool (done)   the life steps on, the Bus muted, every
//                                 card answered as the autopilot would (Autopilot.answer, else the card's `auto`,
//                                 else its `ignore`); a card that always pauses with no standing answer stops the run
//                                 and waits for the player; the birthday slot is written on a birthday passed
//   Save.awaySummary(job) → { hours, days, from, to, meters: { id: change }, worth, cards, feed: [entries], stopped }
//
// The envelope: { game: 'dev-life', v, seq, savedAt, sum, state }, sum = Rng.hash(JSON.stringify(state)) in hex.
//
// The versions (State.VERSION; one sample save of each in tools/saves/, loaded by tools/save-check.js):
//   v0 — the first skeleton's saves (session 1): no `v` (or 0), the desk's first ids 'dorm-desk' and 'wooden-chair',
//        fields the later sessions added missing;
//   v1 — the contract's state (spec/contracts.md › The state); the modules' ensure() add their own new fields.
// A new version: State.VERSION + 1, Save.migrations[old] written here, a sample saved by the old code into tools/saves.
//
// CONTRACT: new Bus events `saveSqueezed` { what: 'bday' | 'log' | 'gallery' } (room made on a full device: a banner)
// and saveFailed's why 'locked' (another tab holds the life); export's extra fields sum, codex, dictionary.

const Save = (() => {
  const SLOTS = [['a', KEYS.lifeA], ['b', KEYS.lifeB]];
  const has = (mod, fn) => !!mod && typeof mod[fn] === 'function';
  const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

  function sum(text) { return Rng.hash(text).toString(16).padStart(8, '0'); }

  function envelope(seq, text) {
    return '{"game":' + JSON.stringify(SAVE_GAME) + ',"v":' + (S.v || 0) + ',"seq":' + seq + ',"savedAt":' + Date.now() +
      ',"sum":"' + sum(text) + '","state":' + text + '}';
  }

  // ── the shape of a life: what every screen reads (a slot can parse, match its sum and still not be one) ──

  function valid(s) {
    if (!obj(s)) return false;
    if (typeof s.hour !== 'number' || !isFinite(s.hour) || s.hour < 0) return false;
    if (!obj(s.hero) || typeof s.hero.name !== 'string' || !obj(s.hero.born)) return false;
    if (!obj(s.meters) || !obj(s.money) || typeof s.money.cash !== 'number') return false;
    if (!obj(s.routine) || !obj(s.routine.plans) || !obj(s.events) || !obj(s.skills)) return false;
    return true;
  }

  // a slot's envelope when it is whole (parses, is this game's, the sum matches, a life inside), else null
  function read(key) {
    const text = Store.get(key);
    if (!text) return null;
    let env;
    try { env = JSON.parse(text); } catch (e) { return null; }
    if (!env || env.game !== SAVE_GAME || !obj(env.state)) return null;
    if (env.sum !== sum(JSON.stringify(env.state))) return null;
    if (!valid(env.state)) return null;
    return env;
  }

  // ── versions ──

  const migrations = {
    // v0 → v1: the skeleton's desk ids renamed (spec/computer.md's desk list); its missing fields come from fill()
    0(s) {
      const items = s.desk && s.desk.items;
      if (items) {
        if (items.desk === 'dorm-desk') items.desk = 'small-desk';
        if (items.chair === 'wooden-chair') items.chair = 'stool';
      }
      s.v = 1;
      return s;
    }
  };

  // the fields `template` has and `s` lacks, filled in place (plain objects only: an array or a value is the life's)
  function fill(s, template) {
    for (const k of Object.keys(template)) {
      if (!(k in s) || s[k] === undefined) s[k] = JSON.parse(JSON.stringify(template[k]));
      else if (obj(s[k]) && obj(template[k])) fill(s[k], template[k]);
    }
    return s;
  }

  function migrate(state) {
    let s = state;
    if (!obj(s)) return s;
    if (typeof s.v !== 'number') s.v = 0;
    const from = s.v;
    while (s.v < State.VERSION) {
      const fn = migrations[s.v];
      if (!fn) break;
      s = fn(s);
    }
    // an older save: what a new life has now and the save lacks (the hero's own values stay)
    if (from < State.VERSION && valid(s)) {
      fill(s, State.newLife({ seed: s.seed, name: s.hero.name, born: s.hero.born, look: s.hero.look, difficulty: s.difficulty,
        background: s.uni && s.uni.background, start: s.start }));
    }
    return s;
  }

  // ── a full device: room is made only in this game's own keys, the life's slots never touched ──

  // the year log's older years made smaller: a month a quarter, then no months (the newest SAVE_LOG_KEEP_YEARS stay)
  function compactLog() {
    let box;
    try { box = JSON.parse(Store.get(KEYS.log)); } catch (e) { return false; }
    if (!box || !Array.isArray(box.years) || box.sum !== sum(JSON.stringify(box.years))) return false;
    const old = box.years.slice(0, Math.max(0, box.years.length - SAVE_LOG_KEEP_YEARS))
      .filter((y) => obj(y) && Array.isArray(y.months) && y.months.length);
    if (!old.length) return false;
    const thin = old.filter((y) => !y.compact);
    if (thin.length) {
      for (const y of thin) { y.months = y.months.filter((m, i) => i % 3 === 2 || i === y.months.length - 1); y.compact = 1; }
    } else {
      for (const y of old) { y.months = []; y.compact = 2; }
    }
    box.sum = sum(JSON.stringify(box.years));
    return Store.set(KEYS.log, JSON.stringify(box));
  }

  // the oldest Gallery life's photos dropped (the album is redrawn from facts; the life, its Memoir and numbers stay).
  // Only a Gallery whose sum is the hash of its lives (as the log's) is changed: one it cannot check is left alone.
  function dropGalleryPhotos() {
    let box;
    try { box = JSON.parse(Store.get(KEYS.gallery)); } catch (e) { return false; }
    if (!box || !Array.isArray(box.lives) || box.sum !== sum(JSON.stringify(box.lives))) return false;
    const life = box.lives.find((l) => obj(l) && Array.isArray(l.album) && l.album.length);
    if (!life) return false;
    life.albumDropped = (life.albumDropped || 0) + life.album.length;
    life.album = [];
    box.sum = sum(JSON.stringify(box.lives));
    return Store.set(KEYS.gallery, JSON.stringify(box));
  }

  // one step of making room; `protect` is the key being written (the birthday slot is not dropped to write itself)
  function squeeze(protect) {
    if (protect !== KEYS.bday && Store.get(KEYS.bday)) { Store.remove(KEYS.bday); return 'bday'; }
    if (compactLog()) return 'log';
    if (dropGalleryPhotos()) return 'gallery';
    return null;
  }

  function put(key, value) {
    if (Store.set(key, value)) return true;
    // the birthday slot is a spare: it never costs the log or the Gallery
    if (Store.lastError !== 'quota' || key === KEYS.bday) return false;
    for (let i = 0; i < SAVE_SQUEEZE_STEPS; i++) {
      const what = squeeze(key);
      if (!what) break;
      Bus.emit('saveSqueezed', { what });
      if (Store.set(key, value)) return true;
      if (Store.lastError !== 'quota') return false;
    }
    Store.lastError = 'quota';
    return false;
  }

  // ── the two-tab lock ──

  function lockRead() {
    const l = Store.json(KEYS.lock, null);
    return obj(l) && typeof l.at === 'number' ? l : null;
  }
  function lockOther(now) {
    const l = lockRead();
    return l && l.tab !== api.tab && now - l.at < LOCK_STALE_MS ? l : null;
  }
  function lockTake(now) { if (api.tab) Store.setJson(KEYS.lock, { tab: api.tab, at: now }); }
  function lockBeat(now) {
    if (lockOther(now)) return false;
    lockTake(now);
    return true;
  }
  function lockRelease() {
    const l = lockRead();
    if (l && l.tab === api.tab) Store.remove(KEYS.lock);
  }

  // ── the slots ──

  function write() {
    if (!S) return false;
    if (api.tab && lockOther(Date.now())) { Bus.emit('saveFailed', { why: 'locked' }); return false; }
    const envs = SLOTS.map((s) => read(s[1]));
    const seqs = envs.map((e) => (e && typeof e.seq === 'number' ? e.seq : -1));
    const i = seqs[0] <= seqs[1] ? 0 : 1;
    const seq = Math.max(seqs[0], seqs[1]) + 1;
    const ok = put(SLOTS[i][1], envelope(seq, JSON.stringify(S)));
    if (ok) Bus.emit('save', { slot: SLOTS[i][0] });
    else Bus.emit('saveFailed', { why: Store.lastError || 'blocked' });
    return ok;
  }

  function birthday() {
    if (!S || (api.tab && lockOther(Date.now()))) return false;
    const ok = put(KEYS.bday, envelope(0, JSON.stringify(S)));
    if (ok) Bus.emit('save', { slot: 'bday' });
    return ok;
  }

  // the newest whole rotating slot's envelope (no migration, no birthday slot): the life the cloud gets (sim/cloudsave.js)
  function newest() {
    let best = null;
    for (const s of SLOTS) { const e = read(s[1]); if (e && (!best || (e.seq || 0) > (best.seq || 0))) best = e; }
    return best;
  }

  // another device's envelope taken as the running life (a cloud merge): written into the older slot with the next
  // seq, its own savedAt kept and marked from: 'cloud' (Welcome back says so); refused while another tab lives it
  function take(env) {
    if (!env || !obj(env.state) || (api.tab && lockOther(Date.now()))) return false;
    const envs = SLOTS.map((s) => read(s[1]));
    const seqs = envs.map((e) => (e && typeof e.seq === 'number' ? e.seq : -1));
    const i = seqs[0] <= seqs[1] ? 0 : 1;
    const text = JSON.stringify(env.state);
    const v = typeof env.state.v === 'number' ? env.state.v : 0;
    const at = typeof env.savedAt === 'number' ? env.savedAt : Date.now();
    return put(SLOTS[i][1], '{"game":' + JSON.stringify(SAVE_GAME) + ',"v":' + v + ',"seq":' + (Math.max(seqs[0], seqs[1]) + 1) +
      ',"savedAt":' + at + ',"from":"cloud","sum":"' + sum(text) + '","state":' + text + '}');
  }

  function load() {
    const found = [];
    for (const s of SLOTS) { const e = read(s[1]); if (e) found.push([s[0], e]); }
    found.sort((x, y) => (y[1].seq || 0) - (x[1].seq || 0));
    const b = read(KEYS.bday);
    if (b) found.push(['bday', b]);
    for (const [slot, e] of found) {
      const v = typeof e.state.v === 'number' ? e.state.v : 0;
      let s = null;
      try { s = migrate(e.state); } catch (err) { s = null; }
      if (!valid(s)) continue;
      api.lastLoad = { slot, seq: e.seq, savedAt: typeof e.savedAt === 'number' ? e.savedAt : null, v, fallback: slot === 'bday',
        cloud: e.from === 'cloud' };
      return s;
    }
    api.lastLoad = null;
    return null;
  }

  // ── export and import ──

  function exportText() {
    const text = JSON.stringify(S);
    return '{"game":' + JSON.stringify(SAVE_GAME) + ',"v":' + (S.v || 0) + ',"exportedAt":' + Date.now() + ',"sum":"' + sum(text) +
      '","state":' + text + ',"log":' + JSON.stringify(YearLog.past()) +
      ',"codex":' + JSON.stringify(Store.json(KEYS.codex, null)) + ',"dictionary":' + JSON.stringify(Store.json(KEYS.dictionary, null)) + '}';
  }

  function importText(text) {
    api.imported = null;
    let o;
    try { o = JSON.parse(text); } catch (e) { return null; }
    if (!obj(o) || o.game !== SAVE_GAME || !obj(o.state)) return null;
    if (typeof o.sum === 'string' && o.sum !== sum(JSON.stringify(o.state))) return null;
    if (!valid(o.state)) return null;
    let s;
    try { s = migrate(o.state); } catch (e) { return null; }
    if (!valid(s)) return null;
    const log = Array.isArray(o.log) ? o.log.filter(obj) : [];
    api.imported = { state: s, log, codex: obj(o.codex) ? o.codex : null, dictionary: obj(o.dictionary) ? o.dictionary : null };
    return s;
  }

  // a collection kept across lives, merged: arrays joined without repeats, a map keeps the value it already had
  function merge(mine, theirs) {
    if (!obj(theirs)) return mine;
    const out = obj(mine) ? mine : {};
    for (const k of Object.keys(theirs)) {
      const a = out[k], b = theirs[k];
      if (Array.isArray(b)) out[k] = Array.from(new Set((Array.isArray(a) ? a : []).concat(b)));
      else if (obj(b)) { const m = obj(a) ? a : {}; for (const x of Object.keys(b)) if (!(x in m)) m[x] = b[x]; out[k] = m; }
      else if (a === undefined) out[k] = b;
    }
    return out;
  }

  function adopt(state) {
    const imp = api.imported;
    if (!imp || imp.state !== state) return false;
    api.imported = null;
    const years = imp.log.slice().sort((a, b) => (a.from || 0) - (b.from || 0));
    Store.setJson(KEYS.log, { v: 1, sum: sum(JSON.stringify(years)), years });
    if (imp.codex) Store.setJson(KEYS.codex, merge(Store.json(KEYS.codex, null), imp.codex));
    if (imp.dictionary) Store.setJson(KEYS.dictionary, merge(Store.json(KEYS.dictionary, null), imp.dictionary));
    return true;
  }

  // ── While away ──

  function awayHours(seconds, pace) {
    const perHour = DAY_SECONDS[WHILE_AWAY_SPEED] / (pace > 0 ? pace : 1) / 24;
    return Math.max(0, Math.min(WHILE_AWAY_MAX_DAYS * 24, Math.floor(seconds / perHour)));
  }

  // the answer the autopilot gives while the player is away; null: a real decision waits for the player
  function awayAnswer(inst) {
    const c = Events.card(inst.id);
    if (!c) return '';
    const ok = (ch) => ch && (!ch.needs || Events.test(ch.needs));
    const list = c.choices || [];
    const id = has(Autopilot, 'answer') ? Autopilot.answer(inst) : null;
    if (id) return id;
    if ((c.pause || 'important') === 'always') return null;
    const a = list.find((ch) => ch.auto && ok(ch));
    if (a) return a.id;
    if (c.ignore && ok(list.find((ch) => ch.id === c.ignore))) return c.ignore;
    const l = list.filter(ok);
    return l.length ? l[l.length - 1].id : null;
  }

  function awayBegin(hours) {
    const m = {};
    for (const id of Object.keys(S.meters)) m[id] = S.meters[id];
    const feed = S.events.feed;
    return { left: Math.max(0, hours | 0), done: 0, from: S.hour, age: State.age(S.hour - 1), meters: m, worth: Money.worth(),
      feed: feed.length ? feed[feed.length - 1] : null, cards: 0, stopped: null };
  }

  function awayStep(job, hours) {
    if (job.stopped || job.left <= 0) return true;
    let n = Math.max(1, hours | 0);
    Bus.mute(true);
    try {
      while (n > 0 && job.left > 0) {
        const open = S.events.open;
        if (open) {
          const id = awayAnswer(open);
          if (!id || !Events.choose(open.iid, id, true)) { job.stopped = open.id; break; }
          job.cards++;
          continue;
        }
        const d = Clock.advance(1);
        if (!d) continue;
        job.left -= d;
        job.done += d;
        n -= d;
        const age = State.age(S.hour - 1);   // the age of the hour just stepped: its birthday has run
        if (age !== job.age) { job.age = age; birthday(); }
      }
    } finally { Bus.mute(false); }
    S.frac = 0;
    return !!job.stopped || job.left <= 0;
  }

  function awaySummary(job) {
    const meters = {};
    for (const id of Object.keys(job.meters)) {
      const a = job.meters[id], b = S.meters[id];
      if (typeof a === 'number' && typeof b === 'number' && Math.abs(b - a) >= WHILE_AWAY_METER_MIN) meters[id] = Math.round(b - a);
    }
    const feed = S.events.feed;
    const i = job.feed ? feed.indexOf(job.feed) : -1;
    const fresh = i >= 0 ? feed.slice(i + 1) : feed.filter((f) => f.h >= job.from);
    return { hours: job.done, days: Math.round(job.done / 24), from: job.from, to: S.hour, meters, worth: Money.worth() - job.worth,
      cards: job.cards, feed: fresh, stopped: job.stopped };
  }

  // ── sizes ──

  function sizes() {
    const keys = {};
    let all = 0;
    for (const k of Store.keys()) { const n = k.length + (Store.get(k) || '').length; keys[k] = n; all += n; }
    return { state: S ? JSON.stringify(S).length : 0, keys, all };
  }

  const api = {
    migrations,
    lastLoad: null,
    imported: null,
    tab: null,
    sum,
    read,
    valid,
    write,
    birthday,
    load,
    migrate,
    fill,
    export: exportText,
    import: importText,
    adopt,
    mergeKept: merge,
    newest,
    take,
    squeeze,
    sizes,
    lockOther,
    lockBeat,
    lockTake,
    lockRelease,
    awayHours,
    awayBegin,
    awayStep,
    awaySummary,
    clear() { for (const s of SLOTS) Store.remove(s[1]); Store.remove(KEYS.bday); }
  };
  return api;
})();
