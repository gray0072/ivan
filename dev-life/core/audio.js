'use strict';

// Dev Life — core/audio.js: the audio engine. All sound is generated with Web Audio (no audio files): soft effects
// (keys, a ping, coins, coffee, the cat, a chime, the birthday tune, a door, steps, the PC's POST beeps and its fans,
// a snap, a shutter, a gentle bonk) and a generated lo-fi loop (Rhodes-like FM chords, a soft swung drum, vinyl
// crackle; calmer at night, the key by the chapter, seeded so it never repeats exactly, scheduled ahead by a
// lookahead timer). Played by ui/sounds.js (the game's events) and the screens. Owner: session 5 · track D (sound).
// Contract: spec/contracts.md › Settings (devLife.sound, devLife.settings.music); the numbers: constants.js › sound.
//
// The Sound rule (AGENTS.md): every effect and the music go through ONE master gain into the speakers; Sound Off sets
// it to 0 at once (no flag checked per sound). The setting is read when this file loads, before any sound, so a game
// switched off is silent from its first frame. The AudioContext is made on the first user gesture (pointer, key,
// touch — browsers allow no sound before one) and suspended while the page is hidden.
//
//   destination ← master (1 / 0) ← bus (a soft compressor) ← sfx (SOUND_SFX_VOL) ← one gain per effect played
//                                                          ← music (SOUND_MUSIC_VOL / 0) ← the chords' low-pass, the
//                                                            drums' low-pass, the vinyl crackle
//
//   AudioEngine.init()              arms the gesture and visibility listeners (done when this file loads; again: no-op)
//   AudioEngine.setSound(on)        the master to 1 / 0 at once (PauseMenu.setSound stores the setting and calls this)
//   AudioEngine.setMusic(on)        the music's bus fades in / out, the loop's scheduler starts / stops
//   AudioEngine.play(id, opts) → bool   an effect now (false before the first gesture); the ids: AudioEngine.ids()
//   AudioEngine.setScene({ hour, chapter, seed })   the loop's mood (hour of day 0..23) and key (chapter 1..7), from
//                                   the next phrase on
//   AudioEngine.state() → 'none' | 'running' | 'suspended' | 'closed' · ready() · sound() · music() · musicStats()
//   AudioEngine.render(id, opts) → Promise<{ peak, rms, seconds, length }>   an effect rendered offline (the checks)
//   AudioEngine.renderMusic(bars, scene, opts) → Promise<{ peak, rms, bpm, key, mood, counts, notes }>   the loop offline
//   AudioEngine.nodes() → { ctx, master, bus, sfx, music }      for tools/sound-check.js
//   effect opts: { at: seconds from now, n: count (typing, coinsIn, steps), code: a POST light (post, boot), ok (boot),
//                  soft · low (ping), big (levelUp), knock (door), down (fan) }

const AudioEngine = (() => {
  const hasDom = typeof window !== 'undefined' && typeof document !== 'undefined';
  let ctx = null, master = null, bus = null, sfx = null, music = null;
  let armed = false;
  // read before any sound: a game switched off stays silent from its first frame
  let soundOn = readSound(), musicOn = readMusic();

  function readSound() {
    try { return typeof Store === 'undefined' || Store.get(KEYS.sound) !== 'off'; } catch (e) { return true; }
  }
  function readMusic() {
    try { const s = typeof Store === 'undefined' ? null : Store.json(KEYS.settings, {}); return !s || s.music !== false; } catch (e) { return true; }
  }

  // ---------- the context and the buses ----------

  function makeGraph(c, on) {
    const g = {};
    g.master = c.createGain();
    g.master.gain.value = on ? 1 : 0;
    g.master.connect(c.destination);
    g.bus = c.createDynamicsCompressor();
    g.bus.threshold.value = -16;
    g.bus.knee.value = 12;
    g.bus.ratio.value = 3;
    g.bus.attack.value = 0.01;
    g.bus.release.value = 0.25;
    g.bus.connect(g.master);
    g.sfx = c.createGain();
    g.sfx.gain.value = SOUND_SFX_VOL;
    g.sfx.connect(g.bus);
    g.music = c.createGain();
    g.music.gain.value = 0;
    g.music.connect(g.bus);
    return g;
  }

  function create() {
    if (ctx || !hasDom) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { ctx = null; return null; }
    const g = makeGraph(ctx, soundOn);
    master = g.master; bus = g.bus; sfx = g.sfx; music = g.music;
    // the loop follows the context: running → it plays; suspended (hidden, interrupted) → its scheduler stops
    ctx.addEventListener('statechange', () => Music.sync());
    // iOS: a silent buffer played inside the gesture opens the output
    try { const b = ctx.createBufferSource(); b.buffer = ctx.createBuffer(1, 1, 22050); b.connect(master); b.start(0); } catch (e) { /* fine */ }
    return ctx;
  }

  function gesture() {
    create();
    if (ctx && ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
    Music.sync();
  }

  function init() {
    if (armed || !hasDom) return;
    armed = true;
    const opts = { capture: true, passive: true };
    ['pointerdown', 'mousedown', 'touchend', 'keydown'].forEach((t) => window.addEventListener(t, gesture, opts));
    // a game in the background is silent: everything is suspended while the page is hidden, and goes on after
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) ctx.suspend().catch(() => {});
      else ctx.resume().catch(() => {});
      Music.sync();
    });
  }

  function setSound(on) {
    soundOn = !!on;
    if (master) {
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(soundOn ? 1 : 0, t);
      master.gain.value = soundOn ? 1 : 0;
    }
    Music.sync();
  }

  function setMusic(on) {
    musicOn = !!on;
    Music.sync();
  }

  // ---------- the building blocks (each takes a = { c, out }: a live or an offline context, and where to go) ----------

  const noiseBufs = new WeakMap();
  function noiseBuf(c) {
    let b = noiseBufs.get(c);
    if (b) return b;
    const n = Math.floor(c.sampleRate * 1.5);
    b = c.createBuffer(1, n, c.sampleRate);
    const d = b.getChannelData(0);
    let s = 0x9e3779b9;
    for (let i = 0; i < n; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; d[i] = ((s >>> 0) / 4294967296) * 2 - 1; }
    noiseBufs.set(c, b);
    return b;
  }

  // a gain with an envelope: 0 → peak in `att`, then an exponential fall to silence at `dur`
  function envGain(a, t, att, peak, dur) {
    const g = a.c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, att + 0.005));
    g.gain.setValueAtTime(0, t + Math.max(dur, att + 0.005) + 0.01);
    return g;
  }

  // a tone: { t, f, f1 (glide to, over `glide` or the whole), dur, type, vol, att, lp (a low-pass), out }
  function tone(a, o) {
    const c = a.c, t = o.t, dur = o.dur;
    const osc = c.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f1 && o.f1 !== o.f) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t + (o.glide || dur));
    const g = envGain(a, t, o.att || 0.005, o.vol, dur);
    let last = osc;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f); last = f; }
    last.connect(g).connect(o.out || a.out);
    osc.start(t);
    osc.stop(t + dur + 0.05);
    return osc;
  }

  // filtered noise: { t, dur, vol, att, type, f, f1, q, offset (into the noise), out } → { src, f, g }
  function noise(a, o) {
    const c = a.c, t = o.t, dur = o.dur;
    const src = c.createBufferSource();
    src.buffer = noiseBuf(c);
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = o.type || 'bandpass';
    f.frequency.setValueAtTime(o.f || 1000, t);
    if (o.f1 && o.f1 !== o.f) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t + dur);
    f.Q.value = o.q || 0.8;
    const g = envGain(a, t, o.att || 0.004, o.vol, dur);
    src.connect(f).connect(g).connect(o.out || a.out);
    src.start(t, (o.offset || 0) % 1.4);
    src.stop(t + dur + 0.05);
    return { src, f, g };
  }

  // two-operator FM (a Rhodes, a bell, a coin): { t, f, ratio, index, index1, idur, dur, vol, att, tine (a second,
  // high modulator's ratio for the attack's ping), out }
  function fm(a, o) {
    const c = a.c, t = o.t, dur = o.dur;
    const car = c.createOscillator();
    car.frequency.setValueAtTime(o.f, t);
    const mod = c.createOscillator();
    mod.frequency.setValueAtTime(o.f * (o.ratio || 1), t);
    const mg = c.createGain();
    const i0 = (o.index || 1) * o.f, i1 = Math.max(0.0001, (o.index1 !== undefined ? o.index1 : 0.1) * o.f);
    mg.gain.setValueAtTime(i0, t);
    mg.gain.exponentialRampToValueAtTime(i1, t + (o.idur || dur * 0.6));
    mod.connect(mg).connect(car.frequency);
    if (o.tine) {
      const tine = c.createOscillator();
      tine.frequency.setValueAtTime(o.f * o.tine, t);
      const tg = c.createGain();
      tg.gain.setValueAtTime(o.f * 0.9, t);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      tine.connect(tg).connect(car.frequency);
      tine.start(t);
      tine.stop(t + 0.2);
    }
    const g = envGain(a, t, o.att || 0.004, o.vol, dur);
    car.connect(g).connect(o.out || a.out);
    car.start(t); mod.start(t);
    car.stop(t + dur + 0.05); mod.stop(t + dur + 0.05);
    return g;
  }

  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
  // the effects' small variety (a seeded xorshift: the offline checks hear the same sound twice)
  function jitter(seed) {
    let s = (seed >>> 0) || 1;
    return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  }

  // ---------- the effects: fn(a, t, opts, rnd) → its length in seconds ----------

  const FX = {
    // one key: a soft plastic click and a little thump
    key(a, t, o, r) {
      noise(a, { t, dur: 0.03, vol: 0.9, type: 'bandpass', f: 2200 + r() * 1600, q: 1.6 });
      tone(a, { t, f: 190 + r() * 40, f1: 90, dur: 0.05, vol: 0.5 });
      return 0.08;
    },
    // a burst of typing (n keys, a space now and then)
    typing(a, t, o, r) {
      const n = o.n || 7;
      let at = t;
      for (let i = 0; i < n; i++) {
        const space = r() < 0.15;
        noise(a, { t: at, dur: space ? 0.05 : 0.03, vol: (0.6 + r() * 0.4) * (space ? 0.7 : 1), type: 'bandpass', f: space ? 1200 : 2200 + r() * 1800, q: 1.4, offset: r() });
        tone(a, { t: at, f: space ? 120 : 180 + r() * 50, f1: 80, dur: 0.05, vol: 0.4 });
        at += 0.07 + r() * 0.11;
      }
      return at - t + 0.1;
    },
    // a notification: two soft bell notes (soft: one, quieter — a card that does not pause; low: a warning)
    ping(a, t, o) {
      const f0 = o.low ? midi(67) : midi(79), f1 = o.low ? midi(64) : midi(84);
      fm(a, { t, f: f0, ratio: 2, index: 0.6, index1: 0.05, dur: 0.7, vol: o.soft ? 0.45 : 0.8 });
      if (!o.soft) fm(a, { t: t + 0.11, f: f1, ratio: 2, index: 0.5, index1: 0.05, dur: 0.9, vol: 0.7 });
      return 1.0;
    },
    // coins into the jar: metallic clinks, rising a little, then the jar's soft thunk
    coinsIn(a, t, o, r) {
      const n = Math.max(2, Math.min(8, o.n || 4));
      let at = t;
      for (let i = 0; i < n; i++) {
        fm(a, { t: at, f: 2100 + r() * 700 + i * 60, ratio: 3.71, index: 1.2, index1: 0.05, dur: 0.28, vol: 0.55 + r() * 0.3 });
        at += 0.06 + r() * 0.07;
      }
      tone(a, { t: at, f: 160, f1: 110, dur: 0.12, vol: 0.4 });
      return at - t + 0.35;
    },
    // money out: two clinks going down and a paper swish
    coinsOut(a, t, o, r) {
      fm(a, { t, f: 2600 + r() * 200, ratio: 3.71, index: 1, index1: 0.05, dur: 0.25, vol: 0.6 });
      fm(a, { t: t + 0.09, f: 2000 + r() * 150, ratio: 3.71, index: 1, index1: 0.05, dur: 0.3, vol: 0.5 });
      noise(a, { t: t + 0.05, dur: 0.22, vol: 0.25, type: 'highpass', f: 3000, f1: 1500, att: 0.04 });
      return 0.45;
    },
    // the coffee machine: a low hum, the pour wobbling, two drips
    coffee(a, t) {
      const c = a.c;
      tone(a, { t, f: 98, dur: 1.9, vol: 0.18, type: 'sawtooth', lp: 320, att: 0.15 });
      const p = noise(a, { t: t + 0.25, dur: 1.6, vol: 0.55, type: 'bandpass', f: 650, f1: 900, q: 2.2, att: 0.2 });
      const lfo = c.createOscillator(), lg = c.createGain();
      lfo.frequency.value = 7;
      lg.gain.value = 120;
      lfo.connect(lg).connect(p.f.frequency);
      lfo.start(t + 0.25); lfo.stop(t + 1.95);
      tone(a, { t: t + 2.0, f: 1300, f1: 700, dur: 0.07, vol: 0.35 });
      tone(a, { t: t + 2.35, f: 1200, f1: 650, dur: 0.07, vol: 0.25 });
      return 2.5;
    },
    // the cat's purr: low noise trembling at ~25 Hz, breathing in and out
    purr(a, t) {
      const c = a.c;
      for (let k = 0; k < 2; k++) {
        const t0 = t + k * 1.0;
        const am = c.createGain();
        am.gain.value = 0.5;
        am.connect(a.out);
        noise(a, { t: t0, dur: 0.9, vol: k ? 0.7 : 0.9, type: 'lowpass', f: 320, q: 0.7, att: 0.25, out: am, offset: k * 0.5 });
        const lfo = c.createOscillator(), lg = c.createGain();
        lfo.frequency.value = k ? 23 : 26;
        lg.gain.value = 0.5;
        lfo.connect(lg).connect(am.gain);
        lfo.start(t0); lfo.stop(t0 + 0.95);
      }
      return 2.0;
    },
    // a short meow: a buzzy voice through two formants, the pitch up and down
    meow(a, t) {
      const c = a.c;
      const osc = c.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.linearRampToValueAtTime(780, t + 0.18);
      osc.frequency.exponentialRampToValueAtTime(430, t + 0.6);
      const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 5;
      f1.frequency.setValueAtTime(700, t); f1.frequency.linearRampToValueAtTime(1300, t + 0.2); f1.frequency.linearRampToValueAtTime(800, t + 0.6);
      const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 6; f2.frequency.value = 2400;
      const g = envGain(a, t, 0.06, 1, 0.65);
      const g2 = c.createGain(); g2.gain.value = 0.35;
      osc.connect(f1).connect(g);
      osc.connect(f2).connect(g2).connect(g);
      g.connect(a.out);
      osc.start(t); osc.stop(t + 0.7);
      return 0.7;
    },
    // a level up: a bell arpeggio (big: higher, with a soft chord under it)
    levelUp(a, t, o) {
      const notes = o.big ? [72, 76, 79, 84, 88] : [76, 79, 84];
      notes.forEach((n, i) => fm(a, { t: t + i * 0.085, f: midi(n), ratio: 2, index: 0.8, index1: 0.05, dur: 0.9, vol: 0.55 }));
      if (o.big) [60, 64, 67, 71].forEach((n) => fm(a, { t, f: midi(n), ratio: 1, index: 1.2, index1: 0.2, dur: 1.6, vol: 0.18, att: 0.08 }));
      return o.big ? 1.8 : 1.1;
    },
    // a new chapter: one slow, warm chord
    chime(a, t) {
      [60, 67, 71, 74, 76].forEach((n, i) => fm(a, { t: t + i * 0.04, f: midi(n), ratio: 1, index: 1.4, index1: 0.15, dur: 2.6, vol: 0.28, att: 0.03, tine: 14 }));
      return 2.7;
    },
    // the birthday tune on a music box (the old folk melody, public domain)
    birthday(a, t) {
      const beat = 0.3;
      const tune = [[67, 0.75], [67, 0.25], [69, 1], [67, 1], [72, 1], [71, 2], [67, 0.75], [67, 0.25], [69, 1], [67, 1], [74, 1], [72, 2]];
      let at = t;
      for (const [n, b] of tune) {
        fm(a, { t: at, f: midi(n + 12), ratio: 4.01, index: 0.5, index1: 0.02, dur: Math.max(0.5, b * beat * 1.6), vol: 0.6 });
        at += b * beat;
      }
      return at - t + 0.6;
    },
    // a door: the latch, then the soft thud of it closing (knock: three knocks — a delivery)
    door(a, t, o) {
      if (o.knock) {
        for (let i = 0; i < 3; i++) {
          tone(a, { t: t + i * 0.19, f: 150, f1: 85, dur: 0.12, vol: 0.8 });
          noise(a, { t: t + i * 0.19, dur: 0.06, vol: 0.4, type: 'lowpass', f: 900 });
        }
        return 0.7;
      }
      noise(a, { t, dur: 0.03, vol: 0.45, type: 'highpass', f: 2600 });
      tone(a, { t: t + 0.02, f: 1800, f1: 1400, dur: 0.03, vol: 0.15 });
      tone(a, { t: t + 0.28, f: 75, f1: 48, dur: 0.3, vol: 0.9 });
      noise(a, { t: t + 0.28, dur: 0.18, vol: 0.45, type: 'lowpass', f: 600, f1: 200 });
      noise(a, { t: t + 0.33, dur: 0.03, vol: 0.3, type: 'highpass', f: 2200 });
      return 0.7;
    },
    // a few quiet footsteps
    steps(a, t, o, r) {
      const n = o.n || 3;
      for (let i = 0; i < n; i++) {
        const at = t + i * (0.4 + r() * 0.06);
        noise(a, { t: at, dur: 0.1, vol: 0.7 - (i % 2) * 0.15, type: 'lowpass', f: 520, f1: 180, offset: r() });
        tone(a, { t: at, f: 95, f1: 60, dur: 0.07, vol: 0.4 });
      }
      return n * 0.45;
    },
    // the board's beep code (SOUND_POST_CODES, as ui/assembly.js names it): a soft square through a low-pass
    post(a, t, o) {
      const code = SOUND_POST_CODES[o.code || 'ok'] || '';
      const B = SOUND_POST_BEEP_S;
      let at = t;
      for (const ch of code) {
        const len = ch === 'l' ? B.l : B.s;
        const osc = a.c.createOscillator();
        osc.type = 'square';
        osc.frequency.value = B.hz;
        const f = a.c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2000;
        const g = a.c.createGain();
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(0.5, at + 0.006);
        g.gain.setValueAtTime(0.5, at + len - 0.012);
        g.gain.linearRampToValueAtTime(0, at + len);
        osc.connect(f).connect(g).connect(a.out);
        osc.start(at); osc.stop(at + len + 0.02);
        at += len + B.gap;
      }
      return at - t;
    },
    // the fans spinning up (down: winding down when the PC switches off)
    fan(a, t, o) {
      const c = a.c, dur = o.down ? 1.6 : 2.6;
      const src = c.createBufferSource(); src.buffer = noiseBuf(c); src.loop = true;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.9;
      const g = c.createGain();
      const w = c.createOscillator(); w.type = 'triangle';
      const wg = c.createGain();
      if (o.down) {
        f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(120, t + dur);
        g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        w.frequency.setValueAtTime(140, t); w.frequency.exponentialRampToValueAtTime(30, t + dur);
        wg.gain.setValueAtTime(0.12, t); wg.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      } else {
        f.frequency.setValueAtTime(150, t); f.frequency.exponentialRampToValueAtTime(1300, t + 0.6); f.frequency.exponentialRampToValueAtTime(750, t + 1.4);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.75, t + 0.5); g.gain.linearRampToValueAtTime(0.45, t + 1.4);
        g.gain.setValueAtTime(0.45, t + dur - 0.5); g.gain.linearRampToValueAtTime(0, t + dur);
        w.frequency.setValueAtTime(40, t); w.frequency.exponentialRampToValueAtTime(150, t + 0.6); w.frequency.exponentialRampToValueAtTime(120, t + 1.4);
        wg.gain.setValueAtTime(0, t); wg.gain.linearRampToValueAtTime(0.12, t + 0.5); wg.gain.setValueAtTime(0.1, t + dur - 0.5); wg.gain.linearRampToValueAtTime(0, t + dur);
      }
      src.connect(f).connect(g).connect(a.out);
      w.connect(wg).connect(a.out);
      src.start(t); src.stop(t + dur + 0.05);
      w.start(t); w.stop(t + dur + 0.05);
      return dur;
    },
    // a start: the fans, then the board's beeps (ok: one short; a failed POST: its code; no light: silence)
    boot(a, t, o) {
      const fanLen = FX.fan(a, t, {});
      const code = o.ok === false ? (o.code || null) : 'ok';
      const bg = a.c.createGain(); bg.gain.value = 0.6;      // the beeps a little under the fans' level
      bg.connect(a.out);
      const b = code ? FX.post({ c: a.c, out: bg }, t + SOUND_POST_AFTER_FAN_S, { code }) : 0;
      return Math.max(fanLen, SOUND_POST_AFTER_FAN_S + b);
    },
    // a part snapping into place: a click and a small knock
    snap(a, t) {
      noise(a, { t, dur: 0.018, vol: 0.7, type: 'bandpass', f: 3200, q: 2 });
      tone(a, { t, f: 1500, f1: 900, dur: 0.03, vol: 0.35 });
      tone(a, { t: t + 0.008, f: 320, f1: 180, dur: 0.06, vol: 0.5 });
      return 0.1;
    },
    // a camera: the shutter's two clicks and a little whirr
    shutter(a, t) {
      noise(a, { t, dur: 0.03, vol: 0.8, type: 'highpass', f: 2500 });
      noise(a, { t: t + 0.03, dur: 0.06, vol: 0.35, type: 'bandpass', f: 1500, q: 1.2, offset: 0.3 });
      noise(a, { t: t + 0.11, dur: 0.03, vol: 0.6, type: 'highpass', f: 2200, offset: 0.7 });
      tone(a, { t: t + 0.15, f: 280, f1: 520, dur: 0.25, vol: 0.12, type: 'sawtooth', lp: 900 });
      return 0.45;
    },
    // a gentle "uh-oh": two soft wooden notes going down
    bonk(a, t) {
      tone(a, { t, f: 294, f1: 262, dur: 0.18, vol: 0.7, type: 'triangle', att: 0.012, lp: 1200 });
      tone(a, { t: t + 0.15, f: 220, f1: 185, dur: 0.28, vol: 0.6, type: 'triangle', att: 0.012, lp: 1000 });
      return 0.5;
    },
    // a cork and the fizz (the wedding)
    cork(a, t) {
      tone(a, { t, f: 620, f1: 180, dur: 0.07, vol: 0.8 });
      noise(a, { t, dur: 0.05, vol: 0.6, type: 'bandpass', f: 1300, q: 1.2 });
      noise(a, { t: t + 0.08, dur: 1.0, vol: 0.18, type: 'highpass', f: 5000, att: 0.1, offset: 0.5 });
      return 1.1;
    },
    // a tiny tick (a tap on a control)
    tick(a, t) {
      tone(a, { t, f: 1700, f1: 1500, dur: 0.025, vol: 0.6 });
      return 0.04;
    }
  };

  function ids() { return Object.keys(FX); }

  // an effect now: its own gain (SOUND_VOL) into the effects' bus → the compressor → master
  let fxSeed = 1;
  function play(id, opts) {
    const fn = FX[id];
    if (!fn || !ctx) return false;
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {});
    const o = opts || {};
    const g = ctx.createGain();
    g.gain.value = SOUND_VOL[id] !== undefined ? SOUND_VOL[id] : 0.25;
    g.connect(sfx);
    const t = ctx.currentTime + 0.01 + (o.at || 0);
    fxSeed = (Math.imul(fxSeed, 1103515245) + 12345) >>> 0;
    let len = 0.5;
    try { len = fn({ c: ctx, out: g }, t, o, jitter(fxSeed)); } catch (e) { console.error('AudioEngine.play', id, e); }
    // the effect's gain leaves the graph after its sound
    setTimeout(() => { try { g.disconnect(); } catch (e) { /* gone */ } }, (len + (o.at || 0) + 0.5) * 1000);
    return true;
  }

  // ---------- offline rendering: the checks hear an effect or the loop without speakers ----------

  function offline(seconds, rate) {
    const OAC = hasDom ? (window.OfflineAudioContext || window.webkitOfflineAudioContext) : null;
    if (!OAC) return null;
    return new OAC(1, Math.ceil(seconds * rate), rate);
  }
  function measure(buf) {
    const d = buf.getChannelData(0);
    let peak = 0, sum = 0;
    for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > peak) peak = v; sum += d[i] * d[i]; }
    const r4 = (x) => Math.round(x * 10000) / 10000;
    return { peak: r4(peak), rms: r4(Math.sqrt(sum / d.length)), seconds: Math.round(d.length / buf.sampleRate * 100) / 100 };
  }
  // opts: { sound: bool (default: the current setting), seconds, seed, …the effect's opts }
  function render(id, opts) {
    const o = opts || {};
    const fn = FX[id];
    if (!fn) return Promise.reject(new Error('no effect ' + id));
    const c = offline(o.seconds || 6, 22050);
    if (!c) return Promise.reject(new Error('no OfflineAudioContext'));
    const g0 = makeGraph(c, o.sound !== undefined ? o.sound : soundOn);
    const g = c.createGain();
    g.gain.value = SOUND_VOL[id] !== undefined ? SOUND_VOL[id] : 0.25;
    g.connect(g0.sfx);
    const len = fn({ c, out: g }, 0.02, o, jitter(o.seed || 7));
    return c.startRendering().then((buf) => Object.assign(measure(buf), { length: Math.round(len * 100) / 100 }));
  }

  // ---------- the lo-fi loop ----------

  const Music = (() => {
    let scene = { hour: SOUND_MUSIC_START_HOUR, chapter: 1, seed: 1 };
    let st = null, timer = null, nextT = 0, crackleSrc = null, parts = null, steps = 0;

    function moodOf(h) {
      const hh = ((Math.floor(h) % 24) + 24) % 24;
      for (const k of Object.keys(SOUND_MUSIC_MOODS)) {
        const m = SOUND_MUSIC_MOODS[k];
        if (m.from < m.to ? hh >= m.from && hh < m.to : hh >= m.from || hh < m.to) return Object.assign({ id: k }, m);
      }
      return Object.assign({ id: 'day' }, SOUND_MUSIC_MOODS.day);
    }
    function keyOf(ch) { const k = SOUND_MUSIC_CHAPTER_KEYS[ch | 0]; return k === undefined ? 0 : k; }

    // the loop's own state: a seeded generator, the bar, the progression, the key, what it played (for the checks)
    function newState(sc, seed) {
      return { rng: Rng.stream(seed), step: 0, bar: 0, prog: null, key: keyOf(sc.chapter), sc, mood: moodOf(sc.hour), bpm: 60,
        kick: SOUND_MUSIC_KICKS[0], drop: false, mel: 2, counts: { chord: 0, bass: 0, kick: 0, snare: 0, hat: 0, melody: 0 }, notes: [] };
    }

    // the music's own small graph: the chords' low-pass (its cutoff by the mood) and the drums' gentle one
    function makeParts(c, out) {
      const tone1 = c.createBiquadFilter(); tone1.type = 'lowpass'; tone1.Q.value = 0.5; tone1.frequency.value = 2000;
      tone1.connect(out);
      const drums = c.createBiquadFilter(); drums.type = 'lowpass'; drums.frequency.value = 6000;
      drums.connect(out);
      return { c, tone: tone1, drums };
    }

    function rhodes(p, t, n, vel, dur) {
      fm({ c: p.c, out: p.tone }, { t, f: midi(n), ratio: 1, index: 1.6 * vel + 0.4, index1: 0.25, idur: 0.9, dur, vol: 0.11 * vel, att: 0.006, tine: 14 });
    }
    function bass(p, t, n, dur) {
      tone({ c: p.c, out: p.tone }, { t, f: midi(n), dur, vol: 0.32, type: 'triangle', att: 0.01 });
      tone({ c: p.c, out: p.tone }, { t, f: midi(n), dur, vol: 0.22, att: 0.01 });
    }
    function kick(p, t, v) { tone({ c: p.c, out: p.drums }, { t, f: 115, f1: 42, glide: 0.12, dur: 0.38, vol: 0.55 * v, att: 0.003 }); }
    function snare(p, t, v) {
      noise({ c: p.c, out: p.drums }, { t, dur: 0.2, vol: 0.22 * v, type: 'bandpass', f: 1900, q: 0.7, att: 0.003, offset: t * 0.37 });
      tone({ c: p.c, out: p.drums }, { t, f: 190, f1: 150, dur: 0.09, vol: 0.12 * v });
    }
    function hat(p, t, v) { noise({ c: p.c, out: p.drums }, { t, dur: 0.045, vol: 0.07 * v, type: 'highpass', f: 6500, q: 0.6, att: 0.002, offset: t * 0.71 }); }

    // a voicing of the chord between MIDI 55 and 74: each note folded into that window, low to high
    function voicing(root, q) {
      return (SOUND_MUSIC_CHORDS[q] || SOUND_MUSIC_CHORDS.M7).map((iv) => {
        let n = root + iv;
        while (n < 55) n += 12;
        while (n > 74) n -= 12;
        return n;
      }).sort((x, y) => x - y);
    }
    const bassNote = (root) => (root - 12 > 45 ? root - 24 : root - 12);

    // one eighth of the loop at time t → the time of the next one
    function stepAt(p, s, t) {
      const r = s.rng, slot = s.step % 8;
      if (slot === 0) {
        if (s.bar % SOUND_MUSIC_PHRASE_BARS === 0) {
          // a new phrase: the scene's key and mood, maybe a new progression (calm ones at night), a kick, the tempo
          s.mood = moodOf(s.sc.hour);
          s.key = keyOf(s.sc.chapter);
          const night = s.mood.id === 'night';
          if (!s.prog || r.chance(0.5)) s.prog = r.weighted(SOUND_MUSIC_PROGRESSIONS, (pr) => (night ? (pr.calm ? 3 : 1) : (pr.calm ? 0.5 : 2)));
          s.kick = r.pick(SOUND_MUSIC_KICKS);
          s.bpm = s.mood.bpm + r.range(-SOUND_MUSIC_TEMPO_DRIFT, SOUND_MUSIC_TEMPO_DRIFT);
          p.tone.frequency.setValueAtTime(s.mood.cutoff, t);
        }
        s.drop = r.chance(s.mood.drop);
      }
      const beat = 60 / s.bpm;
      const chord = s.prog.chords[s.bar % s.prog.chords.length];
      const root = SOUND_MUSIC_ROOT_MIDI + s.key + chord[0];
      const vc = voicing(root + 12, chord[1]);
      if (slot === 0) {
        vc.forEach((n, i) => rhodes(p, t + i * 0.012 + r.range(0, 0.006), n, 0.85 + r.range(-0.1, 0.1), beat * 4 * 0.95));
        bass(p, t, bassNote(root), beat * 1.6);
        s.counts.chord++; s.counts.bass++;
        s.notes.push(vc.join('.'));
      }
      if (slot === 5 && r.chance(0.6)) { bass(p, t, bassNote(root) + (r.chance(0.3) ? 7 : 0), beat * 0.9); s.counts.bass++; }
      if (slot === 6 && r.chance(SOUND_MUSIC_RESTRIKE)) vc.slice(1).forEach((n) => rhodes(p, t, n, 0.45, beat * 1.6));
      // the drums, softer at night; a dropped bar has none
      const d = s.mood.drums;
      if (d > 0 && !s.drop) {
        if (s.kick[slot] === 'x') { kick(p, t, d); s.counts.kick++; }
        if (slot === 2 || slot === 6) { snare(p, t, d * (0.85 + r.range(0, 0.15))); s.counts.snare++; }
        else if (slot === 7 && r.chance(0.12)) snare(p, t, d * 0.3);
        if (r.chance(s.mood.hats)) { hat(p, t, d * SOUND_MUSIC_HAT_VEL[slot] * (0.8 + r.range(0, 0.2))); s.counts.hat++; }
      }
      // a sparse melody: a walk on the pentatonic scale of the key
      if (r.chance(s.mood.melody * (slot % 2 ? 0.6 : 1))) {
        s.mel = Math.max(0, Math.min(9, s.mel + r.pick([-2, -1, -1, 1, 1, 2])));
        const P = SOUND_MUSIC_PENTA;
        const n = SOUND_MUSIC_ROOT_MIDI + 24 + s.key + P[s.mel % P.length] + 12 * Math.floor(s.mel / P.length);
        fm({ c: p.c, out: p.tone }, { t, f: midi(n), ratio: 2, index: 0.7, index1: 0.05, dur: beat * 1.4, vol: 0.07, att: 0.005 });
        s.counts.melody++;
      }
      s.step++;
      if (slot === 7) s.bar++;
      return t + (slot % 2 === 0 ? SOUND_MUSIC_SWING : 1 - SOUND_MUSIC_SWING) * beat;
    }

    // the vinyl crackle: a loop of soft hiss and sparse clicks, seeded
    function crackleBuf(c, seed) {
      const n = Math.floor(c.sampleRate * SOUND_CRACKLE_S);
      const b = c.createBuffer(1, n, c.sampleRate);
      const d = b.getChannelData(0);
      const r = Rng.stream(seed);
      let lp = 0;
      for (let i = 0; i < n; i++) { lp += (r.float() * 2 - 1 - lp) * 0.08; d[i] = lp * 0.03; }
      const clicks = Math.floor(SOUND_CRACKLE_S * 14);
      for (let k = 0; k < clicks; k++) {
        const at = r.int(0, n - 60), amp = r.range(0.05, 0.25) * (r.chance(0.1) ? 2 : 1), sign = r.chance(0.5) ? 1 : -1;
        for (let j = 0; j < 40; j++) d[at + j] += sign * amp * Math.exp(-j / 6) * (j % 2 ? -0.5 : 1);
      }
      return b;
    }

    function wanted() { return !!ctx && ctx.state === 'running' && soundOn && musicOn && !document.hidden; }

    function tick() {
      if (!ctx || !st) return;
      // a page throttled in the background or a long stall: go on from now instead of catching up
      if (nextT < ctx.currentTime - 0.2) nextT = ctx.currentTime + 0.05;
      while (nextT < ctx.currentTime + SOUND_MUSIC_AHEAD_S) { nextT = stepAt(parts, st, nextT); steps++; }
    }

    function start() {
      if (timer) return;
      if (!parts) parts = makeParts(ctx, music);
      if (!st) st = newState(scene, (scene.seed ^ (Date.now() & 0x7fffffff)) >>> 0);
      st.sc = scene;
      nextT = ctx.currentTime + 0.08;
      try {
        crackleSrc = ctx.createBufferSource();
        crackleSrc.buffer = crackleBuf(ctx, (scene.seed + 17) >>> 0);
        crackleSrc.loop = true;
        const cg = ctx.createGain(); cg.gain.value = SOUND_CRACKLE_VOL;
        crackleSrc.connect(cg).connect(music);
        crackleSrc.start();
      } catch (e) { crackleSrc = null; }
      timer = setInterval(tick, SOUND_MUSIC_TICK_MS);
      tick();
    }
    function stop() {
      if (timer) { clearInterval(timer); timer = null; }
      if (crackleSrc) { try { crackleSrc.stop(ctx.currentTime + SOUND_MUSIC_FADE_S); } catch (e) { /* stopped */ } crackleSrc = null; }
    }

    // the music bus follows the settings; the scheduler runs only while the loop can be heard (low CPU)
    let target = -1;
    function sync() {
      if (!ctx || !music) return;
      const v = soundOn && musicOn ? SOUND_MUSIC_VOL : 0;
      if (v !== target) {
        target = v;
        const t = ctx.currentTime;
        music.gain.cancelScheduledValues(t);
        music.gain.setValueAtTime(music.gain.value, t);
        music.gain.linearRampToValueAtTime(v, t + SOUND_MUSIC_FADE_S);
      }
      if (wanted()) start(); else stop();
    }

    function setScene(sc) {
      if (!sc) return;
      const seedChanged = sc.seed !== undefined && (sc.seed >>> 0) !== scene.seed;
      scene = { hour: sc.hour !== undefined ? sc.hour : scene.hour, chapter: sc.chapter !== undefined ? sc.chapter : scene.chapter,
        seed: sc.seed !== undefined ? sc.seed >>> 0 : scene.seed };
      if (st) st.sc = scene;     // the mood and the key change at the next phrase
      if (seedChanged && st && !timer) st = null;
    }

    // bars of the loop rendered offline: the same steps as the live loop
    function render(bars, sc, opts) {
      const o = opts || {};
      const s0 = Object.assign({ hour: 14, chapter: 1, seed: 1 }, sc || {});
      const mood = moodOf(s0.hour);
      const secs = bars * 4 * 60 / (mood.bpm - SOUND_MUSIC_TEMPO_DRIFT) + 2;
      const c = offline(secs, 22050);
      if (!c) return Promise.reject(new Error('no OfflineAudioContext'));
      const g = makeGraph(c, o.sound !== undefined ? o.sound : soundOn);
      g.music.gain.value = SOUND_MUSIC_VOL;
      const p = makeParts(c, g.music);
      const s = newState(s0, s0.seed >>> 0);
      let t = 0.05;
      while (s.step < bars * 8) t = stepAt(p, s, t);
      const cr = c.createBufferSource(); cr.buffer = crackleBuf(c, (s0.seed + 17) >>> 0); cr.loop = true;
      const cg = c.createGain(); cg.gain.value = SOUND_CRACKLE_VOL;
      cr.connect(cg).connect(g.music); cr.start(0);
      return c.startRendering().then((buf) => Object.assign(measure(buf), { bpm: Math.round(s.bpm * 10) / 10, key: s.key, mood: s.mood.id, counts: s.counts, notes: s.notes }));
    }

    function stats() {
      return { running: !!timer, steps, scene: Object.assign({}, scene), bar: st ? st.bar : 0, key: st ? st.key : null, mood: st ? st.mood.id : null };
    }

    return { sync, setScene, render, stats };
  })();

  if (hasDom) init();

  return {
    init, setSound, setMusic, play, ids, render,
    setScene: (sc) => Music.setScene(sc),
    renderMusic: (bars, sc, opts) => Music.render(bars, sc, opts),
    musicStats: () => Music.stats(),
    state: () => (ctx ? ctx.state : 'none'),
    ready: () => !!ctx && ctx.state === 'running',
    sound: () => soundOn,
    music: () => musicOn,
    nodes: () => ({ ctx, master, bus, sfx, music })
  };
})();
