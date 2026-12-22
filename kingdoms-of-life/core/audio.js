'use strict';

// Kingdoms of Life — core/audio.js: the audio engine (spec/tech.md › Sound). Every sound is synthesized with Web Audio
// (no audio files): short, soft, child-friendly effects of an underwater world — a bubble for a tap, a quiet blup for
// a step, chimes for a find, a chord for a molecule assembled, a soft "boo-boop" for a wrong piece, a knock and a chime
// for a building, drums and swishes in a battle, a low rumble for the catastrophe. Played only by ui/sounds.js (the
// game's events turned into sounds).
//
// The Sound rule (AGENTS.md): every effect goes through ONE master gain into the speakers; Sound Off sets it to 0 at
// once (and suspends the context, so a phone's audio thread rests). The setting (kingdomsOfLife.sound, on by default)
// is read when this file loads, so a game switched off is silent from its first frame. The AudioContext is made and
// unlocked on the first user gesture (pointer, touch, key: browsers allow no sound before one), suspended while the
// page is hidden and after SOUND_IDLE_MS without a sound (the Poco X3 Pro: no audio thread running for nothing).
//
//   destination ← master (1 / 0) ← fx (SOUND_VOL) ← one gain per effect played ← its oscillators and noise
//
//   AudioEngine.init()               arms the gesture and visibility listeners (done when this file loads)
//   AudioEngine.setSound(on)         the master to 1 / 0 at once (Settings.setSound stores it and calls this)
//   AudioEngine.play(id, opts) → bool   an effect now (false before the first gesture, an unknown id, Sound Off);
//                                    opts: { at: seconds from now, n: a count (hire, pickup), pitch: × the notes }
//   AudioEngine.ids()                the effects' ids
//   AudioEngine.played               the last SOUND_LOG_MAX effects asked for: { id, t, live } (the checks; with
//                                    ?sounddebug in the URL each is also printed on the console)
//   AudioEngine.render(id, opts) → Promise<{ peak, rms, seconds }>   an effect rendered offline (the checks)
//   AudioEngine.state() → 'none' | 'running' | 'suspended' | 'closed' · sound() · nodes() → { ctx, master, fx }

const AudioEngine = (() => {
  const hasDom = typeof window !== 'undefined' && typeof document !== 'undefined';
  const DEBUG = hasDom && /[?&]sounddebug(=|&|$)/.test(location.search);
  let ctx = null, master = null, fx = null, armed = false, idleT = null;
  let soundOn = readSound();
  const played = [];

  function readSound() {
    try { return typeof Store === 'undefined' || Store.get(STORE_KEYS.sound) !== 'off'; } catch (e) { return true; }
  }

  // ── the context ──
  function create() {
    if (ctx || !hasDom) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { ctx = null; return null; }
    master = ctx.createGain();
    master.gain.value = soundOn ? 1 : 0;
    master.connect(ctx.destination);
    fx = ctx.createGain();
    fx.gain.value = SOUND_VOL;
    fx.connect(master);
    // iOS: a silent buffer played inside the gesture opens the output
    try { const b = ctx.createBufferSource(); b.buffer = ctx.createBuffer(1, 1, 22050); b.connect(master); b.start(0); } catch (e) { /* fine */ }
    return ctx;
  }
  function wake() {
    if (!ctx || !soundOn || document.hidden) return;
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  // a gesture with Sound Off makes no context: none runs until the sound is switched on (in a tap: a gesture too)
  function gesture() { if (soundOn) { create(); wake(); } }
  // no sound for a while: the context rests (it wakes with the next sound)
  function idleLater() {
    clearTimeout(idleT);
    idleT = setTimeout(() => { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); }, SOUND_IDLE_MS);
  }

  function init() {
    if (armed || !hasDom) return;
    armed = true;
    const o = { capture: true, passive: true };
    // the events that carry a user activation (a touch's pointerdown does not: a context made then stays suspended)
    ['pointerup', 'touchend', 'mousedown', 'keydown', 'click'].forEach((t) => window.addEventListener(t, gesture, o));
    // a game in the background is silent (docs/mobile.md: the audio context paused while hidden)
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) ctx.suspend().catch(() => {}); else { wake(); idleLater(); }
    });
    document.addEventListener('freeze', () => { if (ctx) ctx.suspend().catch(() => {}); });
  }

  function setSound(on) {
    soundOn = !!on;
    if (master) {
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(soundOn ? 1 : 0, t);
      master.gain.value = soundOn ? 1 : 0;
    }
    if (soundOn) create();
    if (ctx) { if (soundOn) { wake(); idleLater(); } else ctx.suspend().catch(() => {}); }
  }

  // ── the building blocks: each takes a = { c, out } (a live or an offline context, and where to go) ──
  // a gain with a soft envelope: 0 → peak in `att`, then an exponential fall to silence at `dur`
  function env(a, t, att, peak, dur) {
    const g = a.c.createGain(), end = t + Math.max(dur, att + 0.01);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    g.gain.setValueAtTime(0, end + 0.01);
    return g;
  }
  // a tone: f (Hz) gliding to f1 over the sound, its shape, its volume and attack
  function tone(a, t, f, f1, dur, type, vol, att) {
    const o = a.c.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t);
    if (f1 && f1 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    o.connect(env(a, t, att || 0.012, vol, dur)).connect(a.out);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  // a soft bell: a sine and its quiet octave and twelfth
  function bell(a, t, f, dur, vol) {
    tone(a, t, f, f, dur, 'sine', vol, 0.006);
    tone(a, t, f * 2, f * 2, dur * 0.6, 'sine', vol * 0.25, 0.004);
    tone(a, t, f * 3, f * 3, dur * 0.3, 'sine', vol * 0.08, 0.003);
  }
  const noiseBufs = new WeakMap();
  function noiseBuf(c) {
    let b = noiseBufs.get(c);
    if (b) return b;
    const n = Math.floor(c.sampleRate * 1.2);
    b = c.createBuffer(1, n, c.sampleRate);
    const d = b.getChannelData(0);
    let s = 0x2545f491;
    for (let i = 0; i < n; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; d[i] = ((s >>> 0) / 4294967296) * 2 - 1; }
    noiseBufs.set(c, b);
    return b;
  }
  // filtered noise whose filter glides from f to f1 (water, a swish, a rumble)
  function noise(a, t, dur, vol, type, f, f1, q, att) {
    const src = a.c.createBufferSource();
    src.buffer = noiseBuf(a.c);
    src.loop = true;
    const fl = a.c.createBiquadFilter();
    fl.type = type || 'lowpass';
    fl.Q.value = q || 0.7;
    fl.frequency.setValueAtTime(f, t);
    if (f1 && f1 !== f) fl.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    src.connect(fl).connect(env(a, t, att || 0.01, vol, dur)).connect(a.out);
    src.start(t, (t * 7.3) % 1);
    src.stop(t + dur + 0.05);
  }
  // notes one after another (an arpeggio)
  function notes(a, t, list, step, dur, type, vol) { list.forEach((f, i) => tone(a, t + i * step, f, f, dur, type, vol, 0.008)); }
  // a bubble: a sine rising fast (the underwater "blup")
  function bubble(a, t, f, vol) { tone(a, t, f, f * 1.9, 0.07, 'sine', vol, 0.004); }

  // ── the effects: (a, t, o, p) → their length in seconds; p is the pitch factor (o.pitch, else 1) ──
  const C5 = 523.25, E5 = 659.25, G5 = 783.99, A5 = 880, C6 = 1046.5, E6 = 1318.5, G4 = 392, E4 = 329.63, C4 = 261.63;
  const FX = {
    tap(a, t, o, p) { bubble(a, t, 620 * p, 0.10); return 0.1; },
    step(a, t, o, p) { tone(a, t, 180 * p, 260 * p, 0.09, 'sine', 0.10, 0.01); noise(a, t, 0.08, 0.035, 'lowpass', 700, 300); return 0.12; },
    whoosh(a, t) { noise(a, t, 0.55, 0.12, 'bandpass', 300, 1500, 1.2, 0.08); tone(a, t, 200, 500, 0.5, 'sine', 0.04, 0.1); return 0.6; },
    pickup(a, t, o, p) { notes(a, t, [E5 * p, A5 * p], 0.07, 0.18, 'triangle', 0.10); bell(a, t + 0.14, C6 * p, 0.35, 0.05); return 0.5; },
    capture(a, t) { notes(a, t, [C5, E5, G5], 0.09, 0.22, 'triangle', 0.10); bell(a, t + 0.27, C6, 0.6, 0.07); return 0.9; },
    blueprint(a, t) { notes(a, t, [G5, 987.77, 1174.66, 1567.98], 0.07, 0.3, 'sine', 0.07); bell(a, t + 0.3, 2093, 0.7, 0.03); return 1.0; },
    // a molecule assembled: a soft major chord, strummed (C E G C)
    assemble(a, t) { [C4, E4, G4, C5, E5].forEach((f, i) => tone(a, t + i * 0.045, f, f, 1.3, 'triangle', 0.07, 0.02)); bell(a, t + 0.25, C6, 0.9, 0.04); return 1.5; },
    place(a, t, o, p) { tone(a, t, 990 * p, 880 * p, 0.07, 'triangle', 0.09, 0.003); return 0.1; },
    wrong(a, t) { tone(a, t, 330, 311, 0.14, 'sine', 0.10, 0.015); tone(a, t + 0.15, 262, 247, 0.2, 'sine', 0.10, 0.015); return 0.4; },
    build(a, t) {
      noise(a, t, 0.07, 0.10, 'lowpass', 900, 400); noise(a, t + 0.13, 0.07, 0.10, 'lowpass', 900, 400);
      tone(a, t, 140, 90, 0.12, 'sine', 0.12); tone(a, t + 0.13, 140, 90, 0.12, 'sine', 0.12);
      notes(a, t + 0.3, [G4, C5, E5], 0.08, 0.3, 'triangle', 0.08); return 0.8;
    },
    hire(a, t, o) { const n = Math.min(4, Math.max(2, o.n || 3)); for (let i = 0; i < n; i++) bubble(a, t + i * 0.08, 500 + i * 120, 0.09); notes(a, t + n * 0.08, [E5, G5], 0.07, 0.2, 'triangle', 0.07); return 0.6; },
    trade(a, t) { bubble(a, t, 700, 0.08); bubble(a, t + 0.09, 900, 0.08); return 0.25; },
    day(a, t) { bell(a, t, A5, 0.9, 0.06); bell(a, t + 0.18, E6 * 0.75, 1.0, 0.04); return 1.2; },
    week(a, t) { bell(a, t, E5, 1.0, 0.07); bell(a, t + 0.22, G5, 1.0, 0.06); bell(a, t + 0.44, C6, 1.3, 0.06); return 1.8; },
    atlas(a, t) { noise(a, t, 0.16, 0.05, 'highpass', 2500, 5000, 0.7, 0.03); bell(a, t + 0.1, E6, 0.5, 0.04); return 0.6; },
    // a battle
    battle(a, t) { for (let i = 0; i < 2; i++) { tone(a, t + i * 0.18, 120, 60, 0.22, 'sine', 0.2, 0.005); noise(a, t + i * 0.18, 0.1, 0.06, 'lowpass', 600, 200); } tone(a, t + 0.4, G4, C5, 0.4, 'triangle', 0.06, 0.08); return 0.9; },
    bMove(a, t) { noise(a, t, 0.22, 0.06, 'bandpass', 350, 1100, 1.4, 0.05); return 0.25; },
    bHit(a, t) { tone(a, t, 170, 70, 0.14, 'sine', 0.22, 0.004); noise(a, t, 0.08, 0.08, 'lowpass', 1400, 300); return 0.2; },
    bShot(a, t) { tone(a, t, 1100, 380, 0.16, 'triangle', 0.07, 0.004); noise(a, t, 0.1, 0.04, 'highpass', 3000, 1500); bubble(a, t + 0.15, 400, 0.08); return 0.3; },
    bDeath(a, t) { tone(a, t, G4, 160, 0.5, 'sine', 0.10, 0.02); bubble(a, t + 0.2, 500, 0.06); bubble(a, t + 0.3, 650, 0.05); bubble(a, t + 0.4, 800, 0.04); return 0.6; },
    instinct(a, t) { tone(a, t, 440, 880, 0.3, 'sine', 0.08, 0.05); notes(a, t + 0.22, [E6, 1760], 0.06, 0.35, 'sine', 0.04); return 0.7; },
    victory(a, t) { notes(a, t, [C5, E5, G5], 0.12, 0.25, 'triangle', 0.10); [C5, E5, G5, C6].forEach((f) => tone(a, t + 0.36, f, f, 1.0, 'triangle', 0.06, 0.02)); return 1.4; },
    defeat(a, t) { notes(a, t, [G4, 349.23, E4, C4], 0.22, 0.4, 'sine', 0.09); return 1.2; },
    flee(a, t) { noise(a, t, 0.4, 0.07, 'bandpass', 1200, 300, 1.2, 0.04); tone(a, t, 600, 300, 0.35, 'sine', 0.04, 0.03); return 0.45; },
    levelUp(a, t) { notes(a, t, [C5, E5, G5, C6, E6], 0.07, 0.25, 'triangle', 0.08); bell(a, t + 0.35, 1567.98, 0.8, 0.04); return 1.2; },
    evolve(a, t) { tone(a, t, 330, 660, 0.45, 'sine', 0.07, 0.1); notes(a, t + 0.3, [E5, G5, C6, E6], 0.06, 0.3, 'triangle', 0.07); return 1.0; },
    settle(a, t) { tone(a, t, 110, 70, 0.2, 'sine', 0.14, 0.005); bell(a, t + 0.12, G4, 0.8, 0.06); bell(a, t + 0.3, C5, 0.8, 0.06); bell(a, t + 0.48, E5, 1.0, 0.06); return 1.5; },
    // the catastrophe: a slow low rumble with the ice cracking far away
    catastrophe(a, t) {
      noise(a, t, 2.8, 0.35, 'lowpass', 160, 50, 0.9, 0.5);
      tone(a, t, 55, 38, 2.8, 'sine', 0.18, 0.6);
      noise(a, t + 0.8, 0.25, 0.04, 'bandpass', 2200, 900, 2, 0.01); noise(a, t + 1.5, 0.2, 0.03, 'bandpass', 1800, 700, 2, 0.01);
      return 3.0;
    },
    warn(a, t) { tone(a, t, A5 * 0.75, A5 * 0.75, 0.16, 'triangle', 0.08, 0.01); tone(a, t + 0.17, 523.25, 523.25, 0.22, 'triangle', 0.08, 0.01); return 0.45; }
  };

  function log(id, live) {
    played.push({ id, t: Math.round(hasDom && window.performance ? performance.now() : 0), live });
    if (played.length > SOUND_LOG_MAX) played.shift();
    if (DEBUG) console.log('sound', id, live ? '' : '(silent)');
  }

  function play(id, opts) {
    const f = FX[id];
    if (!f) return false;
    const live = !!(ctx && soundOn && !document.hidden);
    log(id, live);
    if (!live) return false;   // no context before a gesture; Sound Off makes no nodes at all (the master is 0 too)
    wake();
    const o = opts || {};
    const g = ctx.createGain();
    g.connect(fx);
    const t = ctx.currentTime + 0.01 + (o.at || 0);
    let len = 0.5;
    try { len = f({ c: ctx, out: g }, t, o, o.pitch || 1); } catch (e) { console.error('AudioEngine.play', id, e); }
    // the effect's gain leaves the graph after its sound
    setTimeout(() => { try { g.disconnect(); } catch (e) { /* gone */ } }, (len + (o.at || 0) + 0.3) * 1000);
    idleLater();
    return true;
  }

  // an effect rendered offline (no speakers): its peak and loudness, for the checks
  function render(id, opts) {
    const OAC = hasDom ? (window.OfflineAudioContext || window.webkitOfflineAudioContext) : null;
    if (!OAC || !FX[id]) return Promise.resolve(null);
    const rate = 22050, secs = 3.5, c = new OAC(1, Math.ceil(secs * rate), rate);
    const g = c.createGain();
    g.gain.value = SOUND_VOL;
    g.connect(c.destination);
    const len = FX[id]({ c, out: g }, 0.01, opts || {}, 1);
    return c.startRendering().then((buf) => {
      const d = buf.getChannelData(0);
      let peak = 0, sum = 0;
      for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; sum += d[i] * d[i]; }
      return { peak: +peak.toFixed(3), rms: +Math.sqrt(sum / d.length).toFixed(4), seconds: len };
    });
  }

  init();
  return {
    init, setSound, play, render, played,
    ids: () => Object.keys(FX),
    state: () => (ctx ? ctx.state : 'none'),
    sound: () => soundOn,
    nodes: () => ({ ctx, master, fx })
  };
})();
