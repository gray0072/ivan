'use strict';

// City Builder — the festivals the city can hold (session F1, spec/plan-2.md § 9). Read by sim/festival.js (the rules),
// ui/festivals.js (the hall's card, the banners), render/festival.js (`look`) and tools/bot.js.
//   at     where it is held: one of these buildings must stand and work (of several the next in turn), with `up` levels at least
//   draw   newcomers a month more while it goes on
//   pays   $ a month it brings for every resident;  happy   points of happiness for every home, wherever it stands
//   each   $ for every resident of the city, and `min` $ at least: the price follows the city
//   look   what is seen round the place: 'stalls', 'stage' or 'fireworks' (render/festival.js), 'show' or 'games' (render/sprites-fair.js)
//   needs, begins, over   what the city says: what is missing, at the beginning, at the end
// To add one: an entry here, its words in data/lang-ru.js and data/lang-sv.js, a look in render/festival.js if it needs its own.

const FESTIVALS = [
  { id: 'fair', name: 'Street Fair', icon: '🎪', at: ['hall'], draw: 8, each: 1.5, min: 1000, look: 'stalls',
    needs: '', begins: 'The street fair begins! Cakes, balloons and music!', over: 'The street fair is over. The cakes are all eaten!' },
  { id: 'show', name: 'Inventors\' Show', icon: '💡', at: ['school'], up: 1, draw: 0, pays: 0.6, each: 0.5, min: 500, look: 'show',
    needs: 'The inventors\' show needs a university.', begins: 'The inventors\' show begins! Balloons, sparks and strange machines!', over: 'The inventors\' show is over. Every machine has found a buyer!' },
  { id: 'concert', name: 'Concert', icon: '🎵', at: ['stadium'], draw: 16, each: 3, min: 4000, look: 'stage',
    needs: 'A concert needs a stadium.', begins: 'The concerts begin! The whole stadium sings!', over: 'The last song is over. Everybody still hums it!' },
  { id: 'games', name: 'The Games', icon: '🏅', at: ['stadium'], up: 1, draw: 8, happy: 12, each: 2, min: 10000, look: 'games',
    needs: 'The games need an arena.', begins: 'The games begin! The whole city runs and cheers!', over: 'The games are over. Everybody has won something!' },
  { id: 'cityDay', name: 'City Day', icon: '🎆', at: ['amusement', 'zoo', 'tvTower'], draw: 25, each: 4, min: 15000, look: 'fireworks',
    needs: 'City Day needs an amusement park, a zoo or a TV tower.', begins: 'City Day begins! Look at the sky!', over: 'City Day is over. People talk of nothing else!' }
];
