'use strict';

// ============================================================
// Aeropilot — after a flight: the mission done (stars fly in one by
// one, the goals met and not yet met, the coins, the next mission as
// the main button), the mission failed (a kind word and a quick new
// try), the end of an endless run.
// ============================================================

(() => {
  let timers = [];
  const stopTimers = () => { timers.forEach(clearTimeout); timers = []; };
  const after = (ms, fn) => timers.push(setTimeout(fn, ms));
  const toMap = () => Flow.menu('missions');
  const toMenu = () => Flow.menu();

  Screens.result = {
    lang: true, back: toMenu, leave: stopTimers,
    draw({ mission, stars, goals, coins, played }) {
      const i = MISSIONS.indexOf(mission), next = MISSIONS[i + 1], end = Array.isArray(mission.end) ? mission.end : null;
      const li = (met, text) => h('li' + (met ? '.met' : ''), pic(Art.star()), h('span', text, met ? null : h('em', ' — ' + tr('not yet'))));
      return h('div', h('div.paper.wide',
        h('div.head', h('h2', next ? tr('{mission}: done!', { mission: tr(mission.title) }) : tr('The whole story is flown!')), h('span.langSlot')),
        h('div.cols',
          h('div', h('div.stars.big' + (played ? '.still' : ''), [0, 1, 2].map((n) => pic(Art.star(), n < stars ? 'on n' + n : ''))),
            h('ul.goals', li(true, tr('Finish the mission')), goals.map((g) => li(g.met, Words.goal(g.goal)))),
            G.cheated ? h('p.coins.cheat', tr('Cheated: nothing is saved')) : h('p.coins', pic(Art.coin()), h('b', '+' + coins))),
          // the last mission closes the story with a picture
          h('div', next ? null : pic(Art.ending(), 'ending'), end ? UI.speech(end[0], tr(end[1])) : null, next ? UI.difficulty() : h('p.waves', tr('Everybody waves. And up there somebody waves back.')), next ? UI.nextBuy() : null)),
        h('div.row', UI.button(tr('Map'), toMap, { id: 'map' }), UI.button(tr('Fly it again'), () => Flow.again(), { id: 'again' }),
          !next && Flow.has('endless') ? UI.button(tr('Endless mail'), () => Flow.other('endless'), { main: true, def: true, id: 'endless' }) : null,
          next ? UI.button(tr('Next: {mission}', { mission: tr(next.title) }), () => Flow.mission(next.id, { cheat: G.cheated }), { main: true, def: true, id: 'next' }) : null)));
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

  // record: this run is the new best
  Screens.endless = {
    lang: true, back: toMenu,
    draw({ score, record, best, legs, coins }) {
      return h('div', h('div.paper.narrow',
        h('div.head', h('h2', record ? tr('A new record!') : tr('The mail day is over')), h('span.langSlot')),
        h('p.score', String(Math.round(score || 0))),
        h('p', Words.plural(legs || 0, '{n} letter delivered', '{n} letters delivered'), !record && best ? ' · ' + tr('record {n}', { n: Math.round(best) }) : '', coins ? [' · ', pic(Art.coin()), h('b', ' +' + coins)] : null),
        UI.difficulty(),
        UI.nextBuy(),
        h('div.row', UI.button(tr('Menu'), toMenu, { id: 'menu' }), UI.button(tr('Fly again'), () => Flow.again(), { main: true, def: true, id: 'again' }))));
    }
  };
})();
