'use strict';

// Starglass — the tasks of mission 3 (the format and the rules: sim/quests.js). Every line is an English key of tr().

MISSIONS.m3.quests = {
  // a working held for a week without cutting: the first person on the way
  saw: {
    who: 'Hob Kindling', title: 'A week of honest sawing', aim: { k: 'hold', obj: 'hobsaw', days: 7 }, reward: { gold: 1200, timber: 8, xp: 300 },
    text: {
      todo: 'Light the lamp in Hob\'s sawmill and keep it for {of} days in a row.',
      ask: '{who}: "I had a sawmill. Now it has a form. The Rootfolk say a mill can live on fallen wood. Keep mine running {of} days in a row and I can show it to both sides."',
      no: '{who}: "Fair enough. I will sit here and look employed."',
      wait: '{who}: "{n} days of {of} so far. If it stands still for one day, we count again. I like counting."',
      done: '{who}: "A whole week, and not one live tree. The Regent\'s office has asked me to stop being an example."',
      thanks: '{who} pays his debt, and adds planks nobody had to cut down.', after: '{who}: "Fallen wood. It was lying there all the time."'
    }
  },
  // a thing with a deadline: soup does not wait
  soup: {
    who: 'Mother Bolete', title: 'Salt for the Moot\'s soup', aim: { k: 'bring', res: { frostsalt: 5 } }, days: 14, reward: { artifact: 'ladle', xp: 300 },
    text: {
      todo: 'Bring {of} frostsalt to the pot beside the Moot.',
      ask: '{who}: "Seven groves, nine opinions, one pot. They only agree when the soup is right, and it wants {of} frostsalt. It keeps warm for {left} days."',
      no: '{who}: "Then they will argue hungry. It is louder, but it is a tradition too."',
      wait: '{who}: "{n} of {of} frostsalt. The pot has {left} days. Do not run with it, it is salt, not news."',
      done: '{who} smells the salt from afar. "Now that is a treaty."',
      thanks: '{who}: "Take the ladle. It has ended more quarrels than your sword has begun."', after: '{who}: "There is some left. There is always some left."',
      missed: 'The soup at the Moot has gone cold. Nobody is angry. They only look at the pot.', late: '{who}: "Cold soup is called a salad here. Next winter, perhaps."'
    }
  },
  letters: {
    who: 'Fennick Stile', title: 'The post of three winters', aim: { k: 'find', obj: 'mailbag' }, reward: { artifact: 'mailbag', army: [['antlerRunner', 4]] },
    text: {
      todo: 'Find the mailbag. It lies in the south, by the round pools.',
      ask: '{who}, postman, one antler tied up with string: "I jumped the bog. The mailbag did not. It lies in the south by the round pools. Three winters of letters, and somebody waits for each."',
      no: '{who}: "I will tell them it is in the post. It is what one says."',
      wait: '{who}: "In the south, by the round pools. If something hisses, it is the parcel for Mister Grieve."',
      done: '{who} counts the letters twice. "All here. Even the bills. Oh well."',
      thanks: '{who}: "Some of us will run for you now. We were going that way anyway: every way."', after: '{who}: "Nothing for you today. I looked."'
    }
  },
  bees: {
    who: 'Linnea Humble', title: 'Unlicensed humming', aim: { k: 'free', obj: 'osric' }, reward: { artifact: 'beelamp', xp: 400 },
    text: {
      todo: 'Free Osric. The lock-up stands on the Ruled Road, west of the Moot.',
      ask: '{who}: "They have taken my brother Osric for unlicensed humming. It was the bees! He sits in the lock-up on the Ruled Road, and the bees will not talk to anybody else."',
      no: '{who}: "I understand. The bees do not, but they never do."',
      wait: '{who}: "The lock-up is on the Ruled Road, in the middle of all that grey. You will hear him. He hums."',
      done: '{who}: "He came home humming louder than before. The bees have voted: they want to see the world."',
      thanks: '{who} hands you a lantern with a very small door. It is warm, and it is busy.', after: '{who}: "He is asleep. The bees are not. Speak softly."'
    }
  },
  rings: {
    who: 'The Old Gentleman', title: 'A question of age', aim: { k: 'defeat', obj: 'inspectors' }, reward: { artifact: 'treering', xp: 400 },
    text: {
      todo: 'Send the persons with the saw away. They stand a little to the east of the oak.',
      ask: '{who} is an oak, or very nearly. "Some persons with a saw wish to establish my age. They stand a little to the east and sharpen it. One does not ask that. Would you send them away?"',
      no: '{who}: "Quite. I have waited out worse. Not many, but worse."',
      wait: '{who}: "They are still sharpening. I can hear it in my knees, and I have forty of those."',
      done: '{who}: "Gone? How restful. I shall tell you my age, then. Bend down." It takes a while.',
      thanks: '{who} gives you a ring. "One of the early ones. I hardly feel it."', after: '{who} is asleep, or thinking. With him it is the same.'
    }
  }
};
