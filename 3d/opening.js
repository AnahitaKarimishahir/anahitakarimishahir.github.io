/* The opening: an oscilloscope. Its beam sweeps across the screen again and again, drawing the pulses of a coil as a magnet passes.
   Returns the group, where the copper cable leaves, the first camera and step(P, seconds since the start). Units are millimetres. */
const scopeOpening = K => {
  const { THREE, mat, mesh, cyl, block, box, std, tint } = K, g = new THREE.Group(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const shell = tint(std(0, .6), 0xe9e7e2, 0x4a4e55), face = tint(std(0, .7), 0x3b4047, 0x2a2e34), key = tint(std(0, .5), 0xd9d6d0, 0x8a9098), wireM = tint(std(0, .3, .55), 0xb5602e, 0xe0915f);
  /* case: rounded front bezel, body, feet and handle */
  const round = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
  const slabZ = (w, h, d, r, m, x, y, z, bev = 1.5) => { const q = new THREE.ExtrudeGeometry(round(w - 2 * bev, h - 2 * bev, r), { depth: d - 2 * bev, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 12 }); q.translate(0, 0, bev); return mesh(q, m, x, y, z); };
  g.add(slabZ(330, 190, 120, 12, shell, 0, 0, -120, 3), slabZ(338, 198, 16, 14, shell, 0, 0, -8, 3), slabZ(318, 178, 5, 8, face, 0, 0, 6, 1));
  for (const s of [-1, 1]) { g.add(box(26, 9, 60, mat.black, s * 125, -102, -60)); const arm = box(9, 46, 16, mat.black, s * 128, 116, -60); g.add(arm); } g.add(block(265, 12, 20, mat.black, 0, 134, -60, 3));
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) g.add(box(1, 70, 3, key, s * 165.2, 0, -100 + i * 9));
  /* screen: grid and a live trace, drawn on a canvas. One square up is 500 mV, so the 14 mm coil's measured 1000 mV peak is two squares */
  const SW = 1000, SH = 720, Q = .8, SWEEP = 3.4, c = document.createElement('canvas'); c.width = SW * Q; c.height = SH * Q;
  const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
  g.add(slabZ(196, 146, 4, 5, mat.black, -50, 6, 10, 1)); const scr = mesh(new THREE.PlaneGeometry(184, 132.5), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), -50, 6, 14.4); scr.castShadow = scr.receiveShadow = false; g.add(scr);
  const bump = (u, m) => { const a = (u - m) / .028; return Math.exp(-a * a); };
  const pulse = u => [.25, .75].reduce((v, m) => v + bump(u, m - .0375) - bump(u, m + .0375), 0);
  const back = document.createElement('canvas'); back.width = c.width; back.height = c.height;
  {
    const b = back.getContext('2d'); b.scale(Q, Q); b.fillStyle = '#0d1216'; b.fillRect(0, 0, SW, SH);
    b.strokeStyle = 'rgba(190,205,215,.2)'; b.lineWidth = 1.5; b.beginPath(); for (let i = 1; i < 10; i++) { b.moveTo(i * 100, 0); b.lineTo(i * 100, SH); } for (let i = 1; i < 8; i++) { b.moveTo(0, i * 90); b.lineTo(SW, i * 90); } b.stroke();
    b.strokeStyle = 'rgba(190,205,215,.38)'; b.beginPath(); b.moveTo(0, 360); b.lineTo(SW, 360); b.stroke();
  }
  const words = () => { x.font = '600 30px Inter,system-ui,sans-serif'; x.fillStyle = '#ffb27a'; x.fillText('CH1   14 mm coil', 24, 56); x.textAlign = 'right'; x.fillText('500 mV/div', SW - 24, 56); x.textAlign = 'left'; };
  /* u is where the beam is; ahead of it the previous sweep is still fading, after a small dark gap */
  const draw = (u, n) => {
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.drawImage(back, 0, 0); x.setTransform(Q, 0, 0, Q, 0, 0); words(); x.lineJoin = 'round';
    const line = (from, to, sweep, dim) => {
      if (to - from < .004) return; x.beginPath(); for (let i = Math.ceil(from * 400); i <= to * 400; i++) x.lineTo(i / 400 * SW, 360 - pulse(i / 400) * 180 + Math.sin(i * 12.9898 + sweep * 4.1) * 2);
      for (const [w, col, a] of [[14, '#ff9650', .22], [5.5, '#ffb27a', 1]]) { x.globalAlpha = a * dim; x.strokeStyle = col; x.lineWidth = w; x.stroke(); }
    };
    line(0, u, n, 1); if (n > 0) line(u + .035, 1, n - 1, .5); x.globalAlpha = 1;
    if (u < 1) { x.fillStyle = '#fff'; x.beginPath(); x.arc(u * SW, 360 - pulse(u) * 180, 8, 0, 7); x.fill(); }
    tex.needsUpdate = true;
  };
  /* knobs, keys and connectors */
  const spinners = [], front = (o, px, py, pz) => { o.rotation.x = Math.PI / 2; o.position.set(px, py, pz); g.add(o); return o; };
  const knob = (r, px, py) => { const k = new THREE.Group(); front(k, px, py, 11); const ribs = 28, pts = Array.from({ length: ribs * 4 }, (_, i) => { const a = i / ribs / 4 * 2 * Math.PI, q = r + (i % 4 < 2 ? .7 : -.5); return [q * Math.cos(a), q * Math.sin(a)]; }); k.add(cyl(r + 2.5, 2.5, mat.black, 0, 1, 0, 48), mesh(K.slab(pts, 13, .8), key, 0, 2, 0), box(1.3, .6, r * .8, mat.black, 0, 15.2, -r * .5)); spinners.push(k); return k; };
  knob(12, 78, 66); knob(12, 122, 66); knob(8.5, 78, 26); knob(8.5, 122, 26); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.add(slabZ(17, 8, 5, 2, i + j ? key : wireM, 76 + i * 24, -4 - j * 14, 10, .8));
  for (let i = 0; i < 5; i++) g.add(slabZ(18, 7, 4, 2, key, -118 + i * 34, -78, 10, .8));
  const bnc = px => { const b = new THREE.Group(); front(b, px, -58, 11); b.add(cyl(11, 4, mat.steel, 0, 2, 0, 6), cyl(7.2, 16, mat.silver, 0, 10, 0, 40), cyl(1.6, 5, mat.steel, 7.4, 14, 0, 12)); return b; };
  const ch1 = bnc(78); bnc(122); ch1.add(cyl(9, 18, mat.steel, 0, 23, 0, 40), cyl(6, 16, mat.black, 0, 39, 0, 32, 4));
  let was = -1;
  return { g, wire: [V(78, -58, 55), V(80, -66, 86), V(110, -104, 116), V(190, -150, 90)], cam: [-17, 8, 890, -26, 4, 0], small: [-14, 8, 860, 0, -62, 0],
    step(P, t) {
      /* about 30 redraws a second are enough; with reduced motion one full sweep is shown */
      const tick = still ? 0 : Math.floor(t * 30) + 1; if (tick !== was) { was = tick; if (still) draw(1, 0); else { const s = tick / 30 / SWEEP + .3, n = Math.floor(s); draw(s - n, n); } }
      spinners[0].rotation.y = still ? 0 : Math.sin(Math.min(t, 6) * 1.3) * .5;
    } };
};
