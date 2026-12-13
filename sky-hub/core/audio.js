'use strict';

// Sky Hub — the Web Audio engine and the sound recipes, all synthesized (no audio files; copied from city-builder and
// cut down to session 1's sounds: a click, a build thud, paving, the bulldozer, land bought, a "can't" blip, coins at
// night, an upgrade, a cheat; session 2 adds the ambience below — engines and the terminal hum — a chime, a task's
// ping, an offer's tune; session 3 a chord when a system starts, a sad trombone when one breaks, a strike's whistle,
// the union's knock, a power cut, a chief's bell; session 4 the fanfare of a new rank, a snow plough, the fire
// engine's siren, the owner's chime, thunder). Every sound goes through one master gain set to 0 while the sound is off; the switch
// (skyHub.sound, core/settings.js) is read here before the first sound and applies at once. The context starts on the
// first gesture (ensureAudio). Played only by ui/sounds.js (game events → sounds) and the screens' clicks. Session 5:
// a soft limiter after the master gain (many sounds at once never clip), the switch glides the gain (MUTE_FADE_S, no
// click), the ambience goes quiet at once when the page is hidden (no frames then to fade it), and a fourth bed: the
// baggage belts' rattle. Round 6 · group 2: a system that fails is two soft low notes (Sfx.sysDown, 0.4 s) and one that comes
// back two rising ones (Sfx.sysUp), the trombone is the bankruptcy's; what may play and when is core/notify.js.

let audioCtx = null;
let audioOut = null;
let soundOn = Settings.sound();

function ensureAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { audioCtx = new AC(); } catch (e) { return; }
    audioOut = audioCtx.createGain();
    audioOut.gain.value = soundOn ? MASTER_VOLUME : 0;
    // a gentle limiter: the loud moments (a fanfare over the engines) are held down instead of clipping
    const lim = audioCtx.createDynamicsCompressor();
    lim.threshold.value = -12; lim.knee.value = 8; lim.ratio.value = 4; lim.attack.value = 0.005; lim.release.value = 0.25;
    audioOut.connect(lim).connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended' || audioCtx.state === 'interrupted') audioCtx.resume().catch(() => {});
}
// the page hidden: the one context is paused (the beds run on, silent, for nothing); shown: it wakes (a phone may refuse until the next tap, ensureAudio)
function suspendAudio() { if (audioCtx && audioCtx.state === 'running') audioCtx.suspend().catch(() => {}); }
function wakeAudio() { if (audioCtx && (audioCtx.state === 'suspended' || audioCtx.state === 'interrupted')) audioCtx.resume().catch(() => {}); }
function setSound(on) {
  soundOn = !!on;
  if (audioOut) {
    const g = audioOut.gain, t = audioCtx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.setTargetAtTime(soundOn ? MASTER_VOLUME : 0, t, MUTE_FADE_S / 3);
  }
  Settings.setSound(soundOn);
}

// one oscillator gliding from f0 to f1, with a fast attack and an exponential fade
function tone(f0, f1, dur, type, vol, delay = 0) {
  if (!audioCtx || !soundOn) return;
  const t0 = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(audioOut);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

let noiseBuf = null;
function noiseBuffer() {
  if (!noiseBuf) {
    const sr = audioCtx.sampleRate;
    noiseBuf = audioCtx.createBuffer(1, sr * 2, sr);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}
// a burst of noise through a filter whose frequency glides from f0 to f1
function noise(dur, vol, type, f0, f1, delay = 0, q = 0.8) {
  if (!audioCtx || !soundOn) return;
  const t0 = audioCtx.currentTime + delay;
  const src = audioCtx.createBufferSource();
  src.buffer = noiseBuffer();
  const f = audioCtx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(f0, t0);
  f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(audioOut);
  src.start(t0, Math.random());
  src.stop(t0 + dur + 0.05);
}
function notes(list, type, vol, step, len) {
  list.forEach((f, i) => tone(f, f, len || step * 1.6, type, vol, i * step));
}

const Sfx = {
  click() { tone(1200, 1000, 0.03, 'sine', 0.06); },
  build() { tone(160, 90, 0.18, 'sine', 0.3); noise(0.12, 0.12, 'lowpass', 900, 200); },
  bigBuild() { tone(120, 60, 0.35, 'sine', 0.35); noise(0.3, 0.15, 'lowpass', 700, 150); tone(523, 523, 0.15, 'triangle', 0.06, 0.12); tone(784, 784, 0.25, 'triangle', 0.06, 0.2); },
  pave() { noise(0.12, 0.1, 'lowpass', 1200, 300); tone(220, 160, 0.08, 'triangle', 0.08); },
  land() { notes([660, 880], 'triangle', 0.05, 0.08); },
  bulldoze() { noise(0.45, 0.16, 'lowpass', 600, 120); tone(70, 45, 0.4, 'sawtooth', 0.06); },
  error() { tone(200, 180, 0.12, 'square', 0.07); tone(150, 140, 0.16, 'square', 0.07, 0.11); },
  coins(n) {
    const k = Math.min(4, Math.max(1, n | 0));
    for (let i = 0; i < k; i++) { tone(1800, 1800, 0.08, 'square', 0.025, i * 0.07); tone(2400, 2400, 0.12, 'sine', 0.03, i * 0.07 + 0.03); }
  },
  done() { notes([523, 659, 784], 'triangle', 0.07, 0.09); },
  upgrade() { tone(120, 60, 0.3, 'sine', 0.3); noise(0.25, 0.12, 'lowpass', 700, 150); notes([523, 659, 784, 1047], 'triangle', 0.07, 0.09); },
  cheat() { notes([880, 1175, 1568], 'sine', 0.05, 0.06); }
};

// ---------- session 2: the airport's ambience (continuous, through the master gain) ----------
// Four beds made once and left running, their loudness set every frame by ui/sounds.js: jet engines (a whine over a
// roar of filtered noise), propellers (a low buzz beating like blades), the terminal's hum (murmur and air
// conditioning) and the baggage belts (a rattle of rollers, clacking a few times a second). A bed's level is sent to
// the audio clock only when it moves (not 60 automation events a second). Plus the chime before an announcement.
const Ambience = (() => {
  let jet = null, prop = null, hum = null, belt = null;
  const sent = [-1, -1, -1, -1];
  function bed(build) {
    const g = audioCtx.createGain();
    g.gain.value = 0;
    g.connect(audioOut);
    build(g);
    return g;
  }
  function loopNoise(into, type, f, q) {
    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuffer();
    src.loop = true;
    const flt = audioCtx.createBiquadFilter();
    flt.type = type; flt.frequency.value = f; flt.Q.value = q || 0.7;
    src.connect(flt).connect(into);
    src.start();
    return flt;
  }
  function make() {
    if (jet || !audioCtx) return;
    jet = bed((g) => {
      loopNoise(g, 'lowpass', 650, 0.6);
      const w = audioCtx.createGain(); w.gain.value = 0.035; w.connect(g);
      const o = audioCtx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 2400;
      const f = audioCtx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 6;
      o.connect(f).connect(w); o.start();
    });
    prop = bed((g) => {
      const am = audioCtx.createGain(); am.gain.value = 0.5; am.connect(g);
      const o = audioCtx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 92;
      const f = audioCtx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
      o.connect(f).connect(am); o.start();
      const lfo = audioCtx.createOscillator(); lfo.frequency.value = 17;
      const depth = audioCtx.createGain(); depth.gain.value = 0.35;
      lfo.connect(depth).connect(am.gain); lfo.start();
    });
    hum = bed((g) => {
      loopNoise(g, 'bandpass', 380, 0.5);
      const o = audioCtx.createOscillator(); o.type = 'sine'; o.frequency.value = 110;
      const og = audioCtx.createGain(); og.gain.value = 0.25;
      o.connect(og).connect(g); o.start();
    });
    belt = bed((g) => {
      // the rollers' rattle, and its clack opening and closing ~7 times a second
      const am = audioCtx.createGain(); am.gain.value = 0.55; am.connect(g);
      loopNoise(am, 'bandpass', 1500, 1.4);
      const lfo = audioCtx.createOscillator(); lfo.type = 'triangle'; lfo.frequency.value = 7;
      const depth = audioCtx.createGain(); depth.gain.value = 0.4;
      lfo.connect(depth).connect(am.gain); lfo.start();
      const o = audioCtx.createOscillator(); o.type = 'triangle'; o.frequency.value = 62;
      const og = audioCtx.createGain(); og.gain.value = 0.3;
      o.connect(og).connect(g); o.start();
    });
  }
  function level(i, node, v, tc) {
    if (Math.abs(v - sent[i]) < 0.004 && !(v === 0 && sent[i] !== 0)) return;
    sent[i] = v;
    node.gain.setTargetAtTime(v, audioCtx.currentTime, tc);
  }
  // loudness 0..1 of each bed, eased over a short time
  function set(j, p, h, b) {
    if (!audioCtx) return;
    make();
    level(0, jet, 0.3 * clamp(j, 0, 1), 0.25);
    level(1, prop, 0.16 * clamp(p, 0, 1), 0.25);
    level(2, hum, 0.07 * clamp(h, 0, 1), 0.6);
    level(3, belt, 0.05 * clamp(b || 0, 0, 1), 0.4);
  }
  // every bed down within a few hundredths of a second (the page hidden: no more frames to fade them)
  function silence() {
    if (!audioCtx || !jet) return;
    [jet, prop, hum, belt].forEach((n, i) => { sent[i] = 0; n.gain.setTargetAtTime(0, audioCtx.currentTime, 0.02); });
  }
  return { set, silence };
})();
Sfx.chime = () => { notes([784, 622], 'sine', 0.06, 0.32, 0.9); };
Sfx.offer = () => { notes([659, 880, 1175], 'triangle', 0.05, 0.1); };
Sfx.task = () => { tone(1320, 1320, 0.07, 'sine', 0.035); };
Sfx.missed = () => { tone(330, 260, 0.25, 'triangle', 0.05); };
// ---------- session 3: people and systems ----------
// a bright major chord as a system starts (or comes back up), a sad trombone sliding down as one breaks, a whistle
// and a low chant for a strike, two soft knocks for the union at the door, a hum of a power cut, a soft bell for a
// chief hired (round 6 · group 2: a failing system is the softer Sfx.sysDown, the trombone is the bankruptcy's)
Sfx.chord = () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.9, 'triangle', 0.045, i * 0.025)); tone(262, 262, 1, 'sine', 0.06); };
Sfx.trombone = () => {
  // wah-wah-wah-waaah: three short falls and a long one with a wobble
  [[392, 370], [370, 349], [349, 330]].forEach(([a, b], i) => tone(a, b, 0.34, 'sawtooth', 0.05, i * 0.38));
  if (!audioCtx || !soundOn) return;
  const t0 = audioCtx.currentTime + 1.14, osc = audioCtx.createOscillator(), g = audioCtx.createGain(), flt = audioCtx.createBiquadFilter();
  const lfo = audioCtx.createOscillator(), depth = audioCtx.createGain();
  osc.type = 'sawtooth'; osc.frequency.setValueAtTime(330, t0); osc.frequency.exponentialRampToValueAtTime(262, t0 + 1.1);
  lfo.frequency.value = 6; depth.gain.value = 7; lfo.connect(depth).connect(osc.frequency);
  flt.type = 'lowpass'; flt.frequency.value = 1100;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.055, t0 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.2);
  osc.connect(flt).connect(g).connect(audioOut);
  osc.start(t0); lfo.start(t0); osc.stop(t0 + 1.25); lfo.stop(t0 + 1.25);
};
// (round 6 · group 2) a system that fails and one that comes back: the trombone (2.3 s, loud, and every failure of an
// integrated system) was the most intrusive sound of the game; now two soft low notes falling, and two rising
Sfx.sysDown = () => { tone(330, 294, 0.2, 'sine', 0.03); tone(262, 233, 0.26, 'sine', 0.03, 0.16); };
Sfx.sysUp = () => { tone(440, 440, 0.14, 'sine', 0.025); tone(587, 587, 0.2, 'sine', 0.025, 0.1); };
Sfx.strike = () => { tone(2600, 2500, 0.18, 'sine', 0.05); tone(2600, 2400, 0.3, 'sine', 0.05, 0.24); notes([196, 196, 233], 'sawtooth', 0.03, 0.22, 0.2); };
Sfx.knock = () => { noise(0.06, 0.18, 'bandpass', 500, 400, 0, 3); noise(0.06, 0.18, 'bandpass', 500, 400, 0.16, 3); };
Sfx.power = () => { tone(120, 40, 0.8, 'sawtooth', 0.06); noise(0.3, 0.08, 'lowpass', 400, 80); };
Sfx.bell = () => { tone(1047, 1047, 0.8, 'sine', 0.05); tone(1568, 1568, 0.6, 'sine', 0.025, 0.01); };
// ---------- session 4: growth and the weather ----------
// a brass fanfare for a new rank (a rising call and a held chord), a snow plough (a diesel's rumble and the blade's
// scrape), the fire engine's two-tone siren, a short two-note chime for the owner's asks, and a far roll of thunder
Sfx.fanfare = () => {
  [[392, 0], [523, 0.14], [659, 0.28], [784, 0.42]].forEach(([f, d]) => { tone(f, f, 0.18, 'sawtooth', 0.035, d); tone(f * 2, f * 2, 0.16, 'triangle', 0.02, d); });
  [523, 659, 784, 1047].forEach((f) => tone(f, f, 1.3, 'sawtooth', 0.025, 0.62));
  tone(262, 262, 1.4, 'triangle', 0.05, 0.62);
  noise(0.5, 0.05, 'highpass', 6000, 9000, 0.62);
};
Sfx.plough = () => { tone(70, 62, 1.4, 'sawtooth', 0.05); tone(140, 120, 1.4, 'square', 0.015); noise(1.2, 0.09, 'bandpass', 2400, 1800, 0.2, 1.5); };
Sfx.siren = () => { for (let i = 0; i < 4; i++) tone(i % 2 ? 587 : 784, i % 2 ? 587 : 784, 0.42, 'square', 0.025, i * 0.44); };
Sfx.askChime = () => { notes([988, 1319], 'sine', 0.05, 0.12, 0.5); };
Sfx.thunder = (delay) => { noise(2.4, 0.22, 'lowpass', 400, 60, delay || 0); tone(55, 38, 1.8, 'sine', 0.08, (delay || 0) + 0.05); };
