'use strict';

// City Builder — what the card of the Central Station says (the rules: sim/economy.js; ui/info.js draws it into its card). The card is one
// decision: two buttons, one for each train, with its picture and what it brings today; the one in use is the pressed one. The
// other train comes at once, for nothing and as often as the player likes. No key turns them.

const Trains = (() => {
  const pics = {};                               // train → its picture as a data: address, drawn once
  const pic = (kind) => pics[kind] || (pics[kind] = Renderer.trainPicture(kind, 112, 58).toDataURL());

  function choice(kind, icon, name, figure, unit) {
    const on = trainsFor() === kind;
    return '<button class="train' + (on ? ' on' : '') + '" data-act="train:' + kind + '" aria-pressed="' + on + '" tabindex="-1"><img src="' + pic(kind) + '" alt="">' +
      '<b>' + (on ? '✔ ' : '') + name + '</b><em>' + icon + ' +' + figure + '</em><span>' + unit + '</span></button>';
  }
  // what the figures of the buttons do not say: the trains are empty, full, or their people find no home
  function note() {
    const free = freeJobs();
    if (!trainPeople()) return '<div class="full"><span>' + tr('Almost every job is taken: nobody has a reason to come. Build work.') + '</span><button class="btn secondary" data-act="tool:factory" tabindex="-1">' + tr('Build a factory') + '</button></div>';
    if (trainsFor() === 'live' && homesShort()) return '<div class="full"><span>' + tr('Newcomers find no home. Build houses.') + '</span><button class="btn secondary" data-act="tool:house" tabindex="-1">' + tr('Build houses') + '</button></div>';
    return '<p class="fairLead">' + (free >= TRAIN_JOBS_MOST ? tr('The trains are full. More empty jobs bring no more.') : tr('The more jobs are empty, the more people come.')) + '</p>';
  }
  // the station's part of its card, while it works
  function block(row) {
    return '<p class="fairLead">' + tr(BUILDINGS.station.desc) + '</p><div class="trains">' +
      choice('live', '👥', tr('They move in'), number(trainPeople()), tr('Newcomers a month')) + choice('day', '💰', tr('They come for the day'), money(trainPay()), tr('Money every month')) + '</div>' +
      row(tr('Free jobs'), number(freeJobs())) + note();
  }
  // a tap on the card: true when it was one of the two trains
  function act(what) {
    if (!what.startsWith('train:')) return false;
    if (turnTrains(what.slice(6))) { Sfx.click(); refreshStats(); }
    return true;
  }
  // what a station would bring today, for its ghost: { note, warn }
  function here() {
    const free = freeJobs() + BUILDINGS.station.jobs;
    return trainPeople(free) ? { note: tr('Its trains today: {a}, or {b}', { a: tr('{n} newcomers a month', { n: '+' + number(trainPeople(free)) }), b: tr('{cost} a month', { cost: '+' + money(trainPay(free)) }) }) } : { warn: tr('Almost every job is taken: nobody has a reason to come. Build work.') };
  }
  return { block, act, here };
})();
