'use strict';

// City Builder — the first steps of a new city: what this kind of map asks for, and a chip of three lines that tick
// themselves (a road, houses along it, work for the people). A tap on a line picks its tool. It is there in every new city until all three are done, the city
// has its first title or the player closes it with ✖ (city.stepsDone, saved with the city; an older saved city that is past
// the steps never shows them). After them the same place holds one line while the next title's project is missing: what the
// city saves for and how much of it is there, or that a project waits to be chosen; a tap opens the Next title card
// (Steps.onGoal). A Metropolis whose projects are done, and the Capital, see the nearest of the five stars there. Both hide under an open card and move below an alert (styles.css); game.js calls refresh.

const STEP_ROAD = 3;      // road tiles joined to the highway that tick the first line
const STEP_HOUSES = 4;    // houses with a road that tick the second

const Steps = (() => {
  const chip = document.getElementById('steps');
  const DONE_MS = 2500;                      // the three ticks stay this long before the chip goes
  let shownCity = null, rev = -1, lang = '', html = '', doneAt = 0, goalKey = '';

  // what is done: [road, houses, work], and how many houses stand
  function progress() {
    let roads = 0, houses = 0, work = false;
    for (let i = 0; i < run.linked.length; i++) roads += run.linked[i];
    for (const b of city.buildings) {
      if (b.type === 'house' && b.connected && !b.ruin) houses++;
      else if ((b.type === 'shop' || b.type === 'factory') && isWorking(b)) work = true;
    }
    return { done: [roads - HIGHWAY_LEN >= STEP_ROAD, houses >= STEP_HOUSES, work], houses };
  }

  function refresh() {
    if (!city) return;
    if (city.stepsDone) { goal(); return; }
    if (city !== shownCity) { shownCity = city; rev = -1; doneAt = 0; chip.hidden = true; }
    if (doneAt && performance.now() - doneAt > DONE_MS) { finish(); return; }
    if (rev === run.rev && lang === I18N.lang) return;
    rev = run.rev; lang = I18N.lang;
    const p = progress(), all = p.done.every(Boolean);
    if (city.milestone > 0 || (all && chip.hidden)) { finish(); return; }
    doneAt = all ? doneAt || performance.now() : 0;
    render(p);
    chip.hidden = false;
  }

  function render({ done, houses }) {
    const now = done.indexOf(false);
    const row = (k, body) => '<li class="' + (done[k] ? 'done' : k === now ? 'now' : '') + '"><i>' + (done[k] ? '✔' : k + 1) + '</i>' + body + '</li>';
    const next = '<button class="x" data-act="close" title="' + tr('Close') + '" aria-label="' + tr('Close') + '">✖</button><p class="land"><b>' + tr(MAP_NAMES[city.mapKind]) + '.</b> ' + tr(MAP_TEXT[city.mapKind]) + '</p><ol>' +
      row(0, '<button data-tool="road">' + tr('Draw a road from the highway') + '</button>') +
      row(1, '<button data-tool="house">' + tr('Build houses along it') + ' <span>' + Math.min(houses, STEP_HOUSES) + ' / ' + STEP_HOUSES + '</span></button>') +
      row(2, '<div><span>' + tr('Give them work:') + '</span><div class="pair"><button data-tool="shop">' + tr('Shop') + '</button>' +
        '<button data-tool="factory">' + tr('Factory, away from the houses') + '</button></div></div>') + '</ol>';
    if (next !== html) chip.innerHTML = html = next;
  }

  function finish() { city.stepsDone = true; chip.hidden = true; goalKey = ''; }

  // the line after the steps: what the city saves for
  function goal() {
    const key = [city.seed, run.rev, city.money, city.month, city.milestone, city.goal ? city.goal.type + city.goal.up : '', city.tax, I18N.lang].join();
    if (key === goalKey) return;
    goalKey = key;
    const next = nextTitle();
    if (!next || projectDone(next)) {
      const star = starsOpen() && nextStar();
      chip.hidden = !star;
      if (star) put('<button class="goal" data-act="stars">' + star.star.icon + ' <span>' + tr('Next star: {name}', { name: tr(star.star.name) }) + '</span><b>' + Title.starFigure(star) + '</b><i>▶</i></button>');
      return;
    }
    const n = savingFor(), p = n && projectState(n);
    const text = !p ? '<span>' + (next.all ? tr('For the next title: {n} projects', { n: next.all.filter((q) => !needMet(q)).length }) : tr('Choose a project for the next title')) + '</span>'
      : p.stop ? '<span>' + tr('{name}: it does not work', { name: tr(p.name) }) + '</span>'
      : p.short ? '<span>' + tr('Saving for: {name}', { name: tr(p.name) }) + '</span><b>' + money(Math.max(0, city.money)) + ' / ' + money(p.cost) + '</b>'
      : '<span>' + tr('{name}: the money is there!', { name: tr(p.name) }) + '</span>';
    const now = '<button class="goal' + (p && !p.short && !p.stop ? ' ready' : '') + '" data-act="goal">🎯 ' + text + '<i>▶</i></button>';
    put(now);
    chip.hidden = false;
  }
  function put(now) { if (now !== html) chip.innerHTML = html = now; }

  chip.addEventListener('mousedown', (e) => e.preventDefault());   // no focus: Enter must not press a line again
  chip.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'close') { finish(); return; }
    if (b.dataset.act === 'goal' || b.dataset.act === 'stars') { Steps.onGoal(b.dataset.act === 'stars' ? 'stars' : 'title'); return; }
    Toolbar.pick(b.dataset.tool, true);
  });

  return { refresh, onGoal: () => {}, hide() { chip.hidden = true; rev = -1; goalKey = ''; } };
})();
