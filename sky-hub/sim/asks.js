'use strict';

// Sky Hub — the owner's asks (SPEC.md › Рост аэропорта; the list in data/asks.js): one or two open at a time
// (ASKS_ACTIVE), the next in the list whose rank has come opening as one is done; each has a check and a progress
// (0..1 and a short text like "2 / 3"), and pays its grant (× the country's price level, the line `grant`) when it is
// done; one that cannot be done any more fails, one the player dismisses is skipped. Checked at dawn, every hour of the
// played day and at the night (the months-long ones count at the night). game.asks = { open: [{ id, since, run }],
// done: { id: { month, grant, failed?, skipped? } } }. Used by sim/month.js, Actions (dismissAsk) and the HUD's ask
// line (`list()`). Events: askNew { ask }, askDone { ask, grant }, askFailed { ask }.

const Asks = {
  state() {
    if (!game.asks) game.asks = { open: [], done: {} };
    return game.asks;
  },
  def(id) { return ASKS.find((a) => a.id === id) || null; },
  // the ask's line: its text through tr() with its number
  text(a) {
    const g = a.goal;
    const n = g.n !== undefined ? g.n : g.len !== undefined ? fmtNum(g.len) : g.min !== undefined ? g.min : g.cat !== undefined ? g.cat : '';
    return tr(a.text, { n });
  },
  grant(a) { return Math.round(a.grant * MIO * countryDef().price); },
  // the open asks for the HUD: [{ id, text, prog (0..1), progText, grant, since }]
  list() {
    const s = this.state();
    return s.open.map((o) => {
      const a = this.def(o.id);
      if (!a) return null;
      const p = this.progress(a, o);
      return { id: a.id, text: this.text(a), prog: p.prog, progText: p.text, grant: this.grant(a), since: o.since };
    }).filter(Boolean);
  },

  // ── the checks ──
  built(type, o) {
    return game.buildings.filter((b) => b.type === type && !b.build && (!o || ((!o.tkind || b.kind === o.tkind) && (o.size === undefined || b.size >= o.size)))).length;
  },
  airlines(g) {
    return Airlines.flying().filter((id) => (!g.intl || Airlines.intl(id)) && (!g.akind || AIRLINES[id].kind === g.akind)).length;
  },
  levels(lv) { return Systems.ids().filter((k) => Systems.level(k) >= lv).length; },
  flightsADay() { return Airlines.flying().reduce((s, id) => s + game.airlines[id].flights, 0); },   // without the season (A2)
  // { prog 0..1, text, done, failed }
  progress(a, o) {
    const g = a.goal, frac = (have, need) => ({ prog: clamp(have / need, 0, 1), text: fmtNum(Math.min(have, need)) + ' / ' + fmtNum(need), done: have >= need });
    switch (g.kind) {
      case 'firstFlight': {
        if (game.stats.firstFlight) return { prog: 1, text: '', done: true };
        const miss = Market.works().missing, m = miss.length;
        const names = { runway: tr('runway'), tower: tr('tower'), fire: tr('fire station'), terminal: tr('terminal'), stand: tr('stand') };
        return { prog: (5 - m) / 6, text: m ? tr('Missing: {list}', { list: miss.map((k) => names[k]).join(', ') }) : tr('Waiting for the first flight'), done: false };
      }
      case 'build': return frac(this.built(g.type, g), g.n);
      case 'upgrade': return frac(game.buildings.some((b) => !b.build && b.up && b.up[g.key]) ? 1 : 0, 1);
      case 'airlines': return frac(this.airlines(g), g.n);
      case 'level': return frac(this.levels(g.lv), g.n);
      case 'runwayLen': return frac(game.buildings.some((b) => b.type === 'runway' && !b.build && b.len >= g.len) ? 1 : 0, 1);
      case 'runways': return frac(Runways.list().filter((b) => !b.build).length, g.n);
      case 'moods': case 'meter': return frac((o && o.run) || 0, g.months);
      case 'fireBefore': {
        const came = Airlines.flying().some((id) => AIRLINES[id].kind === g.akind);
        const r = frac(fireCategory(), g.cat);
        if (!r.done && came) r.failed = true;
        return r;
      }
      case 'type': return frac(game.stats.types && game.stats.types[g.type] ? 1 : 0, 1);
      case 'flights': return frac(this.flightsADay(), g.n);
      case 'paxYear': return frac(Math.floor((game.paxYear || 0) / MIO), g.n);
      case 'ploughs': {
        const depot = game.buildings.find((b) => b.type === 'snowDepot' && !b.build);
        return frac(depot ? (depot.up && depot.up.ploughs) || 0 : 0, g.n);
      }
    }
    return { prog: 0, text: '', done: false };
  },
  // the night: the months-long asks count their months
  monthRun(a, o) {
    const g = a.goal;
    let ok = false;
    if (g.kind === 'moods') { const ids = Object.keys(game.airlines); ok = ids.length > 0 && ids.every((id) => game.airlines[id].mood >= g.min); }
    if (g.kind === 'meter') { const v = game.meters[g.key]; ok = v !== null && v !== undefined && v >= g.min; }
    o.run = ok ? (o.run || 0) + 1 : 0;
  },
  // can it open now (its rank, snow, not done)?
  opens(a) {
    const s = this.state();
    if (s.done[a.id] || s.open.some((o) => o.id === a.id)) return false;
    if (game.rank < a.rank) return false;
    if (a.after && !s.done[a.after]) return false;   // opens only once that ask is done (or skipped)
    if (a.snowOnly && !countryDef().snow) return false;
    if (a.goal.kind === 'fireBefore' && Airlines.flying().some((id) => AIRLINES[id].kind === a.goal.akind)) return false;
    if (a.goal.kind === 'meter' && a.goal.key === 'green' && game.meters.green === null) return false;
    return true;
  },
  fill() {
    const s = this.state();
    for (const a of ASKS) {
      if (s.open.length >= ASKS_ACTIVE) break;
      if (!this.opens(a)) continue;
      s.open.push({ id: a.id, since: game.month, run: 0 });
      GameEvents.emit('askNew', { ask: { id: a.id, text: this.text(a), grant: this.grant(a) } });
    }
  },
  // the checks → the asks done now [{ id, grant }]
  check(night) {
    if (!game) return [];
    const s = this.state(), out = [];
    for (const o of s.open.slice()) {
      const a = this.def(o.id);
      if (!a) { s.open = s.open.filter((x) => x !== o); continue; }
      if (night && (a.goal.kind === 'moods' || a.goal.kind === 'meter')) this.monthRun(a, o);
      const p = this.progress(a, o);
      if (p.done) {
        const grant = this.grant(a);
        Finance.earn('grant', grant);
        s.done[a.id] = { month: game.month, grant };
        s.open = s.open.filter((x) => x !== o);
        out.push({ id: a.id, grant });
        GameEvents.emit('askDone', { ask: { id: a.id, text: this.text(a) }, grant });
      } else if (p.failed) {
        s.done[a.id] = { month: game.month, grant: 0, failed: true };
        s.open = s.open.filter((x) => x !== o);
        GameEvents.emit('askFailed', { ask: { id: a.id, text: this.text(a) } });
      }
    }
    this.fill();
    return out;
  },
  // the player says no to an ask: it is skipped, the next one opens
  dismiss(id) {
    const s = this.state();
    if (!s.open.some((o) => o.id === id)) return { ok: false, reason: tr('No such ask') };
    s.open = s.open.filter((o) => o.id !== id);
    s.done[id] = { month: game.month, grant: 0, skipped: true };
    this.fill();
    return { ok: true, reason: null };
  }
};
