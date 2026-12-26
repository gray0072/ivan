'use strict';

// Kingdoms of Life — what travels to the cloud and how two devices' copies are joined (spec/cloud-save.md,
// docs/cloud-save.md). No network here: core/cloud.js reads the account's rows, hands each to `take` and sends what
// `dirty` lists. One row per item: PROGRESS ({ chapters, atlas, finale, gone }) and one per game ({ savedAt, g }, its
// checkpoints in a column of their own, sent only when they changed).
//   The base (kingdomsOfLife.cloud.base: { user, items: { id: { at, h, w, played } } }) remembers, for each item, the cloud's
// updated_at and what this device had when the two were last the same: so it is known which side changed since.
//   The merge: the progress is joined (the best stars, every atlas card, every deletion). A game is one side's as a whole:
//   - changed on one side only: that side's;
//   - changed on both: the copy that went further (`played`, the days lived, which never goes back), else the one saved last;
//     the other one, when at least a day was lived in it since the two parted, stays as a game of its own in the list:
//     nothing played is lost;
//   - deleted on a device: gone everywhere, unless it was played on after that.
//   The game open on the screen is never changed under the player: a further copy of it waits ('wait').
// Merging the same copy again changes nothing, and the merge never schedules an upload (Store.quietly). Works in Node
// (tools/cloud-check.js).

const PROGRESS_ID = 'progress';

const CloudSave = {
  // a short hash of a text (FNV-1a, 53 bits of two halves)
  hash(s) {
    let a = 0x811c9dc5, b = 0x1b873593;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995); }
    return (a >>> 0).toString(36) + (b >>> 0).toString(36);
  },
  // a text that does not depend on the order of the keys (Postgres's jsonb keeps its own order)
  canon(v) {
    if (Array.isArray(v)) return '[' + v.map((x) => this.canon(x === undefined ? null : x)).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => JSON.stringify(k) + ':' + this.canon(v[k])).join(',') + '}';
    return JSON.stringify(v);
  },

  // ── the base ──
  user: null,
  base() {
    const b = Store.getJSON(STORE_KEYS.cloudBase, null);
    return b && b.user === this.user && b.items ? b : { user: this.user, items: {} };
  },
  setBase(id, e) {
    const b = this.base();
    if (e) b.items[id] = e; else delete b.items[id];
    Store.setJSON(STORE_KEYS.cloudBase, b);
  },
  // is the row the one this device last read or wrote
  knows(id, at) { const e = this.base().items[id]; return !!e && e.at === at; },

  // ── this device's items ──
  ids() { return [PROGRESS_ID].concat(Games.index().list.map((m) => m.id)); },
  hashOf(id) { return this.hash(id === PROGRESS_ID ? this.canon(Progress.get()) : Games.raw(id) || ''); },
  weeksHash(id) { return id === PROGRESS_ID ? '' : this.hash(Store.get(Games.weeksKey(id)) || ''); },
  // the items that differ from what the cloud holds → [{ id, data, weeks?, h, w }]
  dirty() {
    const items = this.base().items, out = [];
    for (const id of this.ids()) {
      const e = items[id], h = this.hashOf(id), w = this.weeksHash(id);
      if (e && e.h === h && e.w === w) continue;
      if (id !== PROGRESS_ID && !Games.raw(id)) continue;
      const x = { id, h, w, data: id === PROGRESS_ID ? Progress.get() : { savedAt: Games.lineOf(id).savedAt, g: JSON.parse(Games.raw(id)) } };
      if (id !== PROGRESS_ID && (!e || e.w !== w)) x.weeks = Games.weeks(id);
      out.push(x);
    }
    return out;
  },
  // an item went up (`w`: with its checkpoints, else the old mark stays and they go later)
  sent(x, at) {
    const old = this.base().items[x.id], m = Games.lineOf(x.id);
    this.setBase(x.id, { at, h: x.h, w: x.id === PROGRESS_ID || x.weeks !== undefined ? x.w : old ? old.w : '', played: m ? m.played : 0 });
  },

  // ── a row of the cloud into this device ──
  // `open`: the id of the game on the screen (or null), `reload`: may it be replaced there now (nothing touched in it)
  // → 'same' | 'merged' | 'kept' (this device's goes up) | 'wait' | 'gone' (deleted: the row can go)
  take(row, open, reload) {
    return Store.quietly(() => row.item_id === PROGRESS_ID ? this.takeProgress(row) : this.takeGame(row, open, reload));
  },
  takeProgress(row) {
    const mine = Progress.get(), all = this.joinProgress(mine, row.data || {}), text = this.canon(all);
    const same = text === this.canon(row.data || {}), had = text === this.canon(mine);
    if (!had) Progress.put(all);
    this.setBase(PROGRESS_ID, { at: row.updated_at, h: same ? this.hashOf(PROGRESS_ID) : '', w: '', played: 0 });
    return same && had ? 'same' : had ? 'kept' : 'merged';
  },
  takeGame(row, open, reload) {
    const id = row.item_id, d = row.data || {}, g = d.g, at = row.updated_at, savedAt = d.savedAt || 0;
    if (this.isGone(id, savedAt)) return 'gone';
    if (!g || typeof g !== 'object' || !g.map || !Array.isArray(g.leaders)) return 'kept';
    const mine = Games.lineOf(id), e = this.base().items[id], played = g.played || 0;
    const takeIt = () => {
      if (id === open && !reload) return 'wait';
      if (!Games.put(id, g, savedAt, row.weeks)) throw new Error('no room');   // (tried again; the row stays unread)
      this.setBase(id, { at, h: this.hashOf(id), w: this.weeksHash(id), played });
      return 'merged';
    };
    if (!mine || !Games.raw(id)) return takeIt();
    if (this.canon(JSON.parse(Games.raw(id))) === this.canon(g)) {
      this.setBase(id, { at, h: this.hashOf(id), w: row.weeks && this.canon(row.weeks) === this.canon(Games.weeks(id)) ? this.weeksHash(id) : '', played });
      return 'same';
    }
    if (e && e.h === this.hashOf(id)) return takeIt();
    // both changed: the further one wins, the other one stays as a game of its own when a day was lived in it
    const theirs = played !== mine.played ? played > mine.played : savedAt > mine.savedAt;
    if (theirs) {
      if (id === open) return 'wait';
      if (e && mine.played > e.played) this.copyOf(id, Games.read(id), mine.savedAt, Games.weeks(id));
      return takeIt();
    }
    if (e && played > e.played) this.copyOf(id, g, savedAt, row.weeks);
    this.setBase(id, { at, h: '', w: '', played: e ? e.played : 0 });
    return 'kept';
  },
  // the other copy of a game under an id of its own (the same one on every device, so it is never made twice)
  copyOf(id, g, savedAt, weeks) {
    const nid = id.split('~')[0] + '~' + savedAt.toString(36);
    if (g && !Games.lineOf(nid) && !this.isGone(nid, savedAt)) Games.put(nid, JSON.parse(JSON.stringify(g)), savedAt, weeks);
  },
  isGone(id, savedAt) { const t = Progress.get().gone[id]; return !!t && savedAt <= t; },
  // the games deleted on another device leave this one (the open one once it is closed) → true when something went
  dropGone(open) {
    let any = false;
    Store.quietly(() => { for (const m of Games.index().list) if (m.id !== open && this.isGone(m.id, m.savedAt)) { Games.drop(m.id); this.setBase(m.id, null); any = true; } });
    return any;
  },

  // the progress of two devices: what only grows is joined; what is a last state (the kingdom that passed a chapter last,
  // its survivor) comes from the later pass (`at`); what this version does not know is kept
  joinProgress(a, b) {
    const later = (x, y) => (x.at || 0) !== (y.at || 0) ? (x.at || 0) > (y.at || 0) : this.canon(x) >= this.canon(y);
    const out = Object.assign({}, b, a);
    // (a key this version does not know, different on the two: the same pick on every device, or they would send it to and fro)
    for (const k in out) if (k in a && k in b && this.canon(a[k]) < this.canon(b[k])) out[k] = b[k];
    out.chapters = Object.assign({}, b.chapters);
    for (const n in a.chapters) {
      const x = a.chapters[n], y = out.chapters[n];
      if (!y) { out.chapters[n] = x; continue; }
      const c = later(x, y) ? Object.assign({}, y, x) : Object.assign({}, x, y);
      c.best = Object.assign({}, y.best);
      for (const d in x.best) c.best[d] = Math.max(x.best[d] || 0, c.best[d] || 0);
      c.passed = !!(x.passed || y.passed);
      for (const k of ['kingdoms', 'mols']) if (x[k] || y[k]) c[k] = [...new Set((x[k] || []).concat(y[k] || []))].sort();
      if (x.bed || y.bed) c.bed = true;
      out.chapters[n] = c;
    }
    out.atlas = Object.assign({}, b.atlas, a.atlas);
    if (a.finale || b.finale) out.finale = true;
    out.gone = Object.assign({}, b.gone);
    for (const id in a.gone) out.gone[id] = Math.max(a.gone[id], out.gone[id] || 0);
    return out;
  }
};
