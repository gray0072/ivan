'use strict';

// Dev Life — ui/sounds.js: the game's events turned into sounds, in one place. It listens to the Bus (spec/contracts.md
// › Events) and calls AudioEngine (core/audio.js): a ping for a card, coins on payday and out for a purchase, keys
// when the hero sits down at the desk, a coffee on a morning start, a door and steps when the hero goes out or comes
// home, the cat, a chime for a level, a skill or a new chapter, the birthday tune, the PC's fans and POST beeps, a
// gentle bonk when something goes wrong. It also keeps the lo-fi loop's scene (the hour, the chapter, the life's seed).
// Every sound has a gap before it may come again (SOUND_GAP_MS) and there is a cap a second; at ▶▶▶ and ⏭ the gaps
// grow and the ambient sounds stop, so a fast run never spams. Bus.mute (a generated fast-forward) silences it all.
// Owner: session 5 · track D (sound). Contract: spec/contracts.md › Events; the numbers: constants.js › sound.
//
//   Sounds.init()              subscribes (once); game.js calls it in boot
//   Sounds.play(id, opts) → bool   an effect through the throttle — for the screens (the assembly's snap, the photo's
//                              shutter, a tick on a control); ids: AudioEngine.ids()
//   Sounds.fast                true at ▶▶▶ or while ⏭ runs (from the `speed` event)
// CONTRACT: game.js must call Sounds.init() in Game.boot (AudioEngine arms itself when core/audio.js loads). `move`,
// `partner`, `kid`, `pet`, `goal`, `dream`, `achievement` (§ 10) have no emitter in sim/ yet — heard once emitted.
// Heard beyond § 10: `interview` (sim/offers.js), `breakdown` and `pcShutdown` (sim/computer.js). No event exists for
// a part snapping in the assembly or the year's photo: ui/assembly.js should call Sounds.play('snap') on a drop that
// fits, the birthday report (S5·C) Sounds.play('shutter') when its photo is shown.

const Sounds = {
  inited: false,
  fast: false,
  last: {},                  // id → the real ms it last played
  recent: [],                // the real ms of the effects in the last second
  place: null,               // where the hero was (S.now.place): a change is a door and steps
  coffeeDay: -1,             // the game day of the last coffee (one a day)

  init() {
    if (this.inited) return;
    this.inited = true;
    const on = (type, fn) => Bus.on(type, (d) => { try { fn.call(this, d || {}); } catch (e) { console.error('Sounds', type, e); } });

    // the loop's scene, and the fast flag
    on('lifeStart', () => { this.place = S && S.now ? S.now.place : null; this.scene(true); });
    on('hour', () => this.scene(false));
    on('chapter', () => { this.scene(false); this.play('chime'); });
    // (a life continued emits only `speed`: its scene is taken from there too)
    on('speed', (d) => {
      this.fast = (d.speed || 0) >= 3 || !!d.skip;
      if (S && S.now && !this.place) this.place = S.now.place || null;
      this.scene(true);
    });

    // cards, offers, news
    on('cardOpen', (d) => this.play('ping', { soft: d.pause === 'never' }));
    on('offer', () => this.play('ping'));
    on('meterLow', () => this.play('ping', { low: true }));
    on('examNext', () => this.play('ping', { soft: true }));

    // money
    on('payday', (d) => {
      const kr = Object.values(d.lines || {}).reduce((a, b) => a + (+b > 0 ? +b : 0), 0);
      this.play('coinsIn', { n: kr > 40000 ? 7 : kr > 20000 ? 5 : kr > 5000 ? 4 : 3 });
    });
    on('stipend', (d) => { if (d.level && d.level !== 'none') this.play('coinsIn', { n: 3 }); });
    on('review', (d) => { if (d.raise > 0) this.play('coinsIn', { n: 4 }); });
    on('purchase', () => this.play('coinsOut'));

    // growth
    on('skillUp', () => this.play('levelUp'));
    on('promotion', () => this.play('levelUp', { big: true }));
    on('graduation', () => this.play('levelUp', { big: true }));
    on('jobStart', () => this.play('levelUp', { big: true }));
    on('exam', (d) => this.play(d.grade > 0 ? 'levelUp' : 'bonk'));
    on('interview', (d) => this.play(d.hired ? 'levelUp' : 'bonk', d.hired ? { big: true } : {}));
    on('unlock', (d) => { if (d.kind === 'achieve') this.play('levelUp', { big: true }); });
    on('achievement', () => this.play('levelUp', { big: true }));
    on('goal', () => this.play('levelUp'));
    on('dream', () => this.play('levelUp', { big: true }));

    // life
    on('birthday', () => this.play('birthday'));
    on('move', () => { this.play('door'); this.play('steps', { at: 0.6, n: 4 }); });
    on('partner', (d) => { if (d.stage === 'married') this.play('cork'); });
    on('kid', () => this.play('chime'));
    on('pet', (d) => this.play(d.kind === 'cat' ? 'meow' : 'steps', { n: 5 }));
    on('day', () => { if (this.hasCat() && Math.random() < SOUND_MEOW_DAY_CHANCE) this.play('meow'); });
    on('activity', (d) => this.activity(d));

    // the computer
    on('delivery', () => this.play('door', { knock: true }));
    on('boot', (d) => this.play('boot', { ok: d.ok !== false, code: d.post || null }));
    on('breakdown', () => this.play('bonk'));
    on('pcShutdown', () => this.play('fan', { down: true }));

    // trouble, gently
    on('jobLost', () => this.play('bonk'));
    on('burnout', () => this.play('bonk'));
    on('saveFailed', () => this.play('bonk'));

    this.scene(true);
  },

  // the lo-fi loop's mood and key: the hour of the day and the chapter of the life (the start screen: a night)
  scene(withSeed) {
    if (typeof S === 'undefined' || !S || typeof S.hour !== 'number') { AudioEngine.setScene({ hour: SOUND_MUSIC_START_HOUR, chapter: 1 }); return; }
    const sc = { hour: Cal.hourOfDay(S.hour), chapter: S.chapter || 1 };
    if (withSeed && typeof S.seed === 'number') sc.seed = S.seed;
    AudioEngine.setScene(sc);
  },

  hasCat() { return typeof S !== 'undefined' && S && S.people && S.people.pet && S.people.pet.kind === 'cat'; },

  // what the hero starts doing: keys at the desk, a morning coffee, the door and steps between home and out, the cat
  activity(d) {
    const was = this.place;
    this.place = d.place || null;
    if (was && d.place && was !== d.place) {
      if (d.place === 'out') { this.play('steps', { n: 3 }); this.play('door', { at: 1.1 }); }
      else { this.play('door'); this.play('steps', { at: 0.6, n: 3 }); }
    }
    const h = S && typeof S.hour === 'number' ? Cal.hourOfDay(S.hour) : 12;
    const day = S && typeof S.hour === 'number' ? Math.floor(S.hour / 24) : 0;
    const desk = d.act === 'study' || d.act === 'side' || (d.act === 'work' && d.place === 'home');
    if ((desk || d.act === 'work') && h >= SOUND_COFFEE_HOURS[0] && h <= SOUND_COFFEE_HOURS[1] && day !== this.coffeeDay) {
      if (this.play('coffee')) this.coffeeDay = day;
    } else if (desk) this.play('typing', { n: 6 + Math.floor(Math.random() * 5) });
    if ((d.act === 'hobby' || d.act === 'family') && d.place !== 'out' && this.hasCat() && Math.random() < SOUND_PURR_CHANCE) this.play('purr');
  },

  // an effect through the throttle: its own gap (longer at ▶▶▶ / ⏭, the ambient ones dropped then), the cap a second
  play(id, opts) {
    if (typeof Bus !== 'undefined' && Bus.isMuted && Bus.isMuted()) return false;
    if (this.fast && SOUND_FAST_DROP.indexOf(id) >= 0) return false;
    const now = Date.now();
    const gap = (SOUND_GAP_MS[id] !== undefined ? SOUND_GAP_MS[id] : SOUND_GAP_DEFAULT_MS) * (this.fast ? SOUND_FAST_GAP_X : 1);
    if (this.last[id] && now - this.last[id] < gap) return false;
    this.recent = this.recent.filter((t) => now - t < 1000);
    if (this.recent.length >= SOUND_MAX_PER_S) return false;
    if (!AudioEngine.play(id, opts)) return false;
    this.last[id] = now;
    this.recent.push(now);
    return true;
  }
};
