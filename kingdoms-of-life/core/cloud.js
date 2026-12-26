'use strict';

// Kingdoms of Life — the cloud copy of the saved games and the progress (optional; spec/cloud-save.md, docs/cloud-save.md):
// a Google sign-in through Supabase Auth and the kingdomsoflife_saves table (supabase/schema.sql: a row per item, the
// progress and each game). Started from dev-life/core/cloud.js; what is merged and how is in sim/cloudsave.js. Used by
// game.js (Cloud.init and its hooks) and ui/account.js (the start screen's account button and its window).
//
// A sync reads which rows changed since this device last read or wrote them (updated_at), merges those in, then sends the
// items that changed here: nothing goes over a copy this device has not seen. The games not on the screen and the progress
// may be merged at any moment; the open game is replaced only while nothing was touched in it since the last sync and no
// window or battle is on, else its further copy waits for the start screen (`waiting`, and one toast from game.js). A sync
// runs on the sign-in, at start, on every return to the foreground or the network, 10 s after the last change and at once
// when the page goes to the background (keepalive: the game itself, its checkpoints follow later). Without signing in
// nothing changes and no network call is made; without lib/supabase.min.js or from file:// the game shows no cloud.
//
//   Cloud.init() · Cloud.status · Cloud.email · Cloud.notice · Cloud.signIn() · Cloud.signOut() · Cloud.retry() ·
//   Cloud.playLocal() · Cloud.syncNow() · Cloud.idleNow() (the open game was closed: what waited goes now)
//   hooks set by game.js: Cloud.openId() (the game on the screen or null), Cloud.canReload() (it may be replaced now),
//   Cloud.onMerged({ ids, open }) (something came from the cloud; `open`: the game on the screen was replaced),
//   Cloud.onWaiting(id) (a further copy of the open game waits), Cloud.onChange() (something to show changed)

// The project's URL and its publishable key are not secrets (the table's row-level security guards the rows); the
// project is the one world-aviation, lift-logic, arlanda-rising, dev-life and the swedish app use.
const CLOUD_URL = 'https://achcmqqooszwfwyfndbd.supabase.co';
const CLOUD_KEY = 'sb_publishable_X7gyM9_VkV1Zhw6af8zN2w_flfVmLUN';
const CLOUD_TABLE = 'kingdomsoflife_saves';
const CLOUD_PUSH_MS = 10000;        // changes are sent this long after the last one
const CLOUD_REQUEST_MS = 10000;     // a request that has not answered by then is given up
const CLOUD_SYNC_MS = 25000;        // ... and a whole sync (the session, the reads, the writes)
const CLOUD_RETRY_MS = 30000;       // a failed sync is tried again this often while the page is in view
const CLOUD_TICK_MS = 5000;         // how often that is looked at
const CLOUD_KEEPALIVE_MAX = 60000;  // characters of a body that can still leave with the page (keepalive: 64 KB)

// every request of the library: given up after CLOUD_REQUEST_MS, and kept alive past the page going to the
// background when its body is small enough
function cloudFetch(url, opts) {
  const o = Object.assign({}, opts);
  let timer = null;
  if (typeof AbortController !== 'undefined') {
    const ctl = new AbortController(), outer = o.signal;
    if (outer) { if (outer.aborted) ctl.abort(); else outer.addEventListener('abort', () => ctl.abort()); }
    o.signal = ctl.signal;
    timer = setTimeout(() => ctl.abort(), CLOUD_REQUEST_MS);
  }
  if (document.hidden && (!o.body || (typeof o.body === 'string' && o.body.length < CLOUD_KEEPALIVE_MAX))) o.keepalive = true;
  return fetch(url, o).finally(() => clearTimeout(timer));
}
// a promise that gives up after `ms` (whatever hangs outside a request, e.g. the library's own lock)
function cloudLimit(p, ms) {
  let timer = null;
  return Promise.race([p, new Promise((_, no) => { timer = setTimeout(() => no(new Error('timeout')), ms); })])
    .finally(() => clearTimeout(timer));
}

const Cloud = {
  available: false,
  client: null,
  seen: false,         // the client has told whether it holds a session
  userId: null,        // the signed-in account (also while its session cannot be refreshed offline), or null
  email: '',
  sync: 'idle',        // how the last sync went: 'syncing' | 'synced' | 'error' | 'idle'
  loaded: false,       // the account's copy has been read and merged in this session
  failed: false,       // the last sync failed (a retry running keeps a failed load on screen)
  playOn: false,       // the player chose to play with this device's progress after a failed load (this session)
  notice: '',          // a sign-in that could not go or did not finish: 'offline' | 'signInFailed'
  back: false,         // this page is Google's answer to a sign-in
  busy: false,
  again: false,
  waiting: false,      // a further copy of the open game waits until it is closed
  told: null,          // the game whose waiting copy was said already
  timer: null,
  lastTry: 0,
  openId: () => null,        // game.js: the game on the screen
  canReload: () => false,    // game.js: it may be replaced now
  onMerged: null,
  onWaiting: null,
  onChange: null,

  init() {
    if (typeof supabase === 'undefined' || !/^https?:$/.test(location.protocol)) return;
    this.available = true;
    const acct = Store.getJSON(STORE_KEYS.cloud, null);
    if (acct) this.email = acct.email || '';
    // signed in on this device: the session is kept (it may be out of date and the network away: the account stays
    // signed in and syncs once it can)
    if (acct && acct.user && Store.get(STORE_KEYS.auth)) this.userId = acct.user;
    const q = new URLSearchParams(location.search), asked = !!Store.get(STORE_KEYS.auth + '-code-verifier');
    this.back = q.has('code') && asked;
    // Google's page was cancelled or refused (?error=…): say so, and the address without it
    if (q.has('error') && asked) {
      this.notice = 'signInFailed';
      Store.remove(STORE_KEYS.auth + '-code-verifier');
      history.replaceState(null, '', location.pathname);
    }
    if (acct || this.back || Store.get(STORE_KEYS.auth)) this.start();
    Store.onWrite = () => this.schedule();
    // back in the foreground: the other devices' games come in; going away: what waits is sent
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { if (this.timer) this.syncNow(); }
      else this.syncNow();
    });
    window.addEventListener('online', () => { if (this.notice === 'offline') { this.notice = ''; this.changed(); } this.syncNow(); });
    setInterval(() => {
      if (this.sync === 'error' && !document.hidden && Date.now() - this.lastTry >= CLOUD_RETRY_MS) this.syncNow();
    }, CLOUD_TICK_MS);
    if (this.userId) this.syncNow();
    this.changed();
  },
  start() {
    if (this.client) return this.client;
    // the session under the game's own key, never the library's default sb-<project>-auth-token (shared by the whole
    // origin); Google's answer (?code=…) is swapped for the session and stripped from the address by the library
    this.client = supabase.createClient(CLOUD_URL, CLOUD_KEY, {
      auth: { flowType: 'pkce', storageKey: STORE_KEYS.auth, detectSessionInUrl: true },
      global: { fetch: cloudFetch }
    });
    // fired at once with the stored session, then on every change; never call the library back from inside it
    this.client.auth.onAuthStateChange((event, session) => setTimeout(() => this.authChanged(session, event), 0));
    return this.client;
  },
  authChanged(session, event) {
    const first = !this.seen;
    this.seen = true;
    const uid = session && session.user ? session.user.id : null;
    if (uid && uid !== this.userId) {
      this.userId = uid;
      this.email = session.user.email || '';
      this.forget();
      this.notice = '';
      Store.setJSON(STORE_KEYS.cloud, { user: uid, email: this.email });
      this.syncNow();
    } else if (uid) {
      if (session.user.email) this.email = session.user.email;
      // the session is back (refreshed once the network returned): the sync that could not run now runs
      if ((event === 'TOKEN_REFRESHED' || event === 'SIGNED_IN') && !this.loaded && !this.busy) this.syncNow();
    } else if (this.userId && !Store.get(STORE_KEYS.auth)) {
      // the session is gone for good (signed out, or refused by the server): sign in again
      this.userId = null;
      this.sync = 'idle';
      this.forget();
    }
    if (first && this.back && !uid && !this.userId) this.notice = 'signInFailed';
    this.changed();
  },
  // what this session knew of an account's copy
  forget() {
    this.loaded = false;
    this.failed = false;
    this.waiting = false;
    this.told = null;
  },
  ready() { return !!(this.client && this.userId); },
  // what to show: 'unavailable', 'off' (never signed in here), 'signedOut' (the session is gone: sign in again),
  // 'loadFailed' (the copy could not be read yet: Try again or play on), 'local' (playing on with this device's progress,
  // merged once the cloud answers), else how the sync goes
  get status() {
    if (!this.available) return 'unavailable';
    if (!this.userId) {
      if (this.client && !this.seen) return 'syncing';
      return Store.getJSON(STORE_KEYS.cloud, null) ? 'signedOut' : 'off';
    }
    if (!this.loaded && (this.sync === 'error' || (this.sync === 'syncing' && this.failed))) return this.playOn ? 'local' : 'loadFailed';
    return this.sync === 'idle' ? 'syncing' : this.sync;
  },
  changed() { if (this.onChange) this.onChange(); },

  // ---------- signing in and out ----------
  signIn() {
    if (!this.available) return;
    // Google's page cannot open without a network: say so instead of a browser error page
    if (navigator.onLine === false) { this.notice = 'offline'; this.changed(); return; }
    this.notice = '';
    this.start().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } })
      .then((r) => { if (r && r.error) { this.notice = 'signInFailed'; this.changed(); } }, () => { this.notice = 'signInFailed'; this.changed(); });
  },
  // the games stay on this device; the last changes are merged with the account's copy and sent first
  signOut() {
    if (!this.client) return;
    const c = this.client, uid = this.userId;
    const last = uid ? cloudLimit(this.round(uid, true), CLOUD_SYNC_MS) : Promise.resolve();
    clearTimeout(this.timer); this.timer = null;
    last.catch(() => {}).then(() => c.auth.signOut({ scope: 'local' })).catch(() => {}).then(() => {
      // (offline the library may keep the session: it is this device's no more)
      if (!this.userId) Store.remove(STORE_KEYS.auth);
    });
    Store.remove(STORE_KEYS.cloud);
    this.userId = null;
    this.email = '';
    this.sync = 'idle';
    this.playOn = false;
    this.forget();
    this.changed();
  },
  // the choice on the account row when the account's copy could not be read
  retry() { this.playOn = false; this.syncNow(); },
  playLocal() { this.playOn = true; this.changed(); },

  // ---------- syncing ----------
  // a change: sent CLOUD_PUSH_MS after the last one
  schedule() {
    if (!this.ready()) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.syncNow(), CLOUD_PUSH_MS);
  },
  idleNow() { this.told = null; if (this.waiting || (this.ready() && !this.loaded && this.sync !== 'syncing')) this.syncNow(); },
  syncNow() {
    if (!this.ready()) return;
    clearTimeout(this.timer); this.timer = null;
    if (this.busy) { this.again = true; return; }
    this.busy = true;
    this.lastTry = Date.now();
    this.sync = 'syncing';
    this.changed();
    const uid = this.userId;
    cloudLimit(this.round(uid, false), CLOUD_SYNC_MS).then(() => {
      if (uid === this.userId) { this.sync = 'synced'; this.failed = false; }
    }, (err) => {
      if (uid === this.userId) { this.sync = 'error'; this.failed = true; }
      if (typeof console !== 'undefined' && err && err.message !== 'no session') console.warn('Cloud sync failed', err);
    }).then(() => {
      this.busy = false;
      this.changed();
      if (this.again) { this.again = false; this.syncNow(); }
    });
  },

  // one sync: the rows' stamps, the changed ones read and merged, this device's changed items sent. `leaving`: the last one
  // before signing out
  round(uid, leaving) {
    const c = this.client;
    const cur = () => leaving || uid === this.userId;
    const got = [];
    let replaced = false, waits = null;
    CloudSave.user = uid;
    return c.auth.getSession().then((r) => {
      const s = r && r.data && r.data.session;
      if (!s || !s.user || s.user.id !== uid) throw new Error('no session');
      // (the library's own retries of a read off: a failure shows at once, and the sync is tried again by itself)
      return c.from(CLOUD_TABLE).select('item_id, updated_at').eq('user_id', uid).retry(false);
    }).then((r) => {
      if (r.error) throw r.error;
      const ids = (r.data || []).filter((x) => !CloudSave.knows(x.item_id, x.updated_at) || (x.item_id !== PROGRESS_ID && !Games.raw(x.item_id))).map((x) => x.item_id);
      if (!ids.length) return [];
      return c.from(CLOUD_TABLE).select('item_id, data, weeks, updated_at').eq('user_id', uid).in('item_id', ids).retry(false).then((r2) => { if (r2.error) throw r2.error; return r2.data || []; });
    }).then((rows) => {
      if (!cur()) throw new Error('signed out meanwhile');
      // the progress first: it holds the deletions
      rows.sort((a, b) => (b.item_id === PROGRESS_ID) - (a.item_id === PROGRESS_ID));
      const open = this.openId(), del = [];
      // what the open game changed since its last save counts too
      if (open && rows.some((x) => x.item_id === open)) Store.quietly(() => Save.save());
      for (const row of rows) {
        const res = CloudSave.take(row, open, this.canReload());
        if (res === 'merged') { got.push(row.item_id); if (row.item_id === open) replaced = true; }
        else if (res === 'wait') waits = row.item_id;
        else if (res === 'gone') del.push(row.item_id);
      }
      if (CloudSave.dropGone(open)) got.push('gone');
      this.waiting = !!waits;
      if (!leaving) this.loaded = true;
      if (got.length && this.onMerged) { try { this.onMerged({ ids: got, open: replaced }); } catch (e) { console.error('Cloud.onMerged', e); } }
      if (waits && this.told !== waits && this.onWaiting) { this.told = waits; this.onWaiting(waits); }
      return del.length ? c.from(CLOUD_TABLE).delete().eq('user_id', uid).in('item_id', del).then((d) => { if (d.error) throw d.error; }) : null;
    }).then(() => this.push(uid, waits, cur));
  },
  // the items that changed here, one request each (so the small ones leave with keepalive as the page hides), the progress
  // first; the checkpoints go with their game, but not while the page hides: too big for keepalive, they follow later
  push(uid, waits, cur) {
    const c = this.client;
    let p = Promise.resolve();
    for (const x of CloudSave.dirty()) {
      if (x.id === waits) continue;
      p = p.then(() => {
        if (!cur()) throw new Error('signed out meanwhile');
        if (document.hidden) delete x.weeks;
        const now = new Date().toISOString(), row = { user_id: uid, item_id: x.id, data: x.data, updated_at: now };
        if (x.weeks !== undefined) row.weeks = x.weeks;
        return c.from(CLOUD_TABLE).upsert(row).select('updated_at').single().then((w) => {
          if (w.error) throw w.error;
          CloudSave.sent(x, w.data.updated_at);
        });
      });
    }
    return p;
  }
};
