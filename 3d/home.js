/* Home: an oscilloscope whose copper cable leads down to a bench with four small experiments */
const BY = -1200;                                                     // height of the bench top
const CAMS = [[0, 3, 760, 0, 0, 0], [22, 12, 1150, 170, -520, 0], [28, 14, 820, -430, BY + 175, -190], [26, 24, 640, 40, BY + 70, -200], [22, 12, 860, 640, BY + 90, -150], [24, 30, 740, -190, BY + 40, 250], [14, 27, 2700, 40, BY + 20, 20]];
const SMALL = { 6: [14, 27, 4300, 30, BY + 20, 20] };                // cameras for phones
const K = Kit({
  fallback: ['img/coil-apparatus.jpg', 'The wind-turbine apparatus with a rotating platform above a pickup coil'], shadow: 620, follow: true, cams: CAMS,
  small: SMALL
});
if (K) {
  const { scene, mat, mesh, box, block, glow, halo } = K, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const cu = K.tint(K.std(0, .3, .55), 0xb5602e, 0xe0915f), now = scopeOpening(K); scene.add(now.g); CAMS[0] = now.cam; SMALL[0] = now.small;

  /* bench and models */
  const bench = new THREE.Group(); bench.position.y = BY; scene.add(bench); bench.add(block(1560, 40, 960, mat.iron, 0, -40, 40, 2)); for (const [x, z] of [[720, 460], [720, -380], [-720, 460], [-720, -380]]) bench.add(box(60, 700, 60, mat.oak, x, -390, z));
  const ground = mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.ShadowMaterial({ opacity: .15 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -740; ground.receiveShadow = true; bench.add(ground);
  const spot = (x, y, z, s) => { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); bench.add(g); return g; };
  const coil = coilModel(K, spot(-430, 76 * .85, -190, .85));
  const gr = graphiteModel(K, spot(40, 14 * .85, -220, .85)); gr.board.set(1); gr.magnets.forEach(p => p.set(1)); gr.laser.set(0); gr.meter.set(0); gr.fan.set(1); gr.anemo.set(1); gr.camera.set(0); gr.beam.visible = false; gr.spot.visible = false;
  const tq = torqueModel(K, spot(570, 0, -170, .8), true); tq.bench.set(0); for (const p of [tq.stand, tq.disk, tq.wheel, tq.load]) p.set(1); tq.stack(3);
  const ge = gelatinModel(K, spot(-130, 40 * .52, 260, .52)); for (const p of [ge.table, ge.source, ge.mirrors, ge.iris, ge.splitter, ge.diode, ge.cuvette, ge.spectro]) p.set(1); ge.lightTo(1); ge.beams[3].userData.set(1); ge.beams[4].userData.set(1); ge.trace.material.opacity = .9; ge.glows.forEach(g => { g.material.opacity = .8; });

  /* the wire that leaves the opening and runs across the bench */
  const w = BY + 3, DOWN = [V(305, -190, 10), V(250, -480, 30), V(60, -800, 40), V(-230, -1050, 30), V(-520, w + 40, 10), V(-690, w, 40), V(-560, w, 80), V(-300, w, 40), V(-170, w, -10), V(40, w, -30), V(280, w, -30), V(420, w, 40), V(560, w, 110), V(520, w, 330), V(300, w, 470), V(-130, w, 494), V(-480, w, 480), V(-640, w, 420)];
  const SEG = 520, path = new THREE.CatmullRomCurve3([...now.wire, ...DOWN], false, 'centripetal'), wire = mesh(new THREE.TubeGeometry(path, SEG, 2.3, 8), cu); wire.frustumCulled = false; scene.add(wire); K.retint();
  const sparks = [0, 1, 2, 3, 4].map(() => { const h = halo(0xff8a4a, 34, 0, 0, 0); scene.add(h); return h; });
  const reach = [[0, .1], [.6, .16], [1.5, .42], [2.3, .57], [3.3, .72], [4.3, .85], [5.3, 1], [9, 1]];

  const tags = [...document.querySelectorAll('.tag')], spots = [V(-430, BY + 330, -190), V(40, BY + 150, -220), V(570, BY + 240, -170), V(-130, BY + 130, 260)];
  let clock = 0;
  K.run((P, dt, tw) => {
    const t = still ? 1 : tw, up = P < 1.75; now.g.visible = up; if (up) now.step(P, tw);
    let i = 0; while (i < reach.length - 2 && P > reach[i + 1][0]) i++; const r = still ? 1 : mix(reach[i][1], reach[i + 1][1], smooth((P - reach[i][0]) / (reach[i + 1][0] - reach[i][0])));
    wire.geometry.setDrawRange(0, Math.round(SEG * r) * 8 * 6);
    sparks.forEach((s, k) => { const u = (t * .045 + k / 5) % 1; s.visible = u < r; if (s.visible) { path.getPointAt(u, s.position); s.position.y += 3; } });
    /* small models keep running */
    if (P > 1) {
      coil.rotor.rotation.y = t * 2.1; gr.blades.rotation.z = -t * 13; gr.vane.rotation.z = -t * 6; gr.blow(.4, 1.2, t); gr.shake(t, 1.8, 1.8);
      clock = t % 7.2; const a = ALPHA.gyro[2], T = Math.sqrt(2 * DROP.len / DROP.r / a), q = clamp(clock - .5, 0, T); let s = .5 * a * q * q * DROP.r; if (clock > T + 1) s *= 1 - smooth((clock - T - 1) / 1.1); tq.fall(s);
      ge.glows[4].material.opacity = .6 + .25 * Math.sin(t * 2);
    }
  });
  const v = V(0, 0, 0);
  /* the oscilloscope turns to face the reader as its screen scrolls in */
  const settled = CAMS[0][0], ride = document.getElementById('ride');
  K.after = (P, W, H) => {
    if (!still) CAMS[0][0] = settled - 62 * smooth(ride.getBoundingClientRect().top / H);
    tags.forEach((el, k) => { const on = P > 6.25; el.classList.toggle('on', on); if (!on) return; v.copy(spots[k]).project(K.camera); el.style.transform = `translate(${((v.x + 1) / 2 * W).toFixed(1)}px,${((1 - v.y) / 2 * H).toFixed(1)}px) translate(-50%,-50%)`; });
  };
}
