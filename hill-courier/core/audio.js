'use strict';

// Hill Courier — the sound engine: everything is synthesized with Web Audio, no files. One master gain (0 while the sound is
// off), under it a gain for the effects and one for the music. Sound.play(name, strength) is a short sound; Sound.engine(...) and
// Sound.wind(...) are held sounds that follow the drive; Sound.tune(region) is the quiet music. Which event makes which sound is
// decided in ui/sounds.js. How loud everything is, is measured by tools/sound-check.js: run it after every change here.

const Sound = (() => {
  let ctx = null, master = null, fx = null, mus = null, noiseBuf = null;
  const VOICES = 26;                    // short sounds at once; more are dropped
  let voices = 0, boost = 1;            // boost: LOUD of the sound that is being made

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = Save.data.sound ? 1 : 0;
      const soft = ctx.createDynamicsCompressor();
      soft.threshold.value = -14; soft.ratio.value = 5;
      master.connect(soft).connect(ctx.destination);
      fx = ctx.createGain(); fx.gain.value = 0.9; fx.connect(master);
      mus = ctx.createGain(); mus.gain.value = Save.data.music ? 1 : 0; mus.connect(master);
      const n = ctx.sampleRate * 2, d = (noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate)).getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
    return true;
  }
  const ready = () => ctx && Save.data.sound && ctx.state === 'running';

  // ---------- the two bricks of every short sound ----------
  // hold: the share of its time for which a tone or a noise keeps its strength before it dies away
  function tone(f0, f1, dur, type, vol, delay = 0, to = fx, hold = 0) {
    if (voices >= VOICES) return;
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * boost, t + Math.min(0.012, dur / 4));
    if (hold) g.gain.setValueAtTime(vol * boost, t + Math.max(0.012, dur * hold));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(to);
    o.start(t); o.stop(t + dur + 0.03);
    voices++;
    o.onended = () => { voices--; g.disconnect(); };
  }
  function noise(dur, vol, type, f0, f1, q = 1, delay = 0, hold = 0) {
    if (voices >= VOICES) return;
    const t = ctx.currentTime + delay, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf;
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * boost, t + 0.01);
    if (hold) g.gain.setValueAtTime(vol * boost, t + Math.max(0.01, dur * hold));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(fx);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
    voices++;
    s.onended = () => { voices--; g.disconnect(); };
  }
  const notes = (list, type, vol, step, len, delay = 0) => list.forEach((f, i) => f && tone(f, f, len || step * 1.7, type, vol, delay + i * step));
  const rnd = (a, b) => a + Math.random() * (b - a);

  // how much louder than written: what tells the player something must be heard over any engine at full load
  const LOUD = { coin: 6, can: 3.6, mailbox: 2.5, land: 2.4, metal: 4.6, cargoLost: 3.6, horn: 1.6, moo: 1.1, baa: 4, splash: 2, crack: 6.6, crash: 2.4, flip: 2.4, whoosh: 2.4, twang: 3.8, win: 1.2, fail: 1.6, rumble: 2.4 };
  // k = the strength 0..1
  const S = {
    press() { tone(520, 700, 0.06, 'triangle', 0.09); },
    tick() { tone(900, 900, 0.03, 'square', 0.03); noise(0.03, 0.06, 'highpass', 3000, 2500); },       // a step of a handle
    notch() { tone(300, 220, 0.05, 'triangle', 0.12); noise(0.05, 0.1, 'bandpass', 1800, 900, 2); },     // a part put in
    refuse() { tone(190, 150, 0.16, 'triangle', 0.14); },
    coin() { tone(988, 988, 0.07, 'square', 0.035); tone(1319, 1319, 0.2, 'square', 0.035, 0.06); },
    can() { notes([392, 523, 659], 'triangle', 0.1, 0.06); },
    mailbox() { notes([659, 880], 'triangle', 0.12, 0.09, 0.3); noise(0.05, 0.12, 'bandpass', 2400, 1500, 4); },
    land(k = 0.5) { noise(0.12 + k * 0.12, 0.08 + k * 0.3, 'lowpass', 500 + k * 500, 90); tone(120 - k * 30, 45, 0.16 + k * 0.1, 'sine', 0.1 + k * 0.3); },
    spring(k = 0.5) { tone(240 + rnd(-20, 20), 330, 0.09, 'sine', 0.025 * k + 0.008); noise(0.05, 0.03 * k, 'bandpass', 1500, 1100, 5); },
    wood(k = 0.5) { tone(rnd(170, 220), 120, 0.08, 'square', 0.03 + k * 0.07); noise(0.06, 0.05 + k * 0.14, 'bandpass', 900, 400, 2); },
    metal(k = 0.5) { tone(rnd(500, 560), 520, 0.35, 'triangle', 0.03 + k * 0.09); tone(1380, 1370, 0.22, 'sine', 0.02 + k * 0.04); },
    soft(k = 0.5) { tone(rnd(150, 190), 90, 0.12, 'sine', 0.07 + k * 0.14); },
    glass(k = 0.5) { tone(rnd(1700, 2000), 1700, 0.18, 'sine', 0.02 + k * 0.05); noise(0.12, 0.03 + k * 0.05, 'lowpass', 900, 400); },
    egg(k = 0.5) { noise(0.05, 0.04 + k * 0.1, 'highpass', 2600, 1800); },
    cargoLost() { tone(700, 180, 0.45, 'triangle', 0.12); noise(0.2, 0.12, 'lowpass', 700, 150, 1, 0.4); },
    horn() { for (const f of [349, 440]) { tone(f, f, 0.32, 'sawtooth', 0.06, 0, fx, 0.8); tone(f * 2, f * 2, 0.32, 'square', 0.015, 0, fx, 0.8); } },
    moo() {
      const t = ctx.currentTime, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = 3;
      o.frequency.setValueAtTime(150, t); o.frequency.linearRampToValueAtTime(205, t + 0.25); o.frequency.linearRampToValueAtTime(140, t + 1);
      f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(720, t + 0.35); f.frequency.linearRampToValueAtTime(380, t + 1);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.32 * boost, t + 0.12); g.gain.linearRampToValueAtTime(0.0001, t + 1.05);
      o.connect(f).connect(g).connect(fx); o.start(t); o.stop(t + 1.1);
    },
    baa() { for (let i = 0; i < 6; i++) tone(rnd(420, 450), 400, 0.07, 'sawtooth', 0.04, i * 0.07, fx, 0.6); },
    // the post barrier, the fence with the hen, the bad air (sim/barriers.js)
    bell() { for (const d of [0, 0.17, 0.34]) { tone(1568, 1560, 0.5, 'sine', 0.09, d); tone(3140, 3120, 0.22, 'sine', 0.035, d); tone(2100, 2090, 0.12, 'triangle', 0.03, d); } },
    dong(k = 0.5) { const v = 0.04 + k * 0.09; tone(196, 195, 1.5, 'sine', v); tone(392, 391, 1.1, 'sine', v * 0.6); tone(470, 468, 0.8, 'triangle', v * 0.35); tone(1046, 1040, 0.25, 'sine', v * 0.4); },
    knock2() { for (const d of [0, 0.16]) { tone(720, 480, 0.06, 'triangle', 0.363, d); tone(240, 150, 0.08, 'square', 0.182, d); noise(0.05, 0.436, 'bandpass', 1100, 500, 2, d); } },
    no() { tone(196, 190, 0.16, 'square', 0.053, 0, fx, 0.7); tone(156, 148, 0.3, 'square', 0.053, 0.2, fx, 0.7); },
    boing(k = 0.5) { tone(480, 820, 0.12, 'triangle', 0.081 + k * 0.102); tone(780, 500, 0.14, 'triangle', 0.061 + k * 0.081, 0.12); tone(130, 250, 0.13, 'triangle', 0.203 + k * 0.203); tone(240, 150, 0.16, 'triangle', 0.163 + k * 0.163, 0.12); noise(0.08, 0.122 + k * 0.203, 'lowpass', 900, 300); },
    donk(k = 0.5) { tone(660, 430, 0.12, 'triangle', 0.168 + k * 0.224); tone(310, 190, 0.14, 'triangle', 0.28 + k * 0.336); tone(155, 95, 0.2, 'sine', 0.28 + k * 0.336); noise(0.04, 0.224 + k * 0.28, 'bandpass', 1300, 700, 2); },
    clank(k = 0.5) { for (const d of [0, 0.09]) { tone(620, 600, 0.3, 'triangle', 0.098 + k * 0.098, d); tone(1490, 1470, 0.2, 'sine', 0.058 + k * 0.058, d); noise(0.04, 0.117 + k * 0.156, 'bandpass', 2600, 1500, 3, d); } },
    cluck() { [[520, 760, 0.06, 0], [540, 780, 0.06, 0.1], [560, 820, 0.06, 0.2], [640, 1180, 0.2, 0.32], [1000, 620, 0.16, 0.5]].forEach(([a, b, d, t]) => { tone(a, b, d, 'sawtooth', 0.081, t, fx, 0.6); tone(a * 2, b * 2, d, 'triangle', 0.036, t); }); },
    cough(k = 0.5) { for (const d of [0, 0.15]) { noise(0.12, 0.448 + k * 0.28, 'bandpass', 900, 380, 1.6, d); tone(180, 95, 0.12, 'sawtooth', 0.168, d, fx, 0.4); } noise(0.3, 0.168, 'bandpass', 1500, 500, 2, 0.32); },
    splash(k = 0.5) { noise(0.5 + k * 0.4, 0.1 + k * 0.2, 'lowpass', 2600, 300); for (let i = 0; i < 4; i++) tone(500 + i * 120, 800 + i * 150, 0.06, 'sine', 0.03, 0.15 + i * 0.08); },
    crack() { noise(0.16, 0.3, 'bandpass', 2400, 500, 1.5); tone(190, 60, 0.18, 'square', 0.08); },
    crash() { noise(0.35, 0.34, 'lowpass', 1600, 120); tone(130, 40, 0.3, 'sine', 0.3); [0.06, 0.14, 0.25].forEach((d) => tone(rnd(400, 800), 300, 0.12, 'triangle', 0.06, d)); },
    flip() { tone(330, 990, 0.24, 'triangle', 0.08, 0, fx, 0.5); },
    whoosh() { noise(0.5, 0.18, 'bandpass', 500, 2200, 1.2, 0, 0.5); },
    twang() { tone(160, 420, 0.22, 'sawtooth', 0.07, 0, fx, 0.4); },
    hiss() { noise(0.7, 0.14, 'highpass', 4000, 2500); },
    low() { tone(440, 440, 0.12, 'sine', 0.1); tone(349, 349, 0.2, 'sine', 0.1, 0.15); },
    star(k = 0) { const f = [523, 659, 784][k | 0]; tone(f, f, 0.5, 'triangle', 0.16); tone(f * 2, f * 2, 0.6, 'sine', 0.07, 0.03); noise(0.25, 0.03, 'highpass', 6000, 5000); },
    starNo() { tone(196, 185, 0.18, 'triangle', 0.08); },
    win() { notes([523, 659, 784, 1047, 0, 784, 1047], 'triangle', 0.13, 0.11, 0.3); notes([262, 0, 330, 0, 392, 0, 523], 'sine', 0.12, 0.11, 0.3); },
    // short and funny: a tuba that shrugs
    fail() { [[233, 0], [220, 0.16], [208, 0.32], [175, 0.5]].forEach(([f, d], i) => tone(f, i === 3 ? f * 0.86 : f, i === 3 ? 0.5 : 0.16, 'sawtooth', 0.055, d, fx, 0.6)); },
    upgrade(k = 0.5) { const f = 330 * 2 ** k; tone(300, 220, 0.05, 'triangle', 0.1); notes([f, f * 1.5], 'triangle', 0.11, 0.07, 0.24, 0.03); },      // a level bought in the workshop, higher with the level
    stamp() { tone(210, 90, 0.07, 'square', 0.107); noise(0.05, 0.343, 'lowpass', 1400, 400); notes([784, 1175], 'triangle', 0.19, 0.08, 0.2, 0.09); },      // got past a barrier: the stamp falls, two notes
    gift() { notes([392, 494, 587, 784, 988], 'triangle', 0.1, 0.07, 0.35); },
    paper() { noise(0.18, 0.08, 'highpass', 2500, 5000); },
    rumble() { noise(1.6, 0.3, 'lowpass', 320, 120, 1, 0, 0.4); }
  };
  function play(name, k) {
    if (!S[name]) return;
    if (!ensure() || !ready()) return;
    boost = LOUD[name] || 1; S[name](k); boost = 1;
  }

  // ---------- held sounds ----------
  // each engine: the wave, the pitch at rest and at full speed, the share of the clatter, a high whine
  const ENGINES = {
    petrol: { wave: 'sawtooth', lo: 46, hi: 150, cut: 520, beat: 0.3, vol: 0.05, whine: 0 },
    diesel: { wave: 'square', lo: 31, hi: 82, cut: 330, beat: 0.75, vol: 0.052, whine: 0 },
    electric: { wave: 'triangle', lo: 90, hi: 420, cut: 1400, beat: 0, vol: 0.034, whine: 0.005 },
    turbo: { wave: 'sawtooth', lo: 52, hi: 215, cut: 700, beat: 0.2, vol: 0.045, whine: 0.007 }
  };
  let eng = null, wind = null;
  const glide = (param, v, t = 0.07) => param.setTargetAtTime(v, ctx.currentTime, t);

  function startEngine(type) {
    const e = ENGINES[type] || ENGINES.petrol;
    const a = ctx.createOscillator(), b = ctx.createOscillator(), w = ctx.createOscillator(), lfo = ctx.createOscillator();
    const f = ctx.createBiquadFilter(), g = ctx.createGain(), trem = ctx.createGain(), depth = ctx.createGain(), wg = ctx.createGain(), sub = ctx.createGain();
    a.type = e.wave; b.type = 'triangle'; w.type = 'sine'; lfo.type = 'triangle';             // a square beat rattles in the ear after a few minutes
    f.type = 'lowpass'; f.frequency.value = e.cut; f.Q.value = 1.5;
    g.gain.value = 0; wg.gain.value = 0; sub.gain.value = 0.8; trem.gain.value = 1 - e.beat / 2; depth.gain.value = e.beat / 2;
    lfo.connect(depth).connect(trem.gain);
    a.connect(f); b.connect(sub).connect(f); f.connect(trem).connect(g).connect(fx);
    w.connect(wg).connect(fx);
    [a, b, w, lfo].forEach((o) => o.start());
    return { type, e, a, b, w, lfo, f, g, wg, all: [a, b, w, lfo] };
  }
  // rev 0..1 the speed of the engine, load 0..1 how hard it pulls; type null = off
  function engine(type, rev = 0, load = 0) {
    if (!type || !ready()) { stopEngine(); return; }
    if (eng && eng.type !== type) stopEngine();
    if (!eng) eng = startEngine(type);
    const e = eng.e, f0 = e.lo + (e.hi - e.lo) * rev;
    glide(eng.a.frequency, f0); glide(eng.b.frequency, f0 / 2); glide(eng.lfo.frequency, 6 + f0 / 5);
    glide(eng.w.frequency, 600 + rev * 1300);                // never up to the 3 kHz where the ear is most tender
    glide(eng.f.frequency, e.cut * (0.55 + rev * 0.8 + load * 0.7));
    glide(eng.g.gain, e.vol * (0.4 + load * 0.45 + rev * 0.2));
    glide(eng.wg.gain, e.whine * rev * (0.4 + load * 0.6), 0.2);
  }
  function stopEngine() {
    if (!eng) return;
    const old = eng;
    eng = null;
    old.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    old.wg.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    old.all.forEach((o) => o.stop(ctx.currentTime + 0.3));
  }
  // the air that rushes by; k 0..1
  function setWind(k) {
    if (!ready()) return;
    if (!wind) {
      if (k <= 0) return;
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), soft = ctx.createBiquadFilter(), g = ctx.createGain();
      soft.type = 'lowpass'; soft.frequency.value = 1300; soft.Q.value = 0.5;
      s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.7; g.gain.value = 0;
      s.connect(f).connect(soft).connect(g).connect(fx); s.start();
      wind = { f, g };
    }
    glide(wind.g.gain, 0.11 * k * k, 0.12);
    glide(wind.f.frequency, 300 + 900 * k, 0.15);
  }
  function quiet() { if (ctx) { stopEngine(); if (wind) glide(wind.g.gain, 0, 0.05); } }

  // ---------- the music: soft plucks over a slow bass, made from the region's scale; it leaves long rests ----------
  const TUNES = {
    //          root  scale                 chords (steps)   beat s  wave
    garage: [196.0, [0, 2, 4, 7, 9], [0, 3, 1, 4], 0.36, 'triangle'],
    valley: [220.0, [0, 2, 4, 7, 9], [0, 4, 3, 1], 0.30, 'triangle'],
    forest: [174.6, [0, 3, 5, 7, 10], [0, 2, 3, 1], 0.38, 'sine'],
    canyon: [164.8, [0, 1, 4, 5, 7], [0, 1, 3, 0], 0.32, 'triangle'],
    snow: [246.9, [0, 2, 3, 7, 9], [0, 3, 2, 4], 0.40, 'sine'],
    volcano: [146.8, [0, 3, 5, 6, 10], [0, 1, 3, 1], 0.34, 'triangle'],
    summit: [185.0, [0, 2, 3, 5, 7], [0, 4, 2, 3], 0.31, 'triangle'],
    moon: [207.7, [0, 2, 6, 7, 9], [0, 2, 4, 2], 0.50, 'sine']
  };
  let tuneName = null, beat = 0, nextAt = 0, timer = 0, melody = 2;
  function schedule() {
    if (!tuneName || !ready() || !Save.data.music) { nextAt = 0; return; }
    const [root, scale, chords, step, wave] = TUNES[tuneName];
    if (!nextAt || nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.1;
    const pitch = (i) => root * Math.pow(2, Math.floor(i / 5) + scale[((i % 5) + 5) % 5] / 12);
    while (nextAt < ctx.currentTime + 0.5) {
      const bar = Math.floor(beat / 8), chord = chords[bar % 4], at = nextAt - ctx.currentTime, rest = bar % 8 >= 6;
      if (beat % 8 === 0) tone(pitch(chord) / 2, pitch(chord) / 2, step * 6, 'sine', 0.045, at, mus);
      if (beat % 8 === 4) tone(pitch(chord + 2) / 2, pitch(chord + 2) / 2, step * 3, 'sine', 0.03, at, mus);
      if (!rest && (beat % 2 === 0 ? Math.random() < 0.62 : Math.random() < 0.22)) {
        melody = Math.max(0, Math.min(9, melody + Math.round(rnd(-2, 2))));
        const f = pitch(beat % 8 === 0 ? chord + 5 : melody);
        tone(f, f, step * 2.4, wave, 0.04, at, mus);
      }
      nextAt += step; beat++;
    }
  }
  function tune(name) {
    name = TUNES[name] ? name : null;
    if (name === tuneName) return;
    tuneName = name; beat = 0; nextAt = 0; melody = 2;
    if (name && !timer) timer = setInterval(schedule, 200);
    if (!name && timer) { clearInterval(timer); timer = 0; }
  }

  // ---------- the switches ----------
  function set(on) {
    Save.data.sound = !!on;
    Save.write();
    if (on) ensure();
    if (ctx) master.gain.value = on ? 1 : 0;
    if (!on) quiet();
  }
  function setMusic(on) {
    Save.data.music = !!on;
    Save.write();
    if (ctx) mus.gain.value = on ? 1 : 0;
  }
  // a hidden page is silent and gives the sound card back
  document.addEventListener('visibilitychange', () => { if (ctx) { if (document.hidden) { quiet(); ctx.suspend(); } else ctx.resume(); } });
  // a browser lets the sound start only after a press
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => { if (Save.data.sound) ensure(); }, { passive: true });

  return { play, engine, wind: setWind, quiet, tune, set, setMusic, names: Object.keys(S), get tuneName() { return tuneName; } };
})();
