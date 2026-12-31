'use strict';

// Vesper Drive — the settings, from the title and from the pause; every change applies at once and is remembered.

(() => {
  const row = (name, control, note) => '<div class="set"><div class="name"><b>' + name + '</b>' + (note ? '<small>' + note + '</small>' : '') + '</div><div class="ctl">' + control + '</div></div>';
  const onOff = (act, on, label) => UI.seg(act, [['on', tr('On')], ['off', tr('Off')]], on ? 'on' : 'off', label);
  const QN = () => ({ auto: tr('Auto'), low: tr('Low'), medium: tr('Middle'), high: tr('High') });

  UI.define('settings', {
    html: () => {
      const d = Save.data, q = QN();
      return '<div class="panel setPanel"><div class="bar">' + UI.btn('close', '', { glyph: 'back', title: tr('Back'), def: true }) + '<h2>' + tr('Settings') + '</h2><span class="grow"></span>' + I18N.picker() + '</div><div class="scroll">' +
        row(tr('Difficulty'), UI.difficulty(), UI.DIFF_NOTES()[d.difficulty]) +
        row(tr('Sound'), onOff('soundTo', d.sound === 'on', tr('Sound'))) + row(tr('Music'), onOff('musicTo', d.music === 'on', tr('Music'))) +
        row(tr('Radio'), RadioUI.control(), RadioUI.note()) +
        row(tr('Picture quality'), UI.seg('quality', QUALITIES.map((k) => [k, q[k]]), d.quality, tr('Picture quality')), tr('Auto follows the speed of the device')) +
        row(tr('Gears'), UI.seg('gears', [['auto', tr('Automatic')], ['manual', tr('Manual')]], d.manual ? 'manual' : 'auto', tr('Gears')), d.manual ? (isCoarsePointer ? tr('Two buttons on the right change the gears') : tr('E and Q on the keyboard, RB and LB on a gamepad')) : '') +
        row(tr('City score'), onOff('scoreTo', d.score, tr('City score')), tr('Points for near misses, slides and jumps while you drive about')) +
        row(tr('Hints'), onOff('hintsTo', d.hints, tr('Hints')), tr('Each hint comes once, when it can help')) +
        (Input.device === 'touch' || isCoarsePointer ? row(tr('Automatic gas'), onOff('autoGas', d.autoGas, tr('Automatic gas')), d.autoGas ? tr('The car pulls by itself, the right half is nitro') : tr('The right half is gas, nitro has its own button')) : '') +
        '</div></div>';
    },
    acts: {
      soundTo(v) { Audio.set(v === 'on'); UI.refresh(true); },
      musicTo(v) { Audio.setMusic(v === 'on'); UI.refresh(true); },
      radioTo(v) { if (Save.data.music !== 'on') Audio.setMusic(true); Tuner.set(v); UI.refresh(true); },
      songNext() { RadioUI.next(); UI.refresh(true); },
      quality(v) { Save.data.quality = v; Save.write(); Flow.qualityChanged(); UI.refresh(true); },
      gears(v) { Save.data.manual = v === 'manual'; Save.write(); UI.refresh(true); },
      scoreTo(v) { Save.data.score = v === 'on'; Save.write(); UI.refresh(true); },
      hintsTo(v) { Save.data.hints = v === 'on'; Save.write(); UI.refresh(true); },
      autoGas(v) { Save.data.autoGas = v === 'on'; Save.write(); UI.refresh(true); }
    },
    back: () => Flow.settingsDone()
  });
})();
