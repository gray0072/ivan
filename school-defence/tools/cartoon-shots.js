'use strict';

// School Defence — both cartoons frame by frame, a steps file for tools/cdp.js: a real screenshot of the page every 1.5 s
// of a film, put together into contact sheets <film>-<lang>-<width>.png with the scene and the second on each frame.
//   node --experimental-websocket tools/cdp.js school-defence/tools/cartoon-shots.js <out-dir> --port 9343 --limit 500
// English at 873 × 393, Russian and Swedish at 740 × 360, English at 1366 × 768. It also checks the line of text (one
// line, not cut), the Skip button (40 px at least) and plays the way of a new player by real taps: 0 problems expected.
// One film, scene, or a finer step:  FILMS=intro SCENES=fair STEP=0.4 SIZES=873x393 LANGS=en COLS=4 before the command.
// WIPES=1: the ways from scene to scene. PERF=1: only how long a frame takes. PAGE=file:///…/index.html: another copy.

const fs = require('fs'),
  path = require('path');
const RUNS = [
  [873, 393, 1, ['en']],
  [740, 360, 1, ['ru', 'sv']],
  [1366, 768, 0, ['en']],
];

module.exports = async ({ send, page, phone, desktop, ev, shot, tap, key, sleep, log }) => {
  await send('Page.addScriptToEvaluateOnNewDocument', { source: fs.readFileSync(path.join(__dirname, 'fixtures.js'), 'utf8') });
  const list = (k) => (process.env[k] ? process.env[k].split(',') : null),
    step = +(process.env.STEP || 1.5),
    cols = +(process.env.COLS || 4);
  const sizes = list('SIZES'),
    langs = list('LANGS'),
    films = list('FILMS') || ['intro', 'ending'],
    only = list('SCENES');
  const where = process.env.PAGE || 'school-defence';
  let bad = 0;
  const problem = (s) => {
    bad++;
    log('PROBLEM ' + s);
  };
  const open = async (lang) => {
    await page(where, 900);
    await ev(
      `I18N.set('${lang}', false);
      Prefs.progress.name = { en: 'Captain Pancake', ru: 'Капитан Пельмень', sv: 'Agent Knäckebröd' }['${lang}'];
      Prefs.progress.look = '${lang === 'ru' ? 'boy' : 'girl'}';
      Prefs.locked = true; Flow.run = () => {}; Flow.hide(); 0`,
    );
  };
  const sheets = [];
  if (process.env.PERF) {
    await perf({ ev, log, phone, open, films, send });
    return;
  }

  for (const [w, h, isPhone, own] of RUNS) {
    if (sizes && !sizes.includes(w + 'x' + h)) continue;
    for (const lang of langs || own) {
      await (isPhone ? phone(w, h) : desktop(w, h));
      await open(lang);
      for (const film of films) {
        const scenes = await ev(`CARTOONS['${film}'].map((s) => [s.id, s.len, s.wipe || ''])`);
        if (!Array.isArray(scenes)) {
          problem('no film ' + film + ': ' + scenes);
          continue;
        }
        const frames = [];
        for (let n = 0; n < scenes.length; n++) {
          const [id, len, wipe] = scenes[n];
          if (only && !only.includes(id)) continue;
          const times = [];
          if (process.env.WIPES) {
            if (wipe && n + 1 < scenes.length) for (const q of [0.12, 0.3, 0.5, 0.75]) times.push([n + 1, q, wipe]);
          } else for (let t = step > 1 ? 0.9 : 0.05; t < len; t += step) times.push([n, +t.toFixed(2)]);
          for (const [scene, t, over] of times) {
            const r =
              await ev(`(Cartoon.frame('${film}', ${scene}, ${t}${over ? ', true' : ''}),
              document.getAnimations().forEach((a) => a.finish()), (() => {
              const n = document.querySelector('.ctText'), b = document.querySelector('.ctSkip').getBoundingClientRect();
              const lh = parseFloat(getComputedStyle(n).lineHeight);
              return [Math.round(n.scrollHeight / lh), n.scrollWidth > n.clientWidth + 1,
                Math.round(b.width), Math.round(b.height)]; })())`);
            if (!Array.isArray(r)) problem(`${film} ${id} ${t}: ${r}`);
            else if (t < step + 1 && (r[1] || r[0] > 1 || r[2] < 40 || r[3] < 40))
              problem(`${film} ${id} ${lang} ${w}: the text takes ${r[0]} lines, cut ${r[1]}, Skip ${r[2]} × ${r[3]}`);
            const s = await send('Page.captureScreenshot', {
              format: 'jpeg',
              quality: 88,
              clip: { x: 0, y: 0, width: w, height: h, scale: isPhone ? 0.42 * (cols < 4 ? 1.4 : 1) : 0.38 },
            });
            frames.push([(over ? '→ ' + over : id) + ' ' + t, 'data:image/jpeg;base64,' + s.result.data]);
          }
        }
        const part = only || process.env.WIPES ? cols * 7 : 1e9; // a close look comes in several sheets
        for (let k = 0; k < frames.length; k += part)
          sheets.push([[film, lang, w].join('-') + (part < 1e9 ? '-' + (k / part + 1) : ''), frames.slice(k, k + part)]);
      }
    }
  }
  for (const [name, frames] of sheets) {
    if (!frames.length) continue;
    await desktop(1760, 600);
    await page('about:blank', 50);
    const height =
      await ev(`(async () => {
        document.body.style.cssText = 'margin:0;background:#2b2a3d;display:grid;gap:6px;padding:6px';
        document.body.style.gridTemplateColumns = 'repeat(${cols},1fr)';
        const list = ${JSON.stringify(frames)};
        for (const [t, src] of list) {
          const d = document.createElement('div'), i = new Image(), b = document.createElement('b');
          d.style.cssText = 'position:relative;font:700 15px sans-serif';
          i.src = src;
          i.style.cssText = 'width:100%;display:block';
          b.textContent = t;
          b.style.cssText = 'position:absolute;left:0;top:0;background:#000b;color:#fff;padding:1px 6px';
          d.append(i, b);
          document.body.append(d);
          await i.decode();
        }
        return document.documentElement.scrollHeight; })()`);
    await desktop(1760, height);
    await sleep(100);
    await shot(name);
  }

  if (!only && !films.includes('none') && !sizes && !process.env.WIPES) {
    // a new player: Play, the hero, the intro by taps, the calendar; then Skip, Space, Esc and a hidden page
    await phone(873, 393);
    await page(where, 900);
    await ev(`localStorage.removeItem('schoolDefence.progress.v1')`);
    await page(where, 900);
    await ev(`I18N.set('en', false)`);
    const is = async (what, js) => {
      const v = await ev(js);
      if (v !== true) problem('taps: ' + what + ' (' + v + ')');
    };
    const press = async (sel) => {
      const p = await ev(
        `(() => { const r = document.querySelector('${sel}').getBoundingClientRect();
          return [r.left + r.width / 2, r.top + r.height / 2]; })()`,
      );
      await tap(p[0], p[1]);
      await sleep(250);
    };
    await press('#start [data-act="play"]');
    await press('#hero [data-act="done"]');
    await is('the intro starts after the pick of the hero', 'Flow.screen === "cartoon" && Cartoon.open && Cartoon.scene === 0');
    await sleep(700);
    for (let n = 1; n < 6; n++) {
      await tap(300, 200);
      await sleep(300);
      await is('a tap goes to scene ' + (n + 1), 'Cartoon.scene === ' + n);
    }
    await tap(300, 200);
    await sleep(1300);
    await is(
      'after the last one the calendar',
      'Flow.screen === "calendar" && !Cartoon.open && document.getElementById("cartoon").hidden && Prefs.progress.seen.intro === true',
    );
    await ev('Flow.toStart()');
    await sleep(200);
    await press('#start [data-act="film"]');
    await is('watch again', 'Cartoon.open && Cartoon.scene === 0');
    await sleep(600);
    await key(' ', 'Space');
    await sleep(200);
    await is('Space goes on', 'Cartoon.scene === 1');
    await ev('Flow.hide()');
    const t0 = await ev('Cartoon.time');
    await sleep(400);
    await is('a hidden page stands still', `Cartoon.time === ${t0}`);
    await ev('Flow.run()');
    await press('.ctSkip');
    await sleep(200);
    await is('Skip goes back to the start screen', 'Flow.screen === "start" && !Cartoon.open');
    await ev('Flow.ending()');
    await sleep(200);
    await key('Escape', 'Escape');
    await sleep(200);
    await is(
      'Esc skips the ending, then the calendar',
      'Flow.screen === "calendar" && Prefs.progress.seen.ending === true && !Cartoon.open',
    );
  }
  log(sheets.length + ' sheets, ' + bad + ' problems');
  if (bad) process.exitCode = 1;
};

// ms of a frame on a phone's canvas (873 × 393 at 2), the drawing forced to end by reading a pixel
async function perf({ ev, log, phone, open, films, send }) {
  await phone(873, 393);
  await open('en');
  for (const film of films)
    for (const [n, id, len] of await ev(`CARTOONS['${film}'].map((s, n) => [n, s.id, s.len])`)) {
      const r = await ev(`(() => {
      const a = [], one = (t) => {
        const b = performance.now();
        Cartoon.frame('${film}', ${n}, t);
        const js = performance.now() - b;
        document.querySelector('#cartoon canvas').getContext('2d').getImageData(0, 0, 1, 1);
        return [performance.now() - b, js, t];
      };
      const first = one(0.01)[0];
      for (let t = 0.02; t < ${len}; t += 0.2) a.push(one(t));
      a.sort((p, q) => p[0] - q[0]);
      const m = a[a.length >> 1];
      return [first, m[1], m[0], a[Math.floor(a.length * 0.95)][0], a[a.length - 1][2]].map((v) => +v.toFixed(1));
    })()`);
      log(`${film} ${id}: first ${r[0]} ms, script ${r[1]}, with the pixels ${r[2]}, 95 % ${r[3]}, slowest at ${r[4]} s`);
    }
}
