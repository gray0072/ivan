'use strict';

// Dev Life — ui/assembly.js: the assembly mini-game (spec/computer.md › The assembly), a full screen in #screen over
// a canvas drawn by render/assembly.js. The parts of the boxes waiting for one computer (a new PC, or the main one
// for an upgrade) go in by drag and drop, in steps: the CPU into its socket (the golden triangle on the socket's
// mark — tap it to turn it; a wrong turn does not snap), a pea of thermal paste (hold the tube), the cooler and its
// fan's plug, the memory sticks (A2 and B2 glow when the manual was read), the board into the case, the drives and
// the SATA cable, the power supply and its cables, the graphics card and its power, the case fans, the front
// panel's pins (an inset diagram), the side panel. A part that does not fit does not snap, and the line under the
// picture says why (Computer.fits); nothing is ever damaged. Power on → POST: the board's debug lights (CPU, DRAM,
// VGA, BOOT) and beeps from Computer.check and the wiring, with the step to go back to; on success the boxes are
// installed (Computer.install) — a part never placed is sold back — then the BIOS (temperature, XMP, the memory's
// channels with "Move them", the boot drive), the system's install as a short progress bar (faster on a flash
// drive), and the end: the bars before and after, Hardware XP and Mood (Events.apply), the Codex cards opened, and
// "Built a PC with no hint" (fx achieve) when no 💡 was opened. Hints by difficulty: Easy shows them always, Medium
// on the 💡 button, Hard only after a failed boot. Pointer events (mouse and touch) with a magnet, large tray
// cells; the game pauses while the screen is open. The progress is kept in S.ui.asm, so a reload comes back to the
// same step. Owner: session 4 · track C (PC building). Contract: spec/contracts.md › UI (#screen), Drawing.
//
//   AssemblyUI.open(boxId?)   the bench for that box (and the other boxes for the same computer); no id: the saved
//                             progress, else the first box waiting
//   AssemblyUI.close() · isOpen() · state() → S.ui.asm · items() → the tray's ids · accepts(itemId) → zone ids
//   AssemblyUI.where(id) → { x, y } in page px (a tray item or a zone; the scripted test drags between them)
//   AssemblyUI.next() · prev() · powerOn() · hint()
// The achievements are data/goals.js's 'no-hint-build' and 'young-pc' (a first PC built with a young one after the
// card that sets S.flags.youngPcAsked: the flag youngPc, the chapter 7 goal); the XP, Mood and the paste's timing are
// constants.js › pc; a part that fits plays Sounds.play('snap'). CONTRACT: XMP is shown in the BIOS but the sim does
// not model it (Computer.perf takes the stick's own speed).

const AssemblyUI = (() => {
  const ORDER = ['cpu', 'paste', 'cooler', 'ram', 'board', 'drives', 'psu', 'gpu', 'fans', 'front', 'close'];
  const STEP_OF = { cpu: 'cpu', board: 'board', ram: 'ram', storage: 'drives', gpu: 'gpu', psu: 'psu', case: 'board', cooler: 'cooler', fans: 'fans' };
  const CODEX_OF = { cpu: 'cpu', paste: 'cooler', cooler: 'cooler', ram: 'ram', board: 'board', drives: 'ssd', psu: 'psu', gpu: 'gpu', fans: 'case', front: 'case', close: 'case' };
  // the reasons a part does not even go in (the others snap and show at the first boot)
  const PHYSICAL = ['This CPU needs socket {need}; the board has {have}', '{need} memory: the board takes {have}', 'Desktop memory does not fit a laptop',
    'Laptop memory (SO-DIMM) does not fit a desktop board', 'This memory is soldered to another board', 'The graphics card is {need} mm long; the case fits {have} mm',
    'The board ({need}) does not fit this case ({have})', 'The cooler has no bracket for socket {need}', 'The cooler is {need} mm tall; the case fits {have} mm',
    'The radiator ({need} mm) does not fit this case (up to {have} mm)', 'No radiator place in this case', 'This drive does not fit here', 'This drive does not fit a laptop',
    'This part does not fit a desktop', 'This part does not fit a laptop', 'Soldered to the board: this part cannot be changed', 'This part cannot be changed in this machine'];
  const JEDEC = { ddr2: 667, ddr3: 1333, ddr4: 2133, ddr5: 4800, ddr6: 8800 };
  const LIGHTS = ['CPU', 'DRAM', 'VGA', 'BOOT'];

  let A = null;                 // S.ui.asm
  let el = null, cv = null, ctx = null, raf = 0, last = 0, drag = null, msg = null, msgT = 0, nextT = 0, prevSpeed = 0, osT = 0;

  // ---------- the parts on the bench ----------

  const part = (id) => Computer.part(id);
  const ids = (v) => [].concat(v === undefined || v === null ? [] : v);
  const entries = (kind) => A.parts.filter((e) => e.kind === kind);
  const zoneOf = (e) => A.placed[e.k] || null;
  const placedIn = (zone) => A.parts.find((e) => A.placed[e.k] === zone) || null;
  const isIn = (e) => { if (e.kind === 'case') return true; const z = zoneOf(e); return !!z && !(e.kind === 'board' && z === 'bench' && caseEntry()); };
  const unplaced = (kind) => entries(kind).filter((e) => !isIn(e));
  const boardEntry = () => entries('board')[0] || null;
  const caseEntry = () => entries('case')[0] || null;
  const machine = () => (A.target !== 'new' ? S.computer.machines.find((m) => m.id === A.target) || null : null);

  function fresh(boxId) {
    const all = (S.computer.boxes || []).filter((b) => !b.machine);
    const box = all.find((b) => b.id === boxId) || all[0];
    if (!box) return null;
    let target = box.for && box.for !== 'new' && S.computer.machines.some((m) => m.id === box.for) ? box.for : 'new';
    const boxes = all.filter((b) => {
      const t = b.for && b.for !== 'new' && S.computer.machines.some((m) => m.id === b.for) ? b.for : 'new';
      return t === target;
    });
    const a = { v: 1, boxes: boxes.map((b) => b.id), target, parts: [], placed: {}, out: [], step: 0, steps: [], rot: 0, paste: 0, pasteHold: 0,
      plugs: { fan: false, atx24: false, cpu8: false, sata: false, sataData: false, pcie: false, pwr: false, led: false },
      closed: false, manual: false, hints: 0, hinted: {}, fails: 0, phase: 'build', post: null, bios: { xmp: false, boot: null }, os: null, osP: 0,
      laptop: false, newBuild: target === 'new', result: null };
    A = a;
    let n = 0;
    const add = (id, src) => { const p = part(id); if (!p) return null; const e = { k: 'p' + (n++), id, kind: p.kind, src }; a.parts.push(e); return e; };
    for (const b of boxes) for (const id of b.parts) add(id, 'box');
    const m = machine();
    const has = (kind) => a.parts.some((e) => e.src === 'box' && e.kind === kind);
    if (m) {
      const board = part(m.parts.board);
      a.laptop = !!(board && board.form === 'laptop');
      for (const slot of Computer.SLOTS) {
        if (slot === 'screen') continue;
        for (const id of ids(m.parts[slot])) add(id, 'pc');
      }
      Object.keys(a.plugs).forEach((k) => { a.plugs[k] = true; });
      a.paste = 0.5;
      // the machine's parts the new ones replace come out (they go to the spare parts when installed)
      const takeOut = (e) => { a.out.push({ id: e.id, kind: e.kind }); a.parts = a.parts.filter((x) => x !== e); };
      // a broken part of a kind the box brings is out already: the new one takes its place (Computer.install bins it)
      const dead = Computer.broken(m);
      a.parts.filter((e) => e.src === 'pc' && has(e.kind) && dead.indexOf(e.id) >= 0).forEach(takeOut);
      for (const kind of ['cpu', 'board', 'gpu', 'psu', 'case', 'cooler']) if (has(kind)) a.parts.filter((e) => e.src === 'pc' && e.kind === kind).forEach(takeOut);
      if (has('ram')) {
        const slots = board ? board.ramSlots : 2;
        const old = a.parts.filter((e) => e.src === 'pc' && e.kind === 'ram');
        const fresh2 = a.parts.filter((e) => e.src === 'box' && e.kind === 'ram');
        if (old.length + fresh2.length > slots) old.forEach(takeOut);
      }
      if (has('storage') && a.laptop) {
        const bays = board && board.bays ? board.bays : {};
        for (const form of Object.keys(bays)) {
          const old = a.parts.filter((e) => e.src === 'pc' && e.kind === 'storage' && part(e.id).form === form);
          const add2 = a.parts.filter((e) => e.src === 'box' && e.kind === 'storage' && part(e.id).form === form);
          if (add2.length && old.length + add2.length > bays[form]) old.forEach(takeOut);
        }
      }
      // place what stays in the machine
      for (const e of a.parts.filter((x) => x.src === 'pc')) autoPlace(e);
      // what has to come out of its place for the new parts to go in
      if (has('cpu')) { a.parts.filter((e) => e.src === 'pc' && e.kind === 'cooler').forEach((e) => { delete a.placed[e.k]; }); a.paste = 0; a.plugs.fan = false; }
      if (has('cooler')) { a.paste = 0; a.plugs.fan = false; }
      if (has('board')) {
        for (const e of a.parts.filter((x) => x.src === 'pc' && ['cpu', 'cooler', 'ram', 'gpu'].indexOf(x.kind) >= 0)) delete a.placed[e.k];
        for (const e of a.parts.filter((x) => x.src === 'pc' && x.kind === 'storage' && part(x.id).form === 'm2')) delete a.placed[e.k];
        a.paste = 0;
        ['fan', 'atx24', 'cpu8', 'pcie', 'sataData', 'pwr', 'led'].forEach((k) => { a.plugs[k] = false; });
      }
      if (has('case')) {
        for (const e of a.parts.filter((x) => x.src === 'pc' && ['psu', 'gpu', 'fans'].indexOf(x.kind) >= 0)) delete a.placed[e.k];
        for (const e of a.parts.filter((x) => x.src === 'pc' && x.kind === 'storage' && part(x.id).form !== 'm2')) delete a.placed[e.k];
        const b = boardEntry();
        if (b) a.placed[b.k] = 'bench';
        ['atx24', 'cpu8', 'pcie', 'sata', 'sataData', 'pwr', 'led'].forEach((k) => { a.plugs[k] = false; });
      }
      if (has('psu')) ['atx24', 'cpu8', 'pcie', 'sata'].forEach((k) => { a.plugs[k] = false; });
      if (has('gpu')) a.plugs.pcie = false;
      if (a.parts.some((e) => e.src === 'box' && e.kind === 'storage' && ['2.5', '3.5'].indexOf(part(e.id).form) >= 0) && !a.laptop) { a.plugs.sata = false; a.plugs.sataData = false; }
    } else {
      const b = boardEntry();
      if (b) a.placed[b.k] = 'bench';
    }
    // a boxed CPU with no cooler bought: its own stock cooler from the box
    const cpu = a.parts.find((e) => e.kind === 'cpu' && !a.placed[e.k]);
    if (cpu && part(cpu.id).box && !a.parts.some((e) => e.kind === 'cooler') && !a.laptop) a.parts.push({ k: 'p' + (n++), id: 'stock-cooler', kind: 'cooler', src: 'virtual' });
    a.rot = 1 + (Rng.hash('asm', a.boxes.join(',')) % 3);
    a.steps = ORDER.filter((s) => needs(s));
    a.bios.boot = null;
    return a;
  }
  // where a part of the machine sits already
  function autoPlace(e) {
    const p = part(e.id);
    const free = (list) => list.find((z) => !placedIn(z)) || null;
    const b = part((boardEntry() || {}).id);
    const slots = A.laptop ? 2 : Math.max(2, Math.min(4, (b && b.ramSlots) || 4));
    switch (e.kind) {
      case 'cpu': A.placed[e.k] = 'socket'; break;
      case 'cooler': A.placed[e.k] = 'cooler'; break;
      case 'board': A.placed[e.k] = A.laptop ? 'bench' : 'board'; break;
      case 'ram': { const order = slots === 4 ? ['ram1', 'ram3', 'ram0', 'ram2'] : ['ram0', 'ram1']; const z = free(order); if (z) A.placed[e.k] = z; break; }
      case 'storage': {
        if (p.form === 'm2') { const z = free(['m2_0', 'm2_1']); A.placed[e.k] = z || 'fixed'; }
        else if (p.form === 'blade' || p.form === 'soldered') A.placed[e.k] = 'fixed';
        else { const z = free(['bay0', 'bay1', 'bay2', 'bay3']); A.placed[e.k] = z || 'fixed'; }
        break;
      }
      case 'gpu': A.placed[e.k] = p.machine ? 'fixed' : 'pcie0'; break;
      case 'psu': A.placed[e.k] = 'psu'; break;
      case 'fans': { const z = free(['cfan0', 'cfan1', 'cfan2']); A.placed[e.k] = z || 'fixed'; break; }
      case 'case': A.placed[e.k] = 'frame'; break;
      default: A.placed[e.k] = 'fixed';
    }
  }
  function sataDrives() { return A.parts.filter((e) => e.kind === 'storage' && ['2.5', '3.5'].indexOf(part(e.id).form) >= 0); }
  // does a step have work at the start
  function needs(s) {
    const un = (k) => unplaced(k).length > 0;
    if (A.laptop) return s === 'ram' ? un('ram') : s === 'drives' ? un('storage') : s === 'close';
    switch (s) {
      case 'cpu': return un('cpu');
      case 'paste': return un('cpu') || un('cooler');
      case 'cooler': return entries('cooler').length > 0 && (un('cooler') || !A.plugs.fan);
      case 'ram': return un('ram');
      case 'board': return !!boardEntry() && !!caseEntry() && A.placed[boardEntry().k] !== 'board';
      case 'drives': return un('storage') || (sataDrives().length > 0 && !A.plugs.sataData);
      case 'psu': return un('psu') || !A.plugs.atx24 || !A.plugs.cpu8 || (sataDrives().length > 0 && !A.plugs.sata);
      case 'gpu': return un('gpu') || (entries('gpu').some((e) => (part(e.id).power || []).length) && !A.plugs.pcie);
      case 'fans': return un('fans');
      case 'front': return !A.plugs.pwr || !A.plugs.led;
      case 'close': return true;
      default: return false;
    }
  }
  const stepId = () => A.steps[A.step] || 'close';

  // ---------- the tray and where things go ----------

  function label(e) {
    const f = { cpu: () => tr('Processor'), board: () => tr('Motherboard'), ram: () => tr('Memory'), storage: () => tr('Drive'), gpu: () => tr('Graphics card'),
      psu: () => tr('Power supply'), cooler: () => tr('Cooler'), fans: () => tr('Fan'), case: () => tr('Case') }[e.kind];
    return f ? f() : e.id;
  }
  function plugLabel(id) {
    return ({ 'plug:fan': 'CPU_FAN', 'plug:atx24': tr('24-pin'), 'plug:cpu8': tr('8-pin CPU'), 'plug:sata': tr('SATA power'), 'plug:sataData': tr('SATA data'),
      'plug:pcie': tr('PCIe power'), 'plug:pwr': 'POWER SW', 'plug:led': 'POWER LED' })[id] || id;
  }
  // what the current step's tray holds
  function trayFor(s) {
    const items = [];
    const partItem = (e) => items.push({ id: 'part:' + e.k, part: e.id, kind: e.kind, label: label(e), rot: e.kind === 'cpu' ? A.rot : 0 });
    const plug = (id) => items.push({ id, part: null, kind: 'plug', label: plugLabel(id) });
    const cpuIn = entries('cpu').some((e) => zoneOf(e) === 'socket');
    const coolerIn = entries('cooler').some((e) => zoneOf(e) === 'cooler');
    switch (s) {
      case 'cpu': unplaced('cpu').forEach(partItem); break;
      case 'paste': if (cpuIn && !coolerIn && A.paste <= 0) items.push({ id: 'tube', part: null, kind: 'tube', label: tr('Thermal paste') }); break;
      case 'cooler': unplaced('cooler').forEach(partItem); if (coolerIn && !A.plugs.fan) plug('plug:fan'); break;
      case 'ram': unplaced('ram').forEach(partItem); break;
      case 'board': unplaced('board').forEach(partItem); break;
      case 'drives':
        unplaced('storage').filter((e) => ['blade', 'soldered'].indexOf(part(e.id).form) < 0).forEach(partItem);
        if (!A.laptop && sataDrives().some((e) => /^bay/.test(zoneOf(e) || '')) && !A.plugs.sataData) plug('plug:sataData');
        break;
      case 'psu': {
        unplaced('psu').forEach(partItem);
        if (entries('psu').some((e) => zoneOf(e) === 'psu')) {
          if (!A.plugs.atx24) plug('plug:atx24');
          if (!A.plugs.cpu8) plug('plug:cpu8');
          if (!A.plugs.sata && sataDrives().some((e) => /^bay/.test(zoneOf(e) || ''))) plug('plug:sata');
        }
        break;
      }
      case 'gpu': {
        unplaced('gpu').forEach(partItem);
        const g = entries('gpu').find((e) => zoneOf(e) === 'pcie0');
        if (g && (part(g.id).power || []).length && !A.plugs.pcie && entries('psu').some((e) => zoneOf(e) === 'psu')) plug('plug:pcie');
        break;
      }
      case 'fans': unplaced('fans').forEach(partItem); break;
      case 'front': if (!A.plugs.pwr) plug('plug:pwr'); if (!A.plugs.led) plug('plug:led'); break;
      case 'close': if (!A.closed) items.push({ id: 'panel', part: null, kind: 'panel', label: A.laptop ? tr('Bottom cover') : tr('Side panel') }); break;
      default: break;
    }
    return items;
  }
  const zones = () => (AssemblyView.last ? AssemblyView.last.zones : {});
  const exists = (z) => !!zones()[z];
  const freeZ = (list) => list.filter((z) => exists(z) && !placedIn(z));
  // the zones an item may go to
  function accepts(itemId) {
    if (!A) return [];
    if (itemId === 'tube') return entries('cpu').some((e) => zoneOf(e) === 'socket') ? ['socket'] : [];
    if (itemId === 'panel') return exists('panel') ? ['panel'] : [];
    if (itemId.indexOf('plug:') === 0) {
      const k = itemId.slice(5);
      if (k === 'pwr' || k === 'led') return ['fp_pwr', 'fp_pled', 'fp_rst', 'fp_hdd'].filter(exists);
      if (k === 'sata') return sataDrives().map((e) => zoneOf(e)).filter((z) => z && /^bay/.test(z) && exists(z));
      const z = { fan: 'fan', atx24: 'atx24', cpu8: 'cpu8', sataData: 'sata', pcie: 'gpup' }[k];
      return z && exists(z) ? [z] : [];
    }
    const e = A.parts.find((x) => 'part:' + x.k === itemId);
    if (!e) return [];
    const p = part(e.id) || {};
    switch (e.kind) {
      case 'cpu': return freeZ(['socket']);
      case 'cooler': return entries('cpu').some((c) => zoneOf(c) === 'socket') && !entries('cooler').some((c) => zoneOf(c) === 'cooler' && c !== e) && exists('socket') ? ['socket'] : [];
      case 'ram': return freeZ(['ram0', 'ram1', 'ram2', 'ram3']);
      case 'board': return exists('board') ? ['board'] : [];
      case 'storage': return p.form === 'm2' ? freeZ(['m2_0', 'm2_1']) : freeZ(['bay0', 'bay1', 'bay2', 'bay3']);
      case 'psu': return freeZ(['psu']);
      case 'gpu': return freeZ(['pcie0']);
      case 'fans': return freeZ(['cfan0', 'cfan1', 'cfan2']);
      default: return [];
    }
  }
  // the build as it stands: what is placed, the case as the frame (+ the machine's model for a laptop's rules)
  function slotMap(skipKey) {
    const map = { cpu: null, board: null, ram: [], storage: [], gpu: null, psu: null, case: null, cooler: null, fans: [] };
    for (const e of A.parts) {
      if (e.src === 'virtual' || e.k === skipKey) continue;
      if (e.kind !== 'case' && !zoneOf(e)) continue;
      if (['ram', 'storage', 'fans'].indexOf(e.kind) >= 0) map[e.kind].push(e.id); else map[e.kind] = e.id;
    }
    const m = machine();
    if (m) {
      map.screen = m.parts.screen || null;
      // a broken part left in the machine still does not work (the first boot says so); the box's parts are new
      const wear = {};
      for (const id of Computer.broken(m)) if (!A.parts.some((e) => e.src === 'box' && e.id === id)) wear[id] = 1;
      return { id: m.id, model: m.model, kind: m.kind, parts: map, wear };
    }
    return map;
  }
  // a part that does not go in: the reason, else null
  function refuse(e) {
    if (e.src === 'virtual') return null;
    const r = Computer.fits(slotMap(e.k), e.id, e.kind === 'ram' ? { count: 1 } : {});
    const bad = r.issues.find((i) => i.ok === 'no' && PHYSICAL.indexOf(i.why) >= 0);
    return bad ? tr(bad.why, Why.params(bad.params)) : null;
  }

  // ---------- the view for render/assembly.js ----------

  function viewOf(t) {
    const b = boardEntry(), k = caseEntry();
    const boardIn = !!b && A.placed[b.k] === 'board';
    const s = stepId();
    // the bench while the board lies on the table; the case from the board's step on (or with the board in it)
    const late = ORDER.indexOf(s) >= ORDER.indexOf('board');
    const view = A.laptop ? 'laptop' : k && (boardIn || !b || late) ? 'case' : 'bench';
    const tray = A.phase === 'build' ? trayFor(s) : [];
    const v = {
      view, board: b ? b.id : null, boardIn, kase: k ? k.id : null, step: s,
      placed: A.parts.filter((e) => zoneOf(e)).map((e) => ({ k: e.k, id: e.id, kind: e.kind, zone: zoneOf(e) })),
      paste: drag && drag.id === 'tube' ? Math.min(1, A.pasteHold / PC_PASTE_FULL_S) : A.paste,
      plugs: A.plugs, closed: A.closed, tray, drag: drag && drag.moved ? drag : null,
      glow: hintOn() && A.phase === 'build' ? glowZones(s, tray) : [],
      targets: drag && drag.moved ? accepts(drag.id) : [],
      zoom: s === 'front' && A.phase === 'build' ? 'front' : null,
      power: A.phase === 'bios' || A.phase === 'os' || A.phase === 'done' ? 0.6 + 0.4 * Math.sin(t * 2) : 0,
      labels: { tray: A.phase === 'build' ? tr('Parts for this step') : '', trayEmpty: A.phase === 'build' ? tr('Nothing more here: next step') : '', bay: tr('Drive bay'),
        empty: tr('No motherboard in the box'), front: tr('The front panel pins on the board'), ram: ramNames() }
    };
    if (drag && drag.moved) {
      const it = tray.find((x) => x.id === drag.id);
      if (it) Object.assign(v.drag, { part: it.part, kind: it.kind, rot: it.rot });
      else { const e = A.parts.find((x) => 'part:' + x.k === drag.id); if (e) Object.assign(v.drag, { part: e.id, kind: e.kind, rot: 0 }); }
    }
    return v;
  }
  function ramNames() {
    const b = part((boardEntry() || {}).id);
    const n = A.laptop ? 2 : Math.max(2, Math.min(4, (b && b.ramSlots) || 4));
    return n === 4 ? ['A1', 'A2', 'B1', 'B2'] : ['A1', 'B1'];
  }
  function glowZones(s, tray) {
    if (s === 'ram' && (A.manual || hintOn())) {
      const n = ramNames().length;
      const want = n === 4 ? ['ram1', 'ram3'] : ['ram0', 'ram1'];
      if (unplaced('ram').length) return want.filter((z) => !placedIn(z)).length ? want.filter((z) => !placedIn(z)) : accepts(tray[0] ? tray[0].id : '');
    }
    if (s === 'front') return ['fp_pwr', 'fp_pled'];
    const out = [];
    for (const it of tray.slice(0, 1)) out.push(...accepts(it.id).slice(0, 1));
    return out;
  }
  function hintOn() {
    if (!A) return false;
    if (S.difficulty === 'easy') return true;
    return !!A.hinted[stepId()];
  }
  function hintAllowed() { return S.difficulty !== 'hard' || A.fails > 0; }

  // ---------- the texts ----------

  function instruction(s) {
    const T = PcTab.term;
    switch (s) {
      case 'cpu': return trh('Put the {cpu} into its {socket}. Its golden triangle goes on the mark; tap it to turn it.', { cpu: T('cpu', tr('processor (CPU)')), socket: T('socket', tr('socket')) });
      case 'paste': return trh('Put a pea-sized dot of {paste} on the processor: hold the tube over it.', { paste: T('thermal-paste', tr('thermal paste')) });
      case 'cooler': return trh('Put the {cooler} on top, then plug its fan into CPU_FAN.', { cooler: T('cooler', tr('cooler')) });
      case 'ram': return trh('Push the {ram} sticks into the slots.', { ram: T('ram', tr('memory (RAM)')) }) +
        (unplaced('ram').length + entries('ram').filter(isIn).length === 2 && ramNames().length === 4 ? ' ' + trh('Two sticks go to A2 and B2: then they work together ({dual}).', { dual: T('dual-channel', tr('dual channel')) }) : '');
      case 'board': return trh('Put the {board} into the case, on its golden stand-offs.', { board: T(['motherboard', 'board'], tr('motherboard')) });
      case 'drives': return A.laptop ? trh('Put the new drive into the drive bay.') : trh('Put the drives in: an M.2 drive into its slot, a SATA drive into a bay with its data cable.');
      case 'psu': return trh('Put the {psu} in, then its cables: the 24-pin to the board, the 8-pin CPU power at the top.', { psu: T('psu', tr('power supply (PSU)')) });
      case 'gpu': return trh('Push the {gpu} into the long PCIe slot, then plug in its power.', { gpu: T('gpu', tr('graphics card (GPU)')) });
      case 'fans': return trh('Put the case fans in: air comes in at the front and goes out at the back.');
      case 'front': return trh('Connect the front panel\'s wires to the pins: the fiddly step everyone gets wrong.');
      case 'close': return A.laptop ? trh('Close the bottom cover and press the power button.') : trh('Put the side panel on and press the power button.');
      default: return '';
    }
  }
  function hintText(s) {
    const f = {
      cpu: () => tr('Tap the processor until its golden triangle is at the bottom left, like the mark on the socket. Then drag it in.'),
      paste: () => tr('Hold the tube over the processor for about half a second: a pea-sized dot. Too much or too little makes it hotter.'),
      cooler: () => tr('The cooler sits on the paste. Its fan cable goes to the small CPU_FAN pins just above the socket.'),
      ram: () => tr('With two sticks use A2 and B2, the second and the fourth slot: then they work in dual channel. Read the manual.'),
      board: () => tr('Drag the whole board onto the golden stand-offs in the case.'),
      drives: () => tr('An M.2 drive lies flat on the board. A SATA drive goes into a bay and needs two cables: data from the board, power from the power supply.'),
      psu: () => tr('The power supply goes to the bottom. The wide 24-pin plug goes to the right edge of the board, the 8-pin one to the top left corner.'),
      gpu: () => tr('The graphics card goes into the long slot closest to the processor. Most cards need one or two power cables.'),
      fans: () => tr('Front fans blow cool air in; the back fan blows warm air out.'),
      front: () => tr('The pins have names: POWER SW goes on PWR, POWER LED on PLED. RST and HDD can wait.'),
      close: () => tr('Close it and press the power button: the first start!')
    }[s];
    return f ? f() : '';
  }

  // ---------- the screen ----------

  function open(boxId) {
    if (!S) return false;
    const saved = S.ui.asm;
    const valid = saved && saved.v === 1 && (saved.result || saved.boxes.every((id) => (S.computer.boxes || []).some((b) => b.id === id)));
    if (valid && (!boxId || saved.boxes.indexOf(boxId) >= 0)) A = saved;
    else { A = fresh(boxId); S.ui.asm = A; }
    if (!A) { HUD.banner('No box to assemble yet.'); return false; }
    S.ui.screen = 'assembly';
    if (typeof Game !== 'undefined' && Game.speed > 0) { prevSpeed = Game.speed; Game.pause(); }
    build();
    return true;
  }
  function close(keep) {
    stopLoop();
    if (A && A.phase === 'done') S.ui.asm = null;
    else if (!keep && A && !A.result) { /* the box waits in the room: the progress stays in S.ui.asm */ }
    A = null;
    drag = null;
    PcTab.closeScreen();
    if (prevSpeed && typeof Game !== 'undefined') { Game.setSpeed(prevSpeed); prevSpeed = 0; }
  }
  function isOpen() { return !!A && PcTab.screenOpen() && PcTab.screenEl().classList.contains('pcAsm'); }

  function build() {
    const esc = Glossary.esc;
    el = PcTab.screen('pcAsm', '<div class="scrHead"><h2 class="asmTitle"></h2>' +
      '<button type="button" class="ghost small" data-manual>📖 ' + esc(tr('Manual')) + '</button>' +
      '<button type="button" class="ghost small asmHintBtn" data-hint>💡 ' + esc(tr('Hint')) + '</button>' +
      '<button type="button" class="x" data-close aria-label="' + esc(tr('Close')) + '">×</button></div>' +
      '<div class="asmDots"></div><div class="asmText"></div>' +
      '<div class="asmStage"><canvas></canvas><div class="asmPanel" hidden></div></div>' +
      '<div class="asmFoot"><button type="button" class="ghost" data-prev>◀ ' + esc(tr('Back')) + '</button><span class="asmMsg" role="status"></span>' +
      '<button type="button" class="primary" data-next></button></div>');
    cv = el.querySelector('canvas');
    ctx = cv.getContext('2d');
    el.querySelector('[data-close]').addEventListener('click', () => close());
    el.querySelector('[data-prev]').addEventListener('click', () => prev());
    el.querySelector('[data-next]').addEventListener('click', () => (stepId() === 'close' || A.phase !== 'build' ? powerOn() : next()));
    el.querySelector('[data-hint]').addEventListener('click', () => hint());
    el.querySelector('[data-manual]').addEventListener('click', () => manual());
    cv.addEventListener('pointerdown', down);
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', () => { drag = null; });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    refreshDom();
    startLoop();
  }
  function refreshDom() {
    if (!el || !A) return;
    const esc = Glossary.esc;
    const s = stepId();
    const total = A.steps.length;
    el.querySelector('.asmTitle').textContent = '🔧 ' + (A.phase === 'build' ? tr('Step {n} of {m}', { n: A.step + 1, m: total })
      : A.phase === 'post' ? tr('The first start') : A.phase === 'bios' ? 'BIOS' : A.phase === 'os' ? tr('Installing the system') : tr('It works!'));
    el.querySelector('.asmDots').innerHTML = A.steps.map((x, i) => '<i class="' + (i < A.step ? 'done' : i === A.step ? 'now' : '') + '"></i>').join('');
    let text = A.phase === 'build' ? instruction(s) : '';
    if (A.phase === 'build' && hintOn()) text += '<span class="asmHint">💡 ' + esc(hintText(s)) + ' <button type="button" class="link small" data-cx>📘 ' + esc(tr('Codex')) + '</button></span>';
    if (A.phase === 'build' && s === 'paste' && A.paste > 0) text += '<span class="asmHint">' + esc(pasteWord()) + (A.paste < 0.25 || A.paste > 0.75 ? ' <button type="button" class="link" data-wipe>' + esc(tr('Wipe it off')) + '</button>' : '') + '</span>';
    el.querySelector('.asmText').innerHTML = text;
    const cx = el.querySelector('[data-cx]');
    if (cx) cx.addEventListener('click', () => { stopLoop(); CodexUI.open(CODEX_OF[s], { back: () => open() }); });
    const wipe = el.querySelector('[data-wipe]');
    if (wipe) wipe.addEventListener('click', () => { A.paste = 0; A.pasteHold = 0; refreshDom(); });
    const hb = el.querySelector('[data-hint]');
    hb.hidden = S.difficulty === 'easy' || A.phase !== 'build';
    hb.disabled = !hintAllowed() || hintOn();
    hb.title = hintAllowed() ? '' : tr('On Hard the hints open after a failed start.');
    el.querySelector('[data-manual]').hidden = A.phase !== 'build' || s !== 'ram';
    const nb = el.querySelector('[data-next]'), pb = el.querySelector('[data-prev]');
    const foot = el.querySelector('.asmFoot');
    foot.hidden = A.phase !== 'build';
    pb.disabled = A.step === 0;
    nb.textContent = s === 'close' ? '⚡ ' + tr('Power on') : (trayFor(s).length ? tr('Skip') : tr('Next')) + ' ▶';
    nb.classList.toggle('ghost', s !== 'close' && trayFor(s).length > 0);
    nb.classList.toggle('primary', !(s !== 'close' && trayFor(s).length > 0));
    panel();
  }
  function say(text, kind) {
    msg = text; msgT = performance.now();
    const m = el && el.querySelector('.asmMsg');
    if (m) { m.textContent = text || ''; m.className = 'asmMsg ' + (kind || ''); }
  }
  function pasteWord() {
    return A.paste < 0.25 ? tr('Too little paste: the processor will run hotter.') : A.paste > 0.75 ? tr('Too much paste: it spills and the processor runs hotter.') : tr('A pea-sized dot: just right.');
  }

  function next() {
    if (A.step < A.steps.length - 1) { A.step++; drag = null; say(''); refreshDom(); }
  }
  function prev() {
    if (A.step > 0) { A.step--; drag = null; say(''); goTo(A.steps[A.step]); }
  }
  // back to a step: what lies on top of it comes off (the cooler for the paste)
  function goTo(s) {
    const i = A.steps.indexOf(s);
    if (i < 0) A.steps.splice(Math.max(0, ORDER.indexOf(s)), 0, s);
    A.steps = ORDER.filter((x) => A.steps.indexOf(x) >= 0);
    A.step = A.steps.indexOf(s);
    if (s === 'paste') { entries('cooler').forEach((e) => { if (zoneOf(e) === 'cooler') delete A.placed[e.k]; }); A.plugs.fan = false; if (A.steps.indexOf('cooler') < 0) A.steps = ORDER.filter((x) => A.steps.indexOf(x) >= 0 || x === 'cooler'); A.step = A.steps.indexOf('paste'); }
    if (s === 'cpu') { entries('cooler').forEach((e) => { if (zoneOf(e) === 'cooler') delete A.placed[e.k]; }); A.plugs.fan = false; }
    A.phase = 'build';
    A.post = null;
    refreshDom();
  }
  function hint() {
    if (!hintAllowed() || A.phase !== 'build') return;
    const s = stepId();
    if (!A.hinted[s]) { A.hinted[s] = true; A.hints++; }
    refreshDom();
  }
  function manual() {
    A.manual = true;
    const n = ramNames().length;
    say(n === 4 ? tr('The manual: with two sticks use A2 and B2 (the glowing slots).') : tr('The manual: one stick in each slot.'), 'ok');
  }
  // the step is done: on to the next one in a moment
  function maybeNext() {
    const s = stepId();
    if (s === 'close' || trayFor(s).length) return;
    nextT = performance.now() + 650;
  }

  // ---------- drag and drop ----------

  function local(e) { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function down(e) {
    if (!A || A.phase !== 'build') return;
    const p = local(e);
    const id = AssemblyView.hit(p.x, p.y);
    if (!id) return;
    let itemId = null;
    const tray = trayFor(stepId());
    if (tray.some((x) => x.id === id)) itemId = id;
    else {
      // a stick already in a slot can be moved again in the memory step
      const e2 = placedIn(id);
      if (e2 && e2.kind === 'ram' && stepId() === 'ram') itemId = 'part:' + e2.k;
    }
    if (!itemId) return;
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* a synthetic pointer */ }
    drag = { id: itemId, x: p.x, y: p.y, sx: p.x, sy: p.y, t0: performance.now(), moved: false, pid: e.pointerId };
    A.pasteHold = 0;
  }
  function move(e) {
    if (!drag) return;
    const p = local(e);
    drag.x = p.x; drag.y = p.y;
    if (!drag.moved && Math.hypot(p.x - drag.sx, p.y - drag.sy) > 6) {
      drag.moved = true;
      // a stick lifted out of its slot
      const ek = drag.id.indexOf('part:') === 0 ? drag.id.slice(5) : null;
      if (ek && A.placed[ek] && A.parts.find((x) => x.k === ek).kind === 'ram') { drag.from = A.placed[ek]; delete A.placed[ek]; }
    }
  }
  function up(e) {
    if (!drag) return;
    const d = drag;
    drag = null;
    const p = local(e);
    if (!d.moved && performance.now() - d.t0 < 500) { tap(d.id); return; }
    const z = AssemblyView.zoneAt(p.x, p.y, accepts(d.id));
    if (!z) { if (d.from) A.placed[d.id.slice(5)] = d.from; say(''); return; }
    drop(d.id, z, d);
  }
  function tap(itemId) {
    const e = A.parts.find((x) => 'part:' + x.k === itemId);
    if (e && e.kind === 'cpu') { A.rot = (A.rot + 1) % 4; say(A.rot === 0 ? tr('The triangle is on the mark now.') : tr('Turned.'), A.rot === 0 ? 'ok' : ''); }
  }
  function drop(itemId, z, d) {
    if (itemId === 'tube') {
      const amount = Math.max(0.1, Math.min(1, A.pasteHold / PC_PASTE_FULL_S));
      A.paste = Math.round(amount * 100) / 100;
      say(pasteWord(), A.paste < 0.25 || A.paste > 0.75 ? 'warn' : 'ok');
    } else if (itemId === 'panel') {
      A.closed = true;
      say(tr('Closed. Now press the power button.'), 'ok');
    } else if (itemId.indexOf('plug:') === 0) {
      const k = itemId.slice(5);
      if ((k === 'pwr' && z !== 'fp_pwr') || (k === 'led' && z !== 'fp_pled')) { say(tr('Not these pins: look at the names printed next to them.'), 'warn'); return; }
      A.plugs[k] = true;
      if (typeof Sounds !== 'undefined' && typeof Sounds.play === 'function') Sounds.play('snap');
      say(tr('Clicked in.'), 'ok');
    } else {
      const e = A.parts.find((x) => 'part:' + x.k === itemId);
      if (!e) return;
      if (e.kind === 'cpu' && A.rot !== 0) { say(tr('It does not go in this way: turn it until the golden triangle is on the mark.'), 'warn'); return; }
      const why = refuse(e);
      if (why) { if (d && d.from) A.placed[e.k] = d.from; say(tr('It does not go in: {why}', { why }), 'warn'); return; }
      A.placed[e.k] = e.kind === 'cooler' ? 'cooler' : z;
      if (typeof Sounds !== 'undefined' && typeof Sounds.play === 'function') Sounds.play('snap');
      if (e.kind === 'cpu') say(tr('The lever is closed: the processor is in.'), 'ok');
      else if (e.kind === 'board') say(tr('The board sits on its stand-offs.'), 'ok');
      else say(tr('Clicked in.'), 'ok');
    }
    refreshDom();
    maybeNext();
  }

  // ---------- the first start: POST ----------

  // what stops the start, the first thing a real board would show: { light, why, params, step, fixable } | null
  function postCheck() {
    const desk = !A.laptop;
    const has = (kind) => entries(kind).some(isIn);
    const fail = (light, why, step, params) => ({ light, why, params: params || {}, step, fixable: true });
    if (desk && !A.plugs.pwr) return fail(null, 'Nothing happens: the power button\'s wire is not on the board\'s pins.', 'front');
    if (desk && !has('psu')) return entries('psu').length ? fail(null, 'Nothing happens: the power supply is not in yet.', 'psu')
      : Object.assign(fail(null, 'Needs a power supply', 'psu'), { fixable: false });
    if (desk && !A.plugs.atx24) return fail(null, 'No power reaches the board: plug in the wide 24-pin cable.', 'psu');
    const b = boardEntry();
    if (desk && b && caseEntry() && A.placed[b.k] !== 'board') return fail(null, 'The board is still on the table: put it into the case first.', 'board');
    const c = Computer.check(slotMap(null));
    const stop = c.issues.find((i) => i.ok === 'no');
    if (stop) {
      const kind = stop.slot;
      const inBox = kind && A.parts.some((e) => e.kind === kind && !isIn(e));
      const missing = /^Needs /.test(stop.why) || /^No picture/.test(stop.why);
      return { light: stop.post, why: stop.why, params: stop.params, step: STEP_OF[kind] || 'close', fixable: !missing || inBox };
    }
    if (desk && has('cpu') && !A.plugs.cpu8) return fail('CPU', 'The processor gets no power: plug the 8-pin cable in at the top of the board.', 'psu');
    if (desk && has('cpu') && entries('cooler').length && !entries('cooler').some((e) => zoneOf(e) === 'cooler')) return fail('CPU', 'The processor has no cooler: it got hot and the PC turned off.', 'cooler');
    if (desk && has('cpu') && A.paste <= 0) return fail('CPU', 'The processor got too hot and the PC turned off: there is no thermal paste.', 'paste');
    if (desk && entries('cooler').some((e) => zoneOf(e) === 'cooler') && !A.plugs.fan) return fail('CPU', 'CPU fan error: the cooler\'s fan is not plugged into CPU_FAN.', 'cooler');
    const g = entries('gpu').find((e) => zoneOf(e) === 'pcie0');
    if (desk && g && (part(g.id).power || []).length && !A.plugs.pcie) return fail('VGA', 'No picture: the graphics card needs its power cable.', 'gpu');
    const drives = entries('storage').filter(isIn);
    const bootable = drives.some((e) => ['2.5', '3.5'].indexOf(part(e.id).form) < 0 || A.laptop || (A.plugs.sata && A.plugs.sataData));
    if (desk && !bootable) return fail('BOOT', 'No drive found: a SATA drive needs its data cable and its power cable.', A.plugs.sataData ? 'psu' : 'drives');
    return null;
  }
  function beeps(light) {
    return ({ CPU: tr('Five short beeps: the processor.'), DRAM: tr('Three short beeps: the memory.'), VGA: tr('One long and three short beeps: the picture.'),
      BOOT: tr('One short beep, then "No boot device".') })[light] || tr('Silence: not a beep, not a light.');
  }
  function powerOn() {
    if (!A) return;
    if (A.phase === 'post' && A.post && A.post.fixable) { goTo(A.post.step); return; }
    if (A.phase !== 'build') return;
    drag = null;
    const f = postCheck();
    if (f) {
      A.fails++;
      A.phase = 'post';
      A.post = f;
      if (typeof Bus !== 'undefined') Bus.emit('boot', { ok: false, post: f.light });
      say('');
      refreshDom();
      return;
    }
    commit();
  }

  // the boxes go into the computer for real; a part never placed is sold back
  function commit() {
    const m0 = machine();
    const before = m0 ? Computer.perf(m0) : null;
    const loose = A.parts.filter((e) => e.src === 'box' && !isIn(e));
    const order = A.boxes.slice().sort((a, b) => {
      const la = loose.some((e) => (S.computer.boxes.find((x) => x.id === a) || { parts: [] }).parts.indexOf(e.id) >= 0) ? 0 : 1;
      const lb = loose.some((e) => (S.computer.boxes.find((x) => x.id === b) || { parts: [] }).parts.indexOf(e.id) >= 0) ? 0 : 1;
      return la - lb;
    });
    const replace = {};
    for (const o of A.out) if (['ram', 'storage', 'fans'].indexOf(o.kind) >= 0) (replace[o.kind] = replace[o.kind] || []).push(o.id);
    let tgt = A.target, mach = null;
    for (const id of order) {
      const r = Computer.install(id, tgt, { replace });
      if (r && r.machine) { mach = r.machine; tgt = mach.id; }
    }
    const sold = [];
    if (mach) for (const e of loose) { const kr = Computer.sell(e.id, mach.id); sold.push({ id: e.id, kr }); }
    const after = mach ? Computer.perf(mach) : null;
    const kind = A.newBuild ? 'build' : 'upgrade';
    if (typeof Events !== 'undefined' && typeof Events.apply === 'function') {
      Events.apply({ xp: { hardware: PC_BUILD_XP[kind] }, mood: PC_BUILD_MOOD[kind] }, { text: A.newBuild ? 'Built a computer' : 'Upgraded the computer' });
      if (A.hints === 0 && A.newBuild) Events.apply({ achieve: 'no-hint-build' }, { text: 'Built a PC with no hint' });
      if (A.newBuild && S.flags && S.flags.youngPcAsked) Events.apply({ flag: { youngPc: true, youngPcAsked: false }, achieve: 'young-pc' }, { text: 'Built a PC with a young one' });
    }
    if (typeof CodexUI !== 'undefined') for (const e of A.parts) { const p = part(e.id); if (p && p.codex) CodexUI.unlock(p.codex); }
    const drives = entries('storage').filter((e) => isIn(e) && e.src === 'box');
    A.result = { machine: mach ? mach.id : null, before, after, sold, xp: PC_BUILD_XP[kind], noHint: A.hints === 0 && A.newBuild, os: A.newBuild || drives.length > 0 };
    A.boxes = [];
    A.phase = 'bios';
    A.post = null;
    const sys = A.parts.filter((e) => e.kind === 'storage' && isIn(e)).sort((a, b) => (part(b.id).speed || 0) - (part(a.id).speed || 0))[0];
    A.bios.boot = sys ? sys.k : null;
    if (Tabs.current === 'pc') Tabs.rerender();
    refreshDom();
  }

  // ---------- the panels over the picture: POST, BIOS, the system's install, the end ----------

  function panel() {
    const box = el.querySelector('.asmPanel');
    const esc = Glossary.esc;
    if (A.phase === 'build') { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.className = 'asmPanel ' + A.phase;
    if (A.phase === 'post') {
      const f = A.post;
      const why = tr(f.why, Why.params(f.params));
      const showHint = S.difficulty !== 'hard' || A.fails > 0;
      box.innerHTML = '<h3>' + esc(tr('It does not start yet')) + '</h3>' +
        '<div class="postLeds">' + LIGHTS.map((l) => '<span class="' + (f.light === l ? 'on' : '') + '">' + l + '</span>').join('') + '</div>' +
        '<p class="postBeep">🔊 ' + esc(beeps(f.light)) + '</p>' +
        (showHint ? '<p>' + esc(why) + '</p>' : '<p>' + esc(tr('The lit light shows where to look.')) + '</p>') +
        '<p class="hint small">' + esc(tr('Nothing is broken: fix it and try again.')) + '</p>' +
        '<div class="btnRow center">' +
        (f.fixable ? '<button type="button" class="primary" data-fix>' + esc(tr('Fix it')) + '</button>'
          : '<p class="hint">' + esc(tr('A part is missing from the box. Buy it in the shop: this box waits for it.')) + '</p><button type="button" class="ghost" data-away>' + esc(tr('Put the box away')) + '</button>') +
        '</div>';
      const fix = box.querySelector('[data-fix]');
      if (fix) fix.addEventListener('click', () => goTo(f.step));
      const away = box.querySelector('[data-away]');
      if (away) away.addEventListener('click', () => { goTo(A.steps[0]); close(true); });
      return;
    }
    if (A.phase === 'bios') {
      const cpu = entries('cpu').find(isIn), ram = entries('ram').filter(isIn);
      const rp = ram.length ? part(ram[0].id) : null;
      const gb = ram.reduce((s, e) => s + (part(e.id).gb || 0), 0);
      const base = rp ? Math.min(rp.mhz, JEDEC[rp.ram] || rp.mhz) : 0;
      const temp = Math.round(36 + Math.abs(A.paste - 0.5) * 50 + (entries('cooler').some((e) => e.src === 'virtual') ? 9 : 0) + (A.laptop ? 12 : 0));
      const n = ramNames().length;
      const chans = new Set(ram.map((e) => { const i = +String(zoneOf(e)).replace('ram', ''); return n === 4 ? (i < 2 ? 'A' : 'B') : (i === 0 ? 'A' : 'B'); }));
      const dual = chans.size >= 2 || ram.some((e) => ['dimm', 'sodimm'].indexOf(part(e.id).form) < 0);
      const drives = entries('storage').filter(isIn);
      const opts = drives.map((e) => '<option value="' + e.k + '"' + (A.bios.boot === e.k ? ' selected' : '') + '>' + esc(part(e.id).name) + '</option>').join('');
      box.innerHTML = '<div class="biosHead">BIOS · ' + esc(tr('first start')) + '</div><div class="biosGrid">' +
        '<span>CPU</span><b>' + esc(cpu ? part(cpu.id).name : '—') + '</b>' +
        '<span>' + esc(tr('CPU temperature')) + '</span><b class="' + (temp > 55 ? 'warn' : 'ok') + '">' + temp + ' °C</b>' +
        '<span>' + esc(tr('Memory')) + '</span><b>' + esc(gb ? tr('{n} GB', { n: gb }) + ' ' + String(rp.ram).toUpperCase() + ' · ' + tr('{n} MHz', { n: A.bios.xmp ? rp.mhz : base }) : '—') + '</b>' +
        (rp && rp.mhz > base ? '<span>XMP</span><b><button type="button" class="biosBtn" data-xmp aria-pressed="' + A.bios.xmp + '">' + esc(A.bios.xmp ? tr('On') : tr('Off')) + '</button> <small>' +
          esc(A.bios.xmp ? tr('the memory runs at its full speed') : tr('turn it on: the memory runs at the speed on its box')) + '</small></b>' : '') +
        (ram.length >= 2 ? '<span>' + esc(tr('Channels')) + '</span><b>' + (dual ? esc(tr('Dual channel')) + ' ✓' : esc(tr('Single channel: the sticks share one road')) +
          ' <button type="button" class="biosBtn" data-dual>' + esc(tr('Move them to A2 and B2')) + '</button>') + '</b>' : '') +
        '<span>' + esc(tr('Start from')) + '</span><b>' + (drives.length ? '<select data-boot>' + opts + '</select>' : '—') + '</b>' +
        (A.laptop ? '' : '<span>CPU_FAN</span><b class="ok">' + (1100 + Math.round(A.paste * 300)) + ' RPM</b>') +
        '</div><div class="btnRow center"><button type="button" class="primary" data-save>' + esc(tr('Save and exit')) + '</button></div>';
      const x = box.querySelector('[data-xmp]');
      if (x) x.addEventListener('click', () => { A.bios.xmp = !A.bios.xmp; panel(); });
      const du = box.querySelector('[data-dual]');
      if (du) du.addEventListener('click', () => {
        const want = n === 4 ? ['ram1', 'ram3', 'ram0', 'ram2'] : ['ram0', 'ram1'];
        ram.forEach((e, i) => { A.placed[e.k] = want[i]; });
        panel();
      });
      const bt = box.querySelector('[data-boot]');
      if (bt) bt.addEventListener('change', () => { A.bios.boot = bt.value; });
      box.querySelector('[data-save]').addEventListener('click', () => { if (A.result && A.result.os) { A.phase = 'os'; A.os = null; A.osP = 0; } else A.phase = 'done'; refreshDom(); });
      return;
    }
    if (A.phase === 'os') {
      const y = PcTab.year();
      const win = y < 2015 ? 'Windows 7' : y < 2021 ? 'Windows 10' : 'Windows 11';
      const lin = y <= 2026 ? 'Ubuntu ' + String((y % 2 ? y - 1 : y) % 100).padStart(2, '0') + '.04 LTS' : 'Ubuntu LTS';
      if (!A.os) {
        box.innerHTML = '<h3>' + esc(tr('Which system?')) + '</h3><p class="hint">' + esc(tr('The operating system starts every program. Both work for a developer.')) + '</p>' +
          '<div class="btnRow center"><button type="button" class="ghost" data-os="windows">' + esc(win) + '</button><button type="button" class="ghost" data-os="linux">' + esc(lin) + '</button></div>';
        box.querySelectorAll('[data-os]').forEach((b) => b.addEventListener('click', () => { A.os = b.dataset.os; A.osP = 0; osT = performance.now(); panel(); }));
      } else {
        box.innerHTML = '<h3>' + esc(tr('Installing {os}…', { os: A.os === 'windows' ? win : lin })) + '</h3><div class="bar osBar"><i></i></div><p class="hint small osSpeed"></p>';
      }
      return;
    }
    if (A.phase === 'done') {
      const r = A.result || {};
      box.innerHTML = '<h3>✨ ' + esc(A.newBuild ? tr('Your own PC works!') : tr('The upgrade works!')) + '</h3>' +
        (r.after ? PcTab.bars(r.after, { before: r.before || undefined }) : '') +
        (r.before ? '<p class="hint small">' + esc(tr('The pale bar is how it was before.')) + '</p>' : '') +
        '<p class="up">🔧 ' + esc(tr('Hardware +{n} XP', { n: r.xp || 0 })) + '</p>' +
        (r.noHint ? '<p class="pill">🏆 ' + esc(tr('Built with no hint!')) + '</p>' : '') +
        (r.sold || []).map((s) => '<p class="hint small">' + esc(tr('{part} did not fit: sold back for {n}.', { part: part(s.id).name, n: fmtMoney(s.kr) })) + '</p>').join('') +
        '<div class="btnRow center"><button type="button" class="ghost" data-codex>📘 ' + esc(tr('Codex')) + '</button><button type="button" class="primary" data-done>' + esc(tr('Done')) + '</button></div>';
      box.querySelector('[data-done]').addEventListener('click', () => close());
      box.querySelector('[data-codex]').addEventListener('click', () => { close(); CodexUI.open(); });
    }
  }

  // ---------- the loop: the picture, the paste's hold, the install's progress, the auto next step ----------

  function startLoop() {
    stopLoop();
    last = performance.now();
    const f = (now) => {
      raf = requestAnimationFrame(f);
      if (!A || !cv || !document.body.contains(cv)) { stopLoop(); return; }
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      tick(dt, now);
      paint(now / 1000);
    };
    raf = requestAnimationFrame(f);
  }
  function stopLoop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
  function tick(dt, now) {
    if (drag && drag.id === 'tube' && drag.moved) {
      const z = AssemblyView.zoneAt(drag.x, drag.y, ['socket']);
      if (z) A.pasteHold += dt;
    }
    if (nextT && now >= nextT) {
      nextT = 0;
      if (!drag && A.phase === 'build' && !trayFor(stepId()).length && stepId() !== 'close') next();
    }
    if (msg && now - msgT > 4000) say('');
    if (A.phase === 'os' && A.os) {
      const sys = A.parts.find((e) => e.k === A.bios.boot);
      const sp = sys ? part(sys.id).speed || 0.3 : 0.3;
      const secs = sp < 0.5 ? 5 : sp < 2 ? 2.6 : 1.4;
      A.osP = Math.min(1, A.osP + dt / secs);
      const bar = el.querySelector('.osBar i');
      if (bar) bar.style.width = Math.round(A.osP * 100) + '%';
      const t = el.querySelector('.osSpeed');
      if (t) t.textContent = sp < 0.5 ? tr('A hard disk: this takes a while.') : tr('A flash drive: it flies.');
      if (A.osP >= 1) { A.phase = 'done'; refreshDom(); }
    }
  }
  function paint(t) {
    const dpr = window.devicePixelRatio || 1;
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    AssemblyView.draw(ctx, { x: 0, y: 0, w, h }, viewOf(t), t);
  }

  // ---------- for the scripted test and the hints ----------

  function where(id) {
    if (!cv) return null;
    paint(performance.now() / 1000);
    const p = AssemblyView.where(id);
    if (!p) return null;
    const r = cv.getBoundingClientRect();
    return { x: Math.round(r.left + p.x), y: Math.round(r.top + p.y) };
  }

  return {
    open, close, isOpen, next, prev, powerOn, hint, where, accepts,
    state: () => A,
    items: () => (A ? trayFor(stepId()).map((x) => x.id) : []),
    step: () => (A ? stepId() : null)
  };
})();
