'use strict';

// Vesper Drive — what a touch screen shows while driving: the floating stick under the left thumb and the round buttons under the right
// one (index.html, #touch). The fingers themselves are read in core/input.js. Touch.frame(car) is called by the HUD.

const Touch = (() => {
  const $ = (id) => document.getElementById(id);
  let shown = null, reverse = null, ghost = null;
  function labels() {
    const set = (id, glyph, title, size = 26) => { const b = $(id); b.innerHTML = Glyph.svg(glyph, size); b.setAttribute('aria-label', title); };
    set('tBrake', 'brake', tr('Brake, reverse'), 30); set('tHand', 'hand', tr('Handbrake'), 28); set('tNitro', 'nitro', tr('Nitro'), 28); set('tRewind', 'rewind', tr('Rewind'), 24); set('tUp', 'up', tr('Gear up'), 28); set('tDown', 'down', tr('Gear down'), 24);
    reverse = null;
  }
  function frame(car) {
    if (Input.device !== 'touch') return;
    const j = Input.joy, on = j.id !== null, base = $('stick'), wait = Input.waiting && !UI.hasDialog;
    if (shown !== on) { shown = on; base.classList.toggle('on', on); }
    // nobody has touched the screen yet: the stick shows where the left thumb belongs
    if (ghost !== wait) { ghost = wait; base.classList.toggle('wait', wait); if (wait) { base.style.transform = 'translate(23vw,68vh)'; base.firstElementChild.style.transform = ''; } }
    if (on) {
      const dx = Utils.clamp(j.x - j.x0, -JOY.r, JOY.r);
      base.style.transform = 'translate(' + j.x0 + 'px,' + j.y0 + 'px)';
      base.firstElementChild.style.transform = 'translate(' + dx + 'px,0)';
    }
    const back = car.speed < 0.6;
    if (back !== reverse) { reverse = back; $('tBrake').classList.toggle('back', back); }
    const r = Flow.world && Flow.world.race, drag = !!r && r.kind === 'drag', gears = (drag || Save.data.manual) && carVoice(car) !== 'electric';
    $('tNitro').hidden = Save.data.autoGas; $('tUp').hidden = $('tDown').hidden = !gears; $('touch').classList.toggle('gears', gears); $('hud').classList.toggle('gears', gears); $('hud').classList.toggle('race', !!r); $('hud').classList.toggle('more', gears || !Save.data.autoGas); $('tHand').hidden = drag;
  }
  return { frame, labels };
})();
