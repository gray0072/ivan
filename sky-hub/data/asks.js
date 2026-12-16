'use strict';

// Sky Hub — the owner's asks (SPEC.md › Airport growth: the owner's asks): optional goals with a grant, one or two
// open at a time (ASKS_ACTIVE), in this order, from the first runway to the World hub — together they lead a player
// through the whole game, but nothing requires them. sim/asks.js opens the next one whose rank has come, checks the
// open ones at dawn, every hour and at the night, shows their progress and pays the grant (× the country's price
// level) when one is done; one that can no longer be done (fire category 9 after the long-haul flights came) fails.
// Read by sim/asks.js and the ask line of the HUD (the text through tr(), with {n}).
//
// ASKS[i]: id, text (English, {n} from the goal; round 7 · group B: at most six words, it is the ask line's title on a phone), why (the
// longer reason, shown in the ask's detail), how (what to do, one short line for the detail when Asks.how has nothing more exact), show
// (where the detail's "Show me" goes, Asks.target: { tool } a build tool picked; { card, tool? } the card of a building of that kind — 'runway'
// (the longest; with up: the first without that upgrade), 'stand' (a contact stand without a jet bridge), 'terminal' (the biggest), any
// building type — or the tool when there is none; { ops: lv } the Services screen at the service that would take that level, at its step; { screen }
// a screen; { meter } the meters' pop-up at that meter; { mode } a map mode; { prog: true } the grand programmes; { first: true } the tool
// of the first basic part the airport lacks), rank (it opens from this rank), after (an ask id: it opens only once that one is done or
// skipped), when ('works': it opens only once the airport works, Market.works), now (it takes a place as soon as it can open, putting back
// the newest ask nobody has started, like 'works' does), grant (M), snowOnly, goal:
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
  { id: 'first', rank: 1, grant: 10, text: 'Open the airport', why: 'Build the basics and receive the first flight', how: 'The build guide (top right) shows each step and lights up its tool', show: { first: true }, goal: { kind: 'firstFlight' } },
  // (round 5 · group 2: it opens as soon as the airport works — before the first flight asks the player to "send the fuel truck" — and says why: the farm
  // comes with the airport's own first truck, without it the supplier's truck fuels and the fuel fee is not yours)
  { id: 'fuel', rank: 1, when: 'works', grant: 4, text: 'Get your first fuel truck', why: 'A fuel farm comes with one, and every refuelling then pays you', how: 'Set the fuel farm beside the apron or a taxiway. No room there? Draw a taxiway out to a free place first', show: { tool: 'fuel' }, goal: { kind: 'build', type: 'fuel', n: 1 } },
  { id: 'three', rank: 1, grant: 8, text: 'Have {n} airlines flying here', how: 'An airline sends an offer every few months: accept it', show: { screen: 'airlines' }, goal: { kind: 'airlines', n: 3 } },
  { id: 'lights', rank: 1, grant: 5, text: 'Buy runway lights', why: 'Flights can then land and leave in the dark', how: 'Open the runway\'s card and buy its lights', show: { card: 'runway', up: 'lights' }, goal: { kind: 'upgrade', key: 'lights' } },
  { id: 'ploughs', rank: 1, grant: 8, snowOnly: true, text: '{n} snow ploughs before the winter', why: 'Snow closes the runway: a depot\'s ploughs clear it', how: 'Build a snow depot, then buy ploughs on its card', show: { card: 'snowDepot', tool: 'snowDepot' }, goal: { kind: 'ploughs', n: 2 } },
  { id: 'team', rank: 2, now: true, grant: 8, text: 'Hire your first team', how: 'In 👷 Services pick the busiest service and hire its team', show: { ops: 1 }, goal: { kind: 'level', lv: 1, n: 1 } },
  { id: 'intl', rank: 2, grant: 20, text: 'Attract the first international airline', how: 'Airlines shows what each airline needs to come', show: { screen: 'airlines' }, goal: { kind: 'airlines', n: 1, intl: true } },
  { id: 'runway2500', rank: 2, grant: 20, text: 'Lengthen a runway to {n} m', how: 'Open the runway\'s card and lengthen it', show: { card: 'runway' }, goal: { kind: 'runwayLen', len: 2500 } },
  { id: 'moods', rank: 2, grant: 25, text: 'All airlines {n}+ for six months', why: 'No airline\'s mood below {n} for six months in a row', how: 'Flights on time, short queues and fair fees: Airlines shows each mood', show: { screen: 'airlines' }, goal: { kind: 'moods', min: 50, months: 6 } },
  { id: 'lcc', rank: 2, grant: 15, text: 'Open a low-cost terminal', how: 'Pick the low-cost terminal and place it', show: { tool: 'terminalLcc' }, goal: { kind: 'build', type: 'terminal', tkind: 'lcc', n: 1 } },
  { id: 'teams5', rank: 2, grant: 15, text: 'Have {n} services run by teams', how: 'In 👷 Services hire a team for each busy service', show: { ops: 1 }, goal: { kind: 'level', lv: 1, n: 5 } },
  { id: 'system', rank: 3, grant: 20, text: 'Buy your first system', how: 'In 👷 Services a service with a team takes step 2: a system', show: { ops: 2 }, goal: { kind: 'level', lv: 2, n: 1 } },
  { id: 'bridge', rank: 3, grant: 10, text: 'Give a stand a jet bridge', how: 'Open the card of a stand at the terminal and buy a jet bridge', show: { card: 'stand', tool: 'standC' }, goal: { kind: 'upgrade', key: 'bridge' } },
  { id: 'fire9', rank: 3, grant: 40, text: 'Fire category {n} before long-haul flights', why: 'Long-haul jets need it: have it before they come', how: 'Open the fire station\'s card: every fire truck adds a category', show: { card: 'fire', tool: 'fire' }, goal: { kind: 'fireBefore', cat: 9, akind: 'longhaul' } },
  { id: 'stars', rank: 3, grant: 30, text: 'Passengers {n}+ for three months', how: 'The meter shows what lifts it', show: { meter: 'passengers' }, goal: { kind: 'meter', key: 'passengers', min: 75, months: 3 } },
  { id: 'longhaul', rank: 3, grant: 50, text: 'Attract the first long-haul airline', how: 'Airlines shows what each airline needs to come', show: { screen: 'airlines' }, goal: { kind: 'airlines', n: 1, akind: 'longhaul' } },
  { id: 'cargo', rank: 3, grant: 40, text: 'Attract a cargo airline', how: 'Airlines shows what each airline needs to come', show: { screen: 'airlines' }, goal: { kind: 'airlines', n: 1, akind: 'cargo' } },
  { id: 'neighbours', rank: 3, grant: 30, text: 'Neighbours {n}+ for three months', how: 'Less noise over houses lifts it: the Noise map shows where', show: { mode: 'noise' }, goal: { kind: 'meter', key: 'neighbours', min: 60, months: 3 } },
  { id: 'runway2', rank: 4, grant: 150, text: 'Build a second runway', how: 'Pick a runway and place it clear of the first one\'s strip', show: { tool: 'runway' }, goal: { kind: 'runways', n: 2 } },
  // (round 9 · 14) scaled by the site like flights300: on no.valley flights300 was 70 and this one stayed 100
  { id: 'flights100', rank: 4, grant: 100, text: '{n} flights a day', how: 'More airlines and flights: accept offers and add stands', show: { screen: 'airlines' }, goal: { kind: 'flights', n: 100, scale: true } },
  { id: 'green', rank: 4, grant: 50, text: 'Green {n}+ for three months', how: 'The meter shows what lifts it', show: { meter: 'green' }, goal: { kind: 'meter', key: 'green', min: 60, months: 3 } },
  // (round 9 · 13) the train at rank 5 with a grant of half its price (it was done in 0 of 21 games at rank 4 with 200)
  { id: 'rail', rank: 5, grant: 750, text: 'Bring the train to the airport', how: 'Pick the railway station and join it to a road', show: { tool: 'rail' }, goal: { kind: 'build', type: 'rail', n: 1 } },
  { id: 'runway3', rank: 5, grant: 250, text: 'Build a third runway', how: 'Pick a runway and place it clear of the others\' strips', show: { tool: 'runway' }, goal: { kind: 'runways', n: 3 } },
  { id: 'a380', rank: 5, grant: 200, text: 'The first A380 flight', how: 'Airlines shows what each airline needs to come', show: { screen: 'airlines' }, goal: { kind: 'type', type: 'a388' } },
  { id: 'large', rank: 5, grant: 200, text: 'Expand a terminal to large', how: 'Open the terminal\'s card and expand it', show: { card: 'terminal' }, goal: { kind: 'build', type: 'terminal', size: 2, n: 1 } },
  { id: 'integrated', rank: 5, grant: 100, text: 'Link a service with integrated systems', how: 'In 👷 Services a service with a system takes step 3', show: { ops: 3 }, goal: { kind: 'level', lv: 3, n: 1 } },
  { id: 'safety', rank: 5, grant: 150, text: 'Safety {n}+ for a year', how: 'The meter shows what lifts it', show: { meter: 'safety' }, goal: { kind: 'meter', key: 'safety', min: 80, months: 12 } },
  { id: 'flights300', rank: 6, grant: 300, text: '{n} flights a day', how: 'More airlines and flights: accept offers and add stands', show: { screen: 'airlines' }, goal: { kind: 'flights', n: 300, scale: true } },
  // after the final (session 5 · A1): goals for the endless play
  { id: 'stars90', rank: 6, grant: 400, text: 'Passengers {n}+ for a year', how: 'The meter shows what lifts it', show: { meter: 'passengers' }, goal: { kind: 'meter', key: 'passengers', min: 90, months: 12 } },
  { id: 'pax40', rank: 6, grant: 500, text: 'Carry {n} million passengers a year', how: 'More flights: terminals, runways and airlines', show: { screen: 'airlines' }, goal: { kind: 'paxYear', n: 40, scale: true } },
  { id: 'airlines25', rank: 6, grant: 400, text: 'Have {n} airlines flying here', how: 'An airline sends an offer every few months: accept it', show: { screen: 'airlines' }, goal: { kind: 'airlines', n: 25 } },
  { id: 'green80', rank: 6, grant: 400, text: 'Green {n}+ for six months', how: 'The meter shows what lifts it', show: { meter: 'green' }, goal: { kind: 'meter', key: 'green', min: 70, months: 6 } },   // (round 9 · 13: 80 was never reached, ≤ 76 with 3 programme levels)
  { id: 'safety90', rank: 6, grant: 600, text: 'Safety {n}+ for two years', how: 'The meter shows what lifts it', show: { meter: 'safety' }, goal: { kind: 'meter', key: 'safety', min: 85, months: 24 } },   // (round 9 · 13: Safety stops at 80–84)
  { id: 'pax60', rank: 6, grant: 1000, text: 'Carry {n} million passengers a year', how: 'More flights: terminals, runways and airlines', show: { screen: 'airlines' }, goal: { kind: 'paxYear', n: 60, scale: true } }
];

// round 3 · LATE: what the owner asks when every ask above is done, postponed or on the later list (sim/asks.js endless): these in turn,
// the number from the airport as it is (ASK_ENDLESS_MORE × now), the grant ASK_ENDLESS_GRANT months of its earnings. Texts shared with
// the asks above except the programmes' one; each has its how and show like an ask.
const ASK_ENDLESS = [
  { kind: 'paxYear', text: 'Carry {n} million passengers a year', how: 'More flights: terminals, runways and airlines', show: { screen: 'airlines' } },
  { kind: 'flights', text: '{n} flights a day', how: 'More airlines and flights: accept offers and add stands', show: { screen: 'airlines' } },
  { kind: 'programmes', text: 'Grand programmes: {n} levels in all', how: 'Buy more levels of the grand programmes', show: { prog: true } },
  { kind: 'airlines', text: 'Have {n} airlines flying here', how: 'An airline sends an offer every few months: accept it', show: { screen: 'airlines' } }
];
