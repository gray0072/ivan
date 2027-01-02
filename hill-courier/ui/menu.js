'use strict';

// Hill Courier — the title screen (over the running demo drive), Grandpa's first letter and the letter dialog that shows any
// letter of the story. Used by game.js and the other screens.

UI.define('title', {
  html() {
    const started = Object.keys(Save.data.done).length > 0;
    return '<div class="titleBox">' +
      '<h1 class="logo"><span>Hill</span> <span>Courier</span></h1>' +
      '<p class="sub">' + esc(tr('The post is coming. The hills have been warned.')) + '</p>' +
      UI.btn('play', started ? tr('Go on') : tr('Play'), { cls: 'go huge', def: true, glyph: 'mail', size: 34 }) +
      UI.difficulty() +
      '<p class="diffText" id="diffText">' + DIFF_TEXT() + '</p>' +
      '</div>' +
      '<div class="titleTop">' + I18N.picker() + '</div>' +
      '<div class="titleSide">' + UI.sounds() + (started ? UI.btn('reset', tr('Start from the beginning'), { cls: 'plain' }) : '') + '</div>';
  },
  after() { Flow.demo(true); },
  leave() { Flow.demo(false); },
  acts: {
    play() { enterFullscreen(); Flow.play(); },
    reset() { UI.confirm(tr('Start from the beginning? All stars, parts and coins will be gone.'), tr('Yes, start again'), () => { Save.reset(); UI.show('title'); }); }
  }
});

function DIFF_TEXT() {
  return esc({
    easy: tr('More energy, tougher cargo, hints after every failure.'),
    medium: tr('Hints come after {n} failures.', { n: DIFF.medium.hintAfter }),
    hard: tr('Less energy, tender cargo, no hints. A crash starts the delivery again.')
  }[Save.data.difficulty]);
}

// { who, lines } as a letter with an air mail border; then() runs when it is closed
const LetterDialog = {
  cls: 'letterDlg',
  html(a) { return letterHtml(a.letter, a.n) + '<div class="row end">' + UI.btn('ok', a.label || tr('Close'), { cls: 'go', def: true }) + '</div>'; },
  after() { Sound.play('paper'); },
  acts: { ok() { const a = UI.letterArg; UI.close(); if (a && a.then) a.then(); }, close: false },
  key(e) { if (e.code === 'Escape') { LetterDialog.acts.ok(); return true; } return false; }
};
// n: the number of its delivery, for the stamp
function letterHtml(l, n) {
  const p = STORY.people[l.who];
  return '<div class="letter"><div class="stamp">' + (n ? (typeof n === 'string' ? SpecialStamps.svg(n, 62) : Stamps.svg(n, 62)) : '') + Faces.svg(l.who, n ? 52 : 64) + '</div>' + l.lines.map((t, i) => '<p' + (i ? '' : ' class="hello"') + '>' + esc(tr(t)) + '</p>').join('') +
    '<p class="sign">' + esc(tr(p.name)) + ', ' + esc(tr(p.role)) + '</p></div>';
}
function showLetter(letter, label, then) {
  const n = Object.keys(STORY.letters).find((k) => STORY.letters[k] === letter);
  UI.letterArg = { letter, label, then, n: letter.stamp || (n && +n) };
  UI.dialog(LetterDialog, UI.letterArg);
}
