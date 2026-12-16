'use strict';

// Sky Hub — what to do now (playtest round 6 · group 5: "the Development menu has a lot that does not pay back and lines that are not needed; I do not understand what I can
// really do now and what helps and how: fold what is extra, and put the 3 best actions for now at the top, like recommendations"). The Development screen reads this:
//
//   Advice.view(passed) → { top: [rec…] (at most ADVICE_TOP; the rank's hold-up always among them, a payback passed over ADVICE_PASS_MAX times left out),
//                        saving: rec | null (the next thing worth saving for: the hold-up the money does not reach, else the quickest payback), groups: { pays, notpay, other, notworth, locked } }
//   Advice.top(n)      the recommendations alone
//   Advice.groups()    every item of every rank sorted into the screen's groups
//   Advice.entries()   every item of every rank as the screen lists it (what Ranks.opens names), with its price and payback (`inv`, lazily: Advice.invest(e))
//
// A recommendation is { id, subject (one per thing: the same subject is advised once), kind: 'offer' | 'fix' | 'rank' | 'ask' | 'pays', title, where (the terminal), why, sub (what the building is for), price, money: 'now' | 'soon',
// months (to afford it), score, pays (months, kind 'pays'), button, act: { type: 'tool' | 'card' | 'buy' | 'ops' | 'screen', … } }. Where it comes from:
//   · an airline's offer waiting for the answer                                   (kind 'offer'; the Airlines screen)
//   · a bottleneck of a terminal at its busiest hour (Market.terminalLoad): more check-in counters, security lanes or passport booths (Terminal.buyPlan; one tap buys them), a
//     baggage hall, runway lights; and the basics a not yet working airport lacks (Market.works)                (kind 'fix')
//   · what holds back the next rank (the runway full and the rank for another one is open, the hall full, the passengers of a kind with no terminal: Ranks.holdup's reasons) — the
//     only recommendations that need not pay back                                                         (kind 'rank')
//   · the owner's open ask that a building, an upgrade, a service or an airline does                      (kind 'ask'; its grant is the reward)
//   · (round 7 · group B) the first team (and a later one that takes many tasks off the tray): the busiest service still by hand   (kind 'fix'; the Services screen at its step 1)
//   · (round 6 · group 8) the technical service's next level, (round 7 · Л) the backup servers, when the systems' failures are frequent   (kind 'fix'; the Services screen)
//   · what pays back within ADVICE_PAYBACK_MAX months (Invest.of / Invest.expand, a system's Systems.payback), the quickest first   (kind 'pays')
// A recommendation is made only when the money covers it now or in ADVICE_SOON_MONTHS months of what the airport earns (`money` says which); a dearer one is not advised (the
// quickest of them is `saving`). Never a building that never pays back unless it is a 'rank' one. Deterministic: the state alone decides, ties go by id; no random numbers, no DOM,
// no sound. Also the build tools' names and prices as the build bar shows them (BuildBar.toolName / toolPrice delegate here), so that the sim and the screen cannot differ.

const Advice = {
  // ── the tools ──
  toolName(t) {
    // round 3 · U9: "1 800 m runway": the length is not a runway number, and it never breaks across lines
    if (t.type === 'runway') return tr('{len} runway', { len: tr('{n} m', { n: fmtNum(t.len) }).replace(/ /g, '\u00A0') });
    // round 7 · A7: one whole text per kind ("{kind} terminal" gave "Лоукост терминал" next to "лоукост-терминал")
    if (t.type === 'terminal') return t.kind === 'lcc' ? tr('Low-cost terminal') : t.kind === 'intl' ? tr('International terminal') : tr('Domestic terminal');
    return tr(t.name || BUILDINGS[t.type].name);
  },
  // the price of one placement (a drag tool: of one tile) at this country's prices
  toolPrice(t) {
    if (t.type === 'runway') return BUILDINGS.runway.price[t.len] * priceMul();
    if (t.type === 'terminal') return TERMINALS[t.kind][0].price * priceMul();
    if (t.type === 'buyLand') return curSite().landPrice * countryDef().price;
    if (t.type === 'reclaim') return RECLAIM_PRICE * priceMul();
    if (t.type === 'levelHills') return HILLS_PRICE * priceMul();
    if (t.type === 'buyHouses') return curSite().landPrice * countryDef().price * HOUSE_BUY_MUL;
    if (t.type === 'bulldoze') return BULLDOZE_PRICE * priceMul();
    return BUILDINGS[t.type].price * priceMul();
  },
  // the rank that opens the tool now (a second runway waits for its own rank)
  toolRank(t) {
    if (t.type === 'runway') return Math.max(BUILDINGS.runway.unlock[t.len], runwayCountRank(game.buildings.filter((b) => b.type === 'runway').length));
    if (t.type === 'terminal') return TERMINALS[t.kind][0].unlock;
    return t.unlock || (BUILDINGS[t.type] && BUILDINGS[t.type].unlock) || 1;
  },
  tool(id) { return TOOL_BY_ID[id] || null; },

  // ── the money: now, soon (months of what the airport earns), or not ──
  afford(price) {
    const have = Math.max(0, game.money), p = Math.max(0, price || 0);
    if (p <= have) return { state: 'now', months: 0 };
    const earn = Loans.earnings(), months = earn > 0 ? Math.ceil((p - have) / earn) : Infinity;
    return { state: months <= ADVICE_SOON_MONTHS ? 'soon' : null, months };
  },

  // ── the items of the screen ──
  // what rank n opens, each with the numbers the screen shows: { key, kind, id, rank, name (in the player's language), tool, type, o, price, nights, perTile, upgrade, expand, inv }
  entriesOf(n) {
    const out = [];
    for (const it of Ranks.opens(n)) {
      const e = { key: it.kind + ':' + it.id, kind: it.kind, id: it.id, rank: n, name: tr(it.name), tool: null, type: null, o: null, price: 0, nights: 0, perTile: false, upgrade: false, expand: false, inv: undefined };
      if (it.kind === 'tool') {
        const t = TOOL_BY_ID[it.id];
        if (t) {
          e.tool = t.id; e.type = t.type;
          e.name = this.toolName(t);
          e.price = this.toolPrice(t);
          e.perTile = !!t.drag;
          if (t.type === 'runway') { e.o = { len: t.len }; e.nights = BUILDINGS.runway.nights[t.len]; }
          else if (BUILDINGS[t.type]) e.nights = BUILDINGS[t.type].nights || 0;
          if (BUILDINGS[t.type] && BUILDINGS[t.type].snowOnly && !countryDef().snow) continue;
        } else {
          // an upgrade bought from a card: runway lights, ILS, a jet bridge
          const up = (BUILDINGS.runway.upgrades[it.id] || BUILDINGS.standC.upgrades[it.id]);
          e.price = up ? up.price * priceMul() : 0;
          e.upgrade = true;
        }
      } else if (it.kind === 'terminal') {
        const kind = it.id.slice(0, -1), size = +it.id.slice(-1), T = TERMINALS[kind][size];
        e.type = 'terminal'; e.o = { kind, size }; e.price = T.price * priceMul(); e.nights = T.nights || 0;
        e.tool = size === 0 ? 'terminal' + kind[0].toUpperCase() + kind.slice(1) : null;
        e.expand = size > 0;
      }
      out.push(e);
    }
    return out;
  },
  // the terminal that e (a bigger size) grows
  growFrom(e) { return game.buildings.find((b) => b.type === 'terminal' && b.kind === e.o.kind && b.size === e.o.size - 1 && !b.build) || null; },
  // the payback of an item (counted once; null when it has none): a bigger size of a kind that stands is a growth of that terminal (the price difference, the wages it adds), not a new one
  invest(e) {
    if (e.inv !== undefined) return e.inv;
    e.inv = null;
    if (!e.type || e.perTile) return null;
    try {
      const from = e.expand ? this.growFrom(e) : null;
      if (from) { e.inv = Invest.expand(from); e.price = e.inv.price; e.grow = true; } else e.inv = Invest.of(e.type, e.o || undefined);
    } catch (err) { e.inv = null; }
    // CONTRACT: Invest.price('runway') reads BUILDINGS.runway.price as a number, but it is keyed by length; a NaN profit is no payback
    if (e.inv && !Number.isFinite(e.inv.profit)) e.inv = null;
    return e.inv;
  },
  // every entry of every rank (the same thing twice is listed once)
  entries() {
    const out = [], seen = new Set();
    for (let n = 1; n <= RANKS.length; n++) {
      for (const e of this.entriesOf(n)) {
        if (seen.has(e.key)) continue;
        seen.add(e.key);
        out.push(e);
      }
    }
    return out;
  },

  // ── what goes where ──
  // the group of an entry: { group: 'locked' | 'pays' | 'notpay' | 'other' | 'notworth' | null (a row with nothing to do: hidden), why (the reason a not-worth or not-paying row shows) }
  classify(e) {
    if (e.rank > game.rank) return { group: 'locked' };
    // the rows that only announce something: nothing to do with them once open (the meters, the final, a runway's rank)
    if (e.kind === 'meter' || e.kind === 'final' || e.kind === 'runways') return { group: null };
    if (e.kind === 'level' || e.kind === 'programmes') return { group: 'other' };
    if (e.upgrade) {
      const rws = Runways.list();
      if ((e.id === 'lights' || e.id === 'ils') && rws.length && rws.every((b) => b.up && b.up[e.id])) return { group: 'notworth', why: tr('Every runway has it') };
      if (e.id === 'bridge') { const st = Stands.list().filter((s) => s.contact); if (st.length && st.every((s) => s.bridge)) return { group: 'notworth', why: tr('Every contact stand has one') }; }
      return { group: 'other' };
    }
    if (e.perTile) return { group: 'other' };
    if (e.type === 'runway' && e.o) {
      if (Meters.court()) return { group: 'notworth', why: tr('The court blocks a new runway: the neighbours first') };
      if (Runways.reach(e.o.len) === null) return { group: 'notworth', why: tr('No room for {len} m on this map: it cannot be done here', { len: fmtNum(e.o.len) }) };
    }
    const have = BuildInfo.count(e.type, e.o || {});
    if (BuildInfo.ONE_IS_ENOUGH.indexOf(e.type) >= 0 && have.built + have.queued > 0) return { group: 'notworth', why: tr('You have one and a second adds nothing') };
    if (e.expand && !this.growFrom(e) && game.buildings.some((b) => b.type === 'terminal' && b.kind === e.o.kind && b.size >= e.o.size)) return { group: 'notworth', why: tr('You have a terminal of this kind of this size or bigger') };
    // (final pass: "Build: Small domestic terminal" advised while one of the kind stood empty) a new terminal of a kind that has one with room is not worth it
    // now: the airlines of the kind go to that one first — the reason the card and the tool panel give too (Market.terminalRoom)
    if (e.type === 'terminal' && !e.expand && e.o) { const room = Market.terminalRoom(e.o.kind); if (room) return { group: 'notworth', why: Market.roomText(room) }; }
    const inv = this.invest(e);
    if (!(game.stats && game.stats.firstFlight) || !inv) return { group: 'other' };
    if (inv.need) {
      // a tower or a depot that stands and needs no more
      let more = null;
      try { more = BuildInfo.of(e.type, e.o || {}).more; } catch (err) { more = null; }
      if (have.built > 0 && more && more.need === false) return { group: 'notworth', why: more.text };
      return { group: 'other' };
    }
    if (inv.now.pays) return { group: 'pays' };
    if (inv.now.gated || (inv.double && inv.double.pays)) return { group: 'notpay', why: inv.why || tr('Never pays back') };
    return { group: 'notworth', why: inv.why || tr('Never pays back') };
  },
  // the screen's groups: pays (the quickest first) / notpay / other / notworth: [{ e, inv, why }]; locked: [{ rank, list: [e] }]
  groups() {
    const g = { pays: [], notpay: [], other: [], notworth: [], locked: [] }, byRank = {};
    for (const e of this.entries()) {
      const c = this.classify(e);
      if (c.group === null) continue;
      if (c.group === 'locked') { (byRank[e.rank] = byRank[e.rank] || []).push(e); continue; }
      g[c.group].push({ e, inv: e.inv || null, why: c.why || '' });
    }
    g.pays.sort((a, b) => !!a.inv.now.cond - !!b.inv.now.cond || a.inv.now.months - b.inv.now.months || b.inv.profit - a.inv.profit);
    g.locked = Object.keys(byRank).map((n) => ({ rank: +n, list: byRank[n] })).sort((a, b) => a.rank - b.rank);
    return g;
  },

  // ── the recommendations ──
  // a terminal's name with its number when two of one kind and size stand ("Small domestic terminal #2")
  where(b) { return bTitle(b); },
  // "Holds back rank 3" / "Holds back growth" (at the last rank)
  holds() { const nx = Ranks.next(); return nx ? tr('Holds back rank {n}', { n: nx.n }) : tr('Holds back growth'); },
  // a candidate with the money said: null when neither the money nor a few months' earnings cover its price
  make(r) {
    const a = this.afford(r.price);
    return a.state ? Object.assign({ sub: '', where: '', pays: null }, r, { money: a.state, months: a.months }) : null;
  },
  // the way an owner's ask is done: a building to build, an upgrade on a card, an airline, a service level → { price, act, button } or null
  askWay(g) {
    switch (g.kind) {
      case 'build': {
        if (g.size) return null;
        const t = BUILD_TOOLS.find((x) => x.type === g.type && (!g.tkind || x.kind === g.tkind));
        if (!t || this.toolRank(t) > game.rank || (BUILDINGS[g.type] && BUILDINGS[g.type].snowOnly && !countryDef().snow)) return null;
        return { price: this.toolPrice(t), act: { type: 'tool', tool: t.id }, button: tr('Build it') };
      }
      case 'upgrade': {
        const key = g.key, up = BUILDINGS.runway.upgrades[key] || BUILDINGS.standC.upgrades[key];
        if (!up || up.unlock > game.rank) return null;
        const b = BUILDINGS.runway.upgrades[key] ? Runways.list().find((r) => !(r.up && r.up[key]) && !r.build) : (Stands.list().find((s) => s.contact && !s.bridge) || {}).b;
        return b ? { price: up.price * priceMul(), act: { type: 'card', id: b.id }, button: tr('Open the card') } : null;
      }
      // (round 9 · 32) only an offer waiting brings an airline: without one the Airlines screen has nothing to do
      case 'airlines': return game.offer ? { price: 0, act: { type: 'screen', name: 'airlines' }, button: tr('Airlines') } : null;
      case 'runways': {
        const rws = Runways.list();
        if (!rws.length || rws.length >= g.n || runwayCountRank(rws.length) > game.rank) return null;
        const t = TOOL_BY_ID['runway' + Math.max(...rws.map((r) => r.len))];
        return t ? { price: this.toolPrice(t), act: { type: 'tool', tool: t.id }, button: tr('Build it') } : null;
      }
      case 'level': {
        // (round 7 · group B) a team: the busiest service by hand; a higher level: the cheapest step — the button opens that row at that step
        const busy = g.lv === 1 ? Systems.busiest() : null;
        if (busy) return { price: Systems.check(busy.dom, 1).cost, act: { type: 'ops', dom: busy.dom, step: 1 }, button: tr('Hire a team') };
        let best = null;
        for (const dom of Systems.ids()) {
          const to = Math.min(g.lv, Systems.level(dom) + 1);
          if (Systems.level(dom) >= g.lv || Systems.locked(dom, to)) continue;
          const c = Systems.check(dom, to);
          if (c && c.cost > 0 && (!best || c.cost < best.c.cost)) best = { c, dom, to };
        }
        return best ? { price: best.c.cost, act: { type: 'ops', dom: best.dom, step: best.to }, button: tr('Services') } : null;
      }
    }
    return null;
  },
  // every candidate (one subject can have several; top() keeps the best): [rec]
  candidates() {
    const out = [], S = ADVICE_SCORE, held = [];
    // (round 7 · Д+Е) what holds the rank back and the money does not reach even soon: kept for "save for" (saving)
    const add = (r) => { const x = this.make(r); if (x) out.push(x); else if (r.kind === 'rank') held.push(Object.assign({ sub: '', where: '', pays: null }, r, { money: null, months: this.afford(r.price).months })); };
    this.held = held;
    // (round 7 · Д+Е) a payback adds at most ADVICE_PAYS_BONUS to its score: a quick small car park never beats a real fix or the rank's hold-up; equal scores go by money a month
    const paysScore = (months) => S.pays + Math.min(ADVICE_PAYS_BONUS, 100 - months);
    const firstFlight = !!(game.stats && game.stats.firstFlight);
    let short = [];
    try { short = Invest.short(); } catch (e) { short = []; }
    const hoursOf = (pred) => { const s = short.find(pred); return s ? Market.hoursText(s.hours) : ''; };
    const buildAct = (t) => ({ button: tr('Build it'), act: { type: 'tool', tool: t.id } });
    const cardAct = (b) => ({ button: tr('Open the card'), act: { type: 'card', id: b.id } });
    const moneyOnly = (c) => c.ok || (c.needs || [c.reason]).every((x) => Lacks.isMoney(x));

    // 1. an airline waits for the answer
    if (game.offer) {
      const o = game.offer;
      let worth = 0;
      try { worth = Invest.offer(o).accept.now; } catch (e) { worth = 0; }
      add({ id: 'offer', subject: 'offer', kind: 'offer', title: tr('Answer {airline}\'s offer', { airline: Airlines.label(o.airline) }), score: S.offer, price: 0,
        why: worth > 0 ? tr('Flights a day: {n}, about {money} a month', { n: o.flights, money: fmtMoney(worth) }) : tr('Flights a day: {n}', { n: o.flights }),
        button: tr('Airlines'), act: { type: 'screen', name: 'airlines' } });
    }

    // 2. the basics a not yet working airport lacks (only what is not already being built)
    const works = Market.works();
    if (!works.ok) {
      const TOOL = { terminal: 'terminalDom', stand: 'standC', runway: 'runway1800', tower: 'towerS', fire: 'fire' }, TYPE = { terminal: 'terminal', stand: 'standC', runway: 'runway', tower: 'towerS', fire: 'fire' };
      works.missing.forEach((key, i) => {
        const t = TOOL_BY_ID[TOOL[key]];
        if (!t || game.buildings.some((b) => b.build && b.type === TYPE[key])) return;
        add(Object.assign({ id: 'basic:' + key, subject: 'basic:' + key, kind: 'fix', title: tr('Build: {name}', { name: this.toolName(t) }), score: S.fix + 10 - i,
          why: tr('The airport does not work without it'), price: this.toolPrice(t) }, buildAct(t)));
      });
    }

    // 3. the terminals' bottlenecks at the busiest hour
    const RATE = { counters: DESK_RATE, lanes: LANE_RATE, booths: BOOTH_RATE }, LABEL = { counters: tr('Check-in counters'), lanes: tr('Security lanes'), booths: tr('Passport booths') };
    for (const b of Terminal.list()) {
      if (b.build) continue;
      let L;
      try { L = Market.terminalLoad(b); } catch (e) { continue; }
      if (!L.rows.some((r) => r.need > 0)) continue;
      const pct = (r) => Math.round(r.ratio * 100);
      for (const r of L.rows) {
        if (!RATE[r.res] || (r.state !== 'bad' && r.ratio < ADVICE_LOAD_TARGET)) continue;
        const want = Math.ceil(r.need / (RATE[r.res] * 60 * ADVICE_LOAD_TARGET)) - Terminal.usable(b, r.res), full = Terminal.buyPlan(b, r.res, want);
        if (want <= 0 || full.room <= 0 || full.stop === 'build') continue;
        // as many as the bottleneck needs; when the money covers fewer, those (the rest comes next time)
        const n = full.ok ? full.n : 1, all = Math.min(want, full.room);
        add({ id: 'desks:' + b.id + ':' + r.res, subject: 'term:' + b.id + ':' + r.res, kind: 'fix', title: tr('{what}: buy {n} more', { what: LABEL[r.res], n }), where: this.where(b),
          score: S.fix - (r.state === 'bad' ? 0 : 60) + Math.min(20, r.ratio * 10), price: n * full.unit,
          why: (r.state === 'bad' ? tr('{what}: {p} % of capacity at the busy hour, a queue forms', { what: r.label, p: pct(r) }) : tr('{what}: {p} % of capacity at the busy hour, getting full', { what: r.label, p: pct(r) }))
            + (n < all ? ' · ' + tr('{n} of {m} now', { n, m: all }) : ''),
          button: tr('Buy {n}', { n }), act: { type: 'buy', term: b.id, what: r.res, count: n } });
      }
      // the baggage: a hall (it earns nothing by itself, but the flights wait for the bags)
      const bags = L.rows.find((r) => r.res === 'bags');
      if (bags && bags.state === 'bad' && BUILDINGS.bagHall.unlock <= game.rank) {
        const t = TOOL_BY_ID.bagHall;
        add(Object.assign({ id: 'bags:' + b.id, subject: 'bags', kind: 'fix', title: tr('Build: {name}', { name: this.toolName(t) }), where: this.where(b), score: S.fix - 20,
          why: tr('{what}: {p} % of capacity at the busy hour, a queue forms', { what: bags.label, p: pct(bags) }), price: this.toolPrice(t) }, buildAct(t)));
      }
      // the hall: the next size or a refit — it holds the rank back (a payback within the limit makes it a 'pays' one)
      const hall = L.rows.find((r) => r.res === 'terminal');
      if (hall && hall.state === 'bad') {
        const what = tr('the hall of {term} is {p} % full at the busy hour', { term: this.where(b), p: pct(hall) });
        const exp = b.size < 2 ? expandCheck(b) : null, ref = b.size >= 1 ? upgradeCheck(b, 'refit') : null;
        if (exp && moneyOnly(exp)) {
          const inv = Invest.expand(b), pays = !!inv && inv.now.pays && inv.now.months <= ADVICE_PAYBACK_MAX;
          add(Object.assign({ id: 'expand:' + b.id, subject: 'expand:' + b.id, kind: pays ? 'pays' : 'rank', score: pays ? paysScore(inv.now.months) : S.rank + 5, pays: pays ? inv.now.months : null, gain: inv ? inv.profit : 0,
            title: tr('Expand {term} to {size}', { term: this.where(b), size: trIn('size', TERMINAL_SIZE_NAMES[b.size + 1]).toLowerCase() }),
            why: (pays ? tr('Pays back in {t}', { t: fmtMonths(inv.now.months, true) }) : this.holds()) + ': ' + what, price: Math.round(exp.cost) }, cardAct(b)));
        } else if (ref && ref.level < REFIT_MAX && moneyOnly(ref)) {
          add(Object.assign({ id: 'refit:' + b.id, subject: 'expand:' + b.id, kind: 'rank', score: S.rank, title: tr('Refit {term}: +{p} % capacity', { term: this.where(b), p: Math.round(REFIT_K * 100) }),
            why: this.holds() + ': ' + what, price: Math.round(ref.cost) }, cardAct(b)));
        }
      }
    }

    // 3b. (final pass: a passport control at 152 % with every booth bought had no card) a terminal short at its busiest hour with nothing left to buy there:
    // its own way out from the card (Market.terminalBest) — the next size, a refit, or another terminal of its kind when none of the kind has room
    for (const b of Terminal.list()) {
      if (b.build) continue;
      let L, B;
      try { L = Market.terminalLoad(b); } catch (e) { continue; }
      const w = L.worst;
      // (round 9 · 10: a large low-cost terminal at 222 % whose hall was the limit had no card, while the empty one beside it lacked its booths) the hall counts too
      if (L.state !== 'bad' || !w || w.res === 'bags' || (RATE[w.res] && Terminal.installed(b, w.res) < Terminal.max(b)[w.res])) continue;
      try { B = Market.terminalBest(b, L); } catch (e) { continue; }
      if (B.kind === 'expand' || B.kind === 'refit') {
        add(Object.assign({ id: B.kind + ':' + b.id, subject: 'expand:' + b.id, kind: 'fix', score: S.fix - 25, price: B.cost, where: this.where(b),
          title: B.kind === 'expand' ? tr('Expand {term} to {size}', { term: this.where(b), size: trIn('size', TERMINAL_SIZE_NAMES[b.size + 1]).toLowerCase() }) : tr('Refit {term}: +{p} % capacity', { term: this.where(b), p: Math.round(REFIT_K * 100) }),
          why: B.why }, cardAct(b)));
      } else if (B.kind === 'room' && B.noPassport) {
        // the emptier low-cost terminal of the kind has no passport booths: its booths let the foreign airlines move there
        const o = run.byId.get(B.term), p = o ? Terminal.buyPlan(o, 'booths', LCC_FIRST_BOOTHS) : null;
        if (p && p.room > 0 && p.stop !== 'build') {
          const n = p.n >= 1 ? p.n : Math.min(LCC_FIRST_BOOTHS, p.room);
          add({ id: 'desks:' + o.id + ':booths', subject: 'term:' + o.id + ':booths', kind: 'fix', title: tr('{what}: buy {n} more', { what: LABEL.booths, n }), where: this.where(o), score: S.fix - 25, price: n * p.unit,
            why: tr('{name}: {p} % at the busy hour and every booth bought; with booths here its foreign airlines can move', { name: this.where(b), p: Math.round(L.ratio * 100) }),
            button: tr('Buy {n}', { n }), act: { type: 'buy', term: o.id, what: 'booths', count: n } });
        }
      } else if (B.kind === 'another') {
        const t = BUILD_TOOLS.find((x) => x.type === 'terminal' && x.kind === b.kind);
        if (t && this.toolRank(t) <= game.rank) add(Object.assign({ id: 'another:' + b.kind, subject: 'terminal:' + b.kind + ':0', kind: 'fix', score: S.fix - 40, price: this.toolPrice(t), where: this.where(b),
          title: tr('Build: {name}', { name: this.toolName(t) }), why: B.why }, buildAct(t)));
      }
    }

    // 4. what holds the next rank back: the runway is full and there is room and the rank for another, a larger tower; a kind of passengers with no terminal
    if (firstFlight && short.some((s) => s.res === 'runway')) {
      const at = hoursOf((s) => s.res === 'runway'), rws = Runways.list();
      if (rws.length && rws.length < RUNWAYS_MAX && runwayCountRank(rws.length) <= game.rank && !Runways.idle().length && Runways.roomForAnother() === 'new') {
        const t = TOOL_BY_ID['runway' + Math.max(...rws.map((r) => r.len))];
        // (round 7 · Д+Е: the hold-up is always advised now, so its tool must be open) a longest-length tool its rank does not open yet is not advised
        if (t && this.toolRank(t) <= game.rank) add(Object.assign({ id: 'runway', subject: 'runway', kind: 'rank', score: S.rank, price: this.toolPrice(t),
          title: tr('Build: {name}', { name: tr(rws.length === 1 ? 'A second runway' : rws.length === 2 ? 'A third runway' : 'A fourth runway') }), why: this.holds() + ': ' + tr('the runway is full at {at}', { at }) }, buildAct(t)));
      }
      if (!game.buildings.some((b) => b.type === 'towerL') && BUILDINGS.towerL.unlock <= game.rank) {
        const t = TOOL_BY_ID.towerL;
        add(Object.assign({ id: 'towerL', subject: 'towerL', kind: 'rank', score: S.rank + 2, price: this.toolPrice(t), title: tr('Build: {name}', { name: this.toolName(t) }),
          why: this.holds() + ': ' + tr('the runway is full at {at}, a large tower adds half as many take-offs and landings again', { at }) }, buildAct(t)));
      }
    }
    if (firstFlight) {
      const left = Market.unservedByKind();
      for (const k of ['intl', 'lcc', 'dom']) {
        if (TERMINALS[k][0].unlock > game.rank || left[k] < HOLDUP_KIND_MIN || game.buildings.some((b) => b.type === 'terminal' && b.kind === k)) continue;
        const t = BUILD_TOOLS.find((x) => x.type === 'terminal' && x.kind === k);
        add(Object.assign({ id: 'kind:' + k, subject: 'terminal:' + k + ':0', kind: 'rank', score: S.rank + 1, price: this.toolPrice(t), title: tr('Build: {name}', { name: this.toolName(t) }),
          why: this.holds() + ': ' + tr('{n} passengers a day of this kind have nowhere to fly from', { n: fmtNum(Math.round(left[k] / 100) * 100) }) }, buildAct(t)));
      }
    }
    // … the runway lights when the busy hours are dark
    if (short.some((s) => s.res === 'lights') && BUILDINGS.runway.upgrades.lights.unlock <= game.rank) {
      const rw = Runways.list().find((r) => !(r.up && r.up.lights) && !r.build);
      if (rw) add(Object.assign({ id: 'lights', subject: 'lights', kind: 'fix', score: S.fix - 10, title: tr(BUILDINGS.runway.upgrades.lights.name),
        why: tr('Flights are lost in the dark at {at}', { at: hoursOf((s) => s.res === 'lights') }), price: upgradeCost(rw, BUILDINGS.runway.upgrades.lights) }, cardAct(rw)));
    }

    // 5. the owner's open asks that a purchase answers: the reward is the point
    for (const o of Asks.state().open) {
      const a = Asks.defOf(o);
      if (!a || Asks.progress(a, o).done) continue;
      const way = this.askWay(a.goal);
      if (!way) continue;
      // (round 7 · group B) an ask for teams is the same thing as the team advice (7a): one card, the better of the two
      const subj = a.goal.kind === 'level' && a.goal.lv === 1 ? 'team' : 'ask:' + a.id;
      add({ id: 'ask:' + a.id, subject: subj, kind: 'ask', title: Asks.text(a), score: S.ask + 50 * Math.min(1, way.price > 0 ? Asks.grant(a) / way.price : 1),
        why: tr('The owner\'s ask: a reward of {money}', { money: fmtMoney(Asks.grant(a)) }), price: way.price, button: way.button, act: way.act });
    }

    // 6. what pays back: buildings and terminal growth (Invest), the next system of a service (Systems.payback)
    if (firstFlight) {
      for (const { e, inv } of this.groups().pays) {
        if (inv.now.months > ADVICE_PAYBACK_MAX || !(e.price > 0)) continue;
        // round 6 · group 6: a runway tool whose place in the count (the third runway) waits for a higher rank is not advised yet, whatever its card says
        if (e.tool && TOOL_BY_ID[e.tool] && this.toolRank(TOOL_BY_ID[e.tool]) > game.rank) continue;
        let sub = '';
        try { const m = BuildInfo.of(e.type, e.o || {}).more; sub = m && m.need ? m.text : ''; } catch (err) { sub = ''; }
        const from = e.expand && e.grow ? this.growFrom(e) : null;
        // (final pass: two car parks took two of the three places) one subject per family: the car parks are one
        add(Object.assign({ id: 'pays:' + e.key, subject: from ? 'expand:' + from.id : e.type === 'terminal' ? 'terminal:' + e.o.kind + ':' + e.o.size : PARKING_PLACES[e.type] ? 'parking' : e.key, kind: 'pays', sub, pays: inv.now.months,
          title: from ? tr('Expand {term} to {size}', { term: this.where(from), size: trIn('size', TERMINAL_SIZE_NAMES[e.o.size]).toLowerCase() }) : tr('Build: {name}', { name: e.name }),
          score: paysScore(inv.now.months) - (inv.now.cond ? 30 : 0), price: Math.round(e.price), gain: inv.profit || 0,
          why: inv.now.cond ? tr('Pays back in {t}, if an airline comes', { t: fmtMonths(inv.now.months, true) }) : tr('Pays back in {t}', { t: fmtMonths(inv.now.months, true) }) },
        from ? cardAct(from) : { button: tr('Build it'), act: { type: 'tool', tool: e.tool } }));
      }
      for (const dom of Systems.ids()) {
        if (Systems.level(dom) < 1) continue;
        let p = null;
        try { p = Systems.payback(dom); } catch (err) { p = null; }
        if (!p || !p.now.pays || p.now.months > ADVICE_PAYBACK_MAX || Systems.locked(dom, p.to)) continue;
        add({ id: 'sys:' + dom, subject: 'sys:' + dom, kind: 'pays', where: '', title: tr('{what}: the next system', { what: tr(DOMAINS[dom].name) }), score: paysScore(p.now.months), pays: p.now.months, gain: p.now.saving || 0,
          why: tr('Saves {money} a month in wages: pays back in {t}', { money: fmtMoney(Math.round(p.now.saving)), t: fmtMonths(p.now.months, true) }), price: p.price, button: tr('Services'), act: { type: 'ops', dom, step: p.to } });
      }
    }
    // 7a. (round 7 · group B: "Best things to do now" never named the first team) a service still by hand that fills the tray: hire its team — the busiest one (Systems.busiest),
    // the first team above everything but an offer and the bottlenecks, a later one only when it takes ADVICE_TEAM_TASKS or more tasks a day off the tray
    {
      const busy = Systems.busiest(), first = !Systems.ids().some((k) => Systems.level(k) >= 1);
      if (busy && busy.n >= 1 && (first || busy.n >= ADVICE_TEAM_TASKS)) {
        const c = Systems.check(busy.dom, 1), name = tr(DOMAINS[busy.dom].name);
        if (c.ok || moneyOnly(c)) add({ id: 'team:' + busy.dom, subject: 'team', kind: 'fix', title: first ? tr('Hire your first team: {service}', { service: name }) : tr('Hire a team: {service}', { service: name }),
          score: first ? S.fix - 5 : S.pays + 40 + Math.min(40, busy.n), price: Math.round(c.cost),
          why: tr('−{n} task a day off your tray · then {money} a month|−{n} tasks a day off your tray · then {money} a month', { n: busy.n, money: fmtMoney(c.monthly.to) }), button: tr('Hire a team'), act: { type: 'ops', dom: busy.dom, step: 1 } });
      }
    }
    // 7. (round 6 · group 8) the technical service: failures are frequent and the next level would cut them
    if (TechService.open() && TechService.level() < SERVICE_LEVELS.length - 1 && Systems.list().length >= 2) {
      const lv = TechService.level(), c = TechService.check(lv + 1), a = TechService.forecast(lv), b = TechService.forecast(lv + 1), h = TechService.history();
      if (a.fails >= SERVICE_ADVICE_FAILS && h.n >= SERVICE_ADVICE_SEEN && (c.ok || moneyOnly(c)))
        add({ id: 'service:' + (lv + 1), subject: 'service', kind: 'fix', title: lv ? tr('Technical service: level {n}', { n: lv + 1 }) : tr('Technical service: fewer breakdowns'), score: S.fix - 30,
          why: tr('{n} breakdowns in the last {m} months; about {a} a year now, {b} with it, mended in {c} min instead of {d}', { n: h.n, m: h.months, a: Math.round(a.fails), b: Math.round(b.fails), c: b.fix, d: a.fix }),
          price: Math.round(c.cost), button: tr('Services'), act: { type: 'ops' } });
    }
    // 7b. (round 7 · Л) the backup servers: they would cut the services stopped a year by REDUND_ADVICE_STOPS or more (an integrated failure stops every
    // integrated service) and failures were really seen; the button opens their row
    if (Redundancy.offered()) {
      const c = Redundancy.check(true), e = Redundancy.effect(), h = TechService.history();
      if (e.a.stops - e.b.stops >= REDUND_ADVICE_STOPS && h.n >= SERVICE_ADVICE_SEEN && (c.ok || moneyOnly(c)))
        add({ id: 'backup', subject: 'backup', kind: 'fix', title: tr('Backup servers: fewer services stopped'), score: S.fix - 30,
          why: e.a.atOnce > 1 ? tr('One failure stops {x} services at once now, then only its own · services stopped a year {a} → {b}', { x: e.a.atOnce, count: e.a.atOnce, a: Math.round(e.a.stops), b: Math.round(e.b.stops) })
            : tr('Breakdowns a year {a} → {b}, then {money} a month', { a: Math.round(e.a.fails), b: Math.round(e.b.fails), money: fmtMoney(c.monthly.to) }),
          price: Math.round(c.cost), button: tr('Services'), act: { type: 'ops', dom: 'backup' } });
    }
    return out;
  },
  // the best `max` (ADVICE_TOP) recommendations, one per subject, best first (ties by money a month, then by id, so the order is the same every time).
  // Round 7 · Д+Е: what holds the rank back (kind 'rank', the hold-up Development's header names) is always among them — first when the money covers it now;
  // `passed` ({ id: visits }, the screen's game.ui.passed) drops a payback the player was shown ADVICE_PASS_MAX times and did not take to the folds
  top(max, passed) {
    const seen = new Set(), out = [], n = max || ADVICE_TOP;
    const list = this.candidates().filter((r) => !(r.kind === 'pays' && passed && (passed[r.id] || 0) >= ADVICE_PASS_MAX))
      .sort((a, b) => b.score - a.score || (b.gain || 0) - (a.gain || 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    const one = [];
    for (const r of list) { if (seen.has(r.subject)) continue; seen.add(r.subject); one.push(r); }
    const hold = one.find((r) => r.kind === 'rank');
    if (hold && hold.money === 'now' && one[0].kind !== 'offer') { one.splice(one.indexOf(hold), 1); one.unshift(hold); }
    for (const r of one) { out.push(r); if (out.length >= n) break; }
    if (hold && out.indexOf(hold) < 0) out[out.length - 1] = hold;
    return out;
  },
  // the next thing worth saving for: the quickest payback the money does not reach even in ADVICE_SOON_MONTHS (null with none)
  saving() {
    if (!(game.stats && game.stats.firstFlight)) return null;
    // (round 7 · Д+Е) the rank's hold-up the money does not reach is the thing to save for (candidates() keeps it in this.held)
    if (!this.held) this.candidates();
    const hold = (this.held || []).slice().sort((a, b) => b.score - a.score)[0];
    if (hold) return Object.assign({}, hold, { id: 'save:' + hold.id, subject: 'save' });
    let best = null;
    for (const { e, inv } of this.groups().pays) {
      if (inv.now.months > ADVICE_PAYBACK_MAX || !(e.price > 0) || this.afford(e.price).state || !e.tool) continue;
      if (TOOL_BY_ID[e.tool] && this.toolRank(TOOL_BY_ID[e.tool]) > game.rank) continue;
      if (!best || inv.now.months < best.inv.now.months) best = { e, inv };
    }
    if (!best) return null;
    return { id: 'save:' + best.e.key, subject: 'save', kind: 'pays', title: tr('Build: {name}', { name: best.e.name }), sub: '', price: Math.round(best.e.price), pays: best.inv.now.months, money: null, months: this.afford(best.e.price).months,
      why: tr('Pays back in {t}', { t: fmtMonths(best.inv.now.months, true) }), button: tr('Build it'), act: { type: 'tool', tool: best.e.tool } };
  },
  view(passed) { const top = this.top(ADVICE_TOP, passed); return { top, saving: top.some((r) => r.kind === 'rank') ? null : this.saving(), groups: this.groups() }; }
};
