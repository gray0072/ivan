'use strict';

// Vesper Drive — the held sounds of a drive, synthesised on any audio context: the engine, the turbo, tyres and road, wind, nitro, rain.
// heldSounds(ctx, out, rnd) → { car(state, at), rival(state, at), rain(k, at), quiet(at) }. `at` (s of the context, default now) lets
// tools/sound-check.js write a whole drive ahead of an offline rendering. Used by core/audio.js.
//
// An engine is a loop made by code: eight working cycles of soft exhaust pulses, one per cylinder, a little uneven like real ones; the
// loop is played faster with the rpm. Two loops, pulling and coasting, are cross-faded by the load, and a low-pass opens with it, so
// the ear is never hit by the highest harmonics however long the drive is. An electric car is three sine tones and a quiet whirr.

const VOICES = {
  //        cylinders, how uneven they fire, length of a pulse (share of a firing), rpm at 0 and 1, low-pass at rest and at full load, volume
  four: { cyl: 4, uneven: 0.10, len: 0.62, lo: 950, hi: 6900, cut: [420, 2300], vol: 0.40, sub: 0.35 },
  six: { cyl: 6, uneven: 0.06, len: 0.70, lo: 850, hi: 6700, cut: [440, 2500], vol: 0.37, sub: 0.28 },
  eight: { cyl: 8, uneven: 0.34, len: 0.85, lo: 720, hi: 5900, cut: [340, 1900], vol: 0.40, sub: 0.5 },
  electric: { cyl: 0, lo: 0, hi: 1, cut: [900, 2600], vol: 0.17, sub: 0 }
};
// the road under the wheels: rolling noise [low-pass Hz, volume], sliding noise [band Hz, Q, volume, share of the tone]
const ROADS = {
  asphalt: { roll: [420, 0.10], skid: [980, 3.2, 0.20, 1] }, wet: { roll: [2400, 0.10], skid: [1900, 0.8, 0.13, 0.15] }, cobble: { roll: [300, 0.30], skid: [760, 2, 0.20, 0.5] },
  concrete: { roll: [560, 0.13], skid: [1080, 3, 0.20, 1] }, gravel: { roll: [1500, 0.24], skid: [1300, 0.6, 0.30, 0] }, dirt: { roll: [620, 0.24], skid: [800, 0.6, 0.28, 0] },
  grass: { roll: [480, 0.16], skid: [560, 0.6, 0.20, 0] }, sand: { roll: [900, 0.18], skid: [1100, 0.5, 0.24, 0] }, metal: { roll: [700, 0.24], skid: [1250, 4, 0.18, 0.8] }, seabed: { roll: [800, 0.22], skid: [900, 0.5, 0.26, 0] }
};

function heldSounds(ctx, out, rnd = Math.random) {
  const SR = ctx.sampleRate, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const now = (at) => (at === undefined ? ctx.currentTime : at);
  const glide = (p, v, at, t = 0.05) => p.setTargetAtTime(v, at, t);
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filter = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const loop = (buffer, to, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(0, rnd() * buffer.duration * 0.9); return s; };
  const tone = (type, f, to) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; };

  // two seconds of noise whose end meets its beginning
  const noise = (() => {
    const n = SR * 2, m = 2048, b = ctx.createBuffer(1, n, SR), d = b.getChannelData(0), raw = new Float32Array(n + m);
    for (let i = 0; i < raw.length; i++) raw[i] = rnd() * 2 - 1;
    for (let i = 0; i < n; i++) d[i] = i < m ? raw[i] * (i / m) + raw[n + i] * (1 - i / m) : raw[i];
    return b;
  })();

  // ---------- the loops of an engine ----------
  const LOOP_RPM = 3000, CYCLES = 8, loops = {};
  function engineLoop(name, load) {
    const key = name + load;
    if (loops[key]) return loops[key];
    const v = VOICES[name], cycle = SR * 120 / LOOP_RPM, n = Math.round(cycle * CYCLES), x = new Float32Array(n), fire = cycle / v.cyl;
    // each cylinder has its own strength and moment, the same in every cycle; a breath of chance on top
    const own = Array.from({ length: v.cyl }, (_, i) => ({ k: 1 - v.uneven * (i % 2 ? 0.9 : 0.1) - v.uneven * 0.4 * rnd(), t: (rnd() - 0.5) * v.uneven * 0.35 * fire }));
    for (let c = 0; c < CYCLES; c++) for (let i = 0; i < v.cyl; i++) {
      const at = c * cycle + i * fire + own[i].t, k = own[i].k * (0.95 + rnd() * 0.1), len = fire * v.len * (load ? 1 : 1.25), body = load ? 1.7 : 1.15;
      for (let j = 0; j < len * 2.2; j++) {
        const u = j / len, p = u < 1 ? Math.sin(Math.PI * Math.pow(u, 0.7)) : -0.42 * Math.sin(Math.PI * (u - 1) / 1.2) * Math.exp(-(u - 1) * 1.6);
        x[(Math.floor(at + j) % n + n) % n] += k * (p + (load ? 0.16 : 0.05) * Math.sin(2 * Math.PI * u * body * 1.5) * Math.exp(-u * 2.2));
      }
    }
    let mean = 0, pow = 0;
    for (let i = 0; i < n; i++) mean += x[i] / n;
    for (let i = 0; i < n; i++) { x[i] -= mean; pow += x[i] * x[i] / n; }
    const b = ctx.createBuffer(1, n, SR), d = b.getChannelData(0), k = 0.25 / Math.sqrt(pow);
    for (let i = 0; i < n; i++) { const y = x[i] * k; d[i] = y / (1 + Math.abs(y) * 0.5); }
    return (loops[key] = b);
  }

  // one engine on its own little desk; full = the player's (both loops, the sub tone), else one loop
  function engine(name, full, to) {
    const v = VOICES[name], g = gain(0, to), low = filter('lowpass', v.cut[0], 0.5, g), all = [];
    const e = { name, v, g, low, all };
    if (v.cyl) {
      e.pull = gain(0, low); e.coast = gain(0.8, low);
      e.a = loop(engineLoop(name, 1), e.pull); all.push(e.a);
      if (full) { e.b = loop(engineLoop(name, 0), e.coast); e.sub = gain(0, low); e.s = tone('sine', 40, e.sub); all.push(e.b, e.s); }
    } else {
      e.t1 = tone('sine', 90, gain(0.5, low)); e.t2 = tone('sine', 180, gain(0.26, low)); e.g3 = gain(0.06, low); e.t3 = tone('triangle', 540, e.g3);
      e.whirr = gain(0.05, low); e.n = loop(noise, filter('bandpass', 900, 1.4, e.whirr)); all.push(e.t1, e.t2, e.t3, e.n);
    }
    return e;
  }
  function drive(e, rpm, load, vol, at) {
    const v = e.v;
    if (v.cyl) {
      const real = v.lo + (v.hi - v.lo) * rpm, rate = real / LOOP_RPM;
      glide(e.a.playbackRate, rate, at, 0.035);
      glide(e.pull.gain, e.b ? 0.25 + 0.75 * load : 0.9, at); glide(e.coast.gain, 0.95 - 0.75 * load, at);
      if (e.b) { glide(e.b.playbackRate, rate, at, 0.035); glide(e.s.frequency, real / 120 * v.cyl / 2, at, 0.035); glide(e.sub.gain, v.sub * (0.5 + 0.5 * load) * (1 - rpm * 0.6), at); }
      glide(e.low.frequency, v.cut[0] + (v.cut[1] - v.cut[0]) * clamp(0.12 + rpm * 0.42 + load * 0.46, 0, 1), at, 0.07);
      glide(e.g.gain, vol * v.vol * (0.34 + load * 0.42 + rpm * 0.24), at, 0.06);
    } else {
      const f = 70 + 520 * Math.pow(rpm, 0.85);
      glide(e.t1.frequency, f, at); glide(e.t2.frequency, f * 1.5, at); glide(e.t3.frequency, f * 3.02, at); glide(e.g3.gain, 0.02 + 0.07 * load, at);
      glide(e.whirr.gain, 0.02 + 0.10 * rpm, at); glide(e.low.frequency, v.cut[0] + (v.cut[1] - v.cut[0]) * rpm, at);
      glide(e.g.gain, vol * v.vol * (0.10 + load * 0.5 + rpm * 0.45), at, 0.08);
    }
  }
  function drop(e, at) { glide(e.g.gain, 0, at, 0.05); e.all.forEach((s) => s.stop(at + 0.4)); }

  // ---------- everything else: made at the first use, then only turned ----------
  let own = null, other = null, rest = null, rainG = null;
  function desk() {
    const r = {};
    // the turbo: a narrow breath that climbs with the boost, and a faint tone inside it
    r.turboG = gain(0, out); r.turboF = filter('bandpass', 2000, 9, r.turboG); loop(noise, r.turboF);
    r.turboT = gain(0, out); r.turboO = tone('sine', 2000, r.turboT);
    r.rollG = gain(0, out); r.rollF = filter('lowpass', 400, 0.4, r.rollG); loop(noise, r.rollF, 0.8);
    // cobbles and plates knock in time with the wheels
    r.beat = gain(0, r.rollG.gain); r.beatO = tone('triangle', 8, r.beat);
    r.skidG = gain(0, out); r.skidF = filter('bandpass', 900, 3, r.skidG); loop(noise, r.skidF, 1.1);
    // rubber sings: two tones a rough interval apart, their pitch shaken by a slow noise
    r.singG = gain(0, out); const sf = filter('lowpass', 1700, 0.6, r.singG); r.sing1 = tone('triangle', 620, sf); r.sing2 = tone('triangle', 655, sf);
    r.shake = gain(26, r.sing1.frequency); r.shake.connect(r.sing2.frequency); loop(noise, filter('lowpass', 14, 0.5, r.shake), 0.6);
    r.windG = gain(0, out); const wf = filter('lowpass', 1500, 0.4, r.windG); r.windF = filter('bandpass', 400, 0.6, wf); loop(noise, r.windF, 0.9);
    r.nitroG = gain(0, out); r.nitroF = filter('bandpass', 700, 0.7, r.nitroG); loop(noise, r.nitroF, 1.2);
    return r;
  }

  // state: { voice, rpm 0…1, load 0…1, boost 0…1, big, nitro, speed m/s, slip 0…1, surface, wet, air }
  function car(st, t) {
    const at = now(t);
    if (own && own.name !== st.voice) { drop(own, at); own = null; }
    if (!own) own = engine(VOICES[st.voice] ? st.voice : 'four', true, out);
    if (!rest) rest = desk();
    const rpm = clamp(st.rpm, 0, 1), v = st.speed || 0, r = rest, fast = clamp(v / 75, 0, 1), R = ROADS[st.wet > 0.4 && (st.surface === 'asphalt' || st.surface === 'concrete') ? 'wet' : st.surface] || ROADS.asphalt;
    drive(own, rpm, clamp(st.load || 0, 0, 1), 1, at);
    const b = own.v.cyl ? clamp(st.boost || 0, 0, 1) : 0, f = (st.big ? 1500 : 2100) + (st.big ? 1500 : 1700) * b;
    glide(r.turboF.frequency, f, at, 0.12); glide(r.turboO.frequency, f, at, 0.12); glide(r.turboG.gain, 0.16 * b * b, at, 0.1); glide(r.turboT.gain, 0.006 * b * b, at, 0.1);
    const roll = st.air ? 0 : R.roll[1] * Math.pow(clamp(v / 40, 0, 1), 0.8);
    glide(r.rollF.frequency, R.roll[0] * (0.6 + fast * 0.9), at, 0.1); glide(r.rollG.gain, roll, at, 0.08);
    const knock = st.surface === 'cobble' || st.surface === 'metal';
    glide(r.beat.gain, knock ? roll * 0.55 : 0, at, 0.1); glide(r.beatO.frequency, clamp(v * 1.7, 3, 46), at, 0.1);
    const s = clamp(((st.slip || 0) - 0.12) / 0.7, 0, 1) * clamp(v / 6, 0, 1), sing = s * R.skid[3];
    glide(r.skidF.frequency, R.skid[0] * (0.85 + 0.3 * s), at); glide(r.skidF.Q, R.skid[1], at); glide(r.skidG.gain, R.skid[2] * s, at, 0.06);
    glide(r.sing1.frequency, 560 + 190 * s, at, 0.1); glide(r.sing2.frequency, 590 + 205 * s, at, 0.1); glide(r.singG.gain, 0.045 * sing * sing, at, 0.07);
    glide(r.windG.gain, 0.30 * fast * fast, at, 0.15); glide(r.windF.frequency, 280 + 620 * fast, at, 0.15);
    glide(r.nitroG.gain, st.nitro ? 0.17 : 0, at, st.nitro ? 0.07 : 0.16); glide(r.nitroF.frequency, st.nitro ? 1100 : 500, at, 0.25);
  }
  function rival(st, t) {
    const at = now(t);
    if (other && (!st || other.name !== st.voice)) { drop(other, at); other = null; }
    if (!st) return;
    if (!other) { const p = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1, out); if (p.pan) p.connect(out); other = engine(VOICES[st.voice] ? st.voice : 'four', false, p); other.p = p; }
    drive(other, clamp(st.rpm, 0, 1), 0.7, 0.5 * st.volume, at);
    if (other.p.pan) glide(other.p.pan, st.pan, at, 0.1);
  }
  function rain(k, t) {
    if (!rainG) { if (k <= 0) return; rainG = gain(0, out); loop(noise, filter('highpass', 900, 0.4, filter('lowpass', 5200, 0.3, rainG))); }
    glide(rainG.gain, 0.045 * k, now(t), 0.5);
  }
  function quiet(t) {
    const at = now(t);
    if (own) { drop(own, at); own = null; }
    if (other) { drop(other, at); other = null; }
    if (rest) for (const k of ['turboG', 'turboT', 'rollG', 'beat', 'skidG', 'singG', 'windG', 'nitroG']) { rest[k].gain.cancelScheduledValues(at); glide(rest[k].gain, 0, at, 0.05); }
    rain(0, at);
  }
  return { car, rival, rain, quiet };
}
