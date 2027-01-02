'use strict';

// Hill Courier — the post office: a map that scrolls sideways, region after region, with a round button for every delivery (its
// number, its best stars), the next one marked, and the endless road of a region with its record and the next flag. The villages wake
// up with their deliveries (ui/map-art.js); one that was woken since the last look does it before one's eyes. The region after the last
// open one is shown in fog with what opens it; later ones are not shown at all (docs/game-ui.md, rule 3). The red envelope of the special
// delivery hangs over the map and does not scroll (ui/special.js).

UI.define('map', (() => {
  let goOn = 0;
  function node(d, r, i) {
    const [x, y] = r.nodes[i], open = Progress.isOpen(d), next = Progress.next(), isNext = next && next.id === d.id, done = Save.isDone(d.id);
    return '<div class="node' + (open ? '' : ' shut') + (isNext ? ' next' : '') + (done ? ' done' : '') + (d.event ? ' event' : '') + '" data-x="' + x + '" data-y="' + y + '">' +
      (isNext ? '<span class="flag">' + Glyph.svg('mail', 30) + '</span>' : '') +
      '<button type="button" data-act="pick" data-arg="' + esc(d.id) + '"' + (open ? '' : ' disabled') + (isNext ? ' data-default' : '') + ' aria-label="' + esc(d.n + '. ' + tr(d.name)) + '">' + d.n + '</button>' +
      (done ? UI.stars(Save.bestStars(d.id), 18) : '') + (isNext ? '<b class="nodeName">' + esc(tr(d.name)) + '</b>' : '') + '</div>';
  }
  function endless(r) {
    if (!Progress.endlessOpen(r.id)) return '';
    const best = Progress.record(r.id), [x, y] = r.endless;
    return '<div class="node loop" data-x="' + x + '" data-y="' + y + '"><button type="button" data-act="endless" data-arg="' + r.id + '" aria-label="' + esc(tr('Endless road')) + '">' + Glyph.svg('endless', 34) + '</button>' +
      '<b class="nodeName">' + (best ? Glyph.svg('star', 16) + tr('{n} m', { n: best }) + '<i>' + Glyph.svg('flag', 16) + tr('{n} m', { n: Progress.nextFlag(best) }) + '</i>' : esc(tr('Endless road'))) + '</b></div>';
  }
  function region(r, open, before) {
    const list = Progress.inRegion(r.id);
    const state = (i) => (list[i] ? { n: list[i].n, on: Save.isDone(list[i].id), fresh: Save.isDone(list[i].id) && !Save.data.seen['map.' + list[i].n] } : null);
    const got = list.reduce((n, d) => n + Save.bestStars(d.id).filter(Boolean).length, 0);
    let inner = MapArt.region(r, state) + '<h2 class="regName">' + esc(tr(r.name)) + (open ? ' <small>' + Glyph.svg('star', 16) + got + ' / ' + list.length * 3 + '</small>' : '') + '</h2>';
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
    // it opens at the delivery one comes from, or at the next one when that was just delivered; of the woken villages only those of the region one comes from are shown first
    const button = (id) => { const b = id && box.querySelector('.node [data-arg="' + id + '"]'); return b ? b.parentNode : null; }, next = box.querySelector('.node.next'), came = button(Flow.last.replace('endless:', ''));
    const mark = (came && !came.matches('.next') && Flow.onTo(next && next.querySelector('button').dataset.arg) ? next : came) || next || [...box.querySelectorAll('.node.done')].pop();
    const fresh = (came || mark) && (came || mark).parentNode.querySelector('.village.fresh'), to = mark ? mark.parentNode.offsetLeft + mark.offsetLeft - box.clientWidth / 2 : 0;
    clearTimeout(goOn);
    if (fresh) {                                                      // first the woken villages, then on to the next delivery, unless a finger is quicker
      const q = fresh.closest('.region'), r = REGIONS.find((x) => x.id === q.dataset.region), i = Progress.inRegion(r.id).findIndex((d) => d.n === +fresh.dataset.n);
      box.scrollLeft = q.offsetLeft + r.nodes[i][0] * s - box.clientWidth * 0.36;
      goOn = setTimeout(() => { if (box.isConnected && !UI.hasDialog) box.scrollTo({ left: to, behavior: 'smooth' }); }, 2800);
    } else box.scrollLeft = to;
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
      const total = Progress.list().filter((d) => Progress.regionOpen(d.region) || !REGIONS.find((r) => r.id === d.region).secret).length * 3;      // the secret region is not betrayed by the sum
      return '<header class="bar">' + UI.btn('home', '', { glyph: 'undo', title: tr('Title screen') }) + '<h1>' + esc(tr('Post office')) + '</h1><span class="grow"></span>' +
        '<span class="coins">' + Glyph.svg('star', 20) + '<b>' + Save.totalStars() + ' / ' + total + '</b></span>' + UI.coins(Save.data.coins) +
        UI.btn('album', tr('Album'), { glyph: 'book' }) + '</header>' +
        '<div class="mapScroll" tabindex="-1">' + parts.join('') + '</div>' + SpecialUI.html();
    },
    after(root) {
      place(root);
      // the woken villages are seen once
      const woken = [...root.querySelectorAll('.village.fresh')];
      if (woken.length) { woken.forEach((v) => { Save.data.seen['map.' + v.dataset.n] = true; }); Save.write(); Sound.play('gift'); }
      // the wheel of a mouse and a drag scroll the map sideways
      const box = root.querySelector('.mapScroll');
      box.addEventListener('wheel', (e) => { if (!e.deltaX) { box.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
      for (const ev of ['pointerdown', 'wheel']) box.addEventListener(ev, () => clearTimeout(goOn), { passive: true });
      let from = null;
      box.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') from = { x: e.clientX, s: box.scrollLeft }; });
      box.addEventListener('pointermove', (e) => { if (from) box.scrollLeft = from.s - (e.clientX - from.x); });
      for (const ev of ['pointerup', 'pointerleave']) box.addEventListener(ev, () => { from = null; });
    },
    acts: {
      home() { UI.show('title'); },
      album() { UI.dialog(AlbumDialog); },
      pick(id) { Flow.scout(id); },
      endless(r) { Flow.endless(r); },
      special() { SpecialUI.press(); }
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
