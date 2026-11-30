'use strict';

// Dev Life — sim/events.js: the event engine: conditions, rolling the cards of data/events.js by their `when`,
// card instances with their rolled params, applying effects (fx) and odds, answering a card (by the player, the
// autopilot or a timeout), the Life feed. Used by sim/clock.js (hook, hour), every sim module that changes the life
// for a reason (apply, feed, offer, test), ui/card.js (choose), the bot. Owner: session 1 · track A (core sim) — the
// engine; the cards are data/events.js. Contract: spec/contracts.md › Event cards, Conditions, Effects, The Life feed.
//
//   Events.test(conds) → bool     spec/contracts.md › Conditions; an unknown $name is false (warned once)
//   Events.apply(fx, why?)        spec/contracts.md › Effects; why = { card: id } | { text, params } (the meters'
//                                 causes), why.line names the money line (default: 'fun' out, 'gift' in)
//   Events.hook(name)             rolls the cards of a hook: day / week / month / birthday (the clock at midnight: the
//                                 card comes later that day at an hour of `when.hours` or EVENT_HOURS) — or any other
//                                 hook a module fires (examEve, session, graduation, jobStart, review, move …: the
//                                 card comes now). Scripted cards (`when.at`) come on their day; of the random ones at
//                                 most EVENTS_ROLLED_A_HOOK, picked by `weight` among those whose `chance` came up
//   Events.offer(cardId, params?, from?) → instance   a card now: it opens when nothing is open (a card that pauses)
//                                 or waits in S.events.queue (pause 'never', answered after `wait` days)
//   Events.choose(iid, choiceId, auto?) → bool   answers the open card or a waiting one; false when `needs` fails
//   Events.feed(k, text, params?, undo?)   a Life feed line (an English key + params, FEED_MAX kept)
//   Events.hour()                 the clock each hour: the cards due from S.events.later, the timeouts, the next card
//   Events.card(id) → the data/events.js card · Events.pending(id) → bool
//
// Who answers: a card that pauses opens in S.events.open and the clock stops (Clock.advance) until Events.choose; with
// S.autopilot.on, Autopilot.answer(instance) (S4·A) may answer it first — until that exists, the card's `auto` choice
// answers a card that is not pause: 'always'. A card that does not pause waits in S.events.queue; after its `wait` days
// the autopilot answers it, else its `ignore` choice (or its last one).
//
// S.events.later entries carry `from` ('roll' | 'script' | 'fx') so the instance keeps where it came from;
// fx `codex` / `term` / `achieve` emit `unlock` { kind, id } (a new Bus event: the UI keeps the collections across
// lives; an achievement only when Goals.achieve takes it as new, by its own id after the aliases); fx `subject` calls University.addProgress(subjectId, points) and fx `illness` Body.illness(id) when they
// exist (S2·A, S4·A); S.log.cards gets 'cardId:choiceId' strings. fx `deskBroke` (a desk item to the bin), `loses`
// ('laptop': Computer.loseLaptop), `gets` (a desk item, a home helper or furniture the card paid for) and `commute`
// (Home.setMeans) change the things the hero has; conditions `$owns` / `$ownsNone` read them. fx `startup` ('sell' |
// 'keep') is the answer to a buyer's offer for the hero's startup (Career.startupAnswer); fx `neglect` ('area:what': a
// warning's fix or a consequence's way back) goes to Neglect.act (sim/neglect.js). A card's param ['kid', i]
// takes the name of the i-th child (0 = the oldest) when the card comes; the condition $youngestAge is the youngest
// child's age in years, $expecting whether a baby is on the way.

const Events = (() => {
  let index = null;                       // hook → [cards]; built once from EVENT_CARDS
  const byId = {};
  const when = {};                        // card id → { from, to, at } in hours
  const warned = new Set();
  const paths = new Map();
  const has = (mod, fn) => !!mod && typeof mod[fn] === 'function';
  const CALENDAR = ['day', 'week', 'month', 'birthday'];
  const METER_FX = new Set(METER_IDS);
  const UNKNOWN = {};

  function warn(what) {
    if (warned.has(what)) return;
    warned.add(what);
    if (typeof console !== 'undefined') console.warn('Events: ' + what);
  }

  // the last hour of a 'YYYY' / 'YYYY-MM' / 'YYYY-MM-DD' period
  function endOf(s) {
    const p = String(s).split('-').map((x) => parseInt(x, 10));
    if (p.length === 1) return Cal.hourOf(p[0] + 1, 1, 1, 0) - 1;
    if (p.length === 2) return (p[1] === 12 ? Cal.hourOf(p[0] + 1, 1, 1, 0) : Cal.hourOf(p[0], p[1] + 1, 1, 0)) - 1;
    return Cal.hourOf(p[0], p[1], p[2], 0) + 23;
  }

  function build() {
    index = {};
    for (const c of EVENT_CARDS) {
      byId[c.id] = c;
      const w = c.when || {};
      when[c.id] = { from: w.from ? Cal.parse(w.from) : -Infinity, to: w.to ? endOf(w.to) : Infinity, at: w.at ? Cal.parse(w.at) : null };
      const hook = w.at ? 'day' : (w.on || 'day');
      (index[hook] = index[hook] || []).push(c);
    }
  }
  function card(id) { if (!index) build(); return byId[id] || null; }

  function ensure() {
    const E = S.events;
    for (const k of ['queue', 'later', 'feed']) if (!Array.isArray(E[k])) E[k] = [];
    for (const k of ['seen', 'last']) if (!E[k] || typeof E[k] !== 'object') E[k] = {};
    if (E.open === undefined) E.open = null;
  }

  // ── conditions ──

  function has1(x) {
    switch (x) {
      case 'partner': return !!S.people.partner;
      case 'kids': return S.people.kids.length > 0;
      case 'pet': return !!S.people.pet;
      case 'car': return S.home.commute.means === 'car';
      case 'backup': return S.computer.backup !== 'none';
      case 'ups': return !!S.computer.ups;
      case 'diploma': return !!S.uni.diploma;
      case 'master': return S.uni.degree === 'master' && !!S.uni.diploma;
      case 'desktop': return S.computer.machines.some((m) => m.kind === 'desktop');
      case 'mac': return S.computer.machines.some((m) => m.kind === 'mac');
      case 'laptop': return has(Computer, 'portable') && Computer.portable(Computer.main());   // the computer in use goes with the hero
      default: warn('unknown $has ' + x); return false;
    }
  }

  // ['$owns', id, …]: the hero has one of these things — a desk item (on the desk, in the extras or kept at home), a
  // piece of furniture or a home helper (a card never offers to buy what is already there)
  function owns(id) {
    const D = S.desk || {}, H = S.home || {};
    const inList = (l) => Array.isArray(l) && l.indexOf(id) >= 0;
    return Object.values(D.items || {}).indexOf(id) >= 0 || inList(D.extras) || inList(D.stored) || inList(H.furniture) || inList(H.helpers);
  }

  function derived(name) {
    if (name.indexOf('$skill.') === 0) { const s = S.skills[name.slice(7)]; return s ? s.lvl : UNKNOWN; }
    const a = Cal.at(S.hour);
    switch (name) {
      case '$age': return State.age();
      case '$year': return a.y;
      case '$month': return a.m;
      case '$dow': return a.dow;
      case '$hourOfDay': return a.h;
      case '$chapter': return S.chapter;
      case '$student': return S.uni.status === 'studying';
      case '$employed': return !!S.job;
      case '$title': return S.job ? S.job.title : null;
      case '$focus': return S.calc.focus;
      case '$worth': return Money.worth();
      case '$monthIncome': {
        const h = S.money.history;
        const m = h.length ? h[h.length - 1].in : S.money.month.in;
        let n = 0;
        for (const k of Object.keys(m)) n += m[k];
        return n;
      }
      case '$kids': return S.people.kids.length;
      case '$youngestAge': {          // the youngest child's age in whole years (no child: unknown, so false)
        const k = S.people.kids;
        return k.length ? Cal.age(k[k.length - 1].born, S.hour) : UNKNOWN;
      }
      case '$expecting': return !!S.people.expecting;   // a baby on the way
      case '$partnerStage': return S.people.partner ? S.people.partner.stage : null;
      case '$homeKind': return S.home.id;
      case '$tenant': return typeof Home !== 'undefined' && typeof Home.tenants === 'function' && Home.tenants().length > 0;   // a home of the hero's rented out, the tenant living there
      default: warn('unknown ' + name); return UNKNOWN;
    }
  }

  function value(path) {
    if (path[0] === '$') return derived(path);
    let p = paths.get(path);
    if (!p) { p = path.split('.'); paths.set(path, p); }
    let v = S;
    for (const k of p) {
      if (v === null || v === undefined) return UNKNOWN;
      v = v[k];
    }
    return v === undefined ? UNKNOWN : v;
  }

  function one(c) {
    if (!Array.isArray(c) || !c.length) return false;
    if (c[0] === '$any') return c.slice(1).some(one);
    if (c[0] === '$has') return has1(c[1]);
    if (c[0] === '$not') return !has1(c[1]);
    if (c[0] === '$owns') return c.slice(1).some(owns);
    if (c[0] === '$ownsNone') return !c.slice(1).some(owns);
    const l = value(c[0]);
    if (l === UNKNOWN) return false;
    const r = c[2];
    switch (c[1]) {
      case '==': return l === r;
      case '!=': return l !== r;
      case '<': return l < r;
      case '<=': return l <= r;
      case '>': return l > r;
      case '>=': return l >= r;
      case 'in': return Array.isArray(r) && r.indexOf(l) >= 0;
      case '!in': return Array.isArray(r) && r.indexOf(l) < 0;
      default: warn('unknown op ' + c[1]); return false;
    }
  }

  function test(conds) {
    if (!conds || !conds.length) return true;
    for (const c of conds) if (!one(c)) return false;
    return true;
  }

  // ── rolling ──

  function pending(id) {
    const E = S.events;
    if (E.open && E.open.id === id) return true;
    for (const i of E.queue) if (i.id === id) return true;
    for (const l of E.later) if (l.card === id) return true;
    return false;
  }

  function eligible(c, day) {
    const w = c.when || {};
    const t = when[c.id];
    if (S.hour < t.from || S.hour > t.to) return false;
    if (w.dow && w.dow.indexOf(Cal.dow(day)) < 0) return false;
    if (w.once && S.events.seen[c.id]) return false;
    const cd = w.cooldownDays === undefined ? EVENT_COOLDOWN_DAYS : w.cooldownDays;
    const last = S.events.last[c.id];
    if (last !== undefined && S.hour - last < cd * 24) return false;
    if (pending(c.id)) return false;
    return test(w.if);
  }

  function schedule(c, from, calendar) {
    if (!calendar) { offer(c.id, null, from); return; }
    const hrs = (c.when && c.when.hours) || EVENT_HOURS;
    const at = Math.floor(S.hour / 24) * 24 + Rng.int(hrs[0], Math.max(hrs[0], Math.min(23, hrs[1])));
    S.events.later.push({ card: c.id, at: Math.max(at, S.hour), from });
  }

  function hook(name) {
    if (!index) build();
    const list = index[name];
    if (!list || !list.length) return;
    const day = Math.floor(S.hour / 24);
    const calendar = CALENDAR.indexOf(name) >= 0;
    const hits = [];
    for (const c of list) {
      const t = when[c.id];
      if (t.at !== null) {
        if (Math.floor(t.at / 24) === day && !(c.when.once !== false && S.events.seen[c.id]) && !pending(c.id) && test(c.when.if)) schedule(c, 'script', calendar);
        continue;
      }
      if (!(c.when && c.when.chance > 0) || !eligible(c, day)) continue;
      if (Rng.chance(c.when.chance)) hits.push(c);
    }
    for (let n = 0; n < EVENTS_ROLLED_A_HOOK && hits.length; n++) {
      const c = hits.length === 1 ? hits[0] : Rng.weighted(hits, (x) => (x.when.weight === undefined ? 1 : x.when.weight));
      hits.splice(hits.indexOf(c), 1);
      schedule(c, 'roll', calendar);
    }
  }

  function rollParams(spec) {
    const out = {};
    if (!spec) return out;
    for (const k of Object.keys(spec)) {
      const s = spec[k];
      if (!Array.isArray(s)) { out[k] = s; continue; }
      if (s[0] === 'int') out[k] = Rng.int(s[1], s[2]);
      else if (s[0] === 'range') out[k] = Math.round(Rng.range(s[1], s[2]));
      else if (s[0] === 'pick') out[k] = Rng.pick(s[1]);
      else if (s[0] === 'kid') { const kid = S.people.kids[s[1] || 0]; out[k] = kid ? kid.name : ''; }   // a child's name, the oldest first
      else out[k] = s;
    }
    return out;
  }

  const pauseOf = (c) => c.pause || 'important';

  function offer(cardId, params, from) {
    const c = card(cardId);
    if (!c) { warn('no card ' + cardId); return null; }
    const inst = { iid: State.id('c'), id: c.id, at: S.hour, params: params || rollParams(c.params), from: from || 'fx' };
    S.events.last[c.id] = S.hour;
    S.events.queue.push(inst);
    if (pauseOf(c) === 'never') feed('card', c.title, Object.assign({}, inst.params, { card: c.id }));
    pump();
    return inst;
  }

  // a choice the autopilot (or the timeout) gives, or null: the card waits for the player
  function autoChoice(inst, c, timedOut) {
    const ok = (ch) => ch && (!ch.needs || test(ch.needs));
    if (S.autopilot.on) {
      if (has(Autopilot, 'answer')) {
        const id = Autopilot.answer(inst);
        if (id) return id;
      } else if (timedOut || pauseOf(c) !== 'always') {
        const a = (c.choices || []).find((ch) => ch.auto && ok(ch));
        if (a) return a.id;
      }
    }
    if (!timedOut) return null;
    if (c.ignore && ok((c.choices || []).find((ch) => ch.id === c.ignore))) return c.ignore;
    const list = (c.choices || []).filter(ok);
    return list.length ? list[list.length - 1].id : null;
  }

  // opens the next card that pauses when nothing is open (the autopilot may answer it first)
  function pump() {
    const E = S.events;
    while (!E.open) {
      const i = E.queue.findIndex((x) => { const c = card(x.id); return c && pauseOf(c) !== 'never'; });
      if (i < 0) return;
      const inst = E.queue[i];
      const c = card(inst.id);
      const auto = autoChoice(inst, c, false);
      if (auto) { answer(inst, c, auto, true); continue; }
      E.queue.splice(i, 1);
      E.open = inst;
      Bus.emit('cardOpen', { iid: inst.iid, id: inst.id, pause: pauseOf(c) });
    }
  }

  // ── effects ──

  function resolve(v, params) {
    if (typeof v === 'string') {
      if (v.indexOf('{') < 0) return v;
      const s = v.replace(/\{(\w+)\}/g, (a, k) => (params && params[k] !== undefined ? params[k] : a));
      const n = Number(s);
      return s.trim() !== '' && isFinite(n) ? n : s;
    }
    if (Array.isArray(v)) return v.map((x) => resolve(x, params));
    if (v && typeof v === 'object') {
      const o = {};
      // a key may be a param too: subject: { '{subject}': 10 } (the subject the hook passed); it stays a string
      const key = (k) => (k.indexOf('{') < 0 ? k : k.replace(/\{(\w+)\}/g, (a, p) => (params && params[p] !== undefined ? String(params[p]) : a)));
      for (const k of Object.keys(v)) o[key(k)] = resolve(v[k], params);
      return o;
    }
    return v;
  }

  // fx.hours: the free hours a card takes today — from hobby, then friends, then sleep: their effects are taken back
  function takeHours(n) {
    let left = n;
    const plan = Routine.planFor(Math.floor(S.hour / 24));
    for (const act of ['hobby', 'friends', 'sleep']) {
      if (left <= 0) break;
      const t = Math.min(left, Math.max(0, (plan[act] || 0) - (act === 'sleep' ? SLEEP_MIN_H : 0)));
      if (t > 0) { Meters.undoHours(act, t); left -= t; }
    }
  }

  const clamp100 = (x) => Math.max(0, Math.min(100, x));
  const num = (x) => (typeof x === 'number' && isFinite(x) ? x : 0);

  function apply(fx, why) {
    if (!fx) return;
    const w = why || {};
    const cause = w.card ? { text: '{card}', params: { card: w.card } } : (w.text ? { text: w.text, params: w.params || {} } : null);
    for (const k of Object.keys(fx)) {
      const v = fx[k];
      if (METER_FX.has(k)) { Meters.add(k, num(v), cause); continue; }
      switch (k) {
        case 'money':
        case 'moneyNow': {
          const kr = k === 'money' ? Money.price(Math.abs(num(v))) : Math.round(Math.abs(num(v)));
          if (num(v) < 0) Money.bill(w.line || 'fun', kr); else Money.add(w.line || 'gift', kr);
          break;
        }
        case 'xp': for (const s of Object.keys(v || {})) Skills.addXp(s, num(v[s])); break;
        case 'subject': if (has(University, 'addProgress')) for (const s of Object.keys(v || {})) University.addProgress(s, num(v[s])); break;
        case 'perf': if (S.job) S.job.performance = clamp100((S.job.performance || 0) + num(v)); break;
        case 'rep': S.career.reputation = clamp100(S.career.reputation + num(v)); break;
        case 'weightKg': S.hero.weightKg = Math.round((S.hero.weightKg + num(v)) * 1000) / 1000; break;
        case 'burnout': S.body.burnout = clamp100(S.body.burnout + num(v)); break;
        case 'sleepDebt': S.body.sleepDebt = Math.max(0, Math.min(SLEEP_DEBT_MAX, S.body.sleepDebt + num(v))); break;
        case 'hours': takeHours(num(v)); break;
        case 'flag':
          Object.assign(S.flags, v || {});
          // a kid's choice or the help when they leave (the 🧸 Kids view's cards) applies at once, not on the next game
          // hour: with the game paused the view shows the new choice (session 8)
          if ((S.flags.kidPick || S.flags.kidHelp) && typeof Kids !== 'undefined' && has(Kids, 'flags')) Kids.flags();
          break;
        case 'queue':
          for (const q of [].concat(v || [])) {
            if (q && q.card) S.events.later.push({ card: q.card, at: S.hour + Math.round(num(q.days) * 24) + Math.round(num(q.hours)), from: 'fx' });
          }
          break;
        case 'codex': case 'term': Bus.emit('unlock', { kind: k, id: v }); break;
        case 'achieve': {
          // only a new one unlocks: Goals.achieve is false when it is held already, unknown or the life is cheated
          const id = has(Goals, 'achieve') && Goals.ALIAS ? Goals.ALIAS[v] || v : v;
          if (!has(Goals, 'achieve') || Goals.achieve(v)) Bus.emit('unlock', { kind: 'achieve', id });
          break;
        }
        case 'illness': if (has(Body, 'illness')) Body.illness(v); break;
        case 'special': if (v && v.kind) Routine.special(v.kind, num(v.days) || 1, v.place); break;
        // things a card breaks, loses or gives: a desk item to the bin (its slot), the laptop in use gone (a company
        // laptop instead: the job replaces it, the boss frowns), a thing the card paid for, the way to work
        case 'deskBroke': if (has(Computer, 'deskBreak')) Computer.deskBreak(String(v)); break;
        case 'loses':
          if (v === 'laptop' && has(Computer, 'loseLaptop') && !Computer.loseLaptop() && S.job) {
            S.job.performance = clamp100((S.job.performance || 0) - LOST_WORK_LAPTOP_PERF);
            feed('life', 'The company gives you a new laptop', {});
          }
          break;
        case 'gets':
          for (const id of [].concat(v || [])) {
            if (typeof DESK_ITEMS !== 'undefined' && DESK_ITEMS.some((d) => d.id === id)) { if (has(Computer, 'deskGive')) Computer.deskGive(id); }
            else if (typeof HOME_HELPERS !== 'undefined' && HOME_HELPERS[id]) { if (has(Home, 'buyHelper')) Home.buyHelper(id, false); }
            else if (has(Home, 'buyFurniture')) Home.buyFurniture(id, false);
          }
          break;
        case 'commute': if (has(Home, 'setMeans')) Home.setMeans(String(v)); break;
        case 'startup': if (has(Career, 'startupAnswer')) Career.startupAnswer(String(v)); break;
        // a warning's fix or a consequence's way back (sim/neglect.js: 'area:what')
        case 'neglect': if (has(Neglect, 'act')) Neglect.act(String(v)); break;
        case 'feed': if (Array.isArray(v)) feed('life', v[0], v[1] || {}); else if (v) feed('life', String(v), {}); break;
        case 'open': {
          const s = String(v), i = s.indexOf(':');
          Bus.emit('open', { what: i < 0 ? s : s.slice(0, i), arg: i < 0 ? null : s.slice(i + 1) });
          break;
        }
        default: warn('unknown fx ' + k);
      }
    }
  }

  // ── answering ──

  function answer(inst, c, choiceId, auto) {
    const E = S.events;
    if (E.open === inst) E.open = null;
    const qi = E.queue.indexOf(inst);
    if (qi >= 0) E.queue.splice(qi, 1);
    const ch = (c.choices || []).find((x) => x.id === choiceId);
    const why = { card: inst.id, line: c.line };   // a card's money goes to its own line (`line`), else 'fun' / 'gift'
    if (ch) {
      apply(resolve(ch.fx, inst.params), why);
      for (const o of ch.odds || []) if (Rng.chance(o.p)) apply(resolve(o.fx, inst.params), why);
    }
    E.seen[inst.id] = (E.seen[inst.id] || 0) + 1;
    S.log.cards.push(inst.id + ':' + choiceId);
    const p = Object.assign({}, inst.params, { card: inst.id, choice: choiceId });
    const undo = auto ? { card: inst.id, choice: choiceId } : null;
    // a card that does not pause got its line when it came (offer): that line takes the answer, no second one
    const arrived = pauseOf(c) === 'never' ? arrivalLine(inst) : null;
    if (arrived) Object.assign(arrived, { k: auto ? 'auto' : 'card', p, undo });
    else feed(auto ? 'auto' : 'card', c.title, p, undo);
    Bus.emit('cardDone', { iid: inst.iid, id: inst.id, choice: choiceId, auto: !!auto });
  }

  function choose(iid, choiceId, auto) {
    const E = S.events;
    const inst = E.open && E.open.iid === iid ? E.open : E.queue.find((x) => x.iid === iid);
    if (!inst) return false;
    const c = card(inst.id);
    if (!c) return false;
    const ch = (c.choices || []).find((x) => x.id === choiceId);
    if (!ch || (ch.needs && !test(ch.needs))) return false;
    answer(inst, c, choiceId, !!auto);
    pump();
    return true;
  }

  function hour() {
    const E = S.events;
    if (E.later.length) {
      const due = E.later.filter((l) => l.at <= S.hour);
      if (due.length) {
        E.later = E.later.filter((l) => l.at > S.hour);
        for (const l of due) offer(l.card, null, l.from || 'fx');
      }
    }
    for (let i = 0; i < E.queue.length; i++) {
      const inst = E.queue[i];
      const c = card(inst.id);
      if (!c) { E.queue.splice(i--, 1); continue; }
      if (pauseOf(c) !== 'never') continue;
      const wait = (c.wait === undefined ? EVENT_WAIT_DAYS : c.wait) * 24;
      if (S.hour - inst.at < wait) continue;
      const id = autoChoice(inst, c, true);
      if (id) { answer(inst, c, id, true); i--; }
      else { E.queue.splice(i--, 1); E.seen[inst.id] = (E.seen[inst.id] || 0) + 1; }
    }
    pump();
  }

  // ── the Life feed ──

  function feed(k, t, p, undo) {
    const entry = { h: S.hour, k, t, p: p || {}, undo: undo || null };
    const f = S.events.feed;
    f.push(entry);
    while (f.length > FEED_MAX) f.shift();
    Bus.emit('feed', { entry });
    return entry;
  }
  // the line a waiting card got when it came: the 'card' line of its id and hour, not answered yet
  function arrivalLine(inst) {
    const f = S.events.feed;
    for (let i = f.length - 1; i >= 0 && f[i].h >= inst.at; i--) {
      const e = f[i];
      if (e.h === inst.at && e.k === 'card' && e.p && e.p.card === inst.id && e.p.choice === undefined) return e;
    }
    return null;
  }

  return { ensure, test, apply, hook, offer, choose, hour, feed, card, pending, resolve };
})();
