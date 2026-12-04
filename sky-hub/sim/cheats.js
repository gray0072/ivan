'use strict';

// Sky Hub — the debug cheats of session 1 (SPEC.md › Читы; keyboard only, Shift + key): Shift+M +100 M, Shift+1…6 that
// rank at once, Shift+N skip a month, Shift+B finish everything under construction. Each marks the game as cheated
// (no records) and returns the banner's text (also emitted as `cheat` { text }). The later cheats (snow, strike, a
// system breaking, the next event, every service a level up) come with their sessions. game.js calls
// `Cheats.byKey(e)` from its keydown listener; it returns null for any other key.

const Cheats = {
  done(text) {
    game.cheated = true;
    GameEvents.emit('cheat', { text });
    return text;
  },
  money() {
    Finance.earn('cheat', CHEAT_MONEY);
    return this.done(tr('Cheat: +{money}', { money: fmtMoney(CHEAT_MONEY) }));
  },
  rank(n) {
    n = clamp(n | 0, 1, RANKS.length);
    const from = game.rank;
    game.rank = n;
    GameEvents.emit('rank', { rank: n, from, cheat: true });
    return this.done(tr('Cheat: rank {n} · {name}', { n, name: tr(RANKS[n - 1].name) }));
  },
  skipMonth() {
    Month.skip();
    return this.done(tr('Cheat: a month skipped · {label}', { label: Calendar.label() }));
  },
  finishAll() {
    const n = Construction.finishAll();
    return this.done(tr('Cheat: {n} under construction finished', { n }));
  },
  // a keydown → the banner's text, or null (not a cheat). Uses e.code, so it works in any keyboard layout.
  byKey(e) {
    if (!game || !e || !e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return null;
    const c = e.code || '';
    if (c === 'KeyM') return this.money();
    if (c === 'KeyN') return this.skipMonth();
    if (c === 'KeyB') return this.finishAll();
    const m = /^Digit([1-6])$/.exec(c);
    if (m) return this.rank(+m[1]);
    return null;
  }
};
