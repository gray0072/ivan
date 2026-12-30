'use strict';

// ============================================================
// Aeropilot — after a flight: the mission done (stars fly in one by
// one, the goals met and not yet met, the coins, the points and the
// time with their records, a paint just earned, the next mission as
// the main button), the mission failed (a kind word and a quick new
// try). The end of an endless run: ui/mail.js.
// ============================================================

(() => {
  let timers = [];
  const stopTimers = () => { timers.forEach(clearTimeout); timers = []; };
  const after = (ms, fn) => timers.push(setTimeout(fn, ms));
  const toMap = () => Flow.menu('missions');
  const toMenu = () => Flow.menu();

  // a paint just earned, else the next thing to buy, else the paint that is nearest
  function nextThing(paints, arg) {
    const p = (paints || [])[0] || (Progress.nextUpgrade() ? null : Progress.nextPaint());
    if (!p) return UI.nextBuy();
    const won = Progress.hasPaint(p.id), [have, of] = Progress.need(p);
    return h('button.chip.nextBuy' + (won ? '.can.won' : ''), { 'data-id': 'nextpaint', onclick: () => { Sounds.ui.tap(); UI.open('workshop', { from: 'result', arg, tab: 'paints', at: p.id }); } },
      pic(Art.plane(p.body, p.trim, p.shine), 'swift'), h('span', won ? tr('New paint: {name}!', { name: tr(p.title) }) : [tr(p.title) + ': ', tr('{n} of {of}', { n: have, of })]));
  }
  // the points: the sum and whether it is a record, what the clean flight gave, the time
  function points({ score, time, was, newScore, newTime, bonus }) {
    const extra = (b) => (b.key === 'landing' ? tr('Landing') : b.key === 'time' ? tr('Time left') : b.hits ? Words.plural(b.hits, '{n} hit', '{n} hits') : tr('No hits')) + ' +' + b.n;
    const record = (is, text) => (is ? h('em.new', tr('New record!')) : was ? h('small', text) : null), got = bonus.filter((b) => b.n);
    return h('div.points',
      h('p.sum', tr('Points') + ' ', h('b', String(score)), record(newScore, was && tr('record {n}', { n: was.score }))),
      got.length ? h('p.extra', got.map((b) => h('span', extra(b)))) : null,
      h('p.sum.time', tr('Time') + ' ', h('b', Words.clock(time)), record(newTime, was && was.time && tr('record {n}', { n: Words.clock(was.time) }))));
  }

  Screens.result = {
    lang: true, back: toMenu, leave: stopTimers,
    draw(arg) {
      const { mission, stars, goals, coins, played, level, paints } = arg;
      const i = MISSIONS.indexOf(mission), next = MISSIONS[i + 1], end = Array.isArray(mission.end) ? mission.end : null;
      const li = (g) => h('li' + (g.met || g.had ? '.met' : '.open'), pic(g.met || g.had ? Art.star() : Art.starOpen()), h('span', Mission.goalText(g.goal, level), g.had && !g.met ? h('em', ' — ' + tr('you have it')) : null));
      const thing = G.cheated ? null : nextThing(paints, arg);
      return h('div', h('div.paper.wide',
        h('div.head', h('h2', next ? tr('{mission}: done!', { mission: tr(mission.title) }) : tr('The whole story is flown!')), h('span.langSlot')),
        h('div.cols',
          h('div', h('div.got', h('div.stars.big' + (played ? '.still' : ''), [0, 1, 2].map((n) => pic(Art.star(), n < stars ? 'on n' + n : ''))),
            h('div', h('span.lvl.' + level, Words.difficulty(level)), G.cheated ? null : h('p.coins', pic(Art.coin()), h('b', '+' + coins)))),
            h('ul.goals', goals.map(li)),
            G.cheated ? h('p.coins.cheat', tr('Cheated: nothing is saved')) : points(arg)),
          // the last mission closes the story with a picture
          h('div', next ? null : pic(Art.ending(), 'ending' + (paints && paints.length ? ' low' : '')), end ? UI.speech(end[0], tr(end[1])) : null, next ? UI.difficulty() : paints && paints.length ? null : h('p.waves', tr('Everybody waves. And up there somebody waves back.')), next || (paints && paints.length) ? thing : null)),
        h('div.row', UI.button(tr('Map'), toMap, { id: 'map' }), UI.button(tr('Fly it again'), () => Flow.again(), { id: 'again' }),
          !next && Flow.has('endless') ? UI.button(tr('Mail room'), () => Flow.menu('mail'), { main: true, def: true, id: 'endless' }) : null,
          next ? UI.button(tr('Next: {mission}', { mission: tr(next.title) }), () => (G.cheated ? Flow.mission(next.id, { cheat: true }) : Flow.brief(next)), { main: true, def: true, id: 'next' }) : null)));
    },
    after(el, arg) {
      if (arg.played) return;
      arg.played = true;
      stopTimers();
      for (let n = 0; n < arg.stars; n++) after(350 + n * 480, () => Sounds.ui.star(n));
      const b = el.querySelector('.coins b');
      if (b && arg.coins) for (let n = 1; n <= 12; n++) after(500 + arg.stars * 480 + n * 55, () => { b.textContent = '+' + Math.round(arg.coins * n / 12); if (n % 2) Sounds.ui.coin(n); });
    }
  };

  Screens.failed = {
    lang: true, back: toMenu,
    draw({ why }) {
      const easy = Settings.get('difficulty') === 'easy';
      return h('div', h('div.paper.narrow',
        h('div.head', h('h2', tr('Not this time, pilot')), h('span.langSlot')),
        UI.speech('bolt', why ? tr(why) : tr('The Swift needs a day in the workshop.')),
        UI.difficulty(easy ? null : tr('On Easy you have more time and more hearts.')),
        h('div.row', UI.button(tr('Menu'), toMenu, { id: 'menu' }), UI.button(tr('Try again'), () => Flow.again(), { main: true, def: true, id: 'again' }))));
    }
  };
})();
