'use strict';

// City Builder — the budget card (a tap on the money). First its one decision: the tax slider with what the value
// under the finger does (the money left every month, the happiness of every house, the newcomers), and what one percent less and one
// percent more would change (sim/economy.js: taxStep), two buttons that set it. Over the normal tax the card says when the people are
// what is missing and not the money, and how many homes the tax keeps small; below it last month's taxes and upkeep. Opened from the HUD and the pause dialog by game.js.

const Budget = (() => {
  const card = document.getElementById('budget');
  let shown = {};                       // part of the card → the HTML it shows now

  const signed = (v) => (v > 0 ? '+' : '') + money(v);
  const points = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v);
  function row(label, v, cls) {
    return '<div class="row' + (cls ? ' ' + cls : '') + '"><span>' + label + '</span><b class="' + (v >= 0 ? 'plus' : 'minus') + '">' + signed(v) + '</b></div>';
  }

  // the happiness every house wins or loses by it, the figure of the house's own card (at the normal tax it changes nothing)
  function happyAt(tax) { return (TAX_DEFAULT - tax) * HAPPY_TAX; }

  // one percent less and one percent more: what each changes a month
  function stepButton(by) {
    const s = taxStep(by);
    if (!s) return '<button class="taxStep" disabled><b>' + (by < 0 ? '−' : '+') + '1 %</b></button>';
    return '<button class="taxStep" data-tax="' + s.tax + '" tabindex="-1" aria-label="' + tr('Tax') + ' ' + s.tax + ' %"><b>' + (by < 0 ? '◀ ' : '') + s.tax + ' %' + (by > 0 ? ' ▶' : '') + '</b>' +
      '<span>💰 <i class="' + (s.month >= 0 ? 'plus' : 'minus') + '">' + signed(s.month) + '</i></span><span>👥 <i class="' + (s.draw > 0 ? 'plus' : s.draw < 0 ? 'minus' : '') + '">' + (s.draw ? points(s.draw) : '±0') + '</i></span></button>';
  }
  // over the normal tax: what it costs that no figure of a month says
  function advice() {
    if (city.tax <= TAX_DEFAULT) return '';
    const held = homesHeld(), people = taxKeepsPeople();
    return (people ? '<p class="taxTell">👥 ' + tr('The next title waits for people, not for money. A lower tax brings them.') + '</p>' : '') +
      (held ? '<div class="row"><span>' + tr('Full homes that this tax keeps from growing') + '</span><b class="minus">' + number(held) + '</b></div>' : '');
  }

  // one part of the card is written only when it changes, so the slider stays under a finger dragging it
  function put(cls, html) {
    if (shown[cls] === html) return;
    shown[cls] = html;
    card.querySelector('.' + cls).innerHTML = html;
  }
  function render() {
    const st = city.stats, happy = happyAt(city.tax), at = moneyAt(city.tax), left = at.income - at.expense, draw = cityDraw(city.tax).total;
    put('taxValue', city.tax + ' %');
    // a new figure of the tax goes into this table as one more line
    put('taxEffect', '<p>' + tr('At {n} %:', { n: city.tax }) + '</p>' +
      '<div class="row"><span>' + tr('Money every month') + '</span><b class="' + (left >= 0 ? 'plus' : 'minus') + '">' + signed(left) + '</b></div>' +
      '<div class="row"><span>' + tr('Happiness by the tax') + '</span><b class="' + (happy > 0 ? 'plus' : happy < 0 ? 'minus' : '') + '">' + (happy ? points(happy) : tr('no change')) + '</b></div>' +
      '<div class="row"><span>' + tr('Newcomers a month') + '</span><b class="' + (draw ? 'plus' : 'minus') + '">' + points(draw) + '</b></div>');
    put('taxSteps', stepButton(-1) + stepButton(1));
    put('taxMore', advice());
    // nothing to tell before the first month is over
    put('lastMonth', !city.month ? '' : '<p class="sub">' + tr('Last month') + '</p>' +
      row(tr('Taxes from residents'), st.taxRes) +
      row(tr('Taxes from businesses'), st.taxBiz) +
      (st.earnHarbour ? row(tr('Harbour'), st.earnHarbour) : '') +
      (st.earnHotels ? row(tr('Hotels'), st.earnHotels) : '') +
      (st.earnTrains ? row(tr('Trains'), st.earnTrains) : '') +
      (st.earnFestival ? row(tr('Inventors\' Show'), st.earnFestival) : '') +
      row(tr('Roads and bridges'), -st.upkeepRoads) +
      row(tr('Parks and services'), -st.upkeepBuildings) +
      row(tr('Left over'), st.income - st.expense, 'total') +
      '<div class="row"><span>' + tr('Jobs') + '</span><b>' + number(st.employed) + ' / ' + number(st.jobs) + '</b></div>' +
      '<div class="row"><span>' + tr('Without a job') + '</span><b>' + Math.round(st.unemployment * 100) + ' %</b></div>');
  }
  function build() {
    shown = {};
    card.innerHTML = '<h2>💰 ' + tr('Budget') + '<button class="x" data-act="close" aria-label="' + tr('Close') + '">✖</button></h2>' +
      '<div class="taxRow"><span>' + tr('Tax') + '</span><input type="range" id="taxSlider" aria-label="' + tr('Tax') + '" min="0" max="' + TAX_MAX + '" step="1" value="' + city.tax + '"><b class="taxValue"></b></div>' +
      '<div class="taxEffect"></div><p class="fine taxOne">' + tr('One percent more: more money, fewer newcomers.') + '</p><div class="taxSteps"></div><div class="taxMore"></div><div class="lastMonth"></div>' +
      '<p class="fine">' + tr('Normal is {n} %. Every percent more makes the residents less happy, and in a big city some of them do not pay it.', { n: TAX_DEFAULT }) + '</p>';
    render();
  }
  function setRate(tax) { city.tax = tax; run.happyDirty = true; render(); }
  card.addEventListener('input', (e) => { if (e.target.id === 'taxSlider') setRate(+e.target.value); });
  // a slider let go gives the keys back to the game (Space stops time)
  card.addEventListener('pointerup', (e) => { if (e.target.id === 'taxSlider') setTimeout(() => e.target.blur()); });
  card.addEventListener('click', (e) => {
    if (e.target.closest('[data-act="close"]')) { close(); return; }
    const step = e.target.closest('[data-tax]');
    if (step) { Sfx.click(); document.getElementById('taxSlider').value = step.dataset.tax; setRate(+step.dataset.tax); }
  });

  function open() { card.hidden = false; card.scrollTop = 0; build(); }
  function close() { card.hidden = true; }
  function refresh() { if (!card.hidden) render(); }
  function relabel() { if (!card.hidden) build(); }          // another language

  return { open, close, refresh, relabel, get isOpen() { return !card.hidden; } };
})();
