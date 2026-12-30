'use strict';

// School Defence — the start screen (language, logo, Play / Continue, the hero, difficulty, sound, hints, how to play,
// the cartoons again) and "Who defends the school?", where the hero is picked and named.

const LOGO = '<h1 class="logo" aria-label="School Defence"><span class="l1">' + [...'SCHOOL'].map((c) => '<i>' + c + '</i>').join('') +
  '</span><span class="l2">' + [...'DEFENCE'].map((c) => '<i>' + c + '</i>').join('') + '</span></h1>';

const StartScreen = makeScreen('start', {
  html() {
    const p = Prefs.progress, next = Progress.nextDay(p), film = typeof Cartoon !== 'undefined';
    const play = next > 30 ? tr('Open the calendar') : next > 1 ? tr('Continue · Day {day}', { day: next }) : tr('Play');
    return '<div class="startTop">' + I18N.pickerHtml() + '</div>' +
      '<div class="startLeft">' + LOGO +
        '<p class="chalkLine">' + (next > 30 ? tr('The school held for 30 days!') : tr('30 days until the vaccine. Hold the school!')) + '</p>' +
        (p.named
          ? '<button type="button" class="heroTag" data-act="hero" title="' + tr('Change the hero') + '">' + Dom.fig('hero', p.look, 5.4, 6.4) +
            '<span class="tagName">' + Dom.name() + ' <span class="pencil">✎</span></span></button>'
          : '<div class="heroPair">' + Dom.fig('hero', 'girl', 5.6, 6.8) + Dom.fig('zombie', 'walker', 5.6, 6.8, 'peek') + Dom.fig('hero', 'boy', 5.6, 6.8) + '</div>') +
      '</div>' +
      '<div class="startRight paper">' +
        Dom.btn('play', play, { cls: 'go huge', def: true }) +
        '<div class="field"><div class="lbl">' + tr('Difficulty') + '</div>' + Dom.difficulty() + '<p class="hintLine">' + Dom.difficultyLine() + '</p></div>' +
        '<div class="btnGrid">' + Dom.sound() +
          Dom.btn('hints', '<span>' + tr('Hints') + ': <b>' + (p.hintsOff ? tr('Off') : tr('On')) + '</b></span>', { cls: 'soft', pressed: !p.hintsOff }) +
          Dom.btn('help', tr('How to play'), { cls: 'soft' }) +
          (film && p.seen.intro ? Dom.btn('film', '▶ ' + tr('The intro'), { cls: 'soft', arg: 'intro' }) : '') +
          (film && p.seen.ending ? Dom.btn('film', '▶ ' + tr('The ending'), { cls: 'soft', arg: 'ending' }) : '') +
        '</div>' +
      '</div>';
  },
  acts: {
    play() { enterFullscreen(); if (Prefs.progress.named) Flow.toCalendar(); else Flow.open('hero', { first: true }); },
    hero() { Flow.open('hero', { first: false }); },
    help() { Flow.open('help'); },
    hints() { Prefs.progress.hintsOff = !Prefs.progress.hintsOff; Prefs.save(); StartScreen.refresh(); },
    film(b) { Flow.cartoon(b.dataset.arg, () => Flow.toStart()); }
  }
});

// The hero's pick. The name comes filled with a funny random one the first time; the dice rolls another. What the player
// typed is changed by nothing but the dice.
const HeroScreen = makeScreen('hero', {
  html(a) {
    const p = Prefs.progress;
    if (a.look === undefined) { a.look = p.look; a.name = a.first && !p.named ? Jokes.name() : p.name; }
    const card = (look, label) => '<button type="button" class="heroCard" data-act="look" data-arg="' + look + '" aria-pressed="' + (a.look === look) + '" title="' + label + '" aria-label="' + label + '">' +
      Dom.fig('hero', look, 7.4, 8) + '<span class="tick">✓</span></button>';
    return '<div class="dialog paper heroDlg"><h2>' + tr('Who defends the school?') + '</h2>' +
      '<div class="heroCards">' + card('boy', tr('A boy')) + card('girl', tr('A girl')) + '</div>' +
      '<div class="nameRow"><label class="lbl" for="heroName">' + tr('Name') + '</label>' +
        '<input id="heroName" type="text" maxlength="' + NAME_MAX + '" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" value="' + Dom.esc(a.name) + '">' +
        '<button type="button" class="btn dice" data-act="dice" data-quiet title="' + tr('Another funny name') + '" aria-label="' + tr('Another funny name') + '">' + DICE + '</button></div>' +
      '<div class="row">' + (a.first ? '' : Dom.btn('back', tr('Back'), { cls: 'soft' })) + Dom.btn('done', a.first ? tr('To the roof!') : tr('Done'), { cls: 'go big', def: true }) + '</div></div>';
  },
  after(root, a) {
    const inp = Dom.$('heroName');
    inp.addEventListener('input', () => { a.name = inp.value; });
    // a phone's keyboard covers half of the screen: the picked name is ready, so the field is not focused by itself
    inp.addEventListener('focus', () => { if (!isCoarsePointer) inp.select(); });
  },
  acts: {
    look(b) { HeroScreen.args.look = b.dataset.arg; HeroScreen.root.querySelectorAll('.heroCard').forEach((n) => n.setAttribute('aria-pressed', String(n === b))); },
    dice(b) {
      UiSounds.play('dice');
      b.classList.remove('roll'); void b.offsetWidth; b.classList.add('roll');
      const inp = Dom.$('heroName'), end = Jokes.name();
      HeroScreen.args.name = end;
      // a few names fly by before the one that stays
      let k = 0;
      clearInterval(this.rolling);
      this.rolling = setInterval(() => {
        const field = Dom.$('heroName');
        if (!field || ++k >= 6) { clearInterval(this.rolling); this.rolling = 0; if (field) { field.value = end; field.classList.remove('landed'); void field.offsetWidth; field.classList.add('landed'); } return; }
        field.value = [...end].sort(() => Math.random() - 0.5).join('').trim();
      }, 60);
      inp.blur();
    },
    done() {
      const p = Prefs.progress, first = !p.named;
      p.look = HeroScreen.args.look; p.name = Prefs.cleanName(HeroScreen.args.name); p.named = true;
      Prefs.save();
      if (first) Flow.firstStart(); else Flow.toStart();
    },
    back() { Flow.toStart(); }
  },
  back: 'back',
  hidden() { clearInterval(this.rolling); }
});
// the dice: two of them, drawn here, as no font has a good one
const DICE = '<svg viewBox="0 0 48 48" aria-hidden="true"><g transform="rotate(-14 24 24)"><rect x="7" y="7" width="34" height="34" rx="9" fill="#fff" stroke="#2b2a3d" stroke-width="3"/>' +
  [[16, 16], [32, 16], [24, 24], [16, 32], [32, 32]].map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="3.6" fill="#e5484d"/>').join('') + '</g></svg>';

const HelpScreen = makeScreen('help', {
  html() {
    const step = (pic, title, text) => '<div class="step"><div class="stepPic">' + pic + '</div><div><b>' + title + '</b><p>' + text + '</p></div></div>';
    return '<div class="dialog paper helpDlg"><div class="dlgHead"><h2>' + tr('How to play') + '</h2>' + Dom.btn('back', '✖', { cls: 'x', title: tr('Close') }) + '</div><div class="scroll steps">' +
      step(Dom.art('chalk', 3.2), tr('Build'), tr('Pick a card below, then tap a free cell of the yard. Posts cost parts; every zombie you knock out drops some.')) +
      step(Dom.art('slingshot', 3.2), tr('Throw'), tr('Tap a zombie: the hero on the roof throws a stone and it stumbles. Hold to keep throwing.')) +
      step(Dom.art('chemistry', 3.2), tr('Call a teacher'), tr('Tap a teacher, then the place in the yard. Then the teacher needs a rest.')) +
      step(Dom.art('planks', 3.2), tr('Repair'), tr('Tap a post to make it stronger, tap a broken barricade to mend it. Behind the barricades is the school!')) +
      step(Dom.art('strongman', 3.2), tr('Stop the boss'), tr('Every fifth day brings one. If a boss gets into the school, the day is lost at once. Put desks in its way!')) +
      step(Dom.art('star', 3.2), tr('Collect stars'), tr('No zombie got in: three stars. Spend them on the Upgrades board; you can always take them back.')) +
      (isCoarsePointer ? '' : '<p class="keys">' + tr('<b>Keys:</b> 1–6 a post, Q W E a teacher, U upgrade, N the next wave, F speed, P pause. The right button cancels.') + '</p>') +
      '</div></div>';
  },
  acts: { back() { Flow.toStart(); } },
  back: 'back'
});
