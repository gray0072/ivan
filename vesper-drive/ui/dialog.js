'use strict';

// Vesper Drive — people who talk. Dialog.talk([{ who, text, mood }, …], then) is a short talk with a portrait, one line at a time, over
// a stopped game (a dialog of UI); Dialog.radio(who, text) is a line over the running drive that nobody has to answer: one at a time,
// the others wait, the same line is not repeated. Texts are English keys. Listens to the event `radio`. Used by the story and the hints.

const Dialog = (() => {
  const nameOf = (l) => (l.name !== undefined ? l.name : (PEOPLE[l.who] || PEOPLE.pelle).name);
  const face = (l, size) => (l.who ? '<div class="who">' + Faces.svg(Words.face(l.who), size, l.mood) + '</div>' : '');
  // a line: { who, text, params, mood, name (null: the story itself speaks), role, title }
  function talk(lines, then) {
    let i = 0;
    const last = () => i >= lines.length - 1;
    const next = () => { if (last()) { UI.closeDialog(); if (then) then(); } else { i++; UI.refresh(); } };
    UI.dialog({
      cls: 'talk',
      html: () => {
        const l = lines[i], name = nameOf(l);
        return face(l, 128) + '<div class="say' + (name ? '' : ' tale') + '"><h3>' + (name ? esc(tr(name)) + (l.role ? ' <small>' + esc(tr(l.role)) + '</small>' : '') : l.title ? esc(Words.say(l.title)) : '') + '</h3><p>' + esc(tr(l.text, l.params)) + '</p>' +
          '<div class="row end">' + (lines.length > 1 ? '<span class="steps">' + lines.map((x, k) => '<i class="' + (k <= i ? 'on' : '') + '"></i>').join('') + '</span>' : '') + '<span class="grow"></span>' +
          (last() ? '' : UI.btn('skip', tr('Skip'), { cls: 'plain' })) + UI.btn('next', last() ? tr('Go on') : tr('Next'), { cls: 'go', def: true, glyph: 'next' }) + '</div></div>';
      },
      acts: { next, skip: () => { i = lines.length - 1; next(); } },
      back: next
    });
  }

  // ---------- the radio ----------
  const wait = [];
  let now = null, t = 0;
  function radio(who, text, params, more) {
    if ((now && now.text === text) || wait.some((l) => l.text === text)) return;
    // the radio gives way when the line is long, the story and the hints do not
    if (!more && wait.length > 2) return;
    wait.push({ who, text, params, ...more });
  }
  function show(l) {
    const box = document.getElementById('radio');
    box.hidden = !l;
    if (!l) return;
    box.classList.toggle('hint', !!l.hint);
    box.innerHTML = (l.hint ? Glyph.svg('bulb', 30) : l.who ? Faces.svg(Words.face(l.who), 46) : '') + '<div>' + (l.hint || nameOf(l) === null ? '' : '<b>' + esc(tr(nameOf(l))) + '</b>') + '<p>' + esc(tr(l.text, l.params)) + '</p></div>';
    Audio.play('radio');
  }
  // called by the HUD while driving; quiet = the start of a race: the line waits
  function frame(dt, quiet) {
    if (now && quiet) { if (t > 2) { now.shown = null; wait.unshift(now); } now = null; t = 0; show(null); return; }      // it is said again after the first bend
    if (now) { if ((t -= dt) <= 0) { now = null; t = HUD_NUM.radioGap; show(null); } return; }
    if (t > 0) { t -= dt; return; }
    if (quiet || !wait.length) return;
    now = wait.shift(); t = Math.max(HUD_NUM.radio, tr(now.text, now.params).length * 0.07);
    show(now); if (now.shown) now.shown();
  }
  function clear() { wait.length = 0; now = null; t = 0; show(null); }
  Events.on('radio', (e) => { if (e.text) radio(e.who || 'pelle', e.text, e.params); });
  return { talk, radio, frame, clear, get radioOn() { return !!now || wait.length > 0; } };
})();
