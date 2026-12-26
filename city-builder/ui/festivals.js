'use strict';

// City Builder — what the player sees of the festivals (sim/festival.js): the block on the hall's card (ui/info.js draws it),
// the line of the People card that tells of them, the banners at the beginning and the end. One tap on the hall's card holds
// a festival; no key does, and nothing of it opens by itself. game.js fills onHeld.

const Festivals = (() => {
  const shut = () => festivalStop(FESTIVALS[0]) === 'hall';
  // the block of the hall's card: what goes on, or how long the city rests, over one button for each festival
  function block() {
    const now = festivalNow(), stops = FESTIVALS.map(festivalStop), wait = festivalNext() - city.month;
    if (shut()) return '';
    const k = now && festivalKind(now.kind);
    const head = now ? k.icon + ' ' + tr('{name}: months left {n}', { name: tr(k.name), n: festivalEnd() - city.month }) : tr('Festivals');
    // what a button cannot say by itself: the first of these that is so
    const locked = FESTIVALS.find((f, i) => stops[i] === 'place');
    const line = now ? (festivalDraw() ? tr('Newcomers more a month: {n}.', { n: festivalDraw() }) : tr('Its place does not work: nobody comes.'))
      : wait > 0 ? tr('The city rests. Months until the next festival: {n}.', { n: wait })
      : stops.includes('flood') ? tr('Not during a flood.')
      : locked ? '🔒 ' + tr(locked.needs)
      : tr('It lasts {n} months, then the city rests for {m}.', { n: FEST_MONTHS, m: FEST_REST });
    return '<div class="fest"><b>' + head + '</b>' + (now ? '' : '<div class="deeds">' + FESTIVALS.map((f, i) => one(f, stops[i])).join('') + '</div>') + '<p>' + line + '</p></div>';
  }
  function one(f, stop) {
    const cost = festivalPrice(f), figure = stop === 'money' ? tr('{cost} more needed', { cost: money(cost - Math.max(0, city.money)) }) : (stop === 'place' ? '🔒 ' : '') + money(cost);
    return '<button class="btn deed secondary" data-act="fest:' + f.id + '" tabindex="-1"' + (stop ? ' disabled' : '') + '><i>' + f.icon + ' <em>👥 +' + f.draw + '</em></i><b>' + tr(f.name) + '</b><span>' + figure + '</span></button>';
  }

  // on a low screen the block has the card for itself: this button among the hall's deeds opens it (.fests in styles.css)
  function opener() {
    const now = festivalNow(), wait = festivalNext() - city.month, k = now && festivalKind(now.kind);
    return '<button class="btn deed secondary festBtn" data-act="fests" tabindex="-1"><b>' + tr('Festivals') + '</b><span>' + (now ? k.icon + ' 👥 +' + festivalDraw() : wait > 0 ? tr('In {n} months', { n: wait }) : FESTIVALS.map((q) => q.icon).join(' ')) + '</span></button>';
  }

  // the People card: there are homes for more people than come, and the hall could hold one today
  function hint() {
    const k = festivalReady();
    if (!k || freeHomes().open < 2 * city.stats.draw) return '';
    return '<div class="full"><span>' + k.icon + ' ' + tr('A festival brings more people: {name} +{n} a month.', { name: tr(k.name), n: k.draw }) + '</span><button class="btn secondary" data-act="hall">' + tr('Show it') + ': ' + tr(def(standing('hall')).name) + '</button></div>';
  }

  GameEvents.on('festival', (e) => { Hud.showBanner(e.kind.icon + ' ' + tr(e.kind.begins)); Festivals.onHeld(e.b); });
  // the city says how it was: hearts over the homes nearest to the place
  GameEvents.on('festivalOver', (e) => {
    Hud.showBanner(e.gone ? tr('The festival is over: its place is gone.') : e.kind.icon + ' ' + tr(e.kind.over) + ' ' + tr('New residents: {n}.', { n: e.came }));
    if (e.b && e.came) Renderer.cheer(city.buildings.filter((h) => h.type === 'house' && h.residents).sort((p, q) => Math.hypot(p.x - e.b.x, p.y - e.b.y) - Math.hypot(q.x - e.b.x, q.y - e.b.y)));
  });

  return { block, opener, hint, onHeld: () => {} };
})();
