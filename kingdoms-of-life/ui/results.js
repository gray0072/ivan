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
//   - `earth` ({ back }): the Earth screen — the globe (the seas glow with life once chapter 1 is passed) and the
//     ribbon of the six eras: chapter 1 with its stars and its kingdoms (those that passed it in colour, the rest
//     grey), the others grey "comes later"; the atlas counter. Works from the start screen too (no game).
// Used by game.js (the catastrophe, the result, the End day button once the chapter is over), ui/hud.js, the start
// screen and the menu.

const ResultsUI = (() => {
  const catName = () => tr(chapterData().cat.name).toLowerCase();
  const starsHtml = (n, max = 3) => '<span class="stars">' + Array.from({ length: max }, (x, i) => '<span class="' + (i < n ? 'on' : 'off') + '">★</span>').join('') + '</span>';
  const stacksText = (list) => list.map((s) => s.n + '&nbsp;' + Txt.stack(s)).join(', ');

  // ── await the catastrophe ──
  UI.views.awaitCat = () => {
    const left = daysLeft(), sc = survivalCount();
    let html = '<h2>' + chapterData().cat.icon + ' ' + tr('Await the {cat}?', { cat: catName() }) + '</h2>';
    html += '<p>' + tr('The {n} days left pass at once. The hunters keep moving: one that attacks your Leader stops the wait.', { n: left }) + '</p>';
    html += '<p class="' + (sc.will < sc.needed ? 'warn' : 'ok') + '">' + tr('Will survive: {n} of {k} biomes', { n: sc.will, k: sc.needed }) +
      (sc.will < sc.needed ? ' — ' + tr('not enough yet!') : '') + '</p>';
    html += '<div class="menuBtns"><button class="btn primary" data-act="close" data-default>' + tr('Cancel') + '</button>' +
      '<button class="btn" data-act="go">⏩ ' + tr('Await the {cat}', { cat: catName() }) + '</button>' +
      (sc.will < sc.needed ? '<button class="btn go" data-act="surv">' + tr('Will survive') + ' →</button>' : '') + '</div>';
    return { html, actions: { go: () => { UI.close(); Play.awaitCat(); }, surv: () => UI.open('survival') } };
  };

  // ── the catastrophe on the map (session 9c): before its window, ~4.5 s, a tap or a key skips it ──
  // The ice spreads from the south (render/adventure.js Render.catShow), then the settlements glow or fade; the view
  // follows the ice from the south edge up to the Leader (zoomed out to the widest view, the zoom comes back after), the HUD, the tools and the toasts
  // step aside. A banner at the bottom names what happens ("Tap to skip" at the top right); the overlay takes the taps, so the map cannot be used meanwhile.
  // Frames are drawn only while it plays.
  const CAT_ICE_MS = 2800, CAT_FLAG_MS = 1300, CAT_HOLD_MS = 500;
  let cat = null;   // { timers, el, zoom, done }
  function catShow(done) {
    if (cat) finishCat();
    const R = G && G.result;
    const flags = R ? R.list.filter((e) => e.x != null).map((e) => ({ x: e.x, y: e.y, survives: e.survives, capital: e.capital })) : [];
    const l = selLeader(), zoom = Camera.zoom;
    if (!R || !Render.catShow({ iceMs: CAT_ICE_MS, flagMs: CAT_FLAG_MS, flags, follow: { x: l.x, y: l.y } })) { done(); return; }
    Camera.zoom = ZOOM_MIN;   // the widest view: on a phone it holds the map's whole width
    document.body.classList.add('catShowOn');
    const c = chapterData().cat, el = document.createElement('div');
    el.id = 'catShow';
    el.innerHTML = '<div class="csBanner"><span class="csIcon">' + c.icon + '</span> <b>' + tr('The {cat}!', { cat: tr(c.name) }) + '</b> <span>' + tr('The ice spreads from the south pole.') + '</span></div>' +
      '<div class="csSkip">' + tr('Tap to skip') + '</div>';
    el.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); finishCat(); });   // a click, not pointerdown: the tap must not reach the window that opens under it
    document.body.appendChild(el);
    cat = { el, zoom, done, timers: [] };
    cat.timers.push(setTimeout(() => {
      if (!cat) return;
      el.querySelector('.csBanner').innerHTML = '<b class="' + (R.passed ? 'ok' : 'warn') + '">' + tr('Life survived in {n} biome.|Life survived in {n} biomes.', { n: R.biomes.length }) + '</b>';
    }, CAT_ICE_MS));
    cat.timers.push(setTimeout(finishCat, CAT_ICE_MS + CAT_FLAG_MS + CAT_HOLD_MS));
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

  // one colony through the catastrophe: who lived, who died and why
  function fateLine(e) {
    const where = '<b>' + (e.capital ? tr('Capital') + ' · ' : '') + Txt.biome(e.biome) + '</b>';
    if (e.cond === null) return '<li class="red">' + where + ': ' + (e.capital ? tr('the sea retreated, and the capital died with it.') : tr('the sea retreated: nobody survived.')) + '</li>';
    let t = '';
    if (e.live.length) t += tr('{list} survived: they tolerate {c}.', { list: stacksText(e.live), c: Txt.cond(e.cond) === '—' ? tr('the conditions here') : Txt.cond(e.cond) });
    if (e.die.length) t += (t ? ' ' : '') + tr('{list} died: they do not tolerate {c}.', { list: stacksText(e.die), c: Txt.cond(e.cond.filter((c) => e.die.some((s) => !tolOf(s).includes(c)))) });
    if (!e.survives && !e.capital) t += ' ' + tr('Fewer than {n} creatures were left: the settlement died out.', { n: SETTLE_MIN });
    return '<li class="' + (e.survives ? 'green' : 'red') + '">' + where + ': ' + (t || tr('nobody lived here.')) + '</li>';
  }

  // ── the catastrophe ──
  UI.views.catastrophe = () => {
    const R = G.result, cat = chapterData().cat;
    let html = '<div class="catHead"><span class="catIcon">' + cat.icon + '</span><div><h2>' + tr('The {cat}!', { cat: tr(cat.name) }) + '</h2>' +
      '<p class="lead">' + tr(cat.why) + '</p></div></div>';
    html += '<div class="decide"><span class="lead ' + (R.passed ? 'ok' : 'warn') + '">' + tr('Life survived in {n} biome.|Life survived in {n} biomes.', { n: R.biomes.length }) +
      '</span><button class="btn primary" data-act="result" data-default>' + tr('See the result') + ' →</button></div>';
    html += '<p class="fact">' + tr(cat.fact) + '</p>';
    html += '<h3>' + tr('Who survived') + '</h3><p>' + tr('Only the creatures that can live in the new conditions survived.') + '</p><ul class="fates">' + R.list.map(fateLine).join('') + '</ul>';
    html += Mentor.catLine();
    return { html, cls: 'wide catWin', actions: { result: () => UI.open('result') } };
  };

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
    for (const e of R.list) if (!e.capital && e.survives) (by[e.biome] = by[e.biome] || []).push(...e.live);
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
  function lossScene(R) {
    const m = R.missing[0], w = m && m.way;
    const pic = w ? Cards.pic((c, sz) => Art.unit(w.u, c, sz / 2, sz / 2, sz * 0.92), 56) : Cards.pic((c, sz) => Art.leader(G.kingdom, c, sz / 2, sz / 2 + 2, sz * 0.95), 56);
    const card = w && ATLAS.adaptation ? 'adaptation' : 'glaciation';
    return '<div class="lossScene"><p>' + tr('Life always finds a way. One change can be enough:') + '</p>' +
      (m ? '<div class="tipBox">' + pic + '<p>' + missLine(m) + '</p></div>' : '') +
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
    else html += '<p class="lead">' + tr('Almost! Life held on in {n} of {k} biomes.', { n: R.biomes.length, k: R.K }) + '</p>';
    const acts = {
      earth: () => UI.open('earth', { back: { name: 'result' } }),
      fates: () => UI.open('catastrophe'),
      atlas: () => UI.open('atlas', { back: { name: 'result' } }),
      card: (b) => UI.open('atlasCard', { id: b.dataset.id, back: { name: 'result' } }),
      cp: (b) => { if (Save.restore(+b.dataset.w)) { UI.closeAll(); Play.start(); UI.toast(tr('Back to the start of week {n}.', { n: +b.dataset.w })); } },
      diff: (b) => { restartDiff = b.dataset.d; Settings.setDifficulty(restartDiff); UI.refresh(); },
      restart: () => { UI.closeAll(); Play.newGame(G.kingdom, restartDiff, G.chapter); }
    };
    const cpBtn = (c, primary) => '<button class="btn' + (primary ? ' primary' : '') + '" data-act="cp" data-w="' + c.week + '">↩ ' + tr('Week {n} (day {d})', { n: c.week, d: c.day }) + '</button>';
    if (R.passed) {
      html += '<div class="decide"><button class="btn primary" data-act="earth" data-default>🌍 ' + tr('Continue to the Earth screen') + '</button>' +
        '<button class="btn" data-act="fates">' + tr('Who survived') + '</button></div>';
      html += '<table class="tbl stars3"><tbody>' + starsOf(R).map((s, i) => '<tr><td>' + starsHtml(i + 1, i + 1) + '</td><td>' + tr(s.text, s.params) +
        '</td><td class="num">' + (s.ok ? '<span class="ok">✓</span>' : '<span class="grey">—</span>') + '</td></tr>').join('') + '</tbody></table>';
      if (R.stars < 3) {
        const tip = !starsOf(R)[1].ok ? tr('For ★★ settle {k} biomes that stay.', { k: R.K + 1 }) : tr('For ★★★ find the fossil bed: study {n} fossil, and the fossil map shows where to dig. Or beat the Master of the Era.|For ★★★ find the fossil bed: study {n} fossils, and the fossil map shows where to dig. Or beat the Master of the Era.', { n: FOSSIL_MAP_SHOW });
        html += '<p class="grey">' + tip + '</p>';
      }
      html += learned();
    } else {
      html += Mentor.inline('resultLoss');
      html += '<p>' + tr('Try again from the start of a week:') + '</p><div class="decide">' + (cps.length ? cps.map((c, i) => cpBtn(c, i === 0)).join('') : '<span class="grey">' + tr('No checkpoint yet.') + '</span><button class="btn primary" data-act="restart" data-default>' + tr('Restart the chapter') + '</button>') + '</div>';
      html += lossScene(R);
      // why: the settlements that did not live through it
      const lost = R.list.filter((e) => !e.capital && !e.survives);
      if (lost.length) html += '<h3>' + tr('Why') + '</h3><ul class="fates">' + lost.map(fateLine).join('') + '</ul>';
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
    const globe = Cards.pic((c, s) => Art.globe(c, s / 2, s / 2, s / 2 - 3, { life: passed ? 1 : 0, ice: passed }), 132);
    let html = '<h2>🌍 ' + tr('The Earth: the path of life') + '</h2>';
    const inGame = G && !G.result && !(typeof Start !== 'undefined' && Start.visible);
    // session 11a: chapter 2 opens once chapter 1 is passed (its start card: ui/chapter.js)
    const ch2 = passed && !!CHAPTERS[2];
    let decide;
    if (ch2) decide = '<span class="lead ok">' + tr('Chapter 1 is passed: life filled the seas. Now lead it onto land.') + '</span>';
    else if (passed) decide = '<span class="lead ok">' + tr('Chapter 1 is passed: life filled the seas. Chapter 2 "Onto Land" comes in a later version.') + '</span>';
    else decide = '<span class="lead">' + tr('Lead life through six eras. Each ends in a catastrophe: survive it to open the next.') + '</span>';
    const ch2Btn = (primary) => '<button class="btn' + (primary ? ' primary' : '') + '" data-act="ch2"' + (primary ? ' data-default' : '') + '>' + tr('Play chapter 2') + '</button>';
    const play = inGame ? '<button class="btn primary" data-act="close" data-default>' + tr('Back to the game') + '</button>' + (ch2 ? ch2Btn(false) : '')
      : ch2 ? ch2Btn(true) : '<button class="btn primary" data-act="play" data-default>' + (passed ? tr('Play chapter 1 again') : tr('Play chapter 1')) + '</button>';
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
        html += '<span class="eraKings">' + CHAPTERS[e.n].kingdoms.filter((k) => PLAYABLE_KINGDOMS.includes(k)).map((k) => {
          const p = Cards.pic((c, s) => Art.leader(k, c, s / 2, s / 2 + 1, s * 0.95), 26);
          return done.includes(k) ? p : '<span class="notYet" title="' + esc(tr('{k}: not passed yet', { k: tr(KINGDOMS[k].name) })) + '">' + p + '</span>';
        }).join('') + '</span>';
      } else if (e.n === 2) {
        // the next era: a locked card with a picture, what it brings and that it comes later
        html += '<span class="eraLater teaserTxt"><b>' + tr('Devonian: life comes onto land') + '</b><small>' + tr('The first plants and animals leave the sea. It comes in a later version.') + '</small></span>' +
          Cards.pic((c, sz) => coast(c, sz), 56);
      } else html += '<span class="grey eraLater">' + tr('comes later') + '</span>';
      html += '</li>';
    }
    html += '</ol></div></div>';
    return {
      html, cls: 'wide earthWin', onOpen: Cards.drawPics,
      actions: {
        play: () => { UI.closeAll(); if (G) Play.toStart(); else Start.show(); },
        ch2: () => UI.open('chapterStart', { n: 2, back: { name: 'earth', data } }),
        atlas: () => UI.open('atlas', { back: { name: 'earth', data } })
      }
    };
  };

  return { fateLine, starsHtml, catShow, skipCat: finishCat, get catShowing() { return !!cat; } };
})();
