#!/usr/bin/env node
'use strict';

// Drives a page of the repo in headless Chrome over the DevTools protocol (no Playwright or
// Puppeteer needed): starts Chrome, runs a steps file against the page, saves the screenshots,
// prints what the steps log and every uncaught error of the page, then stops Chrome and all its
// child processes. Used by an agent to see a change working on a phone or a desktop.
//
// Usage: node --experimental-websocket tools/cdp.js <steps.js> [out-dir] [--port N] [--limit S] [--wait S]
//   out-dir  where the screenshots go (default: cdp-out in the system temp folder)
//   --limit  wall-clock limit in seconds (default 120): WebGL runs in software here, keep it short
//   --wait   how long to wait for another run to finish (default 600 s), see "One Chrome at a time"
//
// One Chrome at a time (docs/testing.md): a run holds a lock file, ivan-cdp.lock in the system temp folder, with its
// pid, start and limit. A second run (another agent, a parallel track) waits for it — "waiting for another
// tools/cdp.js run" — and starts when the lock is gone; the waiting does not count against --limit. A lock whose
// process is gone, or older than its own limit plus a minute, is stale and taken over.
//
// A steps file exports one async function, given the helpers below:
//
//   module.exports = async ({ page, phone, ev, shot, tap, key, sleep, log }) => {
//     await phone(390, 844);                         // or desktop(1366, 800)
//     await page('world-aviation');                  // a folder of the repo (or a full URL)
//     await ev(`I18N.set('en'); Career.new({ pilot: 'Test' }); UI.tab = 'career'; UI.showOps()`);
//     await shot('career');                          // <out-dir>/career.png
//     log(await ev(`Career.rank().licence`));
//   };
//
//   page(folderOrUrl, waitMs = 2500)  open index.html of a repo folder (file://) and wait
//   phone(w, h) / desktop(w, h)       the viewport: a phone is 2× pixels, touch, pointer: coarse
//   ev(js)                            evaluate in the page (awaits promises), returns the value as
//                                     JSON-able data, or 'EXC: …' if it threw
//   shot(name)                        a PNG screenshot of the viewport
//   tap(x, y)                         a touch tap (a phone) — click(x, y) is the mouse one
//   key(key, code, modifiers)         a key press, e.g. key('Enter', 'Enter'), key('6', 'Digit6', 1) = Alt+6
//   sleep(ms), log(...)               a pause, and a line on the output
//   send(method, params)              any raw DevTools command
//   tab()                             these helpers again for a new tab of the same Chrome, with a storage of its own, so
//                                     independent parts of a run go at the same time (three or four, not for measurements):
//                                     const b = await tab(); await Promise.all([partOne(api), partTwo(b)]);

const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); if (i < 0) return def; const v = args[i + 1]; args.splice(i, 2); return v; };
const port = +opt('--port', 9333);
const limitS = +opt('--limit', 120);
const waitS = +opt('--wait', 600);
if (!args[0]) { console.error('usage: node --experimental-websocket tools/cdp.js <steps.js> [out-dir] [--port N] [--limit S] [--wait S]'); process.exit(2); }
if (typeof WebSocket === 'undefined') { console.error('needs a global WebSocket: run node with --experimental-websocket (Node 20)'); process.exit(2); }
const steps = require(path.resolve(args[0]));
const out = path.resolve(args[1] || path.join(os.tmpdir(), 'cdp-out'));
fs.mkdirSync(out, { recursive: true });
const repo = path.resolve(__dirname, '..');

const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => fs.existsSync(p));
if (!CHROME) { console.error('Chrome not found'); process.exit(2); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- one Chrome at a time: the lock ----------
const LOCK = path.join(os.tmpdir(), 'ivan-cdp.lock');
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
// null when taken; 'again' after removing a stale lock; else the holder's { pid, started, limit, steps }
function tryLock() {
  try {
    const fd = fs.openSync(LOCK, 'wx');
    fs.writeSync(fd, JSON.stringify({ pid: process.pid, started: Date.now(), limit: limitS, steps: args[0] }));
    fs.closeSync(fd);
    return null;
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
  }
  let text = null, info = null, age = 0;
  try { text = fs.readFileSync(LOCK, 'utf8'); age = Date.now() - fs.statSync(LOCK).mtimeMs; } catch (e) { return 'again'; }
  try { info = JSON.parse(text); } catch (e) { /* being written, or broken */ }
  const stale = info ? !alive(info.pid) || Date.now() - info.started > (info.limit + 60) * 1000 : age > 5000;
  if (!stale) return info || { pid: '?', steps: '?' };
  // take a stale lock over only if it is still the same file (another waiter may have taken it meanwhile)
  try { if (fs.readFileSync(LOCK, 'utf8') === text) fs.unlinkSync(LOCK); } catch (e) { /* gone already */ }
  return 'again';
}
function releaseLock() {
  try { if (JSON.parse(fs.readFileSync(LOCK, 'utf8')).pid === process.pid) fs.unlinkSync(LOCK); } catch (e) { /* not ours, or gone */ }
}
async function acquireLock() {
  const t0 = Date.now();
  let told = false;
  for (;;) {
    const r = tryLock();
    if (r === null) return;
    if (r === 'again') continue;
    if (!told) { console.log('waiting for another tools/cdp.js run (pid ' + r.pid + ', ' + r.steps + ')'); told = true; }
    if (Date.now() - t0 > waitS * 1000) { console.error('gave up after waiting ' + waitS + ' s for the other run (lock ' + LOCK + ')'); process.exit(1); }
    await sleep(500);
  }
}
process.on('exit', releaseLock);

// Chrome and its GPU / renderer children: on Windows only taskkill /T takes them all
let chrome = null, profile = null;
let stopped = false;
function stop(code) {
  if (stopped) return;
  stopped = true;
  if (!chrome) process.exit(code);
  if (process.platform === 'win32') spawn('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  else chrome.kill('SIGKILL');
  setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 12, retryDelay: 150 }); } catch (e) { /* still locked after about 12 s */ } process.exit(code); }, 1500);
}
process.on('SIGINT', () => stop(130));
process.on('SIGTERM', () => stop(143));

(async () => {
  await acquireLock();
  profile = fs.mkdtempSync(path.join(os.tmpdir(), 'cdp-profile-'));
  chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + profile,
    '--enable-unsafe-swiftshader', '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
  setTimeout(() => { console.error('time limit of ' + limitS + ' s reached'); stop(1); }, limitS * 1000).unref();

  let tabs = null;
  for (let i = 0; i < 150 && !tabs; i++) {
    try { tabs = await (await fetch('http://127.0.0.1:' + port + '/json')).json(); } catch (e) { await sleep(200); }
  }
  const tab = tabs && tabs.find((t) => t.type === 'page');
  if (!tab) { console.error('Chrome did not start (port ' + port + ' busy?)'); stop(1); return; }
  const sockets = [];
  // a command to Chrome itself, not to a page
  const browser = async (method, params = {}) => {
    const ws = new WebSocket((await (await fetch('http://127.0.0.1:' + port + '/json/version')).json()).webSocketDebuggerUrl);
    sockets.push(ws);      // kept open: a browser context lives as long as the connection that made it
    await new Promise((r) => { ws.onopen = r; });
    const answer = new Promise((r) => { ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id === 1) r(d); }; });
    ws.send(JSON.stringify({ id: 1, method, params }));
    const d = await answer;
    if (d.error) throw new Error(method + ': ' + d.error.message);
    return d.result;
  };
  const connect = async (url) => {
  const ws = new WebSocket(url);
  sockets.push(ws);
  await new Promise((r) => { ws.onopen = r; });
  let id = 0;
  const pending = {};
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending[d.id]) { pending[d.id](d); delete pending[d.id]; }
    if (d.method === 'Runtime.exceptionThrown') {
      const x = d.params.exceptionDetails;
      console.log('PAGE EXCEPTION ' + ((x.exception && x.exception.description) || x.text).split('\n').slice(0, 3).join(' | '));
    }
    if (d.method === 'Runtime.consoleAPICalled' && (d.params.type === 'error' || d.params.type === 'warning')) {
      console.log('PAGE ' + d.params.type.toUpperCase() + ' ' + d.params.args.map((a) => a.value !== undefined ? a.value : a.description).join(' ').slice(0, 400));
    }
  };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Runtime.enable');
  await send('Page.enable');

  const api = {
    send, sleep,
    log: (...a) => console.log(...a),
    page: async (where, waitMs = 2500) => {
      const url = /^[a-z]+:/.test(where) ? where : 'file:///' + path.join(repo, where, 'index.html').replace(/\\/g, '/');
      await send('Page.navigate', { url });
      await sleep(waitMs);
    },
    phone: async (w, h) => {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
      await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      await send('Emulation.setEmitTouchEventsForMouse', { enabled: true, configuration: 'mobile' });
    },
    desktop: async (w, h) => {
      await send('Emulation.setTouchEmulationEnabled', { enabled: false });
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    },
    ev: async (expr) => {
      const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
      if (r.result.exceptionDetails) {
        const x = r.result.exceptionDetails;
        return 'EXC: ' + ((x.exception && x.exception.description) || x.text).split('\n')[0];
      }
      return r.result.result.value;
    },
    shot: async (name) => {
      const r = await send('Page.captureScreenshot', { format: 'png' });
      const file = path.join(out, name + '.png');
      fs.writeFileSync(file, Buffer.from(r.result.data, 'base64'));
      return file;
    },
    tap: async (x, y) => {
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    },
    click: async (x, y) => {
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
        await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
      }
    },
    key: async (key, code, modifiers = 0) => {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, modifiers });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, modifiers });
    },
    // a window of its own, so that it is drawn as if it were the only one, and a context of its own: localStorage is not shared
    tab: async () => {
      const { browserContextId } = await browser('Target.createBrowserContext');
      const { targetId } = await browser('Target.createTarget', { url: 'about:blank', browserContextId, newWindow: true });
      const b = await connect('ws://127.0.0.1:' + port + '/devtools/page/' + targetId);
      await b.send('Emulation.setFocusEmulationEnabled', { enabled: true });
      return b;
    }
  };
  return api;
  };
  const api = await connect(tab.webSocketDebuggerUrl);

  let code = 0;
  try { await steps(api); } catch (e) { console.log('STEPS FAILED ' + (e && e.stack || e)); code = 1; }
  console.log('screenshots: ' + out);
  for (const ws of sockets) ws.close();
  stop(code);
})();
