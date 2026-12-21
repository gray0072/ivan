'use strict';

// Kingdoms of Life — the top bar and the tool buttons (spec/code.md › Screen and windows, spec/world.md › The
// catastrophe). The top bar: the day and week, the countdown to the catastrophe, the atoms C N P and the molecules
// Sugar, Protein and DNA (DNA only once it can matter: some in the stock or its blueprint known), the planet O₂, the
// survival counter (once there is a settlement) and the menu. Each chip opens its card. The tool buttons
// (bottom-right): the selected Leader with its move points, End day. HUD.update() rewrites them from G.
// Used by game.js.

const HUD = (() => {
  const $ = (id) => document.getElementById(id);

  function chip(id, html, title, extra) {
    return '<button class="chip ' + (extra || '') + '" id="' + id + '" title="' + esc(title) + '">' + html + '</button>';
  }

  function update() {
    if (!G) return;
    const ch = chapterData(), left = daysLeft();
    const parts = [];
    parts.push(chip('cDay', '<b>' + tr('Day {n}', { n: G.day }) + '</b><small>' + tr('Week {n}', { n: weekOf(G.day) }) + '</small>', tr('Day and week'), 'day'));
    parts.push(chip('cCat', '<span class="ico">' + ch.cat.icon + '</span><b>' + left + '</b><small>' + tr('day|days', { n: left }) + '</small>',
      tr('{cat} in {n} days', { cat: tr(ch.cat.name), n: left }), 'cat' + (left <= CAT_WARN_DAYS[0] ? ' warn' : '')));
    const sc = survivalCount();
    if (sc.list.length) parts.push(chip('cSurv', '<b>' + sc.will + '/' + sc.needed + '</b><small>' + tr('biomes') + '</small>', tr('Will survive'), 'surv'));
    let stock = STOCK_ATOMS.map((a) => '<span class="st">' + Txt.atom(a) + '<b>' + fmtNum(G.stock[a]) + '</b></span>').join('');
    stock += '<span class="sep"></span>';
    for (const k of Object.keys(STOCK_MOLECULES)) {
      if (k === 'dna' && !G.stock.dna && !G.bp.known.includes('nucleotide')) continue;
      stock += '<span class="st"><span class="ico">' + Txt.molIcon(k) + '</span><b>' + fmtNum(G.stock[k]) + '</b></span>';
    }
    parts.push(chip('cStock', stock, tr('Atoms and molecules'), 'stock'));
    parts.push(chip('cO2', '<b>O<sub>2</sub></b><b>' + fmtDec(G.o2) + '&nbsp;%</b>', tr('Planet oxygen'), 'o2'));
    $('hudChips').innerHTML = parts.join('');

    // the tools: the Leader with its move points, End day
    const l = selLeader(), max = leaderMaxMp(l);
    $('leaderMp').textContent = Txt.mp(l.mp) + ' / ' + max;
    $('leaderFill').style.width = Math.round(100 * clamp(l.mp / max, 0, 1)) + '%';
    $('endDay').classList.toggle('pulse', l.mp < 1);
    drawLeaderIcon();
  }

  let iconKey = '';
  function drawLeaderIcon() {
    const cv = $('leaderIcon'), key = G.kingdom + ':' + (window.devicePixelRatio || 1);
    if (key === iconKey) return;
    iconKey = key;
    const d = Math.min(window.devicePixelRatio || 1, MAX_DPR), s = 40;
    cv.width = s * d; cv.height = s * d;
    const c = cv.getContext('2d');
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, s, s);
    Art.leader(G.kingdom, c, s / 2 + 2, s / 2 + 2, s * 0.95);
  }

  function show(on) { $('hud').hidden = !on; $('tools').hidden = !on; if (on) { iconKey = ''; update(); } }

  return { update, show };
})();
