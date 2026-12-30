'use strict';

// School Defence — the sound: a Web Audio engine and the recipes of every sound of SPEC › Sound, all synthesized (no
// audio files). Sfx.play(name, { vol, pitch, delay, take }) plays one (take: which of its variants); it is called only by ui/sounds.js. Everything goes
// through one master gain, which is 0 while the sound is off, then through a limiter, so a crowd never crackles.
// Sfx.set(on) is the Sound switch; Sfx.pause() / resume() follow the page being hidden. Music: a quiet xylophone loop.

const Sfx = (() => {
  let ctx = null, master = null, bus = null, musicBus = null, noiseBuf = null;
  let on = true, hidden = false;

  // made at the first touch or key: a browser lets no page sound before that
  function ensure(given) {
    if (!ctx || given) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = given || new AC();
      master = ctx.createGain();
      master.gain.value = on ? 1 : 0;
      const limit = ctx.createDynamicsCompressor();
      limit.threshold.value = -14; limit.ratio.value = 8; limit.attack.value = 0.003; limit.release.value = 0.16;
      bus = ctx.createGain(); bus.gain.value = 1.3;
      musicBus = ctx.createGain(); musicBus.gain.value = 1;
      bus.connect(limit); musicBus.connect(limit);
      limit.connect(master).connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended' && !hidden && !given) ctx.resume();
    return true;
  }
  function set(v) {
    on = !!v;
    if (master) { master.gain.cancelScheduledValues(ctx.currentTime); master.gain.setValueAtTime(on ? 1 : 0, ctx.currentTime); }
  }
  function pause() { hidden = true; if (ctx && ctx.state === 'running') ctx.suspend(); }
  function resume() { hidden = false; if (ctx && ctx.state === 'suspended') ctx.resume(); }

  // ---------- the bricks ----------
  // v: the options of this play: its volume, its pitch, when it starts
  const at = (v, delay) => ctx.currentTime + (v.delay || 0) + (delay || 0);
  function envelope(g, t0, dur, vol, attack) {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(dur, attack + 0.01));
  }
  // one oscillator gliding from f0 to f1 (Hz)
  function tone(v, f0, f1, dur, type, vol, delay, attack = 0.006, out) {
    const t0 = at(v, delay), o = ctx.createOscillator(), g = ctx.createGain(), p = v.pitch || 1;
    o.type = type;
    o.frequency.setValueAtTime(f0 * p, t0);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * p), t0 + dur);
    envelope(g, t0, dur, vol * (v.vol === undefined ? 1 : v.vol), attack);
    o.connect(g).connect(out || bus);
    o.start(t0); o.stop(t0 + dur + 0.03);
    return o;
  }
  // a breath of filtered noise, the filter gliding from f0 to f1
  function hiss(v, dur, vol, type, f0, f1, q = 1, delay, attack = 0.008) {
    const t0 = at(v, delay), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = v.pitch || 1;
    s.buffer = noiseBuf; s.loop = true;
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0 * p, t0);
    f.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * p), t0 + dur);
    envelope(g, t0, dur, vol * (v.vol === undefined ? 1 : v.vol), attack);
    s.connect(f).connect(g).connect(bus);
    s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
  }
  // a struck wooden bar: the marimba of the tunes
  function bar(v, f, vol, delay, len = 0.35, out) {
    tone(v, f, f, len, 'sine', vol, delay, 0.004, out);
    tone(v, f * 4, f * 3.98, len * 0.25, 'sine', vol * 0.25, delay, 0.002, out);
  }
  // a struck bell: partials that are not in tune with each other
  function bell(v, f, vol, delay, len = 1.4) {
    [[1, 1], [2.76, 0.5], [5.4, 0.22], [8.9, 0.1]].forEach(([k, a]) => tone(v, f * k, f * k, len / Math.sqrt(k), 'sine', vol * a, delay, 0.003));
  }
  // a sleepy voice: a saw through two moving formants (Hz), the pitch wobbling a little
  function voice(v, f0, f1, dur, vol, from, to, delay) {
    const t0 = at(v, delay), o = ctx.createOscillator(), g = ctx.createGain(), wob = ctx.createOscillator(), wg = ctx.createGain(), p = v.pitch || 1;
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f0 * p, t0);
    o.frequency.linearRampToValueAtTime(f1 * p, t0 + dur);
    wob.frequency.value = 5.5; wg.gain.value = 4 * p; wob.connect(wg).connect(o.frequency);
    const a = vol * (v.vol === undefined ? 1 : v.vol);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(a, t0 + dur * 0.25);
    g.gain.linearRampToValueAtTime(a * 0.8, t0 + dur * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    for (let i = 0; i < 2; i++) {
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.Q.value = 6;
      f.frequency.setValueAtTime(from[i], t0);
      f.frequency.linearRampToValueAtTime(to[i], t0 + dur);
      o.connect(f).connect(g);
    }
    g.connect(bus);
    o.start(t0); wob.start(t0); o.stop(t0 + dur + 0.05); wob.stop(t0 + dur + 0.05);
  }
  const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);      // a MIDI number → Hz
  const tune = (v, list, step, vol, len) => list.forEach((n, i) => { if (n) bar(v, NOTE(n), vol, i * step, len); });
  const r = (a, b) => a + Math.random() * (b - a);

  // ---------- the recipes: every one gets the options v ----------
  const RECIPES = {
    // the hero
    // the stone is heard some 300 times a day: four takes of each, v.take 0–3 (ui/sounds.js never plays one twice in a row)
    throw(v) { const [a, b, len, q] = [[700, 2100, 0.16, 1.2], [520, 1500, 0.19, 0.9], [900, 1700, 0.13, 1.6], [620, 2600, 0.15, 1]][v.take || 0]; hiss(v, len, 0.16, 'bandpass', a, b, q); },
    sling(v) {
      const [a, b, c] = [[190, 520, 1200], [160, 400, 950], [230, 600, 1500], [175, 340, 1100]][v.take || 0];
      tone(v, a, b, 0.09, 'triangle', 0.14); hiss(v, 0.14, 0.12, 'bandpass', c, c * 2.5, 1.5, 0.03);
    },
    // on wood, on something hollow, on a tin, on a thick book
    knock(v) {
      const n = v.take || 0;
      if (n === 1) { tone(v, 520, 380, 0.1, 'sine', 0.26); tone(v, 1040, 780, 0.05, 'sine', 0.1); hiss(v, 0.04, 0.09, 'bandpass', 1300, 800, 2); }
      else if (n === 2) { tone(v, 980, 900, 0.1, 'triangle', 0.13); tone(v, 1490, 1430, 0.13, 'sine', 0.07); tone(v, 260, 170, 0.07, 'sine', 0.18); }
      else if (n === 3) { tone(v, 210, 110, 0.12, 'sine', 0.3); hiss(v, 0.07, 0.15, 'lowpass', 1500, 500); }
      else { tone(v, 760, 520, 0.07, 'triangle', 0.24); hiss(v, 0.05, 0.16, 'bandpass', 2200, 1200, 2); tone(v, 240, 150, 0.09, 'sine', 0.2); }
    },
    dizzy(v) { [0, 0.07, 0.14].forEach((d, i) => tone(v, 1250 + i * 180, 1500 + i * 180, 0.09, 'sine', 0.05, d)); },
    // the posts
    chalk(v) { hiss(v, 0.05, 0.13, 'bandpass', 3200, 2400, 3); tone(v, 1300, 900, 0.045, 'triangle', 0.07); },
    tennis(v) { tone(v, 420, 260, 0.07, 'sine', 0.17); hiss(v, 0.03, 0.08, 'highpass', 2500, 2000); },
    lob(v) { tone(v, 160, 420, 0.16, 'triangle', 0.14); tone(v, 90, 70, 0.1, 'square', 0.04); },
    splash(v) { hiss(v, 0.4, 0.26, 'lowpass', 3400, 420); for (let i = 0; i < 4; i++) tone(v, r(500, 800), r(1000, 1500), 0.06, 'sine', 0.05, 0.05 + i * 0.05); },
    book(v) { tone(v, 150, 55, 0.18, 'sine', 0.42); hiss(v, 0.12, 0.22, 'lowpass', 1300, 260); hiss(v, 0.16, 0.05, 'bandpass', 3500, 1800, 1, 0.06); },
    zap(v) { for (let i = 0; i < 4; i++) tone(v, r(900, 2400), r(300, 900), 0.045, 'square', 0.055, i * 0.03); hiss(v, 0.16, 0.12, 'highpass', 3000, 6000); },
    band(v) { [[60, 0], [64, 0.02], [67, 0.04], [72, 0.12]].forEach(([n, d]) => { tone(v, NOTE(n), NOTE(n), 0.26, 'sawtooth', 0.05, d, 0.03); tone(v, NOTE(n), NOTE(n), 0.26, 'triangle', 0.09, d, 0.02); }); tone(v, 120, 50, 0.16, 'sine', 0.3); },
    foam(v) { hiss(v, 0.35, 0.13, 'bandpass', 900, 2600, 0.8, 0, 0.05); for (let i = 0; i < 3; i++) tone(v, r(300, 500), r(700, 900), 0.05, 'sine', 0.04, r(0, 0.25)); },
    drone(v) { tone(v, 210, 240, 0.25, 'sawtooth', 0.035, 0, 0.05); tone(v, 700, 340, 0.18, 'sine', 0.07, 0.08); },
    slip(v) { tone(v, 500, 1500, 0.22, 'sine', 0.13); tone(v, 190, 90, 0.12, 'triangle', 0.22, 0.22); },
    push(v) { hiss(v, 0.22, 0.13, 'bandpass', 500, 1500, 0.9); },
    clang(v) { bell(v, 620, 0.12, 0, 0.45); hiss(v, 0.05, 0.12, 'highpass', 3000, 2500); },
    hit(v) { tone(v, 260, 170, 0.06, 'triangle', 0.13); hiss(v, 0.04, 0.06, 'bandpass', 1600, 900, 2); },
    pop(v) { tone(v, 500, 1100, 0.03, 'sine', 0.2); hiss(v, 0.05, 0.25, 'highpass', 1800, 1200); },
    burst(v) { hiss(v, 0.32, 0.42, 'lowpass', 3200, 160); tone(v, 220, 50, 0.32, 'sine', 0.45); tone(v, 900, 300, 0.12, 'triangle', 0.1); },
    // the zombies
    uuh(v) { voice(v, r(100, 118), r(82, 92), r(0.5, 0.75), 0.42, [340, 800], [480, 1050]); },
    yawn(v) { voice(v, 135, 190, 0.35, 0.36, [350, 800], [800, 1250]); voice(v, 190, 78, 0.6, 0.34, [800, 1250], [320, 760], 0.33); [0.2, 0.32, 0.44].forEach((d, i) => tone(v, 1600 - i * 200, 1700 - i * 200, 0.12, 'sine', 0.035, d)); },
    bang(v) { tone(v, r(170, 210), 85, 0.11, 'square', 0.08); tone(v, 130, 60, 0.13, 'sine', 0.3); hiss(v, 0.07, 0.13, 'bandpass', 1100, 500, 1.5); },
    jump(v) { tone(v, 240, 780, 0.2, 'triangle', 0.13); },
    cured(v) { tune(v, [76, 79, 84, 88], 0.06, 0.12, 0.3); },
    // the school
    break(v) { for (let i = 0; i < 4; i++) { tone(v, r(150, 260), 60, 0.14, 'square', 0.08, i * 0.06); hiss(v, 0.12, 0.2, 'bandpass', r(700, 1900), 400, 1.2, i * 0.06); } tone(v, 100, 40, 0.35, 'sine', 0.4); },
    creak(v) { tone(v, 180, 330, 0.28, 'sawtooth', 0.05, 0, 0.05); tone(v, 420, 260, 0.2, 'sawtooth', 0.035, 0.2, 0.04); hiss(v, 0.3, 0.08, 'bandpass', 900, 1700, 5, 0.03, 0.05); },
    hammer(v) { [0, 0.13, 0.26].forEach((d) => { tone(v, 900, 620, 0.05, 'triangle', 0.18, d); hiss(v, 0.04, 0.15, 'bandpass', 2600, 1800, 2, d); }); },
    build(v) { tone(v, 300, 190, 0.08, 'triangle', 0.24); hiss(v, 0.06, 0.16, 'bandpass', 1500, 900, 1.5); bar(v, NOTE(72), 0.13, 0.08); bar(v, NOTE(79), 0.13, 0.15); },
    upgrade(v) { tune(v, [67, 72, 76, 79], 0.065, 0.16, 0.35); },
    sell(v) { bar(v, NOTE(76), 0.13); bar(v, NOTE(69), 0.13, 0.08); clinks(v, 3, 0.1); },
    parts(v) { clinks(v, 2, 0); },
    // a box of parts comes over the fence and lands
    supplies(v) { tone(v, 1100, 380, 0.7, 'sine', 0.07, 0, 0.05); tone(v, 120, 45, 0.3, 'sine', 0.5, 0.8); hiss(v, 0.16, 0.3, 'lowpass', 1400, 300, 1, 0.8); clinks(v, 9, 0.88); },
    through(v) { tone(v, 415, 392, 0.18, 'triangle', 0.2); tone(v, 311, 262, 0.4, 'triangle', 0.2, 0.17); tone(v, 100, 60, 0.3, 'sine', 0.3); },
    mop(v) { [0, 0.16, 0.32].forEach((d, i) => hiss(v, 0.15, 0.17, 'bandpass', i % 2 ? 1500 : 800, i % 2 ? 700 : 1700, 1.4, d, 0.05)); },
    // the day
    horn(v) { [[196, 0, 0.22], [196, 0.26, 0.12], [294, 0.4, 0.5]].forEach(([f, d, l]) => { tone(v, f, f, l, 'sawtooth', 0.07, d, 0.03); tone(v, f * 1.5, f * 1.5, l, 'triangle', 0.08, d, 0.03); }); },
    lastwave(v) { [0, 0.3, 0.6].forEach((d, i) => { tone(v, 196 + i * 65, 196 + i * 65, 0.27, 'sawtooth', 0.08, d, 0.03); tone(v, 98, 60, 0.2, 'sine', 0.35, d); }); },
    clear(v) { tune(v, [72, 76, 79], 0.08, 0.16, 0.35); },
    bell(v) { for (let i = 0; i < 11; i++) bell({ vol: v.vol, delay: v.delay }, 1480, 0.07, i * 0.075, 0.5); },
    won(v) { tune(v, [67, 72, 76, 79, 0, 76, 79, 84], 0.12, 0.2, 0.5); [60, 64, 67].forEach((n) => tone(v, NOTE(n), NOTE(n), 1.1, 'triangle', 0.06, 0.84, 0.04)); },
    lost(v) { [[64, 0], [63, 0.26], [62, 0.52]].forEach(([n, d]) => { tone(v, NOTE(n - 12), NOTE(n - 12), 0.24, 'sawtooth', 0.06, d, 0.03); tone(v, NOTE(n - 12), NOTE(n - 12), 0.24, 'triangle', 0.13, d, 0.03); }); tone(v, NOTE(49), NOTE(47), 0.8, 'sawtooth', 0.06, 0.8, 0.04); tone(v, NOTE(49), NOTE(47), 0.8, 'triangle', 0.14, 0.8, 0.04); },
    star(v) { bar(v, NOTE(84), 0.2, 0, 0.5); bell(v, NOTE(96), 0.05, 0.03, 0.7); },
    // the teachers
    sticky(v) { hiss(v, 0.1, 0.18, 'highpass', 4200, 3000); for (let i = 0; i < 5; i++) tone(v, r(140, 220), r(320, 460), 0.1, 'sine', 0.12, 0.1 + i * 0.07); },
    repair(v) { RECIPES.hammer(v); tune({ vol: v.vol, pitch: v.pitch, delay: (v.delay || 0) + 0.35 }, [72, 79], 0.07, 0.15); },
    soup(v) { bell(v, 420, 0.12, 0, 0.6); for (let i = 0; i < 4; i++) tone(v, r(200, 300), r(380, 520), 0.08, 'sine', 0.09, 0.15 + i * 0.08); },
    surge(v) { tone(v, 110, 880, 0.55, 'sawtooth', 0.05); tone(v, 220, 1760, 0.55, 'triangle', 0.09); RECIPES.zap({ vol: v.vol, delay: (v.delay || 0) + 0.5 }); },
    // the bosses
    strongman(v) { voice(v, 95, 70, 0.8, 0.6, [420, 900], [300, 700]); tone(v, 90, 35, 0.45, 'sine', 0.5, 0.45); },
    bus(v) { [0, 0.28].forEach((d) => [349, 440].forEach((f) => tone(v, f, f, 0.2 + d, 'sawtooth', 0.075, d, 0.01))); },
    rockstar(v) { [82, 123, 165, 247].forEach((f, i) => { tone(v, f, f * 0.99, 1.1, 'sawtooth', 0.07, i * 0.02); tone(v, f * 1.005, f, 0.9, 'square', 0.03, i * 0.02); }); },
    digger(v) { hiss(v, 0.8, 0.22, 'lowpass', 260, 420, 2, 0, 0.08); for (let i = 0; i < 6; i++) tone(v, 65, 50, 0.09, 'square', 0.09, i * 0.12); },
    circus(v) { [72, 71, 70, 71, 72, 71, 70, 67].forEach((n, i) => tone(v, NOTE(n), NOTE(n), 0.1, 'square', 0.045, i * 0.09)); tone(v, 90, 40, 0.3, 'sine', 0.4, 0.75); },
    mayor(v) { [[67, 0], [67, 0.16], [72, 0.32], [76, 0.62]].forEach(([n, d]) => { tone(v, NOTE(n), NOTE(n), 0.28, 'sawtooth', 0.055, d, 0.02); tone(v, NOTE(n) / 2, NOTE(n) / 2, 0.28, 'triangle', 0.09, d, 0.02); }); },
    cancel(v) { tone(v, 700, 140, 0.35, 'triangle', 0.18); RECIPES.pop({ vol: v.vol, delay: (v.delay || 0) + 0.02 }); },
    // a boss is at the door: a siren, twice up and down
    alarm(v) { [0, 0.42].forEach((d) => { tone(v, 520, 1040, 0.2, 'sawtooth', 0.075, d, 0.02); tone(v, 1040, 520, 0.2, 'sawtooth', 0.075, d + 0.2, 0.02); tone(v, 260, 520, 0.2, 'triangle', 0.14, d, 0.02); tone(v, 520, 260, 0.2, 'triangle', 0.14, d + 0.2, 0.02); }); },
    // a move is coming (a stone now!), what the moves are, the end of a boss
    warn(v) { [0, 0.16, 0.32].forEach((d, i) => { tone(v, 520 + i * 130, 560 + i * 130, 0.12, 'square', 0.07, d, 0.008); tone(v, 1040 + i * 260, 1100 + i * 260, 0.12, 'triangle', 0.06, d, 0.008); }); },
    drum(v) { for (let i = 0; i < 12; i++) { hiss(v, 0.05, 0.06 + i * 0.012, 'bandpass', 1900, 1300, 1.2, i * 0.07); tone(v, 190, 150, 0.05, 'triangle', 0.05 + i * 0.008, i * 0.07); } },
    cannon(v) { tone(v, 170, 34, 0.5, 'sine', 0.55); hiss(v, 0.35, 0.4, 'lowpass', 2400, 140); tone(v, 500, 1300, 0.5, 'sine', 0.05, 0.08, 0.05); },
    bossdown(v) { tone(v, 520, 90, 0.5, 'triangle', 0.16); tone(v, 110, 40, 0.4, 'sine', 0.45, 0.42); tune({ vol: v.vol, delay: (v.delay || 0) + 0.6 }, [67, 71, 74, 79, 0, 79], 0.09, 0.17, 0.5); },
    // the masteries
    magnet(v) { tone(v, 90, 420, 0.3, 'sawtooth', 0.05, 0, 0.08); tone(v, 180, 860, 0.3, 'sine', 0.08, 0, 0.08); bell(v, 720, 0.11, 0.34, 0.4); },
    boing(v) { for (let i = 0; i < 5; i++) tone(v, 300 - i * 25, 520 - i * 50, 0.07, 'triangle', 0.17 / (1 + i * 0.6), i * 0.065); },
    geyser(v) { hiss(v, 0.6, 0.26, 'bandpass', 500, 3000, 0.7, 0, 0.09); for (let i = 0; i < 6; i++) tone(v, r(260, 420), r(700, 1200), 0.07, 'sine', 0.07, i * 0.07); },
    net(v) { hiss(v, 0.24, 0.16, 'bandpass', 2400, 600, 1.2); tone(v, 420, 200, 0.12, 'triangle', 0.12, 0.2); },
    cough(v) { [0, 0.17].forEach((d) => { hiss(v, 0.09, 0.2, 'bandpass', 900, 500, 1.6, d); tone(v, 190, 110, 0.09, 'sawtooth', 0.04, d); }); },
    // the last morning
    dawn(v) { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => { bar(v, NOTE(n), 0.13, i * 0.13, 0.9); tone(v, NOTE(n), NOTE(n), 1.5, 'triangle', 0.035, i * 0.13, 0.12); }); },
    heli(v) { for (let i = 0; i < 26; i++) { const q = Math.min(1, 0.25 + i / 14) * (i > 20 ? (26 - i) / 6 : 1); hiss(v, 0.07, 0.2 * q, 'lowpass', 420, 160, 1, i * 0.1); tone(v, 82, 66, 0.06, 'sine', 0.24 * q, i * 0.1); } },
    dose(v) { tone(v, 700, 1400, 0.08, 'sine', 0.12); bar(v, NOTE(88), 0.13, 0.05, 0.3); bar(v, NOTE(91), 0.09, 0.11, 0.3); },
    // the screens
    tap(v) { tone(v, 900, 1150, 0.035, 'sine', 0.09); },
    pick(v) { bar(v, NOTE(79), 0.12, 0, 0.16); },
    page(v) { hiss(v, 0.18, 0.1, 'bandpass', 1600, 3400, 0.8, 0, 0.04); },
    refuse(v) { tone(v, 210, 180, 0.09, 'triangle', 0.17); tone(v, 170, 140, 0.13, 'triangle', 0.17, 0.1); },
    buy(v) { tune(v, [74, 79, 83], 0.07, 0.16, 0.4); clinks(v, 2, 0.15); },
    dice(v) { for (let i = 0; i < 6; i++) { tone(v, r(500, 1200), 400, 0.03, 'square', 0.04, i * 0.055 + r(0, 0.02)); hiss(v, 0.025, 0.12, 'bandpass', 2600, 1800, 2, i * 0.055); } bar(v, NOTE(84), 0.13, 0.4); }
  };
  // how loud each one is beside the others: what is heard all the time is quiet, what matters is loud. Measured by
  // tools/sound-check.js (its last column); a new recipe gets a line here.
  const LEVEL = {
    throw: 12.0, sling: 5.0, knock: 3.6, dizzy: 2.3, chalk: 10.0, tennis: 3.0, lob: 2.3, splash: 2.4, book: 1.4,
    zap: 3.5, band: 1.0, foam: 2.5, drone: 1.8, slip: 1.3, push: 10.0, clang: 1.8, hit: 5.0, pop: 5.4, burst: 1.2,
    uuh: 1.0, yawn: 1.5, bang: 1.8, jump: 3.5, cured: 1.3, hammer: 2.4, build: 1.1, upgrade: 1.2, sell: 1.4, parts: 3.0,
    through: 1.5, mop: 5.9, horn: 2.6, lastwave: 1.0, clear: 0.9, bell: 1.9, won: 1.1, lost: 1.5, star: 1.4,
    sticky: 2.0, repair: 1.4, soup: 2.0, surge: 2.4, strongman: 0.5, bus: 3.5, rockstar: 1.9, digger: 4.1, circus: 0.8,
    mayor: 3.9, cancel: 2.5, tap: 7.5, pick: 3.5, page: 5.0, refuse: 1.7, buy: 1.1, warn: 2.6, drum: 3.2, cannon: 1.1, bossdown: 1.1,
    magnet: 2.6, boing: 4.0, geyser: 3.0, net: 2.8, cough: 5.0, dawn: 1.0, heli: 2.4, dose: 1.6, dice: 1.1, break: 1.4, creak: 5.0,
    alarm: 2.3, supplies: 0.6
  };
  function clinks(v, n, delay) {
    for (let i = 0; i < n; i++) { const f = r(2100, 3100); tone(v, f, f * 0.97, 0.07, 'triangle', 0.06, delay + i * 0.05); tone(v, f * 1.52, f * 1.5, 0.05, 'sine', 0.03, delay + i * 0.05); }
  }

  function play(name, opts) {
    const f = RECIPES[name];
    if (!f || !on || hidden || !ctx || ctx.state === 'closed') return false;
    const o = opts || {};
    f({ vol: (o.vol === undefined ? 1 : o.vol) * (LEVEL[name] || 1), pitch: o.pitch, delay: o.delay, take: o.take });
    return true;
  }

  // ---------- the music: eight bars that never play quite the same, scheduled a little ahead ----------
  const Music = (() => {
    const BEAT = 60 / 104 / 2;                                   // an eighth
    const CHORDS = [[48, 64, 67, 72], [45, 60, 64, 69], [41, 60, 65, 69], [43, 59, 62, 67], [48, 64, 67, 72], [40, 59, 64, 67], [41, 60, 65, 72], [43, 62, 67, 71]];
    const MOTIF = [[1, 0, 2, 3, 0, 2, 1, 0], [3, 0, 2, 0, 1, 2, 0, 0], [1, 2, 3, 0, 3, 2, 0, 1], [2, 0, 1, 0, 3, 0, 0, 0]];
    let timer = 0, next = 0, step = 0, level = 0;
    function tick() {
      if (!ctx || ctx.state !== 'running') return;
      if (next < ctx.currentTime) next = ctx.currentTime + 0.08;
      while (next < ctx.currentTime + 0.35) {
        const barNo = Math.floor(step / 8) % 8, i = step % 8, chord = CHORDS[barNo], round = Math.floor(step / 64);
        const v = { delay: next - ctx.currentTime, vol: 1 };
        const m = MOTIF[(barNo + round) % 4][i];
        if (m && Math.random() < 0.86) bar(v, NOTE(chord[m] + 12), 0.032, 0, 0.42, musicBus);
        if (i === 0 || (i === 4 && barNo % 2)) tone(v, NOTE(chord[0]), NOTE(chord[0]), BEAT * 3, 'triangle', 0.05, 0, 0.012, musicBus);
        if (i === 3 && round % 2) bar(v, NOTE(chord[2]), 0.018, 0, 0.3, musicBus);
        next += BEAT; step++;
      }
    }
    // level: 1 in the menus, lower during a day, 0 off
    function set(l) {
      level = l;
      if (!ctx) return;
      musicBus.gain.setTargetAtTime(l, ctx.currentTime, 0.4);
      if (l > 0 && !timer) { next = 0; timer = setInterval(tick, 120); }
      if (l === 0 && timer) { clearInterval(timer); timer = 0; }
    }
    return { set, wake() { set(level); } };
  })();

  // the first touch, click or key starts the engine; the later ones wake it when a phone has put it to sleep
  const wake = () => { if (on && ensure()) Music.wake(); };
  for (const e of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(e, wake, { capture: true, passive: true });

  return {
    play, set, wake, pause, resume, names: Object.keys(RECIPES), music: (l) => Music.set(l),
    get on() { return on; }, get ctx() { return ctx; },
    // for tools/sound-check.js: plays into an offline context
    _use(c) { on = true; hidden = false; ensure(c); }
  };
})();
