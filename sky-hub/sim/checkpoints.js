'use strict';

// Sky Hub — the checkpoints (SPEC.md › Кредиты и банкротство, › Сохранение): whole games kept to continue from after
// the owner fires the director (sim/debt.js) or from the pause's Saves: the dawns of the last CHECKPOINT_DAWNS months,
// the last dawn with money above zero (round 3 · U15) and the start of each rank (the dawn after it came). Kept in skyHub.checkpoints.v1 (core/storage.js) as
// [{ id, uid, kind: 'dawn' | 'rank', rank, month, label, money, loan, debt, created, save }] — `save` is the game packed
// like skyHub.game.v1 (Store.packGame) without its played day (it begins again from the dawn: the day is the same,
// deterministic from the seed and the month). Only the current game's (its `uid`) are kept: a new game drops the old
// ones. run.noCheckpoints (the bot) skips them. Used by sim/month.js (the dawn), sim/debt.js (the bankruptcy screen's
// list) and the pause's Saves. Events: checkpoint { kind, month, rank }, restored { id, kind, month }.

const Checkpoints = {
  // the game's id for its checkpoints (kept in the game)
  uid() {
    if (!game.uid) game.uid = (game.seed >>> 0).toString(36) + '-' + game.country + game.site + '-' + (typeof Date === 'function' ? Date.now().toString(36) : '0');
    return game.uid;
  },
  all() { return Store.checkpoints().filter((c) => c && c.save); },
  // this game's checkpoints, newest first, without their saves: [{ id, kind, rank, month, label, money, loan, debt, created }]
  list() {
    const uid = game ? this.uid() : null;
    return this.all().filter((c) => c.uid === uid).sort((a, b) => b.month - a.month || (a.kind === 'rank' ? -1 : 1))
      .map((c) => ({ id: c.id, kind: c.kind, rank: c.rank, month: c.month, label: Calendar.label(c.month), money: c.money, loan: c.loan, debt: c.debt, created: c.created,
        healthy: this.isHealthy(c), cost: c.cost || 0 }));
  },
  // round 4 · B26: a dawn is healthy when no month in the red is counted and the money covers a month of upkeep and wages (before: any money above zero — a
  // dawn with 0.3 M and the loan at its limit was "healthy" and the next night fired the director again)
  isHealthy(c) {
    if (c.healthy !== undefined) return !!c.healthy;
    if (c.cost) return c.money >= c.cost && !c.debt;
    return c.money > 0 && !c.debt;
  },
  // the checkpoint the bankruptcy screen picks: the newest healthy dawn; with none, the one with the most money (a rank's start counts)
  best(list) {
    const dawn = list.find((c) => c.kind === 'dawn' && c.healthy);
    if (dawn) return dawn;
    return list.slice().sort((a, b) => b.money - a.money || b.month - a.month)[0] || null;
  },
  // a checkpoint of the game as it is now (a dawn): kind 'dawn' or 'rank'
  make(kind) {
    if (run.noCheckpoints || !game) return null;
    const uid = this.uid();
    const copy = Object.assign({}, game, { day: null, phase: 'day', clock: DAY_START, over: null });
    const save = Store.packGame(copy);
    const id = kind + ':' + game.month + ':' + game.rank;
    const cost = Finance.monthly().total, debt = (game.debt && game.debt.months) || 0;
    const entry = { id, uid, kind, rank: game.rank, month: game.month, label: Calendar.label(game.month), money: game.money, loan: game.loan || 0,
      debt, cost, healthy: debt === 0 && game.money >= cost, created: typeof Date === 'function' ? Date.now() : 0, save };
    let list = this.all().filter((c) => c.uid === uid && c.id !== id);
    list.push(entry);
    // the last CHECKPOINT_DAWNS dawns and one start of each rank
    const dawns = list.filter((c) => c.kind === 'dawn').sort((a, b) => b.month - a.month).slice(0, CHECKPOINT_DAWNS);
    // round 3 · U15: and the last dawn with money above zero and no month in the red, kept past the window: after a bankruptcy the three
    // newest dawns are all in the red, and this one is the way back to a game that is not
    const healthy = list.filter((c) => c.kind === 'dawn' && this.isHealthy(c)).sort((a, b) => b.month - a.month)[0];
    if (healthy && dawns.indexOf(healthy) < 0) dawns.push(healthy);
    const ranks = {};
    for (const c of list.filter((x) => x.kind === 'rank').sort((a, b) => a.month - b.month)) if (!ranks[c.rank]) ranks[c.rank] = c;
    list = dawns.concat(Object.values(ranks));
    if (!Store.setCheckpoints(list)) {
      // the storage is full: keep the newest dawn, the healthy one and the ranks' only
      Store.setCheckpoints(dawns.slice(0, 1).concat(healthy && dawns[0] !== healthy ? [healthy] : [], Object.values(ranks)));
    }
    GameEvents.emit('checkpoint', { kind, month: game.month, rank: game.rank });
    return entry;
  },
  // the dawn (sim/month.js): a dawn checkpoint, and the rank's start after a new rank
  dawn() {
    if (run.noCheckpoints) return;
    if (game.stats && game.stats.rankCheckpoint) { game.stats.rankCheckpoint = 0; this.make('rank'); }
    this.make('dawn');
  },
  // continue from checkpoint id (the game it holds becomes the current one; `difficulty`: the bankruptcy screen's choice,
  // the current one by default) → the game or null
  restore(id, difficulty) {
    const c = this.all().find((x) => x.id === id && (!game || x.uid === this.uid()));
    if (!c) return null;
    const g = Store.unpackGame(c.save);
    if (!g) return null;
    g.over = null;
    if (difficulty && DIFFICULTY[difficulty]) g.difficulty = difficulty;
    setGame(g);
    GameEvents.emit('restored', { id, kind: c.kind, month: c.month });
    return game;
  },
  // a new game: the old game's checkpoints go
  clear() { Store.setCheckpoints([]); }
};
