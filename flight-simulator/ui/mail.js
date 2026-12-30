'use strict';

// ============================================================
// Aeropilot — endless mail's sheets: the choice of the next letter
// after a landing (two cards, the world waits), the mail room (the
// mail of the day, endless mail, the album of stamps) and the end of
// a run.
// ============================================================

(() => {
  const toMenu = () => Flow.menu(), toMail = () => Flow.menu('mail');
  const mins = (s) => Words.clock(s);

  // ---------- the next letter ----------
  // list: two of Endless's offers. A key held from the flight must not press a card (UI.open's `sudden`)
  Screens.letters = {
    draw({ list, neat, stamp: won }) {
      const card = (o, i) => h('button.letter' + (o.letter.dare ? '.dare' : ''), { 'data-id': 'letter' + i, 'data-default': !i, onclick: () => { Sounds.ui.tap(); Flow.letter(i); } },
        pic(Art.letter(o.letter.id), 'sign'), h('b', tr(o.letter.title)), h('p', tr(o.letter.text)),
        h('div.facts', h('span', tr('To {field}', { field: tr(AIRFIELDS[o.to].name) })), h('span.pay', '+' + o.points, h('small', ' ' + tr('points'))), h('span', pic(Art.clock()), '+' + mins(o.seconds))));
      return h('div', h('div.letters', h('h2', tr('Which letter now?')),
        won ? h('p.neat', tr('The stamp of the day is yours!')) : neat > 1 ? h('p.neat', tr('{n} good landings in a row: more pay!', { n: neat })) : null,
        h('div.two', list.map(card))));
    }
  };

  // ---------- the mail room ----------
  const stamp = (day, cls) => { const l = Daily.look(day); return h('span.stamp' + (cls || ''), { 'aria-label': day }, pic(Art.stamp(l.motif, l.colour)), h('small', Number(day.slice(8)) + '.' + Number(day.slice(5, 7)))); };
  Screens.mail = {
    lang: true, back: toMenu,
    draw() {
      const day = Daily.today(), have = Daily.has(day), all = Daily.stamps(), level = Settings.get('difficulty'), rec = Progress.data.records.endless, best = Daily.best(day, level), old = rec && rec[level];
      // the album: the last ones, and an empty place for today's
      const shown = all.filter((d) => d !== day).slice(-9);
      return h('div', h('div.paper.wide',
        h('div.head', UI.button(tr('Back'), toMenu, { id: 'back' }), h('h2', tr('The mail room')), h('span.langSlot')),
        h('div.rooms',
          h('div.room.today', stamp(day, have ? '' : '.empty'), h('div', h('b', tr('Mail of the day')), h('p', have ? tr('You have the stamp of today. Can you beat {n}?', { n: best || 0 }) : tr('The same letters for everybody. Deliver {n} and get the stamp!', { n: DAILY.letters })),
            UI.button(have ? tr('Fly again') : tr('Fly the mail of the day'), () => Flow.other('daily'), { main: !have, def: !have, id: 'daily' }))),
          h('div.room', pic(Art.letter('post'), 'sign'), h('div', h('b', tr('Endless mail')), h('p', old ? tr('Your record: {n}', { n: Math.round(old) }) : tr('Letter after letter, as long as the clock runs.')),
            UI.button(tr('Fly'), () => Flow.other('endless'), { main: have, def: have, id: 'endless' })))),
        h('div.album', h('b', tr('Album: {n}', { n: all.length })), shown.length ? shown.map((d) => stamp(d)) : h('span', tr('A new stamp every day. A missed day costs nothing.'))),
        UI.difficulty()));
    }
  };

  // ---------- the end of a run ----------
  // record: this run is the new best; day: it was the mail of the day; stamp: a new one
  Screens.endless = {
    lang: true, back: toMail,
    draw({ score, record, best, legs, coins, day, stamp: fresh, paints }) {
      const won = (paints || [])[0];
      return h('div', h('div.paper.narrow',
        h('div.head', h('h2', fresh ? tr('The stamp of the day is yours!') : record ? tr('A new record!') : tr('The mail day is over')), h('span.langSlot')),
        h('div.scoreRow', day ? stamp(day, Daily.has(day) ? (fresh ? '.fresh' : '') : '.empty') : null, h('p.score', String(Math.round(score || 0)))),
        h('p', Words.plural(legs || 0, '{n} letter delivered', '{n} letters delivered'), !record && best ? ' · ' + tr('record {n}', { n: Math.round(best) }) : '', coins ? [' · ', pic(Art.coin()), h('b', ' +' + coins)] : null),
        day && !Daily.has(day) ? h('p', tr('The stamp comes with letter {n}.', { n: DAILY.letters })) : null,
        won ? null : UI.difficulty(),
        won ? h('button.chip.nextBuy.can.won', { 'data-id': 'nextpaint', onclick: () => { Sounds.ui.tap(); UI.open('workshop', { tab: 'paints', at: won.id }); } }, pic(Art.plane(won.body, won.trim, won.shine), 'swift'), h('span', tr('New paint: {name}!', { name: tr(won.title) }))) : day ? null : UI.nextBuy(),
        h('div.row', UI.button(tr('Mail room'), toMail, { id: 'mail' }), UI.button(tr('Fly again'), () => Flow.again(), { main: true, def: true, id: 'again' }))));
    }
  };
})();
