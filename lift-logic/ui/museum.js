'use strict';

// Lift Logic — the Lift Museum: the cards won, by building (each mission's first pass adds one, the rest are
// grey frames with "?"; a building with none won yet is one line), a card opens big with its text and where
// the fact comes from; below, Grandpa Gears' concept cards won. Used by ui/screens.js.

const Museum = (() => {
  const $ = (id) => document.getElementById(id);
  // the cards by building: a building's header with its count, the cards won and the grey frames of the rest; a
  // building with no card won yet is one line, not a wall of frames
  function render() {
    const p = Progress.data;
    const ids = [], byB = {};
    for (const m of MISSIONS) if (m.fact && FACTS[m.fact] && ids.indexOf(m.fact) < 0) { ids.push(m.fact); (byB[m.building] = byB[m.building] || []).push(m.fact); }
    const won = ids.filter((id) => p.museum[id]).length;
    $('museumCount').textContent = tr('{n} of {m} cards', { n: won, m: ids.length });
    $('museumGrid').innerHTML = BUILDINGS.filter((b) => byB[b.id]).map((b) => {
      const list = byB[b.id], n = list.filter((id) => p.museum[id]).length;
      const head = '<div class="mgroup' + (n ? '' : ' none') + '"><b>' + escapeHtml(tr(b.name)) + '</b><span>' + n + ' / ' + list.length + '</span></div>';
      if (!n) return head;
      return head + '<div class="museum">' + list.map((id) => p.museum[id]
        ? '<button class="mtile" data-fact="' + id + '"><span class="mIcon">' + FACTS[id].icon + '</span><span>' + escapeHtml(tr(FACTS[id].title)) + '</span></button>'
        : '<div class="mtile locked"><span class="mIcon">?</span></div>').join('') + '</div>';
    }).join('');
    // Grandpa Gears' cards: only those won, with the count
    const cids = [];
    for (const m of MISSIONS) if (m.concept && CONCEPTS[m.concept] && cids.indexOf(m.concept) < 0) cids.push(m.concept);
    const cwon = cids.filter((id) => p.concepts[id]);
    $('conceptCount').textContent = tr('{n} of {m} cards', { n: cwon.length, m: cids.length });
    $('conceptGrid').innerHTML = cwon.map((id) => '<button class="mtile concept" data-concept="' + id + '"><span class="mIcon">👴</span><span>' + escapeHtml(tr(CONCEPTS[id].title)) + '</span></button>').join('');
  }
  document.getElementById('museumPanel').addEventListener('click', (e) => {
    const f = e.target.closest('[data-fact]');
    if (f) { const x = FACTS[f.dataset.fact]; Slots.info(x.icon + ' ' + tr(x.title), '<p>' + escapeHtml(tr(x.text)) + '</p><p class="fine">' + tr('Source:') + ' ' + escapeHtml(x.source) + '</p>'); }
    const c = e.target.closest('[data-concept]');
    if (c) { const x = CONCEPTS[c.dataset.concept]; Slots.info('👴 ' + tr(x.title), '<p>' + escapeHtml(tr(x.text)) + '</p><p><i>' + escapeHtml(tr(x.like)) + '</i></p>'); }
  });
  return { render };
})();
