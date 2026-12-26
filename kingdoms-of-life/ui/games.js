'use strict';

// Kingdoms of Life — the saved games (sim/games.js; the owner's note of 2026-12-26): the view `games` ({ back, full }), a row
// for each game with its kingdom, chapter, difficulty, day and when it was saved, the one played last first; Open goes on
// with it (from the map the open game is saved first), Delete asks in the row and takes it off every device of the account.
// `full`: opened by New game when all GAMES_MAX places are taken. Used by ui/start.js (the button "Saved games"), ui/cards.js
// (the menu), ui/chapter.js (a new chapter with no place left).

const GamesUI = (() => {
  let ask = null;   // the id of the game whose Delete asks

  const when = (ms) => new Date(ms).toLocaleString(I18N.lang, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  // "Sea Dwellers · chapter 2: Onto Land"
  const title = (m) => '<b>' + tr(KINGDOMS[m.kingdom].name) + '</b> · ' + tr('Chapter {n}: {name}', { n: m.chapter, name: tr(CHAPTERS[m.chapter].name) });
  const state = (m) => m.result ? (m.result.passed ? '<span class="ok">' + tr('Chapter passed!') + '</span> ' + ResultsUI.starsHtml(m.result.stars) : '<span class="warn">' + tr('Chapter not passed') + '</span>')
    : tr('Day {n} of {m}', { n: m.day, m: m.days });
  const diff = (d) => trIn('difficulty', d[0].toUpperCase() + d.slice(1));

  UI.views.games = (data) => {
    const d = data || {}, list = Games.list(), open = G && !Start.visible ? G.gid : null;
    let html = '<h2>' + tr('Saved games') + '</h2>';
    if (d.full && Games.full()) html += '<p class="warn">' + tr('All {n} places are taken: delete a game to start a new one.', { n: GAMES_MAX }) + '</p>';
    if (!list.length) html += '<p class="grey">' + tr('No saved games yet.') + '</p>';
    html += '<div class="gameList">' + list.map((m) => {
      const here = m.id === open;
      const head = '<div class="row gameRow' + (here ? ' here' : '') + '">' + Cards.pic((c, s) => Art.leader(m.kingdom, c, s / 2, s / 2 + 1, s * 0.95), 44);
      if (ask === m.id) return head + '<div class="rowMain"><span class="warn">' + tr('Delete this game for good?') + '</span></div><button class="btn small" data-act="keep">' + tr('Cancel') + '</button>' +
        '<button class="btn small danger" data-act="del" data-id="' + m.id + '">' + tr('Delete') + '</button></div>';
      return head + '<div class="rowMain"><span>' + title(m) + '</span><small>' + diff(m.difficulty) + ' · ' + state(m) + ' · ' + when(m.savedAt) + '</small></div>' +
        (here ? '<span class="grey">' + tr('open now') + '</span>' : '<button class="btn small" data-act="ask" data-id="' + m.id + '">' + tr('Delete') + '</button>' +
          '<button class="btn small primary" data-act="open" data-id="' + m.id + '">' + tr('Open') + '</button>') + '</div>';
    }).join('') + '</div>';
    return { html, cls: 'wide', back: d.back, onOpen: Cards.drawPics, onClose: () => { ask = null; }, actions: {
      open: (b) => { ask = null; Play.openGame(b.dataset.id); },
      ask: (b) => { ask = b.dataset.id; UI.refresh(); },
      keep: () => { ask = null; UI.refresh(); },
      del: (b) => {
        ask = null;
        Games.remove(b.dataset.id);
        if (G && Start.visible && G.gid === b.dataset.id) G = null;
        Start.refresh(); UI.refresh();
      }
    } };
  };

  return {};
})();
