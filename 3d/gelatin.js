/* Watching gelatin set: the scroll story */
const K = Kit({
  fallback: ['../img/gel-bench.jpg', 'The optical table with mirrors and mounts'], floor: -40.5, shadow: 760,
  cams: [[24, 27, 1900, 0, 70, 10], [28, 30, 1050, 190, 100, -130], [32, 26, 900, 60, 90, 100], [24, 15, 330, -300, 112, 6], [40, 22, 560, -330, 85, 90],
    [24, 10, 42, GEL_AT[0], 120, 0], [52, 14, 42, GEL_AT[0], 120, 0], [30, 20, 420, -310, 100, 30], [24, 27, 2050, 40, 70, 10]], long: [6, 7],
  small: { 4: [40, 22, 620, -320, 150, 80], 5: [24, 10, 46, GEL_AT[0], 123, 0], 6: [52, 14, 46, GEL_AT[0], 123, 0], 7: [30, 20, 560, -300, 165, 30] }
});
if (K) {
  const root = new THREE.Group(); K.scene.add(root); const m = gelatinModel(K, root), { mat, mesh, std, glow } = K;
  /* the inside of the sample: strands that morph from loose coils to a knitted network */
  const micro = new THREE.Group(); micro.position.set(...GEL_AT); root.add(micro);
  const rnd = seeded(42), V = (x, y, z) => new THREE.Vector3(x, y, z), strands = [], G = 3, gap = 4.1, nodes = [];
  for (let i = 0; i < G; i++) for (let j = 0; j < G + 1; j++) for (let k = 0; k < G; k++) nodes.push(V((i - 1) * gap, (j - 1.5) * gap, (k - 1) * gap).add(V(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(1.5)));
  const at = (i, j, k) => nodes[(i * (G + 1) + j) * G + k], inside = (i, j, k) => i >= 0 && i < G && j >= 0 && j < G + 1 && k >= 0 && k < G;
  const colors = [std(0xd8a24a, .55), std(0xc98a4b, .55), std(0xe3bd7a, .55), std(0xb87446, .55)];
  for (let s = 0; s < 78; s++) {
    let c = [Math.floor(rnd() * G), Math.floor(rnd() * (G + 1)), Math.floor(rnd() * G)]; const walk = [at(...c)]; let prev = -1;
    while (walk.length < 4) { const ax = Math.floor(rnd() * 3), d = rnd() < .5 ? -1 : 1, q = [...c]; q[ax] += d; if (ax === prev || !inside(...q)) { prev = -1; continue; } prev = ax; c = q; walk.push(at(...c)); }
    /* knitted: follow the nodes, twisting around the shared line so neighbours form helices */
    const spine = new THREE.CatmullRomCurve3(walk, false, 'catmullrom', .25), ph = (s % 3) * 2.094, net = [];
    for (let i = 0; i <= 44; i++) { const u = i / 44, p = spine.getPoint(u), t = spine.getTangent(u), a = V(0, 1, 0).cross(t); if (a.length() < .1) a.set(1, 0, 0); a.normalize(); const b = t.clone().cross(a), w = ph + u * 34; net.push(p.addScaledVector(a, Math.cos(w) * .2).addScaledVector(b, Math.sin(w) * .2)); }
    /* loose: a random coil around its own spot */
    const o = V((rnd() - .5) * 9.4, (rnd() - .5) * 13, (rnd() - .5) * 9.4), wander = [], p = V(0, 0, 0); let h = V(rnd() - .5, rnd() - .5, rnd() - .5).normalize();
    for (let i = 0; i < 13; i++) { wander.push(p.clone()); h.add(V(rnd() - .5, rnd() - .5, rnd() - .5).multiplyScalar(2.1)).normalize(); p.addScaledVector(h, .62); if (p.length() > 1.6) h.addScaledVector(p, -.5).normalize(); }
    const mid = V(0, 0, 0); wander.forEach(q => mid.add(q)); mid.multiplyScalar(1 / 13); wander.forEach(q => q.sub(mid));
    const ga = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wander), 88, .105, 6), gb = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(net), 88, .105, 6);
    /* the target is stored relative to the strand's own spot, because the strand drifts around it */
    gb.translate(-o.x, -o.y, -o.z); ga.morphAttributes.position = [gb.attributes.position]; ga.morphAttributes.normal = [gb.attributes.normal];
    const me = mesh(ga, colors[s % 4]); me.castShadow = me.receiveShadow = false; me.frustumCulled = false; me.position.copy(o); micro.add(me); strands.push({ me, o, d: rnd() * .42, a: rnd() * 6, b: rnd() * 6 });
  }
  const knots = nodes.map(n => { const k = mesh(new THREE.SphereGeometry(.42, 20, 14), std(0xf4e3bf, .4), n.x, n.y, n.z); k.castShadow = false; micro.add(k); return k; });
  /* light, drawn as short dashes that enter from the right */
  const N = 190, ray = new THREE.InstancedMesh(new THREE.CylinderGeometry(.055, .055, 1, 6), glow(0xf02a2a, .95), N), q = new THREE.Object3D(), up = V(0, 1, 0); ray.frustumCulled = false; micro.add(ray);
  const photons = Array.from({ length: N }, () => { const to = rnd() < .3 ? V((rnd() - .5) * .2, (rnd() - .5) * .2, 1) : V(rnd() - .5, rnd() - .5, rnd() - .5); return { y: (rnd() - .5) * 1.8, z: (rnd() - .5) * 1.8, x: 4.6 - rnd() * 9.2, to: to.normalize(), luck: rnd(), ph: rnd() }; });
  /* the same light seen from outside: a fan of faint scattered rays */
  const spray = new THREE.Group(); spray.position.set(...GEL_AT); root.add(spray); const sprayMat = glow(0xf02a2a, 0);
  for (let i = 0; i < 46; i++) { const d = V(rnd() - .5, rnd() - .5, rnd() - .5).normalize(); if (i < 8) d.set((rnd() - .5) * .2, (rnd() - .5) * .2, 1).normalize(); const r = 7 + rnd() * 24, o = K.rod([d.x * 5, d.y * 5, d.z * 5], [d.x * r, d.y * r, d.z * r], .22, sprayMat, 5); o.castShadow = false; spray.add(o); }

  const $ = id => document.getElementById(id), scope = $('scope'), sR = $('sR'), sV = $('sV'), cap = $('cap'), pan = K.panel(124);
  const knit = P => P < 6.02 ? 0 : P < 6.9 ? smooth((P - 6.1) / .75) : P < 7.1 ? 1 - smooth((P - 6.93) / .12) * 1 : clamp((P - 7.12) / .72);
  K.run((P, dt, tw) => {
    const A = K.arrive, ghost = .5 * (1 - smooth((P - 3.4) / .6));
    m.table.set(1); m.source.set(A(1), ghost); m.mirrors.set(A(1.1), ghost); m.iris.set(A(1.2), ghost); m.splitter.set(A(2), ghost); m.diode.set(A(2.12), ghost); m.cuvette.set(A(3), ghost); const aside = P > 4.6 && P < 7.2 ? smooth((K.view[2] - 330) / 90) : 1; m.spectro.set(Math.min(1, A(4)) * aside, aside < 1 ? 0 : ghost);
    /* beam finds its way through as the parts arrive */
    const a = still ? (P >= 1 ? 1 : 0) : smooth((P - 1.62) / .4), b = still ? (P >= 2 ? 1 : 0) : smooth((P - 2.55) / .2), c = still ? (P >= 2 ? 1 : 0) : smooth((P - 2.7) / .25);
    m.lightTo(a); m.beams[3].userData.set(b); m.beams[4].userData.set(c); m.glows.forEach((g, i) => g.material.opacity = .8 * [smooth(a * 5 - 1.2), smooth(a * 5 - 2.6), b, b, 0][i]);
    m.trace.material.opacity = b * .95; m.trace.visible = b > .02;

    /* zoom: everything but the sample fades out of the way */
    const near = K.view[2], z = 1 - smooth((near - 60) / 90), far = near > 60, k = still && P > 6 ? 1 : knit(P);
    for (const p of [m.table, m.source, m.mirrors, m.iris, m.splitter, m.diode, m.spectro, m.cuvette]) p.home.visible = far; m.glows.forEach(g => g.visible = far); K.floor.visible = far;
    m.beams.forEach((o, i) => { o.visible = far && o.scale.y > .002; });
    m.gelMat.opacity = .3 + .3 * k; m.gelMat.color.set(0xf0d9a0);
    micro.visible = near < 150; spray.visible = far && P > 2.9;
    if (micro.visible) {
      strands.forEach(s => { const u = smooth((k - s.d) / .5), f = still ? 0 : 1 - u, t = tw * .5; s.me.morphTargetInfluences[0] = u; s.me.position.set(s.o.x + Math.sin(t + s.a) * .35 * f, s.o.y + Math.sin(t * .8 + s.b) * .35 * f, s.o.z + Math.cos(t * .9 + s.a) * .35 * f); s.me.rotation.set(Math.sin(t * .7 + s.b) * .5 * f, Math.sin(t * .5 + s.a) * .7 * f, 0); });
      knots.forEach((n, i) => n.scale.setScalar(Math.max(.001, smooth((k - .45 - (i % 5) * .05) / .3))));
      const T = still ? 0 : tw * .3; photons.forEach((p, i) => {
        const u = (T + p.ph) % 1, d = u * 26, hit = 11 - p.x, turn = p.luck < .05 + .62 * k && d > hit; let x = 11 - d, y = p.y, zz = p.z; const dir = turn ? p.to : V(-1, 0, 0);
        if (turn) { const e = d - hit; x = p.x + p.to.x * e; y += p.to.y * e; zz += p.to.z * e; } q.position.set(x, y, zz); q.quaternion.setFromUnitVectors(up, dir); const fade = Math.min(1, u * 8, (1 - u) * 8); q.scale.set(fade, 1.1 * fade + .001, fade); q.updateMatrix(); ray.setMatrixAt(i, q.matrix);
      }); ray.instanceMatrix.needsUpdate = true;
    }
    const glowK = c * (P < 6.9 ? .22 : .25 + .75 * k); sprayMat.opacity = .5 * glowK * (P > 3.4 ? 1 : 0); m.glows[4].material.opacity = P > 3.3 ? glowK : 0; m.glows[4].scale.setScalar(24 + 26 * glowK);

    /* panel */
    const data = P > 6.98; scope.classList.toggle('on', P > 4.55);
    if (!data) {
      const T = still && P > 6 ? 20 : P < 6.05 ? 55 : mix(55, 20, clamp((P - 6.05) / .8)); sR.textContent = 'Sample'; sV.textContent = Math.round(T) + ' °C'; cap.textContent = k < .15 ? 'Loose strands: little light turned aside.' : k < .85 ? 'The network is forming.' : 'Set. The net holds the water in place.';
      pan.draw((g, w) => {
        g.fillStyle = K.soft; g.fillText('Light toward the detector', 0, 14); g.globalAlpha = .15; g.fillStyle = K.ink; g.fillRect(0, 24, w, 10); g.globalAlpha = 1; g.fillStyle = '#e03a3a'; g.fillRect(0, 24, w * (.14 + .72 * k), 10);
        g.fillStyle = K.soft; g.fillText('Temperature', 0, 62); g.globalAlpha = .15; g.fillStyle = K.ink; g.fillRect(0, 72, w, 10); g.globalAlpha = 1; g.fillStyle = K.accent; g.fillRect(0, 72, w * (T - 10) / 50, 10);
        g.fillStyle = K.soft; g.fillText('Bars are an illustration.', 0, 112);
      }); return;
    }
    const mins = P > 7.95 || still ? 150 : Math.round(150 * clamp((P - 7.12) / .72)); sR.textContent = 'Time'; sV.textContent = mins + ' min'; cap.textContent = 'Scattered light (counts). Points: our readings. Line: our Avrami fit.';
    pan.draw((g, w) => {
      const X = t => 36 + t / 150 * (w - 40), Y = v => 102 - (v - 3700) / 2600 * 94; g.fillStyle = K.soft; for (const v of [4000, 5000, 6000]) { g.globalAlpha = .15; g.strokeStyle = K.ink; g.beginPath(); g.moveTo(36, Y(v)); g.lineTo(w, Y(v)); g.stroke(); g.globalAlpha = 1; g.fillText(v, 0, Y(v) + 4); }
      g.textAlign = 'center'; for (const t of [0, 50, 100]) g.fillText(t, X(t), 119); g.textAlign = 'right'; g.fillText('150', w, 119); g.textAlign = 'left';
      g.fillStyle = K.accent; g.globalAlpha = .55; for (let i = 0; i < mins; i++) { g.beginPath(); g.arc(X(i + 1), Y(GEL[i]), 1.8, 0, 7); g.fill(); } g.globalAlpha = 1;
      g.strokeStyle = K.blue; g.lineWidth = 2; g.beginPath(); for (let t = 1; t <= mins; t += 2) g[t === 1 ? 'moveTo' : 'lineTo'](X(t), Y(gelFit(t))); g.stroke();
    });
  });
}

/* try it yourself */
{
  const $ = id => document.getElementById(id), c = $('chart'), k = $('k'), n = $('n');
  const miss = (K, N) => Math.sqrt(GEL.reduce((a, v, i) => a + (v - gelFit(i + 1, K, N)) ** 2, 0) / GEL.length);
  const draw = () => {
    const W = c.clientWidth || 300, H = Math.round(Math.max(240, W * .5)), D = Math.min(devicePixelRatio || 1, 2), d = isDark(), ink = d ? '#ececec' : '#1c1c1c', acc = d ? '#e0915f' : '#a8552a', blue = d ? '#86a8de' : '#2f62ab';
    c.width = W * D; c.height = H * D; c.style.height = H + 'px'; const g = c.getContext('2d'); g.scale(D, D); g.font = '12px Inter,system-ui,sans-serif';
    const X = t => 48 + t / 152 * (W - 60), Y = v => H - 40 - (v - 3700) / 2600 * (H - 74); g.fillStyle = g.strokeStyle = ink;
    for (const v of [4000, 4500, 5000, 5500, 6000]) { g.globalAlpha = .13; g.beginPath(); g.moveTo(48, Y(v)); g.lineTo(W - 10, Y(v)); g.stroke(); g.globalAlpha = .7; g.textAlign = 'right'; g.fillText(v, 42, Y(v) + 4); }
    g.textAlign = 'center'; for (const t of [0, 30, 60, 90, 120, 150]) g.fillText(t, X(t), H - 22); g.fillText('Time (minutes)', W / 2 + 20, H - 5); g.textAlign = 'left'; g.fillText('Scattered light (counts)', 8, 16);
    g.fillStyle = acc; g.globalAlpha = .6; GEL.forEach((v, i) => { g.beginPath(); g.arc(X(i + 1), Y(v), 2.6, 0, 7); g.fill(); }); g.globalAlpha = 1;
    g.strokeStyle = blue; g.lineWidth = 2.5; g.beginPath(); for (let t = 0; t <= 150; t++) g[t ? 'lineTo' : 'moveTo'](X(t), Y(gelFit(t, +k.value, +n.value))); g.stroke();
    $('kv').textContent = (+k.value).toFixed(3); $('nv').textContent = (+n.value).toFixed(2); $('sE').textContent = Math.round(miss(+k.value, +n.value)); $('sB').textContent = Math.round(miss(.022, .815));
  };
  k.addEventListener('input', draw); n.addEventListener('input', draw); $('ours').addEventListener('click', () => { k.value = .022; n.value = .82; draw(); });
  const ro = new ResizeObserver(draw); ro.observe(c); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', draw);
}
