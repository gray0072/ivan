'use strict';

// ============================================================
// Aeropilot — the missions of chapters 1 and 2 (spec/missions.md).
// A mission: id, chapter, title, who (gives the briefing), brief,
// env, start, steps, goals (two, one star each; text: read with
// Mission.goalText), end (the closing radio line). safe: the last
// heart is never lost. A step: say (radio at its start), at[n]
// (after its n-th ring, parcel …), hint + teach (the new control).
// All texts are English here, translated in data/lang-*.js.
// ============================================================

const CHAPTERS = [
  { n: 1, title: 'The new pilot' },
  { n: 2, title: 'The sky is for sale' },
  { n: 3, title: 'Dark and fog' },
  { n: 4, title: 'The Colossus' }
];

const MISSIONS = [
  {
    id: 'first-mail', chapter: 1, title: 'First mail', who: 'marta',
    brief: 'Welcome to the Seagull Post! We have one plane, the Swift, and one pilot: you. Take the morning letters to Harbour.',
    env: 'morning', start: { field: 'west' }, noGuns: true, safe: true,
    steps: [
      { type: 'rings', r: 36, points: [[-1680, 110, 400], [-1400, 125, 250], [-1080, 130, 330]],
        say: [['marta', 'Good morning, pilot! The Swift takes off by herself. Then she is yours.']],
        at: { 1: [['bolt', 'She turns! I mean, of course she turns. I built her.']] },
        hint: 'Turn to the ring', teach: 'turn' },
      { type: 'rings', r: 34, points: [[-820, 185, 620], [-900, 240, 960], [-1250, 235, 1130], [-1560, 150, 1010]],
        say: [['kid', 'Hi, new pilot! I am Nils. I am nine and I hear everything on my radio.']],
        at: { 2: [['bolt', 'Now down again. Gently, that paint is fresh!']], 3: [['kid', 'I can see you from my roof!']] },
        hint: 'Climb to the ring', teach: 'climb' },
      { type: 'land', field: 'central', say: [['marta', 'Harbour is ahead. Line up with the runway and come down softly, like a seagull.']],
        hint: 'Follow the marker down to the runway', teach: 'land' }
    ],
    goals: [{ type: 'landing', grade: 'good', text: 'Land well: Good or Perfect' }, { type: 'stat', key: 'centers', n: 5, text: 'Fly through the middle of {n} rings' }],
    end: ['marta', 'The letters are dry and the plane is in one piece. You are hired!']
  },

  {
    id: 'balloons', chapter: 1, title: 'Balloons over the harbour', who: 'marta',
    brief: 'Somebody hung balloons over Harbour, and all of them have the same face. No seagull can get through. Bolt has put two pop-guns on the Swift.',
    env: 'day', start: { field: 'central' },
    steps: [
      { type: 'pop', say: [['bolt', 'Pop-guns loaded! They shoot corks. Very fast corks.']], hint: 'Keep firing while the frame is on a balloon', teach: 'fire',
        groups: [
          { shape: 'line', at: [900, 120, 250], h: 1.3, n: 6, gap: 55, color: 0, colors: 1 },
          { shape: 'snake', at: [1250, 150, -420], h: 0, n: 9, r: 70, gap: 52, color: 1, colors: 2, gold: [4], prize: { 8: 'boost' } }
        ],
        at: { 1: [['baron', 'Who pops the balloons of Baron Puff? They are art! They are the Baron\'s face!']] } },
      { type: 'pop', flee: { v: 84, path: [[150, 170, -1400], [-600, 190, -1250], [-1150, 200, -600], [-1250, 180, 200], [-800, 170, 950], [100, 190, 1200], [1000, 190, 900], [1350, 180, 0], [1050, 170, -900]] },
        say: [['baron', 'Not the golden one! Fly, golden beauty, fly!'], ['bolt', 'It has a motor! Give her the boost, she loves to run!']], hint: 'Boost to catch the golden balloon', teach: 'boost' },
      { type: 'pop', say: [['kid', 'Pop a whole picture without a break! That counts double at my school.']],
        groups: [
          { shape: 'spiral', at: [-1150, 180, -250], h: 3.3, n: 12, r: 55, gap: 38, color: 2, colors: 2, gold: [11], prize: { 5: 'coins' } },
          { shape: 'heart', at: [-950, 190, 1000], h: 3.0, n: 14, r: 90, color: 0, colors: 1, prize: { 0: 'coins', 7: 'boost' } },
          { shape: 'smile', at: [300, 200, 1250], h: 1.4, n: 13, r: 95, color: 3, colors: 1, gold: [0, 1], prize: { 7: 'heart' } }
        ],
        at: { 2: [['baron', 'Another picture gone! It cost the Baron eleven coins!']] } },
      { type: 'land', field: 'central', say: [['marta', 'The sky is open again. Come home, the soup is hot.']] }
    ],
    goals: [{ type: 'stat', key: 'chains', n: 3, text: 'Pop {n} whole groups without a break' }, { type: 'time', s: 200, text: 'Be back in {s} seconds' }],
    end: ['marta', 'The seagulls say thank you. One of them said it on my hat.']
  },

  {
    id: 'parcels', chapter: 1, title: 'Parcels for the farms', who: 'marta',
    brief: 'The farms of Windmill Isle have no runway, only big painted circles. Fly low and drop a parcel into each. Bolt packed them in a lot of straw.',
    env: 'evening', start: { field: 'west', end: 1 }, noGuns: true,
    steps: [
      { type: 'drop', marks: [{ at: [-3230, 610], r: 46 }, { at: [-3260, 60], r: 42 }, { at: [-2820, -250], r: 38 }, { at: [-2330, -230], r: 34 }],
        say: [['marta', 'The first circle is ahead. The blue ring shows where the parcel would land.']], hint: 'Drop when the ring turns green', teach: 'drop',
        at: {
          1: [['bolt', 'Delivered! That was boots. I think it was boots.']],
          2: [['kid', 'The third one is a birthday cake. No pressure!']],
          3: [['kid', 'The next one is for ME! I painted the circle myself!']],
          4: [['kid', 'A new radio valve! Now I can hear even the Baron snoring!']]
        },
        miss: [['bolt', 'The sheep are delighted. Take another one, I packed plenty.'], ['kid', 'Close! Well, not close. But I saw it!'], ['marta', 'Lower and calmer. The circle will not run away.']] },
      { type: 'drop', marks: [{ path: [[-1560, -350], [-1420, 50], [-1500, 450], [-1660, 100]], v: 13, r: 38 }],
        say: [['marta', 'One more: the ferry has the circle on its deck. And the ferry does not stop.']],
        at: { 1: [['marta', 'On a moving deck! I needed three tries for that, long ago.']] },
        miss: [['bolt', 'Splash! Fish get mail too.'], ['marta', 'Drop it a little ahead of the ferry.']] },
      { type: 'land', field: 'west', trail: 12, say: [['bolt', 'Bring her home. I will warm up the good brush.'], ['kid', 'The farmers let balloons go for you. Pop them with your nose, they like that!']] }
    ],
    goals: [{ type: 'stat', key: 'bulls', n: 3, text: 'Hit the bull\'s-eye {n} times' }, { type: 'max', key: 'misses', n: 0, text: 'Do not miss a single circle' }],
    end: ['kid', 'My radio works! And there is a man on it who says the sky is now for sale.']
  },

  {
    id: 'race', chapter: 2, title: 'The Baron\'s race', who: 'baron',
    brief: 'Baron Puff has bought the sky over Frost Cape! Whoever wants to fly there must beat his red champion through the canyon. You, little mail plane? How sweet.',
    env: 'day', start: { x: -2050, y: 135, z: -1700, heading: 2.0 }, noGuns: true,
    steps: [
      { type: 'race', points: [
        [-1450, 125, -1780], [-1130, 110, -2130], [-760, 90, -2455, 'boost'], [-500, 72, -2736], [-207, 66, -2776], [114, 80, -2755, 'boost'], [353, 72, -2911], [536, 66, -3183],
        [785, 85, -3315, 'boost'], [1240, 130, -3290], [1500, 160, -2850], [1330, 140, -2400, 'boost'], [850, 90, -2130], [250, 55, -2075], [-420, 95, -1900, 'boost'], [-980, 125, -1900],
        [-1150, 115, -2230], [-740, 88, -2475, 'boost'], [-413, 100, -2772], [-96, 60, -2762], [205, 95, -2782, 'boost'], [440, 70, -3045], [607, 70, -3252], [1000, 100, -3310]
      ],
        say: [['marta', 'Nobody owns the sky. Show him, pilot. Stay in the canyon, the snow is hard.']],
        at: { 1: [['bolt', 'Blue rings fill the boost! And fly behind him: his wind pulls you along!']], 14: [['kid', 'Everybody at the airfield is waving! Go, go, go!']], 18: [['marta', 'The canyon again. Keep some boost for the end!']] },
        behind: [['baron', 'Red is faster. Everybody knows that!'], ['baron', 'Shall the champion wait for you? He has knitting with him.'], ['kid', 'Do not give up! Boost when it is straight!']],
        ahead: [['baron', 'What? No! Overtaking is not allowed! Is it?'], ['kid', 'You are first! You are FIRST!'], ['baron', 'The champion only looks at the view!']],
        lost: [[['baron', 'Baron Puff wins! Again? With pleasure.'], ['marta', 'Boost on the straights and take the blue rings. Once more!']], [['marta', 'That was closer. The Swift is warm now. Again!']], [['bolt', 'I saw his engine smoke. He is getting tired!']]],
        hint: 'Win the race: blue rings fill the boost', teach: 'boost' },
      { type: 'land', field: 'north', say: [['baron', 'The Baron did not lose! He came a noble second. Of two.'], ['marta', 'Land at Frost Cape, pilot. They have a cup for you, full of cocoa.']] }
    ],
    goals: [{ type: 'max', key: 'tries', n: 1, text: 'Win at the first try' }, { type: 'stat', key: 'centers', n: 14, text: 'Fly through the middle of {n} rings' }],
    end: ['marta', 'Frost Cape gets its mail again. And you get marshmallows.']
  },

  {
    id: 'fire', chapter: 2, title: 'Fire on Palm Bay', who: 'marta',
    brief: 'The Baron\'s advertising fireworks fell on Palm Bay, and now the hills are burning. Bolt has hung a water tank under the Swift. Be quick: fire likes company.',
    env: 'evening', start: { field: 'south' }, noGuns: true,
    steps: [
      { type: 'fires', max: 4, scoop: [[700, 1880, 150], [760, 2560, 190], [-650, 2850, 150], [620, 3780, 150]],
        fires: [[430, 2560, 0.35], [640, 3060, 0.3], [960, 3180, 0.25], [1060, 2720, 0.3]],
        say: [['marta', 'First the water: fly very low over the sea at the orange buoys.'], ['bolt', 'Let her belly just brush the waves. She is drinking, not bathing!']], hint: 'Skim the water to fill the tank', teach: 'scoop',
        at: { 1: [['kid', 'One is out! It went PSSSSH, I heard it on the radio!']], 2: [['baron', 'It was only a small firework. It wrote the Baron\'s name. It was beautiful.']], 3: [['marta', 'Baron, bring a bucket or be quiet, please.']], 4: [['baron', 'The Baron has no bucket. He is ... sorry about the palms.']] },
        rain: [['marta', 'Is that rain? It is! The sky wants to help us.']],
        spread: [['kid', 'There is a new fire! It jumped over!']] },
      { type: 'land', field: 'south', trail: 12, say: [['marta', 'All out. Land here, the whole village wants to shake your hand.'], ['kid', 'The whole village sends you balloons! Straight through the middle!']] }
    ],
    goals: [{ type: 'max', key: 'spread', n: 0, text: 'Let no new fire start' }, { type: 'max', key: 'pours', n: 5, text: 'Use at most {n} pours of water' }],
    end: ['bolt', 'They gave us forty coconuts. She flies a little to the left now.']
  },

  {
    id: 'thieves', chapter: 2, title: 'Mail thieves', who: 'marta',
    brief: 'Grey drones have taken our mail bags right from the roof! Shoot the drones and catch the bags before they get wet. Nobody reads our letters.',
    env: 'morning', start: { field: 'central' },
    steps: [
      { type: 'thieves', waves: [
        { n: 1, v: 58, at: [1010, 140, 330], rx: 190, rz: 280, back: true },
        { n: 2, v: 62, at: [450, 180, 1450], rx: 640, rz: 260, back: true, say: [['kid', 'I hear more of them in the south! They hum. A sad little song, really.']] },
        { n: 3, v: 66, at: [-1250, 190, 250], rx: 330, rz: 620, say: [['bolt', 'The last ones are in the west. Those are quick ones!'], ['baron', 'The Baron does not steal! He ... borrows. To read.']] }
      ],
        say: [['marta', 'There is one, over the sea in the east. They jump aside when you are behind them.']], hint: 'Shoot the drone, then catch its bag', teach: 'fire',
        at: { 1: [['bolt', 'Got it! The letters smell of machine oil. Lovely.']], 3: [['kid', 'Why does he take letters? He has everything!']] },
        lost: [['marta', 'In the sea! Our boat is on its way. It will hold the bag up for you.'], ['bolt', 'Wet letters are still letters. The boat will fish them out.']] },
      { type: 'land', field: 'central', trail: 14, say: [['marta', 'That is all of them. Bring the bags home.'], ['bolt', 'The Baron\'s last balloons are running for it. Not all of them have to arrive!']] }
    ],
    goals: [{ type: 'max', key: 'lost', n: 0, text: 'Catch every bag in the air' }, { type: 'time', s: 220, text: 'Be back in {s} seconds' }],
    end: ['kid', 'One letter is from the Baron himself. The address only says: "Anybody".']
  }
];
