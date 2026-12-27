'use strict';

// City Builder — a stall: nothing is wrong, but the city does not grow, because one thing is missing that the player can
// build now. Newcomers find no home, residents find no work, no free lot has a road, the free homes please nobody, or far too many homes wait for people while there
// is no work that would bring them. It is told by one
// quiet chip (ui/steps.js) that gives the tool that helps and goes when the stall ends. What is really wrong (debt, fires,
// people who leave) is the ⚠ card's business (sim/wayout.js). No DOM; nothing here changes the city but stallMonth.

// what keeps the city from growing as things stand: null or { kind: 'lots' | 'homes' | 'work' | 'sad' | 'empty', tool: the one that helps ('' : the
// People card says more), n: the people it is about }
function stallNow() {
  const st = city.stats;
  if (homesShort()) {
    const homes = freeHomes(), n = st.turnedAway;
    if (!homes.open && homes.sad) return { kind: 'sad', tool: '', n };
    // (the land is used up: taller or over the water, the People card has both)
    if (!homeLots().length) { const full = outOfRoom(); return { kind: 'lots', tool: full && (full.tall || full.wide) ? '' : 'road', n }; }
    return { kind: 'homes', tool: 'house', n };
  }
  const idle = st.workforce - st.employed;
  const missing = idle > 0 && st.unemployment > GROW_MAX_UNEMPLOYMENT;
  // (work needs a free lot by a road too, as long as there is land for a street)
  if (missing && !homeLots().length) { const land = landLeft(); if (land.free > land.all * LAND_FULL) return { kind: 'lots', tool: 'road', n: idle }; }
  if (missing) return { kind: 'work', tool: city.money >= BUILDINGS.factory.price || city.money < BUILDINGS.shop.price ? 'factory' : 'shop', n: idle };
  // free places for years of newcomers, and too little work to bring more of them
  const open = freeHomes().open;
  if (open > STALL_EMPTY * st.draw && st.jobs - st.workforce < DRAW_JOBS_PER * DRAW_JOBS_MAX) return { kind: 'empty', tool: city.money >= BUILDINGS.factory.price || city.money < BUILDINGS.shop.price ? 'factory' : 'shop', n: open };
  return null;
}
// at every month's end: for how many months in a row the city has stood still (a month is no stall yet: homes fill and are built)
function stallMonth() {
  if (stallNow()) city.stalled = (city.stalled || 0) + 1; else delete city.stalled;
}
// the stall the chip tells of, or null
function stallShown() { return city.stalled >= STALL_MONTHS ? stallNow() : null; }
