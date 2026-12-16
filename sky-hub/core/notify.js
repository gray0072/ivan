'use strict';

// Sky Hub — the notification throttle (playtest round 6 · group 2): one place that decides whether a sound may play and a
// line may show now, so the airport running by itself does not talk every two seconds. No DOM and no sound here (the
// Node tools load it): ui/sounds.js asks `sound(event, key)` before it plays, ui/news.js and ui/tray.js send their
// lines through `banner` / `news` / `line`, which pass them to `sink` (the HUD) when they are allowed.
// The rules (class of each event: data/notify.js; the numbers: NOTIFY_* in constants.js):
//   · quiet (the answer to the player's own action) — always;
//   · critical — always, only the identical sound is not repeated within NOTIFY_CRITICAL_GAP_S;
//   · decision (a task, an offer, talks, candidates, an ask) — the same key not again within NOTIFY_ROUTINE_GAP_S, but not
//     held back by another sound or line before it (each has a persistent sign on the screen: the tray, the glowing Airlines
//     button, the notice on the map, the owner's line);
//   · routine — the same key not again within NOTIFY_ROUTINE_GAP_S and no two within NOTIFY_ANY_GAP_S (sounds) or
//     NOTIFY_TEXT_ANY_GAP_S (lines); a line held back is counted and the next one of its kind says "+N more".
// (Round 7 · З, docs/game-ui.md rule 11) A mass event is one summary line from its file (ui/news.js: the diversions of one cause in a row), not a
// routine line about the first one "· +35 more"; a line about a state that may be over before it shows (a system down: the HUD queues the news
// behind each other) carries `still()`, asked when it finally shows: its text now, '' to drop it (the HUD's queue, ui/hud.js).
// `key` is the sound's name (the identical sound) or the line's kind (an event, or the event with its sub-kind: the
// weather's kind). `enabled = false` is the game as it was before the group (tools/notify-check.js --legacy).
// The clock is real seconds (the player's, not the game's): `clock` is replaced by the Node tools.

const Notify = (() => {
  const S = { enabled: true, sink: null, clock: () => performance.now() / 1000 };
  const lastSound = {}, lastCrit = {}, lastText = {}, merged = {};
  let lastAnySound = -1e9, lastAnyText = -1e9;
  const never = -1e9;

  function classOf(ev, what) {
    const c = NOTIFY_CLASS[ev];
    return Array.isArray(c) ? c[what === 'sound' ? 0 : 1] : (c || 'routine');
  }
  // may a sound of `key`, made by event `ev`, play now? (`cls` overrides the event's class: a medical landing's siren
  // is critical, a trouble's low note is not)
  function sound(ev, key, cls) {
    if (!S.enabled) return true;
    const c = cls || classOf(ev, 'sound'), now = S.clock();
    if (c === 'quiet') return true;
    if (c === 'critical') {
      if (now - (lastCrit[key] === undefined ? never : lastCrit[key]) < NOTIFY_CRITICAL_GAP_S) return false;
      lastCrit[key] = now; lastAnySound = now;
      return true;
    }
    const last = lastSound[key] === undefined ? never : lastSound[key];
    if (now - last < NOTIFY_ROUTINE_GAP_S || (c === 'routine' && now - lastAnySound < NOTIFY_ANY_GAP_S)) return false;
    lastSound[key] = now; lastAnySound = now;
    return true;
  }
  // may a line of kind `key` (default: the event) show now? → 0 held back (counted), else how many came since the last
  // one shown, this one included (1 = just this one)
  function text(ev, key) {
    if (!S.enabled) return 1;
    const c = classOf(ev, 'text');
    if (c === 'quiet' || c === 'critical') return 1;
    const k = key || ev, now = S.clock(), last = lastText[k] === undefined ? never : lastText[k];
    const hold = now - last < NOTIFY_ROUTINE_GAP_S || (c === 'routine' && now - lastAnyText < NOTIFY_TEXT_ANY_GAP_S);
    if (hold) { merged[k] = (merged[k] || 0) + 1; return 0; }
    const n = 1 + (merged[k] || 0);
    merged[k] = 0; lastText[k] = now;
    if (c === 'routine') lastAnyText = now;
    return n;
  }
  // the line with its count: "… · +3 more" when three like it were held back
  const withCount = (s, n) => (n > 1 ? s + ' · ' + tr('+{n} more', { n: n - 1 }) : s);
  // (round 9 · 35) lines whose repeats are not counted: "A task is waiting: back to normal speed · +2 more" read as two more tasks
  const NO_COUNT = { taskNew: 1 };
  function line(kind, s, ev, key, still) {
    const n0 = text(ev, key), n = n0 && NO_COUNT[ev] ? 1 : n0;
    if (!n || !S.sink) return;
    S.sink[kind](withCount(s, n), still ? () => { const t = still(); return t ? withCount(t, n) : ''; } : undefined);
  }
  const banner = (s, ev, key) => line('banner', s, ev, key);
  const news = (s, ev, key, still) => line('news', s, ev, key, still);
  // the duty officer's late job in the tray: 0 = no new line (the count of what it did is in the next one)
  const trayLine = () => text('taskDone', 'tray:duty');
  function reset() {
    for (const o of [lastSound, lastCrit, lastText, merged]) for (const k of Object.keys(o)) delete o[k];
    lastAnySound = never; lastAnyText = never;
  }
  return Object.assign(S, { sound, text, banner, news, trayLine, withCount, classOf, reset });
})();
