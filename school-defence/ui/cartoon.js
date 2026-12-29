'use strict';

// School Defence — the player of the cartoons (SPEC › The cartoons). Cartoon.show({ id: 'intro' | 'ending', done }) plays
// the scenes of data/cartoons.js over the whole page, like a comic strip: a picture with a line of text under it. A tap,
// Space or an arrow goes to the next scene, Skip (or Esc) ends the film; done() is called once at the end. game.js calls
// tick(dt) from its loop, so a hidden page stands still. Cartoon.frame(id, scene, t) shows one moment (the tools).
//
// How it draws: the background of a scene is painted once into two pictures (far and near), the next scene's while this
// one runs; the actors (Art.cast) are drawn every frame through the camera. The format of a scene: data/cartoons.js.

const Cartoon = (() => {
  const SAFE_W = 720,
    SAFE_H = 340; // the part of the world the camera always shows at zoom 1, art units
  const BACK_PIXELS = 3.2e6; // of one background picture at most
  const DEAF = 0.45,
    OUT = 0.35; // s: taps are not taken at the start of a film; the fade at its end
  const WIPE = { sponge: 0.95, zombie: 1.25, puff: 0.9, star: 0.55 }; // s of each way from scene to scene
  let root = null,
    cv = null,
    ctx = null,
    W = 0,
    H = 0,
    ratio = 1;
  let film = null,
    i = 0,
    t = 0,
    done = null,
    ending = 0,
    age = 0,
    clock = 0,
    heard = 0;
  let wipe = null,
    old = null,
    shots = new Map(),
    backs = new Map(),
    frozen = false;

  // ---------- tracks: a value, or [[time, value, ease], …] ----------
  const EASE = {
    l: (k) => k,
    s: (k) => k * k * (3 - 2 * k),
    i: (k) => k * k,
    o: (k) => 1 - (1 - k) * (1 - k),
    b: (k) => {
      const q = k - 1;
      return 1 + q * q * (2.9 * q + 1.9);
    },
    e: (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + Math.pow(2, -9 * k) * Math.sin((k * 8 - 0.75) * 2.0944)),
    d: (k) => {
      const n = 7.5625,
        d = 2.75;
      if (k < 1 / d) return n * k * k;
      if (k < 2 / d) {
        k -= 1.5 / d;
        return n * k * k + 0.75;
      }
      if (k < 2.5 / d) {
        k -= 2.25 / d;
        return n * k * k + 0.9375;
      }
      k -= 2.625 / d;
      return n * k * k + 0.984375;
    },
  };
  const isTrack = (v) => Array.isArray(v) && Array.isArray(v[0]);
  function mixed(a, b, k) {
    if (typeof b === 'number' && typeof a === 'number') return a + (b - a) * k;
    if (Array.isArray(b) && Array.isArray(a)) return b.map((v, n) => a[n] + (v - a[n]) * k);
    return k >= 1 ? b : a;
  }
  function at(v, time) {
    if (!isTrack(v)) return v;
    let a = v[0];
    if (time <= a[0]) return a[1];
    for (let n = 1; n < v.length; n++) {
      const b = v[n];
      if (time < b[0]) return b[2] === 'x' ? a[1] : mixed(a[1], b[1], (EASE[b[2]] || EASE.s)((time - a[0]) / Math.max(1e-6, b[0] - a[0])));
      a = b;
    }
    return a[1];
  }

  // ---------- the camera ----------
  function camera(sc, time) {
    let c = [0, 92, 1];
    if (sc.cam) c = isTrack(sc.cam) ? at(sc.cam, time) : sc.cam;
    let sx = 0,
      sy = 0;
    for (const [from, amp, len = 0.5] of sc.shake || [])
      if (time >= from && time < from + len) {
        const q = 1 - (time - from) / len;
        sx += Math.sin(time * 71) * amp * q;
        sy += Math.cos(time * 83) * amp * q;
      }
    return [c[0] + sx, c[1] + sy, c[2]];
  }
  const unit = () => Math.min(W / SAFE_W, H / SAFE_H);
  // px = a * world + e, for a layer that moves `par` as much as the camera; what a tall window has over the safe height goes
  // to the sky, a quarter of it to the ground
  function view(c, par = 1) {
    const z = 1 + (c[2] - 1) * par,
      a = unit() * z,
      u = unit() * c[2],
      y = c[1] + (H / u - SAFE_H / c[2]) * 0.25 - H / 2 / u;
    return [a, W / 2 - c[0] * par * a, H / 2 - (par === 1 ? y : -90 + (y + 90) * par) * a];
  }

  // ---------- the backgrounds ----------
  const PAR = { far: 0.45, near: 1, front: 1.35 };
  function paintBack(sc) {
    let b = backs.get(sc);
    if (b) return b;
    b = {};
    const d = Art.sceneBack[sc.back[0]],
      opts = sc.back[1] || {};
    for (const layer of ['far', 'near', 'front']) {
      if (!d || !d[layer]) continue;
      // the part of the world this layer ever shows, and the largest zoom it is seen at
      let x0 = 1e9,
        y0 = 1e9,
        x1 = -1e9,
        y1 = -1e9,
        big = 0;
      for (let n = 0; n <= 24; n++) {
        const [a, ex, ey] = view(camera(Object.assign({}, sc, { shake: null }), (sc.len * n) / 24), PAR[layer]);
        x0 = Math.min(x0, -ex / a);
        y0 = Math.min(y0, -ey / a);
        x1 = Math.max(x1, (W - ex) / a);
        y1 = Math.max(y1, (H - ey) / a);
        big = Math.max(big, a);
      }
      const m = sc.shake ? 16 : 2;
      x0 -= m;
      y0 -= m;
      x1 += m;
      y1 += m;
      const k = Math.min(big * ratio, Math.sqrt(BACK_PIXELS / ((x1 - x0) * (y1 - y0)))),
        c = document.createElement('canvas');
      c.width = Math.ceil((x1 - x0) * k);
      c.height = Math.ceil((y1 - y0) * k);
      const g = c.getContext('2d');
      g.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
      g.lineCap = g.lineJoin = 'round';
      d[layer](g, opts);
      b[layer] = { c, x0, y0, w: c.width / k, h: c.height / k };
    }
    backs.set(sc, b);
    return b;
  }
  function dropBacks(keep) {
    for (const [sc, b] of backs)
      if (!keep.includes(sc)) {
        for (const n in b) b[n].c.width = 0;
        backs.delete(sc);
      }
  }
  function blit(l, c, par) {
    if (!l) return;
    const [a, ex, ey] = view(c, par);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.drawImage(l.c, l.x0 * a + ex, l.y0 * a + ey, l.w * a, l.h * a);
  }

  // ---------- the actors ----------
  const hero = () => (Prefs.progress && Prefs.progress.look) || 'boy';
  // the way an actor has gone since the scene began, so that its feet do not slide
  function phase(A, time, o) {
    if (o.pace) return time * o.pace + (A.seed || 0) * 0.13;
    const n = 14;
    let way = 0,
      x = at(A.x, 0);
    if (!isTrack(A.x)) return (A.seed || 0) * 0.13;
    for (let q = 1; q <= n; q++) {
      const u = at(A.x, (time * q) / n);
      way += Math.abs(u - x);
      x = u;
    }
    return way / ((A.step || 44) * (o.s || 1)) + (A.seed || 0) * 0.13;
  }
  function actor(g, A, time, tick) {
    if ((A.in !== undefined && time < A.in) || (A.out !== undefined && time >= A.out)) return;
    const o = {};
    for (const n in A) o[n] = at(A[n], time);
    if (o.who === 'hero') o.look = hero();
    o.walk = o.walk === undefined ? phase(A, time, o) : o.walk;
    const f = Art.cast[o.who];
    if (!f) return;
    let face = o.face === undefined ? 1 : o.face;
    if (Math.abs(face) < 0.06) face = face < 0 ? -0.06 : 0.06;
    const s = o.s || 1;
    g.save();
    if (o.a !== undefined) {
      if (o.a <= 0) {
        g.restore();
        return;
      }
      g.globalAlpha *= Math.min(1, o.a);
    }
    g.translate(o.x || 0, o.y || 0);
    if (o.rot) g.rotate(o.rot);
    g.scale(s * Math.abs(face) * (o.sx || 1), s * (o.sy || 1));
    const mirror = face < 0 && !A.flat;
    Art.kit.figure(g, mirror, () => f(g, o, tick + (A.seed || 0) * 0.37));
    g.restore();
  }
  function world(g, sc, time, tick) {
    for (const A of sc.cast) actor(g, A, time, tick);
  }

  function picture(sc, time) {
    const b = paintBack(sc),
      c = camera(sc, time);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#1d4a3c';
    ctx.fillRect(0, 0, cv.width, cv.height);
    blit(b.far, c, PAR.far);
    blit(b.near, c, 1);
    const [a, ex, ey] = view(c),
      r = ratio;
    ctx.setTransform(a * r, 0, 0, a * r, ex * r, ey * r);
    ctx.lineCap = ctx.lineJoin = 'round';
    if (sc.photo) photo(sc, time);
    else world(ctx, sc, time, clock);
    blit(b.front, c, PAR.front);
    if (sc.flash && time >= sc.flash && time < sc.flash + 0.5) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = 'rgba(255,255,255,' + (1 - (time - sc.flash) / 0.5) + ')';
      ctx.fillRect(0, 0, cv.width, cv.height);
    }
  }

  // The framed photo of the ending: the scene `sc.photo` stopped at one moment, painted once.
  const PW = 470,
    PH = 262;
  function photo(sc, time) {
    let p = shots.get(sc);
    if (!p) {
      const from = film.find((s) => s.id === sc.photo[0]),
        k = Math.min(3, unit() * 1.5 * ratio),
        c = document.createElement('canvas'),
        z = 0.9;
      c.width = Math.round(PW * k);
      c.height = Math.round(PH * k);
      const g = c.getContext('2d'),
        d = Art.sceneBack[from.back[0]];
      g.setTransform(k * z, 0, 0, k * z, c.width / 2, c.height / 2 + 49 * k * z);
      g.lineCap = g.lineJoin = 'round';
      d.far(g, from.back[1] || {});
      d.near(g, from.back[1] || {});
      world(g, from, sc.photo[1], 7.3);
      shots.set(sc, (p = c));
    }
    const { box, celBox, line, C, INK } = Art.kit,
      q = Math.min(1, time / 0.5),
      drop = EASE.e(q);
    ctx.save();
    ctx.translate(0, -78 - (1 - Math.min(1, drop)) * 260);
    ctx.rotate((1 - drop) * 0.12 + (time < 2.2 ? Math.sin(time * 7) * 0.02 * Math.max(0, 1 - time / 2.2) : 0));
    line(ctx, 'M-120-152L0-196L120-152', 4, INK);
    ctx.fillStyle = 'rgba(70,38,92,0.22)';
    ctx.fillRect(-PW / 2 - 14, -PH / 2 - 8, PW + 40, PH + 76);
    celBox(ctx, -PW / 2 - 20, -PH / 2 - 20, PW + 40, PH + 80, 8, C.wood, 7, 3.4);
    box(ctx, -PW / 2 - 8, -PH / 2 - 8, PW + 16, PH + 16, 3, '#fff6dc', 2.8);
    ctx.drawImage(p, -PW / 2, -PH / 2, PW, PH);
    box(ctx, -PW / 2, -PH / 2, PW, PH, 1, null, 2.6);
    celBox(ctx, -132, PH / 2 + 15, 264, 36, 7, C.gold, 4, 2.8);
    const name = Prefs.progress.name;
    let size = 24;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = INK;
    do {
      ctx.font = '900 ' + size + 'px ui-rounded, "SF Pro Rounded", "Segoe UI", Roboto, "Noto Sans", system-ui, sans-serif';
      size--;
    } while (size > 11 && ctx.measureText(name).width > 236);
    ctx.fillText(name, 0, PH / 2 + 33.5);
    ctx.restore();
    world(ctx, sc, time, clock);
  }

  // ---------- from scene to scene ----------
  function startWipe(kind) {
    if (!WIPE[kind]) {
      wipe = null;
      return;
    }
    if (!old) old = document.createElement('canvas');
    old.width = cv.width;
    old.height = cv.height;
    old.getContext('2d').drawImage(cv, 0, 0);
    wipe = { kind, t: 0, len: WIPE[kind], last: 0 };
    if (kind === 'sponge') UiSounds.play('mop', { loud: true });
    if (kind === 'puff') UiSounds.play('push', { loud: true, pitch: 0.7 });
    if (kind === 'zombie') UiSounds.play('uuh', { loud: true, pitch: 0.7 });
  }
  // where the sponge is: down the board in four strokes
  function spongeAt(k) {
    const n = 4,
      q = Math.min(k, 0.9999) * n,
      row = Math.floor(q),
      u = EASE.s(q - row);
    return [cv.width * (row % 2 ? 1.08 - u * 1.16 : -0.08 + u * 1.16), (cv.height * (row + 0.5)) / n + Math.sin(u * 6) * cv.height * 0.02];
  }
  function drawWipe() {
    const k = Math.min(1, wipe.t / wipe.len),
      w = cv.width,
      h = cv.height,
      g = ctx,
      K = Art.kit;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    if (wipe.kind === 'sponge') {
      const o = old.getContext('2d'),
        th = h * 0.33;
      o.globalCompositeOperation = 'destination-out';
      o.lineCap = o.lineJoin = 'round';
      o.lineWidth = th;
      o.beginPath();
      for (let q = wipe.last; ; q = Math.min(k, q + 0.006)) {
        const p = spongeAt(q);
        o.lineTo(p[0], p[1]);
        if (q >= k) break;
      }
      o.stroke();
      o.globalCompositeOperation = 'source-over';
      g.drawImage(old, 0, 0);
      // the wet trail and the bubbles behind it
      const p = spongeAt(k),
        s = h / 190;
      for (let n = 1; n < 12; n++) {
        const q = spongeAt(Math.max(0, k - n * 0.013));
        K.oval(
          g,
          q[0] + Math.sin(n * 5 + k * 40) * th * 0.28,
          q[1] + Math.cos(n * 7) * th * 0.4,
          (13 - n) * s * 0.75,
          undefined,
          'rgba(255,255,255,0.75)',
          2 * s,
          0,
          'rgba(120,190,225,0.9)',
        );
      }
      g.save();
      g.translate(p[0], p[1]);
      g.rotate(Math.sin(k * 25) * 0.25 - 0.1);
      g.scale(s, s);
      K.celBox(g, -46, -27, 92, 54, 13, '#ffd24a', 8, 4);
      for (let n = 0; n < 9; n++) K.oval(g, -34 + (n % 5) * 17, -13 + (n % 3) * 13, 3.5 + (n % 2) * 2, undefined, '#d99f20', 0);
      g.restore();
      wipe.last = k;
    } else if (wipe.kind === 'zombie') {
      // a sleeper walks by right before our eyes and draws the next picture behind him
      const s = h / 112,
        x = w + 70 * s - k * (w + 140 * s);
      if (x > 0) g.drawImage(old, 0, 0, x, h, 0, 0, x, h);
      g.save();
      g.translate(x, h * 1.13);
      g.scale(s, s);
      g.lineCap = g.lineJoin = 'round';
      Art.zombie(g, 'walker', { t: clock, act: 'walk', walk: k * 2.4, seed: 4, look: 'sleeper', armour: 1, flags: {}, noShadow: true });
      g.restore();
    } else if (wipe.kind === 'puff') {
      // a sneeze covers everything
      const q = k < 0.5 ? EASE.o(k * 2) : 1 - EASE.i((k - 0.5) * 2);
      if (k < 0.5) g.drawImage(old, 0, 0);
      for (const [c, z] of [
        ['#ff9dc6', 1.1],
        ['#ffd9e8', 0.96],
        ['#fff3f8', 0.74],
      ]) {
        g.fillStyle = c;
        g.beginPath();
        for (let n = 0; n < 20; n++) {
          const cx = ((n % 5) + 0.5) * w * 0.2 + (Math.floor(n / 5) % 2 ? w * 0.06 : -w * 0.04),
            cy = (Math.floor(n / 5) + 0.5) * h * 0.25,
            r = Math.max(0, q * 1.3 - K.rnd(n, 3) * 0.5) * w * 0.17 * z;
          g.moveTo(cx + r, cy);
          g.arc(cx, cy, r, 0, 7);
        }
        g.fill();
      }
    } else {
      // the new picture opens in a star
      const r = EASE.i(k) * Math.hypot(w, h) * 1.05 + 4;
      g.save();
      g.beginPath();
      g.rect(0, 0, w, h);
      for (let n = 0; n <= 10; n++) {
        const a = -Math.PI / 2 + (n * Math.PI) / 5 + k * 0.6,
          q = n % 2 ? r * 0.52 : r;
        g[n ? 'lineTo' : 'moveTo'](w / 2 + Math.cos(a) * q, h / 2 + Math.sin(a) * q);
      }
      g.closePath();
      g.save();
      g.clip('evenodd');
      g.drawImage(old, 0, 0);
      g.restore();
      g.beginPath();
      for (let n = 0; n < 10; n++) {
        const a = -Math.PI / 2 + (n * Math.PI) / 5 + k * 0.6,
          q = n % 2 ? r * 0.52 : r;
        g.lineTo(w / 2 + Math.cos(a) * q, h / 2 + Math.sin(a) * q);
      }
      g.closePath();
      g.lineJoin = 'round';
      g.lineWidth = h * 0.05;
      g.strokeStyle = '#ffc93c';
      g.stroke();
      g.lineWidth = h * 0.014;
      g.strokeStyle = '#35263f';
      g.stroke();
      g.restore();
    }
  }

  // ---------- the page ----------
  function build() {
    root = document.createElement('div');
    root.id = 'cartoon';
    root.hidden = true;
    root.innerHTML =
      '<div class="ctPanel"><canvas></canvas></div>' +
      '<div class="ctBand"><p class="ctText" aria-live="polite"></p><div class="ctDots" aria-hidden="true"></div></div>' +
      '<button type="button" class="btn ctSkip"></button>';
    document.body.appendChild(root);
    cv = root.querySelector('canvas');
    ctx = cv.getContext('2d', { alpha: false });
    root.addEventListener('click', (e) => {
      if (e.target.closest('.ctSkip')) {
        UiSounds.tap(null);
        finish();
      } else next(true);
    });
    window.addEventListener('resize', () => {
      if (film) size();
    });
  }
  function size() {
    const r = cv.parentNode.getBoundingClientRect();
    if (!r.width || !r.height) return;
    W = r.width;
    H = r.height;
    ratio = Util.canvasScale(W, H, 1600 * 900 * 2);
    cv.width = Math.round(W * ratio);
    cv.height = Math.round(H * ratio);
    wipe = null;
    dropBacks([]);
    shots.clear();
    draw();
  }
  function caption() {
    const sc = film[i],
      n = root.querySelector('.ctText'),
      s = sc.text ? sc.text(Prefs.progress.name) : '';
    n.textContent = s;
    n.classList.remove('in');
    void n.offsetWidth;
    n.classList.add('in');
    root.querySelector('.ctDots').innerHTML = film.map((x, k) => '<i class="' + (k < i ? 'was' : k === i ? 'now' : '') + '"></i>').join('');
  }
  function open(id, cb) {
    if (!root) build();
    film = CARTOONS[id];
    done = cb || null;
    i = 0;
    t = 0;
    age = 0;
    ending = 0;
    heard = -1;
    clock = 0;
    wipe = null;
    frozen = false;
    shots.clear();
    root.hidden = false;
    root.querySelector('.ctSkip').innerHTML = tr('Skip') + ' ▶';
    root.style.opacity = '';
    caption();
    size();
  }
  function show(o) {
    if (!CARTOONS[o.id]) {
      if (o.done) o.done();
      return;
    }
    open(o.id, o.done);
    enter();
  }
  function enter() {
    const sc = film[i];
    if (sc.music !== undefined) Sfx.music(sc.music);
  }
  function hide() {
    if (!film) return;
    film = null;
    done = null;
    root.hidden = true;
    dropBacks([]);
    shots.clear();
    if (old) old.width = 0;
    cv.width = cv.height = 1;
  }
  function finish() {
    if (!film || ending < 0) return;
    const f = done;
    ending = -1;
    done = null;
    if (f) f();
    else hide();
  }
  function next(byHand) {
    if (!film || frozen || ending || (byHand && age < DEAF)) return;
    if (i >= film.length - 1) {
      ending = 0.001;
      return;
    }
    if (byHand) UiSounds.play('tap', { loud: true });
    draw();
    const kind = film[i].wipe;
    i++;
    t = 0;
    heard = -1;
    startWipe(kind);
    caption();
    enter();
    dropBacks([film[i]]);
  }
  function sounds(from, to) {
    for (const [when, name, vol, pitch] of film[i].sounds || [])
      if (when > from && when <= to) UiSounds.play(name, { loud: true, vol, pitch });
  }

  function draw() {
    if (!film || !W) return;
    picture(film[i], Math.min(t, film[i].len));
    if (wipe) drawWipe();
    if (ending > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = 'rgba(29,74,60,' + Math.min(1, ending / OUT) + ')';
      ctx.fillRect(0, 0, cv.width, cv.height);
    }
  }
  // called by the main loop with the time of a frame in s
  function tick(dt) {
    if (!film || frozen) return;
    dt = Math.min(dt, 0.06);
    age += dt;
    clock += dt;
    if (ending) {
      ending += dt;
      draw();
      if (ending > OUT) finish();
      return;
    }
    if (wipe) {
      wipe.t += dt;
      if (wipe.t >= wipe.len) {
        wipe = null;
      }
    }
    const was = heard;
    t += dt;
    heard = t;
    sounds(was, t);
    if (!film) return;
    if (t >= film[i].len) next(false);
    draw();
    // the next background is painted in a quiet moment: once the picture stands, well before it is needed
    if (!wipe && t > 0.8 && film && i + 1 < film.length && !backs.has(film[i + 1])) paintBack(film[i + 1]);
  }
  // a key while a film runs; true: it was ours
  function key(code, again) {
    if (!film) return false;
    if (again) return true;
    if (code === 'Escape') {
      finish();
      return true;
    }
    if (code === 'Space' || code === 'Enter' || code === 'NumpadEnter' || code === 'ArrowRight') {
      if (document.activeElement && document.activeElement.matches('.ctSkip:focus-visible')) finish();
      else next(true);
      return true;
    }
    return false;
  }
  function frame(id, n, time, over) {
    if (film !== CARTOONS[id]) open(id, null);
    frozen = true;
    if (i !== n) {
      i = n;
      dropBacks([]);
      caption();
    }
    t = time;
    clock = time + n * 3.1;
    wipe = null;
    if (over) {
      i = n - 1;
      t = film[i].len;
      draw();
      i = n;
      t = time;
      startWipe(film[n - 1].wipe);
      if (wipe) wipe.t = time;
    }
    draw();
  }

  return {
    show,
    hide,
    tick,
    key,
    frame,
    next,
    at,
    get open() {
      return !!film;
    },
    get scene() {
      return i;
    },
    get time() {
      return t;
    },
  };
})();
