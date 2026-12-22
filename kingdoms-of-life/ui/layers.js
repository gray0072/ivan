'use strict';

// Kingdoms of Life — the map layers' button and legend (session 10c, spec/adventure.md › Map layers; the drawing is
// render/layers.js). One button in the bottom tools (#layerBtn, key T) steps Off → Danger → Life → Off; its icon shows
// the layer that is on (the map, a warning sign, a sprout). While a layer is on, its legend (#layerKey) stands at the
// right above the tools, under the HUD and the tutorial line: two tabs (Danger, Life) and ✕ that turns the layer off;
// the colours with what they mean (only the rows that matter now: a hunter's rows once one roams, the catastrophe's
// before it); the Life layer's switch "My army" / "Can hire"; the conditions they cannot stand (❄ ⬇ ◌ by their names);
// the gold border of the biomes that still need life. Its last button opens the old card: the Threat map (UI.open
// 'threat') or the survival list (UI.open 'survival'), so the lists stay one tap away. LayersUI.update() rewrites it
// from G (ui/hud.js calls it); place() keeps it between the HUD (and the tutorial line) and the tools.
// Used by game.js (the button, the key T) and ui/hud.js.

const LayersUI = (() => {
  const $ = (id) => document.getElementById(id);
  const ICON = { off: '🗺', danger: '⚠', life: '🌱' };

  function cycle() { if (G) Layers.cycle(); }

  const sw = (cls) => '<span class="lkSw ' + cls + '"></span>';
  const row = (cls, text) => '<div class="lkRow">' + sw(cls) + '<span>' + text + '</span></div>';

  function html() {
    const m = Layers.mode, f = Layers.facts();
    if (!f) return '';
    const catName = tr(chapterData().cat.name).toLowerCase();
    let h = '<div class="lkTabs" role="group">' +
      '<button class="lkTab' + (m === 'danger' ? ' on' : '') + '" data-lk="danger" aria-pressed="' + (m === 'danger') + '">⚠ ' + tr('Danger') + '</button>' +
      '<button class="lkTab' + (m === 'life' ? ' on' : '') + '" data-lk="life" aria-pressed="' + (m === 'life') + '">🌱 ' + tr('Life') + '</button>' +
      '<button class="lkX" data-lk="off" title="' + esc(tr('Hide the layer')) + '">✕</button></div>';
    if (m === 'danger') {
      h += '<div class="lkBody">';
      // session 11e: a catastrophe in pulses (chapter 2): a switch between its pulses, the rows say the pulse's day
      const P = catPulses(), done = pulsesDone();
      if (f.step && P.length - done > 1) h += '<div class="lkSteps" role="group">' + P.map((p, i) => i < done ? '' : '<button class="' + (f.step === i + 1 ? 'on' : '') + '" data-lk="step" data-k="' + (i + 1) + '" aria-pressed="' + (f.step === i + 1) + '">' + tr(p.name) + '</button>').join('') + '</div>';
      if (f.rows.vanish) h += row('hatch red', f.step ? tr('Dies on day {d}', { d: pulseDay(f.step - 1) }) : tr('Vanishes in the {cat}', { cat: catName }));
      if (f.rows.change) h += row('hatch yellow', f.step ? tr('Changes on day {d}', { d: pulseDay(f.step - 1) }) : tr('Changes in the {cat}', { cat: catName }));
      if (f.rows.weak || f.rows.equal || f.rows.strong) {
        h += '<div class="lkRow">' + sw('tri') + '<span>' + tr('Guards: {a} · {b} · {c}', {
          a: '<b class="tone-weak">' + tr('weaker') + '</b>', b: '<b class="tone-equal">' + tr('equal') + '</b>', c: '<b class="tone-strong">' + tr('stronger') + '</b>' }) + '</span></div>';
      }
      if (f.rows.way) h += row('way', tr("A hunter's way tomorrow"));
      if (f.rows.range) h += row('range', tr("Dashed line: a hunter's hunting ground"));
      if (!Object.keys(f.rows).length) h += '<div class="lkRow"><span>' + tr('No danger in sight.') + '</span></div>';
      h += '</div><button class="btn small lkGo" data-lk="threat">' + tr('Threat map') + ' →</button>';
      return h;
    }
    // life
    const army = Layers.who === 'army';
    h += '<div class="lkWho" role="group">' +
      '<button class="' + (army ? 'on' : '') + '" data-lk="army" aria-pressed="' + army + '">' + tr('My army') + '</button>' +
      '<button class="' + (army ? '' : 'on') + '" data-lk="hire" aria-pressed="' + !army + '">' + tr('Can hire') + '</button></div><div class="lkBody">';
    if (!f.count) h += '<div class="lkRow"><span class="warn">' + (army ? tr('No army: hire creatures in the capital.') : tr('Nobody to hire yet: build a Nest.')) + '</span></div>';
    else {
      // the three colours in one row, their words in their colours
      h += '<div class="lkRow">' + sw('lifeTri') + '<span>' + tr('Can live here: {a} · {b} · {c}', {
        a: '<b class="tone-weak">' + trIn('live', 'everyone') + '</b>', b: '<b class="tone-equal">' + trIn('live', 'some') + '</b>', c: '<b class="tone-strong">' + trIn('live', 'nobody') + '</b>' }) + '</span></div>';
      const miss = Object.keys(CONDITIONS).filter((c) => f.rows['c:' + c]);
      if (miss.length) h += '<div class="lkRow lkCond"><span>' + (army ? tr('They cannot stand {list}: a slower way there', { list: Txt.condWords(miss) }) : tr('They cannot stand: {list}', { list: Txt.condWords(miss) })) + '</span></div>';
    }
    if (f.need && f.need.length) h += row('goal', tr('Settle here: it stays after the {cat}', { cat: catName }));
    const sc = survivalCount();
    h += '</div><button class="btn small lkGo" data-lk="surv">' + tr('Will survive') + (G.after ? '' : ': ' + sc.will + '/' + sc.needed) + ' →</button>';
    return h;
  }

  let last = '';
  function update() {
    const box = $('layerKey'), btn = $('layerBtn');
    if (!box || !btn || !G) return;
    const m = Layers.mode, tools = $('tools');
    const ico = $('layerIco');
    if (ico && ico.dataset.m !== m) { ico.dataset.m = m; ico.textContent = ICON[m]; }
    btn.classList.toggle('on', m !== 'off');
    btn.dataset.m = m;
    const show = m !== 'off' && tools && !tools.hidden;
    if (!show) { box.hidden = true; last = ''; return; }
    const h = html();
    if (h !== last) { box.innerHTML = h; last = h; }
    box.hidden = false;
    place();
  }

  // between the HUD (or the tutorial line, when it reaches over) and the tools, at the right
  function place() {
    const box = $('layerKey');
    if (!box || box.hidden) return;
    const tools = $('tools').getBoundingClientRect(), hud = $('hud'), bar = $('tutBar');
    let top = 6;
    if (hud && !hud.hidden) for (const c of hud.querySelectorAll('.chip, #menuBtn')) { const r = c.getBoundingClientRect(); if (r.height) top = Math.max(top, r.bottom); }
    box.style.maxHeight = '';
    box.style.top = Math.round(top + 5) + 'px';
    const r0 = box.getBoundingClientRect();
    if (bar && !bar.hidden) { const b = bar.getBoundingClientRect(); if (b.right > r0.left - 4 && b.height) top = Math.max(top, b.bottom); }
    box.style.top = Math.round(top + 5) + 'px';
    box.style.maxHeight = Math.max(120, Math.round(tools.top - 6 - (top + 5))) + 'px';
  }

  function init() {
    const btn = $('layerBtn'), box = $('layerKey');
    if (!btn || !box) return;
    btn.addEventListener('click', cycle);
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-lk]');
      if (!b || !G) return;
      const k = b.dataset.lk;
      if (k === 'danger' || k === 'life' || k === 'off') Layers.set(k);
      else if (k === 'army' || k === 'hire') Layers.setWho(k);
      else if (k === 'step') Layers.setStep(+b.dataset.k);
      else if (k === 'threat') UI.open('threat');
      else if (k === 'surv') UI.open('survival');
    });
    Layers.onChange = () => update();
    window.addEventListener('resize', place);
  }

  return { init, update, cycle, place };
})();
