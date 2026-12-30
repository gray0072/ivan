'use strict';

// ============================================================
// Aeropilot — the missions of chapters 3 and 4 (spec/missions.md):
// night, fog, the volcano, the slow balloon, the Colossus, the
// storm. The same shape as data/missions-1.js; a step's `lines`
// are the radio in the middle of it (sim/story.js, tell()).
// All texts are English here, translated in data/lang-*.js.
// ============================================================

MISSIONS.push(
  {
    id: 'night-mail', chapter: 3, title: 'Night mail', who: 'marta',
    brief: 'The Baron has closed the sky with searchlights. But a letter for Palm Bay cannot wait until morning. Fly low, over the waves, from lantern to lantern. Shhh.',
    env: 'night', start: { field: 'west' },
    steps: [
      { type: 'stealth',
        points: [[-1500, 45, 820], [-1130, 28, 1060], [-760, 28, 1330], [-470, 28, 1720], [-560, 28, 2180], [-760, 28, 2620], [-640, 28, 3080], [-330, 40, 3420]],
        towers: [
          { x: -1130, z: 700, y: 210, pitch: -0.26, length: 520, face: 3.3 },
          { x: -930, z: 1560, y: 200, pitch: -0.24, length: 520, face: 0.5 },
          { x: -390, z: 1330, y: 215, pitch: -0.26, length: 540, face: 4.2 },
          { x: -780, z: 1990, y: 95, pitch: -0.2, length: 400, face: 1.2, amp: 1.1, s: 9.5, angle: 0.14 },
          { x: -430, z: 2480, y: 95, pitch: -0.2, length: 400, face: 5, amp: 1.1, s: 8, angle: 0.14 },
          { x: -930, z: 2960, y: 95, pitch: -0.2, length: 420, face: 1.5, amp: 1, s: 7, angle: 0.14 }
        ],
        say: [['marta', 'The fishermen lit lanterns for you. Stay low: the lights do not reach the waves.']], hint: 'Fly low, out of the lights',
        lines: {
          lit: [['kid', 'You are in the light! Get out, get out!']],
          at2: [['kid', 'I am whispering. I do not know why. Are you whispering?']],
          at3: [['bolt', 'The next airships hang low. Their lights touch the sea: wait, then go!']],
          at7: [['marta', 'Almost through. I see nothing, and that is good.']],
          lamp: [['bolt', 'A lamp went out! I did not see who did it. Good shot, by the way!']],
          alarm1: [['baron', 'A plane! At night! Without a ticket! Drones, bring that pilot to the Baron!']],
          alarm2: [['baron', 'You again? Baron Puff is in his pyjamas!']],
          alarm3: [['baron', 'Does nobody sleep in this sky? Baron Puff cannot sleep either, if you must know.']]
        } },
      { type: 'land', field: 'south', say: [['marta', 'Runway lights ahead. White is the line, green is the start. Softly now.']], hint: 'Land by the lights' }
    ],
    goals: [{ type: 'max', key: 'alarms', n: 0, text: 'Raise no alarm' }, { type: 'time', s: 140, text: 'Deliver the letter in {s} seconds' }],
    end: ['marta', 'It was a birthday card, for a grandmother. She turned 90 at midnight. Worth it.']
  },
  {
    id: 'lost-in-the-fog', chapter: 3, title: 'Lost in the fog', who: 'kid',
    brief: 'Three boats did not come home, and the fog is as thick as soup. Your radio hears them: fly where the signal grows, look for red flares, and drop a raft beside each boat.',
    env: 'fog', start: { field: 'central', end: 1 }, noGuns: true,
    steps: [
      { type: 'search',
        boats: [{ x: -1650, z: -250, look: 'fisher', key: 'fisher' }, { x: -2350, z: -1450, look: 'sail', key: 'sail' }, { x: -1300, z: -2250, look: 'yacht', key: 'baron', round: [110, 13] }],
        say: [['kid', 'I hear beeps! They get louder when you fly the right way.']], hint: 'Turn to where the signal is strongest', teach: 'drop',
        lines: {
          flare: [['marta', 'A red flare! Somebody has heard your engine.']],
          miss: [['marta', 'They cannot swim that far. Drop another one, a bit closer.']],
          'found:fisher': [['marta', 'The fishing boat! Drop a raft close beside it.']],
          'saved:fisher': [['kid', 'They say thank you! They offer you a fish. A big one.']],
          'found:sail': [['kid', 'A sailing boat! That is my teacher! Please do not tell him about my homework.']],
          'saved:sail': [['bolt', 'Safe! But one signal out there is odd: it plays a march. About the Baron.']],
          'found:baron': [['bolt', 'It is the Baron! His wheel is stuck. Drop the raft where he is going to be.'], ['baron', 'Baron Puff is not lost! He sails in circles because he LIKES circles.']],
          'saved:baron': [['baron', 'Hm. Th ... thank you. What a strange word. Baron Puff has not used it for years.']]
        } },
      { type: 'land', field: 'north', say: [['marta', 'All safe! The nearest runway is Frost Cape. The marker shows the way down.']], hint: 'Trust the marker' }
    ],
    goals: [{ type: 'stat', key: 'cleanDrops', n: 3, text: 'Save each boat with the first raft' }, { type: 'time', s: 170, text: 'Bring everybody home in {s} seconds' }],
    end: ['marta', 'The Baron sent a raft back, folded, with a bow on it. No letter. But a bow!']
  },
  {
    id: 'medicine', chapter: 3, title: 'Medicine for Smoke Rock', who: 'marta',
    brief: 'Smoke Rock is erupting! Ada, who watches the volcano, has broken her leg. Bring her the medicine, then fly her out. A red shadow on the ground is where a rock comes down.',
    env: 'ash', start: { field: 'central' }, noGuns: true,
    steps: [
      { type: 'dodge', field: 'east', s: 135, power: 0.9, clouds: [[1250, 190, 330, 130], [1650, 150, 560, 140], [1750, 200, 60, 130]],
        say: [['marta', 'Medicine on board. Fly straight and the rocks find you. So keep turning, pilot!']], hint: 'A shadow on your way? Turn!',
        lines: {
          rocks: [['kid', 'Rocks! Big ones! They fall where you are GOING to be!']],
          ash: [['bolt', 'Ash! She is coughing! Out of the cloud, please!']],
          near: [['bolt', 'That one scratched the paint. I heard it!']],
          hit: [['bolt', 'Ouch! I felt that one in my own knee.']],
          late: [['marta', 'Hurry, the medicine must stay cold!']]
        } },
      { type: 'dodge', field: 'central', s: 165, power: 1.3, calm: 0.35, crater: true, clouds: [[1900, 170, -350, 130], [1500, 210, 250, 140], [1450, 140, -250, 130], [1050, 180, 150, 120]],
        say: [['kid', 'Ada asks: can you fly over the crater? In 40 years she has never seen it from above.']], hint: 'Home to Harbour, or over the crater first?',
        lines: {
          crater: [['kid', 'She is singing! She says it is the most beautiful thing in the world!']],
          near: [['kid', 'Ada counts the rocks. She wants a closer one.']],
          ash: [['bolt', 'Not the ash again! I have just cleaned her!']],
          hit: [['kid', 'Ada says: again! That is Ada, not me!']],
          late: [['marta', 'The doctor is waiting at the runway. Come home!']]
        } }
    ],
    goals: [{ type: 'stat', key: 'crater', n: 1, text: 'Show Ada the crater from above' }, { type: 'damage', n: 1, text: 'Be hit at most {n} time' }],
    end: ['marta', 'Ada will dance again in a month. She has asked for the same pilot.']
  },
  {
    id: 'slow-balloon', chapter: 4, title: 'The slow balloon', who: 'marta',
    brief: 'The school of Palm Bay flies to Harbour in its own balloon: eleven children and a goat. The Baron\'s drones attack everything that is not his. Stay with them!',
    env: 'day', air: true, start: { field: 'south' },
    steps: [
      { type: 'escort', from: [520, 170, 1780], to: [220, 190, 640],
        waves: [
          { at: 0.1, groups: [[1.4, 3]] },
          { at: 0.38, groups: [[-1.5, 2], [1.7, 2]] },
          { at: 0.68, groups: [[-0.4, 1]], carrier: true }
        ],
        say: [['marta', 'There they are, slow and proud. Do not let a drone come near.']], hint: 'Keep the drones off the balloon', teach: 'fire',
        lines: {
          met: [['kid', 'It is my class! I am in the basket! HELLO! That is the goat, not me.']],
          wave1: [['marta', 'Drones from the right! They go for the balloon, not for you.']],
          wave2: [['marta', 'Now from both sides. Take one side first, quickly!']],
          wave3: [['bolt', 'A fat one! It carries more of them inside. Shoot the big one!']],
          trick1: [['kid', 'The class wants a trick! Fly round us, through the rings!']],
          trick2: [['kid', 'Again! Again! The goat liked it most!']],
          cheer1: [['kid', 'WOOOW! We patched a hole while you did that!']],
          cheer2: [['kid', 'Nobody is afraid any more. Only the teacher.']],
          trick3: [['kid', 'One more, one more! The goat goes first!']],
          cheer3: [['kid', 'That was the best school trip of the world! We can see Harbour already!']],
          ship: [['kid', 'Pilot ... what is THAT behind the clouds?'], ['baron', 'A surprise! From Baron Puff! For everybody!']],
          hurt: [['baron', 'Stop it! Bad drones! That is a SCHOOL! ... They do not listen to me.']],
          again: [['kid', 'We threw out the sandbags! And the homework! We still fly!']],
          low: [['marta', 'The balloon has more patches than balloon! Get those drones!']]
        } }
    ],
    goals: [{ type: 'stat', key: 'tricks', n: 7, text: 'Fly through {n} rings for the children' }, { type: 'stat', key: 'patches', n: 8, text: 'Keep the balloon almost whole' }],
    end: ['kid', 'We are down, the goat too! That ship is as long as our street. And it has a moustache.']
  },
  {
    id: 'colossus', chapter: 4, title: 'The Colossus', who: 'marta',
    brief: 'It hangs over Harbour: the Colossus, 300 metres of Baron. It covers the sun and lets no plane out. Nobody will be hurt. But this ship has to come down a little.',
    env: 'evening', air: true, start: { x: -350, y: 260, z: 1500, heading: 0.15 },
    steps: [
      { type: 'boss', phase: 1, center: [0, 0], angle: 2.6,
        say: [['baron', 'Look up, Harbour! All of you! Baron Puff is the biggest thing in the sky!'], ['marta', 'Four engines, two on each side. Without them it only floats.']],
        hint: 'Shoot the four engines',
        lines: {
          left3: [['bolt', 'One engine out! It turns slower already.']],
          left1: [['baron', 'That was an expensive propeller! And it was the pretty one!']],
          help: [['bolt', 'Wait, I am sending you the BIG corks! Twice the pop!']],
          later: [['kid', 'The hull stops your bullets! Fly round to the engines!']]
        } },
      { type: 'boss', phase: 2, center: [0, 0],
        say: [['baron', 'Enough! Confetti cannons! Baron Puff will decorate you!'], ['marta', 'A hatch opens, it glows, it shoots. Hit it while it is open!']],
        hint: 'Shoot the open cannon, dodge its balls',
        lines: {
          left3: [['kid', 'There is confetti in my soup! And I am on another island!']],
          left1: [['baron', 'Why do you not just go away? Everybody else goes away.']],
          help: [['bolt', 'More big corks! She has never had so much fun!']],
          later: [['bolt', 'The top one shoots a ring: straight through the middle, believe me!']]
        } },
      { type: 'boss', phase: 3, center: [0, 0],
        say: [['baron', 'You will not touch the banner! It is the best thing Baron Puff ever wrote!'], ['kid', 'It says LOOK AT ME. It hangs on four ropes, under the belly.']],
        hint: 'Fly under the ship and shoot the four knots',
        lines: {
          left3: [['marta', 'One rope gone! The ship is running away now. Stay under it!']],
          help: [['bolt', 'Big corks for thick ropes. Off you go!']],
          left1: [['baron', 'Please ... not the banner. Then nobody will know that I am here.']]
        } },
      { type: 'boss', phase: 4, center: [0, 0],
        say: [['baron', 'All right. All right! The sky is yours. Take it.'], ['kid', 'He sounds sad. Do you think that he has anybody to have dinner with?']],
        lines: { } }
    ],
    goals: [{ type: 'damage', n: 2, text: 'Be hit at most {n} times' }, { type: 'time', s: 260, text: 'Win in {s} seconds' }],
    end: ['marta', 'The mail flies again. But I do not like that sky. A storm is coming, and he is out there.']
  },
  {
    id: 'great-storm', chapter: 4, title: 'The great storm', who: 'marta',
    brief: 'The worst storm in thirty years. The Colossus has no engines, no crew, and the wind drives it to the volcano. The Baron is alone on board. Bolt has made four hooks. You know what to do.',
    env: 'storm', start: { field: 'central' }, noGuns: true,
    steps: [
      { type: 'rescue', part: 'reach', ship: [1450, 360, -900], to: [2900, 210, 250], wind: [4, 2], gusts: 0.7, bolts: 1,
        say: [['marta', 'A violet circle ahead: lightning strikes there in two seconds. Go round it!']], hint: 'Fly round the violet circles',
        lines: { later: [['baron', 'Hello? Is anybody on this channel? It is ... a very big ship for one person.']] } },
      { type: 'rescue', part: 'hook', s: 150, to: [2900, 210, 250], wind: [4, 2], gusts: 0.8, bolts: 0.35,
        say: [['bolt', 'Four loops, two on each side. Fly along the ship, close and slow, and the hooks catch.']], hint: 'Fly along the ship, through the loops',
        lines: {
          flaps: [['bolt', 'Flaps down, she flies slowly now. Nice and close!']],
          hook1: [['baron', 'You? After all I did? You came back?']],
          hook2: [['marta', 'Two hold! Take the others in any order, from any side.']],
          hook3: [['baron', 'I gave the crew all the parachutes. There was one too few, you see.']],
          rocks: [['kid', 'He is close to the rocks! Hurry!']]
        } },
      { type: 'rescue', part: 'tow', points: [[1750, 260, -900], [1400, 230, -750], [1180, 200, -350], [1120, 170, 120], [1050, 140, 600], [900, 110, 1050]], wind: [3, 5], gusts: 1, bolts: 0.8,
        say: [['bolt', 'All four hold! She is heavy as a house now. Boost when she sinks!']], hint: 'Tow the ship through the gates', teach: 'boost',
        lines: {
          gate1: [['baron', 'I wanted everybody to look up at me. And they did. But nobody ever waved.']],
          gate3: [['kid', 'I waved, once! From my roof! You were very shiny.']],
          gate4: [['baron', 'That was you? The boy on the roof? ... I waved back. Nobody saw it.']],
          gate5: [['marta', 'There is the bay, pilot. Set him down softly.']]
        } },
      { type: 'rescue', part: 'land', field: 'central', wind: [1.5, 6], gusts: 0.35, bolts: 0,
        say: [['baron', 'She lies on the water like a duck. I am in your mail bag, by the way. I jumped.'], ['marta', 'The wind blows from the side. Point the nose a little into it.']], hint: 'Side wind: hold the line',
        lines: { home: [['baron', 'Is there ... would there be tea? I could wash the cups. I have never washed a cup.'], ['kid', 'We found your letter, the one to "Anybody". This is the answer: come in!']] } }
    ],
    goals: [{ type: 'damage', n: 1, text: 'Be hit at most {n} time' }, { type: 'landing', grade: 'good', text: 'Land well in the side wind' }],
    end: ['kid', 'He carries letters now, in his smallest balloon. And every morning he waves first!']
  }
);
