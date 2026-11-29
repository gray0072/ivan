'use strict';

// Dev Life — core/cloud.js: the cloud copy of the life (optional; spec/cloud-save.md, docs/cloud-save.md): a Google
// sign-in through Supabase Auth and the devlife_saves table (supabase/schema.sql: a row per Google account, a column
// per part). Started from arlanda-rising/core/cloud.js. Used by game.js (Cloud.init and its hooks) and ui/start.js
// (the start screen's account row: the sign-in, the status, signing out, the choice when the cloud cannot be reached).
//
// Signed in, the running life, its past years, the Life Gallery, the Codex and the Dictionary are merged with the
// account's copy and sent back (sim/cloudsave.js), so the player lives on the phone and goes on at the computer.
// Every sync first reads the copy's updated_at: still the one this device last read or wrote — nothing new, the parts
// that changed here go up; another one — the whole copy is read and merged first, but only at an idle moment (the
// start screen, or the page just back in view with the time paused and nothing touched yet: Cloud.idle from game.js);
// in the middle of a life the upload waits for the next idle moment (never sent unmerged). A sync runs on the sign-in,
// at start, on every return to the foreground or the network, 10 s after the last change (at most a minute apart while
// the time runs and the autosave writes every few seconds) and at once when the page goes to the background
// (keepalive). Without signing in nothing changes and no network call is made; without lib/supabase.min.js or from
// file:// the game shows no cloud. A tab that another tab locked out (the two-tab lock) does not sync at all.
//
//   Cloud.init() · Cloud.status · Cloud.email · Cloud.notice · Cloud.signIn() · Cloud.signOut() · Cloud.retry() ·
//   Cloud.playLocal() · Cloud.syncNow() · Cloud.idleNow() (an idle moment came: an upload that waited goes now)
//   Cloud.afterSync(fn, ms)   fn once the next sync ends, or after `ms` (game.js: While away waits for it a moment)
//   hooks set by game.js: Cloud.active() (this tab lives the life), Cloud.idle() (a merge may run now),
//   Cloud.onMerged(parts) (called at once after a merge changed something: { life, log, gallery, kept }),
//   Cloud.onChange() (something to show changed)

// The project's URL and its publishable key are not secrets (the table's row-level security guards the rows); the
// project is the one world-aviation, lift-logic, arlanda-rising and the swedish app use.
const CLOUD_URL = 'https://achcmqqooszwfwyfndbd.supabase.co';
const CLOUD_KEY = 'sb_publishable_X7gyM9_VkV1Zhw6af8zN2w_flfVmLUN';
const CLOUD_TABLE = 'devlife_saves';
const CLOUD_PUSH_MS = 10000;        // changes are sent this long after the last one
const CLOUD_PUSH_MAX_MS = 60000;    // ... but at most this long after the first one not sent (the time runs: saves every 5 s)
const CLOUD_REQUEST_MS = 10000;     // a request that has not answered by then is given up
const CLOUD_SYNC_MS = 25000;        // ... and a whole sync (the session, the reads, the writes)
const CLOUD_RETRY_MS = 30000;       // a failed sync is tried again this often while the page is in view
const CLOUD_TICK_MS = 5000;         // how often that is looked at
const CLOUD_KEEPALIVE_MAX = 60000;  // characters of a body that can still leave with the page (keepalive: 64 KB)
const CLOUD_AWAY_WAIT_MS = 4000;    // back in view, While away waits this long at most for the first sync (game.js)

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
  playOn: false,       // the player chose to play with this device's life after a failed load (this session)
  notice: '',          // a sign-in that could not go or did not finish: 'offline' | 'signInFailed'
  back: false,         // this page is Google's answer to a sign-in
  busy: false,
  again: false,
  waiting: false,      // an upload waits for an idle moment to merge first
  stamp: null,         // updated_at of the copy this device last read or wrote
  sent: {},            // the hashes of the parts the cloud holds as this device last read or wrote them (CloudSave.hashes)
  timer: null,
  firstChange: 0,      // when the oldest change not sent yet was made (ms)
  lastTry: 0,
  waiters: [],
  active: () => true,  // game.js: this tab lives the life (not locked out by another tab)
  idle: () => true,    // game.js: whether a merge may run now
  onMerged: null,      // game.js: a merge changed this device's parts (called at once, before anything else runs)
  onChange: null,      // game.js: something to show changed

  init() {
    if (typeof supabase === 'undefined' || !/^https?:$/.test(location.protocol)) return;
    this.available = true;
    const acct = Store.json(KEYS.cloud, null);
    if (acct) this.email = acct.email || '';
    // signed in on this device: the session is kept (it may be out of date and the network away: the account stays
    // signed in and syncs once it can)
    if (acct && acct.user && Store.get(KEYS.auth)) this.userId = acct.user;
    this.back = new URLSearchParams(location.search).has('code') && !!Store.get(KEYS.auth + '-code-verifier');
    if (acct || this.back || Store.get(KEYS.auth)) this.start();
    Store.onWrite = () => this.schedule();
    // back in the foreground: the other devices' life comes in; going away: what waits is sent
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
      auth: { flowType: 'pkce', storageKey: KEYS.auth, detectSessionInUrl: true },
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
      Store.setJson(KEYS.cloud, { user: uid, email: this.email });
      this.syncNow();
    } else if (uid) {
      if (session.user.email) this.email = session.user.email;
      // the session is back (refreshed once the network returned): the sync that could not run now runs
      if ((event === 'TOKEN_REFRESHED' || event === 'SIGNED_IN') && !this.loaded && !this.busy) this.syncNow();
    } else if (this.userId && !Store.get(KEYS.auth)) {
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
    this.stamp = null;
    this.sent = {};
    this.waiting = false;
    CloudSave.reset();
  },
  ready() { return !!(this.client && this.userId); },
  // what to show: 'unavailable', 'off' (never signed in here), 'signedOut' (the session is gone: sign in again),
  // 'loadFailed' (the copy could not be read yet: Try again or play on), 'local' (playing on with this device's life,
  // merged once the cloud answers), else how the sync goes
  get status() {
    if (!this.available) return 'unavailable';
    if (!this.userId) {
      if (this.client && !this.seen) return 'syncing';
      return Store.json(KEYS.cloud, null) ? 'signedOut' : 'off';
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
  // the life stays on this device; the last changes are merged with the account's copy and sent first
  signOut() {
    if (!this.client) return;
    const c = this.client, uid = this.userId;
    const last = uid && this.active() ? cloudLimit(this.round(uid, true), CLOUD_SYNC_MS) : Promise.resolve();
    clearTimeout(this.timer); this.timer = null; this.firstChange = 0;
    last.catch(() => {}).then(() => c.auth.signOut({ scope: 'local' })).catch(() => {}).then(() => {
      // (offline the library may keep the session: it is this device's no more)
      if (!this.userId) Store.remove(KEYS.auth);
    });
    Store.remove(KEYS.cloud);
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
  // a change: sent CLOUD_PUSH_MS after the last one, and at most CLOUD_PUSH_MAX_MS after the first one not sent
  schedule() {
    if (!this.ready()) return;
    const now = Date.now();
    if (!this.firstChange) this.firstChange = now;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.syncNow(), Math.max(0, Math.min(CLOUD_PUSH_MS, this.firstChange + CLOUD_PUSH_MAX_MS - now)));
  },
  idleNow() { if (this.waiting || (this.ready() && !this.loaded && this.sync !== 'syncing')) this.syncNow(); },
  afterSync(fn, ms) {
    let done = false;
    const once = () => { if (!done) { done = true; fn(); } };
    this.waiters.push(once);
    setTimeout(once, ms);
  },
  syncNow() {
    if (!this.ready() || !this.active()) { this.release(); return; }
    clearTimeout(this.timer); this.timer = null;
    if (this.busy) { this.again = true; return; }
    this.busy = true;
    this.firstChange = 0;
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
      this.release();
      if (this.again) { this.again = false; this.syncNow(); }
    });
  },
  release() { const w = this.waiters; this.waiters = []; for (const fn of w) fn(); },

  // one sync. The copy's updated_at first: the one this device last read or wrote — the changed parts go up; another
  // one — the whole copy read and merged (only at an idle moment, else it waits), then the changed parts go up.
  // `leaving`: the last one before signing out (the start screen: idle)
  round(uid, leaving) {
    const c = this.client;
    const idle = () => leaving || this.idle();
    const cur = () => leaving || uid === this.userId;
    return c.auth.getSession().then((r) => {
      const s = r && r.data && r.data.session;
      if (!s || !s.user || s.user.id !== uid) throw new Error('no session');
      // (the library's own retries of a read off: a failure shows at once, and the sync is tried again by itself)
      return c.from(CLOUD_TABLE).select('updated_at').eq('user_id', uid).maybeSingle().retry(false);
    }).then((r) => {
      if (r.error) throw r.error;
      if (!cur()) throw new Error('signed out meanwhile');
      const row = r.data;
      if (!row) {
        // nothing in the cloud yet: every part goes up
        this.sent = {};
        if (!leaving) this.loaded = true;
        return null;
      }
      if (this.loaded && row.updated_at === this.stamp) return null;
      if (!idle()) { this.waiting = true; return 'wait'; }
      return c.from(CLOUD_TABLE).select(CloudSave.COLUMNS.join(', ') + ', updated_at').eq('user_id', uid).maybeSingle().retry(false).then((r2) => {
        if (r2.error) throw r2.error;
        if (!cur()) throw new Error('signed out meanwhile');
        // the player may have started meanwhile: never a merge under them
        if (!idle()) { this.waiting = true; return 'wait'; }
        const full = r2.data;
        if (full) {
          const parts = CloudSave.merge(full);
          this.sent = CloudSave.hashes(full);
          this.stamp = full.updated_at;
          if ((parts.life || parts.log || parts.gallery || parts.kept) && this.onMerged) {
            try { this.onMerged(parts); } catch (e) { console.error('Cloud.onMerged', e); }
          }
        } else this.sent = {};
        if (!leaving) this.loaded = true;
        return null;
      });
    }).then((w) => {
      if (w === 'wait') return null;
      this.waiting = false;
      return this.push(uid);
    });
  },
  // the parts that differ from what the cloud holds go up; while the page hides, one request each, so the small life
  // leaves with keepalive even when the Gallery would make the body too big for it
  push(uid) {
    const c = this.client;
    const copy = CloudSave.snapshot();
    const h = CloudSave.hashes(copy);
    const cols = CloudSave.COLUMNS.filter((k) => h[k] !== this.sent[k]);
    if (!cols.length) return null;
    const groups = document.hidden ? cols.map((k) => [k]) : [cols];
    let p = Promise.resolve();
    for (const g of groups) {
      p = p.then(() => {
        const now = new Date().toISOString();
        const row = { user_id: uid, updated_at: now };
        for (const k of g) row[k] = copy[k];
        return c.from(CLOUD_TABLE).upsert(row).then((w) => {
          if (w.error) throw w.error;
          this.stamp = now;
          for (const k of g) this.sent[k] = h[k];
        });
      });
    }
    return p;
  }
};
