'use strict';

// Sky Hub — what a button or an action lacks, said in one way everywhere (playtest round 6 · group 3: "the expand button
// only says there is not enough money, not how much it costs"). A check of sim/ (placeCheck, expandCheck, upgradeCheck,
// Terminal.buyCheck, Systems.check, People.trainCheck, Programmes.check, …) answers { ok, reason, cost, needs? }: `reason`
// is the plain first reason (the bot and the tools compare it, so it stays "Not enough money" / "Locked: rank 3" …), `cost`
// the price, `needs` (upgradeCheck, expandCheck) every missing requirement in order, not only the first. The screens never
// show `reason` bare: they ask Lacks.text(res), which says
//   "Needs 25 M: you have 4 M, 21 M short"                 the money, with the price and what is lacking
//   "Opens at rank 3 · City · costs 25 M"                  any other reason, with the price it will cost (a "Locked: rank 3" reason
//                                                          is said in the long form of Lacks.rank, round 7 · Ж)
//   "Opens at rank 3 · City · Needs 25 M: you have 4 M, 21 M short" several reasons, each in its place
// Pure text from the state: no DOM, no sound. Used by ui/cards.js, ui/terminalcard.js, ui/placing.js, ui/finance.js,
// ui/opscenter.js, ui/people.js, ui/programmes.js, ui/hud.js and the build bar (ui/buildinfo.js), and by tools/lacks-check.js.
//
//   Lacks.isMoney(reason)        is this the "Not enough money" reason
//   Lacks.money(cost)            { cost, have, short, text } for a price the money does not pay, else null
//   Lacks.text(res, opt)         the words for a refused result ('' when it is ok); opt.price === false leaves "costs X" off a non-money reason
//   Lacks.list(res)              the same as an array of lines (every missing requirement)
//   Lacks.bought(res, what)      (round 6 · group 5) the line after a bulk purchase (Actions.buyDesks / upgradeMany / bridges): "Check-in counters: bought 7 of 10 for 28 M. Out of money: 3 more cost 12 M"

const Lacks = {
  isMoney(reason) { return reason === tr('Not enough money'); },
  // (round 7 · Ж, rule 6) "opens at rank N" said one way everywhere: rank(n) the long form with the rank's name, "Opens at rank 3 · City"
  // (a refusal, a locked tool's panel, a fold of Development); rankShort(n) the short one, "rank 3" (a ladder chip, a tool's chip, a list
  // "Long-haul carrier — rank 3"); locked(n) the plain reason a check returns ("Locked: rank 3", compared by the bot and the tools),
  // which list() / text() turn into the long form
  rank(n) { return RANKS[n - 1] ? tr('Opens at rank {n} · {rank}', { n, rank: tr(RANKS[n - 1].name) }) : this.rankShort(n); },
  rankShort(n) { return tr('rank {n}', { n }); },
  locked(n) { return tr('Locked: rank {n}', { n }); },
  // the rank N of a locked() reason, else 0
  lockRank(r) {
    if (typeof r !== 'string') return 0;
    const t = this.locked('\u0001'), i = t.indexOf('\u0001'), tail = t.length - i - 1;
    if (i < 0 || r.length <= i + tail || !r.startsWith(t.slice(0, i)) || !r.endsWith(t.slice(i + 1))) return 0;
    const n = +r.slice(i, r.length - tail);
    return n > 0 ? n : 0;
  },
  // the price the money does not reach: "Needs 25 M: you have 4 M, 21 M short"
  money(cost, have) {
    const h = have === undefined ? (game ? game.money : 0) : have, c = Math.round(cost || 0), short = Math.max(0, c - Math.round(h));
    if (!(short > 0)) return null;
    return { cost: c, have: Math.round(h), short, text: tr('Needs {price}: you have {have}, {short} short', { price: fmtMoney(c), have: fmtMoney(Math.max(0, h)), short: fmtMoney(short) }) };
  },
  list(res, opt) {
    if (!res || res.ok) return [];
    const o = opt || {}, raw = res.needs && res.needs.length ? res.needs : [res.detail || res.reason || ''];
    const cost = res.cost > 0 ? res.cost : 0, out = [];
    let priced = false;
    for (const r of raw) {
      if (!r) continue;
      if (this.isMoney(r)) {
        const m = cost > 0 ? this.money(cost) : null;
        out.push(m ? m.text : tr('Not enough money'));
        priced = true;
      } else out.push(this.lockRank(r) ? this.rank(this.lockRank(r)) : r);
    }
    // a reason that is not the money still says what the thing costs, so that the price is never a secret
    if (!priced && cost > 0 && o.price !== false && out.length) out.push(tr('costs {price}', { price: fmtMoney(cost) }));
    return out;
  },
  text(res, opt) { return this.list(res, opt).join(' · '); },
  // what was bought in a row and why it stopped (res: a plan or the result of Actions.buyDesks / upgradeMany / bridges, with n, wanted, cost, left, rest, stop); `what` the thing in the player's language.
  // The noun is never made plural here ( "{what}: bought {n}" ), so no language needs its own forms
  bought(res, what) {
    if (!res || !(res.n > 0)) return this.text(res);
    const head = tr('{what}: bought {n} of {m} for {money}', { what, n: res.n, m: res.wanted, money: fmtMoney(res.cost) });
    if (res.n >= res.wanted) return tr('{what}: bought {n} for {money}', { what, n: res.n, money: fmtMoney(res.cost) });
    if (res.stop === 'money') return head + '. ' + tr('Out of money: {k} more cost {rest}', { k: res.left, rest: fmtMoney(res.rest) });
    return head + '. ' + tr('That is the most it can take');
  }
};
