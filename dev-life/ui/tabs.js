'use strict';

// Dev Life — ui/tabs.js: the tab host (spec/screens.md › The tabs): the tab bar at the bottom, and the open tab as a
// side panel beside the running scene on a desktop, a sheet over the scene on a phone (the clock keeps running unless
// the player pauses). Every ui/tabs/*.js and ui/routine.js registers its tab here when its script loads. Owner:
// session 2 · track D (UI kit). Contract: spec/contracts.md › UI › Tabs.
//
//   Tabs.register({ id, icon, title, order, visible: () => bool, render(el), refresh(el) })
//   Tabs.open(id) · Tabs.close() · Tabs.toggle(id) · Tabs.current → id | null   (S.ui.tab follows)
//   Tabs.next(+1 | -1)   Tab / Shift+Tab (ui/hud.js) · Tabs.update()   the bar again when a tab shows or hides
//   Tabs.rerender()      the open tab drawn again (a new life, a loaded life)
// A tab's render(el) builds it (texts through trh); refresh(el) runs every TAB_REFRESH_MS while it is open.

const Tabs = {
  defs: [],
  current: null,
  inited: false,

  register(def) {
    const d = Object.assign({ order: 100, visible: () => true, render() {}, refresh: null }, def);
    this.defs = this.defs.filter((x) => x.id !== d.id).concat([d]).sort((a, b) => a.order - b.order);
    if (this.inited) this.renderBar();
  },
  def(id) { return this.defs.find((d) => d.id === id) || null; },
  // the tabs shown now, in their order
  list() {
    return this.defs.filter((d) => { try { return !!S && d.visible(); } catch (e) { return false; } });
  },

  init() {
    if (this.inited) return;
    this.inited = true;
    this.bar = document.getElementById('tabbar');
    this.sheet = document.getElementById('sheet');
    this.sheet.innerHTML = '<div class="sheetHead"><h2></h2><button type="button" class="x" data-close>×</button></div><div class="sheetBody"></div>';
    this.body = this.sheet.querySelector('.sheetBody');
    this.sheet.querySelector('[data-close]').addEventListener('click', () => this.close());
    this.bar.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-tab]');
      if (b) this.toggle(b.dataset.tab);
    });
    I18N.onChange(() => { this.renderBar(); this.rerender(); });
    this.renderBar();
    setInterval(() => this.tick(), TAB_REFRESH_MS);
  },
  renderBar() {
    if (!this.bar) return;
    const list = this.list();
    this.barKey = list.map((d) => d.id).join(',');
    // eight tabs (🎓 and 💼 both: the evening study, a part-time master's) are icons only on an upright phone (styles.css › .tabs.many)
    this.bar.innerHTML = '<div class="tabs' + (list.length > 7 ? ' many' : '') + '">' + list.map((d) =>
      '<button type="button" class="tabBtn" data-tab="' + d.id + '" aria-pressed="' + (this.current === d.id) + '" title="' + Glossary.esc(tr(d.title)) + '">' +
      '<span class="tIcon">' + d.icon + '</span><span class="tTitle">' + Glossary.esc(tr(d.title)) + '</span></button>').join('') + '</div>';
  },
  // the bar follows the life (🎓 gives way to 💼 at graduation)
  update() {
    if (!this.inited) return;
    const key = this.list().map((d) => d.id).join(',');
    if (key !== this.barKey) {
      this.renderBar();
      if (this.current && key.split(',').indexOf(this.current) < 0) this.close();
    }
  },

  open(id) {
    this.init();
    const d = this.def(id);
    if (!d || this.list().indexOf(d) < 0) return false;
    if (typeof Glossary !== 'undefined') Glossary.closeBubble();
    this.current = id;
    if (S && S.ui) S.ui.tab = id;
    this.sheet.hidden = false;
    this.sheet.dataset.tab = id;
    document.body.classList.add('tabOpen');
    this.rerender();
    this.body.scrollTop = 0;
    this.bar.querySelectorAll('.tabBtn').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === id)));
    return true;
  },
  close() {
    if (!this.inited) return;
    this.current = null;
    if (S && S.ui) S.ui.tab = null;
    this.sheet.hidden = true;
    document.body.classList.remove('tabOpen');
    this.body.innerHTML = '';
    this.bar.querySelectorAll('.tabBtn').forEach((b) => b.setAttribute('aria-pressed', 'false'));
  },
  toggle(id) { if (this.current === id) this.close(); else this.open(id); },
  // Tab / Shift+Tab: the next tab of the bar, round
  next(dir) {
    const list = this.list();
    if (!list.length) return;
    const i = list.findIndex((d) => d.id === this.current);
    const j = i < 0 ? (dir > 0 ? 0 : list.length - 1) : (i + dir + list.length) % list.length;
    this.open(list[j].id);
  },
  rerender() {
    const d = this.current && this.def(this.current);
    if (!d) return;
    this.sheet.querySelector('.sheetHead h2').innerHTML = d.icon + ' ' + Glossary.esc(tr(d.title));
    this.body.dataset.tab = d.id;
    try { d.render(this.body); } catch (e) { console.error('Tabs: ' + d.id + ' failed to render', e); }
  },
  tick() {
    const d = this.current && this.def(this.current);
    if (!d || !d.refresh || !S) return;
    try { d.refresh(this.body); } catch (e) { console.error('Tabs: ' + d.id + ' failed to refresh', e); }
  }
};
