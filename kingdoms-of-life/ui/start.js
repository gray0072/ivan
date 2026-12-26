'use strict';

// Kingdoms of Life — the start screen (spec/tech.md › Difficulty, docs/mobile.md): the language switcher at the top
// (EN · RU · SV, SV greyed until Swedish comes) and the Sound On / Off switch at the top right, the title, the choice of a kingdom (Arthropods, Sea Dwellers or Microworld, with their trait), the difficulty
// (Easy / Medium / Hard, remembered, with what it means in this chapter, and session 10e's line "A new map every game"), New game and — when a game is saved —
// Continue (the game played last), and the Earth screen's button; in the top bar the saved games (ui/games.js) and the account (ui/account.js). Space / Enter
// press the visible start button (Continue when there is one). A new game never replaces an unfinished one: with no place
// left the saved games open. On a phone the start button turns fullscreen on. Used by game.js (Start.show / hide).

const Start = (() => {
  const $ = (id) => document.getElementById(id);
  let kingdom = null, difficulty = null;

  function build() {
    kingdom = kingdom || Settings.kingdom();
    difficulty = difficulty || Settings.difficulty();
    // the kingdoms
    $('kingdomPick').innerHTML = PLAYABLE_KINGDOMS.map((k) => {
      const K = KINGDOMS[k];
      // one fixed layout for every card: the picture and the name, the trait (two lines at most), the style (one line)
      return '<button class="kCard" data-k="' + k + '" aria-pressed="' + (k === kingdom) + '">' +
        '<span class="kHead"><canvas width="44" height="44" data-k="' + k + '"></canvas><b>' + tr(K.name) + '</b></span>' +
        '<span class="kTrait">' + Txt.kingdomTrait(k) + '</span><small>' + tr(K.style) + '</small></button>';
    }).join('');
    $('kingdomPick').querySelectorAll('canvas').forEach((cv) => {
      const d = Math.min(window.devicePixelRatio || 1, MAX_DPR), s = 44, k = cv.dataset.k;
      cv.style.width = s + 'px'; cv.style.height = s + 'px'; cv.width = s * d; cv.height = s * d;
      const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
      Art.unit(baseUnitOf(k, 1), c, s * 0.42, s * 0.6, s * 0.7);
      Art.leader(k, c, s * 0.72, s * 0.36, s * 0.55);
    });
    // Sound On / Off (kingdomsOfLife.sound; the menu has the same switch)
    const snd = Settings.sound();
    $('soundPick').innerHTML = '<span>' + tr('Sound') + '</span><button data-s="on" aria-pressed="' + snd + '">' + tr('On') + '</button>' +
      '<button data-s="off" aria-pressed="' + !snd + '">' + tr('Off') + '</button>';
    // the difficulty
    $('diffPick').innerHTML = DIFFICULTIES.map((d) => '<button data-d="' + d + '" aria-pressed="' + (d === difficulty) + '">' + trIn('difficulty', d[0].toUpperCase() + d.slice(1)) + '</button>').join('');
    const ch = CHAPTERS[1];
    $('diffNote').innerHTML = tr('{days} days before the {cat}, life in {k} biomes needed.', { days: ch.cat.days[difficulty], cat: catLow(tr(ch.cat.name)), k: ch.K[difficulty] }) +
      // session 10e: each new game deals the map's things anew (sim/mapgen.js)
      ' ' + tr('A new map every game.');
    const has = Save.has();
    $('contBtn').hidden = !has;
    $('newBtn').classList.toggle('primary', !has);
    $('newBtn').toggleAttribute('data-default', !has);
    $('contBtn').toggleAttribute('data-default', has);
    const n = Games.list().length;
    $('gamesBtn').hidden = !n;
    $('gamesBtn').textContent = tr('Saved games') + ': ' + n;
    AccountUI.render();
  }

  function wire() {
    $('kingdomPick').addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]');
      if (!b) return;
      kingdom = b.dataset.k; Settings.setKingdom(kingdom); build();
    });
    $('diffPick').addEventListener('click', (e) => {
      const b = e.target.closest('[data-d]');
      if (!b) return;
      difficulty = b.dataset.d; Settings.setDifficulty(difficulty); build();
    });
    $('soundPick').addEventListener('click', (e) => {
      const b = e.target.closest('[data-s]');
      if (b) { Settings.setSound(b.dataset.s === 'on'); build(); }
    });
    $('newBtn').addEventListener('click', () => {
      enterFullscreen();
      if (Games.full()) UI.open('games', { full: true }); else Play.newGame(kingdom, difficulty);
    });
    $('contBtn').addEventListener('click', () => { enterFullscreen(); Play.continueGame(); });
    $('gamesBtn').addEventListener('click', () => UI.open('games'));
    AccountUI.wire();
    I18N.onChange(() => { if (!$('start').hidden) build(); });
  }

  // Space / Enter: the visible start button
  function pressDefault() {
    const b = $('start').querySelector('[data-default]:not([hidden])');
    if (b) { b.click(); return true; }
    return false;
  }

  let wired = false;
  function show() {
    if (!wired) { wire(); wired = true; }
    build();
    UI.clearToasts();
    $('start').hidden = false;
  }
  function hide() { $('start').hidden = true; }
  // the saved games changed (one deleted, the cloud's copies came)
  function refresh() { if (wired && !$('start').hidden) build(); }

  return { show, hide, refresh, pressDefault, get visible() { return !$('start').hidden; } };
})();
