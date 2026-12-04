'use strict';

// Sky Hub — the Web Audio engine and the sound recipes, all synthesized (no audio files; copied from city-builder and
// cut down to session 1's sounds: a click, a build thud, paving, the bulldozer, land bought, a "can't" blip, coins at
// night, an upgrade, a cheat). Every sound goes through one master gain set to 0 while the sound is off; the switch
// (skyHub.sound, core/settings.js) is read here before the first sound and applies at once. The context starts on the
// first gesture (ensureAudio). Played only by ui/sounds.js (game events → sounds) and the screens' clicks.

let audioCtx = null;
let audioOut = null;
let soundOn = Settings.sound();

function ensureAudio() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { audioCtx = new AC(); } catch (e) { return; }
    audioOut = audioCtx.createGain();
    audioOut.gain.value = soundOn ? 0.8 : 0;
    audioOut.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
}
function setSound(on) {
  soundOn = !!on;
  if (audioOut) audioOut.gain.value = soundOn ? 0.8 : 0;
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
  bulldoze() { noise(0.45, 0.22, 'lowpass', 600, 120); tone(70, 45, 0.4, 'sawtooth', 0.08); },
  error() { tone(200, 180, 0.12, 'square', 0.07); tone(150, 140, 0.16, 'square', 0.07, 0.11); },
  coins(n) {
    const k = Math.min(4, Math.max(1, n | 0));
    for (let i = 0; i < k; i++) { tone(1800, 1800, 0.08, 'square', 0.025, i * 0.07); tone(2400, 2400, 0.12, 'sine', 0.03, i * 0.07 + 0.03); }
  },
  done() { notes([523, 659, 784], 'triangle', 0.07, 0.09); },
  upgrade() { tone(120, 60, 0.3, 'sine', 0.3); noise(0.25, 0.12, 'lowpass', 700, 150); notes([523, 659, 784, 1047], 'triangle', 0.07, 0.09); },
  cheat() { notes([880, 1175, 1568], 'sine', 0.05, 0.06); }
};
