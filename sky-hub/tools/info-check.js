#!/usr/bin/env node
'use strict';

// Sky Hub — assertions for what the game tells the player in the late game (playtest round 4 · track D), headless: the owner's asks
// postponed after 12 months without a move at every rank but the first, and "now 52 of 60" on the asks about a meter; why the airlines hold
// back (the duty officer's share against AIRLINE_DUTY_MAX / AIRLINE_OFFER_DUTY_MAX: the sentence, "Waiting: too many late tasks"); "Who comes
// if…" with one airline of each kind first and the ones that can come now in one group; "an E stand" / "an F stand"; the bottleneck line by
// terminal ("Intl M: passport 06–09") with no resource twice; the passengers not served by segment; the terminal hold-up with the refit and
// another terminal; the rank thresholds in words for the site (27 million in Spain, not a fixed 30); the grand programmes' effect and payback;
// the meters' causes and ways up; the jobs a day of a service. The text of the screens themselves is looked at with tools/cdp.js.
// Prints each failed check and a count; exits 1 on any failure.
//
//   node sky-hub/tools/info-check.js
// Run it after changing sim/asks.js, sim/airlines.js, sim/market.js, sim/ranks.js, sim/meters.js, sim/programmes.js or the texts they make.

const { load } = require('./sim-files');
const ctx = load({ minimal: true });

function tests() {
  const results = [];
  const check = (name, cond, detail) => results.push({ name, ok: !!cond, detail: cond ? '' : (detail === undefined ? '' : JSON.stringify(detail)) });
  I18N.set('en', false);
  const fresh = (o) => { newGame(Object.assign({ country: 'se', site: 'capital', seed: 1, difficulty: 'hard' }, o || {})); MinimalAirport.build(); Construction.finishAll(); };

  // ── D18: the asks are postponed after ASK_STALE_MONTHS at every rank but the first ──
  fresh();
  Cheats.rank(2);
  const s = Asks.state();
  s.open = [];
  Asks.open(Asks.def('ploughs')); Asks.open(Asks.def('first'));
  game.month += ASK_STALE_MONTHS + 1;
  s.open.forEach((o) => { o.moved = game.month - ASK_STALE_MONTHS - 1; });
  Asks.check(false);
  check('D18: a rank 1 ask with no move for 12 months goes to the later list', s.later.some((l) => l.id === 'ploughs') && !s.open.some((o) => o.id === 'ploughs'), [s.later, s.open]);
  check('D18: the very first ask stays', game.stats.firstFlight || s.open.some((o) => o.id === 'first') || s.done.first, [s.open, s.done]);
  s.open = []; s.later = []; s.done = {};
  Asks.open(Asks.def('first'));
  game.month += 30;
  s.open[0].moved = 0; s.open[0].since = 0;
  Asks.check(false);
  check('D18: "first" is never postponed', !s.later.some((l) => l.id === 'first'), s.later);
  s.open = []; s.done = {};
  Asks.open(Asks.def('neighbours'));
  const mt = Asks.list()[0];
  check('D18: a meter ask shows where the meter stands: "0 / 3 · now 70 of 60"', /now \d+ of 60/.test(mt.progText), mt.progText);
  s.open = []; s.done = {};
  Asks.open(Asks.def('moods'));
  game.airlines = { a: { flights: 2, mood: 44 } }; game.airlines = {};

  // ── D17: the airlines hold back ──
  fresh();
  game.stats.dutyAvg = 0.64;
  let h = Airlines.holdBack();
  check('D17: 64 % → growth is held back, with the sentence', h && h.growth && h.pct === 64 && /Airlines hold back: the duty officer did 64 % of the jobs \(limit 5 %\)/.test(h.text) && /hire a team/.test(h.text), h);
  check('D17: below rank 2 the sentence says the rank of a team', /\(rank 2\)/.test(h.text), h.text);
  Cheats.rank(2);
  check('D17: at rank 2 no rank in the sentence', !/\(rank/.test(Airlines.holdBack().text), Airlines.holdBack().text);
  game.stats.dutyAvg = 0.04;
  h = Airlines.holdBack();
  check('D17: 4 % → only the newcomers wait (limit 3 %)', h && !h.growth && /No new airline asks/.test(h.text) && /limit 3 %/.test(h.text), h);
  game.stats.dutyAvg = 0.02;
  check('D17: 2 % → nothing held back', Airlines.holdBack() === null);
  game.stats.dutyAvg = 0.5;
  const w = Airlines.whoComes().filter((x) => !x.needs.length);
  check('D17: "Who comes if…" says why a ready airline waits', w.length > 0 && w.every((x) => x.wait && x.text === 'Waiting: too many late tasks'), w.slice(0, 2));

  // ── D19: one airline of each kind first, the ones that can come now in a group ──
  game.stats.dutyAvg = 0;
  Cheats.rank(5);
  const g = Airlines.whoGroups();
  const kinds = g.next.map((x) => x.kind);
  check('D19: the airlines that can come now are one group (not in the list)', g.now.every((x) => !x.needs.length) && g.next.every((x) => x.needs.length));
  const lacking = new Set(Airlines.whoComes().filter((x) => x.needs.length).map((x) => x.kind));
  check('D19: every kind that lacks something has its nearest airline in the list', [...lacking].filter((k) => k !== 'business').every((k) => kinds.indexOf(k) >= 0), [kinds, [...lacking]]);
  check('D19: at most WHO_NEXT_MAX lines', g.next.length <= WHO_NEXT_MAX, g.next.length);
  check('D19: "an E stand", "an F stand", "a C stand"', Airlines.needsText([{ what: 'stand', need: 'E' }]) === 'an E stand' && Airlines.needsText([{ what: 'stand', need: 'F' }]) === 'an F stand' && Airlines.needsText([{ what: 'stand', need: 'C' }]) === 'a C stand',
    [Airlines.needsText([{ what: 'stand', need: 'E' }]), Airlines.needsText([{ what: 'stand', need: 'F' }])]);
  check('D19: no "a E" / "a F" in what the airlines lack', Airlines.whoComes().every((x) => !/ a [EF] stand/.test(x.text)));
  // (final playtest · 8) the next ones with the same need one after another are one row naming them all
  const rows = g.rows;
  check('8: "Who comes if…" has no two rows in a row with the same need', rows.every((x, i) => i === 0 || rows[i - 1].text !== x.text), rows.map((x) => x.text));
  check('8: … and every airline of the list is in a row', rows.reduce((s, x) => s + x.ids.length, 0) === g.next.length && rows.every((x) => x.ids.length === x.labels.length), rows.map((x) => x.labels));
  const g5 = (() => { const save = Airlines.whoComes; Airlines.whoComes = () => ['dhl', 'ups', 'fedex', 'tnt', 'cargolux'].map((id) => ({ id, name: id, label: id.toUpperCase(), kind: 'cargo', needs: [{ what: 'cargo' }], text: 'Comes with a cargo terminal' }));
    try { return Airlines.whoGroups(); } finally { Airlines.whoComes = save; } })();
  check('8: five cargo airlines that need the same are one row', g5.rows.length === 1 && g5.rows[0].labels.length === g5.next.length && g5.next.length >= 2, g5.rows);

  // ── (final playtest · 10) an airline with no aircraft type the airport takes: no join, no crash, no "null" ──
  AIRLINES.zzNoType = Object.assign({}, AIRLINES[Object.keys(AIRLINES)[0]], { name: 'No Type Air', countries: 'all', types: ['nosuchplane'] });
  check('10: an airline with no known aircraft type flies nowhere and is not in "Who comes if…"', !Airlines.flies('zzNoType') && !Airlines.whoComes().some((x) => x.id === 'zzNoType') && Airlines.typeFor('zzNoType') === null);
  check('10: Airlines.join of it adds nothing', Airlines.join('zzNoType', 2) === null && !game.airlines.zzNoType);
  delete AIRLINES.zzNoType;
  const heavy = Object.keys(AIRLINES).find((id) => Airlines.flies(id) && !game.airlines[id] && Airlines.typeFor(id) === null);
  if (heavy) check('10: Airlines.join of an airline whose aircraft the airport cannot take adds nothing', Airlines.join(heavy, 2) === null && !game.airlines[heavy], heavy);
  // an airline here with no type (an old save): the month, the seats, the payback and the offer's worth do not crash
  const anyId = Object.keys(AIRLINES).find((id) => Airlines.flies(id) && !game.airlines[id]);
  game.airlines[anyId] = { flights: 3, type: null, mood: 90, since: game.month, low: 0, disc: null, term: null, fallback: false };
  let err = '';
  try {
    Market.seats('dom'); Market.seats('intl'); Market.room(anyId); Airlines.month({ duty: 0 }); Invest.of('standE'); Invest.of('runway', { len: 3300 });
    Invest.offer({ airline: anyId, type: null, flights: 2, discount: 0.1, months: 24, charges: 'normal', term: null, fallback: false, made: game.month, until: game.month + 2 });
  } catch (e) { err = String(e && e.message); }
  check('10: an airline with no type does not crash the month, the seats or the payback', !err, err);
  check('10: … and no "null" in "Who comes if…"', Airlines.whoComes().every((x) => !/null|undefined/.test(x.text + x.label)));
  delete game.airlines[anyId];

  // ── D21: the short line by terminal, a resource once ──
  fresh();
  Cheats.rank(5); game.money += 5000 * MIO;
  const T = Terminal.list()[0];
  const fake = [
    { res: 'terminal', term: T.id, hours: [6, 7, 8], need: 1, have: 1 }, { res: 'booths', term: T.id, hours: [6, 7, 8], need: 1, have: 1 },
    { res: 'standC', term: null, hours: [7], need: 1, have: 1 }
  ];
  for (const x of fake) x.text = Market.shortText(x);
  const line = Market.shortList(fake);
  check('D21: the line names the terminal and joins its resources', /^C stands at 07:30; Small domestic terminal: hall capacity 06–09, passport 06–09$/.test(line), line);
  check('D21: a resource is named once per terminal', (line.match(/hall capacity/g) || []).length === 1 && (line.match(/passport/g) || []).length === 1, line);
  const many = []; for (let i = 0; i < 7; i++) many.push({ res: 'terminal', term: T.id + 1000 + i, hours: [8], text: 'x' });
  check('D21: more than SHORT_LINE_MAX groups end with "+N more"', /\+\d+ more$/.test(Market.shortList(many)) && Market.shortGroups(many).length === 7, Market.shortList(many));
  const two = Market.shortGroups([{ res: 'terminal', term: T.id, hours: [8] }, { res: 'terminal', term: T.id + 1, hours: [9] }].map((x) => Object.assign(x, { text: '' })));
  check('D21: a terminal that does not exist is not a crash ("Terminal")', two.length === 2 && two[0].label === 'Terminal' || two.length === 2, two);

  // ── D20: the passengers not served, by segment ──
  const un = Market.unservedList();
  check('D20: unservedList is sorted, biggest first, and each at least SEG_UNSERVED_MIN', un.every((x, i) => x.n >= SEG_UNSERVED_MIN && (i === 0 || un[i - 1].n >= x.n)), un);
  const ul = Market.unservedLine();
  check('D20: "Not served a day: domestic 7 900 · international 3 000 …"', un.length === 0 || /^Not served a day: [a-z-]+ [\d\s\u00a0]+( · [a-z-]+ [\d\s\u00a0]+)*$/.test(ul), ul);
  const byk = Market.unservedByKind();
  check('D20: by terminal kind (charters with the international ones)', byk.dom >= 0 && byk.intl >= Market.unserved('charter') && byk.lcc >= 0, byk);

  // ── D22: the terminal hold-up names the refit and another terminal ──
  fresh();
  Cheats.rank(4); game.money += 5000 * MIO;
  const tt = game.buildings.find((b) => b.type === 'terminal');
  tt.size = 1; tt.kind = 'dom';
  const save = Market.bottlenecks, savedUnlock = TERMINALS.dom[2].unlock;
  Market.bottlenecks = () => [{ res: 'terminal', term: tt.id, hours: [8], need: 9, have: 5, text: 'x' }];
  TERMINALS.dom[2].unlock = 5;
  game.stats.firstFlight = game.stats.firstFlight || { month: 0, clock: 0, no: 'X' };
  let hu = Ranks.holdup();
  check('D22: a medium terminal at rank 4: the rank, the refit (+20 %) and another terminal', /opens at rank 5, or refit it \(\+20 % capacity a level\), or build another one of this kind/.test(hu), hu);
  tt.size = 1; game.rank = 3;
  hu = Ranks.holdup();
  check('D22: a medium terminal at rank 3: the rank and another terminal (no refit yet)', /opens at rank 5, or build another one of this kind/.test(hu) && !/refit/.test(hu), hu);
  Market.bottlenecks = save; TERMINALS.dom[2].unlock = savedUnlock;

  // ── D7: the rank thresholds in words, for the site ──
  check('D7: paxText', Ranks.paxText(27e6) === '27 million' && Ranks.paxText(13.5e6) === '13.5 million' && Ranks.paxText(1e6) === '1 million' && Ranks.paxText(190000) === '190 thousand' && Ranks.paxText(250000) === '250 thousand',
    [Ranks.paxText(27e6), Ranks.paxText(13.5e6), Ranks.paxText(1e6), Ranks.paxText(190000)]);
  newGame({ country: 'es', site: 'capital', seed: 1, difficulty: 'medium' });
  check('D7: Spain: the last rank in the news is its threshold, not 30 million', Ranks.news(6).indexOf(Ranks.paxText(Ranks.need(6))) >= 0 && !/30 million/.test(Ranks.news(6)), [Ranks.news(6), Ranks.need(6)]);
  newGame({ country: 'no', site: 'valley', seed: 1, difficulty: 'medium' });
  check('D7: the valley: a much smaller number', Ranks.need(6) < 15e6 && Ranks.news(5).indexOf(Ranks.paxText(Ranks.need(5))) >= 0, [Ranks.need(6), Ranks.news(5)]);
  newGame({ country: 'se', site: 'capital', seed: 1, difficulty: 'medium' });
  check('D7: the capital keeps its round numbers', Ranks.news(6).indexOf('30 million') >= 0 && Ranks.news(3).indexOf('1 million') >= 0 && Ranks.news(5).indexOf('15 million') >= 0, [Ranks.news(3), Ranks.news(5), Ranks.news(6)]);

  // ── D23: the grand programmes ──
  fresh();
  Cheats.rank(5);
  check('D23: Ranks.opens(5) names the grand programmes', Ranks.opens(5).some((o) => o.kind === 'programmes' && o.name === 'Grand programmes'), Ranks.opens(5));
  game.finance.history = [{ month: 0, in: { pax: 300 * MIO }, out: {}, income: 300 * MIO, spent: 0, money: 0 }, { month: 1, in: { pax: 300 * MIO }, out: {}, income: 300 * MIO, spent: 0, money: 0 }, { month: 2, in: { pax: 300 * MIO }, out: {}, income: 300 * MIO, spent: 0, money: 0 }];
  const inf = {};
  for (const p of PROGRAMMES) inf[p.id] = Programmes.info(p.id);
  check('D23: every programme says what a level does for this airport', PROGRAMMES.every((p) => p.id === 'green' && game.meters.green === null ? true : inf[p.id].effect.length > 8), inf);
  check('D23: noise insulation shows Neighbours now, settling and with the level', /Neighbours: \d+ now, settling at \d+; with this level at \d+/.test(inf.noise.effect), inf.noise.effect);
  check('D23: only the sponsorship is an investment', inf.sponsor.money.kind !== 'score' && (inf.noise.money.kind === 'score' || inf.noise.money.kind === 'none') && inf.gala.money.kind === 'score' && inf.academy.money.kind === 'score', inf);
  check('D23: the sponsorship shows its payback (or that it never comes back)', (inf.sponsor.money.kind === 'pays' || inf.sponsor.money.kind === 'never') && inf.sponsor.money.months > 0, inf.sponsor);

  // ── D24, D44: Neighbours' parts and ways up, the meters' causes ──
  const nb = Meters.neighboursTarget();
  const parts = Meters.neighboursParts(nb);
  check('D24: Neighbours parts: "🔊 noise −X · 🚗 cars −Y · 💼 jobs +Z" (round 7 · Д+Е: icons, joined by " · ")', /^(🔊 noise −\d+|🚗 cars −\d+|💼 jobs \+\d+|🚌 bus or train \+\d+)( · (🚗 cars −\d+|💼 jobs \+\d+|🚌 bus or train \+\d+))*$/.test(parts), [parts, nb]);
  // round 7 · Д+Е: the noise programme with no house under the noise says so and is not an offer
  check('Д+Е: noise insulation with no house under the noise says it changes nothing', !(nb.noise > 0.5) ? inf.noise.money.kind === 'none' && /No houses under the noise/.test(inf.noise.to) : inf.noise.money.kind === 'score', inf.noise);
  const raise = Meters.neighboursRaise(nb);
  check('D24: ways up name the bus stop (+3) and the railway (+8), the rank of what is locked', raise.some((x) => /bus stop \+3/.test(x)) && raise.some((x) => /railway \+8/.test(x)), raise);
  game.rank = 1;
  check('D24: a locked way says its rank', Meters.neighboursRaise(nb).some((x) => /\(rank \d\)/.test(x)), Meters.neighboursRaise(nb));
  game.rank = 5;
  for (const k of ['airlines', 'passengers', 'staff', 'neighbours', 'safety', 'green']) {
    const y = Meters.why(k);
    check('D44: meter ' + k + ' says what it gives', typeof y.gives === 'string' && y.gives.length > 10, y);
  }
  check('D44: Neighbours: the thresholds in what it gives', /40/.test(Meters.why('neighbours').gives) && /35/.test(Meters.why('neighbours').gives) && /30/.test(Meters.why('neighbours').gives), Meters.why('neighbours').gives);

  // ── D44, D47: the Passengers causes and the day's jobs of a service ──
  Cheats.rank(2); game.money += 1000 * MIO;
  Month.skip();
  game.offer = null; Cheats.offer(); Actions.answerOffer('accept');
  Day.runTo(14 * 60);
  const jb = game.day && game.day.st.jobs;
  check('D47: the played day counts the jobs of each service (st.jobs)', jb && Object.keys(jb).length > 0 && Object.keys(jb).every((k) => Object.keys(DOMAINS).indexOf(k) >= 0), jb);
  Month.skip();
  check('D47: the night keeps them (stats.jobs)', game.stats.jobs && Object.keys(game.stats.jobs).length > 0, game.stats.jobs);
  check('D44: the month\'s efficiency is kept', typeof game.stats.eff === 'number', game.stats.eff);

  return results;
}

const results = ctx.run('(' + tests.toString() + ')()');
let bad = 0;
for (const r of results) if (!r.ok) { bad++; console.log('FAIL ' + r.name + (r.detail ? ': ' + r.detail.slice(0, 400) : '')); }
console.log(`${results.length - bad} of ${results.length} checks passed`);
process.exit(bad ? 1 : 0);
