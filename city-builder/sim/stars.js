'use strict';

// City Builder — the five stars of a finished city (session S6): what a Metropolis and a Capital still have to do, and what makes
// a second city another one. Each asks for its own kind of city: people in a hurry, a low tax and many services, land left to the
// trees, firefighters and walls, a trade. No DOM: monthStep (sim/city.js) calls starMonth(), ui/title.js draws the rows from
// starStates(), core/storage.js keeps the most stars one city held at once. Numbers: constants.js, DIFFICULTY[…].stars.
//
// city.stars = { held: the ids of those it holds since the last month's end, told: { id: { on: the last thing said was that it was
//   won, lost: the month its loss was last told of } } }, absent before the Metropolis
// city.safeFrom = the month of the last loss by fire or flood (0: none yet)
//
// A star is held while its figure is met; only Fast is won or missed for good. Losing one costs nothing: it is said once in
// STAR_TOLD_AGAIN months for each star and never sounds, so a figure that swings round its limit does not chatter.
// Events: 'star' { star, n (held now) }, 'starLost' { star, n }.

const STARS = [
  { id: 'fast', name: 'Fast city', icon: '🏁' },
  { id: 'happy', name: 'Happy city', icon: '😊' },
  { id: 'green', name: 'Green city', icon: '🌳' },
  { id: 'safe', name: 'Safe city', icon: '🛡️' },
  { id: 'rich', name: 'Rich city', icon: '💰' }
];
const STAR_TITLE = MILESTONES.findIndex((m) => m.id === 'metropolis');

function starsOpen() { return city.milestone >= STAR_TITLE; }
// something burnt down or was flooded (sim/disasters.js). What the firefighters saved and mend is no loss
function lossHappened() { city.safeFrom = city.month; }

// The five as they stand now: [{ star, now, need, met, stop: '' or why it cannot be won ('helped': the region paid on Hard, 'late': the
// Metropolis came too late) or is not yet ('tax') }]
function starStates() {
  const lim = DIFFICULTY[city.difficulty].stars, m = moneyAt(city.tax), helped = city.difficulty === 'hard' && city.rescues ? 'helped' : '';
  const at = city.titledAt[STAR_TITLE], tax = city.tax > STAR_RICH_TAX ? 'tax' : '';
  const state = (id, now, need, met, stop) => ({ star: STARS.find((s) => s.id === id), now, need, met: met && !stop, stop: stop || '' });
  const happy = Math.floor(averageHappiness()), trees = forestTiles(), safe = Math.max(0, city.month - (city.safeFrom || 0)), left = m.income - m.expense;
  return [
    state('fast', at, lim.fast, true, helped || (at === undefined || at > lim.fast ? 'late' : '')),
    state('happy', happy, STAR_HAPPY, happy >= STAR_HAPPY),
    state('green', trees, STAR_TREES, trees >= STAR_TREES),
    state('safe', Math.min(safe, STAR_SAFE_MONTHS), STAR_SAFE_MONTHS, safe >= STAR_SAFE_MONTHS),
    state('rich', left, lim.rich, left >= lim.rich, helped || tax)
  ];
}
// the next one to work for: of those that can still be won the one that is nearest, or null
function nextStar(states = starStates()) {
  const near = (s) => (s.stop === 'tax' ? 0 : Math.max(0, s.now) / s.need);
  return states.filter((s) => !s.met && (!s.stop || s.stop === 'tax')).sort((a, b) => near(b) - near(a))[0] || null;
}

// at every month's end, after the titles
function starMonth() {
  if (!starsOpen()) return;
  const first = !city.stars, own = city.stars || (city.stars = { held: [], told: {} });
  const held = starStates().filter((s) => s.met).map((s) => s.star.id);
  for (const star of STARS) {
    const on = held.includes(star.id), was = own.held.includes(star.id), t = own.told[star.id] || (own.told[star.id] = { on: false });
    if (on === was) continue;
    if (on) {
      if (!t.on && !first) GameEvents.emit('star', { star, n: held.length });       // the dialog of the Metropolis names the first ones
      t.on = true;
    } else if (t.lost === undefined || city.month - t.lost >= STAR_TOLD_AGAIN) {
      t.on = false;
      t.lost = city.month;
      GameEvents.emit('starLost', { star, n: held.length });
    }
  }
  own.held = held;
  if (Storage.counts(city)) Storage.recordStars(city.mapKind, city.difficulty, held.length, city.rescues);
}
