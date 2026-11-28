'use strict';

// Dev Life — tools/pc-shots.js: screenshots of the PC screens (session 4 · track C) over the flat-2016 fixture, on a
// phone held upright (390×844) and a desktop (1440×900) — the 🖥️ tab, the shop (graphics cards with their fit marks
// and effects, the recommended builds, the desk), the assembly at three steps (the CPU, the memory, the cables), the
// POST of a first start with the 8-pin CPU cable left out, the BIOS, the end, the 📘 Codex and one of its cards — and
// a scripted whole assembly from the ordered parts to a working PC: every part dragged from the tray to its place by
// dispatched input events (touch on the phone, the mouse on the desktop), the CPU turned by taps, the paste held, the
// cables plugged. It fails (exit 1) when the assembly does not end in a working PC or the page logs an error. A steps
// file for the repo's tools/cdp.js (one Chrome at a time: a second run waits for the lock):
//
//   node --experimental-websocket tools/cdp.js dev-life/tools/pc-shots.js <out-dir> --limit 600
//   PC_SHOTS=desk,phone   … the sizes (both by default; each takes about 4 minutes, so one size a run with --limit 300
//                           is quicker to repeat)
//   PC_DOCS=1             … also writes the picks of DOCS, small, into dev-life/docs/ui/
// The files land in <out-dir> as <size>-<screen>.png (phone-pc.png, desk-asm-cpu.png, desk-post.png …).
// One Codex card in the contract's format is set up in the page for the card's shot until data/codex.js is written
// (session 4 · track B) — only in this page, never in the game's files.

const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');

const SIZES = [['phone', 'phone', 390, 844], ['desk', 'desktop', 1440, 900]];
const DOCS = ['desk-pc', 'desk-shop', 'desk-asm-ram', 'desk-post', 'desk-bios', 'desk-codex-card', 'phone-asm-psu', 'phone-shop'];
const DOCS_DIR = path.join(root, 'docs', 'ui');
const DOCS_SCALE = { phone: 1, desk: 0.6 };

const SAMPLE_CODEX = { cpu: { kind: 'part', part: 'cpu', from: '2010-01', art: null, terms: ['stipend'],
  en: { title: 'Processor (CPU)', what: 'The processor does the thinking: it runs every instruction of every program.',
    analogy: 'A chef in a kitchen: GHz is how fast the chef works, cores are how many chefs there are.',
    numbers: ['Cores: how many jobs run at the same time.', 'GHz: how many steps a core makes in a second.', 'Socket: the shape of its seat on the board.'],
    history: 'In 2010 most had 2 or 4 cores; ten years later 8 or more were cheap.', tip: 'For building code, more cores help most.' },
  ru: { title: 'Процессор (CPU)', what: 'Процессор думает: выполняет каждую команду каждой программы.', analogy: 'Повар на кухне.', numbers: ['Ядра.'], history: '…', tip: '…' },
  sv: { title: 'Processor (CPU)', what: 'Processorn tänker.', analogy: 'En kock i ett kök.', numbers: ['Kärnor.'], history: '…', tip: '…' } } };

module.exports = async ({ page, phone, desktop, ev, shot, sleep, log, send }) => {
  const want = (process.env.PC_SHOTS || '').split(',').filter(Boolean);
  const fixture = fs.readFileSync(path.join(root, 'tools/fixtures/flat-2016.js'), 'utf8');
  let failed = false;
  for (const [name, kind, w, h] of SIZES) {
    if (want.length && want.indexOf(name) < 0) continue;
    const touch = kind === 'phone';
    await (touch ? phone : desktop)(w, h);
    await page('dev-life', 1200);
    await ev(fixture);
    await ev(`window.__errs = []; const ce = console.error; console.error = (...a) => { window.__errs.push(a.map(String).join(' ')); ce.apply(console, a); };
      I18N.set('en'); Store.remove(KEYS.codex); Game.continueLife(FIXTURES['flat-2016']());
      S.nextId = Math.max(S.nextId, 100); Computer.refresh(); PauseMenu.set('bubbles', false); 'ok'`);   // the fixture's nextId would repeat its own ids (m2)

    // the input: touch on the phone, the mouse on the desktop
    const input = async (type, x, y) => {
      if (touch) {
        const t = { down: 'touchStart', move: 'touchMove', up: 'touchEnd' }[type];
        await send('Input.dispatchTouchEvent', { type: t, touchPoints: type === 'up' ? [] : [{ x, y }] });
      } else {
        const t = { down: 'mousePressed', move: 'mouseMoved', up: 'mouseReleased' }[type];
        await send('Input.dispatchMouseEvent', { type: t, x, y, button: 'left', buttons: type === 'up' ? 0 : 1, clickCount: 1 });
      }
    };
    const where = async (id) => ev(`AssemblyUI.where(${JSON.stringify(id)})`);
    const tapAt = async (p) => { if (!touch) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y }); await input('down', p.x, p.y); await sleep(40); await input('up', p.x, p.y); await sleep(60); };
    const drag = async (from, to, hold, mid) => {
      if (!from || !to) { log(name + ': a drag with no end'); failed = true; return; }
      if (!touch) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: from.x, y: from.y });
      await input('down', from.x, from.y);
      const n = 8;
      for (let i = 1; i <= n; i++) { await input('move', Math.round(from.x + (to.x - from.x) * i / n), Math.round(from.y + (to.y - from.y) * i / n)); await sleep(16); }
      if (mid) await mid();
      if (hold) await sleep(hold);
      await input('up', to.x, to.y);
      await sleep(120);
    };
    const take = async (screen, js, wait) => {
      if (js) { const r = await ev(js); if (typeof r === 'string' && r.indexOf('EXC') === 0) { log(name + ' ' + screen + ': ' + r); failed = true; } }
      await sleep(wait || 450);
      await shot(name + '-' + screen);
      if (process.env.PC_DOCS && DOCS.indexOf(name + '-' + screen) >= 0) {
        const r2 = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: w, height: h, scale: DOCS_SCALE[name] / (touch ? 2 : 1) } });
        fs.mkdirSync(DOCS_DIR, { recursive: true });
        fs.writeFileSync(path.join(DOCS_DIR, 'pc-' + name + '-' + screen.replace(/^asm-/, 'asm-') + '.png'), Buffer.from(r2.result.data, 'base64'));
      }
    };

    // the 🖥️ tab and the shop
    await take('pc', `Tabs.open('pc'); 'ok'`, 700);
    await take('shop', `Tabs.close(); Shop.open('gpu'); 'ok'`, 700);
    await take('shop-build', `Shop.open('build'); 'ok'`, 900);
    await take('shop-desk', `Shop.open('desk:chair'); 'ok'`, 600);
    await take('why', `Shop.close(); Tabs.open('pc'); Why.open('part', { num: 'gfx' }); 'ok'`);
    // the mid build ordered, delivered at once
    const box = await ev(`Why.close(); Tabs.close(); Shop.open('build'); Shop.takeBuild('mid', true); S.computer.orders.forEach((o) => { o.arrives = S.hour; });
      Computer.deliver(); Shop.close(); S.computer.boxes.length ? S.computer.boxes[0].id : 'none'`);
    if (box === 'none') { log(name + ': no box was delivered'); failed = true; continue; }
    await ev(`AssemblyUI.open(${JSON.stringify(box)}); 'ok'`);
    await sleep(500);
    await take('asm-cpu', null, 300);

    // every step by input events: the tray's items dragged to their places (read again after each one: a plug
    // shows once its part is in); o.skip8 leaves the 8-pin CPU cable out the first time (the POST shows it)
    const assemble = async (o) => {
      let skipped8 = !o.skip8, guard = 0, shotRam = !o.shots, shotPsu = !o.shots;
      while (guard++ < 40) {
        const st = await ev(`({ step: AssemblyUI.step(), phase: AssemblyUI.state().phase, items: AssemblyUI.items() })`);
        if (st.phase !== 'build') break;
        if (st.step === 'close') {
          if (st.items.indexOf('panel') >= 0) await drag(await where('panel'), await where(await ev(`AssemblyUI.accepts('panel')[0]`)));
          await ev(`AssemblyUI.powerOn(); 'ok'`);
          await sleep(300);
          if ((await ev(`AssemblyUI.state().phase`)) === 'post') {
            if (o.shots) await take('post', null, 300);
            log(name + ': POST ' + JSON.stringify(await ev(`AssemblyUI.state().post`)));
            await ev(`document.querySelector('#screen [data-fix]').click(); 'ok'`);
            await sleep(200);
            continue;
          }
          break;
        }
        const done = new Set();
        for (let k = 0; k < 12; k++) {
          const now = await ev(`({ step: AssemblyUI.step(), items: AssemblyUI.items() })`);
          if (now.step !== st.step) break;
          if (now.items.indexOf('plug:cpu8') >= 0 && !skipped8) { skipped8 = true; done.add('plug:cpu8'); }
          const id = now.items.find((x) => !done.has(x));
          if (!id) break;
          done.add(id);
          if (/^part:/.test(id) && (await ev(`AssemblyUI.state().parts.find((e) => 'part:' + e.k === ${JSON.stringify(id)}).kind`)) === 'cpu') {
            for (let i = 0; i < 4 && (await ev(`AssemblyUI.state().rot`)) !== 0; i++) await tapAt(await where(id));
          }
          const acc = await ev(`AssemblyUI.accepts(${JSON.stringify(id)})`);
          if (!acc || !acc.length) { log(name + ': nowhere to put ' + id + ' at ' + st.step); continue; }
          const pref = { 'plug:pwr': 'fp_pwr', 'plug:led': 'fp_pled' }[id] || acc.find((z) => z === 'ram1' || z === 'ram3') || acc[0];
          const mid = st.step === 'ram' && !shotRam ? async () => { shotRam = true; await take('asm-ram', null, 150); } : null;
          await drag(await where(id), await where(pref), id === 'tube' ? 520 : 0, mid);
        }
        if (st.step === 'psu' && !shotPsu) { shotPsu = true; await take('asm-psu', null, 200); }
        await sleep(800);                                   // the step moves on by itself when its tray is empty
        if ((await ev(`AssemblyUI.step()`)) === st.step) await ev(`AssemblyUI.next(); 'ok'`);
      }
      const ph = await ev(`AssemblyUI.state() ? AssemblyUI.state().phase : 'none'`);
      if (ph !== 'bios') { log(name + ': the assembly ended in ' + ph + ' ' + JSON.stringify(await ev(`AssemblyUI.state() && AssemblyUI.state().post`))); failed = true; return ph; }
      if (o.shots) await take('bios', `(() => { const b = document.querySelector('#screen [data-xmp]'); if (b) b.click(); return 'ok'; })()`, 300);
      await ev(`document.querySelector('#screen [data-save]').click(); 'ok'`);
      await sleep(200);
      await ev(`(() => { const b = document.querySelector('#screen [data-os="linux"]'); if (b) b.click(); return 'ok'; })()`);
      await sleep(3200);
      if (o.shots) await take('done', null, 300);
      return ev(`AssemblyUI.state().phase`);
    };
    await assemble({ skip8: true, shots: true });
    const res = await ev(`(() => { const m = Computer.main(); const c = Computer.check(m); return { main: m.id, built: m.built, ok: c.ok, perf: m.perf, phase: AssemblyUI.state().phase, boxes: S.computer.boxes.length }; })()`);
    log(name + ': ' + JSON.stringify(res));
    if (!res || res.ok === 'no' || !res.built || res.phase !== 'done') { log(name + ': NOT a working PC'); failed = true; }
    await ev(`AssemblyUI.close(); 'ok'`);

    // an upgrade on the desktop: a stronger graphics card into the new PC (the old one goes to the spare parts)
    if (!touch) {
      const up = await ev(`(() => { const m = Computer.main(); const g = Computer.shop('gpu').filter((p) => p.id !== m.parts.gpu && Computer.fits(m, p.id).ok === 'yes').pop();
        const r = Computer.order([g.id], { for: m.id }); S.computer.orders.forEach((o) => { o.arrives = S.hour; }); Computer.deliver();
        AssemblyUI.open(S.computer.boxes[0].id); return { gpu: g.id, ok: r.ok, steps: AssemblyUI.state().steps }; })()`);
      log(name + ': upgrade ' + JSON.stringify(up));
      await sleep(400);
      await take('asm-upgrade', null, 200);
      await assemble({});
      const r2 = await ev(`(() => { const m = Computer.main(); return { gpu: m.parts.gpu, ok: Computer.check(m).ok, spares: S.computer.spares, phase: AssemblyUI.state().phase }; })()`);
      log(name + ': after the upgrade ' + JSON.stringify(r2));
      if (r2.gpu !== up.gpu || r2.ok === 'no' || r2.phase !== 'done') { log(name + ': the graphics card upgrade failed'); failed = true; }
      await ev(`AssemblyUI.close(); 'ok'`);
    }

    // the 🖥️ tab with the new PC, the Codex
    await take('pc-after', `Tabs.open('pc'); 'ok'`, 600);
    await take('codex', `Tabs.close(); Object.assign(CODEX, ${JSON.stringify(SAMPLE_CODEX)}); CodexUI.open(); 'ok'`, 700);
    await take('codex-card', `CodexUI.open('cpu'); 'ok'`, 600);
    await take('ru', `I18N.set('ru'); CodexUI.close(); Shop.open('gpu'); 'ok'`, 600);
    await ev(`I18N.set('en'); Shop.close(); 'ok'`);
    await take('pc-desk', `Tabs.open('pc'); document.querySelector('#sheet .sheetBody').scrollTop = 1e5; 'ok'`, 600);

    // the old laptop of 2010: two bigger memory sticks for its two slots (the old ones come out)
    if (!touch) {
      await ev(fs.readFileSync(path.join(root, 'tools/fixtures/dorm-2010.js'), 'utf8'));
      const lp = await ev(`(() => { Tabs.close(); Game.continueLife(FIXTURES['dorm-2010']()); S.nextId = Math.max(S.nextId, 100); S.money.cash = 20000;
        const m = Computer.main(); const st = Computer.shop('ram').filter((p) => Computer.fits(m, p.id, { replace: 'all', count: 2 }).ok === 'yes');
        if (!st.length) return { none: true };
        const id = st[st.length - 1].id; const r = Computer.order([id, id], { for: m.id }); S.computer.orders.forEach((o) => { o.arrives = S.hour; }); Computer.deliver();
        AssemblyUI.open(S.computer.boxes[0].id); return { ram: id, ok: r.ok, steps: AssemblyUI.state().steps, laptop: AssemblyUI.state().laptop }; })()`);
      log(name + ': laptop ' + JSON.stringify(lp));
      if (!lp.none) {
        await sleep(400);
        await take('asm-laptop', null, 200);
        await assemble({});
        const r3 = await ev(`(() => { const m = Computer.main(); return { ram: m.parts.ram, ok: Computer.check(m).ok, spares: S.computer.spares, phase: AssemblyUI.state().phase }; })()`);
        log(name + ': after the laptop upgrade ' + JSON.stringify(r3));
        if (r3.ok === 'no' || r3.phase !== 'done' || r3.ram.indexOf(lp.ram) < 0) { log(name + ': the laptop upgrade failed'); failed = true; }
        await ev(`AssemblyUI.close(); 'ok'`);
      }
    }
    const errs = await ev(`window.__errs`);
    if (errs && errs.length) { log(name + ': console errors: ' + errs.join(' | ')); failed = true; }
  }
  if (failed) throw new Error('pc-shots: something failed (see above)');
  log('pc-shots: ok');
};
