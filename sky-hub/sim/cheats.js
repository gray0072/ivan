'use strict';

// Sky Hub — the debug cheats of session 1 (SPEC.md › Cheats; keyboard only, Shift + key): Shift+M +100 M, Shift+1…6 that
// rank at once, Shift+N skip a month, Shift+B finish everything under construction; session 2: Shift+E the next random
// event (a stub until session 4 brings the events) and Cheats.offer() — an airline offer now (no key: the console and
// the recipes of spec/code.md); session 3: Shift+K a strike now, Shift+F a system breaks down now, Shift+A every
// service one level up (past the rank). Each marks the game as cheated (no records) and returns the banner's text (also
// emitted as `cheat` { text }). Session 4: Shift+S a snowfall now (sim/weather.js snowNow), Shift+E the next real
// random event (sim/events.js next), Shift+1…6 through sim/ranks.js (what the rank opens, no record). game.js calls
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
    game.cheated = true;
    Ranks.up(n, true);
    if (game.rank >= GREEN_RANK && game.meters.green === null) game.meters.green = GREEN_BASE;
    // (final pass) the asks of the new rank take their places at once, as after a rank's night (Month: Ranks.night, then Asks.check fills): the first team at rank 2
    Asks.fill();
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
  // Shift+E: the next real random event, now
  event() {
    const ev = Events.next();
    return this.done(ev ? tr('Cheat: {name}', { name: tr(EVENTS[ev.id].name) }) : tr('Cheat: no event can happen now'));
  },
  // Shift+S: a snowfall now (four hours)
  snow() { return this.done(Weather.snowNow() ? tr('Cheat: snow is falling') : tr('Cheat: no played day now')); },
  // an airline offer now, when one can come (none waiting)
  offer() {
    if (game.offer) return this.done(tr('Cheat: an offer is already waiting'));
    game.offerNext = game.month;
    const o = Airlines.makeOffer();
    return this.done(o ? tr('Cheat: an offer from {name}', { name: Airlines.label(o.airline) }) : tr('Cheat: no airline can come'));
  },
  // Shift+K: one of the biggest teams with tray tasks strikes now (to the night)
  strike() {
    const id = People.strikeTarget('cheat', true);
    if (!id) return this.done(tr('Cheat: no team to strike'));
    if (game.people.strike) return this.done(tr('Cheat: a strike is already on'));
    People.strike(id, 'cheat');
    return this.done(tr('Cheat: {dept} on strike', { dept: tr(People.name(id)) }));
  },
  // Shift+F: a system breaks down now (the first that works; an integrated one takes the others with it)
  breakdown() {
    if (game.phase !== 'day' || !game.day) return this.done(tr('Cheat: no played day now'));
    const id = Systems.list().find((k) => !Systems.down(k));
    if (!id) return this.done(tr('Cheat: no system to break'));
    Systems.fail(id, 'breakdown');
    return this.done(tr('Cheat: {name} broke down', { name: tr(Systems.def(id).name) }));
  },
  // Shift+A: every service one level up (whatever the rank), its jobs retrained
  levelsUp() {
    // free: the money and the month's books are put back as they were
    let n = 0;
    const save = game.money, books = JSON.stringify(game.finance.cur), rank = game.rank;
    for (const k of Systems.ids()) {
      const lv = Systems.level(k);
      if (lv >= 3) continue;
      game.rank = Math.max(rank, LEVEL_RANK[lv + 1]);
      game.money = 1e12;
      if (Systems.setLevel(k, lv + 1, 'retrain').ok) n++;
    }
    game.money = save; game.rank = rank; game.finance.cur = JSON.parse(books);
    return this.done(tr('Cheat: {n} services one level up', { n }));
  },
  // a keydown → the banner's text, or null (not a cheat). Uses e.code, so it works in any keyboard layout.
  byKey(e) {
    if (!game || !e || !e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return null;
    const c = e.code || '';
    if (c === 'KeyM') return this.money();
    if (c === 'KeyN') return this.skipMonth();
    if (c === 'KeyB') return this.finishAll();
    if (c === 'KeyE') return this.event();
    if (c === 'KeyS') return this.snow();
    if (c === 'KeyK') return this.strike();
    if (c === 'KeyF') return this.breakdown();
    if (c === 'KeyA') return this.levelsUp();
    const m = /^Digit([1-6])$/.exec(c);
    if (m) return this.rank(+m[1]);
    return null;
  }
};
