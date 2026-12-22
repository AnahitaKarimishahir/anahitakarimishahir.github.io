/* The three lab setups as parts. Each builder returns its parts and the pieces that move.
   The same builders make the small models on the home page. */

/* --- Levitating graphite: breadboard surface is y = 0 ---------------------------------------- */
const MAG = { w: 12.7, d: 25.4, h: 11, n: 7, top: 17 };
const graphiteModel = (K, root) => {
  const { THREE, mat, mesh, box, cyl, block, tube, rod, part, plain, std, glow } = K, m = {};
  m.board = part(root, [0, -60, 0], g => { g.add(K.table(400, 300, 14)); g.add(block(170, 6, 110, mat.clear, 0, 0, 0)); });

  /* two rows of bar magnets, poles alternating like a checkerboard */
  m.nickel = std(0xd9d2c4, .34, .55); m.magnets = []; const rnd = seeded(7); let p0;
  for (let i = 0; i < MAG.n; i++) for (let j = 0; j < 2; j++) {
    const x = (i - (MAG.n - 1) / 2) * MAG.w, z = (j - .5) * MAG.d, north = (i + j) % 2 === 0;
    const p = part(root, [(rnd() - .5) * 90, 90 + rnd() * 80, (rnd() - .5) * 90], g => {
      const b = block(MAG.w - .5, MAG.h, MAG.d - .5, m.nickel, x, 6, z, 1.1); g.add(b);
      const t = plain(mesh(new THREE.PlaneGeometry(MAG.w - 2.6, MAG.d - 2.6), glow(north ? 0xc0436f : 0x3f6fb5, 0), x, MAG.top + .08, z)); t.rotation.x = -Math.PI / 2; g.add(t); p0 = t;
    });
    m.magnets.push(Object.assign(p, { pole: p0, delay: rnd() * .35 }));
  }


  /* the flake, with the marker dot that Tracker followed */
  m.flake = new THREE.Group(); root.add(m.flake);
  {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = seeded(3);
    g.fillStyle = '#4a4b4e'; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 3) { g.strokeStyle = `rgba(${r() > .5 ? '210,210,215' : '20,20,22'},${.1 + r() * .22})`; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(40, y + r() * 8 - 4, 90, y + r() * 8 - 4, 128, y); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const top = std(0xffffff, .45, .25, { map: t }), side = std(0x2c2d30, .5, .3);
    m.flake.add(mesh(new THREE.BoxGeometry(15, 2.3, 15), [side, side, top, side, side, side]));
    const dot = mesh(new THREE.CircleGeometry(1.5, 20), std(0xc4202b, .7), -2, 1.2, 1); dot.rotation.x = -Math.PI / 2; dot.castShadow = false; m.flake.add(dot);
  }

  /* laser pointing straight down through two rotating polarizers, on an upright breadboard */
  m.laser = part(root, [0, 190, -40], g => {
    g.add(block(210, 300, 12, mat.black, 0, 0, -118));
    const holes = plain(new THREE.InstancedMesh(new THREE.CircleGeometry(2.8, 12), std(0x08090a, .9), 88)), q = new THREE.Object3D(); let k = 0;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 11; j++) { q.position.set((i - 3.5) * 25, 20 + j * 25, -111.7); q.updateMatrix(); holes.setMatrixAt(k++, q.matrix); } g.add(holes);
    const arm = y => { g.add(block(30, 10, 14, mat.alu, 26, y - 5, -106), rod([26, y, -100], [14, y, -24], 6.3, mat.black)); };
    arm(238); g.add(block(52, 10, 46, mat.black, 0, 233, 0), cyl(6.5, 78, mat.alu, 0, 236, 0), cyl(5, 8, mat.black, 0, 194, 0));
    for (const s of [-1, 1]) g.add(cyl(6, 16, mat.black, s * 20, 250, 14), plain(cyl(3.2, 10, mat.brass, s * 20, 238, 14)));
    g.add(plain(tube([[0, 274, 0], [4, 300, -8], [30, 292, -50], [70, 200, -100], [95, 60, -95], [120, 4, -60], [190, 3, -20]], 1.4, mat.black)));
    m.polars = [160, 112].map(y => {
      arm(y); const r = new THREE.Group(); r.position.set(0, y, 0); g.add(r);
      const ring = mesh(new THREE.TorusGeometry(19, 5.2, 12, 48), mat.black); ring.rotation.x = Math.PI / 2; r.add(ring);
      const film = plain(cyl(15, 1, std(0x39434c, .1, 0, { transparent: true, opacity: .38, depthWrite: false }), 0, 0, 0)); r.add(film);
      for (let i = 0; i < 36; i++) { const a = i / 18 * Math.PI, t = plain(box(.5, .3, i % 3 ? 2 : 3.6, mat.white, Math.sin(a) * 20, 5.1, Math.cos(a) * 20)); t.rotation.y = a; r.add(t); }
      return r;
    });
  });
  /* red handheld power meter */
  m.meter = part(root, [130, 60, 60], g => {
    const b = new THREE.Group(); b.position.set(150, 0, 20); b.rotation.set(-.32, -.35, 0); g.add(b);
    b.add(block(92, 62, 22, mat.red, 0, 2, 0, 3), block(80, 50, 3, mat.white, 0, 8, 11, 1), plain(block(42, 22, 1.5, mat.screen, -14, 30, 13.6, .4)));
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const k = plain(cyl(3.4, 2, mat.slate, 18 + i * 9, 22 + j * 13, 14.6)); k.rotation.x = Math.PI / 2; b.add(k); }
  });
  const beam = glow(0x19c04a, 0); m.beam = plain(cyl(1.1, 176, beam, 0, 106, 0, 12)); m.beam.castShadow = false; root.add(m.beam);
  m.spot = K.halo(0x35ff70, 26, 0, 23, 0); root.add(m.spot);

  /* small square fan bolted to the board */
  m.blades = new THREE.Group();
  const FX = -150;
  m.fan = part(root, [-150, 0, 0], g => {
    const s = 40, sh = new THREE.Shape([[-s, -s], [s, -s], [s, s], [-s, s]].map(p => new THREE.Vector2(...p))); sh.holes.push(new THREE.Path().absarc(0, 0, 37, 0, Math.PI * 2, true));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 22, bevelEnabled: false, curveSegments: 40 }); geo.translate(0, 0, -11);
    const f = mesh(geo, mat.black, FX, 46, 0); f.rotation.y = Math.PI / 2; g.add(f);
    m.blades.position.set(FX, 46, 0); m.blades.rotation.y = Math.PI / 2; g.add(m.blades);
    const hub = plain(cyl(13, 18, mat.black, 0, 0, 0)); hub.rotation.x = Math.PI / 2; m.blades.add(hub);
    for (let i = 0; i < 7; i++) {
      const b = new THREE.RingGeometry(12, 35.5, 8, 6, 0, .78), p = b.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, (Math.atan2(p.getY(k), p.getX(k)) - .39) * 16);
      b.computeVertexNormals(); const o = plain(mesh(b, m.bladeMat = m.bladeMat || std(0x4b4e53, .5, .2, { side: THREE.DoubleSide }))); o.rotation.z = i / 7 * Math.PI * 2; m.blades.add(o);
    }
    const strut = plain(box(4, 78, 6, mat.black, FX - 10, 46, 0)); g.add(strut);
    g.add(block(26, 10, 128, mat.black, FX, 87, 0, 2));
    for (const z of [-54, 54]) g.add(cyl(3.4, 104, mat.steel, FX, 52, z, 16), cyl(8, 3, mat.steel, FX, 99, z), cyl(5.5, 6, mat.steel, FX, 103, z, 6));
  });
  /* handheld anemometer */
  m.anemo = part(root, [0, 70, 90], g => {
    const b = new THREE.Group(); b.position.set(-78, 0, 66); b.rotation.set(-.25, .5, 0); g.add(b);
    const body = block(84, 34, 16, mat.yellow, 0, 0, 0, 4); b.add(body, plain(block(26, 18, 1.4, mat.screen, 12, 9, 8.4, .3)));
    const ring = mesh(new THREE.TorusGeometry(11, 3, 10, 32), mat.black, -24, 17, 8); b.add(ring);
    m.vane = new THREE.Group(); m.vane.position.set(-24, 17, 9); b.add(m.vane);
    for (let i = 0; i < 6; i++) { const v = plain(box(3.6, 10, .8, mat.white, 0, 5, 0)); const h = new THREE.Group(); h.rotation.z = i * Math.PI / 3; h.add(v); m.vane.add(h); }
  });
  /* phone filming from above */
  m.camera = part(root, [0, 120, -60], g => {
    g.add(cyl(26, 5, mat.black, 46, 2.5, -96), cyl(5, 190, mat.steel, 46, 98, -96, 20), rod([46, 180, -96], [20, 180, -10], 4, mat.steel), block(20, 12, 20, mat.black, 46, 174, -96, 1.5));
    g.add(block(74, 8, 148, mat.black, 0, 172, 0, 3), plain(block(26, 3, 28, mat.slate, -20, 169.4, -52, 1)));
    for (const [x, z] of [[-26, -58], [-14, -46]]) g.add(plain(cyl(5, 2, mat.screen, x, 168.6, z)));
  });
  /* air */
  const N = 70, air = m.air = new THREE.InstancedMesh(new THREE.BoxGeometry(26, .5, .5), K.tint(glow(0, 0), 0x6f97bb, 0xa9c6e0), N), q = new THREE.Object3D(); air.frustumCulled = false; root.add(air);
  const puffs = Array.from({ length: N }, (_, i) => { const a = i * 2.399, r = 34 * Math.sqrt((i + .5) / N); return [r * Math.cos(a), r * Math.sin(a), (i * .618) % 1, .8 + (i % 7) * .07]; });
  m.blow = (op, speed, tw) => {
    air.visible = op > .01 && !still; air.material.opacity = op;
    if (air.visible) { puffs.forEach((p, i) => { const u = (tw * .55 * speed * p[3] + p[2]) % 1, e = Math.sin(u * Math.PI); q.position.set(FX + 14 + u * 300, 46 - 14 * u + p[1] * (1 - .3 * u), p[0] * (1 + .2 * u)); q.scale.set(.4 + e, e, e); q.updateMatrix(); air.setMatrixAt(i, q.matrix); }); air.instanceMatrix.needsUpdate = true; }
  };
  /* shake: position along the air (x), a little across it, and tilt; a = amplitude in mm */
  m.shake = (t, a, lift) => {
    const s = shakeAt(t);
    m.flake.position.set(a * s[0], MAG.top + 1.15 + lift + .12 * Math.sin(t * 2.1) * (lift > 0 ? 1 : 0), a * .45 * s[1]); m.flake.rotation.set(a * .02 * s[1], a * .03 * s[2], -a * .035 * s[0]);
  };
  return m;
};
const shakeAt = t => [
  .62 * Math.sin(t * 7.1) + .45 * Math.sin(t * 11.3 + 1) + .3 * Math.sin(t * 17.9 + 2),
  .6 * Math.sin(t * 6.3 + 2) + .5 * Math.sin(t * 13.1), .7 * Math.sin(t * 4.7) + .4 * Math.sin(t * 9.7 + 1)];
/* airspeed (m/s) and Y RMS amplitude, read off the graph on the poster */
const AIR = [.8, .9, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7], RMS = [.029, .029, .0315, .035, .031, .037, .029, .0375, .009, .009];
const rmsAt = v => { const i = clamp(Math.floor((v - .8) / .1 + 1e-6), 0, 8); return mix(RMS[i], RMS[i + 1], clamp((v - AIR[i]) / .1)); };

/* --- Torque: table top is y = 0, floor is y = -760 -------------------------------------------- */
const DROP = { r: 20, top: -40, len: 300, sensor: -574 };          // spool radius from the notebook; the mass falls 300 mm
const torqueModel = (K, root, mini) => {
  const { THREE, mat, mesh, box, cyl, block, slab, tube, rod, part, plain, std, glow } = K, m = {}, PX = 330, PY = 152, SY = 180;
  m.bench = part(root, [0, -120, 0], g => {
    g.add(block(760, 34, 420, mat.iron, -100, -34, 0, 2));
    if (!mini) for (const [x, z] of [[250, 175], [250, -175], [-450, 175], [-450, -175]]) g.add(box(52, 726, 52, mat.oak, x, -397, z));
  });
  m.stand = part(root, [0, 180, 0], g => {
    const leg = (a, l) => { const s = [[-20, -26], [l, -13], [l + 12, 0], [l, 13], [-20, 26]], o = mesh(slab(s, 34, 4), mat.iron, 0, 14, 0); o.rotation.y = a; g.add(o);
      const x = Math.cos(a) * l, z = -Math.sin(a) * l; g.add(cyl(6, 44, mat.steel, x, 28, z, 16), cyl(13, 9, mat.oak, x, 52, z), cyl(11, 6, mat.black, x, 3, z)); };
    leg(.42, 190); leg(-.42, 190); leg(Math.PI, 120);
    g.add(cyl(38, 74, mat.iron, 0, 82, 0, 40, 27), cyl(20, 10, mat.black, 0, 122, 0));
    g.add(rod([128, 40, 0], [128, PY, 0], 9, mat.black), rod([112, PY, 0], [PX - 34, PY, 0], 5, mat.steel), box(34, 12, 15, mat.black, PX - 24, PY, 0));
  });
  m.pulley = new THREE.Group(); m.rotor = new THREE.Group(); root.add(m.rotor);
  m.disk = part(m.rotor, [0, 200, 0], g => {
    g.add(cyl(8, 112, mat.steel, 0, 178, 0, 24), cyl(46, 2.5, mat.black, 0, SY - 10, 0), cyl(DROP.r, 12, mat.black, 0, SY, 0), cyl(28, 5, mat.black, 0, SY + 8, 0), cyl(15, 8, mat.black, 0, SY + 14, 0));
    g.add(cyl(127, 26, K.tint(std(0, .42, .55), 0x9298a0, 0x7d838b), 0, 214, 0, 96), plain(cyl(17, 1.4, mat.steel, 0, 227.4, 0)), plain(cyl(9, 1.8, mat.black, 0, 227.8, 0)));
    const hole = plain(cyl(9, 1, mat.screen, 0, 214, 127)); hole.rotation.x = Math.PI / 2; g.add(hole);
    const mark = plain(box(74, .6, 5, std(0xa8552a, .6), 82, 227.4, 0)); g.add(mark);
  });
  m.wheel = part(root, [60, 60, 0], g => {
    m.pulley.position.set(PX, PY, 0); g.add(m.pulley);
    const rim = mesh(new THREE.TorusGeometry(26, 2.6, 10, 48), mat.black); m.pulley.add(rim);
    const hub = cyl(5, 9, mat.black, 0, 0, 0); hub.rotation.x = Math.PI / 2; m.pulley.add(hub);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, s = plain(box(22, 2.6, 2, mat.black, Math.cos(a) * 14, Math.sin(a) * 14, 0)); s.rotation.z = a; m.pulley.add(s); }
  });
  /* string: spool, over the pulley, down to the hanger */
  const cord = K.tint(std(0, .8), 0x2f3236, 0xe8e6e0); const cr = mini ? 1.6 : .8;
  m.load = part(root, [0, -160, 0], g => {
    g.add(plain(rod([0, SY, DROP.r], [PX, PY + 28, 0], cr, cord, 6)));
    m.line = plain(cyl(cr, 1, cord, PX + 28, 0, 0, 6)); g.add(m.line);
    m.mass = new THREE.Group(); m.mass.position.x = PX + 28; g.add(m.mass);
    m.mass.add(cyl(2.4, 118, mat.steel, 0, 62, 0, 12), cyl(26, 4, mat.steel, 0, 2, 0)); const hook = mesh(new THREE.TorusGeometry(7, 2, 8, 24, 4.6), mat.steel, 0, 128, 0); hook.rotation.z = -1.2; m.mass.add(hook);
    m.weights = [0, 1, 2, 3, 4].map(i => { const w = cyl(27, 9, std(0xb9a98a, .35, .8), 0, 9 + i * 10, 0); w.userData.noGhost = i > 0; m.mass.add(w); return w; });
  });
  if (!mini) {
    /* video: phone on a tripod */
    m.video = part(root, [120, 0, 120], g => {
      const V = new THREE.Group(); V.position.set(150, -190, 620); V.rotation.y = -1.894; g.add(V);
      V.add(block(9, 150, 74, mat.black, 0, -75, 0, 3), plain(block(2, 26, 26, mat.slate, -5.6, 42, 20, .5))); const lens = plain(cyl(6, 3, mat.screen, -6.6, 57, 20)); lens.rotation.z = Math.PI / 2; V.add(lens);
      for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + .5; g.add(rod([150, -262, 620], [150 + Math.cos(a) * 170, -758, 620 + Math.sin(a) * 170], 6, mat.black)); }
      g.add(cyl(13, 26, mat.black, 150, -272, 620));
    });
    /* ultrasonic sensor taped to a box on the floor, wired to an Arduino */
    m.sonic = part(root, [0, 0, 170], g => {
      const x = PX + 28; g.add(block(130, 160, 110, mat.card, x, -760, 0, 1.5), plain(box(132, 161, 26, mat.tape, x, -679.6, 0)));
      g.add(block(62, 14, 26, mat.white, x, -599, 0)); for (const s of [-1, 1]) g.add(cyl(9, 13, mat.silver, x + s * 16, -579, 0), plain(cyl(7, 1, mat.screen, x + s * 16, -572.2, 0)));
      g.add(block(74, 10, 54, std(0x1f7a86, .6), x + 60, -760, 150), plain(block(18, 12, 12, mat.silver, x + 30, -751, 150)), plain(block(36, 5, 8, mat.black, x + 66, -750, 168)));
      const wire = c => plain(tube([[x + 20, -592, 14 + c * 3], [x + 60, -600, 40 + c * 3], [x + 82, -690, 80 + c * 3], [x + 80, -745, 120 + c * 3], [x + 62 + c * 4, -749, 140]], 1.6, [mat.red, mat.black, mat.yellow][c])); g.add(wire(0), wire(1), wire(2));
      g.add(plain(tube([[x + 20, -750, 150], [x - 60, -756, 220], [x - 200, -756, 180], [x - 420, -756, 260]], 3, mat.black)));
    });
    m.rings = Array.from({ length: 5 }, () => { const r = mesh(new THREE.TorusGeometry(1, .035, 8, 64), glow(0x2d74c4, 0)); r.rotation.x = Math.PI / 2; r.castShadow = false; root.add(r); return r; });
    /* phone gyroscope, riding on the disk */
    m.phone = part(m.rotor, [0, 130, 0], g => { const p = new THREE.Group(); p.position.set(-14, 229, 0); p.rotation.y = .5; g.add(p); p.add(block(74, 8, 150, mat.black, 0, 0, 0, 3)); const s = plain(block(66, 1, 140, mat.screen, 0, 7.6, 0, .2)); p.add(s); const l = plain(box(34, .4, 2.4, std(0xe0915f, .5, 0, { emissive: 0xa8552a, emissiveIntensity: .8 }), 4, 8.9, 0)); l.rotation.y = .7; p.add(l); });
  }
  /* s = how far the mass has fallen, in mm */
  m.fall = s => {
    const y = DROP.top - s; m.mass.position.y = y; const top = PY, end = y + 134; m.line.scale.y = top - end; m.line.position.y = (top + end) / 2;
    m.rotor.rotation.y = s / DROP.r; m.pulley.rotation.z = -s / 28;
  };
  m.stack = n => m.weights.forEach((w, i) => w.visible = i < n);
  m.fall(0); m.stack(1); return m;
};
/* angular accelerations in rad/s^2 for 50 to 250 g, from the poster */
const TAU = [.00981, .01962, .02943, .03924, .04905], ALPHA = { gyro: [.778, 1.184, 1.586, 2.004, 2.347], video: [.674, 1.023, 1.385, 1.425, 2.124], sonic: [19.58, 19.46, 19.16, 20.42, 20.29] };

/* --- Gelatin: optical table top is y = 0, the beam runs at y = 120 ------------------------------ */
const GEL_AT = [-305, 120, 0];
const gelatinModel = (K, root) => {
  const { THREE, mat, mesh, box, cyl, block, tube, rod, part, plain, std, glow } = K, m = {}, Y = 120;
  m.table = part(root, [0, -90, 0], g => g.add(K.table(1050, 760, 40, 25, -20, 0)));
  const post = (g, x, z, h = 96) => g.add(cyl(9, h, mat.black, x, h / 2, z, 24), cyl(6, 12, mat.steel, x, h + 5, z, 16), block(24, 9, 58, mat.alu, x, 0, z + 14, 2));
  m.source = part(root, [-120, 0, -60], g => { post(g, 40, -250); const l = cyl(12, 130, mat.alu, 30, Y, -250); l.rotation.z = Math.PI / 2; g.add(l, block(34, 20, 34, mat.black, 40, Y - 18, -250)); const n = cyl(7, 8, mat.black, 99, Y, -250); n.rotation.z = Math.PI / 2; g.add(n); g.add(plain(tube([[-35, Y, -250], [-70, Y - 10, -262], [-90, 40, -290], [-150, 4, -330]], 2, mat.black))); });
  const mirror = (g, x, z, a) => { post(g, x, z, 88); const b = new THREE.Group(); b.position.set(x, Y, z); b.rotation.y = a; g.add(b);
    const f = cyl(20, 9, mat.black, 0, 0, -6); f.rotation.x = Math.PI / 2; const f2 = cyl(16, 3, mat.silver, 0, 0, -1); f2.rotation.x = Math.PI / 2; b.add(f, f2, block(44, 44, 6, mat.black, 0, -22, -16)); for (const [p, q] of [[14, 14], [-14, -14]]) { const s = plain(cyl(4, 12, mat.brass, p, q, -24)); s.rotation.x = Math.PI / 2; b.add(s); } };
  m.mirrors = part(root, [120, 60, 0], g => { mirror(g, 330, -250, -Math.PI / 4); mirror(g, 330, 0, -Math.PI * 3 / 4); });
  m.iris = part(root, [0, 110, 0], g => { post(g, 130, 0, 88); const o = mesh(new THREE.TorusGeometry(14, 5, 12, 40), mat.black, 130, Y, 0); o.rotation.y = Math.PI / 2; g.add(o); const d = mesh(new THREE.RingGeometry(3, 13, 40), std(0x2a2c30, .6, .4, { side: THREE.DoubleSide }), 130, Y, 0); d.rotation.y = Math.PI / 2; g.add(d); g.add(rod([130, Y + 16, 0], [130, Y + 28, 5], 1.6, mat.steel)); });
  m.splitter = part(root, [0, 120, 0], g => {
    post(g, 0, 0, 82); g.add(block(36, 6, 36, mat.black, 0, Y - 22, 0)); g.add(box(26, 26, 26, mat.clear.clone(), 0, Y, 0)); const d = plain(mesh(new THREE.PlaneGeometry(36, 25), std(0xbfd3de, .05, .6, { transparent: true, opacity: .5, side: THREE.DoubleSide, depthWrite: false }), 0, Y, 0)); d.rotation.y = Math.PI / 4; g.add(d);
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(plain(box(4, 34, 4, mat.black, a * 16, Y, b * 16))); g.add(plain(block(36, 4, 36, mat.black, 0, Y + 15, 0)));
  });
  m.diode = part(root, [0, 0, 130], g => { post(g, 0, 229, 88); const c = cyl(15, 34, mat.black, 0, Y, 238); c.rotation.x = Math.PI / 2; g.add(c); const e = plain(cyl(8, 1, mat.screen, 0, Y, 220.6)); e.rotation.x = Math.PI / 2; g.add(e);
    const o = new THREE.Group(); o.position.set(250, 0, 250); o.rotation.y = -.35; g.add(o); o.add(block(190, 106, 70, mat.white, 0, 0, 0, 3), plain(block(98, 74, 2, mat.screen, -34, 18, 35, .5))); for (let i = 0; i < 4; i++) { const k = plain(cyl(7, 7, mat.grey, 40 + (i % 2) * 28, 34 + (i >> 1) * 34, 39)); k.rotation.x = Math.PI / 2; o.add(k); }
    m.trace = plain(box(84, 1.6, 1, glow(0xf4d03a, 0), -34, 62, 37.4)); o.add(m.trace);
    g.add(plain(tube([[0, Y, 256], [6, 90, 290], [60, 6, 310], [120, 5, 290], [170, 30, 285]], 2.2, mat.black))); });
  m.glassMat = mat.clear.clone(); m.gelMat = std(0xf0d9a0, .2, 0, { transparent: true, opacity: .32, depthWrite: false });
  m.cuvette = part(root, [0, 130, 0], g => {
    const x = GEL_AT[0]; g.add(block(150, 16, 74, mat.wood, x, 74, 0, 1.5)); for (const s of [-1, 1]) g.add(box(20, 74, 74, mat.wood, x + s * 62, 37, 0));
    g.add(block(110, 9, 26, mat.white, x, 90, 0)); const c = mesh(new THREE.BoxGeometry(12.5, 45, 12.5), m.glassMat, x, 121.5, 0); g.add(c); m.fill = plain(mesh(new THREE.BoxGeometry(10, 36, 10), m.gelMat, x, 118, 0)); g.add(m.fill); m.cap = plain(block(13, 5, 13, mat.white, x, 144, 0, .6)); g.add(m.cap);
  });
  m.spectro = part(root, [-60, 0, 160], g => {
    const x = GEL_AT[0]; g.add(cyl(9, 100, mat.black, x, 50, 62, 24), block(24, 9, 58, mat.alu, x, 0, 76, 2), block(24, 22, 20, mat.black, x, 109, 62)); m.tip = rod([x, Y, 16], [x, Y, 78], 3.4, mat.steel); g.add(m.tip);
    g.add(tube([[x, Y, 78], [x, Y + 6, 120], [x - 50, 90, 190], [x - 130, 20, 210], [x - 160, 14, 250]].map(p => p), 3, mat.tape)); g.add(block(64, 34, 88, mat.black, x - 150, 0, 290, 2), plain(block(40, 1, 50, mat.red, x - 150, 34, 290, .2)));
  });
  /* beam pieces, lit one after the other */
  const red = 0xf02a2a; m.beams = [[[103, Y, -250], [330, Y, -250]], [[330, Y, -250], [330, Y, 0]], [[330, Y, 0], [0, Y, 0]], [[0, Y, 0], [0, Y, 221]], [[0, Y, 0], [-311, Y, 0]]].map(([a, b]) => { const o = plain(rod(a, b, 1.3, glow(red, .85), 10)), L = o.geometry.parameters.height; o.castShadow = false; root.add(o); const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A);
    o.userData.set = t => { o.visible = t > .01; o.scale.y = Math.max(.001, t); o.position.copy(A).addScaledVector(D, t / 2); }; o.userData.len = L; return o; });
  m.lightTo = t => { let s = t * 807; for (let i = 0; i < 3; i++) { const L = m.beams[i].userData.len; m.beams[i].userData.set(clamp(s / L)); s -= L; } };
  m.glows = [K.halo(0xff4a3a, 34, 330, Y, -250), K.halo(0xff4a3a, 34, 330, Y, 0), K.halo(0xff4a3a, 30, 0, Y, 0), K.halo(0xff4a3a, 26, 0, Y, 220), K.halo(0xff4a3a, 30, GEL_AT[0], Y, 0)]; root.add(...m.glows);
  return m;
};

/* --- The Goldilocks Coil, small version for the home page: top of the base is y = 0 ------------- */
const coilModel = (K, root) => {
  const { THREE, mat, mesh, box, cyl, slab, plain, std } = K, m = {}, g = new THREE.Group(); root.add(g);
  const S = 135, w = 3.2, d = 50, pts = [];
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, R = (x, y) => pts.push([x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]); R(S, -S + 9); R(S, -w); R(d, -w); R(d, w); R(S, w); R(S, S - 9); R(S - 9, S); }
  const base = mesh(slab(pts, 14), mat.slate, 0, -14, 0); base.rotation.y = Math.PI / 4; g.add(base);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, l = mesh(slab([[-24, -10], [-12, -20], [12, -20], [24, -10], [24, 14], [-24, 14]], 62), mat.slate, Math.sin(a) * 146, -76, Math.cos(a) * 146); l.rotation.y = a; g.add(l); }
  for (const s of [-1, 1]) g.add(box(22, 272, 13, mat.slate, s * 166, 136, 0)); g.add(box(372, 11, 26, mat.slate, 0, 277, 0), cyl(12, 9, mat.steel, 0, 267, 0));
  const r = m.rotor = new THREE.Group(); g.add(r); r.add(cyl(3, 238, mat.steel, 0, 145, 0, 16));
  const plate = cyl(85, 5, mat.clear, 0, 44, 0, 96); plate.castShadow = true; r.add(plate); const edge = mesh(new THREE.TorusGeometry(85, 1, 6, 96), std(0xaec6d2, .12), 0, 44.5, 0); edge.rotation.x = Math.PI / 2; r.add(edge);
  for (const s of [1, -1]) {
    const shell = mesh(new THREE.CylinderGeometry(37, 37, 138, 40, 1, true, s * Math.PI / 2, Math.PI), mat.clear, s * 25, 135, 0); shell.castShadow = true; r.add(shell);
    const half = []; for (let i = 0; i <= 32; i++) { const a = Math.PI * i / 32; half.push([37 * Math.cos(a), 37 * Math.sin(a)]); }
    for (const y of [66, 199]) { const c = mesh(slab(half, 5, .4), mat.card, s * 25, y, 0); c.rotation.y = s > 0 ? 0 : Math.PI; r.add(c); }
  }
  r.add(cyl(14, 10, mat.silver, 70, 36, 0, 48), cyl(8, 6, mat.black, 70, 50, 0, 6));
  const c = 70 * Math.SQRT1_2; g.add(cyl(19, 26, mat.slate, c, 13, c, 48)); for (let i = 0; i < 4; i++) { const t = mesh(new THREE.TorusGeometry(14 + (i % 2 ? .8 : -.8), .9, 8, 48), mat.copper, c, 28 + (i > 1 ? 1.1 : 0), c); t.rotation.x = Math.PI / 2; g.add(t); }
  return m;
};
