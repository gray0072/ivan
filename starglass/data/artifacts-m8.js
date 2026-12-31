'use strict';

// Starglass — six artifacts of mission 8 (session 8a): things people have used against the dark, and one that has been used for it. Same fields as data/artifacts.js.
Object.assign(ARTIFACTS, {
  lampwicks:  { name: 'A Wick for a Very Large Lamp',    slot: 'belt',    rank: 'fine',  bonus: { oil: 2, drill: 1 },            text: 'Four metres of it, wound twice round the waist. It keeps one warm and slightly suspicious of sparks.' },
  noonshade:  { name: 'Smoked Spectacles',               slot: 'eyes',    rank: 'rare',  bonus: { sight: 1, focus: 2 },          text: 'Made for looking at noon. In the dark they mostly make one look like somebody with a plan.' },
  slippers:   { name: 'Slippers of the Lamp Keeper',     slot: 'boots',   rank: 'fine',  bonus: { ground: 1, spirit: 1 },        text: 'Three hundred and eleven steps, up and down, every night for forty years. They still take two at a time.' },
  blackout:   { name: 'A Curtain from Lights Out',       slot: 'cloak',   rank: 'rare',  bonus: { cover: 2, breath: 1 },         text: 'Regulation black, lined with a pattern of small suns. Nobody has reported it.' },
  shavingglass: { name: 'A Splinter of the Shaving Glass', slot: 'off',   rank: 'rare',  bonus: { cover: 1, focus: 1, xp: 10 },  text: 'It shows whoever looks into it, and behind them, a little late, the light.' },
  lastmatch:  { name: 'The Last Match in the Box',       slot: 'main',    rank: 'relic', bonus: { drill: 2, focus: 2, spirit: 1 }, text: 'Somebody has written on the box: not yet. Under it, in another hand: now?' }
});
