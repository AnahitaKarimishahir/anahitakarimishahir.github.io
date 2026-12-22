/* The opening: an oscilloscope. A coil's pulse crosses the screen, a scanning trace draws the portrait, and the photo takes its place.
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
  /* screen: grid and a live trace, drawn on a canvas */
  const c = document.createElement('canvas'); c.width = 1000; c.height = 720; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  g.add(slabZ(196, 146, 4, 5, mat.black, -50, 6, 10, 1)); const scr = mesh(new THREE.PlaneGeometry(184, 132.5), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), -50, 6, 14.4); scr.castShadow = scr.receiveShadow = false; g.add(scr);
  const SW = 1000, SH = 720, pulse = u => { const a = (u - .43) / .045, b = (u - .57) / .045; return Math.exp(-a * a) - Math.exp(-b * b); };
  /* the portrait twice: the photo itself, and the same photo drawn by a scanning trace whose beam widens where the photo is bright */
  const photo = new Image(), scan = document.createElement('canvas'); let ready = false; scan.width = SW; scan.height = SH;
  photo.onload = () => {
    const LINES = 90, N = 250, q = document.createElement('canvas'); q.width = N; q.height = LINES; const g2 = q.getContext('2d', { willReadFrequently: true }); g2.drawImage(photo, 0, 0, N, LINES);
    const d = g2.getImageData(0, 0, N, LINES).data, y = scan.getContext('2d'), dy = SH / LINES, dx = SW / N; y.fillStyle = '#ffb27a';
    for (let j = 0; j < LINES; j++) {
      const v = i => { const k = (j * N + clamp(i, 0, N - 1)) * 4; return Math.pow((d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11) / 255, 1.7) * dy * .47 + .35; }, mid = (j + .5) * dy; y.beginPath(); y.moveTo(0, mid - v(0));
      for (let i = 1; i <= N; i++) y.lineTo(i * dx, mid - v(i)); for (let i = N; i >= 0; i--) y.lineTo(i * dx, mid + v(i)); y.fill();
    }
    ready = true;
  };
  photo.src = PORTRAIT;
  const grid = () => {
    x.globalAlpha = 1; x.fillStyle = '#0d1216'; x.fillRect(0, 0, SW, SH); x.strokeStyle = 'rgba(190,205,215,.2)'; x.lineWidth = 1.5; x.beginPath(); for (let i = 1; i < 10; i++) { x.moveTo(i * 100, 0); x.lineTo(i * 100, SH); } for (let i = 1; i < 8; i++) { x.moveTo(0, i * 90); x.lineTo(SW, i * 90); } x.stroke();
  };
  /* a: the pulse is swept; b: the scan draws the portrait downwards; c: the photo takes over */
  const PULSE = 1.5, SCAN = 3.2, HOLD = .5, FADE = 1.3, END = PULSE + SCAN + HOLD + FADE;
  const draw = s => {
    const a = clamp(s / PULSE), b = clamp((s - PULSE - .2) / (SCAN - .2)), c = smooth((s - PULSE - SCAN - HOLD) / FADE); grid();
    const out = 1 - smooth(b * 5);
    if (out > 0) {
      const line = (w, col) => { x.globalAlpha = out; x.strokeStyle = col; x.lineWidth = w; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i <= 500 * a; i++) { const u = i / 500; x.lineTo(u * SW, 360 - pulse(u) * 235 + Math.sin(i * 12.9898) * 2.2); } x.stroke(); };
      line(14, 'rgba(255,150,80,.25)'); line(6, '#ffb27a'); x.fillStyle = '#fff'; x.beginPath(); x.arc(a * SW, 360 - pulse(a) * 235, 9, 0, 7); x.fill(); x.font = '600 32px Inter,system-ui,sans-serif'; x.fillStyle = '#ffb27a'; x.fillText('CH1  coil', 24, 46); x.globalAlpha = 1;
    }
    if (ready && b > 0 && c < 1) {
      /* whole lines first, then the one being swept, with the beam spot at its end */
      const p = b * 90, n = Math.floor(p), lh = SH / 90, e = (p - n) * SW; x.globalAlpha = 1 - c * .6; if (n > 0) x.drawImage(scan, 0, 0, SW, n * lh, 0, 0, SW, n * lh);
      if (n < 90 && e > 1) { x.drawImage(scan, 0, n * lh, e, lh, 0, n * lh, e, lh); x.fillStyle = '#fff'; x.beginPath(); x.arc(e, (n + .5) * lh, 6, 0, 7); x.fill(); } x.globalAlpha = 1;
    }
    if (ready && c > 0) { x.globalAlpha = c; x.drawImage(photo, 0, 0, SW, SH); x.globalAlpha = 1; }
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
  return { g, wire: [V(78, -58, 55), V(80, -66, 86), V(110, -104, 116), V(190, -150, 90)], cam: [-17, 8, 800, -6, 6, 0], small: [-14, 8, 800, 0, -10, 0],
    step(P, t) {
      /* the sequence runs once and rests on the photo; with reduced motion the photo is simply there */
      const s = still ? END : Math.min(t, END); if (ready || s < PULSE) { if (s !== was) { was = s; draw(s); } }
      spinners[0].rotation.y = still ? 0 : Math.sin(Math.min(t, 6) * 1.3) * .5;
    } };
};
