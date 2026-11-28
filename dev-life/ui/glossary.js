'use strict';

// Dev Life — ui/glossary.js: the plain words' helpers (spec/words.md): the term marks [[id]] / [[words|id]] of every
// text turned into underlined spans, the bubble a tap (or a resting mouse) on a term opens, the ✨ of a word not
// opened yet, the new word's bubble that opens by itself once (the *New-word bubbles* setting), and the 📖 Dictionary
// (data/glossary.js) with its search, its groups and the "met / opened" records kept across lives (devLife.dictionary).
// Owner: session 2 · track D (UI kit). Contract: spec/contracts.md › Texts and terms. The integrator wrote
// Glossary.plain / Glossary.html / trh (every screen uses them); the rest is the track's.
//
//   Glossary.html(text) → safe HTML with <span class="term" data-term="id">   trh(key, params) = html(tr(key, params))
//   Glossary.bubble(id, anchorEl) · Glossary.closeBubble()                    the bubble (in #pop)
//   Glossary.open(id?) · Glossary.close() · Glossary.isOpen()                 the 📖 Dictionary (in #pop)
//   Glossary.met(id) · Glossary.opened(id) · Glossary.counts() → { opened, total }
//   Glossary.esc(s)                                                            plain text → HTML (the other ui/ files use it)
// The bubble and the ✨ need nothing from the screens: a watcher finds every .term put into the page.

const Glossary = {
  MARK: /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,

  // the term's name in the current language (its id when the glossary has no entry yet)
  name(id) {
    const g = typeof GLOSSARY !== 'undefined' && GLOSSARY[id];
    const t = g && (g[I18N.lang] || g.en);
    return t && t.name ? t.name : id;
  },
  // a text with its marks as plain words: for a canvas, a tooltip, a title
  plain(text) {
    return String(text).replace(this.MARK, (all, a, b) => (b === undefined ? this.name(a) : a));
  },
  // a text (already through tr()) as safe HTML, its marks as <span class="term" data-term="id">words</span>
  html(text) {
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    let out = '', last = 0, m;
    const re = new RegExp(this.MARK.source, 'g');
    const s = String(text);
    while ((m = re.exec(s))) {
      const id = m[2] === undefined ? m[1] : m[2];
      const words = m[2] === undefined ? this.name(m[1]) : m[1];
      out += esc(s.slice(last, m.index)) + '<span class="term" data-term="' + esc(id) + '">' + esc(words) + '</span>';
      last = re.lastIndex;
    }
    return out + esc(s.slice(last));
  },
  // plain text as HTML (no marks): names, numbers, the player's own words
  esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  },

  // ---------- the entries ----------

  // the Dictionary's groups (spec/words.md › The 📖 Dictionary), in their order
  GROUPS: [
    { id: 'uni', icon: '🎓' }, { id: 'work', icon: '💼' }, { id: 'money', icon: '💰' }, { id: 'code', icon: '💻' },
    { id: 'pc', icon: '🔧' }, { id: 'health', icon: '❤️' }, { id: 'life', icon: '🏠' }
  ],
  groupName(id) {
    return ({ uni: tr('University'), work: tr('Work'), money: tr('Money'), code: tr('Programming'), pc: tr('Computer'),
      health: tr('Health & mind'), life: tr('Life') })[id] || '';
  },
  groupIcon(id) { const g = this.GROUPS.find((x) => x.id === id); return g ? g.icon : '📖'; },
  entry(id) { return typeof GLOSSARY !== 'undefined' ? GLOSSARY[id] || null : null; },
  // the entry's texts in the current language, the English ones filling any gap
  texts(id) {
    const g = this.entry(id);
    if (!g) return null;
    return Object.assign({}, g.en || {}, g[I18N.lang] || {});
  },
  // the game's month 'YYYY-MM': the Dictionary never shows a word before its time (no life: the first day)
  nowYm() { return S ? Cal.ym(S.hour) : START_DATE.y + '-' + (START_DATE.m < 10 ? '0' : '') + START_DATE.m; },
  // the ids the Dictionary shows now, by their names
  visibleIds() {
    if (typeof GLOSSARY === 'undefined') return [];
    const now = this.nowYm();
    return Object.keys(GLOSSARY).filter((id) => !GLOSSARY[id].from || GLOSSARY[id].from <= now)
      .sort((a, b) => this.name(a).localeCompare(this.name(b), I18N.lang));
  },

  // ---------- met and opened: devLife.dictionary { met: { id: hour }, opened: [ids] }, kept across lives ----------

  rec() {
    if (!this._rec) {
      const r = Store.json(KEYS.dictionary, null);
      this._rec = { met: (r && r.met) || {}, opened: (r && Array.isArray(r.opened)) ? r.opened : [] };
    }
    return this._rec;
  },
  saveRec() { Store.setJson(KEYS.dictionary, this.rec()); },
  isMet(id) { return Object.prototype.hasOwnProperty.call(this.rec().met, id); },
  isOpened(id) { return this.rec().opened.indexOf(id) >= 0; },
  // a term seen on a screen: true the very first time
  met(id) {
    if (!this.entry(id) || this.isMet(id)) return false;
    this.rec().met[id] = S ? S.hour : null;
    this.saveRec();
    return true;
  },
  // a term read (its bubble or its Dictionary entry): it stops sparkling
  opened(id) {
    if (!this.entry(id)) return;
    this.met(id);
    if (this.isOpened(id)) return;
    this.rec().opened.push(id);
    this.saveRec();
    document.querySelectorAll('.term.new').forEach((n) => { if (n.dataset.term === id) this.unspark(n); });
  },
  counts() {
    const ids = this.visibleIds();
    return { opened: ids.filter((id) => this.isOpened(id)).length, total: ids.length };
  },

  // ---------- the page watcher: every .term gets its ✨ and is counted as met ----------

  init() {
    if (this.inited || typeof document === 'undefined') return;
    this.inited = true;
    this.pop = document.getElementById('pop');
    // a tap on a term opens its bubble; it never clicks the button it sits in
    document.addEventListener('click', (e) => {
      const t = e.target.closest && e.target.closest('.term');
      if (t && !t.closest('.bubble')) { e.preventDefault(); e.stopPropagation(); this.bubble(t.dataset.term, t); }
    }, true);
    // a tap anywhere else closes the bubble
    document.addEventListener('pointerdown', (e) => {
      if (!this.bubbleEl) return;
      if (e.target.closest && (e.target.closest('.bubble') || e.target.closest('.term'))) return;
      this.closeBubble();
    }, true);
    // a desktop mouse resting on a term (spec/words.md › The bubble: hover after 400 ms)
    const fine = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (fine) {
      document.addEventListener('mouseover', (e) => {
        const t = e.target.closest && e.target.closest('.term');
        clearTimeout(this.hoverT);
        if (t && !t.closest('.bubble')) this.hoverT = setTimeout(() => this.bubble(t.dataset.term, t), BUBBLE_HOVER_MS);
      });
    }
    this.watch = new MutationObserver((list) => {
      for (const m of list) for (const n of m.addedNodes) if (n.nodeType === 1) this.scan(n);
    });
    this.watch.observe(document.body, { childList: true, subtree: true });
    this.scan(document.body);
    I18N.onChange(() => { this.closeBubble(); if (this.dictEl) this.renderDict(); });
  },
  scan(root) {
    const list = root.matches && root.matches('.term') ? [root] : Array.from(root.querySelectorAll ? root.querySelectorAll('.term') : []);
    let auto = null;
    for (const t of list) {
      if (t.dataset.seen || t.closest('.bubble') || t.closest('.dict')) continue;
      t.dataset.seen = '1';
      const id = t.dataset.term;
      if (!this.entry(id)) continue;
      const first = this.met(id);
      if (!this.isOpened(id)) this.spark(t);
      if (first && !auto) auto = t;
    }
    if (auto) this.autoBubble(auto);
  },
  spark(t) {
    t.classList.add('new');
    const s = document.createElement('span');
    s.className = 'newMark';
    s.setAttribute('aria-hidden', 'true');
    s.textContent = '✨';
    t.insertAdjacentElement('afterend', s);
  },
  unspark(t) {
    t.classList.remove('new');
    const s = t.nextElementSibling;
    if (s && s.classList.contains('newMark')) s.remove();
  },
  // a word seen for the first time opens its bubble by itself once: on a card or an open tab, the time stopped, at
  // most one a card (spec/words.md › The bubble › Auto-open)
  autoBubble(t) {
    const host = t.closest('#cards .cardWrap, #sheet, .whySheet');
    if (!host || host.dataset.autoBubble) return;
    if (typeof PauseMenu !== 'undefined' && PauseMenu.setting && !PauseMenu.setting('bubbles')) return;
    if (typeof Game !== 'undefined' && Game.speed > 0) return;
    host.dataset.autoBubble = '1';
    setTimeout(() => { if (t.isConnected && !this.bubbleEl) this.bubble(t.dataset.term, t); }, AUTO_BUBBLE_DELAY_MS);
  },

  // ---------- the bubble ----------

  bubble(id, anchor) {
    this.init();
    this.closeBubble();
    const g = this.entry(id), x = this.texts(id);
    const el = document.createElement('div');
    el.className = 'bubble paper';
    el.setAttribute('role', 'dialog');
    el.innerHTML = g
      ? '<div class="bName"><span class="bIcon">' + this.groupIcon(g.group) + '</span> ' + this.esc(x.name) +
        (x.real ? ' <span class="bReal">(' + this.esc(x.real) + ')</span>' : '') + '</div>' +
        '<p class="bShort">' + this.html(x.short || '') + '</p>' +
        (x.example ? '<p class="bEx">' + this.html(x.example) + '</p>' : '') +
        '<div class="bMore"><button type="button" class="link" data-more>' + trh('More ›') + '</button></div>'
      : '<div class="bName">' + this.esc(anchor ? anchor.textContent : id) + '</div><p class="bShort">' + trh('This word is not in the Dictionary yet.') + '</p>';
    this.pop.appendChild(el);
    this.bubbleEl = el;
    this.place(el, anchor);
    const more = el.querySelector('[data-more]');
    if (more) more.addEventListener('click', () => {
      this.closeBubble();
      if (g.codex && typeof CodexUI !== 'undefined' && typeof CodexUI.open === 'function') CodexUI.open(g.codex);
      else this.open(id);
    });
    if (g) this.opened(id);
  },
  // above or below the term, whichever has room, never off the screen
  place(el, anchor) {
    const vw = window.innerWidth, vh = window.innerHeight, pad = 8;
    const r = anchor && anchor.isConnected ? anchor.getBoundingClientRect() : { left: vw / 2, right: vw / 2, top: vh / 2, bottom: vh / 2 };
    const w = el.offsetWidth, h = el.offsetHeight;
    const left = Math.max(pad, Math.min(vw - w - pad, (r.left + r.right) / 2 - w / 2));
    // on a card the bubble goes above the term when it fits: the choices stay free (spec/words.md › The bubble)
    const onCard = anchor && anchor.closest && anchor.closest('.card');
    const fitsAbove = r.top - 8 - h >= pad, fitsBelow = r.bottom + 8 + h <= vh - pad;
    const below = onCard ? !fitsAbove : fitsBelow || !fitsAbove;
    const top = below ? Math.min(vh - h - pad, r.bottom + 8) : r.top - 8 - h;
    el.style.left = left + 'px';
    el.style.top = Math.max(pad, top) + 'px';
    el.classList.toggle('above', !below);
  },
  closeBubble() {
    clearTimeout(this.hoverT);
    if (this.bubbleEl) { this.bubbleEl.remove(); this.bubbleEl = null; }
  },
  bubbleOpen() { return !!this.bubbleEl; },

  // ---------- the 📖 Dictionary ----------

  open(id) {
    this.init();
    this.closeBubble();
    this.query = '';
    this.group = null;
    if (!this.dictEl) {
      const wrap = document.createElement('div');
      wrap.className = 'popWrap dictWrap';
      wrap.innerHTML = '<div class="popShade"></div><div class="dict paper" role="dialog"></div>';
      wrap.querySelector('.popShade').addEventListener('click', () => this.close());
      this.pop.appendChild(wrap);
      this.dictWrap = wrap;
      this.dictEl = wrap.querySelector('.dict');
      this.dictEl.addEventListener('click', (e) => this.dictClick(e));
    }
    this.select(id || (S && S.ui && S.ui.dict) || null);
  },
  close() {
    if (!this.dictEl) return;
    this.dictWrap.remove();
    this.dictWrap = this.dictEl = null;
    if (S && S.ui) S.ui.dict = null;
  },
  isOpen() { return !!this.dictEl; },
  select(id) {
    this.sel = id;
    if (S && S.ui) S.ui.dict = id;
    if (id) this.opened(id);
    this.renderDict();
    const row = this.dictEl.querySelector('.dEntry.open');
    if (row && row.scrollIntoView) row.scrollIntoView({ block: 'nearest' });
  },
  // a name in any of the three languages (and the English word of the trade) matches the search
  matches(id, q) {
    if (!q) return true;
    const g = this.entry(id);
    const words = ['en', 'ru', 'sv'].map((l) => g[l] ? (g[l].name || '') + ' ' + (g[l].real || '') : '').join(' ').toLowerCase();
    return words.indexOf(q) >= 0;
  },
  renderDict() {
    const el = this.dictEl;
    if (!el) return;
    const c = this.counts();
    const q = (this.query || '').trim().toLowerCase();
    const ids = this.visibleIds().filter((id) => (!this.group || this.entry(id).group === this.group) && this.matches(id, q));
    const chip = (gid, label) => '<button type="button" class="chip" data-group="' + (gid || '') + '" aria-pressed="' + (this.group === gid) + '">' + label + '</button>';
    const head =
      '<div class="popHead"><h2>' + trh('📖 Dictionary') + '</h2>' +
      '<button type="button" class="x" data-close aria-label="' + this.esc(tr('Close')) + '">×</button></div>' +
      '<p class="dCount">' + trh('Words learned: {n} / {total}', { n: c.opened, total: c.total }) + '</p>' +
      '<input type="search" class="dSearch" placeholder="' + this.esc(tr('Search a word')) + '" value="' + this.esc(this.query || '') + '">' +
      '<div class="dGroups">' + chip(null, trh('All')) + this.GROUPS.map((g) => chip(g.id, g.icon + ' ' + this.esc(this.groupName(g.id)))).join('') + '</div>';
    const list = ids.length ? ids.map((id) => this.entryHtml(id)).join('')
      : '<p class="dEmpty">' + (c.total ? trh('No word matches.') : trh('The Dictionary fills up as you meet new words.')) + '</p>';
    const hadFocus = document.activeElement && document.activeElement.classList.contains('dSearch');
    const old = el.querySelector('.dList');
    const scroll = old ? old.scrollTop : 0;
    el.innerHTML = head + '<div class="dList">' + list + '</div>';
    el.querySelector('.dList').scrollTop = scroll;
    const input = el.querySelector('.dSearch');
    input.addEventListener('input', () => { this.query = input.value; this.renderDict(); });
    if (hadFocus) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
  },
  entryHtml(id) {
    const g = this.entry(id), x = this.texts(id);
    const open = id === this.sel;
    const cls = 'dEntry' + (open ? ' open' : '') + (this.isMet(id) ? '' : ' unmet');
    const mark = this.isMet(id) && !this.isOpened(id) ? ' <span class="newMark">✨</span>' : '';
    let out = '<div class="' + cls + '">' +
      '<button type="button" class="dName" data-pick="' + this.esc(id) + '"><span class="dIcon">' + this.groupIcon(g.group) + '</span>' +
      '<span class="dWords"><b>' + this.esc(x.name) + '</b>' + (x.real ? ' <span class="bReal">(' + this.esc(x.real) + ')</span>' : '') + mark +
      '<span class="dShort">' + this.esc(this.plain(x.short || '')) + '</span></span></button>';
    if (open) {
      const visible = this.visibleIds();
      const related = (g.related || []).filter((r) => this.entry(r) && visible.indexOf(r) >= 0);
      const met = this.rec().met[id];
      out += '<div class="dBody">' +
        '<p>' + this.html(x.long || x.short || '') + '</p>' +
        (x.example ? '<p class="bEx">' + this.html(x.example) + '</p>' : '') +
        (related.length ? '<p class="dRel">' + trh('See also:') + ' ' + related.map((r) =>
          '<button type="button" class="chip" data-pick="' + this.esc(r) + '">' + this.esc(this.name(r)) + '</button>').join(' ') + '</p>' : '') +
        (g.codex && typeof CodexUI !== 'undefined' && typeof CodexUI.open === 'function'
          ? '<p><button type="button" class="link" data-codex="' + this.esc(g.codex) + '">' + trh('Open its Hardware Codex card') + '</button></p>' : '') +
        (met ? '<p class="dMet">' + trh('You met it on {date}.', { date: fmtDateLong(met) }) + '</p>' : '') +
        '</div>';
    }
    return out + '</div>';
  },
  dictClick(e) {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-close')) { this.close(); return; }
    if (b.dataset.group !== undefined) { this.group = b.dataset.group || null; this.renderDict(); return; }
    if (b.dataset.codex) { this.close(); CodexUI.open(b.dataset.codex); return; }
    if (b.dataset.pick) this.select(this.sel === b.dataset.pick && b.classList.contains('dName') ? null : b.dataset.pick);
  }
};

// tr() then the marks: the HTML of a text the player reads
function trh(s, params) { return Glossary.html(tr(s, params)); }

if (typeof document !== 'undefined' && document.body) Glossary.init();
