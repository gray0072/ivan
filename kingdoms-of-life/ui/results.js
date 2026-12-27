'use strict';

// Kingdoms of Life — the end of a chapter and the Earth screen (spec/world.md › The catastrophe, › Result of the
// chapter, › The goal of the game; docs/game-ui.md), phone first (873 × 393):
//   - `awaitCat` ({}): "We are ready": the days left pass at once (Play.awaitCat) — asked first, with the survival
//     counter; the hunters keep moving and a hunter's attack stops the wait;
//   - `catastrophe` ({ back }): short and dramatic: what happened (the chapter's `why` and the real extinction's fact),
//     how many biomes kept life and the button to the result first, then who survived and who died in each colony
//     and why ("they tolerate ❄"), the mentor's line about it from its science;
//   - `result` ({}): the decision first — passed: Continue to the Earth screen; not passed: back to the start of a
//     week (the checkpoints, sim/save.js) — then the stars and what each asks for (a table), why a loss happened and
//     what to do next time (each biome that stays without life and the way to a creature that can live there), the
//     new atlas cards, and Restart the chapter with the difficulty (preselected);
//   - `earth` ({ back }): the Earth screen — the globe (session 16i: each passed chapter fills its era's place with its
//     kingdom's colour; the campaign complete once all six have a star, the finale "Life on the whole Earth" offered) and the
//     ribbon of the six eras: chapter 1 with its stars and its kingdoms (those that passed it in colour, the rest
//     grey), the others grey "comes later"; the atlas counter. Works from the start screen too (no game).
// Used by game.js (the catastrophe, the result, the End day button once the chapter is over), ui/hud.js, the start
// screen and the menu.

const ResultsUI = (() => {
  const catName = () => catLow(tr(chapterData().cat.name));
  // session 11e: "Will survive: 2 of 3 biomes", with the land rule "… · on land: 1"
  const survLine = (sc) => sc.needLand ? tr('Will survive: {n} of {k} biomes · on land: {l}', { n: sc.will, k: sc.needed, l: sc.land }) : tr('Will survive: {n} of {k} biomes', { n: sc.will, k: sc.needed });
  // "Life survived in 3 biomes", with the land rule "…, 1 of them on land"
  const livedLine = (R) => R.needLand ? tr('Life survived in {n} biome, {m} of them on land.|Life survived in {n} biomes, {m} of them on land.', { n: R.biomes.length, m: R.land })
    : tr('Life survived in {n} biome.|Life survived in {n} biomes.', { n: R.biomes.length });
  const starsHtml = (n, max = 3) => '<span class="stars">' + Array.from({ length: max }, (x, i) => '<span class="' + (i < n ? 'on' : 'off') + '">★</span>').join('') + '</span>';
  const stacksText = (list) => list.map(Txt.count).join(', ');

  // ── await the catastrophe ──
  // (session 11e: with pulses it skips to the next one: "Skip to day 29: The reef dies?")
  UI.views.awaitCat = () => {
    const np = nextPulse(), multi = catPulses().length > 1, left = np ? np.left : daysLeft(), sc = survivalCount(), short = sc.will < sc.needed || sc.land < sc.needLand;
    let html = '<h2>' + (np ? pulseIcon(np.i) : chapterData().cat.icon) + ' ' + (multi && np ? tr('Skip to day {d}: {cat}?', { d: np.day, cat: tr(np.name) }) : tr('Await the {cat}?', { cat: catName() })) + '</h2>';
    html += '<p>' + tr('The {n} days left pass at once. The hunters keep moving: one that attacks your Leader stops the wait.', { n: left }) + '</p>';
    html += '<p class="' + (short ? 'warn' : 'ok') + '">' + survLine(sc) + (short ? ' — ' + tr('not enough yet!') : '') + '</p>';
    html += '<div class="menuBtns"><button class="btn primary" data-act="close" data-default>' + tr('Cancel') + '</button>' +
      '<button class="btn" data-act="go">⏩ ' + (multi && np ? tr('Skip to day {d}', { d: np.day }) : tr('Await the {cat}', { cat: catName() })) + '</button>' +
      (short ? '<button class="btn go" data-act="surv">' + tr('Will survive') + ' →</button>' : '') + '</div>';
    return { html, actions: { go: () => { UI.close(); Play.awaitCat(); }, surv: () => UI.open('survival') } };
  };

  // ── the catastrophe on the map (session 9c): before its window, ~4.5 s, a tap or a key skips it ──
  // The ice spreads from the south (render/adventure.js Render.catShow), then the settlements glow or fade; the view
  // follows the ice from the south edge up to the Leader (zoomed out to the widest view, the zoom comes back after), the HUD, the tools and the toasts
  // step aside. A banner at the bottom names what happens ("Tap to skip" at the top right); the overlay takes the taps, so the map cannot be used meanwhile.
  // Frames are drawn only while it plays.
  // Session 11e: a catastrophe in pulses (chapter 2) shows each pulse: `rec` — a pulse before the end (sim/chapter.js
  // pulse), shorter (PULSE_SHOW share of the time); the front spreads from the river mouth (the capital) in the pulse's
  // colour (`show`: the green algae bloom, the dark dead water), the banner names the pulse and says what it does, then
  // how many settlements it took; the end's second banner counts the biomes with life and those on land.
  const CAT_ICE_MS = 2800, CAT_FLAG_MS = 1300, CAT_HOLD_MS = 500, PULSE_SHOW = 0.65;
  let cat = null;   // { timers, el, zoom, done }
  function catShow(done, rec) {
    if (cat) finishCat();
    const R = G && G.result, P = catPulses(), multi = P.length > 1, k = rec ? rec.k : P.length, p = P[k - 1];
    const list = rec ? rec.list : R ? R.list : null;
    const flags = list ? list.filter((e) => e.x != null).map((e) => ({ x: e.x, y: e.y, survives: e.survives, capital: e.capital })) : [];
    const l = selLeader(), zoom = Camera.zoom, cap = capital(), f = rec ? PULSE_SHOW : 1;
    const iceMs = Math.round(CAT_ICE_MS * f), flagMs = Math.round(CAT_FLAG_MS * f);
    // (session 12e: a pulse's own `from`: chapter 3's dry front from the east of the swamp, the volcanoes' glow and haze
    // from the fissure in the north-east, `glow`)
    const from = multi ? (p.from || (cap ? { x: cap.x, y: cap.y } : null)) : null;
    if (!list || !Render.catShow({ iceMs, flagMs, flags, follow: { x: l.x, y: l.y }, stage: k, from, tint: multi ? p.show : 'ice', glow: multi && !!p.glow, haze: multi ? p.haze : null })) { done(); return; }
    Camera.zoom = ZOOM_MIN;   // the widest view: on a phone it holds the map's whole width
    document.body.classList.add('catShowOn');
    const c = chapterData().cat, el = document.createElement('div');
    el.id = 'catShow';
    const head = multi ? '<b>' + tr('{cat}!', { cat: tr(p.name) }) + '</b> <span>' + tr(p.banner) + '</span>'
      : '<b>' + tr('The {cat}!', { cat: tr(c.name) }) + '</b> <span>' + tr('The ice spreads from the south pole.') + '</span>';
    el.innerHTML = '<div class="csBanner"><span class="csIcon">' + (multi ? pulseIcon(k - 1) : c.icon) + '</span> ' + head + '</div>' +
      '<div class="csSkip">' + tr('Tap to skip') + '</div>';
    el.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); finishCat(); });   // a click, not pointerdown: the tap must not reach the window that opens under it
    document.body.appendChild(el);
    cat = { el, zoom, done, timers: [] };
    cat.timers.push(setTimeout(() => {
      if (!cat) return;
      let t;
      if (rec) { const lost = rec.list.filter((e) => !e.survives).length; t = '<b class="' + (lost ? 'warn' : 'ok') + '">' + (lost ? tr('{n} settlement lost.|{n} settlements lost.', { n: lost }) : tr('Your settlements live on.')) + '</b>'; }
      else t = '<b class="' + (R.passed ? 'ok' : 'warn') + '">' + livedLine(R) + '</b>';
      el.querySelector('.csBanner').innerHTML = t;
    }, iceMs));
    cat.timers.push(setTimeout(finishCat, iceMs + flagMs + CAT_HOLD_MS));
  }
  function finishCat() {
    if (!cat) return;
    const c = cat;
    cat = null;
    c.timers.forEach(clearTimeout);
    c.el.remove();
    document.body.classList.remove('catShowOn');
    Render.catShowEnd();
    Camera.zoom = c.zoom;
    const l = G && selLeader();
    if (l) Camera.centerOn(l.x, l.y);
    Render.dirty();
    c.done();
  }

  const condLow = (list) => shownConds(list).map((c) => CONDITIONS[c].icon + ' ' + tr(CONDITIONS[c].name).toLowerCase()).join(', ');
  // one colony through the catastrophe: who lived, who died and why
  function fateLine(e) {
    const where = '<b>' + (e.capital ? tr('Capital') + ' · ' : '') + Txt.biome(e.biome) + '</b>';
    // session 11e: a dead biome that stays passable (chapter 2) lost its oxygen; chapter 1's sea retreated
    // (session 13e: a biome with its own words, chapter 4's rift under lava and the sour Tethys)
    const dw = e.cond === null && deadWords(e.biome);
    if (dw) return '<li class="red">' + where + ': ' + (e.capital ? tr('{why}: the capital is lost.', { why: tr(dw.did) }) : tr('{why}: nobody survived.', { why: tr(dw.did) })) + '</li>';
    if (e.cond === null) return '<li class="red">' + where + ': ' + (chapterData().cat.deadPassable ? (e.capital ? tr('the water lost its oxygen, and the capital died with it.') : tr('the water lost its oxygen: nobody survived.'))
      : e.capital ? tr('the sea retreated, and the capital died with it.') : tr('the sea retreated: nobody survived.')) + '</li>';
    let t = '';
    // session 14c: the dark winter — who lived through it and why, who starved (ui/light.js)
    const dk = typeof LightUI !== 'undefined' ? LightUI.fateText(e) : null;
    if (dk !== null) t = dk;
    // (owner's notes 2: the conditions of the place first, in words, without the realm the living share; then who lived)
    else if (e.live.length) {
      const c = e.cond.filter((x) => !CONDITIONS[x].realm);
      t += (shownConds(c).length ? tr('here it is now: {c}.', { c: condLow(c) }) + ' ' : '') + tr('Survived: {list}.', { list: stacksText(e.live) });
    }
    if (dk === null && e.die.length) t += (t ? ' ' : '') + tr('{list} died: they do not tolerate {c}.', { list: stacksText(e.die), c: condLow(e.cond.filter((c) => e.die.some((s) => !tolOf(s).includes(c)))) });
    if (!e.survives && !e.capital) t += ' ' + tr('Fewer than {n} creatures were left: the settlement died out.', { n: SETTLE_MIN });
    // session 12e: a capital that stands until the end (chapter 3's pulse 1) is not lost, only its stacks
    if (!e.survives && e.capital && e.safe) t += ' ' + tr('The capital stands until the end, but then it needs {n} creatures that can live there.', { n: SETTLE_MIN });
    else if (!e.survives && e.capital && capitalCounts()) t += ' ' + tr('Fewer than {n} creatures were left: the capital died.', { n: SETTLE_MIN });
    return '<li class="' + (e.survives ? 'green' : e.safe ? 'yellow' : 'red') + '">' + where + ': ' + (t || (e.safe ? tr('nobody lives here now.') : tr('nobody lived here.'))) + '</li>';
  }

  // ── the catastrophe ──
  // (session 11e: a catastrophe in pulses lists each pulse before the end with what it took)
  UI.views.catastrophe = () => {
    const R = G.result, cat = chapterData().cat;
    let html = '<div class="catHead"><span class="catIcon">' + cat.icon + '</span><div><h2>' + tr('The {cat}!', { cat: tr(cat.name) }) + '</h2>' +
      '<p class="lead">' + tr(cat.why) + '</p></div></div>';
    html += '<div class="decide"><span class="lead ' + (R.passed ? 'ok' : 'warn') + '">' + livedLine(R) +
      '</span><button class="btn primary" data-act="result" data-default>' + tr('See the result') + ' →</button></div>';
    html += '<p class="fact">' + tr(cat.fact) + '</p>';
    html += '<h3>' + tr('Who survived') + '</h3><p>' + tr('Only the creatures that can live in the new conditions survived.') + '</p><ul class="fates">' + R.list.map(fateLine).join('') + '</ul>';
    for (const p of R.pulses || []) if (p.list.length) html += '<h3>' + tr('{cat} (day {d})', { cat: tr(p.name), d: p.day }) + '</h3><ul class="fates">' + p.list.map(fateLine).join('') + '</ul>';
    html += Mentor.catLine();
    return { html, cls: 'wide catWin', actions: { result: () => UI.open('result') } };
  };

  // ── session 11e: a pulse of the catastrophe before its end (chapter 2's "The reef dies") ──
  // The decision first: the game goes on, the next pulse and its day (Continue; the threat map). Then what changed in
  // each biome, who lived through it in each colony (fateLine), the wild groups that died with their biomes (what
  // they guarded is free now), the Algae Gardens' half, and the atlas card of the pulse.
  UI.views.pulse = (data) => {
    const P = catPulses(), k = (data && data.k) || pulsesDone(), p = P[k - 1], rec = (G.pulses || []).find((x) => x.k === k) || { list: [], gone: [], day: G.day };
    const np = nextPulse(), cat = chapterData().cat;
    let html = '<div class="catHead"><span class="catIcon">' + pulseIcon(k - 1) + '</span><div><h2>' + tr('{cat}!', { cat: tr(p.name) }) + '</h2>' +
      '<p class="lead">' + tr(p.banner) + '</p></div></div>';
    html += '<div class="decide"><span class="lead">' + (np && !G.result ? tr('The game goes on. {cat} in {n} days.', { cat: tr(np.name), n: np.left }) : '') + '</span>' +
      '<button class="btn primary" data-act="close" data-default>' + tr('Continue') + '</button><button class="btn" data-act="threat">' + tr('Threat map') + '</button></div>';
    // session 13h (chapter 4, Risk 4): the next pulse takes the capital — said here too, with the survival list's words
    const capB = biomeAt(capital().x, capital().y), dw = np && np.last && !G.result && deadWords(capB);
    if (dw) html += '<p class="warn">' + tr('At the end: your capital ({why}).', { why: tr(dw.short) }) + ' ' +
      (Mentor.homeGo() ? tr('Raise a town far from the {biome}, in a biome that stays.', { biome: Txt.biome(capB) }) : tr('Your town in a biome that stays is your new home.')) + '</p>';
    html += '<ul class="threat">' + Object.keys(cat.changes).filter((b) => threatStep(b, k) === 'red' || threatStep(b, k) === 'yellow').map((b) => {
      const t = threatStep(b, k);
      return '<li class="' + t + '"><span class="sw" style="background:' + BIOMES[b].color + '"></span><b>' + Txt.biome(b) + '</b><span class="what">' +
        (t === 'red' ? tr('died: nothing can live there now') : tr('became {c}', { c: Txt.condWords(condStage(b, k)) })) + '</span></li>';
    }).join('') + '</ul>';
    if (rec.list.length) html += '<h3>' + tr('Your colonies') + '</h3><ul class="fates">' + rec.list.map(fateLine).join('') + '</ul>';
    const boss = rec.gone.find((n) => n.boss), wild = rec.gone.filter((n) => !n.boss).length;
    if (boss) html += '<p class="warn">' + tr('The Master of the Era died with its biome.') + '</p>';
    if (wild) html += '<p>' + tr('{n} wild group died with its biome: what it guarded is free now.|{n} wild groups died with their biomes: what they guarded is free now.', { n: wild }) + '</p>';
    if (typeof p.garden === 'number' && p.garden < 1) html += '<p class="warn">' + tr('The water is murky and poor in oxygen: the Algae Gardens make half now. Plants on land carry on.') + '</p>';
    // session 12e (chapter 3's pulse 1): the dried swamp's Algae Gardens stop, the Peat Bogs became Coal Seams, the
    // Leaders moved off the tiles where their armies cannot breathe any more
    if (p.garden && typeof p.garden === 'object' && G.colonies.some((c) => !c.dead && c.b.garden && biomeAt(c.x, c.y) in p.garden))
      html += '<p class="warn">' + tr('The {biome} is dry: its Algae Gardens make nothing now. Plants on land carry on.', { biome: Txt.biome(Object.keys(p.garden)[0]) }) + '</p>';
    if (rec.seams && rec.seams.length) html += '<p class="ok">' + tr('Your Peat Bog became a Coal Seam: +{n} C a day.|Your Peat Bogs became Coal Seams: +{n} C a day.', { n: rec.seams.reduce((a, x) => a + x.n, 0) }) + '</p>';
    // session 13e (chapter 4's Long Rain): the blueprint left on the salt flat is lost in the lake; the week is wet
    if (rec.drowned && rec.drowned.length) html += '<p class="warn">' + tr('The {mol} blueprint was still on the salt flat: it is lost in the lake.', { mol: rec.drowned.map(Txt.mol).join(', ') }) + '</p>';
    // (session 14e: chapter 5's High Sea floods the land bridge: a sea, not a lake — and the land is two parts now, the
    // far side reached only by the drift raft, by water or by flyers: the map's `splitAt`)
    const split = (MAPS[chapterData().map] || {}).splitAt === k;
    if (p.drowns && split) html += '<p>' + tr('Land creatures cannot live in the {biome} now: it is sea. Water creatures can settle it.', { biome: Object.keys(p.changes).map(Txt.biome).join(', ') }) + '</p>' +
      '<p class="warn"><b>' + tr('The land is two parts now. The far side is reached only by the drift raft, by water armies and by flyers.') + '</b></p>';
    else if (p.drowns) html += '<p>' + tr('Land creatures cannot live in the lake. Water creatures can settle it now.') + '</p>';
    // (balance 4-5b: the guards the pulse brought — chapter 5's crocodiles in the flooded Lowland: its site is not free)
    for (const c of rec.came || []) html += '<p class="warn">' + tr('{unit} came with the sea: they guard the {biome} now. Beat them before you settle there.', { unit: Txt.unit(c.u), biome: Txt.biome(biomeAt(c.x, c.y)) }) + '</p>';
    // session 16e (chapter 6's sea falls): the Shelf is land — who can settle it, and the land joined into one (the map's
    // `landAreas`): America and the Master of the Era on foot
    if (rec.dried && rec.dried.length) {
      html += '<p>' + tr('The sea fell 120 m: the {biome} is land now. Land creatures can settle it; sea creatures cannot live there any more.', { biome: rec.dried.map(Txt.biome).join(', ') }) + '</p>';
      const LA = (MAPS[chapterData().map] || {}).landAreas;
      if (LA && LA[k] === 1 && LA[k - 1] > 1) {
        html += '<p class="ok"><b>' + tr('The land is one now: a land army can walk to America.') + '</b></p>';
        const bn = G.neutrals.find((n) => n.boss);
        if (bn) html += '<p>' + tr('The Master of the Era in the {biome} can be reached on foot now.', { biome: Txt.biome(biomeAt(bn.x, bn.y)) }) + '</p>';
      }
    }
    // (session 16e: chapter 6's ice sheet pushed a Leader off the biome it buried)
    const iced = chapterData().cat.deadLook === 'ice' && rec.moved ? rec.moved.filter((m) => condStage(biomeAt(m.from.x, m.from.y), k) === null) : [];
    if (iced.length) html += '<p>' + tr('The ice sheet pushed {n} Leader to the nearest tile where its army can live.|The ice sheet pushed {n} Leaders to the nearest tiles where their armies can live.', { n: iced.length }) + '</p>';
    if (rec.moved && rec.moved.length > iced.length) html += '<p>' + tr('{n} Leader could not breathe where it stood and moved to the nearest tile it can.|{n} Leaders could not breathe where they stood and moved to the nearest tiles they can.', { n: rec.moved.length - iced.length }) + '</p>';
    // session 14c: the impact darkens the sky — Light was → now, the colonies whose Sugar stopped (ui/light.js)
    // session 14e: the impact's crater, and the Master of the Era that starves in the dark week
    if (rec.crater) html += '<p>' + tr('The asteroid fell into the {biome} and left a huge crater there.', { biome: Txt.biome(biomeAt(rec.crater.x, rec.crater.y)) }) + '</p>';
    const bossN = rec.light && G.neutrals.find((n) => n.boss), bsd = bossN && typeof starveDayOf === 'function' ? starveDayOf(bossN) : null;
    if (bsd) html += '<p class="warn">' + tr('The Master of the Era starves in the dark on day {d}: beat it before then.', { d: bsd }) + '</p>';
    // session 16c: the Temperature and the CO₂ of this step (chapter 6, ui/climate.js)
    if (typeof ClimateUI !== 'undefined') html += ClimateUI.pulseHtml(k);
    if (rec.light && typeof LightUI !== 'undefined') html += LightUI.pulseHtml(rec.light) + '<div class="decide"><button class="btn" data-act="light">' + LightUI.icon(true) + ' ' + tr('Light') + '</button></div>';
    if (p.card && ATLAS[p.card]) html += '<div class="decide"><button class="btn" data-act="card">📖 ' + tr(ATLAS[p.card].title) + '</button></div>';
    return { html, cls: 'wide catWin pulseWin', actions: { light: () => UI.open('light'), threat: () => UI.open('threat'), card: () => UI.open('atlasCard', { id: p.card, back: { name: 'pulse', data: { k } } }) } };
  };

  // ── session 11e: the picture chain of the result (decision 8: the cause in pictures, not a rule) ──
  // `cat.chain` of the chapter: forest → soil → river → algae → bacteria → no oxygen, each a small drawing and its words
  const CHAIN_ART = {
    forest(c, s) {
      c.fillStyle = '#cfe6f2'; c.fillRect(0, 0, s, s); c.fillStyle = '#7a5a34'; c.fillRect(0, s * 0.78, s, s * 0.22);
      for (const x of [0.25, 0.55, 0.8]) { c.fillStyle = '#6b4a2a'; c.fillRect(s * x - s * 0.035, s * 0.38, s * 0.07, s * 0.42); c.fillStyle = '#3f8a3a'; c.beginPath(); c.arc(s * x, s * 0.34, s * 0.15, 0, Math.PI * 2); c.fill(); }
    },
    soil(c, s) {
      c.fillStyle = '#cfe6f2'; c.fillRect(0, 0, s, s * 0.3);
      [['#5b3d22', 0.3], ['#7a5634', 0.55], ['#9c8a6a', 0.78]].forEach(([col, y]) => { c.fillStyle = col; c.fillRect(0, s * y, s, s); });
      c.strokeStyle = '#e8d6a8'; c.lineWidth = s * 0.04; c.lineCap = 'round';
      c.beginPath(); c.moveTo(s * 0.5, s * 0.3); c.lineTo(s * 0.48, s * 0.55); c.lineTo(s * 0.36, s * 0.72); c.moveTo(s * 0.48, s * 0.55); c.lineTo(s * 0.62, s * 0.74); c.stroke();
      c.fillStyle = '#3f8a3a'; c.beginPath(); c.moveTo(s * 0.5, s * 0.3); c.lineTo(s * 0.4, s * 0.12); c.lineTo(s * 0.5, s * 0.2); c.lineTo(s * 0.6, s * 0.1); c.closePath(); c.fill();
    },
    river(c, s) {
      c.fillStyle = '#7fae5a'; c.fillRect(0, 0, s, s);
      c.fillStyle = '#4f9fd0'; c.beginPath(); c.moveTo(s * 0.1, 0); c.bezierCurveTo(s * 0.6, s * 0.3, s * 0.1, s * 0.6, s * 0.55, s); c.lineTo(s, s); c.bezierCurveTo(s * 0.5, s * 0.6, s * 0.95, s * 0.3, s * 0.4, 0); c.closePath(); c.fill();
      c.fillStyle = '#8a6a40'; for (const [x, y] of [[0.3, 0.15], [0.45, 0.4], [0.5, 0.62], [0.7, 0.85], [0.38, 0.28]]) { c.beginPath(); c.arc(s * x, s * y, s * 0.035, 0, Math.PI * 2); c.fill(); }
    },
    algae(c, s) {
      c.fillStyle = '#3f9f6a'; c.fillRect(0, 0, s, s);
      for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#8fdc5a' : '#c4ee7a'; c.beginPath(); c.arc(s * ((i * 37) % 97) / 97, s * ((i * 53) % 89) / 89, s * 0.05, 0, Math.PI * 2); c.fill(); }
    },
    bacteria(c, s) {
      c.fillStyle = '#4c5f52'; c.fillRect(0, 0, s, s);
      c.lineCap = 'round';
      for (const [x, y, a] of [[0.3, 0.3, 0.4], [0.65, 0.35, -0.6], [0.4, 0.68, 0.1], [0.72, 0.72, 1.2]]) {
        c.strokeStyle = '#c68be0'; c.lineWidth = s * 0.1; c.beginPath(); c.moveTo(s * x - Math.cos(a) * s * 0.1, s * y - Math.sin(a) * s * 0.1); c.lineTo(s * x + Math.cos(a) * s * 0.1, s * y + Math.sin(a) * s * 0.1); c.stroke();
      }
      c.fillStyle = 'rgba(160,200,120,0.6)'; c.beginPath(); c.ellipse(s * 0.5, s * 0.5, s * 0.12, s * 0.06, 0.3, 0, Math.PI * 2); c.fill();
    },
    noOxygen(c, s) {
      c.fillStyle = '#2f3d38'; c.fillRect(0, 0, s, s);
      c.strokeStyle = '#cfe0e8'; c.lineWidth = s * 0.04;
      for (const [x, y, r] of [[0.35, 0.6, 0.12], [0.62, 0.38, 0.09], [0.45, 0.25, 0.06]]) { c.beginPath(); c.arc(s * x, s * y, s * r, 0, Math.PI * 2); c.stroke(); }
      c.strokeStyle = '#ff5a4a'; c.lineWidth = s * 0.08; c.lineCap = 'round';
      c.beginPath(); c.moveTo(s * 0.18, s * 0.18); c.lineTo(s * 0.82, s * 0.82); c.stroke();
    },
    // session 12e: chapter 3's chain (the Great Dying): volcanoes → CO₂ and SO₂ → heat and acid rain → a warm sour sea
    // → shells dissolve → most life dies
    volcano(c, s) {
      c.fillStyle = '#4a3a3a'; c.fillRect(0, 0, s, s);
      c.fillStyle = 'rgba(255,120,60,0.35)'; c.beginPath(); c.arc(s * 0.5, s * 0.3, s * 0.3, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#3a3230'; c.beginPath(); c.moveTo(0, s); c.lineTo(s * 0.38, s * 0.36); c.lineTo(s * 0.62, s * 0.36); c.lineTo(s, s); c.closePath(); c.fill();
      c.fillStyle = '#ff7a2a'; c.beginPath(); c.moveTo(s * 0.4, s * 0.36); c.lineTo(s * 0.5, s * 0.12); c.lineTo(s * 0.6, s * 0.36); c.closePath(); c.fill();
      c.strokeStyle = '#ffb040'; c.lineWidth = s * 0.06; c.lineCap = 'round';
      c.beginPath(); c.moveTo(s * 0.47, s * 0.4); c.lineTo(s * 0.42, s * 0.62); c.lineTo(s * 0.36, s * 0.82); c.moveTo(s * 0.54, s * 0.4); c.lineTo(s * 0.6, s * 0.7); c.stroke();
    },
    gas(c, s) {
      c.fillStyle = '#b9b2a8'; c.fillRect(0, 0, s, s);
      for (const [x, y, r] of [[0.3, 0.35, 0.2], [0.62, 0.3, 0.22], [0.45, 0.62, 0.24], [0.78, 0.66, 0.16]]) { c.fillStyle = 'rgba(90,86,82,0.55)'; c.beginPath(); c.arc(s * x, s * y, s * r, 0, Math.PI * 2); c.fill(); }
      // CO₂: a black C between two red O; SO₂: a yellow S between two red O
      const mol = (x, y, mid) => { for (const [dx, col] of [[-0.12, '#e0463c'], [0.12, '#e0463c'], [0, mid]]) { c.fillStyle = col; c.beginPath(); c.arc(s * (x + dx), s * y, s * 0.065, 0, Math.PI * 2); c.fill(); } };
      mol(0.3, 0.3, '#222'); mol(0.66, 0.7, '#f2d23a');
    },
    heat(c, s) {
      c.fillStyle = '#e8a060'; c.fillRect(0, 0, s, s);
      c.fillStyle = '#ffd040'; c.beginPath(); c.arc(s * 0.3, s * 0.28, s * 0.14, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#7a7570'; c.beginPath(); c.ellipse(s * 0.66, s * 0.32, s * 0.24, s * 0.12, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#c8e050'; c.lineWidth = s * 0.05; c.lineCap = 'round';
      for (const x of [0.52, 0.64, 0.76]) { c.beginPath(); c.moveTo(s * x, s * 0.48); c.lineTo(s * (x - 0.04), s * 0.62); c.stroke(); }
      c.strokeStyle = 'rgba(255,240,220,0.8)'; c.lineWidth = s * 0.04;
      for (const x of [0.15, 0.3, 0.45]) { c.beginPath(); c.moveTo(s * x, s * 0.92); c.quadraticCurveTo(s * (x + 0.06), s * 0.82, s * x, s * 0.74); c.quadraticCurveTo(s * (x - 0.06), s * 0.66, s * x, s * 0.58); c.stroke(); }
    },
    sourSea(c, s) {
      c.fillStyle = '#e8b070'; c.fillRect(0, 0, s, s * 0.3);
      c.fillStyle = '#9ab04a'; c.fillRect(0, s * 0.3, s, s * 0.7);
      c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = s * 0.035;
      for (const y of [0.42, 0.6]) { c.beginPath(); c.arc(s * 0.3, s * y, s * 0.08, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); c.beginPath(); c.arc(s * 0.7, s * (y + 0.1), s * 0.08, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
      // the drop with "pH" is the ⚗ icon's idea, drawn: a yellow-green drop
      c.fillStyle = '#d8e848'; c.beginPath(); c.moveTo(s * 0.5, s * 0.5); c.quadraticCurveTo(s * 0.64, s * 0.72, s * 0.5, s * 0.86); c.quadraticCurveTo(s * 0.36, s * 0.72, s * 0.5, s * 0.5); c.fill();
    },
    shell(c, s) {
      c.fillStyle = '#5a7a6a'; c.fillRect(0, 0, s, s);
      // a shell half gone: the ribs on the left whole, the right side broken into crumbs
      c.fillStyle = '#e8dcc4'; c.beginPath(); c.moveTo(s * 0.5, s * 0.8); c.lineTo(s * 0.2, s * 0.4); c.quadraticCurveTo(s * 0.5, s * 0.12, s * 0.56, s * 0.24); c.closePath(); c.fill();
      c.strokeStyle = '#a89878'; c.lineWidth = s * 0.03;
      for (const a of [0.3, 0.42]) { c.beginPath(); c.moveTo(s * 0.5, s * 0.8); c.lineTo(s * a, s * 0.28); c.stroke(); }
      c.fillStyle = 'rgba(232,220,196,0.7)';
      for (const [x, y] of [[0.62, 0.3], [0.7, 0.42], [0.66, 0.56], [0.76, 0.5], [0.72, 0.66]]) { c.beginPath(); c.arc(s * x, s * y, s * 0.03, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = 'rgba(30,40,36,0.5)'; c.beginPath(); c.arc(s * 0.82, s * 0.82, s * 0.12, 0, Math.PI * 2); c.fill();
    },
    // session 13e: chapter 4's chain (the end-Triassic): forests burn, ferns come back first — charred trunks on grey
    // ash and bright young fern fronds unrolling between them (the "fern spike" of the rocks)
    fernSpike(c, s) {
      c.fillStyle = '#b8b0a4'; c.fillRect(0, 0, s, s);
      c.fillStyle = '#6e6660'; c.fillRect(0, s * 0.74, s, s * 0.26);
      c.strokeStyle = '#2e2a28'; c.lineWidth = s * 0.07; c.lineCap = 'round';
      for (const [x, h] of [[0.2, 0.42], [0.78, 0.34]]) { c.beginPath(); c.moveTo(s * x, s * 0.76); c.lineTo(s * x, s * (0.76 - h)); c.stroke(); }
      c.lineWidth = s * 0.035; c.beginPath(); c.moveTo(s * 0.2, s * 0.5); c.lineTo(s * 0.3, s * 0.42); c.stroke();
      // the fronds: a curved stem with leaflets on both sides, and a fiddlehead rolled at the tip
      const frond = (x, h, lean) => {
        c.strokeStyle = '#5cd04a'; c.lineWidth = s * 0.05;
        c.beginPath(); c.moveTo(s * x, s * 0.76); c.quadraticCurveTo(s * (x + lean), s * (0.76 - h * 0.6), s * (x + lean * 1.4), s * (0.76 - h)); c.stroke();
        c.lineWidth = s * 0.04;
        for (let i = 1; i <= 3; i++) {
          const t = i / 4, px = s * (x + lean * 1.4 * t * t), py = s * (0.76 - h * t), l = s * 0.13 * (1 - t * 0.45);
          c.beginPath(); c.moveTo(px, py); c.lineTo(px - l, py - l * 0.55); c.moveTo(px, py); c.lineTo(px + l, py - l * 0.55); c.stroke();
        }
        c.beginPath(); c.arc(s * (x + lean * 1.4) + s * 0.035, s * (0.76 - h), s * 0.035, 0, Math.PI * 1.6); c.stroke();
      };
      frond(0.38, 0.5, 0.04); frond(0.64, 0.38, -0.05);
    },
    dying(c, s) {
      c.fillStyle = '#6a6460'; c.fillRect(0, 0, s, s);
      c.fillStyle = '#8a7a64'; c.fillRect(0, s * 0.72, s, s * 0.28);
      // a fallen grey tree and a fish skeleton
      c.strokeStyle = '#a8a29a'; c.lineWidth = s * 0.07; c.lineCap = 'round';
      c.beginPath(); c.moveTo(s * 0.12, s * 0.7); c.lineTo(s * 0.55, s * 0.62); c.stroke();
      c.strokeStyle = '#e8e2d6'; c.lineWidth = s * 0.03;
      c.beginPath(); c.moveTo(s * 0.4, s * 0.34); c.lineTo(s * 0.86, s * 0.34); c.stroke();
      for (const x of [0.5, 0.6, 0.7]) { c.beginPath(); c.moveTo(s * x, s * 0.24); c.lineTo(s * x, s * 0.44); c.stroke(); }
      c.beginPath(); c.arc(s * 0.36, s * 0.34, s * 0.06, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.moveTo(s * 0.86, s * 0.34); c.lineTo(s * 0.94, s * 0.26); c.moveTo(s * 0.86, s * 0.34); c.lineTo(s * 0.94, s * 0.42); c.stroke();
    },
    // session 14e: chapter 5's chain (the asteroid): the rock falls into a shallow sea → dust and smoke hide the sun →
    // plants and plankton make no sugar → plant eaters, then hunters starve → the small and hidden live on (fernSpike)
    asteroid(c, s) {
      c.fillStyle = '#1c2a44'; c.fillRect(0, 0, s, s);
      c.fillStyle = '#2f6f9f'; c.fillRect(0, s * 0.74, s, s * 0.26);
      // the tail of fire from the top right, the rock, a splash of water where it hits
      const g = c.createLinearGradient(s * 0.95, s * 0.05, s * 0.42, s * 0.6);
      g.addColorStop(0, 'rgba(255,150,60,0)'); g.addColorStop(1, 'rgba(255,220,140,0.95)');
      c.strokeStyle = g; c.lineWidth = s * 0.12; c.lineCap = 'round';
      c.beginPath(); c.moveTo(s * 0.95, s * 0.05); c.lineTo(s * 0.44, s * 0.58); c.stroke();
      c.fillStyle = '#6b625a'; c.beginPath(); c.arc(s * 0.42, s * 0.6, s * 0.09, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(s * 0.39, s * 0.63, s * 0.035, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#d8ecff'; c.lineWidth = s * 0.04;
      for (const [x, h] of [[0.26, 0.12], [0.36, 0.06], [0.58, 0.1]]) { c.beginPath(); c.moveTo(s * x, s * 0.76); c.lineTo(s * (x + (x < 0.42 ? -0.05 : 0.05)), s * (0.76 - h)); c.stroke(); }
    },
    dust(c, s) {
      c.fillStyle = '#7a6e62'; c.fillRect(0, 0, s, s);
      // the sun dim behind the clouds of dust and soot
      c.fillStyle = 'rgba(255,210,90,0.55)'; c.beginPath(); c.arc(s * 0.66, s * 0.32, s * 0.14, 0, Math.PI * 2); c.fill();
      for (const [x, y, r, col] of [[0.2, 0.3, 0.2, '#4e4740'], [0.5, 0.22, 0.18, '#5c544b'], [0.78, 0.4, 0.2, '#4a433c'], [0.35, 0.5, 0.22, '#3e3833'], [0.7, 0.62, 0.22, '#463f39']]) {
        c.fillStyle = col; c.beginPath(); c.arc(s * x, s * y, s * r, 0, Math.PI * 2); c.fill();
      }
      c.fillStyle = '#2e2a26'; c.fillRect(0, s * 0.8, s, s * 0.2);
      c.fillStyle = 'rgba(200,190,170,0.6)';
      for (let i = 0; i < 10; i++) { c.beginPath(); c.arc(s * ((i * 37) % 97) / 97, s * (0.1 + ((i * 53) % 61) / 100), s * 0.015, 0, Math.PI * 2); c.fill(); }
    },
    noSugar(c, s) {
      c.fillStyle = '#2a2f3a'; c.fillRect(0, 0, s, s);
      c.fillStyle = '#4a3f33'; c.fillRect(0, s * 0.78, s, s * 0.22);
      // a wilted plant: its stem bent, its leaves hanging, grey-green
      c.strokeStyle = '#6f7a52'; c.lineWidth = s * 0.05; c.lineCap = 'round';
      c.beginPath(); c.moveTo(s * 0.3, s * 0.8); c.quadraticCurveTo(s * 0.3, s * 0.42, s * 0.46, s * 0.5); c.stroke();
      c.beginPath(); c.moveTo(s * 0.3, s * 0.62); c.lineTo(s * 0.2, s * 0.72); c.moveTo(s * 0.32, s * 0.52); c.lineTo(s * 0.42, s * 0.64); c.stroke();
      // a sugar ring (a hexagon) crossed out
      const cx = s * 0.68, cy = s * 0.36, r = s * 0.15;
      c.strokeStyle = '#e8e2d6'; c.lineWidth = s * 0.04; c.beginPath();
      for (let i = 0; i <= 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; c[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
      c.stroke();
      c.strokeStyle = '#ff5a4a'; c.lineWidth = s * 0.07;
      c.beginPath(); c.moveTo(cx - r * 1.2, cy - r * 1.2); c.lineTo(cx + r * 1.2, cy + r * 1.2); c.stroke();
    },
    starve(c, s) {
      c.fillStyle = '#4a4744'; c.fillRect(0, 0, s, s);
      c.fillStyle = '#6e6458'; c.fillRect(0, s * 0.72, s, s * 0.28);
      // the bones of a big plant eater lying on the ground: a long neck, ribs, a tail
      c.strokeStyle = '#e6dfd0'; c.lineWidth = s * 0.035; c.lineCap = 'round';
      c.beginPath(); c.moveTo(s * 0.08, s * 0.5); c.quadraticCurveTo(s * 0.2, s * 0.66, s * 0.36, s * 0.66); c.lineTo(s * 0.66, s * 0.66); c.quadraticCurveTo(s * 0.82, s * 0.66, s * 0.95, s * 0.72); c.stroke();
      for (const x of [0.4, 0.47, 0.54, 0.61]) { c.beginPath(); c.moveTo(s * x, s * 0.66); c.quadraticCurveTo(s * (x + 0.04), s * 0.52, s * x, s * 0.45); c.stroke(); }
      c.fillStyle = '#e6dfd0'; c.beginPath(); c.ellipse(s * 0.08, s * 0.47, s * 0.06, s * 0.035, -0.4, 0, Math.PI * 2); c.fill();
      // a hunter's small skull beside it
      c.beginPath(); c.ellipse(s * 0.8, s * 0.8, s * 0.09, s * 0.05, 0.1, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#4a4744'; c.beginPath(); c.arc(s * 0.77, s * 0.79, s * 0.018, 0, Math.PI * 2); c.fill();
    },
    burrow(c, s) {
      c.fillStyle = '#20263a'; c.fillRect(0, 0, s, s * 0.34);
      c.fillStyle = '#6a4b2e'; c.fillRect(0, s * 0.34, s, s * 0.66);
      c.fillStyle = '#7d5a38'; c.fillRect(0, s * 0.34, s, s * 0.06);
      // the burrow: a tunnel down to a chamber with a small furry animal curled up in it
      c.strokeStyle = '#3b2a1a'; c.lineWidth = s * 0.09; c.lineCap = 'round';
      c.beginPath(); c.moveTo(s * 0.2, s * 0.36); c.quadraticCurveTo(s * 0.26, s * 0.6, s * 0.46, s * 0.68); c.stroke();
      c.fillStyle = '#3b2a1a'; c.beginPath(); c.ellipse(s * 0.56, s * 0.72, s * 0.17, s * 0.11, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#b08a5e'; c.beginPath(); c.ellipse(s * 0.56, s * 0.74, s * 0.11, s * 0.065, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(s * 0.64, s * 0.7, s * 0.04, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#1a120a'; c.beginPath(); c.arc(s * 0.655, s * 0.695, s * 0.01, 0, Math.PI * 2); c.fill();
      // a seed waiting in the soil and a mushroom (a decomposer) on the surface
      c.fillStyle = '#d8b65a'; c.beginPath(); c.ellipse(s * 0.84, s * 0.54, s * 0.045, s * 0.03, 0.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#e8e0d0'; c.fillRect(s * 0.76, s * 0.26, s * 0.03, s * 0.09);
      c.fillStyle = '#c0583a'; c.beginPath(); c.arc(s * 0.775, s * 0.27, s * 0.07, Math.PI, 0); c.fill();
    },
    // session 16e: chapter 6's chain (the ice age, spec/chapter6.md › 10.2): less CO₂ → colder → snow stays → white ice
    // sends the light back → colder still → ice sheets, the sea falls → land bridges → fur, feathers, fat, antifreeze and
    // sleep live on
    co2Falls(c, s) {
      c.fillStyle = '#bfe0f2'; c.fillRect(0, 0, s, s);
      c.fillStyle = '#6a8a4a'; c.fillRect(0, s * 0.8, s, s * 0.2);
      // mountains that weather (grey peaks) and a CO₂ bar going down beside them
      c.fillStyle = '#8a8f98'; c.beginPath(); c.moveTo(0, s * 0.8); c.lineTo(s * 0.22, s * 0.4); c.lineTo(s * 0.42, s * 0.8); c.closePath(); c.fill();
      c.fillStyle = '#9aa0a8'; c.beginPath(); c.moveTo(s * 0.2, s * 0.8); c.lineTo(s * 0.4, s * 0.52); c.lineTo(s * 0.6, s * 0.8); c.closePath(); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(s * 0.16, s * 0.48); c.lineTo(s * 0.22, s * 0.4); c.lineTo(s * 0.28, s * 0.48); c.closePath(); c.fill();
      c.strokeStyle = '#3a4656'; c.lineWidth = s * 0.03; c.strokeRect(s * 0.7, s * 0.14, s * 0.16, s * 0.6);
      c.fillStyle = '#7a8796'; c.fillRect(s * 0.72, s * 0.52, s * 0.12, s * 0.2);
      c.strokeStyle = '#2f6fb0'; c.lineWidth = s * 0.06; c.lineCap = 'round';
      c.beginPath(); c.moveTo(s * 0.78, s * 0.2); c.lineTo(s * 0.78, s * 0.42); c.moveTo(s * 0.7, s * 0.34); c.lineTo(s * 0.78, s * 0.44); c.lineTo(s * 0.86, s * 0.34); c.stroke();
    },
    cools(c, s) {
      c.fillStyle = '#dceaf4'; c.fillRect(0, 0, s, s);
      // a thermometer with a low blue column, and a pale sun
      c.fillStyle = 'rgba(255,214,110,0.6)'; c.beginPath(); c.arc(s * 0.26, s * 0.28, s * 0.13, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#ffffff'; c.strokeStyle = '#4a5a6c'; c.lineWidth = s * 0.03;
      c.beginPath(); c.roundRect ? c.roundRect(s * 0.56, s * 0.12, s * 0.14, s * 0.6, s * 0.07) : c.rect(s * 0.56, s * 0.12, s * 0.14, s * 0.6); c.fill(); c.stroke();
      c.beginPath(); c.arc(s * 0.63, s * 0.78, s * 0.12, 0, Math.PI * 2); c.fill(); c.stroke();
      c.fillStyle = '#2f7fd0'; c.beginPath(); c.arc(s * 0.63, s * 0.78, s * 0.085, 0, Math.PI * 2); c.fill();
      c.fillRect(s * 0.6, s * 0.52, s * 0.06, s * 0.24);
      c.strokeStyle = '#4a5a6c'; c.lineWidth = s * 0.02;
      for (const y of [0.24, 0.36, 0.48, 0.6]) { c.beginPath(); c.moveTo(s * 0.72, s * y); c.lineTo(s * 0.8, s * y); c.stroke(); }
    },
    snowStays(c, s) {
      c.fillStyle = '#9fd0ef'; c.fillRect(0, 0, s, s);
      c.fillStyle = '#5f8f4a'; c.fillRect(0, s * 0.62, s, s * 0.38);
      // a summer sun over a hill whose snow does not melt
      c.fillStyle = '#ffd25a'; c.beginPath(); c.arc(s * 0.78, s * 0.22, s * 0.11, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#f4f9ff'; c.beginPath(); c.moveTo(0, s * 0.7); c.quadraticCurveTo(s * 0.35, s * 0.3, s * 0.7, s * 0.7); c.closePath(); c.fill();
      c.strokeStyle = '#a8c4dc'; c.lineWidth = s * 0.025; c.beginPath(); c.moveTo(s * 0.06, s * 0.68); c.quadraticCurveTo(s * 0.35, s * 0.32, s * 0.66, s * 0.68); c.stroke();
      c.fillStyle = '#3f7a3a'; c.beginPath(); c.moveTo(s * 0.82, s * 0.78); c.lineTo(s * 0.88, s * 0.58); c.lineTo(s * 0.94, s * 0.78); c.closePath(); c.fill();
    },
    albedo(c, s) {
      c.fillStyle = '#1e3550'; c.fillRect(0, 0, s, s);
      c.fillStyle = '#eef6fc'; c.fillRect(0, s * 0.68, s, s * 0.32);
      // sunlight comes down and bounces back up from the white ice
      c.fillStyle = '#ffd25a'; c.beginPath(); c.arc(s * 0.14, s * 0.14, s * 0.1, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#ffd25a'; c.lineWidth = s * 0.045; c.lineCap = 'round';
      for (const x of [0.3, 0.5]) {
        c.beginPath(); c.moveTo(s * (x - 0.1), s * 0.22); c.lineTo(s * (x + 0.08), s * 0.66); c.lineTo(s * (x + 0.26), s * 0.22); c.stroke();
        c.beginPath(); c.moveTo(s * (x + 0.26), s * 0.22); c.lineTo(s * (x + 0.18), s * 0.26); c.moveTo(s * (x + 0.26), s * 0.22); c.lineTo(s * (x + 0.27), s * 0.31); c.stroke();
      }
    },
    colder(c, s) {
      c.fillStyle = '#dceaf4'; c.fillRect(0, 0, s, s);
      // a loop of two arrows round a snowflake: the colder, the more ice; the more ice, the colder
      c.strokeStyle = '#2f7fd0'; c.lineWidth = s * 0.06; c.lineCap = 'round';
      c.beginPath(); c.arc(s * 0.5, s * 0.5, s * 0.32, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
      c.beginPath(); c.arc(s * 0.5, s * 0.5, s * 0.32, Math.PI * 0.1, Math.PI * 0.9); c.stroke();
      // (an arrow's head at the end of each arc, pointing along it)
      const head = (a) => {
        const x = s * 0.5 + Math.cos(a) * s * 0.32, y = s * 0.5 + Math.sin(a) * s * 0.32, dx = -Math.sin(a), dy = Math.cos(a), L = s * 0.11, Wd = s * 0.08;
        c.beginPath(); c.moveTo(x - dx * L - dy * Wd, y - dy * L + dx * Wd); c.lineTo(x, y); c.lineTo(x - dx * L + dy * Wd, y - dy * L - dx * Wd); c.stroke();
      };
      head(Math.PI * 1.9); head(Math.PI * 0.9);
      c.strokeStyle = '#5a9ad8'; c.lineWidth = s * 0.04;
      for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; c.beginPath(); c.moveTo(s * 0.5 - Math.cos(a) * s * 0.15, s * 0.5 - Math.sin(a) * s * 0.15); c.lineTo(s * 0.5 + Math.cos(a) * s * 0.15, s * 0.5 + Math.sin(a) * s * 0.15); c.stroke(); }
    },
    iceSheets(c, s) {
      c.fillStyle = '#bfe0f2'; c.fillRect(0, 0, s, s);
      // a thick ice sheet over the land, and the sea's old line high above the water now
      c.fillStyle = '#2f6f9f'; c.fillRect(s * 0.55, s * 0.62, s * 0.45, s * 0.38);
      c.fillStyle = '#8a7a5a'; c.beginPath(); c.moveTo(0, s); c.lineTo(0, s * 0.62); c.lineTo(s * 0.55, s * 0.62); c.lineTo(s * 0.62, s * 0.78); c.lineTo(s * 0.62, s); c.closePath(); c.fill();
      c.fillStyle = '#f4f9ff'; c.beginPath(); c.moveTo(0, s * 0.62); c.lineTo(0, s * 0.3); c.quadraticCurveTo(s * 0.3, s * 0.22, s * 0.5, s * 0.62); c.closePath(); c.fill();
      c.strokeStyle = '#9ab8d4'; c.lineWidth = s * 0.02; c.beginPath(); c.moveTo(s * 0.04, s * 0.5); c.lineTo(s * 0.3, s * 0.46); c.stroke();
      c.strokeStyle = '#ffffff'; c.setLineDash([s * 0.05, s * 0.04]); c.lineWidth = s * 0.025;
      c.beginPath(); c.moveTo(s * 0.55, s * 0.5); c.lineTo(s, s * 0.5); c.stroke(); c.setLineDash([]);
      c.strokeStyle = '#1e3550'; c.lineWidth = s * 0.04; c.lineCap = 'round';
      c.beginPath(); c.moveTo(s * 0.8, s * 0.52); c.lineTo(s * 0.8, s * 0.6); c.moveTo(s * 0.75, s * 0.56); c.lineTo(s * 0.8, s * 0.61); c.lineTo(s * 0.85, s * 0.56); c.stroke();
    },
    bridges(c, s) {
      c.fillStyle = '#2f6f9f'; c.fillRect(0, 0, s, s);
      // two continents joined by a new strip of land, a mammoth's tracks crossing it
      c.fillStyle = '#8f9a5a'; c.fillRect(0, s * 0.2, s * 0.32, s * 0.62); c.fillRect(s * 0.68, s * 0.18, s * 0.32, s * 0.62);
      c.fillStyle = '#cdb88a'; c.fillRect(s * 0.3, s * 0.42, s * 0.4, s * 0.2);
      c.fillStyle = '#4a3a2a';
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(s * (0.36 + i * 0.09), s * (0.48 + (i % 2) * 0.08), s * 0.025, 0, Math.PI * 2); c.fill(); }
    },
    furLives(c, s) {
      c.fillStyle = '#dceaf4'; c.fillRect(0, 0, s, s);
      c.fillStyle = '#f4f9ff'; c.fillRect(0, s * 0.72, s, s * 0.28);
      // a woolly mammoth in the snow: a round furry body, a domed head, a curled tusk
      c.fillStyle = '#7a4a2a';
      c.beginPath(); c.ellipse(s * 0.48, s * 0.5, s * 0.26, s * 0.18, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(s * 0.74, s * 0.42, s * 0.13, 0, Math.PI * 2); c.fill();
      for (const x of [0.3, 0.42, 0.56, 0.66]) c.fillRect(s * x, s * 0.58, s * 0.07, s * 0.16);
      c.strokeStyle = '#7a4a2a'; c.lineWidth = s * 0.06; c.lineCap = 'round';
      c.beginPath(); c.moveTo(s * 0.84, s * 0.46); c.quadraticCurveTo(s * 0.9, s * 0.62, s * 0.84, s * 0.72); c.stroke();
      c.strokeStyle = '#f2ead8'; c.lineWidth = s * 0.035;
      c.beginPath(); c.moveTo(s * 0.78, s * 0.5); c.quadraticCurveTo(s * 0.96, s * 0.56, s * 0.9, s * 0.36); c.stroke();
      c.strokeStyle = '#5a3420'; c.lineWidth = s * 0.02;
      for (let i = 0; i < 6; i++) { const x = s * (0.28 + i * 0.07); c.beginPath(); c.moveTo(x, s * 0.6); c.lineTo(x + s * 0.01, s * 0.7); c.stroke(); }
      c.fillStyle = '#ffffff';
      for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(s * ((i * 29) % 97) / 97, s * (0.06 + ((i * 41) % 31) / 100), s * 0.018, 0, Math.PI * 2); c.fill(); }
    }
  };
  function chainHtml() {
    const cat = chapterData().cat;
    if (!cat.chain) return '';
    return '<h3>' + tr(cat.chainTitle || 'Why the sea died') + '</h3><div class="chain">' + cat.chain.map((x, i) => (i ? '<span class="chArrow">→</span>' : '') +
      '<div class="chStep">' + Cards.pic((c, sz) => (CHAIN_ART[x.pic] || CHAIN_ART.algae)(c, sz), 40) + '<small>' + tr(x.text) + '</small></div>').join('') + '</div>' +
      '<p class="grey">' + tr(cat.chainNote) + '</p>';
  }

  // ── the result of the chapter (session 9c: a celebration for a win, a gentle scene for a loss) ──
  // the stars fill in one by one (CSS, a small sound each: the `resultStar` event)
  let popped = null;   // the result whose stars were animated already (a refresh does not play them again)
  function starsPop(n) {
    if (popped === G.result) return starsHtml(n);
    popped = G.result;
    for (let i = 0; i < n; i++) setTimeout(() => { if (UI.name === 'result') GameEvents.emit('resultStar', { i }); }, 450 + i * 380);
    return '<span class="stars pop">' + [0, 1, 2].map((i) => '<span class="' + (i < n ? 'on' : 'off') + '" style="animation-delay:' + (0.45 + i * 0.38).toFixed(2) + 's">★</span>').join('') + '</span>';
  }
  // the biomes where life lives on, each with the pictures of its survivors
  function biomeRow(R) {
    const by = {};
    for (const e of R.list) if ((!e.capital || capitalCounts()) && e.survives) (by[e.biome] = by[e.biome] || []).push(...e.live);
    return '<div class="lifeRow">' + R.biomes.map((b, i) => {
      const units = [...new Set((by[b] || []).map((s) => s.u))].slice(0, 3);
      const pics = units.map((u) => Cards.pic((c, sz) => Art.unit(u, c, sz / 2, sz / 2, sz * 0.92), 40)).join('');
      return '<div class="lifeBiome" style="--bc:' + BIOMES[b].color + ';animation-delay:' + (0.3 + i * 0.25).toFixed(2) + 's"><div class="lbPics">' + pics + '</div><b>' + Txt.biome(b) + '</b></div>';
    }).join('') + '</div>';
  }
  // the atlas cards opened in this game (not those it started with), newest first: a tap opens one
  function learned() {
    const ids = Object.keys(G.atlas || {}).filter((id) => ATLAS[id] && G.atlas[id] > 1).sort((a, b) => G.atlas[b] - G.atlas[a]);
    if (!ids.length) return '';
    const shown = ids.slice(0, 6);
    return '<h3>' + tr('Atlas cards learned this chapter: {n}', { n: ids.length }) + '</h3><div class="learned">' +
      shown.map((id) => '<button class="btn chipBtn" data-act="card" data-id="' + id + '">' + AtlasUI.picture(id, 26) + '<span>' + tr(ATLAS[id].title) + '</span></button>').join('') +
      (ids.length > shown.length ? '<span class="grey">' + tr('And {n} more.', { n: ids.length - shown.length }) + '</span>' : '') + '</div>';
  }
  // what to do next time in a biome that stays without life
  function missLine(m) {
    const c = Txt.cond(m.cond), w = m.way;
    const how = !w ? tr('no creature of your kingdom can live there yet.')
      : w.kind === 'evolve' ? tr('open {unit} in the {b}\'s Evolution, then start a settlement there.', { unit: Txt.stack({ u: w.u, v: w.v }), b: Txt.building('nest' + w.tier) })
        : tr('{unit} from the {b} can live there: start a settlement.', { unit: Txt.stack({ u: w.u, v: w.v }), b: Txt.building('nest' + w.tier) });
    return '<b>' + Txt.biome(m.biome) + '</b>' + (c !== '—' ? ' ' + c : '') + ': ' + how;
  }
  // a loss: a gentle scene — how close it was, the one most useful tip (the first biome that stays without life, with
  // the creature that could live there) and the atlas card that explains it (Adaptation; the glaciation's card when no
  // creature of the kingdom can live there yet)
  // (session 11e: in a chapter where the capital counts, a capital that died is the tip: put air-breathers into its
  // garrison; a loss by the land rule says so first, and the land biomes lead the list)
  function lossScene(R) {
    // (session 12h, the playtest: Flora's tip was the Deep Ocean, "no creature of your kingdom can live there yet", while
    // Medullosa could live in the Dry Upland — the tip is the first biome a creature of the kingdom can live in)
    const m = R.missing.find((x) => x.way && (!R.landShort || x.land)) || R.missing[0], w = m && m.way;
    const pic = w ? Cards.pic((c, sz) => Art.unit(w.u, c, sz / 2, sz / 2, sz * 0.92), 56) : Cards.pic((c, sz) => Art.leader(G.kingdom, c, sz / 2, sz / 2 + 2, sz * 0.95), 56);
    // (session 12e: a chapter whose catastrophe card is not written yet points to Adaptation)
    const card = w && ATLAS.adaptation ? 'adaptation' : (chapterData().cat.card || 'adaptation');
    const capE = capitalCounts() && R.list.find((e) => e.capital && !e.survives && e.cond), capTip = chapterData().cat.capitalTip;
    let tip = m ? missLine(m) : '';
    // (session 13e: a home that a chapter loses at the end, chapter 4's rift under lava: the chapter's tip first — build
    // homes far from it in time —, then the biome that stays without life)
    const capLost = !capitalCounts() && capTip && R.list.some((e) => e.capital && e.cond === null);
    if (capLost) tip = tr(capTip, { n: SETTLE_MIN }) + (m ? ' ' + missLine(m) : '');
    if (capE) tip = (capTip ? tr(capTip, { n: SETTLE_MIN }) : tr('Your home in the {biome} had too few creatures that live in {c}. Keep {n} of them in its garrison.', { biome: Txt.biome(capE.biome), c: Txt.cond(capE.cond), n: SETTLE_MIN })) + (m && m.biome !== capE.biome ? ' ' + missLine(m) : '');
    const land = R.landShort ? '<p class="warn">' + tr('Life held on only in the water. This chapter is "Onto Land": at least {l} of your biomes must be on land.', { l: R.needLand }) + '</p>' : '';
    return '<div class="lossScene">' + land + '<p>' + tr('Life always finds a way. One change can be enough:') + '</p>' +
      (tip ? '<div class="tipBox">' + pic + '<p>' + tip + '</p></div>' : '') +
      '<div class="decide"><button class="btn" data-act="card" data-id="' + card + '">📖 ' + tr('Why it happened') + ': ' + tr(ATLAS[card].title) + '</button></div></div>';
  }

  // ── the result of the chapter ──
  let restartDiff = null;
  UI.views.result = () => {
    const R = G.result;
    restartDiff = restartDiff && DIFFICULTY[restartDiff] ? restartDiff : G.difficulty;
    const cps = Save.checkpoints();
    let html = '<h2>' + (R.passed ? starsPop(R.stars) + ' ' + tr('Chapter passed!') : tr('Chapter not passed')) + '</h2>';
    if (R.passed) html += '<p class="lead ok">' + tr('Your life reached {n} biome!|Your life reached {n} biomes!', { n: R.biomes.length }) + ' <span class="grey">' +
      tr('Life survived in {n} biome: {k} were needed.|Life survived in {n} biomes: {k} were needed.', { n: R.biomes.length, k: R.K }) + '</span></p>' + biomeRow(R);
    // (session 14f: a loss with no biome at all is not "Almost!")
    else if (!R.biomes.length) html += '<p class="lead">' + tr('Life held on in no biome: {k} were needed.', { k: R.K }) + '</p>';
    else html += '<p class="lead">' + (R.landShort ? (R.land ? tr('Almost! Life held on in {n} biomes, {m} of them on land: {l} on land were needed.', { n: R.biomes.length, m: R.land, l: R.needLand })
      : tr('Almost! Life held on in {n} biomes, but none of them is on land.', { n: R.biomes.length }))
      : tr('Almost! Life held on in {n} of {k} biomes.', { n: R.biomes.length, k: R.K })) + '</p>';
    const acts = {
      earth: () => UI.open('earth', { back: { name: 'result' } }),
      // session 16i: the last chapter passed — the finale first (once; a cheated game every time), the Earth screen after it
      finale: () => { Progress.markFinale(R); UI.open('finale', { part: 1, back: { name: 'earth', data: { back: { name: 'result' } } } }); },
      fates: () => UI.open('catastrophe'),
      atlas: () => UI.open('atlas', { back: { name: 'result' } }),
      card: (b) => UI.open('atlasCard', { id: b.dataset.id, back: { name: 'result' } }),
      cp: (b) => { if (Save.restore(+b.dataset.w)) { UI.closeAll(); Play.start(); UI.toast(tr('Back to the start of week {n}.', { n: +b.dataset.w })); } },
      diff: (b) => { restartDiff = b.dataset.d; Settings.setDifficulty(restartDiff); UI.refresh(); },
      restart: () => { UI.closeAll(); Play.newGame(G.kingdom, restartDiff, G.chapter); }
    };
    const cpBtn = (c, primary) => '<button class="btn' + (primary ? ' primary' : '') + '" data-act="cp" data-w="' + c.week + '">↩ ' + tr('Week {n} (day {d})', { n: c.week, d: c.day }) + '</button>';
    if (R.passed) {
      html += '<div class="decide">' + (Progress.finaleDue(R) ? '<button class="btn primary" data-act="finale" data-default>🌍 ' + tr('Continue: Life on the whole Earth') + '</button>'
        : '<button class="btn primary" data-act="earth" data-default>🌍 ' + tr('Continue to the Earth screen') + '</button>') +
        '<button class="btn" data-act="fates">' + tr('Who survived') + '</button></div>';
      html += '<table class="tbl stars3"><tbody>' + starsOf(R).map((s, i) => '<tr><td>' + starsHtml(i + 1, i + 1) + '</td><td>' + tr(s.text, s.params) +
        '</td><td class="num">' + (s.ok ? '<span class="ok">✓</span>' : '<span class="grey">—</span>') + '</td></tr>').join('') + '</tbody></table>';
      html += chainHtml();
      if (R.stars < 3) {
        // (session 14e: chapter 5's Master starves in the dark week: before the dark)
        const tip = !starsOf(R)[1].ok ? tr('For ★★ settle {k} biomes that stay.', { k: R.K + 1 })
          : starveChapter(R.chapter) ? tr('For ★★★ find the fossil bed: study {n} fossil, and the fossil map shows where to dig. Or beat the Master of the Era before the dark.|For ★★★ find the fossil bed: study {n} fossils, and the fossil map shows where to dig. Or beat the Master of the Era before the dark.', { n: FOSSIL_MAP_SHOW })
          : tr('For ★★★ find the fossil bed: study {n} fossil, and the fossil map shows where to dig. Or beat the Master of the Era.|For ★★★ find the fossil bed: study {n} fossils, and the fossil map shows where to dig. Or beat the Master of the Era.', { n: FOSSIL_MAP_SHOW });
        html += '<p class="grey">' + tip + '</p>';
      }
      html += learned();
    } else {
      html += Mentor.inline('resultLoss');
      html += '<p>' + tr('Try again from the start of a week:') + '</p><div class="decide">' + (cps.length ? cps.map((c, i) => cpBtn(c, i === 0)).join('') : '<span class="grey">' + tr('No checkpoint yet.') + '</span><button class="btn primary" data-act="restart" data-default>' + tr('Restart the chapter') + '</button>') + '</div>';
      html += lossScene(R);
      // why: the settlements that did not live through it
      const lost = R.list.filter((e) => (!e.capital || capitalCounts()) && !e.survives).concat(...(R.pulses || []).map((p) => p.list.filter((e) => !e.survives)));
      if (lost.length) html += '<h3>' + tr('Why') + '</h3><ul class="fates">' + lost.map(fateLine).join('') + '</ul>';
      html += chainHtml();
      // next time: each biome that stays without life, and the way to a creature that can live there
      if (R.missing.length > 1) html += '<h3>' + tr('Next time') + '</h3><ul class="list">' + R.missing.slice(1, 4).map((m) => '<li>' + missLine(m) + '</li>').join('') + '</ul>';
      html += '<p class="grey">' + tr('A settlement keeps life only with at least {n} creatures that can live there after the {cat}.', { n: SETTLE_MIN, cat: catName() }) + '</p>';
      html += '<div class="decide"><button class="btn" data-act="fates">' + tr('Who survived') + '</button><button class="btn" data-act="earth">🌍 ' + tr('Earth screen') + '</button></div>';
    }
    // the atlas cards of this chapter
    html += '<div class="decide"><button class="btn" data-act="atlas">📖 ' + tr('Atlas of Life') + '</button><span class="cost">' + AtlasUI.counter() + '</span></div>';
    // play the chapter again, on any difficulty
    html += '<h3>' + tr('Play the chapter again') + '</h3><div class="decide"><div class="diffPick" role="group">' +
      DIFFICULTIES.map((d) => '<button data-act="diff" data-d="' + d + '" aria-pressed="' + (d === restartDiff) + '">' + trIn('difficulty', d[0].toUpperCase() + d.slice(1)) + '</button>').join('') +
      '</div><button class="btn" data-act="restart">' + tr('Restart the chapter') + '</button></div>';
    if (R.cheated) html += '<p class="grey">' + tr('Cheats were used: the stars of this game do not count.') + '</p>';
    return { html, cls: 'wide resultWin2' + (R.passed ? ' won' : ''), actions: acts, onOpen: Cards.drawPics };
  };

  // the teaser of chapter 2: a coast (sea on the left, land with a first plant on the right) under a padlock
  function coast(c, s) {
    c.fillStyle = '#2f6f9f'; c.fillRect(0, 0, s, s);
    c.fillStyle = '#b89a62'; c.beginPath(); c.moveTo(s * 0.45, s); c.quadraticCurveTo(s * 0.5, s * 0.55, s * 0.62, s * 0.5); c.lineTo(s, s * 0.45); c.lineTo(s, s); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1.5;
    for (const y of [0.3, 0.55, 0.8]) { c.beginPath(); c.arc(s * 0.2, s * y, s * 0.08, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
    c.strokeStyle = '#5fbf5a'; c.lineWidth = 2.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(s * 0.78, s * 0.62); c.lineTo(s * 0.78, s * 0.3); c.moveTo(s * 0.78, s * 0.45); c.lineTo(s * 0.68, s * 0.36); c.moveTo(s * 0.78, s * 0.38); c.lineTo(s * 0.88, s * 0.3); c.stroke();
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, 0, s, s);
    // the padlock
    const x = s * 0.5, y = s * 0.56, w = s * 0.34, h = s * 0.26;
    c.strokeStyle = '#e8edf2'; c.lineWidth = s * 0.06;
    c.beginPath(); c.arc(x, y - h * 0.5, w * 0.3, Math.PI, 0); c.stroke();
    c.fillStyle = '#e8edf2'; c.fillRect(x - w / 2, y - h / 2, w, h);
    c.fillStyle = '#3b4652'; c.beginPath(); c.arc(x, y - h * 0.05, s * 0.035, 0, Math.PI * 2); c.fill(); c.fillRect(x - s * 0.012, y, s * 0.024, h * 0.28);
  }

  // ── the Earth screen ──
  UI.views.earth = (data) => {
    const p1 = Progress.stars(1), passed = p1.stars > 0, prog = Progress.get().chapters[1] || { kingdoms: [] };
    // (session 16i, spec/world.md › The goal of the game: each passed chapter fills its era's place on the globe with its
    // kingdom's colour — the seas, the coasts, the forests, the deserts, the continents, the poles)
    const fill = ERAS.map((e) => (CHAPTERS[e.n] && Progress.stars(e.n).stars > 0 ? 1 : 0)), done = Progress.campaignDone();
    const globe = Cards.pic((c, s) => Art.globe(c, s / 2, s / 2, s / 2 - 3, { ice: passed, fill }), 132);
    let html = '<h2>🌍 ' + tr('The Earth: the path of life') + (done ? ' <span class="ok earthDone">' + tr('Complete') + '</span>' : '') + '</h2>';
    const inGame = G && !G.result && !(typeof Start !== 'undefined' && Start.visible);
    // session 11a: chapter 2 opens once chapter 1 is passed (its start card: ui/chapter.js)
    const ch2 = passed && !!CHAPTERS[2];
    // session 12a: chapter 3 opens once chapter 2 is passed (by any kingdom); chapter 2 can still be played again
    const ch3 = ch2 && !!CHAPTERS[3] && Progress.stars(2).stars > 0;
    // session 12e: chapter 3 can be won: once it is, chapter 4 comes in a later version
    const ch3done = ch3 && Progress.stars(3).stars > 0;
    // session 13a: chapter 4 opens once chapter 3 is passed; once it is passed too, chapter 5 comes in a later version
    const ch4 = ch3done && !!CHAPTERS[4];
    const ch4done = ch4 && Progress.stars(4).stars > 0;
    // session 14a: chapter 5 opens once chapter 4 is passed; once it is passed too, chapter 6 comes in a later version
    const ch5 = ch4done && !!CHAPTERS[5];
    const ch5done = ch5 && Progress.stars(5).stars > 0;
    // session 16a: chapter 6 opens once chapter 5 is passed (session 16i: once it is passed too, every chapter has a star:
    // the campaign is complete — `done` above — and its finale plays again from here)
    const ch6 = ch5done && !!CHAPTERS[6];
    let decide;
    if (done) decide = '<span class="lead ok">' + tr('The campaign is complete: life lived through all six eras and filled the whole Earth.') + '</span>';
    else if (ch6) decide = '<span class="lead ok">' + tr('Chapter 5 is passed: life lived through the asteroid and the dark winter. Now lead it into the age of mammals.') + '</span>';
    else if (ch5done) decide = '<span class="lead ok">' + tr('Chapter 5 is passed: life lived through the asteroid and the dark winter. Chapter 6 "Age of Mammals" comes in a later version.') + '</span>';
    else if (ch5) decide = '<span class="lead ok">' + tr('Chapter 4 is passed: life lived through the volcanoes of the rift. Now lead it into the age of dinosaurs.') + '</span>';
    else if (ch4done) decide = '<span class="lead ok">' + tr('Chapter 4 is passed: life lived through the volcanoes of the rift. Chapter 5 "Age of Dinosaurs" comes in a later version.') + '</span>';
    else if (ch4) decide = '<span class="lead ok">' + tr('Chapter 3 is passed: life lived through the Great Dying. Now lead it into the red desert of Pangaea.') + '</span>';
    else if (ch3done) decide = '<span class="lead ok">' + tr('Chapter 3 is passed: life lived through the Great Dying. Chapter 4 "Dawn of the Reptiles" comes in a later version.') + '</span>';
    else if (ch3) decide = '<span class="lead ok">' + tr('Chapter 2 is passed: life came onto land. Now lead it into the forests of giants.') + '</span>';
    else if (ch2) decide = '<span class="lead ok">' + tr('Chapter 1 is passed: life filled the seas. Now lead it onto land.') + '</span>';
    else if (passed) decide = '<span class="lead ok">' + tr('Chapter 1 is passed: life filled the seas. Chapter 2 "Onto Land" comes in a later version.') + '</span>';
    else decide = '<span class="lead">' + tr('Lead life through six eras. Each ends in a catastrophe: survive it to open the next.') + '</span>';
    const ch2Btn = (primary) => '<button class="btn' + (primary ? ' primary' : '') + '" data-act="ch2"' + (primary ? ' data-default' : '') + '>' + tr('Play chapter 2') + '</button>';
    const ch3Btn = (primary) => '<button class="btn' + (primary ? ' primary' : '') + '" data-act="ch3"' + (primary ? ' data-default' : '') + '>' + tr('Play chapter 3') + '</button>';
    const ch4Btn = (primary) => '<button class="btn' + (primary ? ' primary' : '') + '" data-act="ch4"' + (primary ? ' data-default' : '') + '>' + tr('Play chapter 4') + '</button>';
    const ch5Btn = (primary) => '<button class="btn' + (primary ? ' primary' : '') + '" data-act="ch5"' + (primary ? ' data-default' : '') + '>' + tr('Play chapter 5') + '</button>';
    const ch6Btn = (primary) => '<button class="btn' + (primary ? ' primary' : '') + '" data-act="ch6"' + (primary ? ' data-default' : '') + '>' + tr('Play chapter 6') + '</button>';
    const finBtn = (primary) => '<button class="btn' + (primary ? ' primary' : '') + '" data-act="finale"' + (primary ? ' data-default' : '') + '>🌍 ' + tr('Life on the whole Earth') + '</button>';
    const play = inGame ? '<button class="btn primary" data-act="close" data-default>' + tr('Back to the game') + '</button>' + (done ? finBtn(false) : ch6 ? ch6Btn(false) : ch5 ? ch5Btn(false) : ch4 ? ch4Btn(false) : ch3 ? ch3Btn(false) : ch2 ? ch2Btn(false) : '')
      : done ? finBtn(true) + ch6Btn(false) : ch6 ? ch6Btn(true) + ch5Btn(false) : ch5 ? ch5Btn(true) + ch4Btn(false) : ch4 ? ch4Btn(true) + ch3Btn(false) : ch3 ? ch3Btn(true) + ch2Btn(false) : ch2 ? ch2Btn(true) : '<button class="btn primary" data-act="play" data-default>' + (passed ? tr('Play chapter 1 again') : tr('Play chapter 1')) + '</button>';
    html += '<div class="earth"><div class="globe">' + globe + '<small>' + AtlasUI.counter() + '</small></div><div class="eraCol">' +
      '<div class="decide">' + decide + play + '<button class="btn" data-act="atlas">📖 ' + tr('Atlas of Life') + '</button></div><ol class="eras">';
    for (const e of ERAS) {
      const open = !!CHAPTERS[e.n] && (e.n === 1 || Progress.stars(e.n - 1).stars > 0);
      html += '<li class="' + (open ? 'open' : e.n === 2 ? 'later teaser' : 'later') + '"><span class="eraN">' + e.n + '</span><span class="eraMain"><b>' + tr(e.name) + '</b><small>' + tr(e.era) + ' · ' + e.icon + ' ' + tr(e.cat) + '</small></span>';
      if (open) {
        const st = Progress.stars(e.n);
        html += '<span class="eraStars">' + starsHtml(st.stars) + (st.difficulty ? '<small>' + trIn('difficulty', st.difficulty[0].toUpperCase() + st.difficulty.slice(1)) + '</small>' : '') + '</span>';
        // session 10d: the fossil bed found in this chapter (the progress keeps it): the dug slab beside the stars
        if ((Progress.get().chapters[e.n] || {}).bed) html += '<span class="eraBed" title="' + esc(tr('The fossil bed found')) + '">' + Cards.pic((c, sz) => Art.object({ t: 'bed', dug: true }, c, sz / 2, sz / 2, sz * 1.15), 30) + '</span>';
        // the chapter's kingdoms: those that passed it in colour, the others grey (one more way to play it)
        const done = (Progress.get().chapters[e.n] || {}).kingdoms || [];
        html += '<span class="eraKings">' + chapterKingdoms(e.n).map((k) => {
          const p = Cards.pic((c, s) => Art.leader(k, c, s / 2, s / 2 + 1, s * 0.95), 26);
          return done.includes(k) ? p : '<span class="notYet" title="' + esc(tr('{k}: not passed yet', { k: tr(KINGDOMS[k].name) })) + '">' + p + '</span>';
        }).join('') + '</span>';
      } else if (e.n === 2) {
        // the next era: a locked card with a picture, what it brings and that it comes later
        html += '<span class="eraLater teaserTxt"><b>' + tr('Devonian: life comes onto land') + '</b><small>' + tr('The first plants and animals leave the sea. It comes in a later version.') + '</small></span>' +
          Cards.pic((c, sz) => coast(c, sz), 56);
      } else if (e.n === 3 && CHAPTERS[3]) {
        // session 12a: chapter 3 is built but locked: what it brings and how to open it
        html += '<span class="eraLater teaserTxt"><b>' + tr('Carboniferous: forests and giant insects') + '</b><small>' + tr('Pass chapter {n} to open it.', { n: e.n - 1 }) + '</small></span>';
      } else if (e.n === 4 && CHAPTERS[4]) {
        // session 13a: chapter 4 is built but locked
        html += '<span class="eraLater teaserTxt"><b>' + tr('Triassic: the red desert and the first dinosaurs') + '</b><small>' + tr('Pass chapter {n} to open it.', { n: e.n - 1 }) + '</small></span>';
      } else if (e.n === 5 && CHAPTERS[5]) {
        // session 14a: chapter 5 is built but locked
        html += '<span class="eraLater teaserTxt"><b>' + tr('Jurassic – Cretaceous: giants, feathers and the first flowers') + '</b><small>' + tr('Pass chapter {n} to open it.', { n: e.n - 1 }) + '</small></span>';
      } else if (e.n === 6 && CHAPTERS[6]) {
        // session 16a: chapter 6 is built but locked
        html += '<span class="eraLater teaserTxt"><b>' + tr('Cenozoic: mammals, grass, whales and the ice') + '</b><small>' + tr('Pass chapter {n} to open it.', { n: e.n - 1 }) + '</small></span>';
      } else html += '<span class="grey eraLater">' + tr('comes later') + '</span>';
      html += '</li>';
    }
    html += '</ol></div></div>';
    return {
      html, cls: 'wide earthWin', onOpen: Cards.drawPics,
      actions: {
        play: () => { UI.closeAll(); if (G) Play.toStart(); else Start.show(); },
        ch2: () => UI.open('chapterStart', { n: 2, back: { name: 'earth', data } }),
        ch3: () => UI.open('chapterStart', { n: 3, back: { name: 'earth', data } }),
        ch4: () => UI.open('chapterStart', { n: 4, back: { name: 'earth', data } }),
        ch5: () => UI.open('chapterStart', { n: 5, back: { name: 'earth', data } }),
        ch6: () => UI.open('chapterStart', { n: 6, back: { name: 'earth', data } }),
        atlas: () => UI.open('atlas', { back: { name: 'earth', data } }),
        // session 16i: the finale again (its ✕ and its Earth screen button come back here)
        finale: () => UI.open('finale', { part: 1, back: { name: 'earth', data } })
      }
    };
  };

  return { fateLine, starsHtml, catShow, skipCat: finishCat, chainArt: CHAIN_ART, get catShowing() { return !!cat; } };
})();
