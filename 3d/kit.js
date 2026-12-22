/* Shared 3D engine for the scroll stories: renderer, materials, part assembly, camera path and clock.
   Units are millimetres unless a page says otherwise. */
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
const mix = (a, b, t) => a + (b - a) * t;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const isDark = () => {
  const t = document.documentElement.dataset.theme;
  return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
};
const seeded = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

const Kit = opt => {
  const stage = document.getElementById('stage'), canvas = document.getElementById('gl');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) {
    const im = new Image(); im.src = opt.fallback[0]; im.alt = opt.fallback[1]; im.className = 'fallback'; canvas.replaceWith(im);
    return null;
  }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = opt.flat ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 5, 8000), speed = Speed(renderer, scene, camera, stage);

  /* soft studio reflections */
  {
    const room = new THREE.Scene(); room.background = new THREE.Color(0x8d9096);
    const panel = (w, h, x, y, z, i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i), side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m);
    };
    panel(8, 8, 0, 9, 0, 5); panel(3, 9, -9, 3, 4, 4); panel(3, 9, 9, 3, -3, 2.5); panel(9, 2, 0, 2, 10, 2);
    const p = new THREE.PMREMGenerator(renderer);
    scene.environment = p.fromScene(room, .03).texture; p.dispose();
  }
  const S = opt.shadow || 420, key = new THREE.DirectionalLight(0xffffff, 2.2), keyAt = new THREE.Vector3(-.62, 1.48, 1).multiplyScalar(S);
  key.position.copy(keyAt); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -.0006; key.shadow.normalBias = S / 420;
  Object.assign(key.shadow.camera, { left: -S, right: S, top: S, bottom: -S, near: S * .2, far: S * 4 });
  scene.add(key, key.target);
  /* flat mode: a fully lit face shows exactly its palette colour, a shaded one about 64% of it */
  if (opt.flat) { key.intensity = Math.PI * .36; scene.add(new THREE.AmbientLight(0xffffff, Math.PI * .64)); }
  else scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b2a8, .5));

  /* materials; tint() keeps a light and a dark colour for each */
  const tinted = [];
  const tint = (mat, light, night) => { tinted.push([mat, light, night]); return mat; };
  const std = (color, roughness, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
  const glass = { transparent: true, side: THREE.DoubleSide, depthWrite: false };
  const mat = {
    slate: tint(std(0, .55), 0x50565e, 0x5c636d), iron: tint(std(0, .8, .2), 0x34373b, 0x565a60), black: tint(std(0, .5, .3), 0x1d1e20, 0x4a4d52),
    steel: std(0xc9ccd0, .25, 1), silver: std(0xe2e4e6, .16, 1), alu: std(0xb4b8bc, .42, .85), grey: std(0x8f949a, .5, .5),
    wood: std(0xd9b27c, .8), oak: std(0xb98d58, .8), card: std(0xb98d58, .95), copper: std(0xc2362a, .35, .35), brass: std(0xc79a4b, .35, .8),
    tape: std(0x2d74c4, .8, 0, { side: THREE.DoubleSide }), red: std(0xc4202b, .5), yellow: std(0xf2a51d, .5), white: std(0xf1f1ee, .7),
    clear: std(0xc4dbe6, .06, 0, { ...glass, opacity: .34, envMapIntensity: 1.6 }), screen: std(0x10151c, .2, .1)
  };
  const glow = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false });

  const mesh = (geo, m, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z);
    o.castShadow = !m.transparent; o.receiveShadow = !m.transparent; return o;
  };
  const box = (w, h, d, m, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const cyl = (r, h, m, x, y, z, seg = 40, r2 = r) => mesh(new THREE.CylinderGeometry(r2, r, h, seg), m, x, y, z);
  const slab = (pts, h, bevel = 1.2) => {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0); return g;
  };
  /* box with soft edges, sitting on y */
  const block = (w, h, d, m, x, y, z, bevel = 1) => {
    const a = w / 2 - bevel, b = d / 2 - bevel; return mesh(slab([[-a, -b], [a, -b], [a, b], [-a, b]], h, bevel), m, x, y, z);
  };
  const tube = (pts, r, m, seg = 60, sides = 8) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : new THREE.Vector3(...p))), seg, r, sides), m);
  const rod = (a, b, r, m, seg = 16) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = cyl(r, A.distanceTo(B), m, 0, 0, 0, seg);
    o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); return o;
  };
  const plain = o => { o.userData.noGhost = true; return o; };

  /* drilled optical table top, at y = 0 */
  const table = (w, d, h, pitch = 25, x = 0, z = 0) => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#8b8f94'; g.beginPath(); g.arc(32, 32, 9.5, 0, 7); g.fill(); g.fillStyle = '#26282b'; g.beginPath(); g.arc(32, 32, 7, 0, 7); g.fill();
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / pitch, d / pitch); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
    const top = std(0xaeb2b7, .45, .55, { map: t }), side = mat.iron;
    return mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, side, side, side], x, -h / 2, z);
  };

  /* each part owns a solid group and a copper outline that shows where it will go; the outline is only made if a page shows it */
  const ghosts = [];
  const part = (parent, from, build) => {
    const home = new THREE.Group(), solid = new THREE.Group(); home.add(solid); parent.add(home); build(solid);
    const line = new THREE.LineBasicMaterial({ transparent: true, opacity: 0 }), ghost = new THREE.Group(); ghosts.push(line);
    home.add(ghost); ghost.visible = false; let drawn = false;
    const outline = () => {
      drawn = true; scene.updateMatrixWorld(true);
      const inv = solid.matrixWorld.clone().invert();
      solid.traverse(o => {
        if (!o.isMesh || o.isInstancedMesh || o.userData.noGhost) return;
        const l = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 35), line);
        l.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); ghost.add(l);
      });
    };
    return {
      home, solid,
      set(t, g = 0) {
        if (g && !drawn) outline();
        const k = 1 - Math.pow(1 - clamp(t), 3);
        solid.visible = t > .001;
        solid.position.set(from[0] * (1 - k), from[1] * (1 - k), from[2] * (1 - k)); solid.scale.setScalar(mix(.86, 1, k));
        line.opacity = g * (1 - smooth(t * 1.3)); ghost.visible = line.opacity > .004;
      }
    };
  };

  /* soft round glow that always faces the camera */
  const haloTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const halo = (color, size, x, y, z) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color, transparent: true, depthWrite: false, toneMapped: false })); s.scale.setScalar(size); s.position.set(x, y, z); return s;
  };

  let floor = null;
  if (opt.floor !== undefined) {
    floor = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.ShadowMaterial({ opacity: .15 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = opt.floor; floor.receiveShadow = true; scene.add(floor);
  }
  const theme = () => {
    const d = isDark(); renderer.toneMappingExposure = d ? .95 : 1.05;
    tinted.forEach(([m, a, b]) => m.color.set(d ? b : a)); ghosts.forEach(g => g.color.set(d ? 0xe0915f : 0xa8552a));
    if (floor) floor.material.opacity = d ? .5 : .15;
    K.ink = d ? '#ececec' : '#1c1c1c'; K.accent = d ? '#e0915f' : '#a8552a'; K.blue = d ? '#86a8de' : '#2f62ab'; K.soft = d ? '#a3a3a3' : '#6b6b6b';
  };

  /* small data panel: a 2D canvas that a page draws on, in CSS pixels */
  const panel = h => {
    const c = document.getElementById('plot'), g = c.getContext('2d'); let w = 0, dpr = 0;
    return {
      draw(fn) {
        const W = c.clientWidth || 218, D = Math.min(devicePixelRatio || 1, 2);
        if (W !== w || D !== dpr) { w = W; dpr = D; c.width = W * D; c.height = h * D; c.style.height = h + 'px'; }
        g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, h); g.font = '12px Inter,system-ui,sans-serif'; g.lineJoin = 'round';
        fn(g, W, h);
      }
    };
  };

  const beats = [...document.querySelectorAll('.beat')];
  const where = () => {                       // beat index plus progress through it
    const y = innerHeight / 2; let P = 0;
    beats.forEach((b, i) => { const r = b.getBoundingClientRect(); if (r.top <= y) P = i + clamp((y - r.top) / r.height, 0, .9999); });
    return P;
  };
  let W = 0, H = 0;
  const size = () => { W = stage.clientWidth; H = stage.clientHeight; renderer.setSize(W, H, false); camera.aspect = W / H; };
  const ro = new ResizeObserver(size); ro.observe(stage); size();

  /* drag to look around; it eases back on the next scroll */
  let yawD = 0, pitD = 0, hold = null;
  canvas.addEventListener('pointerdown', e => { hold = [e.clientX, e.clientY, yawD, pitD]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (hold) { yawD = hold[2] - (e.clientX - hold[0]) * .35; pitD = clamp(hold[3] + (e.clientY - hold[1]) * .25, -12, 45); } });
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, () => hold = null);

  const rail = document.getElementById('rail');
  const K = { THREE, scene, camera, renderer, stage, mat, std, glow, mesh, box, cyl, slab, block, tube, rod, plain, table, part, tint, halo, panel, key, floor, P: 0, tw: 0, ink: '', accent: '', shift: .15 };
  let last = 0, moved = 0, running = false, update = () => { };

  /* one frame: move P towards the scroll position, let the page update its parts, then place the camera */
  const frameAt = (now, target) => {
    const gap = Math.max(0, (now - last) / 1000 || 0), dt = Math.min(.05, gap); last = now; if (!running) speed.fresh();
    K.P = still ? target : K.P + (target - K.P) * (1 - Math.exp(-Math.min(.15, gap) * 7)); if (Math.abs(target - K.P) < .0004) K.P = target;
    const P = K.P; K.tw += dt;
    K.arrive = k => still ? (P >= k ? 1 : 0) : (P - (k - .15)) / .6;
    /* the camera moves between the middles of two beats; around a long beat it waits, so the beat plays out in one view */
    const small = opt.small || {}, cams = W < 761 ? opt.cams.map((c, k) => small[k] || c) : opt.cams, long = opt.long || [], end = cams.length - 2;
    let i = clamp(Math.floor(P - .5), 0, end); if (i > 0 && long.includes(i - 1) && P < i + .38) i--;
    const from = i + (long.includes(i) ? .92 : .62), to = i + (long.includes(i + 1) ? 1.15 : 1.38), f = smooth((P - from) / (to - from));
    const c0 = cams[i], c1 = cams[i + 1], D0 = c0[2] * Math.pow(c1[2] / c0[2], f), zoom = Math.abs(Math.log(c1[2] / c0[2])) > 1.2;
    const ft = zoom ? (c0[2] - D0) / (c0[2] - c1[2]) : f;      // on a deep zoom the target closes in with the distance, so the subject stays centred
    const v = c0.map((a, k) => k === 2 ? D0 : mix(a, c1[k], k > 2 ? ft : f)), narrow = W < 761;
    K.narrow = narrow; K.view = v;
    if (Math.abs(P - moved) > .003 && !hold) { yawD *= Math.exp(-dt * 3); pitD *= Math.exp(-dt * 3); } moved = P;
    update(P, dt, K.tw);
    const yaw = (v[0] + yawD) * Math.PI / 180, pit = clamp(v[1] + pitD, opt.low ?? 1, 85) * Math.PI / 180, D = v[2] * (narrow ? Math.max(1, .98 / camera.aspect) * .92 : Math.max(1, 1.5 / camera.aspect));
    camera.near = Math.max(.5, D * .06); camera.far = D * 6 + 3000;
    camera.position.set(v[3] + D * Math.sin(yaw) * Math.cos(pit), v[4] + D * Math.sin(pit), v[5] + D * Math.cos(yaw) * Math.cos(pit));
    camera.lookAt(v[3], v[4], v[5]);
    if (narrow) camera.setViewOffset(W, H, 0, H * .13, W, H); else camera.setViewOffset(W, H, -W * K.shift, 0, W, H);
    if (opt.follow) { key.target.position.set(v[3], v[4], v[5]); key.position.copy(key.target.position).add(keyAt); }
    if (rail) rail.style.opacity = P < 1.2 ? 1 : 0;
    camera.updateMatrixWorld(); if (K.after) K.after(P, W, H);
    renderer.render(scene, camera);
  };

  K.run = fn => {
    update = fn; theme();
    matchMedia('(prefers-color-scheme:dark)').addEventListener('change', theme);
    const mo = new MutationObserver(theme); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    let live = true, auto = true; K.P = moved = where();
    const loop = now => { if (!live || !auto || !running) return; speed.pace(now); frameAt(now, where()); requestAnimationFrame(loop); };
    const io = new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !live) { live = true; if (!running) return; last = performance.now(); requestAnimationFrame(loop); } else live = v; });
    io.observe(stage);
    speed.warm().then(() => { if (!auto) return; running = true; last = performance.now(); requestAnimationFrame(loop); });
    window.coilScene = { frameAt, stop() { auto = running = false; }, speed };   // lets a test step the clock
  };
  K.retint = theme;                                             // for parts added after the start
  theme();
  return K;
};
