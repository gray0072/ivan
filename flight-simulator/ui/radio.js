'use strict';

// ============================================================
// Aeropilot — the radio over the flight: one line at a time with
// the speaker's portrait, the others wait; each stays long enough
// to be read, at the left edge: the sky ahead stays free. The
// mission's telegram (the briefing) comes over the runway when it
// was not read on the map: the plane waits for a touch or a key.
// Radio.heard: the last lines, for the pause.
// ============================================================

const Radio = (() => {
  const box = h('div#radio');
  box.id = 'radio';
  const queue = [], heard = [];
  let now = null, t = 0, gap = 0, lastCrash = -1;

  const rolls = () => P.state === 'ground' || P.state === 'takeoff';
  function show(line) {
    now = line;
    line.held = !!line.brief && P.hold;
    t = line.held ? BRIEF_S + 1 : RADIO_MIN_S + line.text.length * RADIO_CHAR_S[G.difficulty];
    if (!line.brief) { heard.push(line); if (heard.length > 2) heard.shift(); }
    box.replaceChildren(pic(Art.who(line.who), 'face'), h('div', h('b', line.brief ? line.title : Words.who(line.who)), h('p', line.text),
      line.goals ? h('ul.goals', line.goals.map((g) => h('li', pic(Art.star()), h('span', g)))) : null, line.brief && P.hold ? h('p.go', Input.touch ? tr('Tap the screen to take off!') : tr('Press any key to take off!')) : null));
    box.className = 'on ' + (line.brief && rolls() ? 'telegram' : 'side');
    if (typeof Sounds !== 'undefined') Sounds.radio(line.who);
  }
  function hide() { box.classList.remove('on'); now = null; gap = RADIO_GAP_S; }

  // idle: a joke that is only good at its moment
  function say(who, text, idle) { if (text) queue.push({ who, text, idle }); }
  function telegram(m) { queue.push({ who: m.who || 'marta', brief: true, title: tr(m.title), text: tr(m.brief), goals: m.goals.map((g) => Words.goal(g)) }); }
  function clear() { queue.length = heard.length = 0; hide(); gap = 0; }

  function update(dt) {
    // the telegram is big only as long as the plane rolls
    if (now && now.brief && !rolls() && !box.classList.contains('side')) box.classList.add('side');
    if (now && now.brief && !P.hold && now.held) { now.held = false; t = Math.min(t, RADIO_MIN_S); box.querySelector('.go').remove(); }
    // in the air it gives way to what is said about the moment
    if (now && now.brief && !rolls() && queue.some((l) => !l.idle)) t = Math.min(t, RADIO_MIN_S);
    if (now) { if ((t -= dt * (!now.brief && queue.some((l) => !l.idle) ? RADIO_HURRY : 1)) <= 0) hide(); return; }
    if ((gap -= dt) <= 0 && queue.length) show(queue.shift());
  }

  // a new step: the jokes about the old one are out of date, the story is not: its last lines are still said
  GameEvents.on('stepStart', () => {
    const story = queue.filter((l) => !l.brief && !l.idle).slice(-RADIO_KEEP);
    queue.splice(0, queue.length, ...queue.filter((l) => l.brief), ...story);
    if (now && now.idle) t = Math.min(t, RADIO_MIN_S / 2);
  });
  GameEvents.on('missionDone', () => queue.splice(0, queue.length, ...queue.filter((l) => !l.brief && !l.idle).slice(-RADIO_KEEP)));
  GameEvents.on('radio', ({ who, text, params, idle }) => say(who, tr(text, params), idle));
  // a crash is a splash and a joke
  GameEvents.on('crash', ({ water }) => {
    const wet = [tr('Swifts do swim! Badly, but they do.'), tr('The fish send their regards. Up we go!'), tr('That was the sea, pilot. The sky is the other blue thing.')];
    const dry = [tr('The paint! My beautiful paint!'), tr('The hill was there first. Try again!'), tr('Nothing broken but my heart. Off you go!')];
    const list = water ? wet : dry;
    lastCrash = (lastCrash + 1) % list.length;
    queue.unshift({ who: 'bolt', text: list[lastCrash], idle: true });
    if (now) hide();
    gap = 0.5;
  });

  return { box, say, telegram, clear, update, get busy() { return !!now || queue.length > 0; }, get briefing() { return !!(now && now.brief); }, get now() { return now; }, heard };
})();
