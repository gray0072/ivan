'use strict';

// ============================================================
// Aeropilot — the toolbox of the 3D world: the shared materials
// (flat colours in the vertices; the colour's alpha says how much
// a face shines by itself), Kit.Builder that joins many coloured
// primitives into one geometry (one draw call), Kit.pool for
// things that move (one instanced mesh per model, filled again
// each frame without making anything new).
// ============================================================

const Kit = (() => {
  // shared by every material: changed once a frame by Sky3D / Scene3D
  const U = {
    uTime: { value: 0 },
    uNight: { value: 0 },                         // 0 day … 1 night: how much the windows and lamps shine
    uSunV: { value: new THREE.Vector3(0, 1, 0) },  // the sun's direction in the camera's space
    uSunFog: { value: new THREE.Color(0xffffff) }  // the colour of the haze towards the sun
  };
  // the alpha of a vertex colour: GLOW.none = lit by the sun only, .night = shines when it is dark, .always = shines day and night
  const GLOW = { none: 255, night: 0, always: 128 };

  // the haze towards the sun is warmer; a face with a low alpha shines
  function patch(m, extra) {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      s.fragmentShader = 'uniform float uNight, uTime; uniform vec3 uSunV, uSunFog;\n' + s.fragmentShader
        .replace('#include <emissivemap_fragment>', `
          #ifdef USE_COLOR_ALPHA
            float glowA = 1.0 - vColor.a;
            totalEmissiveRadiance += vColor.rgb * (glowA > 0.75 ? uNight * 1.15 : glowA > 0.25 ? 0.75 : 0.0);
            diffuseColor.a = 1.0;
          #endif`)
        .replace('#include <output_fragment>', `#include <output_fragment>
          // very bright colours keep their hue: the yellow of the plane does not burn out
          float topC = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
          if (topC > 0.82) gl_FragColor.rgb *= (0.82 + 0.18 * (1.0 - exp((0.82 - topC) * 4.0))) / topC;`)
        .replace('#include <fog_fragment>', `
          #ifdef USE_FOG
            float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
            vec3 toEye = normalize(vViewPosition);
            float toSun = max(0.0, dot(-toEye, uSunV));
            gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogColor, uSunFog, toSun * toSun * toSun * 0.8), fogFactor);
          #endif`);
      if (extra) extra(s);
    };
    if (extra) m.customProgramCacheKey = () => extra.key;
    return m;
  }

  const lit = patch(new THREE.MeshLambertMaterial({ vertexColors: true }));
  const litTwo = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  // the earned paints of metal (PAINTS: shine): the sun glints on it, a band of light runs over it again and again
  const glint = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <output_fragment>', `#include <output_fragment>
          gl_FragColor.rgb += vec3(1.0, 0.97, 0.86) * 0.75 * pow(max(0.0, sin(dot(vViewPosition, vec3(0.3, 0.12, 0.1)) - uTime * 1.7)), 28.0);`); };
  glint.key = 'metal';
  const metal = patch(new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0xfff2c8, shininess: 16 }), glint);
  // shines by itself, no light: tracers, the next ring, lamps
  const bright = new THREE.MeshBasicMaterial({ vertexColors: true });
  // adds light: searchlights, glows; black is invisible
  const add = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  // half transparent, unlit: shadows, the arrows of the approach, the propeller's disc
  const soft = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
  const dark = new THREE.MeshBasicMaterial({ color: 0x0a1a30, transparent: true, opacity: 0.32, depthWrite: false });

  // ---------- the primitives: lists of triangles, made once ----------
  const PRIMS = {};
  function fromGeometry(g) {
    const n = g.index ? g.toNonIndexed() : g;
    return new Float32Array(n.attributes.position.array);
  }
  function prim(name) {
    if (PRIMS[name]) return PRIMS[name];
    const n = +(/\d+$/.exec(name) || [8])[0], kind = name.replace(/\d+$/, '');
    let g;
    if (kind === 'box') g = new THREE.BoxGeometry(1, 1, 1);                                          // its middle at 0
    else if (kind === 'cube') g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);               // stands on 0
    else if (kind === 'cone') g = new THREE.ConeGeometry(1, 1, n, 1, true).translate(0, 0.5, 0);
    else if (kind === 'cyl') g = new THREE.CylinderGeometry(1, 1, 1, n, 1, false).translate(0, 0.5, 0);
    else if (kind === 'tube') g = new THREE.CylinderGeometry(1, 1, 1, n, 1, true).translate(0, 0.5, 0);
    else if (kind === 'taper') g = new THREE.CylinderGeometry(0.68, 1, 1, n, 1, true).translate(0, 0.5, 0);
    else if (kind === 'ico') g = new THREE.IcosahedronGeometry(1, 0);
    else if (kind === 'ball') g = new THREE.SphereGeometry(1, n, Math.max(4, Math.round(n * 0.7)));
    else if (kind === 'dome') g = new THREE.SphereGeometry(1, n, 4, 0, TAU, 0, Math.PI / 2);
    else if (kind === 'octa') g = new THREE.OctahedronGeometry(1, 0);
    else if (kind === 'torus') g = new THREE.TorusGeometry(1, 0.18, 6, n);
    else if (kind === 'disc') g = new THREE.CircleGeometry(1, n).rotateX(-Math.PI / 2);
    else if (kind === 'quad') g = new THREE.PlaneGeometry(1, 1);                                     // looks to +z
    else if (kind === 'gable') {                                                                    // a roof: the ridge along z
      const a = [-0.5, 0, -0.5], b = [0.5, 0, -0.5], c = [0.5, 0, 0.5], d = [-0.5, 0, 0.5], e = [0, 1, -0.5], f = [0, 1, 0.5];
      return (PRIMS[name] = new Float32Array([].concat(d, c, f, b, a, e, c, b, e, c, e, f, a, d, f, a, f, e)));
    }
    return (PRIMS[name] = fromGeometry(g));
  }

  const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(0, 0, 0, 'YXZ'), s3 = new THREE.Vector3();

  class Builder {
    constructor(cap) {
      this.n = 0;
      this.pos = new Float32Array((cap || 600) * 3);
      this.nor = new Int8Array((cap || 600) * 4);
      this.col = new Uint8Array((cap || 600) * 4);
      this.base = new THREE.Matrix4();
      this.jit = 0.05;                    // each face a little lighter or darker: the look of painted wood
      this.seed = 7;
    }
    grow(add) {
      const need = this.n + add;
      if (need * 3 <= this.pos.length) return;
      const cap = Math.max(need, Math.ceil(this.n * 1.7));
      const p = new Float32Array(cap * 3), n = new Int8Array(cap * 4), c = new Uint8Array(cap * 4);
      p.set(this.pos); n.set(this.nor); c.set(this.col);
      this.pos = p; this.nor = n; this.col = c;
    }
    // where the next primitives stand: a place, a heading (as the plane's), a size
    at(x, y, z, heading, size) {
      this.base.compose(v3.set(x || 0, y || 0, z || 0), q4.setFromEuler(e3.set(0, -(heading || 0), 0)), s3.setScalar(size || 1));
      return this;
    }
    tri(ax, ay, az, bx, by, bz, cx, cy, cz, color, glow) {
      this.grow(3);
      const ux = bx - ax, uy = by - ay, uz = bz - az, wx = cx - ax, wy = cy - ay, wz = cz - az;
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      const l = 127 / (Math.hypot(nx, ny, nz) || 1);
      nx *= l; ny *= l; nz *= l;
      this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff;
      const k = 1 + this.jit * ((this.seed >> 8) % 200 / 100 - 1);
      const r = Math.min(255, ((color >> 16) & 255) * k), g = Math.min(255, ((color >> 8) & 255) * k), b = Math.min(255, (color & 255) * k), a = glow === undefined ? 255 : glow;
      const P3 = this.pos, N = this.nor, C = this.col;
      let i = this.n * 3, j = this.n * 4;
      P3[i] = ax; P3[i + 1] = ay; P3[i + 2] = az; P3[i + 3] = bx; P3[i + 4] = by; P3[i + 5] = bz; P3[i + 6] = cx; P3[i + 7] = cy; P3[i + 8] = cz;
      for (let q = 0; q < 3; q++, j += 4) { N[j] = nx; N[j + 1] = ny; N[j + 2] = nz; C[j] = r; C[j + 1] = g; C[j + 2] = b; C[j + 3] = a; }
      this.n += 3;
    }
    // a triangle in the place of at()
    face(a, b, c, color, glow) {
      const e = this.base.elements;
      const X = (p) => e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], Y = (p) => e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], Z = (p) => e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14];
      this.tri(X(a), Y(a), Z(a), X(b), Y(b), Z(b), X(c), Y(c), Z(c), color, glow);
      return this;
    }
    quad(a, b, c, d, color, glow) { return this.face(a, b, c, color, glow).face(a, c, d, color, glow); }
    // a primitive: name, colour, its place, its size, its turn (radians: rx, ry as a heading, rz), glow
    add(name, color, x, y, z, sx, sy, sz, rx, ry, rz, glow) {
      const p = prim(name);
      if (sy === undefined) sy = sx;
      if (sz === undefined) sz = sx;
      m4.compose(v3.set(x, y, z), q4.setFromEuler(e3.set(rx || 0, -(ry || 0), rz || 0)), s3.set(sx, sy, sz)).premultiply(this.base);
      const e = m4.elements, flip = sx * sy * sz < 0;
      this.grow(p.length / 3);
      for (let i = 0; i < p.length; i += 9) {
        const b = flip ? i + 6 : i + 3, c = flip ? i + 3 : i + 6;
        const ax = p[i], ay = p[i + 1], az = p[i + 2], bx = p[b], by = p[b + 1], bz = p[b + 2], cx = p[c], cy = p[c + 1], cz = p[c + 2];
        const col = typeof color === 'function' ? color(i / 9, (ax + bx + cx) / 3, (ay + by + cy) / 3, (az + bz + cz) / 3) : color;
        if (col < 0) continue;
        this.tri(e[0] * ax + e[4] * ay + e[8] * az + e[12], e[1] * ax + e[5] * ay + e[9] * az + e[13], e[2] * ax + e[6] * ay + e[10] * az + e[14],
          e[0] * bx + e[4] * by + e[8] * bz + e[12], e[1] * bx + e[5] * by + e[9] * bz + e[13], e[2] * bx + e[6] * by + e[10] * bz + e[14],
          e[0] * cx + e[4] * cy + e[8] * cz + e[12], e[1] * cx + e[5] * cy + e[9] * cz + e[13], e[2] * cx + e[6] * cy + e[10] * cz + e[14], col, glow);
      }
      return this;
    }
    // a body drawn over oval ribs along z: rings [{ z, w, h, y, x }], n corners; color: a number or (ring, corner) => number
    loft(rings, n, color, glow) {
      const pt = (r, k) => { const a = (k + 0.5) / n * TAU; return [(r.x || 0) + Math.sin(a) * r.w, (r.y || 0) + Math.cos(a) * r.h, r.z]; };
      for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) {
        const a = pt(rings[i], k), b = pt(rings[i], k + 1), c = pt(rings[i + 1], k + 1), d = pt(rings[i + 1], k), col = typeof color === 'function' ? color(i, k) : color;
        if (rings[i].w > 0.001) this.face(a, c, b, col, glow);
        if (rings[i + 1].w > 0.001) this.face(a, d, c, col, glow);
      }
      return this;
    }
    // a bar from one point to another
    bar(color, x0, y0, z0, x1, y1, z1, w, glow) {
      const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, l = Math.hypot(dx, dy, dz) || 1;
      return this.add('box', color, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, w, w, l, -Math.asin(dy / l), -Math.atan2(dx, dz), 0, glow);
    }
    build() {
      const g = new THREE.BufferGeometry(), n = this.n;
      g.setAttribute('position', new THREE.BufferAttribute(this.pos.slice(0, n * 3), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(this.nor.slice(0, n * 4), 4, true));
      g.setAttribute('color', new THREE.BufferAttribute(this.col.slice(0, n * 4), 4, true));
      g.computeBoundingSphere();
      return g;
    }
    mesh(material) { const m = new THREE.Mesh(this.build(), material || lit); m.matrixAutoUpdate = false; m.updateMatrix(); return m; }
  }

  // ---------- pools of moving things ----------
  const pools = [], white = new THREE.Color(1, 1, 1);
  // colored: put() is followed by tint(). Every pool has the colours all the same: three.js r147 does not tell the two kinds apart in one material
  function pool(geometry, material, cap, colored) {
    const mesh = new THREE.InstancedMesh(geometry, material, cap);
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.count = 0;
    mesh.visible = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0, white); mesh.instanceColor.array.fill(1); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    const A = mesh.instanceMatrix.array, C = colored ? mesh.instanceColor.array : null;
    const o = {
      mesh, n: 0, cap,
      // a place, a turn (heading, pitch, roll as the plane's), a size
      put(x, y, z, heading, pitch, roll, sx, sy, sz) {
        if (o.n >= cap) return o;
        const ch = Math.cos(heading || 0), sh = Math.sin(heading || 0), cp = Math.cos(pitch || 0), sp = Math.sin(pitch || 0), cr = Math.cos(roll || 0), sr = Math.sin(roll || 0);
        if (sx === undefined) sx = 1;
        if (sy === undefined) sy = sx;
        if (sz === undefined) sz = sx;
        // columns: right, up, back of a body that looks to (sin h cos p, sin p, −cos h cos p)
        const i = o.n++ * 16;
        const rx = ch, rz = sh, ux0 = -sh * sp, uy0 = cp, uz0 = ch * sp;
        A[i] = (rx * cr - ux0 * sr) * sx; A[i + 1] = -uy0 * sr * sx; A[i + 2] = (rz * cr - uz0 * sr) * sx; A[i + 3] = 0;
        A[i + 4] = (rx * sr + ux0 * cr) * sy; A[i + 5] = uy0 * cr * sy; A[i + 6] = (rz * sr + uz0 * cr) * sy; A[i + 7] = 0;
        A[i + 8] = -sh * cp * sz; A[i + 9] = -sp * sz; A[i + 10] = ch * cp * sz; A[i + 11] = 0;
        A[i + 12] = x; A[i + 13] = y; A[i + 14] = z; A[i + 15] = 1;
        return o;
      },
      // the colour of the last one put (multiplies the model's own)
      tint(r, g, b) { if (C && o.n) { const i = (o.n - 1) * 3; C[i] = r; C[i + 1] = g; C[i + 2] = b; } return o; },
      begin() { o.n = 0; },
      end() {
        mesh.count = o.n;
        mesh.visible = o.n > 0;
        if (!o.n) return;
        mesh.instanceMatrix.updateRange.count = o.n * 16;
        mesh.instanceMatrix.needsUpdate = true;
        if (C) { mesh.instanceColor.updateRange.count = o.n * 3; mesh.instanceColor.needsUpdate = true; }
      }
    };
    pools.push(o);
    return o;
  }

  // a mix of two colours given as numbers
  function mix(a, b, k) {
    const f = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k) << s;
    return f(16) | f(8) | f(0);
  }

  return { U, GLOW, lit, litTwo, metal, bright, add, soft, dark, patch, Builder, pool, pools, mix };
})();
