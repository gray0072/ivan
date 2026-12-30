'use strict';

// School Defence — the pause dialog and the results of a day: won (the stars and what each was given for, the reward, the
// award, tomorrow) or lost (a small picture of the yard with the lane they came along, who got in and what stops them, a
// kind line, the difficulty, Try again).

const PauseScreen = makeScreen('pause', {
  html(a) {
    if (a.joke === undefined) a.joke = Jokes.pick('pause');
    return '<div class="dialog paper pauseDlg"><h2>⏸ ' + tr('Paused') + '</h2>' + (a.joke ? '<p class="joke">' + Dom.esc(a.joke) + '</p>' : '') +
      '<div class="col">' + Dom.btn('resume', tr('Continue'), { cls: 'go big', def: true }) +
      '<div class="row">' + Dom.btn('restart', tr('Restart the day'), { cls: 'soft' }) + Dom.btn('leave', tr('Calendar'), { cls: 'soft' }) + '</div>' + Dom.sound() +
      '<p class="fine">' + tr('A day is not saved in the middle.') + '</p></div></div>';
  },
  acts: {
    resume() { enterFullscreen(); Flow.resume(); },
    restart() { Flow.restart(); },
    leave() { Flow.toCalendar(); }
  },
  back: 'resume'
});

const ResultsScreen = makeScreen('results', {
  html(a) {
    const r = a.result;
    if (a.joke === undefined) a.joke = r.won ? Jokes.award(this.spec.facts(a)) : Jokes.pick('lost');
    const joke = a.joke ? '<p class="joke">' + (r.won ? '🏆 ' : '') + Dom.esc(a.joke) + '</p>' : '';
    const cheat = a.cheated ? '<p class="fine warn">' + tr('Cheats were used: no stars are saved.') + '</p>' : '';
    if (!r.won) {
      const w = r.why, told = w && w.worst !== null;
      return '<div class="dialog paper resDlg lost' + (told && w.boss ? ' byBoss' : '') + '"><h2>' + tr('The school is overrun!') + '</h2>' +
        (told ? '<div class="lostWhy">' + this.spec.yard(w) + '<div>' +
          (w.boss ? '<p class="bossIn">' + Dom.art(w.boss, 3.4) + '<b>' + tr('{boss} got into the school, and that ends the day.', { boss: tr(ZOMBIES[w.boss].name) }) + '</b></p>' + (w.close ? '<p class="closeBy"><span class="track" title="' + Math.ceil(w.left * 100) + ' %"><span class="fill" style="transform:scaleX(' + Math.max(0.02, w.left).toFixed(3) + ')"></span></span><span>' + w.close + '</span></p>' : '') : w.kinds.length ? '<p class="gotIn"><b>' + tr('Got in:') + '</b>' + w.kinds.slice(0, 3).map(([k, n]) => '<span title="' + Dom.text(ZOMBIES[k].name) + '">' + Dom.art(k, 2.1) + '× ' + n + '</span>').join('') + '</p>' : '') +
          (w.text ? '<p class="big">' + w.text + '</p>' : '') + (w.hold ? '<p class="hold">' + Dom.art('desk', 1.9) + '<span>' + w.hold + '</span></p>' : '') + joke + '</div></div>' : joke) + cheat +
        '<div class="lbl">' + tr('Difficulty') + '</div>' + Dom.difficulty() + '<p class="hintLine">' + Dom.difficultyLine() + '</p>' +
        '<div class="row">' + Dom.btn('calendar', tr('Calendar'), { cls: 'soft' }) + Dom.btn('again', tr('Try again'), { cls: 'go big', def: true }) + '</div></div>';
    }
    const why = [[1, tr('The school held')], [2, tr('More than half of the lives left')], [3, tr('No zombie got in')]];
    const reward = r.reward && thingOf(r.reward), next = a.day < 30 ? DayInfo.def(a.day + 1) : null;
    const free = Progress.starsFree(Prefs.progress);
    return '<div class="dialog board resDlg won"><h2>' + (a.day === 30 ? tr('The school is saved!') : tr('Day {day} survived!', { day: a.day })) + '</h2>' +
      '<div class="resCols"><div class="resL"><div class="bigStars">' + [1, 2, 3].map((i) => '<span class="st' + (i <= r.stars ? ' on' : '') + '">★</span>').join('') + '</div>' +
        '<ul class="why">' + why.map(([n, t]) => '<li class="' + (n <= r.stars ? 'ok' : 'nope') + '"><span>' + (n <= r.stars ? '✔' : '✕') + '</span>' + t + '</li>').join('') + '</ul>' + joke + cheat + '</div>' +
      (reward || next ? '<div class="resR">' +
        (reward ? '<div class="note yellow reward">' + Dom.art(r.reward, 3.6) + '<div><span class="new">' + tr('New') + '</span> <b>' + Dom.text(reward.name) + '</b><p>' + thingText(reward) + '</p></div></div>' : '') +
        (next ? '<div class="radio">' + RADIO + '<p><b>' + tr('Tomorrow: {name}', { name: Dom.text(next.name) }) + '</b></p></div>' : '') + '</div>' : '') + '</div>' +
      '<div class="row">' + Dom.btn('calendar', tr('Calendar'), { cls: 'soft' }) +
        (a.day >= 2 && free > 0 && !a.cheated ? Dom.btn('upgrades', tr('Upgrades') + ' <span class="badge">★ ' + free + '</span>', { cls: 'blue' + (DayInfo.push() ? ' push' : '') }) : '') +
        (a.cheated ? Dom.btn('again', tr('Play the day again'), { cls: 'go big', def: true }) : a.day === 30 ? Dom.btn('ending', tr('The ending'), { cls: 'go big', def: true }) : Dom.btn('next', tr('Next day'), { cls: 'go big', def: true })) +
      '</div></div>';
  },
  // the yard in small: the school on the left, the closed lanes green, the one that let most through red with their number
  yard: (w) => '<div class="miniYard" role="img" aria-label="' + (w.boss ? tr('The boss came along the red lane') : tr('The red lane let most of them in')) + '">' + w.lanes.map((n, l) => '<div class="' + (w.open.includes(l) ? l === w.worst || (w.wide && l === w.worst + 1) ? 'worst' : 'free' : 'shut') + '"><i></i>' +
    (n > 0 ? '<span>' + (l === w.worst && w.kinds.length ? '← ' + Dom.art(w.kinds[0][0], 1.35) : '←') + ' <b>' + n + '</b></span>' : '') + '</div>').join('') + '</div>',
  // the real figures of the day for the funny awards, by the id of the award (data/jokes.js)
  facts: (a) => Object.assign({}, a.stats),
  acts: {
    calendar() { Flow.toCalendar(); },
    again() { enterFullscreen(); Flow.restart(); },
    next() { enterFullscreen(); Flow.toBriefing(ResultsScreen.args.day + 1); },
    upgrades() { const d = ResultsScreen.args.day; Flow.open('upgrades', { from: 'briefing', day: Math.min(30, d + 1) }); },
    ending() { Flow.ending(); }
  },
  back: 'calendar'
});
