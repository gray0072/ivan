'use strict';

// Vesper Drive — the car radio: plays the songs of data/radio.js from the internet through one <audio> element (the servers do not let the page touch
// the sound itself, so it does not go through the sound desk). Until a song really plays, and whenever none can be had, the music of the game goes
// on: core/audio.js asks Tuner.playing and calls Tuner.sync() when sound, music or the page change. Events: 'song' { song, station } when a song
// begins, 'noSignal' once when none comes. Nothing is loaded while the station is the game's own.

const Tuner = (() => {
  let el = null, song = null, list = [], playing = false, misses = 0, silent = false, watch = 0, again = 0, at = -1;
  const station = () => STATIONS.find((s) => s.id === Save.data.radio) || STATIONS[0];
  const want = () => station().songs.length > 0 && Save.data.sound === 'on' && Save.data.music === 'on' && !document.hidden;
  function live(v) { if (playing === v) return; playing = v; Audio.tuned(); }

  function element() {
    if (el) return el;
    el = document.createElement('audio'); el.preload = 'none';
    el.addEventListener('playing', () => { if (!want()) { el.pause(); return; } const first = !playing || at < 0; misses = 0; silent = false; at = el.currentTime; live(true); if (first && song && !song.told) { song.told = true; Events.emit('song', { song, station: station() }); } });
    el.addEventListener('ended', () => next());
    el.addEventListener('error', () => { if (song && el.getAttribute('src')) miss(); });
    return el;
  }
  // every song once in a new order, then again; the last one never comes first
  function draw() {
    const all = station().songs;
    if (!list.length) { list = all.slice(); for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } if (list.length > 1 && song && list[0].url === song.url) list.push(list.shift()); }
    return Object.assign({}, list.shift(), { told: false });
  }
  function next() { clearTimeout(again); again = 0; if (!want()) return; song = draw(); at = -1; const a = element(); a.src = song.url; a.volume = Math.min(1, Math.pow(10, (TUNER.loud - song.loud) / 20)); start(); }
  function start() {
    guard();
    const p = el.play(); if (p) p.catch((e) => { if (e.name === 'NotAllowedError') { clearInterval(watch); watch = 0; } });      // the browser waits for a press: Audio calls sync() with it. Other faults come as 'error'
  }
  // a song that stands still for too long is left out
  function guard() {
    clearInterval(watch); let last = -1, still = 0;
    watch = setInterval(() => { if (!want() || el.paused) return; if (el.currentTime !== last) { last = el.currentTime; still = 0; } else if ((still += 1) >= TUNER.wait) miss(); }, 1000);
  }
  function miss() {
    clearInterval(watch); watch = 0; live(false);
    if (++misses < Math.min(TUNER.misses, station().songs.length)) { next(); return; }
    misses = 0; drop(); if (!silent) { silent = true; Events.emit('noSignal', { station: station() }); }
    clearTimeout(again); again = setTimeout(() => { again = 0; sync(); }, TUNER.again * 1000);
  }
  function drop() { clearInterval(watch); watch = 0; song = null; if (el) { el.pause(); el.removeAttribute('src'); el.load(); } }
  // brings the radio to what the switches say; called after every change and every press
  function sync() {
    if (!station().songs.length) { if (song) drop(); live(false); return; }
    if (!want()) { if (el) el.pause(); clearInterval(watch); watch = 0; live(false); return; }
    if (again) return;
    if (!song) next(); else if (el.paused) start();
  }
  addEventListener('online', () => { if (again) { clearTimeout(again); again = 0; sync(); } });
  return {
    sync, get station() { return station(); }, get song() { return playing ? song : null; }, get playing() { return playing; }, get lost() { return silent; },
    set(id) { if (!STATIONS.some((s) => s.id === id)) return; const other = id !== station().id; Save.data.radio = id; Save.write(); clearTimeout(again); again = 0; misses = 0; silent = false; if (other) { list = []; drop(); live(false); } sync(); },
    turn() { const i = STATIONS.indexOf(station()); this.set(STATIONS[(i + 1) % STATIONS.length].id); },
    next() { if (station().songs.length) { live(false); misses = 0; silent = false; next(); } else this.turn(); }
  };
})();
