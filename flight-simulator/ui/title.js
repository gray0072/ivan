'use strict';

// ============================================================
// Aeropilot — the title over the living scene: the name, one big
// button that starts the next mission, the other modes, the level.
// A new pilot sees only what he can use: the workshop comes with
// the first coins.
// ============================================================

Screens.title = {
  lang: true,
  // something new there today, something to find
  today() { return !Progress.stars() ? null : Daily.has(Daily.today()) ? tr('stamps: {n}', { n: Daily.stamps().length }) : tr('a new stamp today!'); },
  feathers() { const n = Progress.data.feathers.length; return n && typeof FEATHERS !== 'undefined' ? tr('{n} of {of} feathers', { n, of: FEATHERS.length }) : null; },
  draw() {
    const m = Progress.nextMission(), i = MISSIONS.indexOf(m), done = Progress.storyDone(), fresh = !Progress.stars();
    const row = [];
    row.push(UI.button(tr('Missions'), () => UI.open('missions'), { id: 'missions' }));
    if (Flow.has('endless')) row.push(UI.button(tr('Mail room'), () => UI.open('mail'), { id: 'endless', sub: this.today() }));
    if (Flow.has('free')) row.push(UI.button(tr('Free flight'), () => Flow.other('free'), { id: 'free', sub: this.feathers() }));
    if (!fresh || Progress.data.coins) row.push(UI.button(tr('Workshop'), () => UI.open('workshop'), { id: 'workshop' }));
    return h('div',
      h('div.corner', fresh ? null : h('span.count', pic(Art.star(), 'on'), h('b', Progress.stars() + ' / ' + MISSIONS.length * 3)), fresh ? null : UI.purse(), UI.sound()),
      h('div.menu',
        h('div.logo', h('h1', tr('Aeropilot')), h('span.stripe'), h('p', tr('The Seagull Post, Wind Islands'))),
        UI.button(done ? tr('Fly again: {mission}', { mission: tr(m.title) }) : tr('Fly: {mission}', { mission: tr(m.title) }), () => (i && !done ? UI.open('missions', { at: i }) : Flow.mission(m.id)),
          { main: true, def: true, id: 'fly', pic: Art.plane(...Screens.workshop.colours()), sub: tr('Mission {n} of {of}', { n: i + 1, of: MISSIONS.length }) }),
        h('div.row', row),
        UI.difficulty()),
      fresh ? null : UI.nextBuy());
  }
};
