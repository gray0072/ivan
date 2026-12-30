'use strict';

// Vesper Drive — the four pieces of the city's music as scores, all of them written for this game: day, night, race, garage. They are
// played by core/music.js, which adds small changes each time round, so a long evening does not sound like a loop.
//
//   bpm; root: the MIDI note of step 0; scale: semitones of the seven steps; swing 0…0.3 of a sixteenth
//   chords: name → steps of the scale (0 = root, 7 = an octave up)
//   motifs: 16 sixteenths each, a step of the scale or '.' (rest) or '-' (hold on), separated by spaces
//   parts: { bars: chords one per bar, lead: motif per bar ('' = the lead rests), bass, drums, pad, arp } ; form: the order of the parts
//   drums: one letter per sixteenth: k kick, s snare, h hat, o open hat, r rim, c clap; '.' nothing; several voices in lines

const MUSIC = {
  // Ferry Hours: bright and light, a plucked tune that leaves the engine room
  day: {
    bpm: 104, root: 53, scale: [0, 2, 4, 6, 7, 9, 11], swing: 0.12, lead: 'pluck', leadUp: 12,
    chords: { A: [0, 4, 8, 11], B: [1, 5, 8, 10], C: [5, 9, 11, 14], D: [4, 8, 10, 13], E: [2, 6, 9, 13] },
    motifs: {
      a: '4 . . 6 . 8 . . 7 - . 4 . . 5 .', b: '. . 6 . 5 . 3 . . 1 - - . . . .', c: '9 . 8 . . 6 . 4 . . 6 - - . . .', d: '. . 2 . 4 . . 5 . 8 . 7 - - . .',
      e: '11 - . 9 . . 8 . 6 . . 8 - - - .', f: '. 4 . 5 . . 1 - . . 2 . 4 - - .'
    },
    drumsets: { light: ['k . . . . . k . . . k . . . . .', '. . . . r . . . . . . . r . . r', 'h . h . h . h h h . h . h . h .'], full: ['k . . k . . k . . . k . . k . .', '. . . . s . . . . . . . s . . .', 'h . h h h . h . h . h h h . o .'] },
    basses: { walk: '0 . . 0 . . 4 . . . 0 . . 7 . 4', rest: '0 - - - . . . . 4 - - . . . . .' },
    parts: {
      intro: { bars: 'A B', lead: ['', ''], bass: 'rest', drums: 'light', arp: true }, one: { bars: 'A B C D', lead: ['a', 'b', 'a', 'd'], bass: 'walk', drums: 'light', arp: true },
      two: { bars: 'C E B D', lead: ['c', 'f', 'c', 'b'], bass: 'walk', drums: 'full', arp: true, pad: true }, three: { bars: 'A E C D', lead: ['e', 'f', 'e', 'd'], bass: 'walk', drums: 'full', pad: true },
      air: { bars: 'C B', lead: ['', 'b'], bass: 'rest', drums: 'light', pad: true }
    },
    form: 'intro one one two air one three two air'
  },
  // Wet Neon: slow and deep, long notes over a soft pulse
  night: {
    bpm: 92, root: 50, scale: [0, 2, 3, 5, 7, 9, 10], swing: 0.06, lead: 'glass', leadUp: 12,
    chords: { A: [0, 4, 6, 9], B: [3, 7, 9, 12], C: [6, 10, 12, 15], D: [4, 8, 9, 13], E: [5, 7, 9, 13] },
    motifs: {
      a: '4 - - - - - 6 - - - 3 - - - - -', b: '. . . . 2 - - - 5 - - - 4 - - -', c: '8 - - - . . 9 - - - - - 6 - - -', d: '. . 7 - - - 5 - - - - - . . 1 -',
      e: '11 - - - - - - - 9 - - - 8 - - -', f: '. . . . . . 4 - 5 - - - 2 - - -'
    },
    drumsets: { pulse: ['k . . . k . . . k . . . k . . .', '. . . . r . . . . . . . r . . .', '. . h . . . h . . . h . . . h .'], step: ['k . . . . . . k . . k . . . . .', '. . . . c . . . . . . . c . . .', 'h . h . h . h . h . h . h . h h'] },
    basses: { eight: '0 . 0 . 0 . 0 . 0 . 0 . 7 . 4 .', long: '0 - - - - - - - . . 4 - - - . .' },
    parts: {
      intro: { bars: 'A A', lead: ['', ''], bass: 'long', drums: '', pad: true, arp: true }, one: { bars: 'A B C D', lead: ['a', 'b', 'c', 'f'], bass: 'eight', drums: 'pulse', pad: true },
      two: { bars: 'E B A D', lead: ['c', 'd', 'e', 'f'], bass: 'eight', drums: 'step', pad: true, arp: true }, three: { bars: 'C E B A', lead: ['e', 'd', 'c', 'b'], bass: 'eight', drums: 'step', pad: true, arp: true },
      air: { bars: 'E D', lead: ['', 'f'], bass: 'long', drums: 'pulse', pad: true }
    },
    form: 'intro one two one three air two three'
  },
  // Six Bridges: fast and tight, the bass runs, the tune comes in short calls
  race: {
    bpm: 136, root: 45, scale: [0, 2, 3, 5, 7, 8, 11], swing: 0, lead: 'saw', leadUp: 24,
    chords: { A: [0, 4, 7, 9], B: [5, 7, 9, 12], C: [3, 7, 10, 12], D: [4, 6, 8, 11], E: [2, 4, 9, 11] },
    motifs: {
      a: '0 . 0 3 . . 2 . 4 . . 2 . 1 . .', b: '. . 5 . 4 . 2 . . 3 - . 1 . . .', c: '7 . . 7 . 4 . . 5 . . 3 - - . .', d: '. . 6 . 7 . 8 . . 6 . 4 - - - .',
      e: '9 - . 8 . 7 . . 4 . 5 . 7 - - .', f: '2 . 3 . . 0 . . 2 . 4 . . 1 - .'
    },
    drumsets: { run: ['k . . . k . . . k . . . k . . .', '. . . . s . . . . . . . s . . .', 'h h o h h h o h h h o h h h o h'], broken: ['k . . k . . k . . . k . . . k .', '. . . . s . . r . . . . s . r .', 'h . h h h . h h h . h h h . h h'], tense: ['k . . . . . . . k . . . . . . .', '. . . . . . . . . . . . . . r r', 'h . h . h . h . h . h . h h h h'] },
    basses: { drive: '0 0 . 0 0 . 0 7 0 0 . 0 4 . 6 .', push: '0 . 0 0 . 0 0 . 0 . 0 0 7 . 4 4' },
    parts: {
      intro: { bars: 'A A', lead: ['', ''], bass: 'drive', drums: 'tense' }, one: { bars: 'A A B D', lead: ['a', 'f', 'a', 'b'], bass: 'drive', drums: 'run' },
      two: { bars: 'C A B D', lead: ['c', 'b', 'c', 'd'], bass: 'push', drums: 'broken', pad: true }, three: { bars: 'B E C D', lead: ['e', 'c', 'e', 'd'], bass: 'push', drums: 'run', pad: true, arp: true },
      air: { bars: 'E D', lead: ['', ''], bass: 'drive', drums: 'tense', arp: true }
    },
    form: 'intro one two one three air two three'
  },
  // Viggo's Radio: unhurried, warm chords, room to think about gears
  garage: {
    bpm: 80, root: 51, scale: [0, 2, 4, 5, 7, 9, 10], swing: 0.26, lead: 'keys', leadUp: 12,
    chords: { A: [0, 2, 6, 8], B: [3, 5, 9, 11], C: [5, 7, 11, 13], D: [1, 5, 7, 10], E: [4, 6, 8, 12] },
    motifs: {
      a: '. . 4 . . 5 2 - . . . . 1 . 2 .', b: '6 - - . 4 . . 1 - - . . . . . .', c: '. 7 . 8 . . 5 - . 4 . . 6 - - .', d: '. . . . 3 . 2 . 0 - - - . . . .',
      e: '9 . . 8 . . 5 . 6 - - - . 4 . .', f: '. . 5 - . 7 . . 3 - - . . . 1 -'
    },
    drumsets: { brush: ['k . . . . . . k . . k . . . . .', '. . . . r . . . . . . . r . . .', 'h . h h h . h . h . h h h . h .'], slow: ['k . . . . . . . . . k . . . . .', '. . . . . . . . . . . . r . . .', 'h . . . h . . . h . . . h . . .'] },
    basses: { lazy: '0 - - . . . 0 . 4 - . . . 2 . .', still: '0 - - - - - . . . . . . 4 - - .' },
    parts: {
      intro: { bars: 'A D', lead: ['', ''], bass: 'still', drums: 'slow', keys: true }, one: { bars: 'A C D E', lead: ['a', 'b', 'a', 'd'], bass: 'lazy', drums: 'brush', keys: true },
      two: { bars: 'B E C D', lead: ['c', 'f', 'e', 'd'], bass: 'lazy', drums: 'brush', keys: true, pad: true }, air: { bars: 'B D', lead: ['', 'f'], bass: 'still', drums: 'slow', keys: true, pad: true }
    },
    form: 'intro one two one air two one two'
  }
};
