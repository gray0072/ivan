'use strict';

// School Defence — the two cartoons (SPEC › The cartoons) as data, played by ui/cartoon.js, drawn by Art.cast (art/scenes.js,
// art/scenes-props.js) and Art.sceneBack (art/scenes-back.js).
//
// A scene: { id, len: s, text: (name) => the line under the picture, back: [a background, its options], cam, shake, sounds,
//   wipe: how it goes over into the next scene ('sponge' 'zombie' 'puff' 'star', none: a plain cut), music: 0–1 from here on,
//   flash: a white flash at this second, cast: the actors, the first is the farthest }.
// Any property is a value or a track [[time, value, ease], …]: ease names how the value is reached: s smooth (none), l even,
//   i speeding up, o slowing down, b a little too far and back, e springing, d bouncing, x at once. Pairs [x, y] work too.
// cam: [x, base, zoom]: x of the middle, y of the lower edge of the picture. 720 × 340 units over that edge are always seen
//   at zoom 1; a phone sees more to the sides, a desktop more above and a little below. Figures are 80–110 high (bosses up
//   to 190) and stand at y 10…80, so a scene on the ground has base ≈ 92; the roof is at y −260.
// An actor: { who, x, y, s: scale, face: 1 right, −1 left (a track through 0 turns it), rot, sx, sy, a: alpha, in, out: the
//   seconds it is there, …what Art.cast.<who> reads }. A walk finds its steps from x by itself.
// The rule of a gag: a beat of stillness before it, a beat after it. The cat sleeps in every scene of both films.

const CARTOONS = {
  intro: [
    // 1. A sunny morning. The hero is almost on time: a toast in the mouth, homework flying out of the bag
    {
      id: 'morning', len: 6.2, music: 0.9, wipe: 'sponge', text: (name) => tr('Monday morning. {name} is almost on time.', { name }),
      back: ['front', { sky: 'morning', hour: 7.97, chalkX: -190 }],
      cam: [[0, [40, 74, 0.9]], [2.4, [-20, 92, 1.28]], [6, [0, 94, 1.34]]],
      sounds: [[0.1, 'star', 0.5], [1.5, 'push', 0.5], [3.12, 'slip', 0.8], [4.3, 'bell', 1], [4.75, 'pop', 0.7]],
      cast: [
        { who: 'doors', k: 1 },
        { who: 'teacher', id: 'cook', x: 0, y: -2, s: 0.86, act: [[0, 'stand'], [4.6, 'act']], k: [[4.6, 0], [6.2, 1]] },
        { who: 'bench', x: -238, y: 30 }, { who: 'cat', x: -236, y: 2 },
        { who: 'pupil', seed: 9, x: 118, y: 18, act: [[0, 'cheer'], [1.4, 'stand']], face: -1 },
        { who: 'plane', x: [[0.1, 96], [2.1, -330, 'l']], y: [[0.1, -72], [1.1, -190, 'o'], [2.1, -120, 'i']],
          rot: [[0.1, 0.5], [1.1, 0], [2.1, -0.3]], face: -1, s: 0.9, out: 2.1 },
        { who: 'pupil', seed: 12, x: 186, y: 40, face: -1, act: [[0, 'stand'], [4.8, 'cheer']] },
        { who: 'paper', seed: 1, x: [[1.7, -330], [3, -300]], y: [[1.7, -40], [2.3, -86, 'o'], [3.4, 30, 'i']], in: 1.7 },
        { who: 'paper', seed: 2, x: [[2.1, -230], [3.4, -190]], y: [[2.1, -40], [2.6, -100, 'o'], [3.9, 44, 'i']], in: 2.1 },
        { who: 'paper', seed: 3, x: [[2.6, -110], [3.8, -96]], y: [[2.6, -40], [3, -84, 'o'], [4.2, 52, 'i']], in: 2.6 },
        { who: 'hero', bag: 1, toast: [[0, 1], [4.62, 0, 'x']], wind: [[0, 3], [3.4, 1, 'x']],
          mood: [[0, 'wow'], [3.3, 'calm'], [4.6, 'happy']], act: [[0, 'run'], [3.05, 'stand'], [4.6, 'up'], [5.6, 'hero']],
          x: [[0.9, -560], [3.05, -78, 'l'], [3.5, -50, 'o']], y: 46, s: 1.12, step: 62,
            lean: [[0, 0.26], [3.05, 0.26], [3.12, -0.3], [3.55, -0.2], [3.8, 0]], lift: [[4.55, 0], [4.75, 24, 'o'], [5, 0, 'i']] },
        { who: 'toast', x: [[4.62, -26], [5.6, 34, 'l']], y: [[4.62, 2], [5.0, -112, 'o'], [5.6, 50, 'i']], rot: [[4.62, 0], [5.6, 9, 'l']],
          in: 4.62 },
        { who: 'dust', x: -70, y: 48, k: [[3.05, 0], [3.8, 1, 'o']], in: 3.05, out: 3.8, wide: 1.4 }
      ]
    },
    // 2. The town fair: the mover trips over the cat's lunch, the crate falls, the cloud makes everybody yawn
    {
      id: 'fair', len: 7.4, wipe: 'zombie', text: () => tr('At the town fair, somebody dropped a crate of Super Cola X.'),
      back: ['fair', {}],
      cam: [[0, [90, 92, 1]], [2.4, [40, 92, 1.1]], [3.4, [20, 92, 1.14]], [5, [0, 92, 1.1]], [7.4, [-20, 92, 1.14]]],
      shake: [[2.62, 13, 0.55]],
      sounds: [[0.9, 'uuh', 0.3, 1.5], [1.7, 'slip', 0.9], [2.62, 'break', 1], [2.75, 'clang', 0.7], [3.5, 'foam', 0.9],
        [4.1, 'sticky', 0.7], [4.9, 'yawn', 0.9, 1.2], [5.5, 'yawn', 0.9, 0.9], [6.1, 'yawn', 0.8, 0.7]],
      cast: [
        { who: 'wheel', x: 30, y: -190, s: 1 },
        { who: 'cat', x: -238, y: -158, tail: 'hang', noShadow: 1, bubble: [[0, ''], [4.4, '#a4ec84', 'x']] },
        { who: 'cloud', x: 10, y: 6, r: 360, k: [[3.55, 0], [5.6, 1, 'o']], a: [[5.4, 0.85], [7, 0.6]], in: 3.5 },
        { who: 'town', look: 'chef', seed: 3, x: 262, y: 0, s: 0.92, face: -1, awake: [[5.6, 1], [6.1, 0]],
          act: [[0, 'stand'], [2.7, 'reach'], [6, 'yawn']], k: [[6, 0], [7.4, 1]], eyes: [[0, 'happy'], [2.62, 'wide'], [6, 'shut']],
          mouth: [[0, 'smile'], [2.62, 'o'], [6, 'yawn']] },
        { who: 'town', look: 'granny', seed: 2, x: -128, y: 24, s: 1.06, awake: [[4.3, 1], [4.8, 0]],
          act: [[0, 'stand'], [4.8, 'yawn'], [6.4, null, 'x']], k: [[4.8, 0], [6.4, 1]], face: 1,
          eyes: [[0, 'happy'], [2.62, 'wide'], [4.7, 'shut'], [6.4, 'sleepy']],
            mouth: [[0, 'smile'], [2.62, 'o'], [4.7, 'yawn'], [6.4, 'slack']], lift: [[2.62, 0], [2.74, 18, 'o'], [2.9, 0, 'i']] },
        { who: 'pupil', seed: 7, x: [[0, -40], [2.8, -40], [3.7, -480, 'i']], y: 6, act: [[0, 'stand'], [2.75, 'run']],
          face: [[0, 1], [2.6, 1], [2.75, -1]] },
        { who: 'town', kind: 'big', seed: 2, empty: 1, x: [[0, 330], [1.7, 146, 'l'], [2.2, 130, 'o']], y: 34, s: 0.98, face: -1,
          awake: [[5.1, 1], [5.6, 0]], step: 60,
          act: [[0, 'walk'], [2.2, 'stand'], [2.8, 'reach'], [5.5, 'yawn'], [7, null, 'x']], k: [[5.5, 0], [7, 1]],
            eyes: [[0, 'happy'], [1.7, 'wide'], [5.5, 'shut'], [7, 'sleepy']],
            mouth: [[0, 'smile'], [1.7, 'o'], [5.5, 'yawn'], [7, 'slack']],
          near: [[0, [22, -96]], [1.75, [26, -92]], [2.2, [30, -26]], [2.8, [34, -28]], [5.5, [10, -30]]],
            far: [[0, [44, -96]], [1.75, [48, -92]], [2.2, [52, -30]], [2.8, [44, -30]], [5.5, [40, -20]]],
            lean: [[1.65, -0.05], [1.95, 0.42, 'o'], [2.5, 0.1], [3, 0]] },
        { who: 'can', x: [[1.6, 210], [2.3, 330, 'o']], y: [[0, 40], [1.6, 40], [2.3, 40, 'd']],
          rot: [[0, 1.57], [1.6, 1.57], [2.3, 8, 'o']], s: 0.8 },
        { who: 'crate', air: [[0, 1], [2.62, 0, 'x']], k: [[2.62, 0], [2.9, 0.45, 'o'], [3.5, 0.45], [3.7, 1, 'e']],
          x: [[0, 330], [1.7, 146, 'l'], [2.62, 10, 'l']], y: [[0, -94], [0.4, -99], [0.8, -94], [1.2, -99], [1.7, -94], [2.05, -124, 'o'],
          [2.62, 40, 'i']], rot: [[1.7, 0], [2.2, -0.28], [2.62, 0]] },
        { who: 'dust', x: 10, y: 42, k: [[2.62, 0], [3.5, 1, 'o']], in: 2.62, out: 3.5, wide: 2.6, n: 7 },
        { who: 'boom', x: 10, y: 0, r: 110, k: [[2.62, 0], [3.1, 1, 'l']], in: 2.62, out: 3.1 },
        { who: 'can', x: [[2.62, -20], [4.2, -96, 'o']], y: [[2.62, 0], [3.1, 58, 'i'], [4.2, 58]], rot: [[2.62, 0], [4.2, -11, 'o']],
          s: 0.75, in: 2.62 },
        { who: 'can', x: [[2.62, 40], [4, 84, 'o']], y: [[2.62, 0], [3.2, 70, 'i'], [4, 70]], rot: [[2.62, 0], [4, 8, 'o']], s: 0.75,
          in: 2.62 },
        { who: 'cloud', x: 10, y: 74, r: 190, k: [[3.55, 0], [4.6, 1, 'o']], a: [[4, 0.75], [5.4, 0.3]], in: 3.5 }
      ]
    },
    // 3. The whole town at the school door, in a tidy queue; the one who jumps it gets the handbag
    {
      id: 'queue', len: 8, music: 0, text: () => tr('Ten minutes later the whole town came to school. Fast asleep.'),
      back: ['street', { sky: 'green', hour: 8, noChalk: 1 }],
      cam: [[0, [30, 96, 1.04]], [2.4, [-110, 96, 1.26]], [4, [-60, 96, 1.2]], [8, [-10, 96, 1.12]]],
      shake: [[1.92, 9, 0.35], [5.42, 7, 0.3]],
      sounds: [[0.2, 'uuh', 0.8], [1, 'uuh', 0.7, 0.8], [1.92, 'bang', 1.2, 0.6], [2.75, 'knock', 1], [2.98, 'knock', 1], [3.2, 'knock', 1],
        [4.4, 'jump', 0.7], [5.42, 'bang', 1], [5.5, 'dizzy', 1], [6.6, 'uuh', 0.8, 1.3]],
      cast: [
        { who: 'teacher', id: 'pe', x: -262, y: -4, s: 0.86, near: [[0, [22, -30]], [1.9, [4, -30]]],
          far: [[0, [30, -26]], [1.9, [16, -26]]], mood: 'wow', out: 1.95 },
        { who: 'doors', x: -250, k: [[0, 1], [1.45, 1], [1.92, 0, 'i']] },
        { who: 'town', look: 'sleeper', seed: 5, x: [[0, 384], [3.6, 182, 'l']], y: 30, face: -1, act: [[0, 'shuffle'], [3.6, null, 'x']],
          calm: 1 },
        { who: 'town', look: 'office', seed: 1, x: [[0, 286], [3.4, 88, 'l']], y: 34, face: -1, act: [[0, 'shuffle'], [3.4, null, 'x']],
          calm: 1 },
        { who: 'town', look: 'granny', seed: 2, x: [[0, 148], [3.1, -52, 'l']], y: 38,
          face: [[0, -1], [5.1, -1], [5.3, 1], [6.3, 1], [6.5, -1]], act: [[0, 'shuffle'], [3.1, null, 'x']], calm: 1,
          near: [[3.1, [14, -14]], [5.1, [10, -14]], [5.3, [-24, -48]], [5.42, [38, -34], 'i'], [5.8, [36, -10]], [6.4, [6, -2]]],
            eyes: [[0, 'sleepy'], [5.1, 'angry'], [6.4, 'sleepy']], mouth: [[0, 'slack'], [5.1, 'grit'], [6.4, 'slack']] },
        { who: 'town', look: 'postman', seed: 4, x: [[0, 70], [2.5, -156, 'l'], [3.7, -156], [4.2, -132]], y: 36,
          face: [[0, -1], [3.55, -1], [3.75, 1], [4.3, 1], [4.5, -1]], act: [[0, 'shuffle'], [2.5, 'knock'], [3.4, null, 'x']], calm: 1,
          k: [[2.6, 0], [3.35, 1, 'l']] },
        { who: 'town', kind: 'runner', seed: 1, y: 70, x: [[4.2, 430], [5.42, 12, 'l'], [5.75, 26, 'o'], [6.2, 26], [7.8, 256, 'l']],
          face: [[0, -1], [6.2, -1], [6.4, 1]], step: 60,
          act: [[0, 'run'], [5.42, 'stand'], [6.3, 'shuffle']], eyes: [[0, 'wide'], [5.42, 'dizzy']], mouth: [[0, 'yawn'], [5.42, 'o']],
            dizzy: [[0, 0], [5.46, 1, 'x']], lean: [[0, 0.26], [5.4, 0.26], [5.5, -0.5, 'o'], [6.2, 0]], in: 4.2 },
        { who: 'cat', x: -112, y: 86 },
        { who: 'boom', x: 0, y: -8, r: 52, k: [[5.42, 0], [5.9, 1, 'l']], in: 5.42, out: 5.9 },
        { who: 'rays', x: -250, y: -64, r: 74, len: 18, a0: -2.8, a1: -0.34, in: 1.92, out: 2.3 },
        { who: 'dust', x: -250, y: 14, k: [[1.92, 0], [2.6, 1, 'o']], in: 1.92, out: 2.6, wide: 2 }
      ]
    },
    // 4. The radio says "Hold on!" and does not
    {
      id: 'radio', len: 8.2, wipe: 'star', text: () => tr('The radio: “The vaccine will be ready in 30 days. Hold on!”'),
      back: ['staff', {}],
      cam: [[0, [-20, 94, 1]], [5.2, [-10, 92, 1.08]], [6.3, [4, 88, 1.36]], [8.2, [10, 90, 1.3]]],
      shake: [[6.12, 8, 0.4]],
      sounds: [[0.15, 'foam', 0.4, 0.6], [0.7, 'mayor', 0.4, 1.1], [1, 'pick', 0.8], [2.4, 'pick', 0.8, 1.2], [3.8, 'pick', 1, 1.5],
        [4.7, 'knock', 0.6, 1.4], [5.35, 'slip', 0.7, 0.8], [6.12, 'break', 1.1], [6.2, 'clang', 0.6], [7.2, 'hammer', 0.8]],
      cast: [
        { who: 'watcher', clip: [-254, -236, 134, 112], look: 'office', seed: 4, x: 0, wx: [[0, -80], [3, -208, 'l']], wy: -118,
          act: [[0, 'shuffle'], [3, null, 'x']], calm: 1, near: [[3, [20, -34]]], far: [[3, [28, -38]]], walk: [[0, 0], [3, 2.6, 'l']],
          eyes: [[0, 'sleepy'], [6.12, 'wide']], mouth: [[0, 'slack'], [6.12, 'o']] },
        { who: 'teacher', id: 'chemistry', x: -186, y: 4, near: [-12, 0], far: [27, -16],
          mood: [[0, 'focus'], [1.1, 'happy'], [4.9, 'calm'], [6.12, 'wow']],
          head: [[0, [2, 0, 0.12]], [6.12, [2, 0, 0.12]], [6.3, [-2, -2, -0.08]]], lean: [[0, 0.1], [6.1, 0.1], [6.25, -0.08]] },
        { who: 'teacher', id: 'craft', x: 196, y: 6, face: -1, act: [[0, null], [7.05, 'act', 'x']], k: [[7.05, 0], [8.2, 1.1, 'l']],
          mood: [[0, 'calm'], [6.12, 'wow'], [7.05, null, 'x']], near: [[0, [-10, 0]], [7.05, null, 'x']],
          far: [[0, [20, -6]], [7.05, null, 'x']] },
        { who: 'desk', x: 0, y: 34, s: 1.7, c: '#edb876' },
        { who: 'radio', x: 0, y: -44, v: [[0.3, 0], [0.6, 1], [4.6, 1], [4.7, 0]],
          knob: [[4.7, 0], [5.25, 1, 'l'], [6.12, 1], [6.13, 2, 'x']], mast: [[5.35, 0], [5.6, 1, 'b']], fall: [[6.12, 0], [6.5, 1, 'l']] },
        { who: 'cat', x: [[0, -4], [6.12, -4], [6.3, -34]], y: [[0, -128], [6.12, -128], [6.34, -58, 'i'], [6.44, -68, 'o'],
          [6.56, -58, 'i']], noShadow: 1, tail: [[0, 'hang'], [6.12, 0, 'x']], rot: [[6.12, 0], [6.3, -0.12], [6.6, 0]] },
        { who: 'dust', x: 0, y: -44, k: [[6.12, 0], [7, 1, 'o']], in: 6.12, out: 7, wide: 2.4, n: 7 },
        { who: 'hero', x: 118, y: 62, face: -1, act: 'stand', mood: [[0, 'calm'], [1.1, 'wow'], [2.2, 'calm'], [4.7, 'focus'],
          [6.12, 'wow'], [7.4, 'calm']], lean: [[0, 0.06], [6.1, 0.1], [6.25, -0.12]], lift: [[6.12, 0], [6.24, 12, 'o'], [6.4, 0, 'i']] },
        { who: 'pupil', seed: 4, x: -112, y: 66, act: 'point', mood: [[0, 'calm'], [1.1, 'happy'], [4.7, 'calm'], [6.12, 'wow']],
          near: [-9, 2], far: [12, 2] },
        { who: 'bubble', x: -94, y: -104, show: 'vaccine', tail: -1, k: [[0.9, 0], [1.2, 1, 'l'], [2.2, 1], [2.35, 0, 'l']], in: 0.9,
          out: 2.35 },
        { who: 'bubble', x: -94, y: -104, show: 'days', tail: -1, k: [[2.4, 0], [2.7, 1, 'l'], [3.6, 1], [3.75, 0, 'l']], in: 2.4,
          out: 3.75 },
        { who: 'bubble', x: -94, y: -104, show: 'hold', tail: -1, k: [[3.8, 0], [4.1, 1, 'l'], [5, 1], [5.15, 0, 'l']], in: 3.8, out: 5.15 }
      ]
    },
    // 5. Desks and chalk below; on the roof the hero picks a stone. Not that one
    {
      id: 'roof', len: 8.4, wipe: 'sponge', music: 0.8, text: (name) => tr('The pupils build posts, and {name} climbs up to the roof.',
        { name }),
      back: ['front', { hour: 9, boards: 1, noChalk: 1, sunX: 210, sunY: -330 }],
      cam: [[0, [-10, 92, 0.94]], [2.1, [30, 92, 0.96]], [3.6, [116, -236, 1.7]], [6, [112, -234, 1.8]], [7, [122, -238, 1.6]],
        [8.4, [126, -240, 1.46]]],
      sounds: [[0.1, 'push', 0.7], [0.5, 'hammer', 0.8], [1.5, 'push', 0.6], [2.6, 'build', 0.6], [4.6, 'refuse', 0.9],
        [5.4, 'refuse', 0.9, 0.8], [6.3, 'pick', 1], [7.35, 'star', 1]],
      cast: [
        { who: 'doors', k: 0 },
        { who: 'teacher', id: 'craft', x: -226, y: 6, act: 'act', k: [[0, 0], [3, 3, 'l']], out: 3.6 },
        { who: 'ladder', x: 246, y: 12, h: 306, tilt: -0.06 },
        { who: 'pupil', seed: 7, x: [[0, -330], [3.2, 90, 'l']], y: 26, act: 'carry', out: 3.6 },
        { who: 'pupil', seed: 9, x: [[0, -430], [3.4, -30, 'l']], y: 32, act: 'carry', out: 3.6 },
        { who: 'hero', x: [[0, 242], [2.9, 228, 'l'], [3.2, 176]], y: [[0, -40], [2.9, -238, 'l'], [3.2, -262]], face: -1,
          act: [[0, 'climb'], [3.15, 'stand']], walk: [[0, 0], [2.9, 6, 'l']], noShadow: 1, out: 3.3 },
        // two carry a desk, and the cat on it
        { who: 'pupil', seed: 12, x: [[0, -170], [3.4, 330, 'l']], y: 66, act: 'point', near: [-24, -16], far: [-28, -18], mood: 'focus',
          out: 3.6 },
        { who: 'desk', x: [[0, -232], [3.4, 268, 'l']], y: [[0, 40], [0.25, 37], [0.5, 40], [0.75, 37], [1, 40], [1.25, 37], [1.5, 40],
          [1.75, 37], [2, 40], [2.25, 37], [2.5, 40]], out: 3.6 },
        { who: 'cat', x: [[0, -234], [3.4, 266, 'l']], y: [[0, -6], [0.25, -9], [0.5, -6], [0.75, -9], [1, -6], [1.25, -9], [1.5, -6],
          [1.75, -9], [2, -6], [2.25, -9], [2.5, -6]], noShadow: 1, out: 3.6 },
        { who: 'pupil', seed: 4, x: [[0, -296], [3.4, 204, 'l']], y: 66, act: 'point', near: [22, -14], far: [26, -16], mood: 'focus',
          out: 3.6 },
        // the roof
        { who: 'boulder', x: 70, y: -262, s: 0.86, tip: [[4.2, 0], [4.7, 0.03, 'e'], [5.2, 0], [5.5, 0.04, 'e']], in: 2.4 },
        { who: 'hero', x: [[3.3, 172], [3.9, 128]], y: -262, face: [[3.3, -1], [5.95, -1], [6.15, 1]],
          act: [[0, 'stand'], [4.1, 'strain'], [5.8, 'stand'], [6.9, 'hero']],
          mood: [[0, 'calm'], [4.1, 'focus'], [5.8, 'wow'], [6.3, 'calm'], [7.2, 'happy']],
          hold: null, holdFar: [[0, null], [6.62, 'stone', 'x']], near: [[6.2, null], [6.25, [2, 2], 'x'], [6.6, [20, 12]],
            [6.9, null, 'x']], far: [[6.2, null], [6.25, [10, 2], 'x'], [6.6, [24, 14]], [6.9, null, 'x']],
            lean: [[4.1, 0], [4.15, -0.34, 'x'], [5.8, 0, 'x'], [6.2, 0], [6.55, 0.42], [6.9, 0]], wind: [[0, 1], [6.9, 2, 'x']], in: 3.3 },
        { who: 'stone', x: 157, y: -268, s: 0.9, in: 2.4, out: 6.62 },
        { who: 'sweat', x: 124, y: -352, s: 0.8, in: 4.3, out: 5.8 },
        { who: 'rays', x: 145, y: -346, r: 20, len: 11, n: 7, a0: -2.8, a1: 0.2, c: '#ffd24a', in: 7.3 },
        { who: 'dust', x: 112, y: -262, k: [[5.8, 0], [6.4, 1, 'o']], in: 5.8, out: 6.4 }
      ]
    },
    // 6. The calendar opens at day 1, and somebody reads along
    {
      id: 'dayone', len: 5.6, text: (name) => tr('Day 1 of 30. Good luck, {name}!', { name }),
      back: ['wall', { sun: 1 }],
      cam: [[0, [0, 134, 1.04]], [5.6, [6, 134, 1.08]]],
      sounds: [[0.75, 'page', 1.2], [1.7, 'chalk', 0.8], [2, 'chalk', 0.8, 0.8], [2.9, 'uuh', 0.6, 0.8], [4.2, 'yawn', 1]],
      cast: [
        { who: 'town', look: 'sleeper', seed: 5, s: 1.9, x: [[2.5, 330], [3.2, 182, 'o'], [4.9, 184], [5.5, 250, 'i']], y: 212, face: -1,
          calm: 1, act: [[0, null], [4.05, 'yawn', 'x'], [5.3, null, 'x']], k: [[4.05, 0], [5.3, 1]],
          eyes: [[0, 'sleepy'], [3.6, 'wide'], [4.05, 'shut'], [5.3, 'sleepy']],
          mouth: [[0, 'slack'], [3.6, 'o'], [4.05, 'yawn'], [5.3, 'slack']], noShadow: 1, in: 2.5 },
        { who: 'calendar', y: -122, day: 1, cover: [[0.6, 0], [1.3, 1, 'i']], ring: [[1.6, 0], [2.3, 1]] },
        { who: 'pencil', x: [[1.3, 200], [1.6, -34], [1.8, 80], [1.98, 60], [2.15, -60], [2.32, -50], [2.8, -320, 'i']],
          y: [[1.3, 120], [1.6, -58], [1.8, -20], [1.98, 40], [2.15, 40], [2.32, -40], [2.8, 100, 'i']], in: 1.3, out: 2.8 },
        { who: 'cat', x: -6, y: -128, s: 1.15, tail: 'hang', noShadow: 1 }
      ]
    }
  ],

  ending: [
    // 1. Sunrise, the helicopter, the pink rain, and one umbrella
    {
      id: 'rain', len: 8, music: 0.7, wipe: 'star', text: () => tr('Day 30. Here comes the vaccine. Right on time!'),
      back: ['dawn', { boards: 1, hour: 6.2 }],
      cam: [[0, [-20, 92, 0.75]], [2.5, [-10, 92, 0.8]], [3.5, [20, 94, 1.16]], [5.2, [46, 94, 1.28]], [8, [40, 94, 1.3]]],
      sounds: [[0.1, 'drone', 0.8, 0.5], [0.5, 'drone', 0.9, 0.5], [0.9, 'drone', 1, 0.5], [1.3, 'drone', 1, 0.5], [1.7, 'drone', 1, 0.5],
        [2.1, 'drone', 0.8, 0.5], [2.4, 'pick', 1], [2.6, 'splash', 0.4, 1.4], [3.6, 'lob', 1, 1.4], [5.5, 'drone', 1, 0.6],
        [5.75, 'pop', 1], [6, 'splash', 0.9, 1.2]],
      cast: [
        { who: 'pupil', seed: 9, x: -196, y: -262, act: 'cheer', in: 0, s: 0.95 },
        { who: 'hero', x: -256, y: -262, act: [[0, 'stand'], [1.4, 'happy']], mood: 'calm' },
        { who: 'helicopter', x: [[0, 640], [2.3, 40, 'o'], [4.4, 170], [5.6, 20, 'i'], [6.6, -640, 'l']],
          y: [[0, -270], [2.3, -222, 'o'], [4.4, -240], [5.5, -168], [6.6, -250]],
          nose: [[0, 0.16], [2.1, -0.08], [3, 0], [4.6, 0], [5.4, 0.2]], k: [[2.2, 0], [2.7, 1]], s: 0.92, out: 6.6 },
        { who: 'pinkRain', x: 40, y: 78, w: 1100, h: 430, n: 90, k: [[2.4, 0], [3.4, 1]], slant: [[5.2, 0.12], [5.6, 0.3], [6.4, 0.12]],
          in: 2.4 },
        { who: 'town', look: 'chef', seed: 3, x: [[0, 300], [2.8, 214, 'l']], y: 26, face: -1, act: [[0, 'shuffle'], [2.8, null, 'x']],
          calm: 1, head: [[2.8, null], [3, [0, 0, -0.3], 'x']], eyes: [[0, 'sleepy'], [3, 'wide']] },
        { who: 'town', look: 'granny', seed: 2, x: [[0, 40], [2.6, -76, 'l']], y: 30, face: [[0, -1], [6.2, -1], [6.4, 1]],
          act: [[0, 'shuffle'], [2.6, null, 'x']], calm: 1, head: [[2.6, null], [2.9, [0, 0, -0.3], 'x'], [6.2, null, 'x']],
          eyes: [[0, 'sleepy'], [2.9, 'wide'], [6.4, 'happy']], mouth: [[0, 'slack'], [6.4, 'smile']] },
        { who: 'town', look: 'office', seed: 1, x: [[0, 170], [3, 70, 'l']], y: 52, s: 1.08, face: -1,
          act: [[0, 'shuffle'], [3, null, 'x']], calm: 1, hold: [[0, 'cup'], [3.3, 'umbrella', 'x']],
          near: [[3.3, null], [3.35, [12, -6], 'x'], [3.8, [17, -26], 'b'], [5.4, [17, -26]], [5.7, [15, -40]], [8, [15, -34]]],
          open: [[3.6, 0], [3.85, 1, 'b']], flip: [[5.55, 0], [5.78, 1, 'b']], eyes: [[0, 'sleepy'], [3.9, 'happy'], [5.7, 'wide']],
            mouth: [[0, 'slack'], [3.9, 'smile'], [5.7, 'o'], [6.6, 'slack']], lift: [[5.6, 0], [5.8, 16, 'o'], [6.1, 0, 'i']] },
        { who: 'splashPink', x: 72, y: -58, k: [[6, 0], [6.6, 1, 'l']], in: 6, out: 6.6 },
        { who: 'cat', x: -186, y: 74 }
      ]
    },
    // 2. A sneeze goes down the row. The last one keeps everybody waiting, then looks at the watch
    {
      id: 'sneeze', len: 9.6, wipe: 'puff', text: () => tr('One good sneeze, and the town woke up. Someone is 30 days late for work.'),
      back: ['dawn', { boards: 1, hour: 6.4, schoolX: -640 }],
      cam: [[0, [-70, 94, 1.22]], [3.4, [10, 94, 1.22]], [4.4, [60, 92, 1.4]], [6.2, [40, 92, 1.34]], [9.6, [20, 94, 1.24]]],
      shake: [[1.35, 6, 0.3], [2.35, 6, 0.3], [3.2, 6, 0.3]],
      sounds: [[0.5, 'uuh', 0.8, 1.6], [1.35, 'push', 1.3], [1.4, 'uuh', 1, 2], [1.6, 'cured', 0.9], [2.35, 'push', 1.3],
        [2.4, 'uuh', 1, 2.2], [2.6, 'cured', 0.9, 1.1], [3.2, 'push', 1.3, 0.8], [3.25, 'uuh', 1, 1.5], [3.45, 'cured', 0.9, 1.2],
        [4.2, 'uuh', 0.8, 1.4], [5.85, 'pop', 0.6, 1.6], [6.1, 'cured', 1, 1.3], [7.55, 'bell', 0.9], [8, 'slip', 0.9]],
      cast: [
        { who: 'town', look: 'chef', seed: 3, x: -206, y: 26, awake: [[1.45, 0], [1.7, 1]],
          act: [[0, 'inhale'], [1.35, 'sneeze'], [2, 'stand'], [6.1, 'cheer'], [8.2, 'wave']],
          k: [[0.2, 0], [1.3, 1], [1.35, 0, 'x'], [2, 1, 'l']], eyes: [[0, null], [2, 'happy', 'x']], mouth: [[0, null], [2, 'smile', 'x']],
          calm: 1 },
        { who: 'spray', x: -178, y: -22, k: [[1.38, 0], [2.1, 1, 'l']], in: 1.38 },
        { who: 'town', look: 'granny', seed: 2, x: -90, y: 34, awake: [[2.45, 0], [2.7, 1]],
          act: [[0, null], [1.4, 'inhale', 'x'], [2.35, 'sneeze', 'x'], [3, 'stand', 'x'], [6.1, 'cheer'], [8.2, 'wave']],
          k: [[1.4, 0], [2.3, 1], [2.35, 0, 'x'], [3, 1, 'l']], calm: 1, eyes: [[0, 'sleepy'], [1.4, null, 'x'], [3, 'happy', 'x']],
          mouth: [[0, 'slack'], [1.4, null, 'x'], [3, 'smile', 'x']] },
        { who: 'spray', x: -62, y: -20, k: [[2.38, 0], [3.1, 1, 'l']], in: 2.38 },
        { who: 'town', look: 'postman', seed: 4, x: 28, y: 28, awake: [[3.3, 0], [3.55, 1]],
          act: [[0, null], [2.4, 'inhale', 'x'], [3.2, 'sneeze', 'x'], [3.85, 'stand', 'x'], [6.1, 'cheer'], [8.2, 'wave']],
          k: [[2.4, 0], [3.15, 1], [3.2, 0, 'x'], [3.85, 1, 'l']], calm: 1, face: [[0, 1], [4.4, 1]],
          eyes: [[0, 'sleepy'], [2.4, null, 'x'], [3.85, 'happy', 'x'], [4.5, 'wide', 'x'], [6, 'happy', 'x']],
          mouth: [[0, 'slack'], [2.4, null, 'x'], [3.85, 'smile', 'x'], [4.5, 'o', 'x'], [6, 'smile', 'x']] },
        { who: 'spray', x: 58, y: -26, k: [[3.23, 0], [3.95, 1, 'l']], in: 3.23 },
        { who: 'question', x: 140, y: -86, s: 0.8, in: 5.05, out: 5.75 },
        { who: 'town', look: 'office', seed: 1, x: [[0, 142], [7.95, 142], [8.7, 640, 'i']], y: 40, s: 1.04, step: 64,
          awake: [[5.95, 0], [6.15, 1]], hold: [[0, 'cup'], [5.85, null, 'x']], calm: 1,
          act: [[0, null], [3.4, 'inhale', 'x'], [4.9, null, 'x'], [5.8, 'sneeze', 'x'], [6.2, 'stand', 'x'], [6.7, 'watch', 'x'],
            [7.9, 'run', 'x']], k: [[3.4, 0], [4.7, 1], [5.8, 0.72, 'x'], [6.2, 1, 'l'], [6.7, 0, 'x'], [7.4, 0], [7.45, 0.6, 'x'],
            [7.9, 1]],
          eyes: [[0, 'sleepy'], [3.4, null, 'x'], [4.9, 'sleepy', 'x'], [5.8, null, 'x'], [6.2, 'happy', 'x'], [6.7, null, 'x']],
            mouth: [[0, 'slack'], [3.4, null, 'x'], [4.9, 'slack', 'x'], [5.8, null, 'x'], [6.2, 'smile', 'x'], [6.7, null, 'x']] },
        { who: 'spray', x: 170, y: -22, s: 0.5, k: [[5.85, 0], [6.4, 1, 'l']], in: 5.85 },
        { who: 'rays', x: 150, y: -62, r: 42, len: 16, n: 9, a0: -3, a1: -0.1, in: 7.45, out: 7.95 },
        { who: 'dust', x: 146, y: 42, k: [[7.95, 0], [8.8, 1, 'o']], in: 7.95, out: 8.8, wide: 2, n: 7 },
        { who: 'cat', x: [[0, -120], [1.38, -120], [1.7, -92, 'o'], [2.38, -92], [2.7, -52, 'o'], [3.23, -52], [3.6, -6, 'o'], [7.98, -6],
          [8.4, 24, 'o']], y: 78 }
      ]
    },
    // 3. Everybody at work again: the Strongman trains with the pupils…
    {
      id: 'strongman', len: 4.8, wipe: 'sponge', music: 1,
        text: () => tr('The Strongman helps with PE now. Nobody forgets their sports shoes.'),
      back: ['front', { party: 1, hour: 10, noChalk: 1 }],
      cam: [[0, [0, 92, 0.98]], [4.8, [0, 92, 1.04]]],
      sounds: [[0.3, 'strongman', 0.5], [1, 'jump', 0.6], [2.2, 'jump', 0.6], [3.3, 'pick', 1], [3.6, 'star', 0.8]],
      cast: [
        { who: 'doors', k: 1 },
        { who: 'teacher', id: 'pe', x: -206, y: 28, act: [[0, 'stand'], [3.2, 'act']], k: [[3.2, 0], [4.8, 1]] },
        { who: 'job', id: 'strongman', x: 0, y: 52, near: [[0, [-44, -96]], [0.7, [-50, -122]], [1.4, [-44, -96]], [2.1, [-50, -122]],
          [2.9, [-50, -122]], [3.2, [-64, -78], 'b'], [3.5, [-74, -88]], [3.8, [-64, -78]], [4.1, [-74, -88]], [4.4, [-64, -78]]],
          far: [[0, [46, -96]], [0.7, [50, -122]], [1.4, [46, -96]], [2.1, [50, -122]], [2.9, [50, -122]], [3.2, [22, -124]]], act: 'up' },
        { who: 'pupil', seed: 7, act: 'sit', mood: 'happy', x: -112, y: [[0, -112], [0.7, -140], [1.4, -112], [2.1, -140]], s: 0.94 },
        { who: 'pupil', seed: 4, act: 'sit', mood: 'happy', x: 112, face: -1, y: [[0, -112], [0.7, -140], [1.4, -112], [2.1, -140]],
          s: 0.94 },
        { who: 'barbell', w: 122, y: [[0, -96], [0.7, -124], [1.4, -96], [2.1, -124]],
          rot: [[2.9, 0], [3.2, 0.05], [3.6, -0.03], [4, 0.02], [4.4, 0]] },
        { who: 'cat', x: 0, y: [[0, -100], [0.7, -128], [1.4, -100], [2.1, -128]], noShadow: 1, tail: 'hang', s: 0.95 },
        { who: 'pupil', seed: 12, x: 214, y: 40, face: -1, act: 'cheer' }
      ]
    },
    // …the bus stops on time, the cat on its roof does not…
    {
      id: 'bus', len: 5, wipe: 'star', text: () => tr('The school bus is on time again. Even the driver is surprised.'),
      back: ['street', { sky: 'day', hour: 8, noChalk: 1 }],
      cam: [[0, [10, 92, 1]], [1.6, [-20, 92, 1.08]], [5, [-50, 92, 1.16]]],
      sounds: [[0.2, 'digger', 0.3, 1.5], [1.25, 'slip', 0.9, 0.7], [1.7, 'bus', 0.8], [2.6, 'pick', 0.7], [3.4, 'jump', 0.6]],
      cast: [
        { who: 'teacher', id: 'head', x: -216, y: 18, act: [[0, 'stand'], [2.6, 'act']], k: [[2.6, 0], [4.4, 1]] },
        { who: 'busAwake', x: [[0, 760], [1.6, 60, 'o']], y: 66, s: 1.02, face: -1, door: [[2.2, 0], [2.6, 1]],
          tilt: [[0, 0], [1.2, -0.03], [1.65, 0.045], [1.95, 0]], honk: [[1.6, 0], [1.7, 1], [2.1, 0]], walk: [[0, 0], [1.6, -5, 'o']] },
        { who: 'cat', x: [[0, 800], [1.6, 100, 'o'], [2.3, -18, 'o'], [2.7, -26]], y: [[0, -86], [2.3, -86], [2.7, -86]],
          rot: [[2.2, 0], [2.6, -0.12], [3, -0.09], [3.4, -0.12]], noShadow: 1, face: -1, tail: 'hang' },
        { who: 'pupil', seed: 9, x: [[2.7, 20], [3.5, -90, 'l'], [4.2, -186, 'l']], y: [[2.7, 40], [2.9, 18, 'o'], [3.2, 74, 'i']],
          act: 'run', face: -1, in: 2.75 },
        { who: 'pupil', seed: 4, x: [[3.3, 20], [4.1, -96, 'l'], [4.4, -124, 'l']], y: [[3.3, 40], [3.5, 18, 'o'], [3.8, 80, 'i']],
          act: 'cheer', face: -1, in: 3.35 },
        { who: 'dust', x: 190, y: 70, k: [[1.3, 0], [2.2, 1, 'o']], in: 1.3, out: 2.2, wide: 1.6 }
      ]
    },
    // …the Rock Star plays, the builder repairs the wall. Again…
    {
      id: 'rock', len: 6, wipe: 'sponge', text: () => tr('The Rock Star plays for the school. The builder repairs the wall. Again.'),
      back: ['front', { party: 1, hour: 12, noChalk: 1 }],
      cam: [[0, [-20, 92, 1.04]], [2, [0, 92, 1.18]], [6, [30, 92, 1.24]]],
      shake: [[1.3, 5, 0.3], [4.1, 7, 0.35]],
      sounds: [[0.2, 'build', 0.6], [1.3, 'rockstar', 1], [1.85, 'bang', 0.9, 1.4], [2.9, 'build', 0.8], [4.1, 'rockstar', 1, 1.2],
        [4.6, 'bang', 0.9, 1.3], [4.75, 'bang', 0.9, 1.1]],
      cast: [
        { who: 'doors', k: 1 },
        { who: 'amp', x: -196, y: 26, s: 1.1, v: [[1.3, 0], [1.32, 1], [2, 0], [4.1, 0], [4.12, 1], [5, 0]] },
        { who: 'cat', x: -196, y: -52, noShadow: 1, s: 0.95 },
        { who: 'pupil', seed: 7, x: -26, y: 16, act: 'cheer' },
        { who: 'wall', x: 150, y: 40, rows: 4 },
        { who: 'brick', x: [[0, 110], [1.55, 110], [1.95, 62, 'l'], [2.25, 52, 'l'], [2.26, 110, 'x'], [4.3, 110], [4.7, 60, 'l'],
          [5, 48, 'l']], y: [[0, -24], [1.55, -24], [1.95, 52, 'i'], [2.25, 52, 'd'], [2.26, -100, 'x'], [2.7, -100], [2.9, -24],
          [4.3, -24], [4.7, 58, 'i']], rot: [[1.45, 0], [1.95, -2, 'l'], [2.25, -3.14], [2.26, 0, 'x'], [4.1, 0], [4.2, 0.12], [4.3, -0.1],
          [4.7, -2.4, 'l'], [5, -3.14]] },
        { who: 'brick', x: [[4.4, 170], [4.85, 214, 'l'], [5.1, 222]], y: [[4.4, -24], [4.85, 60, 'i']],
          rot: [[4.2, 0], [4.85, 2, 'l'], [5.1, 3.14]] },
        { who: 'job', id: 'digger', x: 240, y: 46, s: 1.18, face: -1, hold: 'trowel', act: 'stand',
          far: [[0, [30, -40]], [0.6, [34, -34]], [1.2, [14, -4]], [2.26, [14, -4]], [2.35, [40, -52]], [2.8, [38, -52]], [2.95, [38, -34]],
          [3.3, [12, -4]]], near: [[0, [16, -8]], [3.3, [16, -8]], [3.6, [22, -44]], [4.05, [22, -44]], [4.4, [8, 0]]],
          eyes: [[0, 'happy'], [1.9, 'wide'], [2.4, 'sleepy'], [3.2, 'happy'], [4.7, 'wide'], [5.2, 'sleepy']],
            mouth: [[0, 'smile'], [1.9, 'o'], [2.4, 'grit'], [3.2, 'smile'], [4.7, 'o'], [5.2, 'grit']],
            head: [[0, [0, 0, 0.06]], [1.9, [0, 0, 0.06]], [2, [1, 1, 0.2]], [2.4, [0, 0, 0]], [4.7, [0, 0, 0]], [4.8, [1, 1, 0.2]]] },
        { who: 'job', id: 'rockstar', x: -112, y: 60, act: 'play', k: [[1.1, 0], [1.3, 0.75, 'i'], [1.9, 1], [2.6, 1], [3.9, 1.0],
          [4.1, 1.75, 'i'], [4.8, 2]] },
        { who: 'rays', x: -106, y: -10, r: 74, len: 20, n: 10, a0: -3, a1: 0, in: 1.3, out: 1.8 },
        { who: 'rays', x: -106, y: -10, r: 80, len: 24, n: 11, a0: -3, a1: 0, in: 4.1, out: 4.7 },
        { who: 'notes', x: -60, y: -76, dx: 120, in: 1.4 }
      ]
    },
    // …the circus shows its best trick…
    {
      id: 'circus', len: 6, wipe: 'sponge', text: () => tr('The circus shows its best trick: around the world in three seconds.'),
      back: ['front', { party: 1, hour: 15, noChalk: 1 }],
      cam: [[0, [-30, 92, 1.02]], [1.4, [-20, 92, 1.06]], [6, [0, 92, 1.1]]],
      shake: [[1.3, 11, 0.5]],
      sounds: [[0.1, 'circus', 0.7], [0.5, 'chalk', 0.7, 0.6], [1.3, 'burst', 1.1], [1.6, 'jump', 0.7], [3.55, 'jump', 0.7, 0.8],
        [4.15, 'splash', 0.4], [4.9, 'won', 0.5]],
      cast: [
        { who: 'doors', k: 1 },
        { who: 'job', id: 'cannon', seed: 2, act: 'fly', x: [[1.3, -110], [2.2, 660, 'l']], y: [[1.3, -40], [2.2, -330, 'o']],
          rot: [[1.3, -0.5], [2.2, -0.1]], noShadow: 1, in: 1.3, out: 2.2 },
        { who: 'cannon', x: -178, y: 48, k: [[1.3, 0], [2.2, 1, 'l']], fuse: [[0.2, 0], [1.3, 1, 'l']] },
        { who: 'job', id: 'cannon', seed: 2, act: [[0, 'fly'], [4.2, 'stand', 'x'], [4.85, 'cheer', 'x']],
          x: [[3.4, -660], [4.2, -28, 'l']], y: [[3.4, -250], [4.2, 40, 'i']], rot: [[3.4, 0.1], [4.1, 0.35], [4.2, 0, 'x']],
          sy: [[4.2, 1], [4.22, 0.62, 'x'], [4.6, 1, 'e']], eyes: [[0, null], [4.2, 'dizzy', 'x'], [4.85, 'happy', 'x']],
          mouth: [[0, null], [4.2, 'o', 'x'], [4.85, 'smile', 'x']], in: 3.4 },
        { who: 'cat', x: -258, y: [[0, 20], [1.3, 20], [1.42, -14, 'o'], [1.6, 20, 'i']], s: 0.9 },
        { who: 'dust', x: -110, y: -34, k: [[1.3, 0], [2.3, 1, 'o']], in: 1.3, out: 2.3, wide: 2.4, n: 7 },
        { who: 'job', id: 'circus', x: 214, y: 56, face: [[0, -1], [1.9, -1], [2.1, 1], [3.5, 1], [3.7, -1]], hold: 'cane',
          act: [[0, 'stand'], [1.3, 'wave', 'x'], [2.6, 'stand', 'x'], [4.85, 'cheer', 'x']],
          eyes: [[0, 'happy'], [2.7, 'sleepy'], [3.6, 'happy']], mouth: 'smile',
          head: [[0, null], [1.4, [0, 0, -0.25], 'x'], [2.6, null, 'x']] },
        { who: 'pupil', seed: 9, x: 66, y: 20, face: [[0, -1], [1.7, -1], [1.9, 1], [3.6, 1], [3.75, -1]],
          act: [[0, 'stand'], [4.85, 'cheer', 'x']] },
        { who: 'pupil', seed: 12, x: 118, y: 40, face: [[0, -1], [1.75, -1], [1.95, 1], [3.6, 1], [3.75, -1]],
          act: [[0, 'stand'], [4.85, 'cheer', 'x']] },
        { who: 'dust', x: -20, y: 44, k: [[4.2, 0], [4.9, 1, 'o']], in: 4.2, out: 4.9, wide: 2 }
      ]
    },
    // …and the Mayor gives a medal, a little too heavy
    {
      id: 'medal', len: 6, wipe: 'star', text: (name) => tr('A medal for {name}! And the Mayor says sorry to the microphone.', { name }),
      back: ['front', { party: 1, hour: 16, noChalk: 1 }],
      cam: [[0, [10, 92, 1.1]], [2, [-10, 92, 1.34]], [6, [-20, 92, 1.4]]],
      shake: [[2.9, 6, 0.35]],
      sounds: [[0.1, 'mayor', 0.8], [1.9, 'star', 1], [2.9, 'bang', 1, 0.7], [3.9, 'clear', 0.8], [4.6, 'won', 0.5]],
      cast: [
        { who: 'doors', k: 1 },
        { who: 'pupil', seed: 9, x: -178, y: 14, act: 'cheer' },
        { who: 'pupil', seed: 12, x: -128, y: 8, act: 'cheer' },
        { who: 'pupil', seed: 4, x: 166, y: 12, face: -1, act: 'cheer' },
        { who: 'teacher', id: 'cook', x: 212, y: 18, face: -1, act: 'stand' },
        { who: 'job', id: 'mayor', x: 76, y: 48, face: -1, act: [[0, 'give'], [2.1, 'stand', 'x'], [4, 'wave', 'x']],
          medal: [[0, 1], [1.95, 0, 'x']], eyes: [[0, 'happy'], [2.95, 'wide'], [3.8, 'happy']],
          mouth: [[0, 'smile'], [2.95, 'o'], [3.8, 'smile']], near: [[0, [34, -18]], [1.5, [44, -30]], [2.1, null, 'x']],
          far: [[0, [40, -20]], [1.5, [50, -34]], [2.1, null, 'x']] },
        { who: 'mic', x: 144, y: 60, face: 1, bitten: 1, plaster: 1 },
        { who: 'hero', x: -44, y: 52, s: 1.08, act: [[0, 'stand'], [2.1, 'stand'], [4.1, 'up', 'x'], [5, 'hero', 'x']],
          mood: [[0, 'calm'], [1.9, 'happy'], [2.6, 'wow'], [4.1, 'happy']], medal: [[0, 0], [1.95, 0.72, 'x']],
          lean: [[2.3, 0], [2.9, 1.0, 'i'], [3.4, 0.94], [3.9, -0.16, 'b'], [4.2, 0]], lift: [[4.1, 0], [4.3, 18, 'o'], [4.5, 0, 'i']] },
        { who: 'cat', x: -150, y: 76, s: 0.95 },
        { who: 'dust', x: 10, y: 56, k: [[2.9, 0], [3.6, 1, 'o']], in: 2.9, out: 3.6 },
        { who: 'confetti', x: 0, y: 80, n: 46, in: 1.9 }
      ]
    },
    // 4. The photo of the whole school
    {
      id: 'cheese', len: 4.6, text: () => tr('Everybody say “cheese”!'), flash: 3.5,
      back: ['front', { party: 1, hour: 17, noChalk: 1 }],
      cam: [[0, [0, 94, 0.96]], [4.6, [0, 94, 1.06]]],
      sounds: [[0.9, 'tap', 1], [1.7, 'tap', 1], [2.5, 'tap', 1, 1.3], [3.2, 'jump', 0.8], [3.5, 'dizzy', 1], [3.52, 'pick', 1, 1.5]],
      cast: [
        { who: 'doors', k: 1 },
        { who: 'job', id: 'strongman', x: -148, y: 6, act: 'stand', eyes: 'happy', mouth: 'smile', empty: 1, s: 0.92 },
        { who: 'job', id: 'rockstar', x: -62, y: 4, act: 'cheer', s: 0.95 },
        { who: 'job', id: 'mayor', x: 66, y: 4, face: -1, act: 'stand', eyes: 'happy', mouth: 'smile' },
        { who: 'job', id: 'circus', x: 142, y: 4, face: -1, act: 'wave' },
        { who: 'job', id: 'digger', x: 214, y: 10, face: -1, act: 'stand', empty: 1 },
        { who: 'teacher', id: 'chemistry', x: -224, y: 16, act: 'stand' },
        { who: 'teacher', id: 'craft', x: 268, y: 22, face: -1, act: 'stand' },
        { who: 'teacher', id: 'pe', x: -106, y: 24, act: 'stand' }, { who: 'teacher', id: 'cook', x: 106, y: 24, face: -1, act: 'stand' },
        { who: 'pupil', seed: 7, x: -172, y: 44, act: 'cheer' }, { who: 'pupil', seed: 9, x: 170, y: 44, act: 'cheer', face: -1 },
        { who: 'pupil', seed: 12, x: -66, y: 46, act: 'stand', k: 1 },
        { who: 'pupil', seed: 2, x: 70, y: 46, act: 'stand', k: 1, face: -1 },
        { who: 'job', id: 'cannon', seed: 2, act: 'fly', x: [[3.1, -420], [4.1, 460, 'l']],
          y: [[3.1, -60], [3.5, -124, 'o'], [4.1, -40, 'i']], noShadow: 1, in: 3.1, out: 4.1 },
        { who: 'hero', x: 0, y: 58, s: 1.1, act: 'hero', mood: 'happy', medal: 0.5 },
        { who: 'cat', x: [[0, -6], [3.1, -6], [3.3, 0]], y: 82 },
        { who: 'pupil', seed: 4, x: [[0, 330], [1.9, 330], [3.05, 128, 'l']], y: 62, face: -1, act: [[0, 'run'], [3.05, 'cheer', 'x']] }
      ]
    },
    {
      id: 'photo', len: 4.6, photo: ['cheese', 3.62], wipe: 'sponge', text: (name) => tr('The whole school, and {name} in the middle.',
        { name }),
      back: ['wall', {}], cam: [[0, [0, 176, 0.78]], [4.6, [0, 176, 0.81]]],
      sounds: [[0.25, 'book', 0.7], [1, 'star', 0.9]],
      cast: [{ who: 'cat', x: 118, y: 150, s: 1.15, noShadow: 1 }]
    },
    // 5. The last leaf falls, the bell rings, and after thirty-one days the cat wakes up
    {
      id: 'day31', len: 10.4, text: () => tr('Day 31: a normal school day. Homework: page 12.'),
      back: ['wall', { sun: 1 }], music: 0.8,
      cam: [[0, [0, 134, 1.04]], [3, [0, 134, 1.06]], [4.6, [0, -44, 1.7]], [9, [0, -44, 1.75]], [10.4, [0, 130, 1.06]]],
      sounds: [[1, 'page', 1.2], [2.6, 'bell', 1], [4.9, 'pop', 0.5, 0.8], [6, 'jump', 0.4, 0.7], [7.4, 'uuh', 0.7, 2.4], [9, 'push', 0.5]],
      cast: [
        { who: 'calendar', y: -122, day: 30, next: 31, fall: [[0.9, 0], [3, 1, 'l']] },
        { who: 'cat', x: -6, y: -128, s: 1.15, noShadow: 1, tail: 'hang', mode: [[0, 'sleep'], [4.8, 'one', 'x'], [5.9, 'sit', 'x'],
          [7.3, 'yawn', 'x'], [8.5, 'sit', 'x'], [8.9, 'sleep', 'x']], look: [[4.8, 0], [5.2, 1.6], [5.6, -1.6], [6.2, 0], [6.5, -2],
          [6.9, 2], [7.2, 0]],
          stretch: [[5.9, 1], [6.3, 0, 'b'], [7.3, 0], [7.7, 0.8], [8.4, 0.8], [8.6, 0]],
            turn: [[6.3, 0], [6.6, -0.12], [6.9, 0.14], [7.2, 0]], sy: [[8.9, 0.7], [9.2, 1, 'b']] },
        { who: 'rays', x: 6, y: -188, r: 36, len: 12, n: 7, a0: -2.9, a1: -0.24, in: 5.9, out: 6.4 }
      ]
    }
  ]
};
