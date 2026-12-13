'use strict';

// Sky Hub — `setHtml(el, html)`: replaces an element's content and keeps every scroll position (playtest round 6 ·
// group 1: "I pick People 1 in the terminal on the phone and the list scrolls to the top; Train in the staff does the
// same"). The cause was general: a screen or a card is drawn again as one string through `innerHTML` after each press,
// and the browser empties the scrolling box for an instant, so its scroll position goes back to the top. Every screen
// and card that is drawn again while it is open (Finance with its tabs, Airlines, Development, a building's card, the
// night report, the departments, the owner's asks, the saves …) puts its string in through this function. It remembers
// the scroll of the element, of the boxes around it (the overlay, a card in a column) and of the scrolled boxes inside
// it (a tab strip, a list; found again by their tag and classes), sets the content, and gives the positions back
// (the browser keeps a position within the new height). Used by ui/ and game.js; no rules, no sound.

function setHtml(el, html) {
  const saved = [];
  for (let p = el; p && p !== document.documentElement; p = p.parentElement) {
    if (p.scrollTop || p.scrollLeft) saved.push([p, p.scrollTop, p.scrollLeft]);
  }
  const inner = [];                                  // scrolled boxes inside: [key, nth of that key, top, left]
  const seen = {};
  for (const d of el.querySelectorAll('*')) {
    const key = d.tagName + '.' + d.className;
    const n = seen[key] = (seen[key] || 0) + 1;
    if (d.scrollTop || d.scrollLeft) inner.push([key, n, d.scrollTop, d.scrollLeft]);
  }
  el.innerHTML = html;
  for (const [p, t, l] of saved) { if (p.scrollTop !== t) p.scrollTop = t; if (p.scrollLeft !== l) p.scrollLeft = l; }
  if (inner.length) {
    const count = {};
    for (const d of el.querySelectorAll('*')) {
      const key = d.tagName + '.' + d.className;
      const n = count[key] = (count[key] || 0) + 1;
      const m = inner.find((x) => x[0] === key && x[1] === n);
      if (m) { d.scrollTop = m[2]; d.scrollLeft = m[3]; }
    }
  }
}
