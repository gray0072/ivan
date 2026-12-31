'use strict';

// Vesper Drive — the sound desk: one master gain (0 while the sound is off), under it the effects, the held sounds of the drive
// (core/engine.js) and the music (core/music.js). No files: everything is synthesised. Audio.play(name, { k, volume, pan }) is a short
// sound (k = strength 0…1); Audio.engine(state), Audio.rival, Audio.rain and Audio.quiet are the held ones; Audio.music('day' | 'night' |
// 'race' | 'garage' | null). Which event makes which sound is decided in ui/sounds.js. Loudness is measured by tools/sound-check.js.
// While the car radio plays (core/tuner.js) the music of the game is silent. (The name takes the place of the browser's own Audio element, which this game does not use.)

// ---------- the short sounds, on any audio context ----------
function shortSounds(ctx, out, rnd = Math.random) {
  const MOST = 24;
  let live = 0, dest = out, t0 = 0;
  const noiseBuf = (() => { const n = ctx.sampleRate, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = rnd() * 2 - 1; return b; })();
  function shape(g, t, dur, vol, hold, a) {
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a);
    if (hold) g.gain.setValueAtTime(vol, t + Math.max(a, dur * hold));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  // a tone from f0 to f1; o: { d delay, hold share, a attack s, lp low-pass Hz }
  function tone(type, f0, f1, dur, vol, o = {}) {
    if (live >= MOST) return;
    const t = t0 + (o.d || 0), s = ctx.createOscillator(), g = ctx.createGain();
    s.type = type; s.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    shape(g, t, dur, vol, o.hold, o.a || Math.min(0.008, dur / 4));
    if (o.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; s.connect(f).connect(g); } else s.connect(g);
    g.connect(dest); s.start(t); s.stop(t + dur + 0.02);
    live++; s.onended = () => { live--; g.disconnect(); };
  }
  function noise(type, f0, f1, q, dur, vol, o = {}) {
    if (live >= MOST) return;
    const t = t0 + (o.d || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    shape(g, t, dur, vol, o.hold, o.a || Math.min(0.006, dur / 4));
    s.connect(f).connect(g).connect(dest); s.start(t, rnd() * 0.9); s.stop(t + dur + 0.02);
    live++; s.onended = () => { live--; g.disconnect(); };
  }
  const r = (a, b) => a + rnd() * (b - a);
  const bell = (f, vol, d = 0, len = 0.45) => { tone('sine', f, f, len, vol, { d }); tone('sine', f * 2.01, f * 2, len * 0.6, vol * 0.3, { d }); };
  const S = {
    // the screens
    tick() { tone('sine', 1250, 1050, 0.035, 0.09); },
    press() { tone('triangle', 420, 640, 0.07, 0.16); noise('highpass', 3500, 3000, 0.7, 0.025, 0.05); },
    back() { tone('triangle', 560, 380, 0.08, 0.15); },
    refuse() { tone('triangle', 210, 190, 0.1, 0.22); tone('triangle', 185, 165, 0.13, 0.22, { d: 0.11 }); },
    buy() { noise('bandpass', 2600, 1800, 2, 0.05, 0.2); bell(622, 0.16, 0.05); bell(932, 0.16, 0.13); },
    money() { bell(831, 0.13); bell(1109, 0.12, 0.07); bell(1245, 0.1, 0.14); },
    radio() { noise('bandpass', 1800, 2600, 3, 0.12, 0.10, { hold: 0.6 }); tone('sine', 698, 698, 0.07, 0.10, { d: 0.12 }); tone('sine', 932, 932, 0.09, 0.09, { d: 0.2 }); },
    // the streets (ui/flair.js): the accordion of the musician, somebody who revs at the lights, the bell of the last bus, a camera, a chain that is banked
    note(k = 1) { for (const f of [220, 221.6]) tone('sawtooth', f * k, f * k, 0.42, 0.085, { hold: 0.55, a: 0.035, lp: 1500 }); tone('triangle', 110 * k, 110 * k, 0.4, 0.1, { hold: 0.5, a: 0.04 }); },
    rev() { tone('sawtooth', 70, 190, 0.28, 0.2, { a: 0.05, hold: 0.7, lp: 900 }); tone('sawtooth', 190, 66, 0.4, 0.18, { d: 0.27, lp: 800 }); noise('lowpass', 500, 900, 0.7, 0.5, 0.12, { hold: 0.5 }); },
    bus() { bell(1319, 0.16); bell(1319, 0.14, 0.24, 0.6); },
    shutter() { noise('bandpass', 3200, 2400, 1.6, 0.03, 0.3); noise('bandpass', 2100, 1500, 1.6, 0.045, 0.26, { d: 0.06 }); },
    bank() { tone('triangle', 523, 523, 0.1, 0.13); tone('triangle', 784, 784, 0.2, 0.13, { d: 0.07 }); },
    // the race
    count() { tone('triangle', 440, 440, 0.24, 0.34, { hold: 0.6 }); tone('sine', 220, 220, 0.24, 0.24, { hold: 0.6 }); },
    go() { for (const f of [659, 988]) tone('triangle', f, f, 0.6, 0.22, { hold: 0.5 }); tone('sine', 330, 330, 0.6, 0.24, { hold: 0.5 }); noise('bandpass', 700, 3000, 0.8, 0.5, 0.14); },
    gate() { bell(784, 0.17); bell(1175, 0.13, 0.06, 0.3); },
    lap() { bell(587, 0.2); bell(740, 0.2, 0.1); bell(1047, 0.2, 0.2, 0.7); },
    up() { tone('triangle', 494, 740, 0.16, 0.24); },
    down() { tone('triangle', 440, 294, 0.2, 0.22); },
    win() { [[466, 0], [587, 0.13], [698, 0.26], [622, 0.45], [784, 0.58], [932, 0.74]].forEach(([f, d], i) => { bell(f, 0.17, d, i === 5 ? 1.2 : 0.4); tone('triangle', f / 2, f / 2, i === 5 ? 1 : 0.2, 0.13, { d, hold: 0.4 }); }); },
    over() { [[392, 0], [370, 0.2], [311, 0.42]].forEach(([f, d], i) => tone('triangle', f, f, i === 2 ? 0.7 : 0.22, 0.2, { d, hold: 0.4 })); },
    found() { [554, 831, 740, 1109].forEach((f, i) => bell(f, 0.15, i * 0.09, 0.7)); },
    // the car
    hit(k = 0.5) { noise('lowpass', 1500 + 1500 * k, 160, 0.6, 0.12 + 0.22 * k, 0.24 + 0.55 * k); tone('sine', 130, 42, 0.14 + 0.12 * k, 0.2 + 0.42 * k); if (k > 0.35) [0.03, 0.08, 0.15].forEach((d) => tone('triangle', r(500, 900), 420, 0.09, 0.09 * k, { d })); },
    rail(k = 0.5) { noise('bandpass', 2300, 1500, 2.5, 0.16 + 0.12 * k, 0.16 + 0.32 * k); tone('triangle', r(330, 370), 320, 0.24, 0.09 + 0.14 * k); tone('sine', 110, 50, 0.12, 0.2 * k + 0.05); },
    knock(k = 0.5) { noise('bandpass', 1300, 500, 1.2, 0.08, 0.2 + 0.4 * k); tone('square', r(180, 230), 120, 0.07, 0.07 + 0.09 * k, { lp: 1200 }); },
    land(k = 0.5) { tone('sine', 105, 38, 0.18 + 0.1 * k, 0.24 + 0.4 * k); noise('lowpass', 700, 120, 0.6, 0.14, 0.18 + 0.4 * k); if (k > 0.5) noise('bandpass', 1100, 900, 5, 0.16, 0.16, { d: 0.05 }); },
    shift() { noise('lowpass', 1300, 300, 0.7, 0.05, 0.14); tone('sine', 150, 80, 0.06, 0.13); },
    blowoff(k = 0.6) { noise('bandpass', 3400, 1300, 0.9, 0.22 + 0.14 * k, 0.08 + 0.12 * k); },
    nitro() { noise('bandpass', 400, 2600, 0.8, 0.45, 0.34); tone('sine', 70, 150, 0.35, 0.24); },
    splash(k = 0.6) { noise('lowpass', 3000, 400, 0.5, 0.5 + 0.3 * k, 0.22 + 0.3 * k); noise('bandpass', 1500, 2600, 1.5, 0.3, 0.12, { d: 0.1 }); },
    horn() { for (const f of [370, 466]) tone('sawtooth', f, f, 0.45, 0.13, { hold: 0.85, a: 0.015, lp: 1700 }); },
    ferry() { [[139, 0], [185, 1.1]].forEach(([f, d]) => { for (const k of [1, 1.5]) tone('sawtooth', f * k, f * k, 1, 0.1 / k, { d, hold: 0.8, a: 0.08, lp: 700 }); }); }      // the horn of the Little Otter: two notes
  };
  // how much louder than written: measured, so that each one is heard over the engine and the music (tools/sound-check.js)
  const LOUD = { tick: 5.2, press: 3, back: 3, refuse: 1.7, radio: 1.7, money: 1.2, gate: 1.7, up: 3.4, down: 3.2, hit: 1.5, rail: 2.2, knock: 3, land: 1.3, shift: 3.5, blowoff: 2.2, nitro: 1.8, splash: 1.2, shutter: 5.5, bank: 2.2 };
  return {
    names: Object.keys(S),
    play(name, o = {}) {
      if (!S[name]) return false;
      t0 = o.at === undefined ? ctx.currentTime : o.at;
      const v = (o.volume === undefined ? 1 : o.volume) * (LOUD[name] || 1);
      if (v !== 1 || o.pan) {
        const g = ctx.createGain(); g.gain.value = v; dest = g;
        if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = o.pan; g.connect(p).connect(out); } else g.connect(out);
      } else dest = out;
      S[name](o.k);
      dest = out;
      return true;
    }
  };
}

// the way from the three groups to the loudspeaker; shared with the offline check
const MIX = { fx: 0.8, held: 0.8, music: 0.42 };
function soundDesk(ctx) {
  const master = ctx.createGain(), soft = ctx.createDynamicsCompressor(), top = ctx.createGain();
  soft.threshold.value = -13; soft.ratio.value = 6; soft.knee.value = 8; soft.attack.value = 0.004; soft.release.value = 0.18; top.gain.value = 0.82;
  master.connect(soft).connect(top).connect(ctx.destination);
  const group = (v) => { const g = ctx.createGain(); g.gain.value = v; g.connect(master); return g; };
  return { master, fx: group(MIX.fx), held: group(MIX.held), music: group(MIX.music) };
}

const Audio = (() => {
  let ctx = null, desk = null, fx = null, held = null, songs = null, mood = null, timer = 0;
  const on = () => Save.data.sound === 'on';
  const loud = () => (Save.data.music === 'on' && !(typeof Tuner !== 'undefined' && Tuner.playing) ? MIX.music : 0), radio = () => { if (typeof Tuner !== 'undefined') Tuner.sync(); };

  function ensure() {
    if (!on()) return false;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      desk = soundDesk(ctx); fx = shortSounds(ctx, desk.fx); held = heldSounds(ctx, desk.held); songs = musicPlayer(ctx, desk.music);
      desk.music.gain.value = loud();
      songs.play(mood);
      timer = setInterval(() => { if (ready() && Save.data.music === 'on') songs.fill(ctx.currentTime + 1.2); }, 250);
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
    radio();
    return true;
  }
  const ready = () => !!ctx && ctx.state === 'running' && on();

  // a hidden page is silent and gives the sound card back
  document.addEventListener('visibilitychange', () => { radio(); if (!ctx) return; if (document.hidden) { held.quiet(); ctx.suspend(); } else if (on()) ctx.resume(); });
  // a browser lets the sound start only after a press
  for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, ensure, { passive: true });

  return {
    play(name, o) { if (ready()) fx.play(name, o); },
    engine(state) { if (!ready()) return; if (state) held.car(state); else held.quiet(); },
    rival(state) { if (ready()) held.rival(state); },
    rain(k) { if (ready()) held.rain(k); },
    quiet() { if (ctx) held.quiet(); },
    // the piece of the hour or of the place; it changes with a short breath
    music(name) { if (mood === name) return; mood = name; if (songs) songs.play(name); },
    set(v) {
      Save.data.sound = v ? 'on' : 'off'; Save.write();
      if (v) ensure(); else radio();
      if (ctx) { desk.master.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, 0.02); if (!v) { held.quiet(); setTimeout(() => { if (!on()) ctx.suspend(); }, 250); } }
    },
    setMusic(v) {
      Save.data.music = v ? 'on' : 'off'; Save.write();
      if (ctx) desk.music.gain.setTargetAtTime(loud(), ctx.currentTime, 0.05);
      radio();
    },
    // the radio has begun or stopped: the music of the game goes or comes back
    tuned() { if (ctx) desk.music.gain.setTargetAtTime(loud(), ctx.currentTime, 0.4); },
    get mood() { return mood; }, get level() { return desk ? desk.music.gain.value : 0; }, get running() { return ready(); }
  };
})();
