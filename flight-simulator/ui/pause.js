'use strict';

// ============================================================
// Aeropilot — the pause: go on, start again, home; the level, the
// sound, the view, how to steer, and the controls of this device.
// ============================================================

Screens.pause = {
  back() { Flow.resume(); },
  // keys or places of the thumb, and what they do
  controls() {
    const touch = Input.touch, guns = !G.noGuns;
    // the action only in a mission that has one
    const acts = !!G.mission && G.kind === 'story' && G.mission.steps.some((s) => ['drop', 'fires', 'search'].includes(s.type));
    const rows = touch
      ? [[tr('Left thumb'), tr('steer')], guns && [tr('Hold on the right'), tr('fire')], [tr('Arrow button'), tr('boost')], acts && [tr('Round button'), tr('drop, pour')]]
      : [['← →  A D', tr('turn')], ['↑ ↓  W S', Settings.is('invert') ? tr('descend, climb') : tr('climb, descend')], guns && [tr('Space'), tr('fire')], ['Shift', tr('boost')], acts && ['E', tr('drop, pour')], ['C', tr('view')], ['Esc', tr('pause')]];
    return h('dl', rows.filter(Boolean).map(([k, v]) => h('div', h('dt', k), h('dd', v))));
  },
  draw() {
    const flip = (name) => { Settings.toggle(name); UI.redraw(); };
    const toggle = (name, text) => h('button.chip', { 'data-id': name, 'aria-pressed': String(Settings.is(name)), onclick: () => { Sounds.ui.tap(); flip(name); } }, text + ': ' + (Settings.is(name) ? tr('On') : tr('Off')));
    const tilt = async () => {
      const on = !Settings.is('tilt');
      if (await Input.setTilt(on)) Settings.set('tilt', on ? 'on' : 'off'); else Settings.set('tilt', 'off');
      UI.redraw();
    };
    return h('div', h('div.paper.wide',
      h('h2', tr('Pause')),
      h('div.cols',
        h('div.stack',
          UI.button(tr('Fly on'), () => Flow.resume(), { main: true, def: true, id: 'resume' }),
          UI.button(tr('Start again'), () => Flow.again(), { id: 'again' }),
          UI.button(tr('Menu'), () => Flow.leave(), { id: 'menu' }),
          // who reads slowly finds the last words here
          Radio.heard.map((l) => h('p.heard', h('b', Words.who(l.who) + ': '), l.text))),
        h('div', UI.difficulty(G.kind === 'endless' ? tr('Counts from the next start') : null), h('div.chips',
          UI.sound(),
          h('button.chip', { 'data-id': 'view', onclick: () => { Sounds.ui.tap(); flip('view'); } }, Settings.get('view') === 'cockpit' ? tr('View: cockpit') : tr('View: from behind')),
          toggle('invert', tr('Up and down swapped')),
          Input.touch ? h('button.chip', { 'data-id': 'tilt', 'aria-pressed': String(Settings.is('tilt')), onclick: tilt }, tr('Steer by tilting') + ': ' + (Settings.is('tilt') ? tr('On') : tr('Off'))) : null),
          this.controls()))));
  }
};
