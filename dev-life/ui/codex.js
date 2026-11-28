'use strict';

// Dev Life — ui/codex.js: the 📘 Hardware Codex (spec/computer.md › The Hardware Codex), a full screen in #screen: the
// cards of data/codex.js as a collection — the opened ones with the part drawn (art/pc-parts.js, codex view, a part of
// that kind from the current year), what it does, the analogy a child understands, the numbers and what they mean,
// a bit of history and a tip, the terms marked (ui/glossary.js); the closed ones as a silhouette with how to open
// them; "Cards opened: n / m". A card opens when its part is bought or installed (the Bus events purchase and
// unlock { kind: 'codex' }), kept across lives in devLife.codex ({ opened: [ids] }). A card not written yet (CODEX is
// written in parallel by session 4 · track B) shows the part and "No card yet". Shift+H on this screen shows every
// card (the cheat of SPEC.md › Cheats). Owner: session 4 · track C (PC building). Contract: spec/contracts.md › UI
// (#screen), Data formats (CODEX), Saves and storage (devLife.codex).
//
//   CodexUI.open(id?, { back })   the collection, or a card at once; back: what Close returns to (the shop, the assembly)
//   CodexUI.close() · CodexUI.unlock(id) · CodexUI.isUnlocked(id) · CodexUI.counts() → { opened, total }
//   CodexUI.showAll(on)           every card open on this screen (the cheat; sim/cheats.js may call it)

const CodexUI = (() => {
  // the part cards in the order of a build, then the topics
  const ORDER = ['cpu', 'board', 'ram', 'hdd', 'ssd', 'nvme', 'gpu', 'psu', 'case', 'cooler', 'fans', 'monitor', 'keyboard', 'ups', 'backups'];
  const KIND_OF = { hdd: 'storage', ssd: 'storage', nvme: 'storage', backups: 'backup' };
  let all = false, back = null, cur = null;

  function rec() {
    const r = typeof Store !== 'undefined' ? Store.json(KEYS.codex) : null;
    return r && Array.isArray(r.opened) ? r : { opened: [] };
  }
  function unlock(id) {
    if (!id) return false;
    const r = rec();
    if (r.opened.indexOf(id) >= 0) return false;
    r.opened.push(id);
    if (typeof Store !== 'undefined') Store.setJson(KEYS.codex, r);
    return true;
  }
  const isUnlocked = (id) => all || rec().opened.indexOf(id) >= 0;
  const data = () => (typeof CODEX !== 'undefined' && CODEX ? CODEX : {});
  // every card the game knows: CODEX's own and the ones the parts point at, not before their time
  function ids() {
    const set = new Set(Object.keys(data()));
    for (const p of PARTS) if (p.codex) set.add(p.codex);
    const ym = S ? Cal.ym(S.hour) : '2010-09';
    const list = [...set].filter((id) => !data()[id] || !data()[id].from || data()[id].from <= ym);
    return list.sort((a, b) => {
      const ia = ORDER.indexOf(a), ib = ORDER.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b);
    });
  }
  function counts() { const l = ids(); return { opened: l.filter(isUnlocked).length, total: l.length }; }
  // the card's texts in the current language (English where a language is missing)
  function texts(id) {
    const c = data()[id];
    if (!c) return null;
    const t = c[I18N.lang] || c.en || {};
    const en = c.en || {};
    return Object.assign({}, en, t);
  }
  // a part to draw for a card: its art id, else a part of its kind from about this year
  function artOf(id) {
    const c = data()[id];
    if (c && c.art) return c.art;
    const y = PcTab.year();
    const kind = (c && c.part) || KIND_OF[id] || id;
    const mine = PARTS.filter((p) => p.codex === id && !p.machine && p.from <= y);
    const list = mine.length ? mine : PARTS.filter((p) => p.kind === kind && !p.machine && p.from <= y);
    if (!list.length) return kind;
    list.sort((a, b) => b.from - a.from || (a.tier === 'mid' ? -1 : 1));
    return list[0].id;
  }
  function title(id) {
    const t = texts(id);
    if (t && t.title) return t.title;
    const kind = (data()[id] && data()[id].part) || KIND_OF[id] || id;
    return id === 'hdd' ? tr('Hard disk (HDD)') : id === 'ssd' ? tr('Flash drive (SSD)') : id === 'nvme' ? tr('Fast flash drive (NVMe)') : id === 'backups' ? tr('Backups') : PcTab.kindName(kind);
  }

  // ---------- the screen ----------

  function open(id, opts) {
    if (!S) return;
    back = opts && opts.back ? opts.back : null;
    cur = id && ids().indexOf(id) >= 0 ? id : null;
    S.ui.screen = 'codex';
    render();
  }
  function close() {
    const b = back;
    back = null; cur = null;
    if (b) b(); else PcTab.closeScreen();
  }
  function isOpenScreen() { return PcTab.screenOpen() && PcTab.screenEl().classList.contains('pcCodex'); }

  function render() {
    const esc = Glossary.esc;
    const n = counts();
    let body;
    if (cur) body = card(cur);
    else {
      body = '<p class="hint">' + esc(tr('A card opens when you buy or install its part. Cards stay with you in every life.')) + '</p>' +
        '<div class="cxGrid">' + ids().map((id) => {
          const open = isUnlocked(id);
          return '<button type="button" class="cxTile' + (open ? '' : ' locked') + '" data-card="' + esc(id) + '">' +
            '<canvas data-art="' + esc(artOf(id)) + '"></canvas><span>' + esc(open ? title(id) : '?') + '</span></button>';
        }).join('') + '</div>';
    }
    const el = PcTab.screen('pcCodex', '<div class="scrHead"><h2>📘 ' + esc(tr('Hardware Codex')) + '</h2>' +
      '<span class="scrMoney">' + esc(tr('Cards opened: {n} / {m}', { n: n.opened, m: n.total })) + '</span>' +
      '<button type="button" class="x" data-close aria-label="' + esc(tr('Close')) + '">×</button></div>' +
      '<div class="scrBody cxBody">' + body + '</div>');
    el.querySelector('[data-close]').addEventListener('click', () => (cur && !back ? (cur = null, render()) : close()));
    el.querySelectorAll('[data-card]').forEach((b) => b.addEventListener('click', () => { cur = b.dataset.card; render(); }));
    const list = el.querySelector('[data-list]');
    if (list) list.addEventListener('click', () => { cur = null; render(); });
    el.querySelectorAll('canvas[data-art]').forEach((cv) => {
      PcTab.thumb(cv, cv.dataset.art, cv.classList.contains('cxBig') ? 'codex' : 'shop');
      if (cv.closest('.locked')) cv.classList.add('shade');
    });
  }
  function card(id) {
    const esc = Glossary.esc;
    const open = isUnlocked(id);
    const t = texts(id);
    let html = '<button type="button" class="link" data-list>◀ ' + esc(tr('All cards')) + '</button>' +
      '<div class="cxCard paper"><h3>' + esc(open ? title(id) : '?') + '</h3><canvas class="cxBig" data-art="' + esc(artOf(id)) + '"></canvas>';
    if (!open) {
      html += '<p>' + esc(tr('Not opened yet: buy or install this part, and the card opens.')) + '</p>';
    } else if (!t) {
      html += '<p class="hint">' + esc(tr('No card yet: its page is still being written.')) + '</p>';
    } else {
      const sec = (head, txt) => (txt ? '<h4>' + esc(head) + '</h4><p>' + Glossary.html(txt) + '</p>' : '');
      html += (t.what ? '<p class="cxWhat">' + Glossary.html(t.what) + '</p>' : '') +
        (t.analogy ? '<p class="cxAnalogy">💡 ' + Glossary.html(t.analogy) + '</p>' : '') +
        (t.numbers && t.numbers.length ? '<h4>' + esc(tr('The numbers')) + '</h4><ul>' + [].concat(t.numbers).map((x) => '<li>' + Glossary.html(x) + '</li>').join('') + '</ul>' : '') +
        sec(tr('A bit of history'), t.history) + sec(tr('Tip'), t.tip);
      const terms = (data()[id] && data()[id].terms) || [];
      if (terms.length) html += '<p class="cxTerms">📖 ' + terms.map((x) => Glossary.html('[[' + x + ']]')).join(' · ') + '</p>';
    }
    // the part of this year that the card is drawn from, by its real name
    const a = Computer.part(artOf(id));
    if (open && a) html += '<p class="hint small">' + esc(tr('Drawn: {part}', { part: a.name })) + (a.forecast ? ' · ' + esc(tr('forecast')) : '') + '</p>';
    return html + '</div>';
  }
  function showAll(on) { all = on === undefined ? !all : !!on; if (isOpenScreen()) render(); }

  // the Codex fills itself: a part bought, an fx codex (a card, a quiz, a mishap)
  if (typeof Bus !== 'undefined') {
    Bus.on('unlock', (d) => { if (d && d.kind === 'codex') unlock(d.id); });
    Bus.on('purchase', (d) => { const p = d && d.id ? Computer.part(d.id) : null; if (p && p.codex) unlock(p.codex); });
  }
  // Shift+H on this screen: every card (the cheat itself is game.js's and sim/cheats.js's)
  window.addEventListener('keydown', (e) => {
    if (e.shiftKey && e.code === 'KeyH' && !e.repeat && isOpenScreen()) showAll();
  });

  return { open, close, unlock, isUnlocked, counts, showAll, isOpen: isOpenScreen, ids };
})();
