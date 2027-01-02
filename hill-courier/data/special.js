'use strict';

// Hill Courier — the words of the special delivery (sim/special.js makes its road): the customers with their order, their letter and the stamp they
// send, and what every question of a road sounds like before the drive. By the rule of spec/clues.md a line tells of the trouble and never of the
// part that helps; a number only when a sign of the road shows it too ({kg}: the limit). Every text here is a key of the language tables
// (tools/texts-check.js). The people and their faces are those of data/story.js. Used by core/daily.js, ui/, tools/special-check.js.

const SPECIAL = {
  // the special deliveries open after this delivery; before that, from `hint` on, the map says that they will come
  after: 10, hint: 5,
  // how many special deliveries somebody has made when level 2 and level 3 begin: it gets harder with them, not with the day
  levels: [5, 15],
  // puts the pairs of questions into the three groups of the calendar (core/daily.js): one that makes them about equally long for every state of the game (special-check.js says it)
  mix: 'm4635',
  // Greta's letter when the first one is opened
  letter: { who: 'greta', lines: ['A red envelope! That is a special delivery.', 'Every day somebody needs something at once, and every day it is another road with another trouble. Look at it first, then build.', 'Who gets something sends a stamp for your album. And if you have no time today: tomorrow there is a new one.'] },

  // met: the delivery after which somebody orders (the story has shown them by then). cargo: what they always order. stamp: its drawing in ui/stamps-special.js
  customers: {
    berta: { region: 'valley', met: 1, cargo: ['crate', 'crate'], stamp: 'loaf', order: 'Flour, please! My oven is hungry and has begun to growl.',
      thanks: 'The flour is here, and some of it is even still in the sack. I am white from head to toe. The cat took me for a snowman and ran.' },
    pip: { region: 'valley', met: 2, cargo: ['melon', 'melon'], stamp: 'melon', order: 'I need two melons for the jury. The jury is me.',
      thanks: 'Both melons have won. I wanted to be strict, but my stomach had more votes.' },
    twins: { region: 'valley', met: 3, cargo: ['crate'], stamp: 'spring', order: 'Our trampoline is tired. Please bring new springs!',
      thanks: 'Tim bounced up at two o\'clock. Now it is ten past two, and we can already see his shoes again.' },
    agatha: { region: 'valley', met: 4, cargo: ['bell', 'anvil', 'crate', 'crate'], stamp: 'bells', order: 'My bell is lonely, dear. It would like a little sister.',
      thanks: 'Now two bells ring when the biscuits are ready. The neighbours say that they can hear how hard they are.' },
    bruno: { region: 'valley', met: 5, cargo: ['cake'], stamp: 'bridge', order: 'My bridge has its birthday today. One cake, please!',
      thanks: 'The bridge is four hundred years old. It did not blow out the candles, it only creaked a little. I think it was moved.' },
    pola: { region: 'forest', met: 6, cargo: ['crate', 'crate'], stamp: 'umbrella', order: 'Forty umbrellas, please! It has begun to rain upwards here.',
      thanks: 'The frogs borrowed the umbrellas at once. Now they sit dry in the rain and look offended.' },
    ugo: { region: 'forest', met: 7, cargo: ['pipes'], stamp: 'tuba', order: 'My bath plays only waltzes. I need pipes for a polka!',
      thanks: 'Now it plays a polka. I have never come out of the bath so fast, and the soap came too.' },
    hilda: { region: 'forest', met: 8, cargo: ['eggs'], stamp: 'pancakes', order: 'It is pancake day at school! Eggs, please, and no chicks this time.',
      thanks: 'No chick this time. But Parcel sat down on the empty box and has been waiting ever since. Nobody dares to say anything.' },
    ole: { region: 'forest', met: 9, cargo: ['sheep', 'sheep'], stamp: 'sleeper', order: 'Two sheep are going to visit their aunt. Wake me when they are there.',
      thanks: 'The sheep have arrived. Their aunt counted them and fell asleep at once. It runs in the family.' },
    rosa: { region: 'canyon', met: 11, cargo: ['aquarium'], stamp: 'boss', order: 'Our boss needs an assistant. A fish, please, with good manners.',
      thanks: 'The new fish nods at everything that the boss says. In a week it will be the boss.' },
    omar: { region: 'canyon', met: 12, cargo: ['melon', 'melon'], stamp: 'camel', order: 'The camel is back, and it has brought friends. Melons, quick!',
      thanks: 'The camels ate everything and left a tip: a hat. It was my hat.' },
    ella: { region: 'canyon', met: 13, cargo: ['crate', 'crate'], stamp: 'teapot', order: 'I have dropped the teapot. Please bring one that bounces.',
      thanks: 'The teapot bounces! I have dropped it nine times already. The neighbour at the bottom shouts up the points.' },
    nino: { region: 'canyon', met: 14, cargo: ['cake'], stamp: 'tooth', order: 'My tooth fell out! In our family there is cake for that.',
      thanks: 'I put the last piece of cake under my pillow for the tooth fairy. In the morning there was a coin. And there were ants.' },
    hanna: { region: 'canyon', met: 15, cargo: ['bell', 'anvil', 'crate', 'crate'], stamp: 'horseshoe', order: 'A cracked bell to mend, and an anvil for the work. The tea is ready.',
      thanks: 'The bell is whole again. I tried it at midnight, just once. The whole canyon says thank you, and a few other things.' },
    lars: { region: 'snow', met: 16, cargo: ['eggs'], stamp: 'ladle', order: 'Somebody has eaten the soup. All of it! I need eggs for a new one.',
      thanks: 'There is soup again! I have hidden the pot so well that I cannot find it. But one can smell that it is near.' },
    frida: { region: 'snow', met: 17, cargo: ['balloons', 'balloons'], stamp: 'balloon', order: 'My balloon has flown away, and the weather with it. Two new ones, please!',
      thanks: 'The balloons are up, and the weather is back. I had hoped for a better one.' },
    nils: { region: 'snow', met: 18, cargo: ['pipes'], stamp: 'rod', order: 'I need longer fishing rods. The fish know by now how long mine are.',
      thanks: 'The new rods are so long that I lie in bed and fish. Yesterday I caught your letter box. Sorry.' },
    dora: { region: 'snow', met: 19, cargo: ['crate', 'crate'], stamp: 'fir', order: 'A hundred little fir trees, please, before the bear begins to count.',
      thanks: 'The fir trees stand in a row, and each of them has a scarf. The bear turned over and smiled. I hope that it was a smile.' },
    karla: { region: 'snow', met: 20, cargo: ['crate', 'crate'], stamp: 'skis', order: 'My class has grown out of its skis. All of them, in one night!',
      thanks: 'The new skis fit. The children put them on, pushed off and were gone. Has anybody down there seen them?' },
    zita: { region: 'volcano', met: 21, cargo: ['lamp'], stamp: 'bat', order: 'My bats want to read before they go to sleep. One lamp, please.',
      thanks: 'The bats hang in a row and read, upside down, of course. I turn the pages for them from below.' },
    bubble: { region: 'volcano', met: 23, cargo: ['aquarium'], stamp: 'bath', order: 'A guest with gills has booked my best room. Please bring him!',
      thanks: 'The guest stayed in the water all day and complained about nothing. I wish that everybody was like that.' },
    bimbam: { region: 'volcano', met: 24, cargo: ['fireworks', 'fireworks'], stamp: 'rocket', order: 'BANG! Sorry. We need new rockets. The old ones have just gone.',
      thanks: 'The rockets were wonderful! We did not see them, we were already under the table. But we heard them.' },
    tessa: { region: 'volcano', met: 25, cargo: ['bell', 'anvil', 'crate', 'crate'], stamp: 'volcano', order: 'The Kettle is rattling again. I need something heavy for the lid. A bell?',
      thanks: 'The bell sits on the lid. Now it rings whenever the Kettle boils. So much for a quiet night watch.' },
    lotta: { region: 'summit', met: 26, cargo: ['bell', 'anvil', 'crate', 'crate'], stamp: 'school', order: 'The storm took the school bell. Since then the lesson has not ended!',
      thanks: 'The new bell weighs more than the school. So now the school stays where it is. The children are a little sad.' },
    igor: { region: 'summit', met: 27, cargo: ['crate', 'crate'], stamp: 'sign', order: 'I have run out of signs. Please bring new ones. And a chair.',
      thanks: 'I put the chair beside the road and watched all day. At half past four something broke. The road, not the chair.' },
    gerda: { region: 'summit', met: 28, cargo: ['eggs'], stamp: 'cabin', order: 'My husband in cabin four would like a second egg. He is getting used to it.',
      thanks: 'Two eggs rolled down the pipe this morning. He sent a note back: "Scrambled. Thank you."' },
    selma: { region: 'summit', met: 29, cargo: ['lamp'], stamp: 'moth', order: 'A small lamp for the cellar, please. Every evening I bump into somebody there.',
      thanks: 'It was me, in the mirror. I said sorry, and then we had tea together.' },
    stella: { region: 'moon', met: 32, cargo: ['crate', 'crate', 'crate'], stamp: 'socks', order: 'Somebody has lost three crates of socks. Everything that is lost belongs here!',
      thanks: 'I have sorted the socks: left, left, left. If you meet somebody with the right ones, please send them to the Moon.' }
  },

  // ask: on: the causes of a failure that show it, say: what the customer tells before the drive, clue: what Greta says while the machine lacks it, before her general hints
  asks: {
    bog: { on: 'bog mud', say: ['The meadow is a bog now. It says "blub", and it means it.', 'Our road has gone for a swim in the bog. It is still in there.'] },
    beam: { on: 'tooTall roof', say: ['A beam hangs over the road at 1.4 metres. It has met many heads.', 'The gate to the barn is 1.4 metres high. A very small uncle built it.'] },
    stumps: { on: 'tooLow belly', say: ['Somebody cut down the trees on the road and forgot the lower halves.', 'The road is full of tree stumps. They were there first, they say.'] },
    salt: { on: 'soaked drown', say: ['The river is salty and curious: it looks into every bed.', 'The red river has come up. Not one drop of it may get to the load!'] },
    grid: { on: 'smallWheels', say: ['On the road lies a grating with a big appetite. It collects shoes.', 'Mind the grating! The cows do not dare, and the scooter is still in there.'] },
    sand: { on: 'sand', say: ['The wind has put the desert on the road again.', 'The road is there. It is only under the sand. Under a lot of sand.'] },
    lock: { on: 'tooLong', say: ['The gate is a small room: 2.5 metres, then the door shuts.', 'The gatekeeper lets in whatever fits into 2.5 metres. He measures twice.'] },
    buttons: { on: 'tooShort', say: ['The gate has two buttons, 3.1 metres apart. It wants both at once.', 'Two buttons open the gate, 3.1 metres apart. I tried it lying down. No.'] },
    light: { on: 'tooHeavy bridge', say: ['The bridge carries {kg} kilos, and not one biscuit more.', 'Before the bridge stands a scale: {kg} kilos. Yesterday it sent a cow home.'] },
    thin: { on: 'bridge drown', say: ['The lake is frozen, a little. It carries {kg} kilos.', 'The ice carries {kg} kilos. The fish sit below and count.'] },
    heavy: { on: 'tooLight cargo tipBack', say: ['The scale at the gate wants {kg} kilos. Nobody knows why, not even the scale.', 'Under {kg} kilos nobody gets through the gate. Too many hats have flown away.'] },
    fence: { on: 'fence', say: ['There is a fence across the road, and a hen is asleep on it.', 'A fence stands on the road. The farmer has lost the gate for it.'] },
    hook: { on: 'grip weak tipBack', say: ['The giant snail was here again. The hill shines, and everybody slides down it.', 'My hill is as slippery as soap. Nobody comes up, and everybody comes down.'],
      clue: 'No wheel holds on snail slime. But there is a hook at the top. What does one hang on a hook?' },
    pull: { on: 'weak grip energy tipBack smallWheels', say: ['First a grating, then a steep hill without a run-up. Halfway up everybody goes quiet.', 'Many have brought a bell down my hill. Nobody has brought one up it yet.'],
      clue: 'An ox is not fast, but it pulls everything. Which engine is the ox?' },
    gas: { on: 'noAir', say: ['The air in the tunnel is bad. My candle lasted four steps.', 'The air in the tunnel is so thick that the canary has moved out.'] },
    wall: { on: 'wall', say: ['The road goes up a wall. Whoever planned it held the map upright.', 'A piece of the road is a wall. The goats say that it is quite flat.'],
      clue: 'Spiders and flies climb here for breakfast. What do they have on their feet?' },
    ice: { on: 'grip weak', say: ['My hill is pure ice. I see every guest twice: coming up and going down.', 'The hill is frozen. People leave here much faster than they come.'],
      clue: 'Ice laughs at smooth soles. A cat would put out its claws.' },
    river: { on: 'drown', say: ['The bridge has floated away, and the river is deeper than a giraffe.', 'There is a river on the way. The bridge is on holiday.'],
      clue: 'A duck does not drive through the water. What does a duck do?' },
    mirror: { on: 'grip fell weak jump', say: ['The road goes over a jump that is polished like a mirror. So far nobody has got to the top.', 'A mirror of ice goes up, and then there is a hole. Your wheels can look at themselves.'],
      clue: 'No wheel holds on a mirror, not even a cat\'s paw. What pushes without touching the ground?' },
    slide: { on: 'fell jump', say: ['An ice slide, and then nothing for sixteen metres.', 'Behind the ice slide there is a hole. At its edge everybody is equally fast.'],
      clue: 'Here the jump does not ask for speed. What carries you in the air, or pushes you there?' },
    canyon: { on: 'fell jump', say: ['Seventeen metres of canyon, and hardly any run-up.', 'The canyon is seventeen metres wide. I shouted across. Somebody waved.'],
      clue: 'At the edge your engine hums. It should howl. Which one howls?' }
  }
};
