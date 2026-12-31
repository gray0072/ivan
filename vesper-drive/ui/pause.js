'use strict';

// Vesper Drive — the pause: Continue first, then the settings and the way out, with the controls of the device in the player's hands.

(() => {
  const k = (t) => '<kbd>' + t + '</kbd>';
  // the controls, one table per device; each row: what to press, what it does
  const TABLES = {
    keys: () => [
      [k('W A S D') + ' ' + k('← ↑ ↓ →'), tr('Drive')], [k(tr('Space')), tr('Handbrake')], [k('Shift'), tr('Nitro')], [k('E') + ' ' + k('Q'), tr('Gear up, down')],
      [k('Enter'), tr('Go in, take part')], [k('R'), tr('Rewind')], [k('C'), tr('Camera')], [k('M'), tr('Map')], [k('H'), tr('Horn')], [k('B') + ' ' + k('N'), tr('Radio: station, song')], [k('L'), tr('Lamps: call a rival beside you')]
    ],
    pad: () => [
      [k('RT') + ' ' + k('LT'), tr('Gas, brake')], [k(tr('Left stick')), tr('Steering')], [k('A'), tr('Nitro')], [k('B'), tr('Handbrake')], [k('X'), tr('Go in, take part')],
      [k('RB') + ' ' + k('LB'), tr('Gear up, down')], [k('↑'), tr('Rewind')], [k('Y'), tr('Camera')], [k('Back'), tr('Map')], [k('RS'), tr('Lamps: call a rival beside you')]
    ],
    touch: () => [
      [tr('Left half'), tr('Put a thumb down and slide: steering')], [tr('Right half'), Save.data.autoGas ? tr('Hold: nitro. The gas is automatic') : tr('Hold: gas')],
      [Glyph.svg('brake', 20), tr('Brake, reverse')], [Glyph.svg('hand', 20), tr('Handbrake: hold it in a bend to slide')], [Glyph.svg('rewind', 20), tr('Rewind')], [Glyph.svg('map', 20), tr('The small map opens the big one')]
    ]
  };
  const NAMES = () => ({ keys: tr('Keyboard'), pad: tr('Gamepad'), touch: tr('Touch') });

  UI.controls = () => {
    const d = Input.device;
    return '<div class="controls"><h3>' + (d === 'touch' ? '' : Glyph.svg(d, 20)) + tr('Controls') + ' · ' + NAMES()[d] + '</h3><dl>' + TABLES[d]().map(([a, b]) => '<dt>' + a + '</dt><dd>' + b + '</dd>').join('') + '</dl></div>';
  };

  UI.define('pause', {
    html: () => '<div class="panel pausePanel"><div class="col"><h2>' + Glyph.pennant(3, 18) + tr('Pause') + '</h2><div class="stack">' +
      UI.btn('go', tr('Continue'), { cls: 'go big', def: true, glyph: 'play' }) + (Flow.canRestart() ? UI.btn('again', tr('Start the race again'), { glyph: 'rewind' }) + UI.btn('leaveRace', tr('Leave the race'), { glyph: 'back' }) : '') + (Trips.job ? UI.btn('leaveJob', tr('Give up the job'), { glyph: 'back' }) : '') +
      UI.btn('photo', tr('Take a photo'), { glyph: 'camera' }) + UI.btn('settings', tr('Settings'), { glyph: 'gear' }) + UI.btn('title', tr('To the title screen'), { glyph: 'door' }) + '</div>' + UI.difficulty() + '</div><div class="col wide">' + UI.controls() + '</div></div>',
    acts: {
      go: () => Flow.resume(), photo: () => Flow.photo(), settings: () => Flow.settings(), title: () => Flow.toTitle(),
      again: () => Flow.restartRace(), leaveRace: () => Flow.leaveRace(), leaveJob: () => Flow.leaveJob()
    },
    key(e) { if (e.code === 'KeyP') { Flow.resume(); return true; } return false; },
    back: () => Flow.resume()
  });
})();
