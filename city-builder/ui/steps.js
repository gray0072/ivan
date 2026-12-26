'use strict';

// City Builder — the first steps of a new city: a chip of three lines that tick themselves (a road, houses along it,
// work for the people). A tap on a line picks its tool. It is there in every new city until all three are done, the city
// has its first title or the player closes it with ✖ (city.stepsDone, saved with the city; an older saved city that is past
// the steps never shows them). It hides under an open card and moves below an alert (styles.css); game.js calls refresh.

const STEP_ROAD = 3;      // road tiles joined to the highway that tick the first line
const STEP_HOUSES = 4;    // houses with a road that tick the second

const Steps = (() => {
  const chip = document.getElementById('steps');
  const DONE_MS = 2500;                      // the three ticks stay this long before the chip goes
  let shownCity = null, rev = -1, lang = '', html = '', doneAt = 0;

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
    if (city.stepsDone) { chip.hidden = true; return; }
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
    const next = '<button class="x" data-act="close" title="' + tr('Close') + '" aria-label="' + tr('Close') + '">✖</button><ol>' +
      row(0, '<button data-tool="road">' + tr('Draw a road from the highway') + '</button>') +
      row(1, '<button data-tool="house">' + tr('Build houses along it') + ' <span>' + Math.min(houses, STEP_HOUSES) + ' / ' + STEP_HOUSES + '</span></button>') +
      row(2, '<div><span>' + tr('Give them work:') + '</span><div class="pair"><button data-tool="shop">' + tr('Shop') + '</button>' +
        '<button data-tool="factory">' + tr('Factory, away from the houses') + '</button></div></div>') + '</ol>';
    if (next !== html) chip.innerHTML = html = next;
  }

  function finish() { city.stepsDone = true; chip.hidden = true; }

  chip.addEventListener('mousedown', (e) => e.preventDefault());   // no focus: Enter must not press a line again
  chip.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'close') { finish(); return; }
    Toolbar.pick(b.dataset.tool, true);
  });

  return { refresh, hide() { chip.hidden = true; rev = -1; } };
})();
