'use strict';

// City Builder — the card of the World Fair and what the Old Town Square says (sim/fair.js; ui/info.js draws both into its card). The fair's
// card is a choice: six halls with their picture, what the city has for each and how many newcomers it would bring today, one price
// that is the same for all of them. The best one is marked, nothing is picked for the player. A tap on a hall says more of it and
// gives the button that opens it; no key does. While the month goes on the hall opened last can be undone.

const Fair = (() => {
  let picked = '', pickedOf = 0;                 // the hall that is looked at, and the fair it was picked on
  const pics = {};                               // hall → its picture as a data: address, drawn once
  const pic = (id) => pics[id] || (pics[id] = Renderer.hallPicture(id, 46).toDataURL());
  const shown = (hall) => tr(hall.shows, { n: number(city.stats.halls ? city.stats.halls[hall.id] : 0) });

  function tile(b, hall, best) {
    const open = hallsOf(b).includes(hall.id), n = hallDraw(hall), few = !open && n < HALL_LEAST;
    return '<button class="hallTile' + (open ? ' open' : few ? ' few' : hall === best ? ' best' : '') + (picked === hall.id ? ' picked' : '') + '" data-act="hall:' + hall.id + '" tabindex="-1">' +
      '<img src="' + pic(hall.id) + '" alt=""><span class="n">👥 +' + n + (open ? '<i>✔</i>' : '') + '</span><b>' + tr(hall.name) + '</b><small>' + shown(hall) + '</small></button>';
  }
  // the line and the button under the halls: about the one that is picked, or how it goes
  function foot(b) {
    const hall = picked && hallOf(picked), price = hallPrice(b), open = hall && hallsOf(b).includes(hall.id);
    const fresh = freshHall(b);
    if (!hall) return '<div class="hallFoot">' + (fresh ? '<button class="btn secondary" data-act="undoHall" tabindex="-1">' + tr('Undo') + ': ' + tr(hallOf(fresh.id).name) + '</button>' : '') + '<p>' + (price === undefined ? tr('All six halls are open!') : '<b>' + tr('Choose a hall. Each costs {cost} now.', { cost: money(price) }) + '</b> ' + tr('Every next hall is dearer. Open the best one first!')) + '</p></div>';
    // a wide city's hall on a map that has only one bank
    const more = hall.id === 'shores' && !hasOtherBank() ? tr('This land has no other bank.') : tr(hall.more);
    if (open) return '<div class="hallFoot"><p><b>' + tr(hall.name) + '</b>: ' + (hallDraw(hall) < HALL_MOST ? more : tr('It is as strong as a hall can be.')) + '</p></div>';
    const c = hallCheck(b, hall.id), few = hallDraw(hall) < HALL_LEAST;
    if (few) return '<div class="hallFoot"><p><b>' + tr(hall.name) + '</b>: ' + tr('It opens when it brings {n} newcomers a month.', { n: HALL_LEAST }) + ' ' + more + '</p></div>';
    return '<div class="hallFoot">' + '<button class="btn ' + (c.ok ? 'default' : 'secondary') + '" data-act="openHall" tabindex="-1">' + tr('Open: {name}', { name: tr(hall.name) }) + ' · ' + money(price) + '</button>' +
      '<p' + (c.short ? ' class="short">' + tr('You need {cost} more.', { cost: money(c.short) }) : '>' + more) + '</p></div>';
  }
  // the fair's part of its card, while it works
  function block(b) {
    if (pickedOf !== b.id) { pickedOf = b.id; picked = ''; }
    const best = hallsLeft(b)[0], n = hallsOf(b).length;
    return '<p class="fairLead">' + tr('Every hall shows what your city has: the more you have, the more people come.') + '</p>' +
      '<div class="halls">' + FAIR_HALLS.map((h) => tile(b, h, best && hallDraw(best) >= HALL_LEAST ? best : null)).join('') + '</div>' + foot(b) +
      (n ? '<div class="row fairSum"><span>' + tr('People come for its halls: {n} a month', { n: '+' + fairDraw(b) }) + '</span></div>' : '');
  }
  // a tap on the card: true when it was one of the fair's buttons
  function act(b, what) {
    if (what.startsWith('hall:')) { Sfx.click(); picked = picked === what.slice(5) ? '' : what.slice(5); return true; }
    if (what === 'openHall') { if (openHall(b, picked)) { picked = ''; refreshStats(); } return true; }
    if (what === 'undoHall') { if (undoHall(b)) refreshStats(); return true; }
    return false;
  }
  // what the square's card says
  function square(b, row) {
    const s = squareHomes(b.x, b.y);
    return row(tr('Small houses round it'), number(s.lived)) + row(tr('Newcomers a month'), '+' + squareDraw(s.lived) + ' / ' + SQUARE_MOST);
  }
  // what a square would do where its ghost stands: { note, warn }
  function squareHere(x, y) {
    const s = squareHomes(x, y), n = squareDraw(s.lived);
    const held = tr('Houses that stay small: {n}', { n: number(s.homes.length) });
    return n ? { note: tr('{n} newcomers a month', { n: '+' + n }) + '\n' + held } : { warn: tr('Too few small houses near: nobody would come') + (s.homes.length ? '\n' + held : '') };
  }
  return { block, act, square, squareHere };
})();
