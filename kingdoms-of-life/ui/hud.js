'use strict';

// Kingdoms of Life — the top bar and the tool buttons (spec/code.md › Screen and windows, spec/world.md › The
// catastrophe). The top bar: the day and week, the countdown to the catastrophe, the atoms C N P and the molecules
// Sugar, Protein and DNA (a chip of their own, each molecule its own tap target; DNA only once it can matter: some in
// the stock, its blueprint known or the Gene Vault built), the planet O₂ with the week's balance so far, the survival
// counter "Will survive: X of K" (always; a tap opens the list, ui/evolution.js) and the menu. Each chip opens its card; an atom short last night is marked. The tool buttons
// (bottom-right): the selected Leader with its move points, the Town (the capital's screen from anywhere), the Blueprint Book (a dot while a found blueprint can be
// assembled), the Atlas of Life (a dot while a new card waits), the map layers (session 10c, ui/layers.js), End day (Result once the chapter is over); the
// tutorial's next-step line (ui/mentor.js). HUD.update() rewrites them from G.
// Used by game.js.

const HUD = (() => {
  const $ = (id) => document.getElementById(id);

  function chip(id, html, title, extra) {
    return '<button class="chip ' + (extra || '') + '" id="' + id + '" title="' + esc(title) + '">' + html + '</button>';
  }

  // a narrow screen (or long words): the chips get tighter step by step until they fit beside the menu button
  function fit() {
    const hud = $('hud'), box = $('hudChips');
    if (!hud || hud.hidden) return;
    hud.classList.remove('tight', 'tighter', 'tightest', 'tight4');
    if (box.scrollWidth > box.clientWidth + 1) hud.classList.add('tight');
    if (box.scrollWidth > box.clientWidth + 1) hud.classList.add('tighter');
    if (box.scrollWidth > box.clientWidth + 1) hud.classList.add('tightest');
    // (session 16c: chapter 6's Temperature chip with a quest, the fossil map and big numbers at 740 px: O₂ without its %)
    if (box.scrollWidth > box.clientWidth + 1) hud.classList.add('tight4');
  }

  function update() {
    if (!G) return;
    // session 11e: the countdown is to the next pulse of the catastrophe (chapter 2: "The reef dies", then "Dead Water")
    const ch = chapterData(), np = nextPulse(), left = np ? np.left : 0, pname = tr(np ? np.name : ch.cat.name);
    const parts = [];
    // (session 13c: the monsoon's chip beside the day: this week's weather and the next change, ui/water.js)
    const wx = typeof WaterUI !== 'undefined' ? WaterUI.chip() : '';
    parts.push(chip('cDay', '<b>' + tr('Day {n}', { n: G.day }) + '</b><small>' + tr('Week {n}', { n: weekOf(G.day) }) + '</small>', tr('Day and week'), 'day'));
    if (wx) parts.push(wx);
    // (session 12e: the next pulse's own sign: chapter 3's 🌳, then 🌋)
    parts.push(chip('cCat', '<span class="ico">' + (np ? pulseIcon(np.i) : ch.cat.icon) + '</span><b>' + left + '</b><small>' + tr('day|days', { n: left }) + '</small>',
      tr('{cat} in {n} days', { cat: pname, n: left }), 'cat' + (left <= CAT_WARN_DAYS[0] ? ' warn' : '')));
    // session 11e: with the land rule the counter says how many of them are on land too ("2/3 · 🐾 1")
    const sc = survivalCount(), ok = sc.will >= sc.needed && sc.land >= sc.needLand;
    // (session 11i: the count and the land count on one line under the words — three lines were crowded at 740 × 360)
    parts.push(chip('cSurv', '<small>' + tr('Will survive') + '</small><span class="svRow"><b>' + sc.will + '/' + sc.needed + '</b>' +
      (sc.needLand ? '<small class="svLand ' + (sc.land >= sc.needLand ? 'up' : 'down') + '">' + Txt.realmIcon('land') + '&nbsp;' + sc.land + '</small>' : '') + '</span>',
      sc.needLand ? tr('Will survive: {n} of {k} biomes · on land: {l}', { n: sc.will, k: sc.needed, l: sc.land }) : tr('Will survive: {n} of {k} biomes', { n: sc.will, k: sc.needed }), 'surv' + (ok ? ' done' : ' short')));
    // the mentor's quest of the week (ui/quests.js, session 9d)
    const qc = typeof QuestUI !== 'undefined' ? QuestUI.chip() : '';
    if (qc) parts.push(qc);
    // the fossil map (ui/fossils.js, session 10d): from the first fossil studied until the bed is dug
    const fc = typeof FossilUI !== 'undefined' ? FossilUI.chip() : '';
    if (fc) parts.push(fc);
    // atoms short last night are marked; a molecule is its own tap target (its card: where it comes from and goes)
    const short = new Set(G.lastDay ? G.lastDay.short.flatMap((x) => x.atoms) : []);
    let stock = STOCK_ATOMS.map((a) => '<span class="st' + (short.has(a) ? ' short' : '') + '">' + Txt.atom(a) + '<b>' + fmtNum(G.stock[a]) + '</b></span>').join('');
    parts.push(chip('cStock', stock, tr('Atoms and molecules'), 'stock'));
    let mols = '';
    for (const k of Object.keys(STOCK_MOLECULES)) {
      if (!molMatters(k)) continue;
      mols += '<span class="st" data-mol="' + k + '"><span class="ico">' + Txt.molIcon(k) + '</span><b>' + fmtNum(G.stock[k]) + '</b></span>';
    }
    if (mols) parts.push(chip('cMol', mols, tr('Molecules of life'), 'stock mols'));
    // planet O₂ and the week's balance so far: photosynthesis made, breathing still to come at the week's end
    // (session 14e: in a chapter with Light, chapter 5, the rotting of the week's end counts too — so in the dark week,
    // when no photosynthesis adds oxygen, the chip shows it falling, as it does)
    const rot = typeof lightOn === 'function' && lightOn() && typeof rotOfWeek === 'function' ? rotOfWeek() : 0;
    const w = G.o2Week || { photo: 0, breath: 0 }, bal = Math.round((w.photo - breathingOfWeek() - rot) * 100) / 100;
    parts.push(chip('cO2', '<b>O<sub>2</sub>&nbsp;' + fmtDec(G.o2) + '<span class="pct">&nbsp;%</span></b>' + (bal ? '<small class="' + (bal > 0 ? 'up' : 'down') + '">' + (bal > 0 ? '+' : '') + fmtDec(bal, 2) + '</small>' : ''),
      tr('Planet oxygen'), 'o2'));
    // session 14c: the planet's Light beside O₂ (chapter 5, ui/light.js)
    const lc = typeof LightUI !== 'undefined' ? LightUI.chip() : '';
    if (lc) parts.push(lc);
    // session 16c: the planet's Temperature (chapter 6, ui/climate.js)
    const tc = typeof ClimateUI !== 'undefined' ? ClimateUI.chip() : '';
    if (tc) parts.push(tc);
    $('hudChips').innerHTML = parts.join('');
    fit();

    // the tools: the Leader with its move points, End day
    const l = selLeader(), max = leaderMaxMp(l);
    $('leaderMp').textContent = Txt.mp(l.mp) + ' / ' + max;
    $('leaderFill').style.width = Math.round(100 * clamp(l.mp / max, 0, 1)) + '%';
    // once the chapter is over the button opens its result
    const over = !!G.result;
    $('endText').textContent = over ? tr('Result') : tr('End day');
    $('endIco').textContent = over ? '🏁' : '🌙';
    $('endDay').classList.toggle('pulse', over || l.mp < 1);
    // the Blueprint Book: a dot while a found blueprint can be assembled and never was
    $('bpDot').hidden = !bpReady().length;
    // the Atlas: a dot while a new card waits that the Atlas has not shown yet (session 15d, sim/atlas.js atlasDot)
    $('atlasDot').hidden = !atlasDot();
    Mentor.updateTut();
    if (typeof LayersUI !== 'undefined') LayersUI.update();   // the map layer's legend (session 10c)
    drawLeaderIcon();
  }

  let iconKey = '';
  function drawLeaderIcon() {
    const cv = $('leaderIcon'), who = Art.leaderWho(selLeader()), key = G.kingdom + ':' + who + ':' + (window.devicePixelRatio || 1);   // (session 15d: the selected Leader's creature)
    if (key === iconKey) return;
    iconKey = key;
    const d = Math.min(window.devicePixelRatio || 1, MAX_DPR), s = 40;
    cv.width = s * d; cv.height = s * d;
    const c = cv.getContext('2d');
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, s, s);
    Art.leader(G.kingdom, c, s / 2 + 2, s / 2 + 2, s * 0.95, { who });
    // the Town button: the capital's dome in the kingdom's colour
    const tv = $('townIcon');
    if (!tv) return;
    tv.width = s * d; tv.height = s * d;
    const t = tv.getContext('2d');
    t.setTransform(d, 0, 0, d, 0, 0);
    t.clearRect(0, 0, s, s);
    Art.colony({ capital: true }, t, s / 2 - 2, s / 2 + 8, s * 0.78, KINGDOMS[G.kingdom].color);
  }

  // a molecule of life is shown once it can matter: Sugar and Protein from the start (hiring), DNA once there is some
  // or its blueprint is known
  function molMatters(k) {
    if (k === 'dna') return G.stock.dna > 0 || G.bp.known.includes('nucleotide') || G.colonies.some((c) => c.b.genes);
    return true;
  }

  function show(on) {
    $('hud').hidden = !on; $('tools').hidden = !on;
    if (on) { iconKey = ''; update(); } else { Mentor.updateTut(); if (typeof LayersUI !== 'undefined') LayersUI.update(); }
  }

  return { update, show, molMatters, fit };
})();
