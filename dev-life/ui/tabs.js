'use strict';

// Dev Life — ui/tabs.js: the tab host: the bottom tab bar, a tab as a side panel on a desktop and a full sheet on a
// phone; every ui/tabs/*.js and ui/routine.js registers here. Owner: session 2 · track D (UI kit). Contract:
// spec/contracts.md › UI › Tabs.
//
// STUB (session 1): the API it will offer —
//   Tabs.register({ id, icon, title, order, visible: () => bool, render(el), refresh(el) })
//   Tabs.open(id) · Tabs.close() · Tabs.current → id | null   (S.ui.tab follows)

const Tabs = {};
