'use strict';

// Dev Life — ui/glossary.js: the plain words' helpers (spec/words.md): the term marks [[id]] / [[words|id]] of every
// text turned into underlined spans that open a bubble, the bubble itself, the ✨ of a new word and the 📖 Dictionary
// (data/glossary.js). Owner: session 2 · track D (UI kit). Contract: spec/contracts.md › Texts and terms.
// The integrator wrote Glossary.plain and Glossary.html (the contract every screen uses from session 1 on); the
// track builds the bubble, the Dictionary and the "met / opened" records (devLife.dictionary) on top.
//
// STUB (session 1) for the rest — the API it will offer:
//   Glossary.bubble(id, anchorEl) · Glossary.open(id?) (the Dictionary) · Glossary.met(id) · Glossary.name(id)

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
  }
};

// tr() then the marks: the HTML of a text the player reads
function trh(s, params) { return Glossary.html(tr(s, params)); }
