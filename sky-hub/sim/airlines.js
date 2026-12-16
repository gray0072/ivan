'use strict';

// Sky Hub — the airlines as partners (SPEC.md › Market, airlines, flights): what each one needs to come (the
// terminal kind, the stand code, the runway's length, the fire category, passport control, jet bridges, a cargo
// terminal) and which of its aircraft the airport can take; the offers — at most every AIRLINE_OFFER_MONTHS, the
// first as soon as the airport works — with the flights it wants, the charges it pays and the discount it asks:
// Accept / With a discount for 2 years / Not now; the airlines flying here (game.airlines[id] = { flights, type, mood,
// since, low, disc, term, fallback }), their moods at the night (the month's efficiency, the charge level, a discount
// running, a terminal not of their kind), growth when they are happy and there is demand and room (session 4: all of
// them, by AIRLINE_GROW_SHARE of their flights),
// and cuts and leaving when they stay unhappy. Never because of anything the real company did: only how the game's
// airport serves it. Used by sim/schedule.js, sim/market.js, sim/meters.js, sim/month.js (dawn and night), Actions and
// the Airlines screen. Events: offer, offerAnswered, offerExpired, airlineJoined, airlineUpgraded (round 6 · group 6), airlineGrew, airlineCut, airlineLeft.

const Airlines = {
  def(id) { return AIRLINES[id]; },
  kind(id) { return AIRLINE_KINDS[AIRLINES[id].kind]; },
  // (playtest round 5 · J2) the name as the screens and messages show it: a company with an arm of another kind under the same name
  // (SAS, Finnair, Iberia, Icelandair) carries its kind's tag, "Iberia · Long-haul"; any other airline is just its name
  label(id) {
    const a = AIRLINES[id];
    if (!a) return String(id);
    if (!this.sameName) {
      this.sameName = {};
      for (const k of Object.keys(AIRLINES)) this.sameName[AIRLINES[k].name] = (this.sameName[AIRLINES[k].name] || 0) + 1;
    }
    return this.sameName[a.name] > 1 ? a.name + ' · ' + tr(AIRLINE_KINDS[a.kind].tag) : a.name;
  },
  temper(id) { return Object.assign({}, this.kind(id).temper, (AIRLINES[id] && AIRLINES[id].temper) || {}); },
  // the points a charge level adds to the mood an airline settles at each month (its temper's charges × 3; round 5 · group 2: the terminal card tells it)
  chargeMood(id, level) { return (CHARGE_MOOD[level] || 0) * this.temper(id).charges * 3; },
  // (an airline with no aircraft type the game knows flies nowhere: the lists skip it)
  flies(id) { const c = AIRLINES[id].countries; return (c === 'all' || c.indexOf(game.country) >= 0) && this.types(id).length > 0; },
  // its aircraft types the game knows (AIRCRAFT)
  types(id) { return (AIRLINES[id].types || []).filter((t) => AIRCRAFT[t]); },
  // its home country (SAS has two: `homes`)
  home(id) { const a = AIRLINES[id]; return a.home === game.country || !!(a.homes && a.homes.indexOf(game.country) >= 0); },
  // its flights are international (passport control): a foreign airline's always, a home one's with intlHome
  intl(id) {
    const a = AIRLINES[id];
    if (a.kind === 'cargo' || a.kind === 'business') return false;
    return !this.home(id) || !!a.intlHome;
  },
  // the terminal kind it uses: low-cost → lcc; a home national or regional airline's domestic flights → dom;
  // everything international → intl; cargo and business aviation use no terminal
  termKind(id) {
    const a = AIRLINES[id];
    if (a.kind === 'cargo' || a.kind === 'business') return null;
    if (a.kind === 'lcc') return 'lcc';
    return this.intl(id) ? 'intl' : 'dom';
  },
  // its passengers' market segment (sim/market.js): dom, intl, lcc, charter or null
  seg(id) {
    const a = AIRLINES[id];
    if (a.kind === 'cargo' || a.kind === 'business') return null;
    if (a.kind === 'lcc' || a.kind === 'charter') return a.kind;
    return this.termKind(id) === 'dom' ? 'dom' : 'intl';
  },
  leisure(id) { const k = AIRLINES[id].kind; return k === 'lcc' || k === 'charter'; },
  turn(id, type) { return this.temper(id).turn || AIRCRAFT[type].turn; },

  // ── what the airport offers an aircraft type ──
  longestRunway() { return Runways.list().reduce((m, b) => Math.max(m, Runways.workLen(b)), 0); },
  bestStand() {
    const c = Stands.counts();
    for (const b of Stands.waiting()) c[STAND_TYPES[b.type]]++;      // (round 8) a stand that opens with its terminal is not what the airline lacks
    return c.F ? 'F' : c.E ? 'E' : c.C ? 'C' : null;
  },
  // what the airport lacks for a type: [{ what, need }] — 'runway' (m), 'stand' (code), 'fire' (category)
  typeMissing(type) {
    const A = AIRCRAFT[type], out = [];
    if (this.longestRunway() < A.runway) out.push({ what: 'runway', need: A.runway });
    const best = this.bestStand();
    if (!best || STAND_CODES.indexOf(best) < STAND_CODES.indexOf(A.code)) out.push({ what: 'stand', need: A.code });
    if (fireCategory() < A.fire) out.push({ what: 'fire', need: A.fire });
    return out;
  },
  // the type it brings: the first of its list the airport takes, or null
  typeFor(id) { return this.types(id).find((t) => !this.typeMissing(t).length) || null; },
  // everything it lacks to come, for its easiest type: [{ what, need }] (also 'terminal' kind, 'passport', 'bridges',
  // 'cargo' — a cargo terminal), empty when it can come
  needs(id) {
    const a = AIRLINES[id], kind = this.kind(id);
    // (round 6 · group 6) the type that lacks the least, and of equal ones the one that can be had at the lowest rank (a 767F before a 747-8F)
    let best = null, bestRank = 0;
    const rankOf = (m) => m.reduce((r, n) => Math.max(r, this.unlockRank(n)), 0);
    for (const t of this.types(id)) {
      const m = this.typeMissing(t), r = rankOf(m);
      if (!best || m.length < best.length || (m.length === best.length && r < bestRank)) { best = m; bestRank = r; }
    }
    return (best || []).slice().concat(this.extras(id));
  },
  // what an airline needs besides the aircraft's runway, stand and fire category: a cargo terminal, a terminal of its kind (or passport control in it), jet bridges
  extras(id) {
    const a = AIRLINES[id], kind = this.kind(id), out = [];
    if (a.kind === 'cargo' && !game.buildings.some((b) => b.type === 'cargo' && !b.build)) out.push({ what: 'cargo' });
    const tk = this.termKind(id);
    if (tk && !Terminal.forAirline(id)) {
      if (this.intl(id) && Terminal.list().some((b) => Terminal.kindsFor(id).indexOf(b.kind) >= 0)) out.push({ what: 'passport' });
      else out.push({ what: 'terminal', need: tk });
    }
    if (kind.bridges && !Stands.list().some((s) => s.bridge && STAND_CODES.indexOf(s.code) >= 1)) out.push({ what: 'bridges' });
    return out;
  },
  // (round 6 · group 6) everything an airline lacks to come with this very type (the A380 of Emirates): the type's own and the rest
  needsFor(id, type) { return this.typeMissing(type).concat(this.extras(id)); },
  canCome(id) { return this.flies(id) && !this.needs(id).length; },
  // a line of what it lacks: "an E stand, fire category 9 and jet bridges"
  needsText(list) {
    const parts = list.map((n) => {
      switch (n.what) {
        case 'runway': return Runways.canReach(n.need) ? tr('a {m} m runway', { m: fmtNum(n.need) }) : tr('a {m} m runway (no room for it on this map)', { m: fmtNum(n.need) });
        case 'stand': return n.need === 'C' ? tr('a {code} stand', { code: n.need }) : tr('an {code} stand', { code: n.need });   // (playtest round 4 · D19: "an E stand", "an F stand")
        case 'fire': return tr('fire category {n}', { n: n.need });
        case 'terminal': return n.need === 'lcc' ? tr('a low-cost terminal') : n.need === 'intl' ? tr('an international terminal') : tr('a domestic terminal');
        case 'passport': return tr('passport control');
        case 'bridges': return tr('jet bridges at E stands');
        case 'cargo': return tr('a cargo terminal');
      }
      return n.what;
    });
    return parts.length > 1 ? tr('{list} and {last}', { list: parts.slice(0, -1).join(', '), last: parts[parts.length - 1] }) : parts[0] || '';
  },

  // (round 6 · group 6: "I could not find what blocks the cargo airline: a 3 300 m runway and an F stand, only at rank 5") the rank at which a thing a requirement
  // names can be built: a runway of a length (the shortest of the lengths that reaches it), a stand code, a cargo terminal, a terminal kind, the jet bridge; 0 for
  // fire (trucks from rank 1) and unknown
  unlockRank(n) {
    switch (n.what) {
      case 'runway': {
        const lens = Object.keys(BUILDINGS.runway.unlock).map(Number).sort((a, b) => a - b), len = lens.find((l) => l >= n.need);
        return len ? BUILDINGS.runway.unlock[len] : 0;
      }
      case 'stand': return (BUILDINGS['stand' + n.need] || {}).unlock || 0;
      case 'cargo': return BUILDINGS.cargo.unlock;
      case 'terminal': return TERMINALS[n.need] ? TERMINALS[n.need][0].unlock : 0;
      case 'passport': return TERMINALS.intl[0].unlock;
      case 'bridges': return BUILDINGS.standE.upgrades.bridge.unlock;
    }
    return 0;
  },
  // what blocks an airline, one plain line for every missing thing, in the Lacks style: what it needs, what the airport has, and from which rank it can be built:
  // "Needs a runway of 3 300 m: yours is 2 500 m · Opens at rank 4 · National", "Needs an F stand: you have E · Opens at rank 5 · International" (Lacks.rank). [{ what, text }]
  blockers(id) { return this.blockList(this.needs(id)); },
  blockList(needs) {
    return needs.map((n) => {
      const r = this.unlockRank(n), late = r > game.rank, rk = late ? Lacks.rank(r) : '';
      let t;
      switch (n.what) {
        case 'runway': {
          const have = this.longestRunway();
          t = tr('Needs a runway of {m} m: yours is {have} m', { m: fmtNum(n.need), have: fmtNum(have) });
          if (!Runways.canReach(n.need)) t += ' (' + tr('no room for it on this map') + ')';
          break;
        }
        case 'stand': {
          const best = this.bestStand();
          t = (n.need === 'C' ? tr('Needs a {code} stand', { code: n.need }) : tr('Needs an {code} stand', { code: n.need })) + ': ' + (best ? tr('you have {code}', { code: best }) : tr('you have none'));
          break;
        }
        case 'fire': t = tr('Needs fire category {n}: yours is {have}', { n: n.need, have: fireCategory() }); break;
        case 'cargo': t = tr('Needs a cargo terminal'); break;
        case 'terminal': t = n.need === 'lcc' ? tr('Needs a low-cost terminal') : n.need === 'intl' ? tr('Needs an international terminal') : tr('Needs a domestic terminal'); break;
        case 'passport': t = tr('Needs passport control in a terminal'); break;
        case 'bridges': t = tr('Needs jet bridges at E stands'); break;
        default: t = n.what;
      }
      return { what: n.what, rank: r, text: rk ? t + ' · ' + rk : t };
    });
  },
  // the whole line for a row: "Needs a runway of 3 300 m: yours is 2 500 m · Opens at rank 4 · National. Needs an F stand: …"
  blockText(needs) { return this.blockList(needs).map((b) => b.text).join('. '); },

  // ── the airlines flying here ──
  flying() { return Object.keys(game.airlines).filter((id) => game.airlines[id].flights > 0); },
  // × the flights of an airline by the country's season this month (session 4 playtest · A2: every kind but cargo follows
  // it: a charter airline fully, the others by SEASON_FLIGHT_SHARE of the swing — a summer rush, a quiet winter)
  seasonK(id, month) {
    const k = AIRLINES[id].kind, s = Calendar.seasonDemand(month);
    if (k === 'cargo') return 1;
    if (k === 'charter') return clamp(s, SEASON_CHARTER_MIN, SEASON_CHARTER_MAX);
    return clamp(1 + SEASON_FLIGHT_SHARE * (s - 1), SEASON_FLIGHT_MIN, SEASON_FLIGHT_MAX);
  },
  // its flights a day this month (the airline's flights × the season)
  flightsToday(id, month) {
    const al = game.airlines[id];
    if (!al) return 0;
    return Math.max(al.flights > 0 ? 1 : 0, Math.round(al.flights * this.seasonK(id, month)));
  },
  // × its fees while its discount runs
  feeK(id) {
    const al = game.airlines[id];
    return al && al.disc && game.month < al.disc.until ? 1 - al.disc.share : 1;
  },
  // (null when it has no aircraft type the airport takes: an airline that cannot land does not join)
  // (round 6 · group 6: `months` and `bonus` are the deal's length and the flights it adds when it ends; without them a discount runs OFFER_DISCOUNT_MONTHS and adds nothing, as in an old save)
  join(id, n, type, disc, mood, months, bonus) {
    const ty = type && AIRCRAFT[type] ? type : this.typeFor(id);
    if (!ty) return null;
    const t = Terminal.forAirline(id);
    game.airlines[id] = { flights: n, type: ty, mood: mood === undefined ? MOOD_START.accept : mood, since: game.month, low: 0,
      disc: disc ? { share: disc, until: game.month + (months || OFFER_DISCOUNT_MONTHS), bonus: bonus || 0 } : null, term: t ? t.b.id : null, fallback: t ? t.fallback : false };
    Meters.updateAirlines();
    GameEvents.emit('airlineJoined', { id, flights: n, type: game.airlines[id].type });
    return game.airlines[id];
  },

  // ── offers ──
  // an offer may come now: none waiting, the time since the last one, an airport that works
  maybeOffer() {
    const o = game.offer;
    if (o && game.month >= o.until) { game.offer = null; game.offerNext = game.month; GameEvents.emit('offerExpired', { offer: o }); }
    if (game.offer || game.month < game.offerNext) return null;
    if (!Market.works().ok) return null;
    // session 4: no new airline asks after days of chaos (Airlines.month: game.stats.dutyAvg) — a newcomer is pickier
    // than an airline already here (AIRLINE_OFFER_DUTY_MAX below AIRLINE_DUTY_MAX)
    if ((game.stats.dutyAvg || 0) > AIRLINE_OFFER_DUTY_MAX) return null;
    // (round 8) no room for more aircraft at the busy hour: from OFFER_SLOW_LOAD an offer comes half as often, from OFFER_STOP_LOAD none (crowd)
    // (round 9 · 6: here only the runways, and only where another runway fits; the stands hold back only the airlines whose aircraft need that code: candidates)
    const cr = this.crowdRunway();
    if (cr && (cr.stop || game.month < game.offerNext + AIRLINE_OFFER_MONTHS)) return null;
    return this.makeOffer();
  },
  // (round 9 · 6) may an airline flying `type` be offered now, by the load of the stands its code needs: past OFFER_STOP_LOAD no, past OFFER_SLOW_LOAD only
  // every other offer period (one full F stand used to stop every offer, C airlines too); `memo` caches a code's load over one call of candidates()
  standsRoom(type, memo) {
    const code = AIRCRAFT[type] && AIRCRAFT[type].code;
    if (!code) return true;
    if (!(code in memo)) { try { memo[code] = Stands.counts()[code] ? Load.stands(code, memo.fl || (memo.fl = Load.fl())).ratio : 0; } catch (e) { memo[code] = 0; } }
    const r = memo[code];
    if (r >= OFFER_STOP_LOAD) return false;
    return !(r >= OFFER_SLOW_LOAD && game.month < game.offerNext + AIRLINE_OFFER_MONTHS);
  },
  // the airlines that could be offered now, each with its weight
  candidates() {
    const out = [], first = !Object.keys(game.airlines).length, memo = {};
    for (const id of Object.keys(AIRLINES)) {
      if (game.airlines[id] || !this.flies(id) || (game.declined[id] || 0) > game.month) continue;
      if (!this.canCome(id)) continue;
      if (!first && !this.standsRoom(this.typeFor(id), memo)) continue;
      const a = AIRLINES[id], k = this.kind(id), seg = this.seg(id);
      let w = k.share * (a.share === undefined ? 1 : a.share) * (this.home(id) ? 2 : 1);   // (an airline's own `share` over its kind's)
      if (seg) {
        const left = Market.unserved(seg), type = this.typeFor(id);
        if (!type) continue;
        if (left < AIRCRAFT[type].seats * LOAD_MIN) continue;
        w *= clamp(left / (AIRCRAFT[type].seats * 4), 0.3, 2);
      }
      // (round 6 · group 6: "I could not attract a cargo airline") the first cargo airlines come sooner once a cargo terminal stands (the five of them were one in thirty offers each; the card of the terminal counts three), and an
      // airline that would bring the aircraft an open ask waits for (the A380) is asked for first
      if (a.kind === 'cargo' && Object.keys(game.airlines).filter((o) => AIRLINES[o].kind === 'cargo').length < CARGO_FIRST_N) w *= CARGO_FIRST_K;
      if (Asks.wantsType(this.typeFor(id))) w *= ASK_TYPE_K;
      // the first airline of a new airport: a home airline that flies its kind of terminal, if one can come
      if (first && !this.home(id)) w *= 0.05;
      if (first && (a.kind === 'cargo' || a.kind === 'business')) w *= 0.02;
      out.push({ id, w });
    }
    return out;
  },
  makeOffer() {
    const list = this.candidates();
    if (!list.length) return null;
    game.offersMade = (game.offersMade || 0) + 1;
    const rnd = seededRandom(hashString('offer:' + game.seed + ':' + game.month + ':' + game.offersMade));
    let r = rnd() * list.reduce((s, c) => s + c.w, 0), pick = list[list.length - 1].id;
    for (const c of list) { r -= c.w; if (r <= 0) { pick = c.id; break; } }
    const k = this.kind(pick), type = this.typeFor(pick), t = Terminal.forAirline(pick);
    const n = k.offer[0] + Math.floor(rnd() * (k.offer[1] - k.offer[0] + 1));
    const term = t ? t.b.kind : null;
    game.offer = { id: 'o' + game.month + '_' + game.offersMade, airline: pick, flights: n, type, discount: OFFER_DISCOUNT[AIRLINES[pick].kind],
      months: OFFER_DISCOUNT_MONTHS, charges: term ? game.charges[term] : 'normal', term: t ? t.b.id : null, fallback: t ? t.fallback : false,
      made: game.month, until: game.month + OFFER_KEEP_MONTHS, terms: this.termsFor(AIRLINES[pick].kind, n) };
    GameEvents.emit('offer', { offer: game.offer });
    return game.offer;
  },
  // (round 6 · group 6) the three terms of an offer of n flights by an airline of a kind: { accept, discount, partner: { flights (a day now), cut (the share off its fees), months (the deal), bonus (flights
  // a day it adds when the deal ends), mood (what it starts with) } } — from OFFER_TERMS, deterministic
  termsFor(kind, n) {
    const base = OFFER_DISCOUNT[kind] || 0.15, out = {};
    for (const k of Object.keys(OFFER_TERMS)) {
      const t = OFFER_TERMS[k];
      out[k] = { flights: n, cut: t.cutK ? Math.round(Math.min(OFFER_CUT_MAX, base * t.cutK) * 100) / 100 : 0, months: t.months,
        bonus: t.bonus ? Math.max(t.bonusMin, Math.round(n * t.bonus)) : 0, mood: MOOD_START[k] };
    }
    return out;
  },
  // the terms of an offer: its own, or — an offer made before the round, kept in an old save — the old two: full fees, or one more flight at once and the discount for two years
  terms(o) {
    if (o.terms) return o.terms;
    return { accept: { flights: o.flights, cut: 0, months: 0, bonus: 0, mood: MOOD_START.accept },
      discount: { flights: o.flights + 1, cut: o.discount, months: o.months || OFFER_DISCOUNT_MONTHS, bonus: 0, mood: MOOD_START.discount, old: true } };
  },
  // (round 7 · group G, the owner's decision: the first decision of the game is one deal) the airport's first offer before rank LEVEL_RANK[1] is shown as one
  // deal — Accept at full fees and what it brings in a year; the three terms come from the second offer or that rank (the answer still takes any term)
  simpleOffer(o) { return !!o && game.rank < LEVEL_RANK[1] && (game.offersMade || 0) <= 1; },
  // the player's answer: 'accept' (its flights at today's charges), 'discount' (the fees cut for two years, the extra flights when it ends), 'partner' (a deeper cut for three years, more flights at the end),
  // 'no' (it asks again at the earliest in OFFER_DECLINED_MONTHS)
  answer(choice) {
    const o = game.offer;
    if (!o) return { ok: false, reason: tr('No offer waiting') };
    if (choice !== 'accept' && choice !== 'discount' && choice !== 'partner' && choice !== 'no') return { ok: false, reason: tr('No such answer') };
    if (choice !== 'no' && !this.terms(o)[choice]) return { ok: false, reason: tr('No such answer') };
    game.offer = null;
    game.offerNext = game.month + AIRLINE_OFFER_MONTHS;
    if (choice === 'no') {
      game.declined[o.airline] = game.month + OFFER_DECLINED_MONTHS;
      GameEvents.emit('offerAnswered', { offer: o, choice });
      return { ok: true, reason: null };
    }
    if (!this.canCome(o.airline)) { GameEvents.emit('offerAnswered', { offer: o, choice: 'gone' }); return { ok: false, reason: tr('It cannot come any more') }; }
    const charges = CHARGE_MOOD[game.charges[Terminal.forAirline(o.airline) ? Terminal.forAirline(o.airline).b.kind : 'dom']] || 0;
    const T = this.terms(o)[choice], mood = T.mood + charges * this.temper(o.airline).charges * 2;
    this.join(o.airline, T.flights, o.type, T.cut, clamp(mood, 20, 95), T.months, T.bonus);
    GameEvents.emit('offerAnswered', { offer: o, choice });
    // its first flights today, when there is time left
    if (game.day && game.phase === 'day') Schedule.addToday(o.airline);
    return { ok: true, reason: null };
  },
  // (playtest round 4 · D17) the duty officer's share of the jobs, averaged (game.stats.dutyAvg) against the airlines' two limits: null when
  // they are content, else { pct (the share in %), growth (no airline grows: above AIRLINE_DUTY_MAX), offers (no new one asks), limit (the
  // limit that is passed, in %), text } — the Airlines and Development screens, the night report and "Who comes if…" say why nothing comes
  // (round 8) … or the stands or the runways are full at the busy hour (crowd): { pct, growth: false, offers (none asks: OFFER_STOP_LOAD), slow (half as
  // often: OFFER_SLOW_LOAD), limit, text, kind: 'crowd' }; the duty officer's reason (kind 'duty') comes first
  holdBack() {
    if (!game || !game.stats) return null;
    const d = game.stats.dutyAvg || 0;
    if (!(d > AIRLINE_OFFER_DUTY_MAX)) {
      const c = Object.keys(game.airlines).length ? this.crowd() : null;
      if (!c) return null;
      const limit = Math.round((c.stop ? OFFER_STOP_LOAD : OFFER_SLOW_LOAD) * 100), P = { p: c.pct, max: limit, code: c.code };
      const text = c.code
        ? (c.stop ? tr('No offers from airlines whose aircraft need {code} stands: they are full at the busy hour ({p} %, limit {max} %). Build more {code} stands', P)
          : tr('Airlines whose aircraft need {code} stands make offers half as often: the stands are at {p} % at the busy hour (from {max} %). Build more {code} stands', P))
        : (c.stop ? tr('No new offers: the runways are full at the busy hour ({p} %, limit {max} %). Build another runway', P)
          : tr('Offers come half as often: the runways are at {p} % at the busy hour (from {max} %). Build another runway', P));
      return { pct: c.pct, growth: false, offers: c.stop, slow: !c.stop, limit, text, kind: 'crowd', code: c.code };
    }
    const growth = d > AIRLINE_DUTY_MAX, pct = Math.max(1, Math.round(d * 100)), limit = Math.round((growth ? AIRLINE_DUTY_MAX : AIRLINE_OFFER_DUTY_MAX) * 100);
    // (teams open at LEVEL_RANK[1]: before it the way out is only the player's own hands)
    const rank = game.rank >= LEVEL_RANK[1] ? '' : ' (' + Lacks.rankShort(LEVEL_RANK[1]) + ')';
    const text = (growth ? tr('Airlines hold back: the duty officer did {p} % of the jobs (limit {max} %). Do the tasks yourself, or hire a team', { p: pct, max: limit })
      : tr('No new airline asks: the duty officer did {p} % of the jobs (limit {max} %). Do the tasks yourself, or hire a team', { p: pct, max: limit })) + rank;
    return { pct, growth, offers: true, limit, text, kind: 'duty' };
  },
  // (round 8) the busiest of the aircraft's room at the busy hour — the stands of each code the airport has and the runways, the Load mode's figures —
  // when it reaches OFFER_SLOW_LOAD: { ratio, pct, code ('C', 'E', 'F'; null for the runways), stop (OFFER_STOP_LOAD) }, else null
  // (round 9 · 6: the runways count only where another runway fits, Runways.roomForAnother — where none does, holding the offers back stalled the game at rank 5
  // for 100+ months with nothing the player could build; `runwaysOnly` for maybeOffer, which leaves the stands to candidates)
  crowd(runwaysOnly) {
    let worst = null;
    try {
      if (!runwaysOnly) {
        const fl = Load.fl(), have = Stands.counts();
        for (const c of STAND_CODES) {
          if (!have[c]) continue;
          const L = Load.stands(c, fl);
          if (!worst || L.ratio > worst.ratio) worst = { ratio: L.ratio, code: c };
        }
      }
      if (Runways.list().length && Runways.roomForAnother()) { const L = Load.runway(); if (!worst || L.ratio > worst.ratio) worst = { ratio: L.ratio, code: null }; }
    } catch (e) { return null; }
    if (!worst || !(worst.ratio >= OFFER_SLOW_LOAD)) return null;
    return Object.assign(worst, { pct: Math.round(worst.ratio * 100), stop: worst.ratio >= OFFER_STOP_LOAD });
  },
  crowdRunway() { return this.crowd(true); },
  // the line of the airlines that could come now but wait (whoComes' `wait`): the duty officer's share, or the stands or the runways full
  waitText(hold) {
    const h = hold === undefined ? this.holdBack() : hold;
    if (!h || !h.offers) return null;
    return h.kind === 'crowd' ? (h.code ? tr('Waiting: the stands are full') : tr('Waiting: the runways are full')) : tr('Waiting: too many late tasks');
  },
  // "Who comes if…": every airline that flies to this country and is not here, with what it lacks (those that can come
  // first): [{ id, name, kind, needs, wait, text }] (`wait`: it could come, but the duty officer's share keeps its offer away)
  whoComes() {
    const hold = this.holdBack(), out = [], duty = !!(hold && hold.offers && hold.kind === 'duty'), rw = this.crowdRunway(), memo = {};
    // (round 9 · 6) the stands hold back only the airlines whose aircraft need that code (standsRoom), the runways all of them
    const waitOf = (id) => {
      if (duty) return tr('Waiting: too many late tasks');
      if (rw && rw.stop) return tr('Waiting: the runways are full');
      const type = this.typeFor(id), code = type && AIRCRAFT[type].code;
      if (code) { this.standsRoom(type, memo); if (memo[code] >= OFFER_STOP_LOAD) return tr('Waiting: the stands are full'); }
      return null;
    };
    for (const id of Object.keys(AIRLINES)) {
      if (game.airlines[id] || !this.flies(id)) continue;
      const needs = this.needs(id), now = !needs.length, w = now ? waitOf(id) : null;
      out.push({ id, name: AIRLINES[id].name, label: this.label(id), kind: AIRLINES[id].kind, needs, wait: !!w,
        text: now ? (w || tr('Can come now')) : this.blockText(needs) });
    }
    out.sort((a, b) => a.needs.length - b.needs.length || (a.id < b.id ? -1 : 1));
    return out;
  },

  // (playtest round 4 · D44) why an airline's mood is what it is, in a few words, for the Airlines screen: '' when it is happy
  moodWhy(id) {
    const al = game.airlines[id];
    if (!al || al.mood >= GROW_MOOD) return '';
    const tp = this.temper(id), t = Terminal.forAirline(id), why = [];
    if (!t && this.termKind(id)) why.push(tr('no terminal for it'));
    else if (al.fallback) why.push(tr('flies from a terminal not of its kind'));
    if (t && (CHARGE_MOOD[game.charges[t.b.kind]] || 0) < 0 && tp.charges > 0) why.push(tr('high fees'));
    const fl = game.day ? game.day.flights.filter((f) => f.al === id) : [];
    const late = fl.filter((f) => f.adelay > ONTIME_MIN).length;
    if (late) why.push(tr('{n} late flight today|{n} late flights today', { n: late }));
    if (tp.contact && fl.some((f) => { const st = Stands.get(f.standWas || f.stand); return st && !st.contact; })) why.push(tr('remote stands'));
    if (fl.some((f) => f.lostBags)) why.push(tr('lost bags'));
    if (!why.length && game.stats && game.stats.eff !== undefined && game.stats.eff < 0.75) why.push(tr('the airport works at {p} % efficiency', { p: Math.round(game.stats.eff * 100) }));
    return why.slice(0, 3).join(', ');
  },
  // (playtest round 4 · D19) what the Airlines screen shows of the list: { now: [those that can come now], next: [the nearest airline of
  // each kind, then the nearest of the rest: WHO_NEXT_MAX in all], more: how many are left out }
  // (playtest round 5 · J3) plus `groups`: those that can come now by kind (WHO_NOW_ORDER), [{ kind, items: [{ id, name, also, text }] }], a company's
  // arms (SAS national and long-haul) as one item under the first of its kinds, `also` the kinds of the others; `nowCount` the companies in all
  // (round 7 · group G, docs/game-ui.md rule 3) `later`: the kinds whose every airline waits for what opens two ranks ahead or more are not listed one by one but
  // as one line per rank, [{ rank, kinds: [kind] }] ("Long-haul, Cargo — from rank 3"); `next` and `more` count only the airlines whose blockers open at this
  // rank or the next one
  whoGroups() {
    const all = this.whoComes(), now = all.filter((w) => !w.needs.length), next = [];
    const rankOf = (w) => w.needs.reduce((r, n) => Math.max(r, this.unlockRank(n)), 0);
    const rest = all.filter((w) => w.needs.length && rankOf(w) <= game.rank + 1);
    const far = {};
    for (const w of all) {
      if (!w.needs.length || rankOf(w) <= game.rank + 1 || rest.some((x) => x.kind === w.kind)) continue;
      const r = rankOf(w);
      if (!far[w.kind] || r < far[w.kind]) far[w.kind] = r;
    }
    const later = [];
    for (const k of WHO_KIND_ORDER) {
      if (!far[k]) continue;
      let L = later.find((x) => x.rank === far[k]);
      if (!L) later.push(L = { rank: far[k], kinds: [] });
      L.kinds.push(k);
    }
    later.sort((a, b) => a.rank - b.rank);
    for (const k of WHO_KIND_ORDER) { const w = rest.find((x) => x.kind === k); if (w) next.push(w); }
    for (const w of rest) { if (next.length >= WHO_NEXT_MAX) break; if (next.indexOf(w) < 0) next.push(w); }
    const groups = [], seen = {};
    const sorted = now.slice().sort((a, b) => WHO_NOW_ORDER.indexOf(a.kind) - WHO_NOW_ORDER.indexOf(b.kind) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    let nowCount = 0;
    for (const w of sorted) {
      if (seen[w.name]) { seen[w.name].also.push(w.kind); continue; }
      const item = seen[w.name] = { id: w.id, name: w.name, also: [], text: w.name, wait: w.wait };
      let g = groups.find((x) => x.kind === w.kind);
      if (!g) groups.push(g = { kind: w.kind, items: [] });
      g.items.push(item);
      nowCount++;
    }
    for (const g of groups) for (const it of g.items) if (it.also.length) it.text = it.name + ' (+ ' + it.also.map((k) => tr(AIRLINE_KINDS[k].tag)).join(', ') + ')';
    // (final playtest · 8) `rows`: the next ones with the same need one after another are one row naming them all: [{ id (the first), ids, labels, kinds, text }]
    const rows = [];
    for (const w of next) {
      const last = rows[rows.length - 1];
      if (last && last.text === w.text) { last.ids.push(w.id); last.labels.push(w.label); if (last.kinds.indexOf(w.kind) < 0) last.kinds.push(w.kind); }
      else rows.push({ id: w.id, ids: [w.id], labels: [w.label], kinds: [w.kind], text: w.text });
    }
    return { now, nowCount, groups, next, rows, more: rest.length - next.length, later };
  },

  // an airline whose terminal is short moves to another one that fits it and is not (a new terminal fills up); none fits: it splits between two, unless `noSplit` (round 8: the move of an unhappy airline)
  move(id, short, noSplit) {
    const al = game.airlines[id];
    if (!al || !al.term) return false;
    const intl = this.intl(id), kinds = Terminal.kindsFor(id), own = this.termKind(id);
    // a terminal's flights a day: those of the airlines in it, against what its size takes (its passengers an hour over
    // the day's busy hours, in typical flights)
    const load = (b) => Object.keys(game.airlines).reduce((s, x) => { const a = game.airlines[x]; return s + (a.term === b.id ? (a.term2 ? a.flights / 2 : a.flights) : 0) + (a.term2 === b.id ? a.flights / 2 : 0); }, 0);
    const cap = (b) => terminalCapacity(b) * 12 / 150;
    // split, and its own terminal has room again (it grew): all its flights back there
    const main = run.byId.get(al.term);
    // (session 4 · A2: only once it grew past the size it had when the airline split — else it would come back, be short
    // again and split again every month)
    if (al.term2 && main && !main.build && !short.some((s) => s.term === al.term) && load(main) + al.flights / 2 <= cap(main) * 0.8
      && terminalCapacity(main) > (al.splitCap || 0)) {
      const from = al.term2;
      al.term2 = null;
      al.splitCap = 0;
      GameEvents.emit('airlineMoved', { id, from, to: al.term });
      return true;
    }
    // (session 4 · A2: only to a terminal where the others fly less than where it is now, or a bigger one — an airline
    // alone in its terminal and still short gains nothing from an empty one of the same size: it splits instead)
    // (round 9 · 1, second pass: an airline moved out of its full terminal came back the next month through this move and was pushed out again — 50 such
    // round trips in 100 months) no move to another terminal sooner than AIRLINE_HOME_MONTHS after the last one
    if (game.month - (al.movedAt === undefined ? -99 : al.movedAt) < AIRLINE_HOME_MONTHS) return noSplit ? false : this.split(id, short, load, cap);
    const mine = al.term2 ? al.flights / 2 : al.flights;
    const others = (b) => load(b) - (b.id === al.term || b.id === al.term2 ? mine : 0);
    const cur = run.byId.get(al.term);
    const ok = Terminal.list().filter((b) => b.id !== al.term && kinds.indexOf(b.kind) >= 0 && (!intl || Terminal.hasPassport(b)) && !b.build
      && !short.some((s) => s.term === b.id) && others(b) + al.flights <= cap(b) * 0.8
      && (!cur || others(b) < others(cur) || terminalCapacity(b) > terminalCapacity(cur) * 1.2));
    if (!ok.length) return noSplit ? false : this.split(id, short, load, cap);
    ok.sort((a, b) => (a.kind !== own) - (b.kind !== own) || kinds.indexOf(a.kind) - kinds.indexOf(b.kind) || a.id - b.id);
    const from = al.term;
    al.term = ok[0].id; al.fallback = ok[0].kind !== own; al.movedAt = game.month;
    GameEvents.emit('airlineMoved', { id, from, to: al.term });
    return true;
  },
  // (round 9 · 1) an airline in a terminal not of its kind back to one of its own kind with room for all its flights: not short at the busy hour, its flights within
  // AIRLINE_HOME_ROOM of what the terminal takes (less than a move's 80 %: the busy hour fills sooner than the day's count says), and not sooner than AIRLINE_HOME_MONTHS after its last move (so a home that fills again does not send it back and forth)
  moveHome(id, short) {
    const al = game.airlines[id], own = this.termKind(id);
    if (!al || !al.term || !own || game.month - (al.movedAt === undefined ? -99 : al.movedAt) < AIRLINE_HOME_MONTHS) return false;
    const intl = this.intl(id);
    const load = (b) => Object.keys(game.airlines).reduce((s, x) => { const a = game.airlines[x]; return s + (a.term === b.id ? (a.term2 ? a.flights / 2 : a.flights) : 0) + (a.term2 === b.id ? a.flights / 2 : 0); }, 0);
    const ok = Terminal.list().filter((b) => b.kind === own && b.id !== al.term && (!intl || Terminal.hasPassport(b)) && !short.some((s) => s.term === b.id)
      && load(b) + al.flights <= terminalCapacity(b) * 12 / 150 * AIRLINE_HOME_ROOM);
    if (!ok.length) return false;
    ok.sort((a, b) => load(a) - load(b) || a.id - b.id);
    const from = al.term;
    al.term = ok[0].id; al.fallback = false; al.movedAt = game.month;
    GameEvents.emit('airlineMoved', { id, from, to: al.term });
    return true;
  },

  // too big for any one terminal: every other flight from a second terminal of its kinds with room for half of them
  split(id, short, load, cap) {
    const al = game.airlines[id];
    if (al.term2 || al.flights < 8) return false;
    const intl = this.intl(id), kinds = Terminal.kindsFor(id);
    const ok = Terminal.list().filter((b) => b.id !== al.term && kinds.indexOf(b.kind) >= 0 && (!intl || Terminal.hasPassport(b)) && !b.build
      && !short.some((s) => s.term === b.id) && load(b) + al.flights / 2 <= cap(b) * 0.8);
    if (!ok.length) return false;
    ok.sort((a, b) => kinds.indexOf(a.kind) - kinds.indexOf(b.kind) || load(a) - load(b) || a.id - b.id);
    al.term2 = ok[0].id;
    al.splitCap = terminalCapacity(run.byId.get(al.term));
    GameEvents.emit('airlineMoved', { id, from: al.term, to: al.term, also: al.term2 });
    return true;
  },

  // ── the night ──
  // the month's moods, discounts that end, cuts and leaving, one airline growing → { joined, grew, cut, left }
  month(eff) {
    const res = { grew: [], cut: [], left: [] };
    for (const id of Object.keys(game.airlines)) {
      const al = game.airlines[id], tp = this.temper(id);
      const t = Terminal.forAirline(id);
      al.term = t ? t.b.id : null; al.fallback = t ? t.fallback : false;
      // (round 6 · group 6: "the first A380 flight" could not happen once the airline had come with a smaller type) a long-haul or cargo airline that came with a type the airport
      // took then brings the first of its list as soon as the airport takes that one (a longer runway, an F stand, a higher fire category): the 777 turns into the A380
      if (AIRLINE_UPGRADE_KINDS.indexOf(AIRLINES[id].kind) >= 0) {
        const best = this.typeFor(id), list = this.types(id);
        if (best && best !== al.type && list.indexOf(best) >= 0 && list.indexOf(best) < list.indexOf(al.type)) { GameEvents.emit('airlineUpgraded', { id, from: al.type, to: best }); al.type = best; }
      }
      if (al.term2) { const b2 = run.byId.get(al.term2); if (!b2 || b2.type !== 'terminal' || b2.id === al.term || Terminal.kindsFor(id).indexOf(b2.kind) < 0) al.term2 = null; }
      let target = MOOD_EFF[0] + MOOD_EFF[1] * eff;
      target += this.chargeMood(id, game.charges[t ? t.b.kind : 'dom']);
      if (al.disc && game.month < al.disc.until) target += DISCOUNT_MOOD * 3;
      if (al.fallback) target -= MOOD_FALLBACK;
      if (!t && this.termKind(id)) target = 10;
      al.mood = clamp(al.mood + (target - al.mood) * MONTH_MOOD_EMA, 0, 100);
      if (al.disc && game.month + 1 >= al.disc.until) { const bonus = al.disc.bonus || 0; al.disc = null; if (bonus) al.owed = (al.owed || 0) + bonus; GameEvents.emit('discountEnded', { id, bonus }); }
      al.low = al.mood < LEAVE_MOOD ? (al.low || 0) + 1 : 0;
      if (al.low >= LEAVE_MONTHS * tp.patience * diff().patience) {
        al.flights--;
        al.low = 0;
        if (al.flights <= 0) {
          delete game.airlines[id];
          game.declined[id] = game.month + 12;
          res.left.push(id);
          GameEvents.emit('airlineLeft', { id });
        } else { res.cut.push(id); GameEvents.emit('airlineCut', { id, flights: al.flights }); }
      }
    }
    // session 4: every happy airline with demand and room grows, the happiest first, by AIRLINE_GROW_SHARE of its
    // flights (at least one), as far as the demand left in its segment goes; the bottlenecks are counted once
    const short = Market.bottlenecks(), taken = {};
    // (round 4 · second pass, G1: the nights' bottleneck lines of the last year — what the payback cards call "short", sim/invest.js shortYear)
    if (!game.stats.shortHist) game.stats.shortHist = [];
    game.stats.shortHist.push(short.map((s) => [s.res, s.term || 0]));
    if (game.stats.shortHist.length > MONTHS_PER_YEAR) game.stats.shortHist.splice(0, game.stats.shortHist.length - MONTHS_PER_YEAR);
    // … unless the played day was chaos: more than AIRLINE_DUTY_MAX of the tray's tasks went past the hands to the duty
    // officer (late, or the tray full) — the airlines saw it and add nothing (the airport outgrew doing it by hand)
    const tk = game.day && game.day.st && game.day.st.tasks;
    // (session 4 · A2: a share of all the day's jobs — the tray's and those the teams and systems did — so a burst at a
    // big airport run by its teams is not chaos; at an airport run by hand it is the tray's share as before)
    const jobs = tk ? tk.made + (tk.team || 0) : 0;
    res.duty = jobs >= 10 ? (tk.expired + tk.overflow) / jobs : 0;
    // (session 4 · A2: the airlines judge the last days, not one: the day's share averaged with the earlier ones —
    // one lucky day does not undo a run of chaotic ones)
    game.stats.dutyAvg = Math.round((DUTY_AVG_K * res.duty + (1 - DUTY_AVG_K) * (game.stats.dutyAvg || 0)) * 1000) / 1000;
    res.dutyAvg = game.stats.dutyAvg;
    // (round 6 · group 6) a deal that has ended: the flights the airline promised for it come now, as many as the demand left in its segment takes (the rest stay owed to the next month), whatever its mood
    for (const id of Object.keys(game.airlines)) {
      const al = game.airlines[id];
      if (!(al.owed > 0) || !AIRCRAFT[al.type] || !this.canCome(id)) continue;
      const seg = this.seg(id);
      let n = al.owed;
      if (seg) {
        const left = Market.unserved(seg) - (taken[seg] || 0);
        n = Math.min(n, Math.floor(left / (AIRCRAFT[al.type].seats * LOAD_MAX)));
        if (n > 0) taken[seg] = (taken[seg] || 0) + n * AIRCRAFT[al.type].seats * LOAD_AIM;
      }
      if (n <= 0) continue;
      al.flights += n; al.owed -= n;
      res.grew.push(id);
      GameEvents.emit('airlineGrew', { id, flights: al.flights, by: n, deal: true });
    }
    const calm = game.stats.dutyAvg <= AIRLINE_DUTY_MAX;
    game.stats.duty = Math.round(res.duty * 100) / 100;
    // (round 8, the owner: "the airlines do not move by themselves to an empty terminal") an airline whose own terminal is short moves to one of its kinds with
    // room whatever its mood or the hands — an unhappy one, unhappy because its terminal is full, stayed there; the growing ones move below. At most
    // AIRLINE_MOVES_MONTH a month, the biggest first; only a move to a terminal with room, never a split between two (that is for the growing ones)
    // (round 9 · 1) an airline in a terminal not of its kind goes home once a terminal of its own kind has room (Terminal.forAirline keeps it where it is until then)
    for (const id of Object.keys(game.airlines)) { const al = game.airlines[id]; if (al.fallback && al.term && !al.term2) this.moveHome(id, short); }
    let moved = 0;
    const stuck =Object.keys(game.airlines).filter((id) => { const al = game.airlines[id]; return al.term && short.some((s) => s.term === al.term) && !(calm && al.mood >= GROW_MOOD); })
      .sort((a, b) => game.airlines[b].flights - game.airlines[a].flights || (a < b ? -1 : 1));
    for (const id of stuck) { if (moved >= AIRLINE_MOVES_MONTH) break; if (this.move(id, short, true)) moved++; }
    const grow = !calm ? [] : Object.keys(game.airlines).filter((id) => {
      const al = game.airlines[id];
      if (al.mood < GROW_MOOD || al.flights >= this.kind(id).max || !this.canCome(id)) return false;
      // a terminal short: the airline may move to one with room (and grows from the next month)
      if (!Market.room(id, short)) { this.move(id, short); return false; }
      return true;
    }).sort((a, b) => game.airlines[b].mood - game.airlines[a].mood || (a < b ? -1 : 1));
    for (const id of grow) {
      const al = game.airlines[id], seg = this.seg(id);
      if (!AIRCRAFT[al.type]) continue;
      const seats = AIRCRAFT[al.type].seats;
      let n = Math.max(1, Math.round(al.flights * AIRLINE_GROW_SHARE));
      n = Math.min(n, this.kind(id).max - al.flights);
      if (seg) {
        const left = Market.unserved(seg) - (taken[seg] || 0);
        n = Math.min(n, Math.floor(left / (seats * LOAD_MAX)));
        if (n > 0) taken[seg] = (taken[seg] || 0) + n * seats * LOAD_AIM;
      }
      if (n <= 0) continue;
      al.flights += n;
      res.grew.push(id);
      GameEvents.emit('airlineGrew', { id, flights: al.flights, by: n });
    }
    Meters.updateAirlines();
    return res;
  }
};
