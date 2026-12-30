'use strict';

// Starglass — the sound engine: Web Audio, everything synthesized (core/instruments.js), the effects of core/effects.js, the music
// that core/music.js writes. What is played when is decided in ui/sounds.js.
//
//   effects → fx (SOUND_VOL) ─┬─────────→ sum → soft limit → master (1 / 0) → the speakers
//   music   → music (MUSIC_VOL / 0) ─┘       each of the two with an echo of its own (two crossed delays: cheap on a phone)
//
// The Sound rule (AGENTS.md): Sound Off sets the one master gain to 0 at once and the context rests. The setting
// (starglass.sound) is read when this file loads, before the first sound. No context exists before the first gesture. It is
// suspended while the page is hidden and after SOUND_IDLE_MS of silence, so a long rest of the music costs nothing.
//
//   setSound(on) · setMusic(on)      at once (Settings.setSound calls the first; the second is for the Music switch)
//   play(id, { at, pitch, n }) → bool    an effect, now or `at` seconds later; false: silent (off, hidden, no gesture yet, too soon again)
//   music(mood | null, { seed, figure, gap })   the piece that should play. Between dawn, noon and eclipse the running piece
//                                    goes over at its next phrase; anything else fades out and begins after `gap` seconds
//   state() → 'none' | 'running' | 'suspended' · sound() · nodes() · playing() → { mood, resting, notes } · log = the last effects asked for
//   offline(seconds, fn(kit), { sound }) → Promise(AudioBuffer)   the same graph without speakers (tools/checks/sound.js);
//                                    kit = { play(id, t, o), score(mood, o), stop(t) }

const AudioEngine = (() => {
  const hasDom = typeof window !== 'undefined' && typeof document !== 'undefined';
  let kit = null, on = read(), tunes = readMusic(), idle = 0, log = [], recent = {}, voices = 0;
  // the music that is wanted, and the piece that runs
  let want = null, wantOpts = {}, piece = null, timer = 0, touched = 0;

  function read() { try { return Store.get(STORE_KEYS.sound) !== 'off'; } catch (e) { return true; } }
  function readMusic() { try { const s = Store.getJSON(STORE_KEYS.settings, {}); return !s || s.music !== false; } catch (e) { return true; } }

  // ── the graph, for a live or an offline context ──
  function echo(c, out, back, dark) {
    const into = c.createGain(), ends = [0.29, 0.43].map((s, i) => {
      const d = c.createDelay(1), f = c.createBiquadFilter(), p = c.createStereoPanner ? c.createStereoPanner() : c.createGain();
      d.delayTime.value = s; f.type = 'lowpass'; f.frequency.value = dark; f.Q.value = 0.3;
      if (p.pan) p.pan.value = i ? 0.6 : -0.6;
      d.connect(f); f.connect(p); p.connect(out);
      return { d, f };
    });
    const g0 = c.createGain(), g1 = c.createGain();
    g0.gain.value = g1.gain.value = back;
    ends[0].f.connect(g0); g0.connect(ends[1].d); ends[1].f.connect(g1); g1.connect(ends[0].d);
    into.connect(ends[0].d); into.connect(ends[1].d);
    return into;
  }
  function graph(c, sound) {
    const master = c.createGain(), limit = c.createWaveShaper(), sum = c.createGain(), fx = c.createGain(), music = c.createGain();
    // straight up to 0.7, then bent: many blows at once never crackle
    const curve = new Float32Array(2049);
    for (let i = 0; i < 2049; i++) { const x = (i - 1024) / 1024 * 2, m = Math.abs(x); curve[i] = Math.sign(x) * (m < 0.7 ? m : 0.7 + 0.2 * Math.tanh((m - 0.7) / 0.2)); }
    limit.curve = curve;
    const half = c.createGain(); half.gain.value = 0.5;      // the curve covers −2 … 2
    sum.connect(half); half.connect(limit); limit.connect(master); master.connect(c.destination);
    fx.connect(sum); music.connect(sum);
    master.gain.value = sound ? 1 : 0; fx.gain.value = SOUND_VOL; music.gain.value = MUSIC_VOL;
    const fxEcho = echo(c, fx, 0.32, 3200), musicEcho = echo(c, music, 0.45, 2300);
    return { c, master, limit, sum, fx, music, fxEcho, musicEcho };
  }
  // one effect; the pitch wanders a little for the small ones
  function effect(k, id, t, o = {}) {
    const E = EFFECTS[id], g = k.c.createGain(), p = o.pitch || 1;
    g.gain.value = (E.gain || 1) * (o.vol || 1);
    g.connect(k.fx);
    let w = null;
    if (E.wet) { w = k.c.createGain(); w.gain.value = E.wet; g.connect(w); w.connect(k.fxEcho); }
    const len = E.make({ c: k.c, out: g }, t, o, p);
    return { len, drop() { g.disconnect(); if (w) w.disconnect(); } };
  }
  // a piece has a gain of its own, so it can fade away while the next one begins
  function voice(k) {
    const g = k.c.createGain(), w = k.c.createGain();
    g.gain.value = 1; w.gain.value = MUSIC_ECHO;
    g.connect(k.music); g.connect(w); w.connect(k.musicEcho);
    return { g, live: new Set(), drop() { g.disconnect(); w.disconnect(); } };
  }
  function note(k, v, n, t) { Instruments[n.i]({ c: k.c, out: v.g, live: v.live }, t, n); }
  function fade(k, v, t, s) {
    v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + s);
    for (const n of v.live) try { n.stop(t + s + 0.02); } catch (e) { /* over already */ }
  }

  // ── the live context ──
  function create() {
    if (kit || !hasDom) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { kit = graph(new AC({ latencyHint: 'interactive' }), on); } catch (e) { kit = null; return; }
    kit.music.gain.value = tunes ? MUSIC_VOL : 0;
    // iOS opens the output with a silent buffer inside the gesture
    try { const b = kit.c.createBufferSource(); b.buffer = kit.c.createBuffer(1, 1, 22050); b.connect(kit.master); b.start(0); } catch (e) { /* fine */ }
  }
  function wake() { if (kit && on && !document.hidden && kit.c.state !== 'running') kit.c.resume().catch(() => {}); }
  function sleep() { if (kit && kit.c.state === 'running') kit.c.suspend().catch(() => {}); }
  // nothing sounds: the audio thread rests until the next sound
  function restSoon() { clearTimeout(idle); idle = setTimeout(() => { if (!voices && !(piece && piece.v)) sleep(); else restSoon(); }, SOUND_IDLE_MS); }
  function gesture() {
    touched = Date.now();
    if (!on) return;
    const first = !kit;
    create(); wake();
    if (first) restSoon();
    if (want && !piece) start(0.4);
  }

  if (hasDom) {
    const o = { capture: true, passive: true };
    for (const t of ['pointerup', 'touchend', 'mousedown', 'keydown', 'click']) window.addEventListener(t, gesture, o);
    document.addEventListener('visibilitychange', () => {
      if (!kit) return;
      if (document.hidden) { clearTimeout(timer); sleep(); } else if (on) { wake(); if (piece) loop(); restSoon(); }
    });
    document.addEventListener('freeze', sleep);
  }

  function setSound(v) {
    on = !!v;
    if (kit) { kit.master.gain.cancelScheduledValues(0); kit.master.gain.setValueAtTime(on ? 1 : 0, kit.c.currentTime); kit.master.gain.value = on ? 1 : 0; }
    if (!on) { cut(0); sleep(); return; }
    create(); wake(); restSoon();
    if (want) start(0.4);
  }
  function setMusic(v) {
    tunes = !!v;
    if (kit) { kit.music.gain.cancelScheduledValues(0); kit.music.gain.setValueAtTime(tunes ? MUSIC_VOL : 0, kit.c.currentTime); kit.music.gain.value = tunes ? MUSIC_VOL : 0; }
    if (!tunes) cut(0); else if (want) start(0.4);
  }

  function play(id, o = {}) {
    const E = EFFECTS[id];
    if (!E) return false;
    const now = Date.now(), at = (o.at || 0) * 1000, live = !!(kit && on && !document.hidden);
    const soon = recent[id] !== undefined && Math.abs(now + at - recent[id]) < SOUND_GAP_MS;
    log.push({ id, t: now, live }); if (log.length > 60) log.shift();
    if (!live || soon || voices >= SOUND_VOICES) return false;
    recent[id] = now + at;
    wake();
    const x = effect(kit, id, kit.c.currentTime + 0.012 + (o.at || 0), { ...o, pitch: (o.pitch || 1) * (E.size === 'small' ? 0.94 + Math.random() * 0.12 : 1) });
    voices++;
    setTimeout(() => { voices--; x.drop(); }, (x.len + (o.at || 0) + 0.4) * 1000);
    restSoon();
    return true;
  }

  // ── the music: a piece is written phrase by phrase, its notes are handed to Web Audio a second ahead ──
  function music(mood, o = {}) {
    if (mood === want) { wantOpts = { ...wantOpts, ...o }; return; }
    const both = mood && want && MOODS[mood].map && MOODS[want].map;
    want = mood; wantOpts = o;
    if (both && piece) { piece.S.mood = mood; return; }
    cut(MUSIC_FADE);
    if (mood) start(o.gap === undefined ? 1 : o.gap);
  }
  function cut(s) {
    clearTimeout(timer);
    const v = piece && piece.v;
    piece = null;
    if (!v || !kit) return;
    fade(kit, v, kit.c.currentTime, Math.max(0.02, s));
    setTimeout(v.drop, s * 1000 + 300);
    restSoon();
  }
  function start(gap) {
    clearTimeout(timer);
    if (!want || !tunes || !on || !kit) return;
    piece = { S: Music.begin(want, { seed: (wantOpts.seed || 0) + Math.floor(Math.random() * 1e6), figure: wantOpts.figure || 0 }), v: null, notes: [], at: 0, end: false };
    timer = setTimeout(loop, gap * 1000);
  }
  function loop() {
    clearTimeout(timer);
    if (!piece || !on || !tunes || document.hidden) return;
    const now = () => kit.c.currentTime;
    if (piece.resting === Infinity) return;           // an ending is played once
    if (piece.resting) { if (Date.now() < piece.resting) { timer = setTimeout(loop, piece.resting - Date.now() + 20); return; } start(0); return; }
    if (!piece.v) { wake(); piece.v = voice(kit); piece.at = now() + 0.15; }
    // the next phrase
    if (!piece.end && now() > piece.at - MUSIC_AHEAD) {
      const late = now() + 0.05;
      if (piece.at < late) piece.at = late;       // the page was busy: go on from here, not all at once
      const P = Music.phrase(piece.S);
      for (const n of P.notes) piece.notes.push({ ...n, t: n.t + piece.at });
      piece.at += P.len;
      // nobody has touched the game for a while: finish the phrase and wait for a hand
      if (P.end || Date.now() - touched > MUSIC_AWAY_MS) { piece.end = true; piece.rest = P.end ? P.rest : null; piece.away = !P.end; }
    }
    while (piece.notes.length && piece.notes[0].t < now() + MUSIC_AHEAD) { const n = piece.notes.shift(); note(kit, piece.v, n, Math.max(now() + 0.01, n.t)); }
    if (piece.end && !piece.notes.length && now() > piece.at + MUSIC_TAIL) {
      const v = piece.v, rest = piece.rest;
      if (piece.away) { piece = null; v.drop(); restSoon(); return; }        // the next gesture begins again
      piece.v = null; v.drop(); piece.resting = rest === null ? Infinity : Date.now() + rest * 1000;
      restSoon();
      if (rest !== null) timer = setTimeout(loop, rest * 1000);
      return;
    }
    timer = setTimeout(loop, 300);
  }

  // ── without speakers ──
  function offline(seconds, fn, o = {}) {
    const rate = o.rate || 44100, c = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, Math.ceil(seconds * rate), rate), k = graph(c, o.sound !== false);
    if (o.raw) { k.limit.curve = null; k.limit.connect(c.destination); k.master.disconnect(); k.limit.disconnect(); k.sum.disconnect(); k.sum.connect(k.master); k.master.connect(c.destination); }
    let v = null;
    fn({
      play: (id, t, p) => effect(k, id, t, p).len,
      // the piece as it would be played, up to the end of the buffer → its notes
      score(mood, p) { const S = Music.begin(mood, p), all = []; v = voice(k); let at = 0.15; while (at < seconds) { const P = Music.phrase(S); for (const n of P.notes) if (at + n.t < seconds) all.push({ ...n, t: at + n.t }); at += P.len; if (P.end) break; }
        // a second ahead, as when it is played: the cost of a minute is then the true one
        const hand = (from, to) => { for (const n of all) if (n.t >= from && n.t < to) note(k, v, n, n.t); };
        hand(0, 1);
        for (let s = 0.5; s < seconds - 0.5; s += 0.5) c.suspend(s).then(() => { hand(s + 0.5, s + 1); c.resume(); });
        return { notes: all, end: at };
      },
      stop(t) { v.g.gain.setValueAtTime(1, t); v.g.gain.linearRampToValueAtTime(0, t + MUSIC_FADE); }
    });
    return c.startRendering();
  }

  return {
    setSound, setMusic, play, music, offline,
    get log() { return log; },
    sound: () => on, musicOn: () => tunes,
    state: () => (kit ? kit.c.state : 'none'),
    nodes: () => kit && { ctx: kit.c, master: kit.master, fx: kit.fx, music: kit.music },
    playing: () => ({ mood: want, on: !!(piece && piece.v), resting: !!(piece && piece.resting), notes: piece ? piece.notes.length : 0, live: piece && piece.v ? piece.v.live.size : 0 })
  };
})();
