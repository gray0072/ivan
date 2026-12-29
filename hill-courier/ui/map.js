'use strict';

// Hill Courier — the post office: a map that scrolls sideways, region after region, with a round button for every delivery (its
// number, its best stars), the next one marked, and the endless road of a region. The region after the last open one is shown in
// fog with what opens it; later ones are not shown at all (docs/game-ui.md, rule 3).

UI.define('map', (() => {
  function node(d, r, i) {
    const [x, y] = r.nodes[i], open = Progress.isOpen(d), next = Progress.next(), isNext = next && next.id === d.id, done = Save.isDone(d.id);
    return '<div class="node' + (open ? '' : ' shut') + (isNext ? ' next' : '') + (done ? ' done' : '') + (d.event ? ' event' : '') + '" data-x="' + x + '" data-y="' + y + '">' +
      (isNext ? '<span class="flag">' + Glyph.svg('mail', 30) + '</span>' : '') +
      '<button type="button" data-act="pick" data-arg="' + esc(d.id) + '"' + (open ? '' : ' disabled') + (isNext ? ' data-default' : '') + ' aria-label="' + esc(d.n + '. ' + tr(d.name)) + '">' + d.n + '</button>' +
      (done ? UI.stars(Save.bestStars(d.id), 18) : '') + (isNext ? '<b class="nodeName">' + esc(tr(d.name)) + '</b>' : '') + '</div>';
  }
  function endless(r) {
    if (!Progress.endlessOpen(r.id)) return '';
    const best = (Save.data.endless[r.id] || {})[Save.data.difficulty] || 0, [x, y] = r.endless;
    return '<div class="node loop" data-x="' + x + '" data-y="' + y + '"><button type="button" data-act="endless" data-arg="' + r.id + '" aria-label="' + esc(tr('Endless road')) + '">' + Glyph.svg('endless', 34) + '</button>' +
      '<b class="nodeName">' + esc(tr('Endless road')) + (best ? ' · ' + tr('{n} m', { n: Math.round(best) }) : '') + '</b></div>';
  }
  function region(r, open, before) {
    const list = Progress.inRegion(r.id);
    let inner = MapArt.region(r) + '<h2 class="regName">' + esc(tr(r.name)) + '</h2>';
    if (open) inner += list.slice(0, r.nodes.length).map((d, i) => node(d, r, i)).join('') + endless(r);
    else inner += '<div class="fog"><p>' + Glyph.svg('lock', 26) + ' ' + esc(before && list.length ? tr('First deliver No. {n}, "{name}"', { n: before.n, name: tr(before.name) }) : tr('The road there is still being cleared of stones.')) + '</p></div>';
    return '<section class="region" data-region="' + r.id + '">' + inner + '</section>';
  }

  // the places in the picture -> places on the screen
  function place(root) {
    const box = root.querySelector('.mapScroll');
    if (!box) return;
    const h = box.clientHeight, s = Math.min(h / 340, Math.max(1, box.clientWidth / 800));
    box.querySelectorAll('.region').forEach((sec) => {
      sec.style.setProperty('--s', s);
      const r = REGIONS.find((x) => x.id === sec.dataset.region), top = (h - 340 * s) * 0.55;
      sec.style.setProperty('--sky0', r.sky[0]); sec.style.setProperty('--sky1', r.sky[1]); sec.style.setProperty('--top', top + 'px');
      sec.querySelectorAll('.node').forEach((n) => { n.style.left = n.dataset.x * s + 'px'; n.style.top = top + n.dataset.y * s + 'px'; });
    });
    const mark = box.querySelector('.node.next') || [...box.querySelectorAll('.node.done')].pop();
    if (mark) box.scrollLeft = mark.parentNode.offsetLeft + mark.offsetLeft - box.clientWidth / 2;
  }

  return {
    html() {
      const parts = [];
      let before = null;
      for (const r of REGIONS) {
        const open = Progress.regionOpen(r.id), list = Progress.inRegion(r.id);
        if (!open && r.secret) break;
        parts.push(region(r, open, before));
        if (!open) break;
        before = list[list.length - 1];
      }
      const total = Progress.list().length * 3;
      return '<header class="bar">' + UI.btn('home', '', { glyph: 'undo', title: tr('Title screen') }) + '<h1>' + esc(tr('Post office')) + '</h1><span class="grow"></span>' +
        '<span class="coins">' + Glyph.svg('star', 20) + '<b>' + Save.totalStars() + ' / ' + total + '</b></span>' + UI.coins(Save.data.coins) +
        UI.btn('album', tr('Album'), { glyph: 'book' }) + '</header>' +
        '<div class="mapScroll" tabindex="-1">' + parts.join('') + '</div>';
    },
    after(root) {
      place(root);
      // the wheel of a mouse and a drag scroll the map sideways
      const box = root.querySelector('.mapScroll');
      box.addEventListener('wheel', (e) => { if (!e.deltaX) { box.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
      let from = null;
      box.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') from = { x: e.clientX, s: box.scrollLeft }; });
      box.addEventListener('pointermove', (e) => { if (from) box.scrollLeft = from.s - (e.clientX - from.x); });
      for (const ev of ['pointerup', 'pointerleave']) box.addEventListener(ev, () => { from = null; });
    },
    acts: {
      home() { UI.show('title'); },
      album() { UI.dialog(AlbumDialog); },
      pick(id) { Flow.scout(id); },
      endless(r) { Flow.endless(r); }
    },
    key(e) {
      const box = document.querySelector('.mapScroll');
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { box.scrollLeft += e.code === 'ArrowLeft' ? -120 : 120; return true; }
      if (e.code === 'Escape') { UI.show('title'); return true; }
      return false;
    },
    resize() { place(document.getElementById('screen')); }
  };
})());
