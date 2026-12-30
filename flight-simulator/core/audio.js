'use strict';

// ============================================================
// Aeropilot — the sound engine: everything is synthesised, there
// are no sound files. One master gain (the Sound switch), a bus for
// the effects and one for the music; the engine and the wind as
// running voices; calm generative music with a mood. What is heard
// when is decided in ui/sounds.js.
// ============================================================

const Snd = (() => {
  let ac = null, master = null, fx = null, music = null, noiseBuf = null;
  let engine = null, asleep = false;
  let mood = null, nextBar = 0, bar = 0;

  const VOLUME = 0.8, FX = 0.9, MUSIC = 0.3;

  // makes everything, still silent. Opening the sound device can stop the page for half a second, so game.js does it behind
  // the title and not at the first key
  function prepare() {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      ac = new C();
      master = ac.createGain();
      master.gain.value = Settings.is('sound') ? VOLUME : 0;
      const squeeze = ac.createDynamicsCompressor();       // many sounds at once stay one volume
      squeeze.threshold.value = -16; squeeze.ratio.value = 5;
      master.connect(squeeze); squeeze.connect(ac.destination);
      fx = ac.createGain(); fx.gain.value = FX; fx.connect(master);
      music = ac.createGain(); music.gain.value = MUSIC; music.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
  }
  // from a tap or a key press: browsers keep a page silent before it
  function unlock() {
    prepare();
    if (ac && ac.state === 'suspended' && !asleep) ac.resume().catch(() => {});
  }
  const ready = () => ac && ac.state === 'running' && Settings.is('sound');

  GameEvents.on('setting', ({ name, value }) => {
    if (name !== 'sound' || !ac) return;
    master.gain.cancelScheduledValues(ac.currentTime);
    master.gain.setTargetAtTime(value === 'on' ? VOLUME : 0, ac.currentTime, 0.02);
    nextBar = 0;
  });

  // the page is hidden: nothing sounds and nothing runs
  function sleep(on) {
    asleep = on;
    if (!ac) return;
    if (on) ac.suspend().catch(() => {}); else ac.resume().catch(() => {});
    nextBar = 0;
  }

  // ---------- one sound ----------
  // a tone: f from → to in Hz, t length in s, v volume, type, at: seconds from now, a: attack, bus
  function tone(o) {
    if (!ready()) return;
    const at = (o.when || ac.currentTime) + (o.at || 0), t = o.t || 0.2, a = Math.min(o.a || 0.005, t / 2);
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, at);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, at + t);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(o.v || 0.2, at + a);
    g.gain.exponentialRampToValueAtTime(0.0001, at + t);
    osc.connect(g);
    let last = g;
    if (o.low) { last = ac.createBiquadFilter(); last.type = 'lowpass'; last.frequency.value = o.low; g.connect(last); }
    last.connect(o.bus === 'music' ? music : fx);
    osc.start(at); osc.stop(at + t + 0.05);
  }
  // a noise through a filter: type, f from → to, q
  function noise(o) {
    if (!ready()) return;
    const at = ac.currentTime + (o.at || 0), t = o.t || 0.2;
    const src = ac.createBufferSource(), flt = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuf; src.loop = true;
    flt.type = o.type || 'bandpass'; flt.Q.value = o.q || 0.8;
    flt.frequency.setValueAtTime(o.f, at);
    if (o.to) flt.frequency.exponentialRampToValueAtTime(o.to, at + t);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(o.v || 0.2, at + Math.min(o.a || 0.004, t / 2));
    g.gain.exponentialRampToValueAtTime(0.0001, at + t);
    src.connect(flt); flt.connect(g); g.connect(fx);
    src.start(at, Math.random()); src.stop(at + t + 0.05);
  }

  // ---------- the engine and the wind ----------
  function buildEngine() {
    const g = ac.createGain(), low = ac.createBiquadFilter(), beat = ac.createOscillator(), beatG = ac.createGain(), prop = ac.createGain();
    low.type = 'lowpass'; low.frequency.value = 400;
    const a = ac.createOscillator(), b = ac.createOscillator();
    a.type = 'sawtooth'; b.type = 'triangle';
    a.connect(low); b.connect(low); low.connect(prop); prop.connect(g); g.connect(fx);
    prop.gain.value = 0.75; beat.frequency.value = 18; beatG.gain.value = 0.25;      // the blades beat the air
    beat.connect(beatG); beatG.connect(prop.gain);
    g.gain.value = 0;
    const w = ac.createBufferSource(), wf = ac.createBiquadFilter(), wg = ac.createGain();
    w.buffer = noiseBuf; w.loop = true; wf.type = 'bandpass'; wf.Q.value = 0.5; wf.frequency.value = 500; wg.gain.value = 0;
    w.connect(wf); wf.connect(wg); wg.connect(fx);
    for (const o of [a, b, beat, w]) o.start();
    engine = { g, low, a, b, beat, wf, wg };
  }
  // power 0–1 of the engine, wind 0–1; both 0: silent
  function flight(power, wind, boosting) {
    if (!ac || asleep) return;
    if (!engine) { if (!power && !wind) return; buildEngine(); }
    const t = ac.currentTime, to = (p, v, k) => p.setTargetAtTime(v, t, k || 0.12), f = 46 + 62 * power + (boosting ? 14 : 0);
    to(engine.g.gain, power ? 0.05 + 0.035 * power + (boosting ? 0.025 : 0) : 0);
    to(engine.a.frequency, f); to(engine.b.frequency, f * 1.504);
    to(engine.low.frequency, 260 + 500 * power + (boosting ? 700 : 0));
    to(engine.beat.frequency, 12 + 16 * power);
    to(engine.wg.gain, 0.09 * wind * wind); to(engine.wf.frequency, 350 + 900 * wind);
  }

  // ---------- the music ----------
  // Chords of MIDI notes, a bar each; a slow pad, a soft bass and a few plucked notes picked anew each time.
  const MOODS = {
    menu: { bar: 3.2, chords: [[55, 62, 66, 71], [52, 59, 64, 67], [48, 55, 64, 67], [50, 57, 62, 66]], pluck: 0.7, steps: 6, wave: 'triangle' },
    day: { bar: 2.6, chords: [[48, 55, 64, 67], [53, 60, 65, 69], [57, 60, 64, 72], [55, 59, 62, 67]], pluck: 0.55, steps: 8, wave: 'triangle' },
    night: { bar: 4.2, chords: [[45, 52, 60, 64], [41, 48, 57, 60], [50, 57, 60, 65], [40, 47, 56, 59]], pluck: 0.3, steps: 8, wave: 'sine' },
    danger: { bar: 1.9, chords: [[38, 45, 53, 57], [38, 45, 53, 57], [46, 53, 58, 62], [45, 49, 52, 57]], pluck: 0.5, steps: 8, wave: 'square', pulse: true }
  };
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);

  function setMood(m) {
    if (mood === m) return;
    mood = m; bar = 0; nextBar = 0;
  }
  function playBar(at) {
    const m = MOODS[mood], c = m.chords[bar % m.chords.length], len = m.bar;
    for (const n of c.slice(1)) tone({ bus: 'music', when: at, f: hz(n), t: len * 1.25, a: len * 0.35, v: 0.085, type: 'triangle', low: 900 });
    if (m.pulse) for (let i = 0; i < 4; i++) tone({ bus: 'music', when: at, at: i * len / 4, f: hz(c[0]), t: 0.24, v: i ? 0.2 : 0.28, type: 'triangle' });
    else tone({ bus: 'music', when: at, f: hz(c[0]), t: len * 0.9, a: 0.03, v: 0.22, type: 'sine' });
    // every second bar breathes
    const chance = bar % 4 === 3 ? m.pluck * 0.4 : m.pluck;
    for (let i = 0; i < m.steps; i++) if (Math.random() < chance) {
      const n = c[1 + Math.floor(Math.random() * 3)] + (Math.random() < 0.6 ? 12 : 24);
      tone({ bus: 'music', when: at, at: i * len / m.steps, f: hz(n), t: 0.9, v: m.wave === 'square' ? 0.035 : 0.11, type: m.wave, low: 2600 });
    }
    bar++;
  }
  // once a frame: writes the next bar just before it is due
  function update() {
    if (!ready() || !mood) return;
    if (nextBar < ac.currentTime - 0.5) nextBar = ac.currentTime + 0.1;
    if (nextBar - ac.currentTime < 0.4) { playBar(nextBar); nextBar += MOODS[mood].bar; }
  }
  // the music steps back for a moment (a fanfare)
  function duck(s) {
    if (!ready()) return;
    music.gain.cancelScheduledValues(ac.currentTime);
    music.gain.setTargetAtTime(MUSIC * 0.2, ac.currentTime, 0.1);
    music.gain.setTargetAtTime(MUSIC, ac.currentTime + s, 0.6);
  }

  return { prepare, unlock, sleep, tone, noise, flight, setMood, update, duck, state: () => (ac ? ac.state : 'none') };
})();
