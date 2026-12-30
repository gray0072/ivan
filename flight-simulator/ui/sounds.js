'use strict';

// ============================================================
// Aeropilot — which event of the flight makes which sound
// (core/audio.js makes them). Sounds.update(dt) once a frame: the
// engine, the wind, the music's mood, the search's beep.
// ============================================================

const Sounds = (() => {
  const { tone, noise } = Snd;
  // C major without the notes that can clash: whatever comes next, it sounds right
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33];
  const note = (i, base) => (base || 523.25) * Math.pow(2, SCALE[Math.min(i, SCALE.length - 1)] / 12);
  const chord = (list, v, step, type) => list.forEach((f, i) => tone({ f, t: 0.5, v, at: i * step, type: type || 'triangle' }));

  let beepT = 0, shotT = 0;

  const ui = {
    tap() { tone({ f: 660, to: 880, t: 0.07, v: 0.09, type: 'triangle' }); },
    star(i) { tone({ f: note(i * 2 + 2), t: 0.5, v: 0.22, type: 'triangle' }); tone({ f: note(i * 2 + 2) * 2, t: 0.7, v: 0.1, at: 0.03 }); noise({ f: 6000, t: 0.15, v: 0.04, type: 'highpass' }); },
    coin(i) { tone({ f: 1175 * (1 + (i || 0) * 0.02), t: 0.06, v: 0.07, type: 'square' }); tone({ f: 1568, t: 0.16, v: 0.07, at: 0.05, type: 'square' }); },
    buy() { chord([523, 659, 784, 1047], 0.14, 0.06); noise({ f: 900, to: 2600, t: 0.18, v: 0.08 }); },
    no() { tone({ f: 220, to: 170, t: 0.18, v: 0.12, type: 'triangle' }); }
  };

  // a voice on the radio: a click and a few hummed syllables in the speaker's pitch
  const VOICE = { marta: [330, 'triangle', 3], bolt: [196, 'sawtooth', 4], baron: [123, 'square', 3], kid: [523, 'triangle', 4] };
  function radio(who) {
    const [f, type, n] = VOICE[who] || VOICE.marta;
    noise({ f: 2200, t: 0.07, v: 0.11, q: 2 });
    for (let i = 0; i < n; i++) {
      const k = f * (0.88 + Math.random() * 0.34);
      tone({ f: k, to: k * (Math.random() < 0.5 ? 1.12 : 0.9), t: 0.1, at: 0.1 + i * 0.11, v: type === 'triangle' ? 0.1 : 0.045, type, low: 1400 });
    }
  }

  const on = (name, fn) => GameEvents.on(name, fn);
  on('shot', () => {
    // at most a click for every other shot: the guns fire eight times a second
    if ((shotT = 1 - shotT)) return;
    noise({ f: 1500, to: 500, t: 0.06, v: 0.1, q: 0.6 }); tone({ f: 240, to: 90, t: 0.06, v: 0.07, type: 'square' });
  });
  on('hit', () => tone({ f: 700, to: 500, t: 0.05, v: 0.08, type: 'square' }));
  on('pop', ({ target, combo }) => {
    const n = (combo || 1) - 1, big = target && target.r > 14;
    noise({ f: 900, to: 3000, t: 0.09, v: 0.22, q: 0.5 });
    tone({ f: note(n + 2) * (big ? 0.5 : 1), t: 0.22, v: 0.2, type: 'triangle' });
    tone({ f: note(n + 2) * 0.5, to: note(n + 2) * 1.5, t: 0.09, v: 0.16 });
    if (target && target.kind === 'gold') chord([1047, 1319, 1568, 2093], 0.1, 0.05);
  });
  on('ring', ({ n, center }) => {
    const f = note((n || 1) + 1, 392);
    tone({ f, t: 0.5, v: 0.2, type: 'triangle' }); tone({ f: f * 1.5, t: 0.6, v: 0.11, at: 0.07 });
    if (center) tone({ f: f * 2, t: 0.6, v: 0.1, at: 0.14 });
  });
  on('ringMiss', () => tone({ f: 330, to: 220, t: 0.25, v: 0.1, type: 'triangle' }));
  on('lock', () => tone({ f: 1320, t: 0.035, v: 0.045, type: 'square' }));
  on('damage', ({ by }) => {
    tone({ f: 150, to: 45, t: 0.3, v: 0.4 }); noise({ f: 500, to: 120, t: 0.28, v: 0.3, type: 'lowpass' });
    if (by === 'sea') splash(0.25);
    if (by === 'lightning') thunder();
  });
  on('crash', ({ water }) => { if (water) splash(0.5); else noise({ f: 900, to: 90, t: 0.8, v: 0.4, type: 'lowpass' }); tone({ f: 392, to: 98, t: 0.9, v: 0.14, type: 'triangle' }); });
  on('respawn', () => chord([392, 523, 659], 0.13, 0.09));
  on('takeoff', () => { noise({ f: 200, to: 900, t: 1.6, v: 0.1, a: 0.6 }); });
  on('touchdown', ({ grade }) => {
    for (const at of [0, 0.13]) { noise({ f: 2400, to: 1300, t: 0.13, v: grade === 'bumpy' ? 0.26 : 0.15, q: 3, at }); }
    if (grade === 'bumpy') tone({ f: 100, to: 50, t: 0.2, v: 0.35 });
    if (grade === 'perfect') { Snd.duck(1.6); chord([523, 659, 784, 1047, 1319], 0.17, 0.09); }
    else chord([523, 659, 784], 0.13, 0.1);
  });
  on('stepDone', () => chord([659, 880], 0.12, 0.08));
  on('drop', () => { tone({ f: 620, to: 240, t: 0.4, v: 0.11 }); noise({ f: 700, t: 0.08, v: 0.12 }); });
  on('dropHit', ({ grade }) => chord(grade === 'bull' ? [523, 784, 1047, 1568] : [523, 784], 0.16, 0.07));
  on('dropMiss', () => tone({ f: 260, to: 160, t: 0.25, v: 0.13, type: 'triangle' }));
  on('dropLand', ({ water }) => { if (water) splash(0.12); });
  on('scoop', () => noise({ f: 1600, to: 700, t: 0.3, v: 0.13 }));
  on('scoopFull', () => chord([523, 659, 1047], 0.13, 0.08));
  on('fireOut', () => { noise({ f: 5000, to: 900, t: 0.7, v: 0.2, type: 'highpass' }); chord([523, 784], 0.13, 0.08); });
  on('bagCatch', () => chord([659, 784, 1047], 0.15, 0.06));
  on('bagLost', () => splash(0.1));
  on('prize', () => chord([784, 988, 1319], 0.12, 0.06));
  on('group', () => chord([523, 659, 784, 1047], 0.13, 0.05));
  on('raceCount', () => tone({ f: 440, t: 0.25, v: 0.2, type: 'triangle' }));
  on('raceGo', () => tone({ f: 880, t: 0.6, v: 0.24, type: 'triangle' }));
  on('coin', () => ui.coin());
  on('feather', () => { Snd.duck(1.4); chord([784, 988, 1175, 1568, 1976], 0.13, 0.08); });
  on('enemyShot', () => tone({ f: 300, to: 110, t: 0.16, v: 0.09, type: 'triangle' }));
  on('bolt', ({ near }) => thunder(near === undefined ? 1 : 0.35 + near * 0.65));
  on('boltWarn', ({ near }) => { for (const at of [0, 0.12, 0.24]) tone({ f: 1900, to: 2600, t: 0.06, v: 0.035 + 0.05 * (near || 0), at, type: 'square' }); });
  on('gust', () => noise({ f: 300, to: 1100, t: 1.5, a: 0.6, v: 0.28, q: 0.6 }));
  on('alarm', () => { for (const at of [0, 0.32, 0.64]) tone({ f: 420, to: 760, t: 0.3, v: 0.12, at, type: 'square', low: 1800 }); });
  on('alarmOver', () => chord([392, 523], 0.11, 0.1));
  on('enemyWave', () => { for (const at of [0, 0.18]) tone({ f: 233, t: 0.16, v: 0.14, at, type: 'sawtooth', low: 900 }); });
  on('friendHit', () => { tone({ f: 260, to: 130, t: 0.3, v: 0.2, type: 'triangle' }); noise({ f: 700, t: 0.12, v: 0.15 }); });
  on('cheer', () => { for (let i = 0; i < 7; i++) { const f = 620 + Math.random() * 500; tone({ f, to: f * 1.35, t: 0.28, v: 0.045, at: i * 0.05, type: 'triangle' }); } });
  on('boatFound', () => chord([523, 659], 0.13, 0.1));
  on('boatSaved', () => chord([523, 659, 784, 1047], 0.14, 0.09));
  on('flare', () => tone({ f: 300, to: 1500, t: 0.9, v: 0.07 }));
  on('nearMiss', () => noise({ f: 2600, to: 400, t: 0.4, v: 0.2, q: 1.5 }));
  on('rockLaunch', () => tone({ f: 80, to: 40, t: 0.6, v: 0.25 }));
  on('rockSplash', () => splash(0.14));
  on('bossPart', () => { tone({ f: 120, to: 40, t: 0.7, v: 0.4 }); noise({ f: 900, to: 100, t: 0.8, v: 0.35, type: 'lowpass' }); chord([523, 784, 1047], 0.13, 0.08); });
  on('bossPhase', () => { Snd.duck(1.6); chord([147, 175, 220], 0.2, 0.16, 'sawtooth'); });
  on('hook', () => { tone({ f: 1400, t: 0.08, v: 0.16, type: 'square' }); chord([523, 784], 0.14, 0.09); });
  on('racePlace', ({ place }) => { if (place === 1) chord([659, 880, 1047], 0.13, 0.06); else tone({ f: 392, to: 294, t: 0.25, v: 0.12, type: 'triangle' }); });
  on('fireNew', () => tone({ f: 311, to: 233, t: 0.4, v: 0.13, type: 'triangle' }));
  on('bagFall', () => tone({ f: 1100, to: 600, t: 0.5, v: 0.08 }));
  on('endlessTime', () => chord([1047, 1319], 0.1, 0.05));
  on('missionDone', () => { Snd.duck(3); chord([392, 523, 659, 784], 0.16, 0.13); [523, 659, 784, 1047].forEach((f) => tone({ f, t: 1.3, v: 0.1, at: 0.56, type: 'triangle' })); });
  on('missionFailed', () => { Snd.duck(1.5); chord([392, 349, 294], 0.13, 0.18); });
  on('dayStamp', () => { Snd.duck(1.4); chord([784, 988, 1175, 1568, 1976], 0.13, 0.08); });
  on('endlessDone', () => { Snd.duck(2.5); chord([392, 494, 587, 784, 988], 0.15, 0.12); });

  function splash(v) { noise({ f: 1800, to: 350, t: 0.7, v, q: 0.4 }); noise({ f: 5000, t: 0.25, v: v * 0.4, type: 'highpass' }); }
  function thunder(k) { k = k || 1; noise({ f: 260, to: 50, t: 2.4, v: 0.55 * k, type: 'lowpass' }); noise({ f: 3500, to: 700, t: 0.18, v: 0.16 * k }); noise({ f: 160, to: 45, t: 1.6, v: 0.35 * k, type: 'lowpass', at: 0.5 }); }

  const MOOD = { night: 'night', fog: 'night', evening: 'night', storm: 'danger', ash: 'danger' };

  function update(dt) {
    const play = G.mode === 'play' && P.state !== 'crashed';
    const power = play ? (P.state === 'ground' ? 0.25 : clamp(P.speed / V_BOOST, 0.2, 1)) : 0;
    Snd.flight(power, play ? clamp(P.speed / V_BOOST, 0, 1) : 0, P.boosting);
    const boss = G.step && (G.step.type === 'boss' || G.step.type === 'race');
    Snd.setMood(G.mode === 'play' || G.mode === 'pause' || G.mode === 'choose' ? (boss ? 'danger' : MOOD[G.env] || 'day') : 'menu');
    Snd.update();
    // the search: the nearer, the faster and the higher
    const p = play && G.step ? Mission.progress() : null;
    if (p && p.signal > 0.02) {
      beepT -= dt;
      if (beepT <= 0) { beepT = lerp(1.3, 0.16, p.signal); tone({ f: lerp(520, 1240, p.signal), t: 0.07, v: 0.11, type: 'triangle' }); }
    } else beepT = 0;
  }

  return { ui, radio, update };
})();
