'use strict';

// Vesper Drive — the story as plain data: every scene with the moment it belongs to, the people who speak, and the lines of the radio.
// The rules are in sim/story.js, the events in spec/contracts.md ("Story"). Texts are English keys for tr(); Russian and Swedish: data/texts-story.js.
//
// A scene: on = the event (or a list), then its conditions, all of them must hold:
//   id, type, won, built = the same in the event's data · need = one of these scenes came before · not = none of these came before
//   place = this place on the Board or better · leaders = exactly so many are beaten · tapes = so many are found · crown = the player is number 1
//   goals = the Last Lap is open · full = a car at 100 % · any = one of { place, tape } is enough
//   live = a strip while driving, not a window · until = this event ends its time: it goes to the list unread
//   title = a text, or 'before' 'won' 'lost' 'lap' (STORY_TITLES) or 'find' (the name of the find)
// A line: [who, text]; who = a key of CAST, the id of a rival, or null: the story itself speaks. 2-5 lines, at most 140 characters each;
// a strip may have one line. The player is "you": no name, no gender, in every language.

const STORY_RULES = {
  radioGap: 1.5,          // hours of the game between two radio lines (1 h = 1 minute)
  radioMemory: 36,        // a line may come back after so many others
  hintGap: 14,            // seconds between two hints
  findRadius: 5,          // m, at a hidden thing
};

const CAST = {
  mira: { name: 'Mira Solberg', role: 'Viggo\'s last apprentice' },
  viggo: { name: 'Viggo', role: 'on tape' },
  pelle: { name: 'Pelle', role: 'Dusk FM' },
  odile: { name: 'Odile', role: 'the café on the square' },
  hasse: { name: 'Hasse', role: 'the harbour gardener' },
  radko: { name: 'Radko', role: 'the caretaker of the hall' },
  tilly: { name: 'Tilly', role: 'the funfair' },
  ottoline: { name: 'Ottoline', role: 'the villa with the gate' },
  zeb: { name: 'Zeb', role: 'an artist' },
  ama: { name: 'Ama', role: 'the quarry guard' },
  joss: { name: 'Joss', role: 'the keeper of the tide poles' },
  wendel: { name: 'Wendel', role: 'the night watchman' },
};
const STORY_TITLES = { before: '{name}: before the race', won: '{name}: a race won', lost: '{name}: a race lost', lap: 'The Last Lap: {district}' };

const STORY = {
  // ----- the first evening: from the bridge to the end of the first race -----
  'open-home': {
    on: 'start', title: 'Home',
    lines: [
      [null, 'The last bridge, the smell of salt and a small sign: VESPER. You have not been home for a long time.'],
      [null, 'In your pocket is a key. On its label, in square letters: GARAGE. KICK THE DOOR, LOW, ON THE LEFT.'],
    ],
  },
  'open-garage': {
    on: 'start', title: 'The closed garage',
    lines: [
      ['mira', 'Low. On the left. There! I am Mira, Viggo\'s last apprentice. You have his way of frowning at doors.'],
      ['mira', 'And he wrote on the wall: "Whoever opens this door drives the Last Lap." So that is you now. Sorry.'],
      ['mira', 'It is only for number 1 on the Board. You are number 100. Of 100. Come, there is a race at Wallgate. Now.'],
    ],
  },
  'open-drive': {
    on: 'drive', not: ['open-won', 'open-lost'], live: 1, until: 'raceEnd', title: 'The first drive',
    lines: [
      ['mira', 'Follow the line to Wallgate, it is just round the corner. And brake before the bend, not in it.'],
      ['mira', 'If somebody talks, that is the radio, Dusk FM. The knob fell off years ago, so it stays on.'],
    ],
  },
  'open-race': {
    on: 'at', type: 'race', not: ['open-won', 'open-lost'], live: 1, until: 'raceEnd', title: 'Wallgate',
    lines: [
      ['mira', 'They all look fast. Look at their tyres, not at their faces. The faces are borrowed.'],
      ['mira', 'Nobody expects anything from place 100. Enjoy that, it is the last time.'],
    ],
  },
  'open-won': {
    on: 'raceEnd', won: true, not: ['open-lost'], title: 'The first race',
    lines: [
      ['mira', 'You won! I had a kind speech ready about losing. I will keep it, speeches do not go bad.'],
      ['pelle', 'Dusk FM, Pelle here. A light is on in Viggo\'s garage, and something very fast has just come out of it.'],
      ['mira', 'That is money. Money is parts, parts are speed. Come to the garage and spend it before you get sensible.'],
    ],
  },
  'open-lost': {
    on: 'raceEnd', won: false, not: ['open-won'], title: 'The first race',
    lines: [
      ['mira', 'Not first. But the car is in one piece, so are you, and a lost race pays too. The organisers are nice people.'],
      ['pelle', 'Dusk FM, Pelle here. A light is on in Viggo\'s garage, and something has come out of it. With enthusiasm.'],
      ['mira', 'Come to the garage. One good part, and all of them look slower. That is how it works, I checked.'],
    ],
  },

  // the aim of the game, told after the first part is bought
  'three-things': {
    on: 'fit', need: ['open-won', 'open-lost'], live: 1, title: 'Three things',
    lines: [
      ['mira', 'The Last Lap wants three things: all six leaders beaten, place 1 on the Board, and one car built to 100 %.'],
      ['mira', 'I put a crown on the map for it. Look at it whenever you wonder what all this driving is for.'],
    ],
  },

  // ----- a district opens; the title is the name of the district -----
  'district-old': {
    on: 'garage', need: ['open-won', 'open-lost'], title: 'Old Vesper',
    lines: [
      [null, 'Dust, tools in straight rows, and under a grey sheet the long shape of a car. There is no engine in it.'],
      ['mira', 'The Halcyon. Nine parts are missing, and he never said where they are. He only smiled. It was very annoying.'],
      ['mira', 'Outside is Old Vesper: lamps, arches, and corners that were measured with a donkey. Be polite to the stones.'],
      ['mira', 'Tomas Quill is the best here. By day he brings the letters, by night he beats everybody. He has never used a map.'],
      ['mira', 'Win three races here, build a better car, and he will talk to you. He talks a lot, so bring time.'],
    ],
  },
  'district-harbour': {
    on: 'district', id: 'harbour', need: ['open-won', 'open-lost'], title: 'Tern Harbour',
    lines: [
      [null, 'Cranes, containers, wet concrete. Somewhere a gull is laughing at the way somebody has parked.'],
      ['mira', 'Tern Harbour. The ground is always wet and nobody minds. Juno Kask drives here with her door first.'],
      ['mira', 'See the gate with the poles? Behind it is the Low Road, over the floor of the bay. At low tide. Only then.'],
    ],
  },
  'district-glass': {
    on: 'opened', id: 'glass', title: 'Glass Quarter',
    lines: [
      ['mira', 'The Glass Quarter lets you in now. Six lanes, big crossings, and you can check your hair in every building.'],
      ['mira', 'Iris Vane rules there. First she draws her line on paper. Then she drives it. It is a little scary.'],
    ],
  },
  'district-iron': {
    on: 'opened', id: 'iron', title: 'Ironworks',
    lines: [
      ['mira', 'The Ironworks has opened its gates. Halls, gravel, jumps. If you cut through a hall, say good evening.'],
      ['mira', 'Berta Flint has the heaviest car and the loudest laugh. For her a wall is only a door that opens slowly.'],
    ],
  },
  'district-hills': {
    on: 'opened', id: 'hills', title: 'Lantern Hills',
    lines: [
      ['mira', 'Lantern Hills are open. Up is easy, down is the exam. Take brakes. Take more brakes.'],
      ['mira', 'Elio Marsh brakes later than anybody. Once he braked on Thursday for a corner that was on Wednesday.'],
      ['mira', 'And look at the view when you stop. When you have stopped, I mean.'],
    ],
  },
  'district-coast': {
    on: 'opened', id: 'coast', title: 'Amber Coast',
    lines: [
      ['mira', 'The Amber Coast! Palms, white hotels, and a straight so long that it has its own weather.'],
      ['mira', 'Sunny Rask knows only one speed, and it is not on your dial yet. Bring a big turbo and something to hold on to.'],
    ],
  },

  // ----- the leaders: before the race, won, lost (the player); the short calls are in data/rivals.js -----
  'before-tomas-quill': {
    on: 'leader', id: 'tomas-quill', title: 'before',
    lines: [
      ['tomas-quill', 'There you are. I posted you a letter about tonight. It comes tomorrow. The post is slow. I am not.'],
      ['tomas-quill', 'Your grandfather parked on my step for eleven years. I still say good morning to the place.'],
      ['tomas-quill', 'I want to know one thing: can you find the way without a map? One lap, and the lanes are narrow.'],
      ['mira', 'One lap, that is all. In the lanes there is no room to pass him. Do it at the start or on the wide street.'],
    ],
  },
  'won-tomas-quill': {
    on: 'leaderEnd', id: 'tomas-quill', won: true, title: 'won',
    lines: [
      ['tomas-quill', 'Well delivered. Now I have to tell the letterboxes, and letterboxes gossip.'],
      ['tomas-quill', 'One night, twenty-two years ago, the café lent Viggo every lamp it had. Ask them why. They will not tell me.'],
    ],
  },
  'lost-tomas-quill': {
    on: 'leaderEnd', id: 'tomas-quill', won: false, title: 'lost',
    lines: [
      ['tomas-quill', 'Closer than you think. You lost me at the arch. Everybody does, the arch is on my side.'],
      ['mira', 'Each time you try, he gets a bit more relaxed. That is good for us. Go again when you like.'],
    ],
  },
  'before-juno-kask': {
    on: 'leader', id: 'juno-kask', title: 'before',
    lines: [
      ['juno-kask', 'I wash my car by driving past the crane puddle. Twice on Sundays. Ready to get wet?'],
      ['juno-kask', 'First one to the end wins. Driving straight counts too. I just find it sad.'],
      ['juno-kask', 'I want a rival who laughs in a slide. So far they all scream.'],
      ['mira', 'Two laps, and all of it is wet. Brake early, turn once, then gas. She is fastest where it is slippery.'],
    ],
  },
  'won-juno-kask': {
    on: 'leaderEnd', id: 'juno-kask', won: true, title: 'won',
    lines: [
      ['juno-kask', 'Show me that last corner again! No, wait. Again. I was laughing and missed it.'],
      ['juno-kask', 'My father worked on the ferry. He says Viggo once parked in the sea. Parked! He will not say more.'],
    ],
  },
  'lost-juno-kask': {
    on: 'leaderEnd', id: 'juno-kask', won: false, title: 'lost',
    lines: [
      ['juno-kask', 'You were so careful! The docks are wet, not angry. Throw the car in and smile.'],
      ['mira', 'It is the tyres, I think. Or courage. Tyres are cheaper.'],
    ],
  },
  'before-iris-vane': {
    on: 'leader', id: 'iris-vane', title: 'before',
    lines: [
      ['iris-vane', 'You are two minutes early. Good. I came three minutes early to see it.'],
      ['iris-vane', 'The distance is fixed. The corners are fixed. Only you are a variable. I like that.'],
      ['iris-vane', 'I want to see a line that is not in my book. So far nobody has brought me one.'],
      ['mira', 'Two laps on wide roads. Go in from the outside, touch the inside, run wide. And nitro on the long straight.'],
    ],
  },
  'won-iris-vane': {
    on: 'leaderEnd', id: 'iris-vane', won: true, title: 'won',
    lines: [
      ['iris-vane', 'The calculation was correct. You were not in it. I will add a line for you.'],
      ['iris-vane', 'I keep the times of every Last Lap. Twenty-two years ago Viggo led by thirty-one seconds. Then the sheet is empty.'],
    ],
  },
  'lost-iris-vane': {
    on: 'leaderEnd', id: 'iris-vane', won: false, title: 'lost',
    lines: [
      ['iris-vane', 'You left four tenths of a second at the wide crossing. They are still lying there. You may collect them.'],
      ['mira', 'She is right. She is always right, it is exhausting. Go in wide, touch the inside, come out wide.'],
    ],
  },
  'before-berta-flint': {
    on: 'leader', id: 'berta-flint', title: 'before',
    lines: [
      ['berta-flint', 'Good evening, little car! I moved the scrap to the side, so there is room to be brave.'],
      ['berta-flint', 'If you hear one bang, that is me arriving. If you hear two, that is also me.'],
      ['berta-flint', 'I want one honest race. The last one drove away from me as soon as I said hello.'],
      ['mira', 'Two laps through the halls, with bumps. Her car is heavy and slow out of the bends. That is where you pass her.'],
    ],
  },
  'won-berta-flint': {
    on: 'leaderEnd', id: 'berta-flint', won: true, title: 'won',
    lines: [
      ['berta-flint', 'Beaten in my own yard! I will put up a sign about it. A small sign.'],
      ['berta-flint', 'I cast the brass plate for Viggo\'s engine, you know. Nine names on the back. Not one of them is a racer.'],
    ],
  },
  'lost-berta-flint': {
    on: 'leaderEnd', id: 'berta-flint', won: false, title: 'lost',
    lines: [
      ['berta-flint', 'You bounce well! Most people bounce badly. Come back when you weigh more.'],
      ['mira', 'Do not lean on her, go round her. That car turns like a cupboard.'],
    ],
  },
  'before-elio-marsh': {
    on: 'leader', id: 'elio-marsh', title: 'before',
    lines: [
      ['elio-marsh', 'Do you smell that? Warm brakes. Not mine. Mine are like new, I hardly use them.'],
      ['elio-marsh', 'There are nine lanterns on the way down. At the seventh, think of braking. Only think.'],
      ['elio-marsh', 'I want somebody at the bottom who is as happy as I am. It is lonely down there.'],
      ['mira', 'Down the hill, once, no second lap. He brakes late, so he comes out slowly. You brake right and pass him there.'],
    ],
  },
  'won-elio-marsh': {
    on: 'leaderEnd', id: 'elio-marsh', won: true, title: 'won',
    lines: [
      ['elio-marsh', 'I looked across at the seventh lantern and you were smiling. Smiling! That was my trick.'],
      ['elio-marsh', 'As a boy I saw it from up here, the night without light. Two small lamps, far out in the bay. Low, like on a car.'],
    ],
  },
  'lost-elio-marsh': {
    on: 'leaderEnd', id: 'elio-marsh', won: false, title: 'lost',
    lines: [
      ['elio-marsh', 'You were early, that is all. Early is my word for sensible.'],
      ['mira', 'Stronger brakes, stiffer springs. And breathe on the way down, it helps the driver.'],
    ],
  },
  'before-sunny-rask': {
    on: 'leader', id: 'sunny-rask', title: 'before',
    lines: [
      ['sunny-rask', 'Good morning! Or evening! I never know, I go too fast for clocks. Full tank? Good mood? Perfect!'],
      ['sunny-rask', 'My aunt sells lemonade at the finish. The winner gets it cold. The second one gets a straw.'],
      ['sunny-rask', 'I want a race against somebody who answers. The wind is fast, but it never says anything.'],
      ['mira', 'Two laps beside the sea. Stay close behind her on the straight, there is less wind. Then out and past.'],
    ],
  },
  'won-sunny-rask': {
    on: 'leaderEnd', id: 'sunny-rask', won: true, title: 'won',
    lines: [
      ['sunny-rask', 'Everybody said "whoosh", and for once it was not about me. Enjoy the lemonade, you earned the ice.'],
      ['sunny-rask', 'Noor is watching you now. She is kind to everybody she beats. That is the hard part.'],
    ],
  },
  'lost-sunny-rask': {
    on: 'leaderEnd', id: 'sunny-rask', won: false, title: 'lost',
    lines: [
      ['sunny-rask', 'So close! Well, no. Not close. But your face was very fast.'],
      ['mira', 'Keep the nitro for the last third. On that road everybody is too early with everything.'],
    ],
  },
  'before-noor-adair': {
    on: 'leader', id: 'noor-adair', title: 'before',
    lines: [
      ['noor-adair', 'I clean the lamps before every race. He taught me that. He never said why it mattered so much.'],
      ['noor-adair', 'Six years I have kept this place warm. I thought it was for me. Shall we see?'],
      ['noor-adair', 'I will give this place to somebody who keeps the lamp on. That is all I want.'],
      ['mira', 'Over the Halo, the big ring road, at full speed. One mistake costs the race. So does being polite.'],
    ],
  },
  'won-noor-adair': {
    on: 'leaderEnd', id: 'noor-adair', won: true, title: 'won',
    lines: [
      ['noor-adair', 'There. That was his line over the bridge, and you did not even know that it was his.'],
      ['noor-adair', 'Number 1. It is only a place to stand while you look for the next road. But the view is nice.'],
    ],
  },
  'lost-noor-adair': {
    on: 'leaderEnd', id: 'noor-adair', won: false, title: 'lost',
    lines: [
      ['noor-adair', 'In the last corner you looked at my car. Never look at the car. Look at the road after it.'],
      ['mira', 'She helps you even while she beats you. It is very hard to be angry with her. I have tried.'],
    ],
  },
  'leaders-1': {
    on: 'leaderEnd', won: true, leaders: 1, title: 'The first leader',
    lines: [
      ['mira', 'Your first leader! The shops have noticed. They now sell you level 2 parts, from the good drawer.'],
      ['pelle', 'One down, five to go. Viggo\'s garage has ordered new bulbs for its sign. We take that as a statement.'],
    ],
  },
  'leaders-3': {
    on: 'leaderEnd', won: true, leaders: 3, title: 'Half of the leaders',
    lines: [
      ['mira', 'Three of six! Now you get level 3 parts, and those have a character: short gears or long, soft springs or stiff.'],
      ['mira', 'There is no best choice. There is only yours, and people with opinions.'],
    ],
  },

  // ----- cars; {car} is the name of the new one -----
  'car-bought': {
    on: 'carBuy', title: 'A second car',
    lines: [
      ['mira', 'A {car}! Welcome to the family. It drips a little. All the good ones drip a little.'],
      ['mira', 'The old car stays here too. Change whenever you like, cars do not get jealous. I think.'],
    ],
  },
  'car-traded': {
    on: 'carTrade', title: 'One out, one in',
    lines: [
      ['mira', 'One out, one in. I told the old one that it is moving to a kind family with a hedge.'],
      ['mira', 'And this is the {car}. Hello, you. Let us see what they hid under the paint.'],
    ],
  },
  'car-sold': {
    on: 'carSell', title: 'The first car sold',
    lines: [
      [null, 'The new owner waves, drives off and stalls at the first corner.'],
      ['mira', 'It will be fine. Cars forget quickly. I am the one who needs a minute.'],
    ],
  },
  'car-full': {
    on: 'fit', full: true, title: 'One hundred percent',
    lines: [
      ['mira', 'One hundred percent. There is nothing left to buy. I looked behind the counter too.'],
      ['mira', 'If this car loses now, it is us. No pressure. A little pressure.'],
    ],
  },

  // ----- the Board: reached for the first time; of several at once only the highest is shown -----
  'board-90': {
    on: 'board', place: 90, title: 'Place 90',
    lines: [
      ['pelle', 'Place ninety! You have left ten people behind. One of them says he was only looking for a place to park.'],
      ['mira', 'I keep a ladder at the Board. For your name I now have to climb the first step.'],
    ],
  },
  'board-75': {
    on: 'board', place: 75, title: 'Place 75',
    lines: [
      ['pelle', 'There is a line on the Board at seventy-five. Below it people say "that one". Above it they know your name.'],
      ['pelle', 'Good evening, driver from Viggo\'s garage. You are above the line. Now we only need the name.'],
    ],
  },
  'board-50': {
    on: 'board', place: 50, title: 'Place 50',
    lines: [
      ['mira', 'Half of the Board is behind you. I drew it on the wall. I needed the ladder.'],
      ['mira', 'From now on people remember you. Some will ask for a race. Some will ask less nicely.'],
    ],
  },
  'board-25': {
    on: 'board', place: 25, title: 'Place 25',
    lines: [
      ['pelle', 'Place twenty-five! Up here everybody has a good car, good tyres and a person who holds the umbrella.'],
      ['mira', 'Can I be the person with the umbrella? I already have an umbrella.'],
    ],
  },
  'board-10': {
    on: 'board', place: 10, title: 'The top ten',
    lines: [
      ['pelle', 'Ten names fit on the big screen in the Glass Quarter. One of them is new tonight.'],
      ['mira', 'I went there to look. I told a stranger that I know you. The stranger said: "Who does not?"'],
    ],
  },
  'board-2': {
    on: 'board', place: 2, title: 'Place 2',
    lines: [
      [null, 'On the Board there is only one line above yours. It has been there for six years.'],
      ['mira', 'Noor. She will not fall, you have to pass her. First all six leaders, then her. She will wait, she is good at it.'],
    ],
  },

  // ----- Noor Adair, three meetings; she knows why Viggo stopped racing -----
  'noor-1': {
    on: 'garage', place: 50, title: 'A dark blue car',
    lines: [
      [null, 'A dark blue car stands in front of the garage. Its driver is looking at the lamp over the door, not at you.'],
      ['noor-adair', 'It is on again. It was dark for so long that I stopped looking. I am glad that I looked.'],
      ['noor-adair', 'I learned here. A broom for one year, then a steering wheel. My corners are still very clean.'],
      ['mira', 'That was Noor Adair. Number 1! She looked at our floor. I should have swept.'],
    ],
  },
  'noor-2': {
    on: 'day', need: ['noor-1'], any: { place: 10, tape: 'tape-4' }, title: 'The stopwatch',
    lines: [
      ['noor-adair', 'This is yours now. His stopwatch. It stopped on the morning after his last race, and I was not allowed to mend it.'],
      ['noor-adair', 'Some say his car broke. Some say his nerve broke. I let them talk. I had promised him.'],
      ['noor-adair', 'I know why he stopped. If I tell you, you have a story. If you find it yourself, you have him.'],
    ],
  },
  'noor-3': {
    on: ['garage', 'day', 'lap'], crown: true, title: 'On the ferry',
    lines: [
      ['noor-adair', 'I promised to say nothing for as long as I was number 1. So now I may. I was nine, and I was on the ferry.'],
      ['noor-adair', 'Fog, no lighthouse, forty people, all very quiet. My compass showed north. North was full of rocks.'],
      ['noor-adair', 'Then two round lamps, low over the water, where no lamp could be. The captain steered by them. We came home.'],
      ['noor-adair', 'He did not lose that race. He put it down, as you put down a bag when somebody needs your hands.'],
      ['noor-adair', 'The rest he tells himself, on his tapes. Drive well tonight. I will be right behind you.'],
    ],
  },

  // ----- the nine parts of the Halcyon and the people who kept them; the title is the name of the find -----
  'part-lamps': {
    on: 'found', id: 'part-lamps', title: 'find',
    lines: [
      ['odile', 'The menu lamps? They are Viggo\'s. "Keep them until somebody comes who says please," he said. So say please.'],
      ['mira', 'Round glass, not one scratch. These two have seen something. I do not know why I think that.'],
    ],
  },
  'part-brakes': {
    on: 'found', id: 'part-brakes', title: 'find',
    lines: [
      ['hasse', 'The flowers can move. He gave me the drums for one night of work, long ago. With a card. And with soil.'],
      ['mira', 'Brake drums with a little parsley. I will clean them. Most of them. The parsley looks happy.'],
    ],
  },
  'part-gearbox': {
    on: 'found', id: 'part-gearbox', title: 'find',
    lines: [
      ['radko', 'Take it. For years I have held this door open with a gearbox. Now I must buy a brick.'],
      ['mira', 'All the gears are there, and a note: "Reverse is shy. Ask twice." That is his handwriting.'],
    ],
  },
  'part-tyres': {
    on: 'found', id: 'part-tyres', title: 'find',
    lines: [
      ['tilly', 'The children have voted. You may take the swings if you bring four new ones. I have it in writing.'],
      ['mira', 'I ordered four swings. The wheels are fine, he wrapped the rims in old race flags.'],
    ],
  },
  'part-suspension': {
    on: 'found', id: 'part-suspension', title: 'find',
    lines: [
      ['ottoline', 'So the gate will slam again? Good! I missed that. Your grandfather was so polite, it was hard on my temper.'],
      ['mira', 'The springs! She sent jam as well. People who knew him always send jam or tools.'],
    ],
  },
  'part-weight': {
    on: 'found', id: 'part-weight', title: 'find',
    lines: [
      ['zeb', 'The critics call it "Two Wings, Waiting". It is two car doors. I never told them. Here, take your wings.'],
      ['mira', 'Light as a tray! And inside there is a line of dried salt, as high as my knee. In a car door?'],
    ],
  },
  'part-turbo': {
    on: 'found', id: 'part-turbo', title: 'find',
    lines: [
      ['ama', 'At dusk the wind goes in and it sings. He put it there so that a guard in a quarry has company.'],
      ['mira', 'The blower. It still hums, always the same two notes. Like the horn of the ferry.'],
    ],
  },
  'part-nitro': {
    on: 'found', id: 'part-nitro', title: 'find',
    lines: [
      ['joss', 'The blue bottle, tied to a pole. Twice a day under water. "The sea owes me one," he said. He was laughing.'],
      ['mira', 'Not a spot of rust. He packed it in so much grease that I need a spoon.'],
    ],
  },
  'part-engine': {
    on: 'found', id: 'part-engine', title: 'find',
    lines: [
      ['wendel', 'Found in the dark, with good lamps. That was the idea. He said: the engine is only for somebody who can see.'],
      ['mira', 'On the back of the plate are nine names. A café, a funfair, a quarry… Did all of them get a piece of this car?'],
    ],
  },
  'halcyon': {
    on: 'found', built: true, title: 'The Halcyon',
    lines: [
      [null, 'The grey sheet is gone. Where half a car stood, there is a whole one: long, low and blue.'],
      ['mira', 'Nine parts, nine people, and not one wanted money. They all asked the same thing: do the lamps still work?'],
      ['mira', 'They do. Take her out. She is slow now, but she can become anything. I just have something in my eye.'],
    ],
  },

  // ----- the nine tapes: Viggo's words (60-110 in English), a driving tip in each, and what Mira hears in them -----
  'tape-1': {
    on: 'found', id: 'tape-1', title: 'find',
    lines: [
      ['viggo', 'Is it on? There is a red light. Good. This is Viggo. I am eating a sandwich by the river, so excuse the pauses.'],
      ['viggo', 'My first lap of Vesper was at seventeen, in a bread van, around the old town. The bread was late.'],
      ['viggo', 'I learned this: on cobbles a car wants to go straight. So brake while it goes straight, let go, and only then turn.'],
      ['viggo', 'One thing after the other. Do all three at once and you meet the wall of the bakery.'],
      ['viggo', 'I have driven that lap a thousand times. Only one lap in my life I never finished. I will get to that. I talk slowly.'],
    ],
  },
  'tape-2': {
    on: 'found', id: 'tape-2', title: 'find',
    lines: [
      ['viggo', 'Four in the morning, under the bridge. I come here to listen. At this hour you can hear who is brave and who only has a loud car.'],
      ['viggo', 'The young ones drive to the corner as if it were a point. It is a curve, and here the road is six lanes wide!'],
      ['viggo', 'Start on the outside, touch the inside, and let the car run wide again. The line that looks slow wins.'],
      ['viggo', 'There goes the Little Otter, the last ferry. She steers by the lighthouse on Gull Holm. I lift my cap to her.'],
      ['viggo', 'A boat has no brakes, you know. Somebody must show her a light.'],
    ],
  },
  'tape-3': {
    on: 'found', id: 'tape-3', title: 'find',
    lines: [
      ['viggo', 'If you lick my steering wheel, it tastes of salt. Do not try it. That is why I am telling you.'],
      ['viggo', 'The docks are always wet, so the car will slide. Let it! A short pull on the handbrake, then gas, and steer where you want to go.'],
      ['viggo', 'Look at the place you want to reach, not at the crane. You always drive where you look. I have met three cranes like that.'],
      ['viggo', 'It took me a year to get the salt out of the Halcyon. Behind the dials, in the seats, even in the horn.'],
      ['viggo', 'You do not get that from a puddle. But that belongs on another tape.'],
    ],
  },
  'tape-4': {
    on: 'found', id: 'tape-4', title: 'find',
    lines: [
      ['viggo', 'A girl walked into the garage today, twelve years old, a compass on a string. "Are you the man with the round lamps?"'],
      ['viggo', 'I said we were closed. She took a broom and swept the floor. What do you do with somebody like that? I gave her soup.'],
      ['viggo', 'Here I taught her the way down. Brake early and hard, then let go. Brake all the way and the brakes get tired before you do.'],
      ['viggo', 'She asked where I learned to see in the dark. I had to go and look for a spoon.'],
      ['viggo', 'One day she will be better than me. I will not tell her. She would sweep less.'],
    ],
  },
  'tape-5': {
    on: 'found', id: 'tape-5', title: 'find',
    lines: [
      ['viggo', 'I am at the Ironworks. They are making a brass plate for me and it is too loud to think, so I will talk.'],
      ['viggo', 'A jump is simple. Go up straight, keep your hands still, come down straight. A car cannot turn in the air, however much you lean.'],
      ['viggo', 'And on gravel do everything half as hard. Half the brake, half the wheel. The stones decide the rest.'],
      ['viggo', 'The plate goes on the engine. Her name on the front, nine names on the back. I owe those nine something.'],
      ['viggo', 'How do you thank nine people who do not want thanks? I have an idea. I will need a spanner.'],
    ],
  },
  'tape-6': {
    on: 'found', id: 'tape-6', title: 'find',
    lines: [
      ['viggo', 'The end of the pier. No sun yet, only the smell of bread. Here I must tell you about my last Last Lap.'],
      ['viggo', 'First the straight. Do not use the nitro at the start. Sit close behind the car in front, where the air is calm.'],
      ['viggo', 'When you feel that it pulls you along, move out, and then press. I did that, and nobody saw me again.'],
      ['viggo', 'Half a minute ahead! Behind me was only a boy in a small car. I could nearly hear him sing.'],
      ['viggo', 'Then every lamp on the coast went out. The hotels, the pier, the fair. And across the water, the lighthouse.'],
    ],
  },
  'tape-7': {
    on: 'found', id: 'tape-7', title: 'find',
    lines: [
      ['viggo', 'I am sitting on Gull Holm with wet socks. This is what happened. The lighthouse was dark, and the ferry was still out there.'],
      ['viggo', 'At the harbour gate the race goes straight on. I turned right, down to the Low Road. The water was already coming.'],
      ['viggo', 'Now listen: never start across when the tide turns. If the poles stand in water, go back. The sea is faster than it looks.'],
      ['viggo', 'I put the Halcyon on the highest stones, nose to the sea, both lamps on, and I blew the horn.'],
      ['viggo', 'The water came up to the doors and into my shoes. The lamps stayed on. That is a good car.'],
    ],
  },
  'tape-8': {
    on: 'found', id: 'tape-8', title: 'find',
    lines: [
      ['viggo', 'The power is out again, so I have time. In the dark drive only as fast as your lamps reach. You must be able to stop inside your own light.'],
      ['viggo', 'Look at the far edge of it, not at the bright spot in front. And buy better lamps.'],
      ['viggo', 'That night my battery was good for one hour. The ferry needed three. I did the sum again and again. It stayed bad.'],
      ['viggo', 'Then I saw lanterns. The café, the gardener, the quarry guard. Nine people, wading out with batteries and soup.'],
      ['viggo', 'Nobody had called them. They saw two lamps in the wrong place and came to look. That is this city.'],
    ],
  },
  'tape-9': {
    on: 'found', id: 'tape-9', title: 'find',
    lines: [
      ['viggo', 'The last one. Same bench, new sandwich. If you hear this, you have driven everywhere I loved. Thank you for that.'],
      ['viggo', 'Why did I never tell? The boy who won took the cup to bed, he was so happy. Should I take that away for a little truth?'],
      ['viggo', 'And the girl would think that she owes me something. Nobody owes you for a light. You just switch it on.'],
      ['viggo', 'So, the last lesson. Be fast. But know what you would stop for. Then you are never really behind.'],
      ['viggo', 'My lap breaks off at the harbour gate. If you pass that way one night, take it home for me.'],
    ],
  },
  // what Mira hears in each tape: over the radio, while the player drives on
  'heard-1': { on: 'found', id: 'tape-1', live: 1, title: 'find', lines: [['mira', 'That is him. That is exactly him. A lap he never finished? There were nine boxes on the shelf. Find the others!']] },
  'heard-2': { on: 'found', id: 'tape-2', live: 1, title: 'find', lines: [['mira', 'Why does he tell us about a ferry? He never said anything without a reason. Except about soup.']] },
  'heard-3': { on: 'found', id: 'tape-3', live: 1, title: 'find', lines: [['mira', 'Salt in the horn? Then the car was in the sea. Not near the sea. In it.']] },
  'heard-4': { on: 'found', id: 'tape-4', live: 1, title: 'find', lines: [['mira', 'A compass! That is what they call Noor on the Board. So she knew his lamps before she knew him. From where?']] },
  'heard-5': { on: 'found', id: 'tape-5', live: 1, title: 'find', lines: [['mira', 'A spanner! Nine people, nine parts. He did not lose that car. He gave it away, piece by piece!']] },
  'heard-6': { on: 'found', id: 'tape-6', live: 1, title: 'find', lines: [['mira', 'A boy in a small car, who sings. He was second, and then he won. Who won the Last Lap that year?']] },
  'heard-7': { on: 'found', id: 'tape-7', live: 1, title: 'find', lines: [['mira', 'He was half a minute ahead in the Last Lap, and he went and became a lighthouse.']] },
  'heard-8': { on: 'found', id: 'tape-8', live: 1, title: 'find', lines: [['mira', 'The menu lamps. The flowers. The swings. Every part went to somebody who carried a battery that night.']] },
  'heard-9': { on: 'found', id: 'tape-9', live: 1, title: 'find', lines: [['mira', 'I am fine. It is the dust. We should finish that lap.']] },
  'tapes-all': {
    on: 'found', tapes: 9, title: 'The boy in the small car',
    lines: [
      ['pelle', 'Somebody sent me a tape. I listened to it twice. This is Pelle, and I am the boy in the small car.'],
      ['pelle', 'For twenty-two years I kept pencils in that cup and wondered where he went. I thought he was bored of winning.'],
      ['pelle', 'The cup is on its way to Heron Quay. The pencils too. He never had a pencil.'],
      ['mira', 'There is a cup on our doorstep. I put it beside the spanners. He would have kept screws in it.'],
    ],
  },

  // ----- the Last Lap; the lines on the way are one per district, for the strip while driving -----
  'lap-open': {
    on: ['fit', 'garage', 'leaderEnd', 'day'], goals: true, title: 'The list is out',
    lines: [
      ['pelle', 'Once a year the city closes its roads for one night. The Last Lap, from dusk to dawn. The list is out.'],
      ['pelle', 'At the top: the driver from Viggo\'s garage. I read it three times. Once only because I liked it.'],
      ['mira', 'It starts at dusk, on the beach of the Amber Coast. I have cleaned the lamps. Do not ask how often.'],
    ],
  },
  'lap-before': {
    on: 'lap', title: 'Dusk',
    lines: [
      [null, 'Dusk. No traffic, no noise. People sit along the roads with blankets, and in every window stands a lamp.'],
      ['noor-adair', 'Six cars and a whole night. I have no more lessons for you. Well, one: enjoy it.'],
      ['mira', 'Kick the door, low, on the left. That is all the advice I have. Go!'],
    ],
  },
  'lap-old': {
    on: 'lapDistrict', id: 'old', live: 1, until: 'lapEnd', title: 'lap',
    lines: [
      ['tomas-quill', 'Old Vesper is open for you tonight, every gate of it. One small gate is for the cat. Leave that one.'],
    ],
  },
  'lap-harbour': {
    on: 'lapDistrict', id: 'harbour', live: 1, until: 'lapEnd', title: 'lap',
    lines: [
      ['mira', 'The harbour gate is next. There he turned right, down to the sea. You go straight on. It is all right: the light on Gull Holm is on.'],
    ],
  },
  'lap-glass': {
    on: 'lapDistrict', id: 'glass', live: 1, until: 'lapEnd', title: 'lap',
    lines: [
      ['pelle', 'The towers have switched off their signs. Only the windows are lit. They did that for you six.'],
    ],
  },
  'lap-iron': {
    on: 'lapDistrict', id: 'iron', live: 1, until: 'lapEnd', title: 'lap',
    lines: [
      ['berta-flint', 'Welcome to my yard, everybody! Make room! Or do not, I brought my own room!'],
    ],
  },
  'lap-hills': {
    on: 'lapDistrict', id: 'hills', live: 1, until: 'lapEnd', title: 'lap',
    lines: [
      ['elio-marsh', 'The seventh lantern! Now! No? Still not? Oh, I like you.'],
    ],
  },
  'lap-coast': {
    on: 'lapDistrict', id: 'coast', live: 1, until: 'lapEnd', title: 'lap',
    lines: [
      ['sunny-rask', 'The sun goes into the sea, and the whole beach has lamps! Wave to my aunt! No, do not wave, drive!'],
    ],
  },
  'lap-lost': {
    on: 'lapEnd', won: false, title: 'Dawn',
    lines: [
      [null, 'Dawn. Somebody else gets the flowers. You get a blanket, a bun and a very good view of the sun.'],
      ['mira', 'From dusk to dawn, and the car is in one piece! They will close the roads for you again. I asked. Nicely.'],
    ],
  },
  'lap-won': {
    on: 'lapEnd', won: true, title: 'Dawn',
    lines: [
      [null, 'Dawn. The finish is a white chalk line on a wet road, and nobody has crossed it before you.'],
      ['pelle', 'People, gulls and bakers: the Last Lap goes to the garage on Heron Quay. I need a moment. Here is the weather.'],
      ['noor-adair', 'The bridge, the hill, the last corner: that was you, not him. He would have liked that best.'],
    ],
  },
  'ending': {
    on: 'lapEnd', won: true, title: 'The open door',
    lines: [
      [null, 'In the morning nobody goes home. They all come to the garage, with bread, folding chairs and jam.'],
      [null, 'The ferry comes in and blows its horn, two notes. On Gull Holm the lighthouse blinks twice.'],
      ['mira', 'I moved the calendar. There is more on the wall: "Whoever opens this door drives the Last Lap. And leaves it open."'],
      [null, 'So the door stays open.'],
      ['mira', 'And now? The Board moves every night, some streets have no name yet, and Noor is already warming up her car.'],
    ],
  },
  'after': {
    on: ['day', 'garage'], need: ['ending'], title: 'Number 10',
    lines: [
      ['mira', 'I found another cassette behind the shelf. Number 10. It is empty. On the label, in square letters: YOUR TURN.'],
      ['noor-adair', 'I have a year to practise for the next one. I would like to start today, if you are free.'],
    ],
  },
  'street': {
    on: 'street', title: 'A new sign',
    lines: [
      [null, 'A worker on a ladder screws a new sign to the wall and checks it with one eye closed: {street}.'],
      ['mira', 'That is your street now. I have walked down it twice already, just to be able to say so.'],
    ],
  },
};
const STORY_IDS = Object.keys(STORY);

// Dusk FM, the host is Pelle: [when, text]. when: hour [from, to] · weather · tide (true: the Low Road is dry) · dark (a power cut; {district}) · cut (one is planned for this evening; {district})
// place [from, to] on the Board; {place} · crown · leaders [from, to] beaten · district the player is in · street (named by the player; {street})
// shown / before = the scene has been seen / has not. The news of the Board (data/career.js, NEWS) come between them.
const RADIO = [
  // any time
  [{}, 'This is Dusk FM, the station with one microphone and two chairs. The second chair is for guests. Or for my coat.'],
  [{}, 'A listener asks if the radio can be a bit louder. It can. Close your window.'],
  [{}, 'Lost property: one left glove, near the Bell Bridge. If you have the right one, you know what to do.'],
  [{}, 'The cathedral clock is four minutes slow again. It asks for patience. Slowly.'],
  [{}, 'The bakery in Button Lane has a new bun. I tested it for you. Three times, to be sure.'],
  [{}, 'The traffic report: there are cars on the road. More when I know more.'],
  [{}, 'The harbour choir is looking for a bass. Loud is enough, they say. In tune is a bonus.'],
  [{}, 'Somebody has painted a smile on the gasholder. The Ironworks has decided to keep it.'],
  [{}, 'Chess in Paper Park: still the same game. Both players say that they are winning. The pigeon says nothing.'],
  [{}, 'A child from Lido Street writes: "Do gulls know where they are going?" No. But they are very sure.'],
  [{}, 'If you are driving, keep both hands on the wheel. If you are not driving, why do you have a wheel?'],
  [{}, 'The Board has a hundred names and one piece of chalk. Please do not all move at once.'],
  [{}, 'An advert: Flint\'s Yard Parts. If it is heavy, we have it. If it is light, somebody has forgotten it here.'],
  [{}, 'An advert: the Pigment House. Eleven kinds of black. The twelfth is also there, but nobody can find it.'],
  [{}, 'A cat has been sitting on the bonnet of my car for hours. I am not on my way home. Now you know why.'],
  [{}, 'The lift in the Needle is stuck between floor 40 and 41. The people inside ask for a pack of cards.'],
  // hours: from, to
  [{ hour: [5, 7] }, 'Five in the morning. The bakers get up, the racers go to bed, and they wave to each other at the lights.'],
  [{ hour: [5, 8] }, 'Good morning, Vesper. The sun shines on the cranes first. They never say thank you.'],
  [{ hour: [6, 9] }, 'The first ferry is out, the Little Otter, on time as always. Give her a wave.'],
  [{ hour: [7, 18] }, 'It is day. Nobody races, everybody drives a bit too carefully. You can hear how they are not racing.'],
  [{ hour: [11.5, 13.5] }, 'Noon. The city smells of soup. If you cannot smell it, you are driving too fast.'],
  [{ hour: [13, 16] }, 'School is over. In the small streets a football has right of way.'],
  [{ hour: [8, 17] }, 'Races at this hour: none. Jobs: many. A wedding cake is looking for a calm driver.'],
  [{ hour: [15, 18] }, 'Afternoon. The queue for ice cream on the Amber Mile now has its own queue.'],
  [{ hour: [18, 21] }, 'Dusk, my favourite hour. We named the station after it. The lamps come on one by one.'],
  [{ hour: [18, 20] }, 'The sun is down behind the west fields. Lamps on, please. Yes, you too, with only one.'],
  [{ hour: [19, 22] }, 'The Board is waking up. If you hear a hum at Wallgate, it is not bees.'],
  [{ hour: [21, 5] }, 'Night. The prizes are bigger, the shadows are longer, and I have coffee.'],
  [{ hour: [2, 4.8] }, 'Three in the morning. Awake are racers, bakers and one lost tourist. Good evening to all three groups.'],
  [{ hour: [0, 1.5] }, 'Midnight has passed. New day, same Board, other order.'],
  [{ hour: [22, 4] }, 'Viggo once said in this studio: "If your lamps are weak, so is your plan." Then he ate my biscuits.'],
  // weather
  [{ weather: 'rain' }, 'It is raining. The road is a mirror. Drive so that you want to look into it.'],
  [{ weather: 'rain' }, 'Rain over Vesper. Brake earlier, steer softer, look pleased.'],
  [{ weather: 'rain' }, 'The rain has stopped knocking and simply moved in. Pavel Stormont is said to be delighted.'],
  [{ weather: 'rain' }, 'The cobbles of the old town are wet. They shine beautifully. Do not believe them.'],
  [{ weather: 'fog' }, 'Fog. I would describe the view, but it has gone out.'],
  [{ weather: 'fog' }, 'Fog on the Halo. Keep your distance from the car in front. If you see no car, keep it anyway.'],
  [{ weather: 'fog' }, 'On days like this a ferry needs a lighthouse. Ours works. We checked. We always check now.'],
  [{ weather: 'overcast' }, 'Grey sky, no rain, no sun. The weather is still thinking about it.'],
  [{ weather: 'overcast' }, 'Clouds from hill to harbour. They match the concrete very well.'],
  [{ weather: 'clear' }, 'A clear sky. From Lantern Point you see the whole city, and the city sees who is parked there.'],
  [{ weather: 'clear', hour: [22, 4] }, 'Stars over the bay. I have counted them for you: many.'],
  // the tide: open = the Low Road is dry
  [{ tide: true }, 'Low tide. The floor of the bay smells of old stories and fish. Mostly fish.'],
  [{ tide: true }, 'The Low Road is dry. The sea wants it back later, so do not stop to polish anything.'],
  [{ tide: false }, 'High tide. The Low Road is now a small sea. Please use a street.'],
  [{ tide: false }, 'The water stands over the Low Road. If your map says "road" there, your map is an optimist.'],
  // a power cut; {district} is without light
  [{ dark: true }, '{district}: no light. If you hear me there, you have batteries or very good ears.'],
  [{ dark: true }, '{district}: power cut. Say hello out loud, nobody can see you nod.'],
  [{ dark: true }, '{district}: they are working on it. I know, because I can hear somebody say "try it now".'],
  [{ cut: true }, 'Tonight the light goes out: {district}. If your lamps are weak, today is a good day for the garage.'],
  [{ cut: true }, '{district}: the power company needs the dark tonight. So do some racers. Charge what you can charge.'],
  [{ cut: true }, 'A note from the power company: {district}, no light from late evening. They say sorry in very small letters.'],
  // the place of the player on the Board
  [{ place: [91, 100] }, 'At the foot of the Board there is a new name, from Viggo\'s old garage. Everybody starts somewhere. Often there.'],
  [{ place: [61, 90] }, 'Place {place} for the driver from Viggo\'s garage. Somebody asked me for an autograph. Not mine.'],
  [{ place: [31, 60] }, 'Place {place} for the garage on Heron Quay. In the cafés they move the sugar about to explain the last race.'],
  [{ place: [11, 30] }, 'Place {place}. The driver from Heron Quay is so close to the top that the rivals have become polite.'],
  [{ place: [3, 10] }, 'Place {place} for Heron Quay. We asked Noor Adair about it. She smiled. For her that is a long speech.'],
  [{ place: [2, 2] }, 'Two names at the top. One has been there for six years. The other has just parked.'],
  [{ crown: true }, 'Number 1 lives on Heron Quay. The door is open, they tell me, and the kettle is on.'],
  [{ crown: true }, 'People ask how number 1 drives. Like everybody else, only a little earlier.'],
  // the district the player is in
  [{ district: 'old' }, 'To the person driving down the steps in the old town: the steps say hello.'],
  [{ district: 'harbour' }, 'To the driver in the harbour: the yellow thing on the left is not parked. It is a container.'],
  [{ district: 'glass' }, 'To the driver in the Glass Quarter who looks into every window: your hair is fine.'],
  [{ district: 'iron' }, 'News from the Ironworks: a hall with open doors is a short cut. A hall with closed doors is a hall.'],
  [{ district: 'hills' }, 'To everybody in the hills: the road down is the same road as the road up. It only feels like another one.'],
  [{ district: 'coast' }, 'On the Amber Mile speed is measured in lost hats. Last night: four hats.'],
  // the story: shown = a scene the player has seen, before = not after this scene
  [{ leaders: [0, 0], place: [70, 100] }, 'There is light in Viggo\'s garage again. The neighbours have brought a plant. That is how it starts.'],
  [{ before: 'tapes-all' }, 'You ask about the year I won the Last Lap. I was second, and then I was alone. More I do not know.'],
  [{ before: 'tapes-all' }, 'My cup from that Last Lap stands here beside me. I keep pencils in it. It has always felt borrowed.'],
  [{ before: 'tapes-all', leaders: [2, 6] }, 'Twenty-two years ago the leader of the Last Lap turned right at the harbour gate. If you know why, I have a chair.'],
  [{ shown: 'tapes-all' }, 'There is no cup on my desk any more. The pencils roll about. I have never liked a mess so much.'],
  [{ shown: 'tape-7' }, 'Somebody has paid for new bulbs for the lighthouse on Gull Holm. In coins. They were a little salty.'],
  [{ shown: 'halcyon' }, 'The Halcyon is on the road again. A man at Bell Bridge took off his hat. He had to borrow one first.'],
  [{ shown: 'noor-1', crown: false }, 'Noor Adair was seen sweeping the pavement in front of her house. Very fast, and very straight.'],
  [{ shown: 'won-tomas-quill' }, 'Tomas Quill was beaten and tells every letterbox about it. The post is late today.'],
  [{ shown: 'won-juno-kask' }, 'Juno Kask lost a race and laughed so loudly that a ship answered.'],
  [{ shown: 'won-iris-vane' }, 'Iris Vane explained to us why she lost. With a diagram. It is beautiful. I think I am holding it upside down.'],
  [{ shown: 'won-berta-flint' }, 'Berta Flint invites everybody to soup because she lost. When she wins there is also soup. Go and eat.'],
  [{ shown: 'won-elio-marsh' }, 'Elio Marsh is looking for a new tree to brake at. Send your offers to this station.'],
  [{ shown: 'won-sunny-rask' }, 'Sunny Rask\'s aunt has run out of lemonade. They say that the winner was thirsty.'],
  [{ shown: 'ending' }, 'We told the story of the finish again this morning. I know how it ends, and I was still nervous.'],
  // a street with a name the player gave; {street}
  [{ street: true }, 'The city has a new sign: {street}. If you live there, your letters will be a week late.'],
  [{ street: true }, 'A question about {street}: who is it named after? Go there at night and listen.'],
];

// said over the radio in a race: [when the player passes this leader, when the leader passes the player]
const PASSING = {
  'tomas-quill': ['A letter has overtaken me! That is against the rules of the post!', 'Express delivery, coming through!'],
  'juno-kask': ['Oh! Sideways! You learn fast!', 'Wet feet? Follow my splash!'],
  'iris-vane': ['Interesting. That was not in the calculation.', 'As calculated. To the metre.'],
  'berta-flint': ['Hey! Who left that gap open? Me!', 'Coming through! The wide one is me!'],
  'elio-marsh': ['You did not brake! Say that you did not brake!', 'Still too early, my friend! Much too early!'],
  'sunny-rask': ['Whoosh! That was you! Do it again!', 'Whoosh! That was me! Did you hear it?'],
  'noor-adair': ['Good. Now do not look back.', 'Breathe. The road is still long.'],
};

// what became of everybody: captions of the ending (ui/film.js), each with the shot of render/story3d.js it is drawn with
const FATES = [
  ['old', 'Tomas brings the letters by car now. The letterboxes like it. Juno teaches the children of the harbour to laugh in a slide.'],
  ['glass', 'Iris has a new line in her book: yours. Berta has put up her sign about losing. It is not small at all.'],
  ['hills', 'Elio has found a bend where even he brakes. He goes there to look at it. Sunny has bought a clock. It is fast.'],
  ['noor', 'Noor has a broom and two beginners of her own. Their corners are already very clean.'],
  ['mira', 'Pelle plays the two notes of the ferry every morning at six. Mira is looking for an apprentice. You may kick the door.'],
];
