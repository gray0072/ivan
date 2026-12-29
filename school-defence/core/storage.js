'use strict';

// School Defence — what the browser remembers (SPEC › Saved in the browser). Every key starts with "schoolDefence.": the
// origin is shared with the other games. Prefs.progress is the campaign in the shape of spec/contracts.md › Progress,
// plus `named` (the hero was picked and named); after changing it, call Prefs.save(). Used by game.js and ui/.

const PROGRESS_KEY = 'schoolDefence.progress.v1';
const DIFFICULTY_KEY = 'schoolDefence.difficulty';
const SOUND_KEY = 'schoolDefence.sound';
const SPEED_KEY = 'schoolDefence.speed';
const NAME_MAX = 16;      // letters of the hero's name

const Prefs = {
  levels: ['easy', 'medium', 'hard'],
  progress: null,
  difficulty: 'easy',
  sound: true,
  speed: 1,

  get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
  set(key, v) { try { localStorage.setItem(key, v); return true; } catch (e) { return false; } },

  empty() {
    if (typeof Progress !== 'undefined' && Progress.empty) return Progress.empty();
    return {
      v: 1, name: 'Alex', look: 'boy', stars: { easy: {}, medium: {}, hard: {} }, upgrades: {}, loadout: { posts: [], teachers: [] },
      hints: {}, seen: { zombies: {}, intro: false, ending: false }, hintsOff: false
    };
  },
  load() {
    let saved = null;
    try { saved = JSON.parse(this.get(PROGRESS_KEY)); } catch (e) { /* broken: start anew */ }
    const p = this.empty();
    if (saved && typeof saved === 'object') {
      // what a newer version added stays; a part that is missing or of a wrong kind is the empty one
      for (const k of Object.keys(saved)) {
        const isObj = p[k] && typeof p[k] === 'object';
        if (!isObj) { if (p[k] === undefined || typeof saved[k] === typeof p[k]) p[k] = saved[k]; }
        else if (saved[k] && typeof saved[k] === 'object') Object.assign(p[k], saved[k]);
      }
      p.name = this.cleanName(p.name);
    }
    this.progress = p;
    const d = this.get(DIFFICULTY_KEY);
    this.difficulty = this.levels.includes(d) ? d : 'easy';
    this.sound = this.get(SOUND_KEY) !== 'off';
    this.speed = this.get(SPEED_KEY) === '2' ? 2 : 1;
  },
  save() {
    if (!this.locked) this.set(PROGRESS_KEY, JSON.stringify(this.progress));
    this.set(DIFFICULTY_KEY, this.difficulty);
    this.set(SOUND_KEY, this.sound ? 'on' : 'off');
    this.set(SPEED_KEY, String(this.speed));
  },
  locked: false,      // a cheat opened everything: the campaign is not saved again until the page is reloaded
  // the hero's name: NAME_MAX letters at most, never empty
  cleanName(s) { return Array.from(String(s || '').replace(/\s+/g, ' ').trim()).slice(0, NAME_MAX).join('').trim() || 'Alex'; }
};
