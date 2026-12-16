'use strict';

// Sky Hub — the owner's asks (SPEC.md › Airport growth; the list in data/asks.js): one or two open at a time
// (ASKS_ACTIVE), the next in the list whose rank has come opening as one is done; each has a check and a progress
// (0..1 and a short text like "2 / 3"), and pays its grant (× the country's price level, the line `grant`) when it is
// done; one that cannot be done any more fails, one the player dismisses is skipped. Checked at dawn, every hour of the
// played day and at the night (the months-long ones count at the night). game.asks = { open: [{ id, since, run, best,
// moved, def? }], done: { id: { month, grant, failed?, skipped?, postponed? } }, later: [{ id, month, dismissed? }],
// endless: n }. Round 3 · LATE: asks do not block each other — an ask of rank ASK_STALE_RANK or more (every rank; round 4 · D18; the first ask, ASK_STALE_EXEMPT, never) whose progress has
// not moved for ASK_STALE_MONTHS is postponed to `later` (a dismissed one goes there too, to be taken again: `take`), a
// postponed one comes back by itself after ASK_RETRY_MONTHS when no fresh ask can open; with nothing left from rank
// FINALE_RANK the owner asks something new from the airport as it is (data/asks.js ASK_ENDLESS: an open entry then
// carries its own `def`), so the list is never empty. paxYear / flights asks marked `scale` are the goal × the site's
// share (Ranks.k). Used by sim/month.js, Actions (dismissAsk, takeAsk) and the HUD's ask line (`list()`, `laterList()`).
// Events: askNew { ask }, askDone { ask, grant, later? } (later: a put-off ask found done at the night, round 7 · A6), askFailed { ask }, askLater { ask }.
// Round 7 · group B: an ask's detail on the ask line — its why, how to do it (`how`, else the data's how line) and where "Show me" goes (`target`:
// { type: 'tool' | 'card' | 'ops' | 'screen' | 'meter' | 'mode' | 'prog', … }); the first ask's parts (`parts`: the five basics, done / building / broken / missing,
// shown as icons with ticks on a phone); an ask marked `now` (the first team) takes a place as soon as its rank comes, like the fuel ask at 'works'.

const Asks = {
  state() {
    if (!game.asks) game.asks = { open: [], done: {}, later: [], endless: 0 };
    const s = game.asks;
    if (!s.later) s.later = [];
    if (!s.endless) s.endless = 0;
    return s;
  },
  def(id) { return ASKS.find((a) => a.id === id) || null; },
  // the definition of an open entry (an endless ask carries its own)
  defOf(o) { return o.def || this.def(o.id); },
  // the goal's number: scaled by the site for the big-airport goals
  goalN(a) {
    const g = a.goal;
    if (g.scale && (g.kind === 'paxYear' || g.kind === 'flights')) {
      const step = g.kind === 'flights' ? 10 : 1;
      return Math.max(step, Math.round(g.n * Ranks.k() / step) * step);
    }
    return g.n;
  },
  // the ask's line: its text through tr() with its number
  params(a) {
    const g = a.goal, gn = this.goalN(a);
    return { n: gn !== undefined ? gn : g.len !== undefined ? fmtNum(g.len) : g.min !== undefined ? g.min : g.cat !== undefined ? g.cat : '' };
  },
  text(a) { return tr(a.text, this.params(a)); },
  // (round 7 · group B) the detail's longer reason and its how line from the data ('' when it has none)
  why(a) { return a.why ? tr(a.why, this.params(a)) : ''; },
  howText(a) { return a.how ? tr(a.how, this.params(a)) : ''; },
  // (round 9 · 20) from rank ASK_LATE_RANK at least ASK_LATE_GRANT_MONTHS months of what the airport earns: a rank-6 grant of 300 M was a third of a month there
  grant(a) {
    if (a.abs !== undefined) return a.abs;
    const base = Math.round(a.grant * MIO * countryDef().price);
    return a.rank >= ASK_LATE_RANK ? Math.max(base, Math.round(Finance.earned() * ASK_LATE_GRANT_MONTHS / MIO) * MIO) : base;
  },
  // the open asks for the HUD: [{ id, text, prog (0..1), progText, grant, since }]
  list() {
    const s = this.state();
    return s.open.map((o) => {
      const a = this.defOf(o);
      if (!a) return null;
      const p = this.progress(a, o);
      return { id: a.id, text: this.text(a), prog: p.prog, progText: p.text, grant: this.grant(a), since: o.since, how: p.done ? [] : this.how(a),
        why: this.why(a), howText: this.howText(a), target: p.done ? null : this.target(a), parts: a.goal.kind === 'firstFlight' && !p.done ? this.parts() : null };
    }).filter(Boolean);
  },
  // the postponed and the dismissed asks, to take again: [{ id, text, grant, dismissed, since, met }] (met: done already, paid at the night)
  laterList() {
    const s = this.state();
    return s.later.map((l) => { const a = this.def(l.id); return a ? { id: a.id, text: this.text(a), grant: this.grant(a), dismissed: !!l.dismissed, since: l.month, met: this.met(l) } : null; }).filter(Boolean);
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
  // the number a months-long goal is about now: a meter's value, or the lowest mood of the airlines (null: nothing to show)
  meterNow(g) {
    if (g.kind === 'moods') {
      const ids = Object.keys(game.airlines);
      return ids.length ? Math.round(Math.min.apply(null, ids.map((id) => game.airlines[id].mood))) : null;
    }
    const v = game.meters[g.key];
    return v === null || v === undefined ? null : Math.round(v);
  },
  // what the smallest working airport still lacks, in words (track C): Market.works() counts only what is built, so a
  // runway or a terminal in its nights shows as "under construction", and a built terminal that cannot work (no road, no
  // apron, not joined to a runway) says why. → { missing: ['no control tower'], building: ['runway (2 nights)'],
  // broken: ['terminal: no road'], n (parts still missing in all), building: n under construction }
  gaps() {
    const works = Market.works(), out = { missing: [], building: [], ready: [], broken: [], parts: works.missing.length, ok: works.ok };
    const KIND = {
      terminal: { types: ['terminal'], name: 'terminal', no: 'no terminal' },
      stand: { types: Object.keys(STAND_TYPES), name: 'stands', no: 'no stands' },
      runway: { types: ['runway'], name: 'runway', no: 'no runway' },
      tower: { types: ['towerS', 'towerL'], name: 'control tower', no: 'no control tower' },
      fire: { types: ['fire'], name: 'fire station', no: 'no fire station' }
    };
    const when = (n) => (n === 1 ? tr('1 night') : tr('{n} nights', { n }));
    for (const key of works.missing) {
      const K = KIND[key], bs = game.buildings.filter((b) => K.types.indexOf(b.type) >= 0);
      const under = bs.filter((b) => b.build && !Construction.working(b));
      const done = bs.filter((b) => !b.build);
      if (key === 'terminal' && done.length) {          // built, but it cannot work yet
        const t = done[0], lacks = terminalLacks(needsWarnings('terminal', t, t.dir, t));
        out.broken.push(tr('terminal: {list}', { list: lacks.length ? lacks.join(', ') : tr('not working') }));
      } else if (key === 'stand' && done.length) {      // stands, but none joined to a runway (before any runway the "no runway" says it)
        // (round 8) … or stands at a terminal still built: they open with it, and the terminal's own line says when
        if (done.some((b) => { const e = Stands.edge(b); return e && !e.open && e.built; })) continue;
        if (game.buildings.some((b) => b.type === 'runway')) out.broken.push(tr('stands: no taxiway to a runway'));
      } else if (under.length) {
        const left = Math.min.apply(null, under.map((b) => b.build.left));
        out.building.push(tr('{what} ({when})', { what: tr(K.name), when: when(left) }));
        out.ready.push(tr('{what} will be ready in {when}', { what: tr(K.name), when: when(left) }));
      } else out.missing.push(tr(K.no));
    }
    return out;
  },
  // (round 7 · group B) the five basics of a working airport, each 'done' | 'building' | 'broken' (built, but it cannot work yet) | 'missing': [{ key, state }]
  parts() {
    const works = Market.works(), out = [];
    for (const key of ['terminal', 'stand', 'runway', 'tower', 'fire']) {
      if (works.missing.indexOf(key) < 0) { out.push({ key, state: 'done' }); continue; }
      const types = key === 'terminal' ? ['terminal'] : key === 'stand' ? Object.keys(STAND_TYPES) : key === 'runway' ? ['runway'] : key === 'tower' ? ['towerS', 'towerL'] : ['fire'];
      const bs = game.buildings.filter((b) => types.indexOf(b.type) >= 0);
      out.push({ key, state: bs.some((b) => !b.build) ? 'broken' : bs.some((b) => b.build) ? 'building' : 'missing' });
    }
    // (final pass: five ticks and no reward) the sixth step is the first flight: an offer to accept (missing), an airline on its way (building)
    out.push({ key: 'flight', state: game.stats && game.stats.firstFlight ? 'done' : works.ok && !game.offer && Object.keys(game.airlines).length ? 'building' : 'missing' });
    return out;
  },
  // (round 7 · group B, docs/game-ui.md rule 5) where the ask's "Show me" goes (data/asks.js `show`): an act of the same kinds as the advice's (sim/advice.js),
  // plus 'meter' (the meters' pop-up at a meter), 'mode' (a map mode) and 'prog' (the grand programmes); null when there is nowhere to go now
  target(a) {
    const sh = a.show || {};
    // (final pass: the A380 ask's Show me opened Airlines while fire category 10 was missing) an airline or aircraft goal goes to the place of its first
    // missing part (the card that sells the fire truck, lengthens the runway …); Airlines only when nothing is missing
    const miss = this.missing(a);
    if (miss.length) { const t = this.needTarget(miss[0]); if (t) return t; }
    if (sh.first) {
      const TOOL = { terminal: 'terminalDom', stand: 'standC', runway: 'runway1800', tower: 'towerS', fire: 'fire' }, p = this.parts().find((x) => x.state === 'missing');
      if (p && TOOL[p.key]) return { type: 'tool', tool: TOOL[p.key] };
      return Market.works().ok && game.offer ? { type: 'screen', name: 'airlines' } : null;   // (final pass) the basics stand: the offer
    }
    if (sh.card) { const b = this.cardOf(sh); if (b) return { type: 'card', id: b.id }; }
    if (sh.tool === 'runway') { const rws = Runways.list(); return { type: 'tool', tool: 'runway' + (rws.length ? Math.max(...rws.map((r) => r.len)) : 1800) }; }
    // (round 9 · 5) a building that works beside a taxiway or the apron (the fuel farm, the snow depot): its tool and the nearest free place where it works
    // (spotFor), or, with none on the land as it is, the taxiway tool — the ask's how line says to draw one out to a free place first
    if (sh.tool && TOOL_BY_ID[sh.tool] && BUILDINGS[TOOL_BY_ID[sh.tool].type] && !BUILDINGS[TOOL_BY_ID[sh.tool].type].onApron && (BUILDINGS[TOOL_BY_ID[sh.tool].type].needs || []).indexOf('taxi') >= 0) {
      const at = spotFor(sh.tool);
      return at ? { type: 'tool', tool: sh.tool, at } : { type: 'tool', tool: 'taxiway' };
    }
    if (sh.tool) return TOOL_BY_ID[sh.tool] ? { type: 'tool', tool: sh.tool } : null;
    if (sh.ops) return Object.assign({ type: 'ops' }, this.opsAt(sh.ops));
    if (sh.screen) return { type: 'screen', name: sh.screen };
    if (sh.meter) return { type: 'meter', key: sh.meter };
    if (sh.mode) return { type: 'mode', mode: sh.mode };
    if (sh.prog) return { type: 'prog' };
    return null;
  },
  // what an airline or aircraft goal still lacks, for the easiest airline that would do it (the same pick as how()): [{ what, need }] ([] for other goals)
  missing(a) {
    const g = a.goal;
    const easiest = (ids, needsOf) => {
      let best = null;
      for (const id of ids) {
        const n = needsOf(id), rank = n.reduce((r, x) => Math.max(r, Airlines.unlockRank(x)), 0);
        if (!best || n.length < best.n.length || (n.length === best.n.length && rank < best.rank)) best = { id, n, rank };
      }
      return best;
    };
    if (g.kind === 'type') {
      const ids = Object.keys(AIRLINES).filter((id) => Airlines.flies(id) && Airlines.types(id).indexOf(g.type) >= 0);
      if (!ids.length) return [];
      const here = ids.filter((id) => game.airlines[id]);
      return easiest(here.length ? here : ids, (id) => Airlines.needsFor(id, g.type)).n;
    }
    if (g.kind === 'airlines' && (g.akind || g.intl) && this.airlines(g) < g.n) {
      const ids = Object.keys(AIRLINES).filter((id) => Airlines.flies(id) && !game.airlines[id] && (!g.akind || AIRLINES[id].kind === g.akind) && (!g.intl || Airlines.intl(id)));
      return ids.length ? easiest(ids, (id) => Airlines.needs(id)).n : [];
    }
    return [];
  },
  // the place where a missing part is had: the runway's card (Lengthen), the stand tool of its code, the fire station's card (its trucks), a terminal or
  // cargo tool, the low-cost terminal's card (its passport booths), a contact stand's card (its jet bridge); null when it opens at a later rank
  needTarget(n) {
    if (Airlines.unlockRank(n) > game.rank) return null;
    const card = (b) => (b ? { type: 'card', id: b.id } : null);
    switch (n.what) {
      case 'runway': return card(this.cardOf({ card: 'runway' })) || (TOOL_BY_ID['runway' + n.need] ? { type: 'tool', tool: 'runway' + n.need } : null);
      case 'stand': return TOOL_BY_ID['stand' + n.need] ? { type: 'tool', tool: 'stand' + n.need } : null;
      case 'fire': return card(this.cardOf({ card: 'fire' })) || { type: 'tool', tool: 'fire' };
      case 'cargo': return { type: 'tool', tool: 'cargo' };
      case 'terminal': return { type: 'tool', tool: n.need === 'lcc' ? 'terminalLcc' : n.need === 'intl' ? 'terminalIntl' : 'terminalDom' };
      case 'passport': return card(Terminal.list().find((b) => !b.build && !Terminal.hasPassport(b)));
      case 'bridges': return card(this.cardOf({ card: 'stand' }));
    }
    return null;
  },
  // the building whose card a target opens: the longest runway (with `up`: the first without that upgrade), a contact stand without a jet bridge, the biggest terminal, or the first of a type
  cardOf(sh) {
    const built = (b) => !b.build;
    if (sh.card === 'runway') {
      const rws = Runways.list().filter(built);
      if (sh.up) return rws.find((b) => !(b.up && b.up[sh.up])) || null;
      return rws.sort((x, y) => y.len - x.len)[0] || null;
    }
    if (sh.card === 'stand') { const st = Stands.list().find((x) => x.contact && !x.bridge); return st ? st.b : null; }
    if (sh.card === 'terminal') return Terminal.list().filter(built).sort((x, y) => y.size - x.size || x.id - y.id)[0] || null;
    return game.buildings.find((b) => b.type === sh.card && built(b)) || null;
  },
  // the Ops centre's row for a level: a team → the busiest service by hand; a system → a service with a team; integrated → a service with a system: { dom, step } or {}
  opsAt(lv) {
    if (lv === 1) { const b = Systems.busiest(); return b ? { dom: b.dom, step: 1 } : {}; }
    const dom = Systems.ids().find((k) => Systems.level(k) === lv - 1 && !Systems.locked(k, lv));
    return dom ? { dom, step: lv } : {};
  },
  // the ask line's progress for the first flight
  firstFlightProgress() {
    const g = this.gaps(), parts = [];
    if (g.building.length) parts.push(tr('Under construction: {list}', { list: g.building.join(', ') }));
    if (g.broken.length) parts.push(g.broken.join(', '));
    if (g.missing.length) parts.push(tr('Missing: {list}', { list: g.missing.join(', ') }));
    return { prog: clamp((5 - g.parts + 0.5 * g.building.length) / 6, 0, 1), text: parts.length ? parts.join(' · ') : tr('Waiting for the first flight') };
  },
  // "Airport not open yet: no control tower; terminal: no road" (the night report, the bankruptcy screen) or '' when it works
  notOpenText() {
    const g = this.gaps();
    if (g.ok) return '';
    const list = g.missing.concat(g.broken, g.ready);
    return (game.stats.firstFlight ? tr('The airport is not working: {list}', { list: list.join('; ') }) : tr('Airport not open yet: {list}', { list: list.join('; ') }));
  },
  // the bankruptcy screen's line when the airport never opened, else ''
  neverOpenedText() {
    if (game.stats.firstFlight) return '';
    const g = this.gaps(), list = g.missing.concat(g.broken, g.ready);
    return tr('The airport never opened: {list}', { list: list.length ? list.join('; ') : tr('it had no flights') });
  },
  // { prog 0..1, text, done, failed }
  progress(a, o) {
    const g = a.goal, frac = (have, need) => ({ prog: clamp(have / need, 0, 1), text: fmtNum(Math.min(have, need)) + ' / ' + fmtNum(need), done: have >= need });
    switch (g.kind) {
      case 'firstFlight': {
        if (game.stats.firstFlight) return { prog: 1, text: '', done: true };
        const f = this.firstFlightProgress();
        return { prog: f.prog, text: f.text, done: false };
      }
      case 'build': return frac(this.built(g.type, g), g.n);
      case 'upgrade': return frac(game.buildings.some((b) => !b.build && b.up && b.up[g.key]) ? 1 : 0, 1);
      case 'airlines': return frac(this.airlines(g), g.n);
      case 'level': return frac(this.levels(g.lv), g.n);
      case 'runwayLen': return frac(game.buildings.some((b) => b.type === 'runway' && !b.build && b.len >= g.len) ? 1 : 0, 1);
      case 'runways': return frac(Runways.list().filter((b) => !b.build).length, g.n);
      case 'moods': case 'meter': {
        // (playtest round 4 · D18: the months in a row, and where the meter stands now — the HUD's stars go in halves, 4 stars is 69–81)
        const r = frac((o && o.run) || 0, g.months), now = this.meterNow(g);
        if (now !== null && !r.done) r.text += ' · ' + (g.kind === 'moods' ? tr('lowest now {v}, needed {min}', { v: now, min: g.min }) : tr('now {v} of {min} ({a} ★ → {b} ★)', { v: now, min: g.min, a: fmtDec(Meters.stars(now)), b: fmtDec(Meters.stars(g.min)) }));   // (final pass, rule 8: the HUD's stars beside the 0–100)
        return r;
      }
      case 'fireBefore': {
        const came = Airlines.flying().some((id) => AIRLINES[id].kind === g.akind);
        const r = frac(fireCategory(), g.cat);
        if (!r.done && came) r.failed = true;
        return r;
      }
      case 'type': return frac(game.stats.types && game.stats.types[g.type] ? 1 : 0, 1);
      case 'flights': return frac(this.flightsADay(), this.goalN(a));
      case 'paxYear': return frac(Math.floor((game.paxYear || 0) / MIO), this.goalN(a));
      case 'programmes': return frac(Programmes.total(), g.n);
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
  // (playtest A39) can the ask be done on this map at all? A runway longer than the map has room for (Runways.canReach), an aircraft that needs
  // one, an airline kind none of whose aircraft can land on the runway the map allows — the valley and the island often have no room for
  // 2 500 or 3 300 m — are not asked for: the ask never opens, and one that is open is dropped (`impossible`, no grant, no failure message)
  feasible(a) {
    const g = a.goal;
    switch (g.kind) {
      case 'runwayLen': return Runways.canReach(g.len);
      // (round 9 · 4) a second or third runway only where one more fits (Runways.roomForAnother: as the runways stand, or after moving one): on the north and the valley
      // maps "Build a second runway" stayed open with no room for it
      case 'runways': return Runways.list().length >= g.n || !!Runways.roomForAnother();
      // (round 6 · group 6) … and an airline that flies this type to this country exists (the A380 of Emirates, Qatar: not in every country's list)
      case 'type': return !AIRCRAFT[g.type] || (Runways.canReach(AIRCRAFT[g.type].runway) && Object.keys(AIRLINES).some((id) => Airlines.flies(id) && Airlines.types(id).indexOf(g.type) >= 0));
      case 'airlines': case 'fireBefore':
        return !g.akind || Object.keys(AIRLINES).some((id) => AIRLINES[id].kind === g.akind && Airlines.types(id).some((t) => Runways.canReach(AIRCRAFT[t].runway)));
    }
    return true;
  },
  // (round 6 · group 6: "I do not understand how to do the first A380 flight") what an ask still needs, step by step, in the Lacks style: ['Needs an F stand: you have E · Opens at rank 5 · International', …];
  // [] when the goal is plain (build a thing, hire a team) or there is nothing left to do but wait. The cargo, long-haul and A380 asks name what blocks the airline they wait for
  how(a) {
    const g = a.goal, lines = (needs) => Airlines.blockList(needs).map((b) => b.text);
    const easiest = (ids, needsOf) => {
      let best = null;
      for (const id of ids) {
        const n = needsOf(id), rank = n.reduce((r, x) => Math.max(r, Airlines.unlockRank(x)), 0);
        if (!best || n.length < best.n.length || (n.length === best.n.length && rank < best.rank)) best = { id, n, rank };
      }
      return best;
    };
    const wait = (ids) => tr('Everything is ready: wait for an offer from {names} (one comes every few months)', { names: ids.slice(0, 3).map((id) => Airlines.label(id)).join(', ') });
    switch (g.kind) {
      case 'firstFlight': {
        // (final pass) the five basics stand: the sixth step, the first flight
        if (!Market.works().ok) return [];
        return [game.offer ? tr('Now accept the airline\'s offer (Airlines): its first flights come today if there is time, else tomorrow')
          : Object.keys(game.airlines).length ? tr('An airline is on its way: its first flight lands soon') : tr('Now wait for an airline\'s offer: it comes soon')];
      }
      case 'type': {
        const t = g.type, ids = Object.keys(AIRLINES).filter((id) => Airlines.flies(id) && Airlines.types(id).indexOf(t) >= 0);
        if (!ids.length) return [tr('No airline flies the {type} to this country', { type: AIRCRAFT[t].name })];
        const here = ids.filter((id) => game.airlines[id]), pick = easiest(here.length ? here : ids, (id) => Airlines.needsFor(id, t));
        const out = lines(pick.n);
        if (!pick.n.length) out.push(here.length ? tr('{name} brings the {type} at the end of the month', { name: Airlines.label(here[0]), type: AIRCRAFT[t].name }) : wait(ids));
        else if (!here.length) out.push(tr('Then {names} must come: an offer comes every few months', { names: ids.slice(0, 3).map((id) => Airlines.label(id)).join(', ') }));
        return out;
      }
      case 'airlines': {
        if (!g.akind && !g.intl) return [];
        if (this.airlines(g) >= g.n) return [];
        const ids = Object.keys(AIRLINES).filter((id) => Airlines.flies(id) && !game.airlines[id] && (!g.akind || AIRLINES[id].kind === g.akind) && (!g.intl || Airlines.intl(id)));
        if (!ids.length) return [];
        const pick = easiest(ids, (id) => Airlines.needs(id));
        return pick.n.length ? lines(pick.n) : [wait(ids)];
      }
      case 'runwayLen': {
        if (Airlines.longestRunway() >= g.len) return [];
        return lines([{ what: 'runway', need: g.len }]);
      }
      case 'fireBefore': {
        const have = fireCategory(), max = FIRE_CATEGORY_BASE + BUILDINGS.fire.upgrades.trucks.max;
        return have >= g.cat ? [] : [tr('Needs fire category {n}: yours is {have}; every fire truck adds one, up to {max}', { n: g.cat, have, max })];
      }
      case 'runways': {
        const n = Runways.list().length;
        return n >= g.n || runwayCountRank(n) <= game.rank ? [] : [Lacks.rank(runwayCountRank(n))];
      }
      case 'upgrade': {
        const up = ['standC', 'standE', 'standF', 'runway', 'fire', 'fuel', 'snowDepot'].map((k) => BUILDINGS[k] && BUILDINGS[k].upgrades && BUILDINGS[k].upgrades[g.key]).find(Boolean);
        if (up && up.unlock > game.rank) return [Lacks.rank(up.unlock)];
        if (g.key === 'bridge' && !Stands.list().length) return [tr('Build a stand first: a jet bridge is bought on its card')];
        return [];
      }
      case 'build': {
        const B = BUILDINGS[g.type];
        return B && B.unlock > game.rank ? [Lacks.rank(B.unlock)] : [];
      }
    }
    return [];
  },
  // (round 6 · group 6) the rank at which everything the goal needs can be built: the highest unlock of its chain, for the easiest airline that would do it (0: nothing is locked);
  // an ask must not ask for what only a later rank allows (tools/asks-check.js: this is at most the ask's own rank)
  unlockRank(a) {
    const g = a.goal, rk = (needs) => needs.reduce((r, x) => Math.max(r, Airlines.unlockRank(x)), 0);
    const easiest = (ids, needsOf) => ids.reduce((r, id) => Math.min(r, rk(needsOf(id))), 99);
    switch (g.kind) {
      case 'type': {
        const ids = Object.keys(AIRLINES).filter((id) => Airlines.flies(id) && Airlines.types(id).indexOf(g.type) >= 0);
        return ids.length ? easiest(ids, (id) => this.allNeeds(id, g.type)) : 99;
      }
      case 'airlines': {
        if (!g.akind && !g.intl) return 0;
        const ids = Object.keys(AIRLINES).filter((id) => Airlines.flies(id) && (!g.akind || AIRLINES[id].kind === g.akind) && (!g.intl || Airlines.intl(id)));
        // n airlines of the kind: the n-th easiest
        const r = ids.map((id) => rk(this.allNeeds(id))).sort((x, y) => x - y);
        return r.length >= g.n ? r[g.n - 1] : 99;
      }
      case 'runwayLen': return Airlines.unlockRank({ what: 'runway', need: g.len });
      case 'runways': return runwayCountRank(g.n - 1);
      case 'upgrade': { const up = ['standC', 'standE', 'standF', 'runway', 'fire', 'fuel', 'snowDepot'].map((k) => BUILDINGS[k] && BUILDINGS[k].upgrades && BUILDINGS[k].upgrades[g.key]).find(Boolean); return up ? up.unlock : 0; }
      case 'build': return g.type === 'terminal' ? TERMINALS[g.tkind || 'dom'][g.size || 0].unlock : (BUILDINGS[g.type] ? BUILDINGS[g.type].unlock : 0);
    }
    return 0;
  },
  // everything an airline needs to come, for a given type (or its easiest one), whatever the airport has now: the airport as it would be at the unlock ranks — the requirements
  // of the type and the extras the airport lacks or not, the same list needs()/needsFor() give on an empty airport; for the rank only the kinds matter
  allNeeds(id, type) {
    const t = type ? [type] : Airlines.types(id);
    let best = null;
    for (const ty of t) {
      const A = AIRCRAFT[ty], m = [{ what: 'runway', need: A.runway }, { what: 'stand', need: A.code }];
      const rk = m.reduce((r, x) => Math.max(r, Airlines.unlockRank(x)), 0);
      if (!best || rk < best.rk) best = { m, rk };
    }
    const out = best ? best.m.slice() : [], a = AIRLINES[id];
    if (a.kind === 'cargo') out.push({ what: 'cargo' });
    const tk = Airlines.termKind(id);
    if (tk) out.push({ what: 'terminal', need: tk });
    if (Airlines.kind(id).bridges) out.push({ what: 'bridges' });
    return out;
  },
  // an open ask is waiting for a flight of this type (an airline that brings it is offered first, sim/airlines.js candidates)
  wantsType(type) { return !!type && this.state().open.some((o) => { const a = this.defOf(o); return a && a.goal.kind === 'type' && a.goal.type === type; }); },
  // can it open now (its rank, snow, not done)?
  opens(a) {
    const s = this.state();
    if (s.done[a.id] || s.open.some((o) => o.id === a.id)) return false;
    if (!this.feasible(a)) return false;
    if (game.rank < a.rank) return false;
    if (a.after && !s.done[a.after]) return false;   // opens only once that ask is done (or skipped)
    if (a.when === 'works' && !Market.works().ok) return false;   // (round 5 · group 2: the fuel ask comes with the working airport, before its first flight)
    if (a.snowOnly && !countryDef().snow) return false;
    if (a.goal.kind === 'fireBefore' && Airlines.flying().some((id) => AIRLINES[id].kind === a.goal.akind)) return false;
    if (a.goal.kind === 'meter' && a.goal.key === 'green' && game.meters.green === null) return false;
    // (round 9 · 13) a low-cost terminal only where low-cost passengers are ASK_LCC_SHARE of the demand or more; the A380 once an airline that flies it is here
    if (a.goal.kind === 'build' && a.goal.tkind === 'lcc') { const d = Market.demand(); if (!(d.total > 0) || d.seg.lcc / d.total < ASK_LCC_SHARE) return false; }
    if (a.goal.kind === 'type' && !Object.keys(game.airlines).some((id) => Airlines.types(id).indexOf(a.goal.type) >= 0)) return false;
    return true;
  },
  open(a, extra) {
    const s = this.state();
    s.open.push(Object.assign({ id: a.id, since: game.month, moved: game.month, best: 0, run: 0 }, extra || {}));
    GameEvents.emit('askNew', { ask: { id: a.id, text: this.text(a), grant: this.grant(a) } });
  },
  // a new ask for the airport as it is (from the finale): the templates of data/asks.js ASK_ENDLESS in turn
  endless() {
    const s = this.state();
    for (let i = 0; i < ASK_ENDLESS.length; i++) {
      const T = ASK_ENDLESS[(s.endless + i) % ASK_ENDLESS.length];
      let n;
      if (T.kind === 'paxYear') n = Math.max(Math.floor((game.paxYear || 0) / MIO) + 1, Math.ceil((game.paxYear || 0) * ASK_ENDLESS_MORE / MIO));
      else if (T.kind === 'flights') n = Math.max(this.flightsADay() + 10, Math.ceil(this.flightsADay() * ASK_ENDLESS_MORE / 10) * 10);
      else if (T.kind === 'airlines') { const k = Airlines.flying().length; n = k + Math.max(1, Math.ceil(k * (ASK_ENDLESS_MORE - 1))); }
      else if (T.kind === 'programmes') { if (!Programmes.open() || Programmes.total() + 2 > Programmes.totalMax()) continue; n = Programmes.total() + 2; }
      s.endless += i + 1;
      const id = 'endless:' + s.endless;
      const def = { id, rank: FINALE_RANK, text: T.text, goal: { kind: T.kind, n }, abs: Math.max(Math.round(10 * MIO * countryDef().price), Math.round(Finance.earned() * ASK_ENDLESS_GRANT)) };
      this.open(def, { def });
      return true;
    }
    return false;
  },
  fill() {
    const s = this.state(), free = () => s.open.length < ASKS_ACTIVE;
    // (round 5 · group 2) an ask that comes with the working airport (the fuel ask: `when: 'works'`) takes a place even when both are taken: the newest ask nobody
    // has made progress on goes back to the pool (it opens again, in its order, when a place is free); round 7 · group B: so does an ask marked `now` (the first team, at rank 2),
    // which may push back one with progress too (a count of the airport, kept while it waits) — never one counting its months (run: those count only while open)
    const pushy = (a) => !!a && (a.when === 'works' || !!a.now);
    for (let i = 0; i < 2 && !free(); i++) {
      const w = ASKS.find((a) => pushy(a) && this.opens(a));
      const back = w && s.open.slice().reverse().find((o) => !o.def && o.id !== 'first' && ASK_STALE_EXEMPT.indexOf(o.id) < 0 && (w.now || !(o.best > 0)) && !(o.run > 0) && !pushy(this.def(o.id)));
      if (!back) break;
      s.open = s.open.filter((x) => x !== back);
      if (pushy(w)) this.open(w);
    }
    for (const a of ASKS) {
      if (!free()) return;
      if (this.opens(a)) this.open(a);
    }
    // (round 9 · 3) after the finale the owner's new asks come first: the postponed ones came back every ASK_RETRY_MONTHS into both places, and no endless ask
    // opened in 100+ months; (a stuck ask in one slot, nothing fresh for the other: the owner asks for something new)
    while (free() && game.rank >= FINALE_RANK && s.open.length < ASKS_ACTIVE) { if (!this.endless()) break; }
    // … and an ask postponed ASK_RETRY_MAX times comes back only when the player takes it from the later list
    for (const l of s.later.slice()) {
      if (!free()) return;
      if (!l.dismissed && game.month - l.month >= ASK_RETRY_MONTHS && (s.postponed && s.postponed[l.id] || 0) < ASK_RETRY_MAX && this.def(l.id)) this.reopen(l.id);
    }
  },
  // a postponed or dismissed ask opens again
  reopen(id) {
    const s = this.state(), a = this.def(id);
    s.later = s.later.filter((l) => l.id !== id);
    delete s.done[id];
    this.open(a);
  },
  // the player takes an ask from the later list (a free place is needed)
  take(id) {
    const s = this.state();
    if (!s.later.some((l) => l.id === id)) return { ok: false, reason: tr('No such ask') };
    if (s.open.length >= ASKS_ACTIVE) return { ok: false, reason: tr('Finish or give up one of the open asks first') };
    this.reopen(id);
    return { ok: true, reason: null };
  },
  // an ask whose progress has not moved for ASK_STALE_MONTHS (from rank ASK_STALE_RANK) is postponed
  stale(a, o, p) {
    if (a.rank < ASK_STALE_RANK || ASK_STALE_EXEMPT.indexOf(a.id) >= 0) return false;
    if (p.prog > (o.best || 0) + 0.005) { o.best = p.prog; o.moved = game.month; }
    return game.month - (o.moved === undefined ? o.since : o.moved) >= ASK_STALE_MONTHS;
  },
  postpone(o, a) {
    const s = this.state();
    s.open = s.open.filter((x) => x !== o);
    s.done[a.id] = { month: game.month, grant: 0, skipped: true, postponed: true };
    if (!s.postponed) s.postponed = {};
    s.postponed[a.id] = (s.postponed[a.id] || 0) + 1;
    if (!o.def) s.later.push({ id: a.id, month: game.month });
    GameEvents.emit('askLater', { ask: { id: a.id, text: this.text(a) } });
  },
  // the checks → the asks done now [{ id, grant }]
  check(night) {
    if (!game) return [];
    const s = this.state(), out = [];
    for (const o of s.open.slice()) {
      const a = this.defOf(o);
      if (!a) { s.open = s.open.filter((x) => x !== o); continue; }
      // (round 9 · 4: dropped without a mark in `done`, so it opens again once it can be done — land bought, filled or levelled may make room)
      if (!o.def && !this.feasible(a)) { s.open = s.open.filter((x) => x !== o); continue; }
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
      } else if (this.stale(a, o, p)) this.postpone(o, a);
    }
    if (night) for (const o of this.payLater()) out.push(o);
    this.fill();
    return out;
  },
  // (round 7 · A6, rule 15 of docs/game-ui.md) a postponed or skipped ask whose goal is met by now is paid at the night, with its news line, and leaves the later list:
  // the player did the thing while the ask was put away, so the owner is pleased and the list does not keep a row with a disabled "Take". The months-long goals (a meter, the moods)
  // count their months only in an open ask, so they are not paid from here
  met(l) {
    const a = this.def(l.id);
    if (!a || a.goal.kind === 'moods' || a.goal.kind === 'meter') return false;
    const p = this.progress(a, null);
    return !!p.done && !p.failed && this.feasible(a);
  },
  payLater() {
    const s = this.state(), out = [];
    for (const l of s.later.slice()) {
      if (!this.met(l)) continue;
      const a = this.def(l.id), grant = this.grant(a);
      Finance.earn('grant', grant);
      s.done[a.id] = { month: game.month, grant };
      s.later = s.later.filter((x) => x !== l);
      out.push({ id: a.id, grant, later: true });
      GameEvents.emit('askDone', { ask: { id: a.id, text: this.text(a) }, grant, later: true });
    }
    return out;
  },
  // the player says no to an ask: it is skipped (it can be taken again from the later list), the next one opens
  dismiss(id) {
    const s = this.state(), o = s.open.find((x) => x.id === id);
    if (!o) return { ok: false, reason: tr('No such ask') };
    s.open = s.open.filter((x) => x !== o);
    s.done[id] = { month: game.month, grant: 0, skipped: true };
    if (!o.def) s.later.push({ id, month: game.month, dismissed: true });
    this.fill();
    return { ok: true, reason: null };
  }
};
