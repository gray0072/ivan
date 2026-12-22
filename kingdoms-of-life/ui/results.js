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

  // ── the result of the chapter ──
  let restartDiff = null;
  UI.views.result = () => {
    const R = G.result;
    restartDiff = restartDiff && DIFFICULTY[restartDiff] ? restartDiff : G.difficulty;
    const cps = Save.checkpoints();
    let html = '<h2>' + (R.passed ? starsHtml(R.stars) + ' ' + tr('Chapter passed!') : tr('Chapter not passed')) + '</h2>';
    html += '<p class="lead">' + tr('Life survived in {n} biome: {k} were needed.|Life survived in {n} biomes: {k} were needed.', { n: R.biomes.length, k: R.K }) +
      (R.biomes.length ? ' <span class="grey">(' + R.biomes.map(Txt.biome).join(', ') + ')</span>' : '') + '</p>';
    const acts = {
      earth: () => UI.open('earth', { back: { name: 'result' } }),
      fates: () => UI.open('catastrophe'),
      atlas: () => UI.open('atlas', { back: { name: 'result' } }),
      cp: (b) => { if (Save.restore(+b.dataset.w)) { UI.closeAll(); Play.start(); UI.toast(tr('Back to the start of week {n}.', { n: +b.dataset.w })); } },
      diff: (b) => { restartDiff = b.dataset.d; Settings.setDifficulty(restartDiff); UI.refresh(); },
      restart: () => { UI.closeAll(); Play.newGame(G.kingdom, restartDiff); }
    };
    const cpBtn = (c, primary) => '<button class="btn' + (primary ? ' primary' : '') + '" data-act="cp" data-w="' + c.week + '">↩ ' + tr('Week {n} (day {d})', { n: c.week, d: c.day }) + '</button>';
    if (R.passed) {
      html += '<div class="decide"><button class="btn primary" data-act="earth" data-default>🌍 ' + tr('Continue to the Earth screen') + '</button>' +
        '<button class="btn" data-act="fates">' + tr('Who survived') + '</button></div>';
      html += '<table class="tbl stars3"><tbody>' + starsOf(R).map((s, i) => '<tr><td>' + starsHtml(i + 1, i + 1) + '</td><td>' + tr(s.text, s.params) +
        '</td><td class="num">' + (s.ok ? '<span class="ok">✓</span>' : '<span class="grey">—</span>') + '</td></tr>').join('') + '</tbody></table>';
      if (R.stars < 3) {
        const tip = !starsOf(R)[1].ok ? tr('For ★★ settle {k} biomes that stay.', { k: R.K + 1 }) : tr('For ★★★ beat the Master of the Era in its lair.');
        html += '<p class="grey">' + tip + '</p>';
      }
    } else {
      html += Mentor.inline('resultLoss');
      html += '<p>' + tr('Try again from the start of a week:') + '</p><div class="decide">' + (cps.length ? cps.map((c, i) => cpBtn(c, i === 0)).join('') : '<span class="grey">' + tr('No checkpoint yet.') + '</span><button class="btn primary" data-act="restart" data-default>' + tr('Restart the chapter') + '</button>') + '</div>';
      // why: the settlements that did not live through it
      const lost = R.list.filter((e) => !e.capital && !e.survives);
      if (lost.length) html += '<h3>' + tr('Why') + '</h3><ul class="fates">' + lost.map(fateLine).join('') + '</ul>';
      // next time: each biome that stays without life, and the way to a creature that can live there
      html += '<h3>' + tr('Next time') + '</h3><ul class="list">';
      for (const m of R.missing.slice(0, 4)) {
        const c = Txt.cond(m.cond), w = m.way;
        let how = !w ? tr('no creature of your kingdom can live there yet.')
          : w.kind === 'evolve' ? tr('open {unit} in the {b}\'s Evolution, then start a settlement there.', { unit: Txt.stack({ u: w.u, v: w.v }), b: Txt.building('nest' + w.tier) })
            : tr('{unit} from the {b} can live there: start a settlement.', { unit: Txt.stack({ u: w.u, v: w.v }), b: Txt.building('nest' + w.tier) });
        html += '<li><b>' + Txt.biome(m.biome) + '</b>' + (c !== '—' ? ' ' + c : '') + ': ' + how + '</li>';
      }
      html += '</ul><p class="grey">' + tr('A settlement keeps life only with at least {n} creatures that can live there after the {cat}.', { n: SETTLE_MIN, cat: catName() }) + '</p>';
      html += '<div class="decide"><button class="btn" data-act="fates">' + tr('Who survived') + '</button><button class="btn" data-act="earth">🌍 ' + tr('Earth screen') + '</button></div>';
    }
    // the atlas cards of this chapter
    html += '<div class="decide"><button class="btn" data-act="atlas">📖 ' + tr('Atlas of Life') + '</button><span class="cost">' + AtlasUI.counter() + '</span></div>';
    // play the chapter again, on any difficulty
    html += '<h3>' + tr('Play the chapter again') + '</h3><div class="decide"><div class="diffPick" role="group">' +
      DIFFICULTIES.map((d) => '<button data-act="diff" data-d="' + d + '" aria-pressed="' + (d === restartDiff) + '">' + trIn('difficulty', d[0].toUpperCase() + d.slice(1)) + '</button>').join('') +
      '</div><button class="btn" data-act="restart">' + tr('Restart the chapter') + '</button></div>';
    if (R.cheated) html += '<p class="grey">' + tr('Cheats were used: the stars of this game do not count.') + '</p>';
    return { html, cls: 'wide resultWin2', actions: acts };
  };

  // ── the Earth screen ──
  UI.views.earth = (data) => {
    const p1 = Progress.stars(1), passed = p1.stars > 0, prog = Progress.get().chapters[1] || { kingdoms: [] };
    const globe = Cards.pic((c, s) => Art.globe(c, s / 2, s / 2, s / 2 - 3, { life: passed ? 1 : 0, ice: passed }), 132);
    let html = '<h2>🌍 ' + tr('The Earth: the path of life') + '</h2>';
    const inGame = G && !G.result && !(typeof Start !== 'undefined' && Start.visible);
    let decide;
    if (passed) decide = '<span class="lead ok">' + tr('Chapter 1 is passed: life filled the seas. Chapter 2 "Onto Land" comes in a later version.') + '</span>';
    else decide = '<span class="lead">' + tr('Lead life through six eras. Each ends in a catastrophe: survive it to open the next.') + '</span>';
    const play = inGame ? '<button class="btn primary" data-act="close" data-default>' + tr('Back to the game') + '</button>'
      : '<button class="btn primary" data-act="play" data-default>' + (passed ? tr('Play chapter 1 again') : tr('Play chapter 1')) + '</button>';
    html += '<div class="earth"><div class="globe">' + globe + '<small>' + AtlasUI.counter() + '</small></div><div class="eraCol">' +
      '<div class="decide">' + decide + play + '<button class="btn" data-act="atlas">📖 ' + tr('Atlas of Life') + '</button></div><ol class="eras">';
    for (const e of ERAS) {
      const open = !!CHAPTERS[e.n];
      html += '<li class="' + (open ? 'open' : 'later') + '"><span class="eraN">' + e.n + '</span><span class="eraMain"><b>' + tr(e.name) + '</b><small>' + tr(e.era) + ' · ' + e.icon + ' ' + tr(e.cat) + '</small></span>';
      if (open) {
        const st = Progress.stars(e.n);
        html += '<span class="eraStars">' + starsHtml(st.stars) + (st.difficulty ? '<small>' + trIn('difficulty', st.difficulty[0].toUpperCase() + st.difficulty.slice(1)) + '</small>' : '') + '</span>';
        // the chapter's kingdoms: those that passed it in colour, the others grey (one more way to play it)
        const done = prog.kingdoms || [];
        html += '<span class="eraKings">' + CHAPTERS[e.n].kingdoms.filter((k) => PLAYABLE_KINGDOMS.includes(k)).map((k) => {
          const p = Cards.pic((c, s) => Art.leader(k, c, s / 2, s / 2 + 1, s * 0.95), 26);
          return done.includes(k) ? p : '<span class="notYet" title="' + esc(tr('{k}: not passed yet', { k: tr(KINGDOMS[k].name) })) + '">' + p + '</span>';
        }).join('') + '</span>';
      } else html += '<span class="grey eraLater">' + tr('comes later') + '</span>';
      html += '</li>';
    }
    html += '</ol></div></div>';
    return {
      html, cls: 'wide earthWin', onOpen: Cards.drawPics,
      actions: {
        play: () => { UI.closeAll(); if (G) Play.toStart(); else Start.show(); },
        atlas: () => UI.open('atlas', { back: { name: 'earth', data } })
      }
    };
  };

  return { fateLine, starsHtml };
})();
