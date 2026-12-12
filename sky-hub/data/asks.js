'use strict';

// Sky Hub — the owner's asks (SPEC.md › Рост аэропорта: «Просьбы владельца»): optional goals with a grant, one or two
// open at a time (ASKS_ACTIVE), in this order, from the first runway to the World hub — together they lead a player
// through the whole game, but nothing requires them. sim/asks.js opens the next one whose rank has come, checks the
// open ones at dawn, every hour and at the night, shows their progress and pays the grant (× the country's price
// level) when one is done; one that can no longer be done (fire category 9 after the long-haul flights came) fails.
// Read by sim/asks.js and the ask line of the HUD (the text through tr(), with {n}).
//
// ASKS[i]: id, text (English, {n} from the goal), rank (it opens from this rank), after (an ask id: it opens only once
// that one is done or skipped), when ('works': it opens only once the airport works, Market.works), grant (M), snowOnly, goal:
//   { kind: 'firstFlight' }                       the airport works and its first flight has landed
//   { kind: 'build', type, n, tkind?, size? }    n buildings of a type built (a terminal of a kind and at least a size)
//   { kind: 'upgrade', key }                      an upgrade bought (runway lights, a jet bridge, …)
//   { kind: 'airlines', n, intl?, akind? }        n airlines flying (international ones, of a kind)
//   { kind: 'level', lv, n }                      n services at level lv or above
//   { kind: 'runwayLen', len }                    a runway at least this long
//   { kind: 'runways', n }                        n runways
//   { kind: 'moods', min, months }                no airline below min for months in a row (at the night)
//   { kind: 'meter', key, min, months }           a meter at min or above for months in a row
//   { kind: 'fireBefore', cat, akind }            fire category cat before an airline of that kind flies here
//   { kind: 'type', type }                        a flight of an aircraft type has left (game.stats.types)
//   { kind: 'flights', n, scale? }                n flights a day scheduled (scale: × the site's share, Ranks.k, to ten)
//   { kind: 'paxYear', n, scale? }                n million passengers in the last twelve months (scale: × the site's share)
//   { kind: 'programmes', n }                     the grand programmes at n levels in total (sim/programmes.js total)
//   { kind: 'ploughs', n }                        a snow plough depot with n ploughs before the winter

const ASKS = [
  { id: 'first', rank: 1, grant: 10, text: 'Open the airport: build the basics and receive the first flight', goal: { kind: 'firstFlight' } },
  // (round 5 · group 2: it opens as soon as the airport works — before the first flight asks the player to "send the fuel truck" — and says why: the farm
  // comes with the airport's own first truck, without it the supplier's truck fuels and the fuel fee is not yours)
  { id: 'fuel', rank: 1, when: 'works', grant: 4, text: 'Get your first fuel truck: build a fuel farm, it comes with one, and every refuelling then pays you', goal: { kind: 'build', type: 'fuel', n: 1 } },
  { id: 'three', rank: 1, grant: 8, text: 'Have {n} airlines flying here', goal: { kind: 'airlines', n: 3 } },
  { id: 'lights', rank: 1, grant: 5, text: 'Buy runway lights: flights in the dark', goal: { kind: 'upgrade', key: 'lights' } },
  { id: 'ploughs', rank: 1, grant: 8, snowOnly: true, text: 'Get a snow plough depot with {n} ploughs before the winter', goal: { kind: 'ploughs', n: 2 } },
  { id: 'team', rank: 2, grant: 8, text: 'Hire your first team', goal: { kind: 'level', lv: 1, n: 1 } },
  { id: 'intl', rank: 2, grant: 20, text: 'Attract the first international airline', goal: { kind: 'airlines', n: 1, intl: true } },
  { id: 'runway2500', rank: 2, grant: 20, text: 'Lengthen a runway to {n} m', goal: { kind: 'runwayLen', len: 2500 } },
  { id: 'moods', rank: 2, grant: 25, text: 'Half a year with no airline below {n}', goal: { kind: 'moods', min: 50, months: 6 } },
  { id: 'lcc', rank: 2, grant: 15, text: 'Open a low-cost terminal', goal: { kind: 'build', type: 'terminal', tkind: 'lcc', n: 1 } },
  { id: 'teams5', rank: 2, grant: 15, text: 'Have {n} services run by teams', goal: { kind: 'level', lv: 1, n: 5 } },
  { id: 'system', rank: 3, grant: 20, text: 'Buy your first system', goal: { kind: 'level', lv: 2, n: 1 } },
  { id: 'bridge', rank: 3, grant: 10, text: 'Give a stand a jet bridge', goal: { kind: 'upgrade', key: 'bridge' } },
  { id: 'fire9', rank: 3, grant: 40, text: 'Fire category {n} before the long-haul flights come', goal: { kind: 'fireBefore', cat: 9, akind: 'longhaul' } },
  { id: 'stars', rank: 3, grant: 30, text: 'Passengers at {n} or more for three months', goal: { kind: 'meter', key: 'passengers', min: 75, months: 3 } },
  { id: 'longhaul', rank: 3, grant: 50, text: 'Attract the first long-haul airline', goal: { kind: 'airlines', n: 1, akind: 'longhaul' } },
  { id: 'cargo', rank: 3, grant: 40, text: 'Attract a cargo airline', goal: { kind: 'airlines', n: 1, akind: 'cargo' } },
  { id: 'neighbours', rank: 3, grant: 30, text: 'Neighbours at {n} or more for three months', goal: { kind: 'meter', key: 'neighbours', min: 60, months: 3 } },
  { id: 'runway2', rank: 4, grant: 150, text: 'Build a second runway', goal: { kind: 'runways', n: 2 } },
  { id: 'flights100', rank: 4, grant: 100, text: '{n} flights a day', goal: { kind: 'flights', n: 100 } },
  { id: 'green', rank: 4, grant: 50, text: 'A Green score of {n} for three months', goal: { kind: 'meter', key: 'green', min: 60, months: 3 } },
  { id: 'rail', rank: 4, grant: 200, text: 'Bring the train to the airport', goal: { kind: 'build', type: 'rail', n: 1 } },
  { id: 'runway3', rank: 5, grant: 250, text: 'Build a third runway', goal: { kind: 'runways', n: 3 } },
  { id: 'a380', rank: 5, grant: 200, text: 'The first A380 flight', goal: { kind: 'type', type: 'a388' } },
  { id: 'large', rank: 5, grant: 200, text: 'Grow a terminal to its large size', goal: { kind: 'build', type: 'terminal', size: 2, n: 1 } },
  { id: 'integrated', rank: 5, grant: 100, text: 'Link a service with integrated systems', goal: { kind: 'level', lv: 3, n: 1 } },
  { id: 'safety', rank: 5, grant: 150, text: 'Safety at {n} or more for a year', goal: { kind: 'meter', key: 'safety', min: 80, months: 12 } },
  { id: 'flights300', rank: 6, grant: 300, text: '{n} flights a day', goal: { kind: 'flights', n: 300, scale: true } },
  // after the final (session 5 · A1): goals for the endless play
  { id: 'stars90', rank: 6, grant: 400, text: 'Passengers at {n} or more for a year', goal: { kind: 'meter', key: 'passengers', min: 90, months: 12 } },
  { id: 'pax40', rank: 6, grant: 500, text: 'Carry {n} million passengers a year', goal: { kind: 'paxYear', n: 40, scale: true } },
  { id: 'airlines25', rank: 6, grant: 400, text: 'Have {n} airlines flying here', goal: { kind: 'airlines', n: 25 } },
  { id: 'green80', rank: 6, grant: 400, text: 'A Green score of {n} for six months', goal: { kind: 'meter', key: 'green', min: 80, months: 6 } },
  { id: 'safety90', rank: 6, grant: 600, text: 'Safety at {n} or more for two years', goal: { kind: 'meter', key: 'safety', min: 90, months: 24 } },
  { id: 'pax60', rank: 6, grant: 1000, text: 'Carry {n} million passengers a year', goal: { kind: 'paxYear', n: 60, scale: true } }
];

// round 3 · LATE: what the owner asks when every ask above is done, postponed or on the later list (sim/asks.js endless): these in turn,
// the number from the airport as it is (ASK_ENDLESS_MORE × now), the grant ASK_ENDLESS_GRANT months of its earnings. Texts shared with
// the asks above except the programmes' one.
const ASK_ENDLESS = [
  { kind: 'paxYear', text: 'Carry {n} million passengers a year' },
  { kind: 'flights', text: '{n} flights a day' },
  { kind: 'programmes', text: 'Raise the grand programmes to {n} levels in total' },
  { kind: 'airlines', text: 'Have {n} airlines flying here' }
];
