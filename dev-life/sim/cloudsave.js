'use strict';

// Dev Life — sim/cloudsave.js: what travels to the cloud and how another device's copy is merged in (spec/cloud-save.md,
// docs/cloud-save.md). No network here and no DOM: core/cloud.js reads and writes the row, this file turns it into the
// keys of core/storage.js and back, so it also runs in Node (tools/cloud-check.js).
//
// The row of devlife_saves has a column per part, each sent only when it changed (core/cloud.js compares the hashes):
//   life     the running life: the newest whole rotating slot's envelope { game, v, savedAt, sum, state } (Save.newest)
//   log      its past years: the devLife.life.v1.log box { v, sum, years } as it is stored
//   gallery  the Life Gallery box { v, sum, lives, gone } (Gallery.box)
//   kept     what is kept across lives: { codex, dictionary } and whatever a newer version added there
// The settings, the difficulty, the sound, the language, the lock and the birthday slot stay this device's.
//
// The merge (CloudSave.merge(row) → { life, log, gallery, kept }: which parts changed here) folds the row into this
// device and never replaces what only grows: the Codex and the Dictionary are joined (Save.mergeKept), the Gallery takes
// the lives of both but those deleted on either side (Gallery.merge). The running life is a current state, so one copy
// wins whole, with its past years:
//   - the same life (the same startedAt, seed and name): the copy further on in the life (the larger S.hour — the time of
//     a life only goes forward), at the same hour the copy saved last (savedAt);
//   - two different lives: the one started later (startedAt — starting a new life or importing one is explicit, so an old
//     life left on another device never comes back over it), at a tie the copy saved last.
// A remote life that wins is written into the older slot with its own savedAt (Save.take): merging the same row again
// changes nothing. Another life taking over drops this device's birthday slot (it was the old life's) and takes the
// row's log. What this version does not know (a part of `kept`, a field of the Gallery box, a newer state's fields) is
// kept as it came and sent back; the columns this version does not know are never written. Writes are quiet
// (Store.quietly): a merge never schedules another upload by itself.
//
//   CloudSave.COLUMNS                 ['life', 'log', 'gallery', 'kept']
//   CloudSave.snapshot() → { life, log, gallery, kept }   this device's copy
//   CloudSave.hashes(copy) → { column: text }             what tells a changed part (life: its sum and savedAt)
//   CloudSave.merge(row) → { life, log, gallery, kept }   true for each part that changed here
//   CloudSave.remoteWins(local, remote) → bool            the rule above, on two envelopes
//   CloudSave.reset()                                     forget what a previous account's copy carried (signing out)

const CloudSave = (() => {
  const COLUMNS = ['life', 'log', 'gallery', 'kept'];
  const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  let unknownKept = {};      // parts of the cloud's `kept` this version does not know: sent back as they came

  const sumOf = (v) => Rng.hash(JSON.stringify(v)).toString(16).padStart(8, '0');

  function snapshot() {
    const env = Save.newest();
    return {
      life: env ? { game: env.game, v: env.v, savedAt: env.savedAt, sum: env.sum, state: env.state } : null,
      log: Store.json(KEYS.log, null),
      gallery: Gallery.box(),
      kept: Object.assign({}, unknownKept, { codex: Store.json(KEYS.codex, null), dictionary: Store.json(KEYS.dictionary, null) })
    };
  }

  function hashes(copy) {
    const c = copy || {};
    const out = {};
    for (const k of COLUMNS) {
      const v = c[k];
      if (v === null || v === undefined) out[k] = '';
      else if (k === 'life') out[k] = (v.sum || '') + ':' + (v.savedAt || 0);
      else out[k] = sumOf(v) + ':' + JSON.stringify(v).length;
    }
    return out;
  }

  // a life the game can play: this game's, its sum right, a life's shape
  function validLife(e) {
    if (!obj(e) || e.game !== SAVE_GAME || !obj(e.state)) return null;
    if (e.sum !== Save.sum(JSON.stringify(e.state)) || !Save.valid(e.state)) return null;
    return e;
  }
  function validLog(b) { return obj(b) && Array.isArray(b.years) && b.sum === sumOf(b.years) ? b : null; }

  function sameLife(a, b) {
    return (a.startedAt || 0) === (b.startedAt || 0) && a.seed === b.seed && !!a.hero && !!b.hero && a.hero.name === b.hero.name;
  }

  function remoteWins(local, remote) {
    if (!remote) return false;
    if (!local) return true;
    if (local.sum === remote.sum) return false;
    const a = local.state, b = remote.state;
    if (sameLife(a, b)) {
      if ((b.hour || 0) !== (a.hour || 0)) return (b.hour || 0) > (a.hour || 0);
    } else if ((a.startedAt || 0) !== (b.startedAt || 0)) {
      return (b.startedAt || 0) > (a.startedAt || 0);
    }
    return (remote.savedAt || 0) > (local.savedAt || 0);
  }

  function merge(row) {
    const res = { life: false, log: false, gallery: false, kept: false };
    if (!obj(row)) return res;
    Store.quietly(() => {
      // what is kept across lives: joined
      const rk = obj(row.kept) ? row.kept : null;
      if (rk) {
        unknownKept = {};
        for (const k of Object.keys(rk)) if (k !== 'codex' && k !== 'dictionary') unknownKept[k] = rk[k];
        for (const [key, name] of [[KEYS.codex, 'codex'], [KEYS.dictionary, 'dictionary']]) {
          if (!obj(rk[name])) continue;
          const before = Store.get(key);
          let mine = null;
          try { mine = JSON.parse(before); } catch (e) { mine = null; }
          const out = Save.mergeKept(obj(mine) ? mine : null, rk[name]);
          if (JSON.stringify(out) !== before && Store.setJson(key, out)) res.kept = true;
        }
      }
      // the Life Gallery: the lives of both, the deleted ones of both left out
      if (obj(row.gallery) && Gallery.merge(row.gallery)) res.gallery = true;
      // the running life: one copy wins whole, with its past years
      const remote = validLife(row.life), local = Save.newest();
      if (remote && remoteWins(local, remote)) {
        const other = !local || !sameLife(local.state, remote.state);
        if (Save.take(remote)) {
          res.life = true;
          const rlog = validLog(row.log);
          if (other) {
            Store.remove(KEYS.bday);
            if (rlog) Store.setJson(KEYS.log, rlog); else YearLog.clear();
            res.log = true;
          } else if (rlog && rlog.years.length >= YearLog.past().length && JSON.stringify(rlog) !== Store.get(KEYS.log)) {
            Store.setJson(KEYS.log, rlog);
            res.log = true;
          }
        }
      }
    });
    return res;
  }

  return { COLUMNS, snapshot, hashes, merge, remoteWins, reset() { unknownKept = {}; } };
})();
