'use strict';

// Vesper Drive — people who talk. Dialog.talk([{ who, text, mood }, …], then) is a short talk with a portrait, one line at a time, over
// a stopped game (a dialog of UI); Dialog.radio(who, text) is a line over the running drive that nobody has to answer: one at a time,
// the others wait, the same line is not repeated. Texts are English keys. Listens to the event `radio`. Used by the story and the hints.

const Dialog = (() => {
  function talk(lines, then) {
    let i = 0;
    const last = () => i >= lines.length - 1;
    const next = () => { if (last()) { UI.closeDialog(); if (then) then(); } else { i++; UI.refresh(); } };
    UI.dialog({
      cls: 'talk',
      html: () => {
        const l = lines[i], p = PEOPLE[l.who] || PEOPLE.pelle;
        return '<div class="who">' + Faces.svg(l.who, 128, l.mood) + '</div><div class="say"><h3>' + esc(tr(p.name)) + '</h3><p>' + esc(tr(l.text, l.params)) + '</p>' +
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
  function radio(who, text, params) {
    if ((now && now.text === text) || wait.some((l) => l.text === text)) return;
    wait.push({ who, text, params });
    if (wait.length > 4) wait.shift();
  }
  function show(l) {
    const box = document.getElementById('radio');
    box.hidden = !l;
    if (!l) return;
    box.innerHTML = Faces.svg(l.who, 46) + '<div><b>' + esc(tr((PEOPLE[l.who] || PEOPLE.pelle).name)) + '</b><p>' + esc(tr(l.text, l.params)) + '</p></div>';
    Audio.play('radio');
  }
  // called by the HUD while driving; quiet = the start of a race: the line waits
  function frame(dt, quiet) {
    if (now) { if ((t -= dt) <= 0) { now = null; t = HUD_NUM.radioGap; show(null); } return; }
    if (t > 0) { t -= dt; return; }
    if (quiet || !wait.length) return;
    now = wait.shift(); t = Math.max(HUD_NUM.radio, tr(now.text, now.params).length * 0.07);
    show(now);
  }
  function clear() { wait.length = 0; now = null; t = 0; show(null); }
  Events.on('radio', (e) => { if (e.text) radio(e.who || 'pelle', e.text, e.params); });
  return { talk, radio, frame, clear, get radioOn() { return !!now; } };
})();
