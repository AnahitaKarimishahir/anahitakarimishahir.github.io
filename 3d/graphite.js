/* Levitating graphite: the scroll story */
const K = Kit({
  fallback: ['../img/graphite-magnets.jpg', 'A graphite flake floating over an array of magnets'], floor: -14.5, shadow: 300,
  cams: [[32, 24, 260, 0, 16, 0], [24, 38, 270, 0, 16, 0], [20, 9, 130, 0, 19, 0], [30, 16, 900, 12, 125, -20], [24, 20, 330, 6, 48, 0],
    [28, 27, 850, -30, 62, 0], [30, 30, 300, -8, 22, 0], [22, 24, 210, 0, 20, 0], [34, 26, 800, 0, 60, 0]], long: [6],
  small: { 8: [34, 26, 900, 0, 120, 0] }
});
if (K) {
  const root = new THREE.Group(); K.scene.add(root); const m = graphiteModel(K, root);
  const scope = document.getElementById('scope'), sR = document.getElementById('sR'), sV = document.getElementById('sV'), cap = document.getElementById('cap'), pan = K.panel(118);
  let amp = 0, speed = 0; const trail = new Float32Array(220);
  const speedAt = P => P < 6.05 ? .8 : P < 6.93 ? .8 + Math.min(7, Math.floor((P - 6.05) / .11)) * .1 : 1.6;
  K.run((P, dt, tw) => {
    const A = K.arrive, ghost = .5 * (1 - smooth((P - .9) / .5));
    m.board.set(1); m.magnets.forEach(p => { p.set(still ? A(1) : (P - .72 - p.delay) / .4, ghost); p.pole.material.opacity = .62 * smooth((P - 1.25) / .2) * (1 - smooth((P - 1.95) / .3)); });
    /* flake drops towards the magnets, then rides a small gap */
    const land = A(2); m.flake.visible = land > 0;
    const out = smooth((P - 4.75) / .4), inn = A(3);
    m.laser.set(Math.min(inn, 1) * (1 - out), P < 3.2 && P > 2.6 ? .5 : 0); m.meter.set(Math.min(A(3) - .2, 1) * (1 - out)); m.laser.solid.position.y += out * 260; m.laser.solid.visible = inn > 0 && out < .99;
    m.polars.forEach((r, i) => r.rotation.y = (i ? -1 : 1) * smooth((P - 3.6) / .8) * 1.1);
    const lit = smooth((P - 3.62) / .1) * (1 - smooth((P - 4.72) / .06)); m.beam.material.opacity = .75 * lit; m.beam.visible = lit > .01; m.spot.material.opacity = lit; m.spot.scale.setScalar(26 + (still ? 0 : 3 * Math.sin(tw * 9)));
    m.fan.set(A(5), 0); m.anemo.set(A(5.12), 0); m.camera.set(A(5.25), 0);
    if (P > 6.35 && P < 7.95) { const c = smooth((P - 6.3) / .15) * (1 - smooth((P - 7.8) / .15)); m.camera.solid.visible = c < .5 && P > 5; }
    const blow = smooth((P - 5.75) / .25); speed = speedAt(P);
    const want = blow * rmsAt(speed) / .0375 * 2.5; amp = still ? want : amp + (want - amp) * (1 - Math.exp(-dt * 3));
    m.blades.rotation.z -= still ? 0 : dt * 13 * blow * speed; m.vane.rotation.z -= still ? 0 : dt * 6 * blow * speed;
    m.blow(.55 * blow, speed, tw);
    const h = 1 - Math.pow(1 - clamp(land), 3), T = still ? .4 : tw; m.shake(T, amp, 1.6 + (1 - h) * 70); m.flake.rotation.y += (1 - h) * 1.2;

    /* panel */
    const mode = P < 5.2 ? 0 : 1; scope.classList.toggle('on', (P > 3.6 && P < 4.95) || P > 5.95);
    if (!still && dt) { trail.copyWithin(0, 1); trail[219] = m.flake.position.x; }
    if (mode === 0) { const min = Math.round(20 * smooth((P - 3.7) / .95)); sR.textContent = 'Laser on'; sV.textContent = min + ' min'; cap.textContent = 'Movement of the flake: none.'; }
    else { sR.textContent = 'Airspeed'; sV.textContent = speed.toFixed(1) + ' m/s'; cap.textContent = 'RMS amplitude against airspeed (m/s), read off my poster graph.'; }
    pan.draw((g, w, H) => {
      g.strokeStyle = K.ink; g.globalAlpha = .15; g.beginPath(); for (const y of [20, 64, 108]) { g.moveTo(0, y - .5); g.lineTo(w, y - .5); } g.stroke(); g.globalAlpha = 1;
      if (mode === 0) { const f = smooth((P - 3.7) / .95); g.strokeStyle = K.accent; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 64); g.lineTo(w * f, 64); g.stroke(); g.fillStyle = K.soft; g.fillText('0', 0, 116); g.textAlign = 'right'; g.fillText('20 min', w, 116); g.textAlign = 'left'; return; }
      const X = v => 12 + (v - .8) / .9 * (w - 26), Y = r => 96 - r / .042 * 84;
      g.fillStyle = K.soft; g.textAlign = 'center'; for (const v of [.8, 1.1, 1.4, 1.7]) g.fillText(v.toFixed(1), X(v), 116); g.textAlign = 'left';
      g.strokeStyle = K.accent; g.globalAlpha = .45; g.lineWidth = 1.5; g.beginPath(); AIR.forEach((v, i) => { if (v <= speed + .01) i ? g.lineTo(X(v), Y(RMS[i])) : g.moveTo(X(v), Y(RMS[i])); }); g.stroke(); g.globalAlpha = 1; g.fillStyle = K.accent;
      AIR.forEach((v, i) => { if (v <= speed + .01 || P > 7.6) { g.globalAlpha = Math.abs(v - speed) < .01 ? 1 : .55; g.beginPath(); g.arc(X(v), Y(RMS[i]), Math.abs(v - speed) < .01 ? 5.5 : 4, 0, 7); g.fill(); } }); g.globalAlpha = 1;
    });
  });
}

/* try it yourself */
{
  const $ = id => document.getElementById(id), top = $('top'), chart = $('chart'), slide = $('v');
  const css = () => { const s = getComputedStyle(document.documentElement), d = isDark(); return { ink: d ? '#ececec' : '#1c1c1c', acc: d ? '#e0915f' : '#a8552a' }; };
  const fitTo = (c, h) => { const W = c.clientWidth || 300, H = Math.round(W * h), D = Math.min(devicePixelRatio || 1, 2); if (c.width !== Math.round(W * D)) { c.width = Math.round(W * D); c.height = H * D; c.style.height = H + 'px'; } const g = c.getContext('2d'); g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); g.font = '12px Inter,system-ui,sans-serif'; return [g, W, H]; };
  const plot = () => {
    const [g, W, H] = fitTo(chart, .68), c = css(), v = +slide.value, X = s => 44 + (s - .75) / 1 * (W - 58), Y = r => H - 38 - r / .042 * (H - 72);
    g.fillStyle = c.ink; g.strokeStyle = c.ink; for (const r of [0, .01, .02, .03, .04]) { g.globalAlpha = .14; g.beginPath(); g.moveTo(44, Y(r)); g.lineTo(W - 10, Y(r)); g.stroke(); g.globalAlpha = .7; g.textAlign = 'right'; g.fillText(r.toFixed(2), 38, Y(r) + 4); }
    g.textAlign = 'center'; for (const s of [.8, 1, 1.2, 1.4, 1.6]) g.fillText(s.toFixed(1), X(s), H - 20); g.fillText('Airspeed (m/s)', (44 + W) / 2, H - 4); g.textAlign = 'left'; g.fillText('RMS amplitude', 6, 16);
    g.globalAlpha = .5; g.strokeStyle = c.acc; g.lineWidth = 1.5; g.beginPath(); AIR.forEach((s, i) => i ? g.lineTo(X(s), Y(RMS[i])) : g.moveTo(X(s), Y(RMS[i]))); g.stroke(); g.lineWidth = 1;
    AIR.forEach((s, i) => { const on = Math.abs(s - v) < .01; g.globalAlpha = on ? 1 : .6; g.fillStyle = c.acc; g.beginPath(); g.arc(X(s), Y(RMS[i]), on ? 8 : 5, 0, 7); g.fill(); }); g.globalAlpha = 1;
  };
  const show = () => { const v = +slide.value, r = rmsAt(v); $('vv').textContent = v.toFixed(1) + ' m/s'; $('sA').textContent = '≈ ' + (r + 1e-6).toFixed(3); $('sP').textContent = Math.round(r / .0375 * 100) + '%'; plot(); };
  const path = []; let a = 0;
  const view = t => {
    const [g, W, H] = fitTo(top, .72), s = W / 74, c = css(); g.save(); g.translate(W / 2, H / 2);
    for (let i = -3; i <= 3; i++) for (const j of [-1, 0]) { g.fillStyle = isDark() ? '#6d7177' : '#c9c8c3'; g.beginPath(); g.roundRect((i * 12.7 - 6.1) * s, (j * 25.4 + .25) * s, 12.2 * s, 24.9 * s, 2 * s); g.fill(); }
    a += (rmsAt(+slide.value) / .0375 * 3 - a) * .06; if (still) a = rmsAt(+slide.value) / .0375 * 3; const q = shakeAt(t), x = q[0] * a, y = q[1] * a * .45;
    g.save(); g.translate(x * s, y * s); g.rotate(q[2] * a * .03); g.fillStyle = '#35363a'; g.fillRect(-7.5 * s, -7.5 * s, 15 * s, 15 * s); g.restore();
    path.push([x, y]); if (path.length > 90) path.shift(); g.strokeStyle = '#ff9a62'; g.lineWidth = 1.5; g.beginPath(); path.forEach((p, i) => i ? g.lineTo(p[0] * s, p[1] * s) : g.moveTo(p[0] * s, p[1] * s)); g.stroke();
    g.fillStyle = '#e8343f'; g.beginPath(); g.arc(x * s, y * s, 1.4 * s, 0, 7); g.fill(); g.restore(); g.fillStyle = c.ink; g.globalAlpha = .75; g.fillText('air →', 8, 18); g.globalAlpha = 1;
  };
  slide.addEventListener('input', show); const ro = new ResizeObserver(show); ro.observe(chart);
  let vis = false, on = false; const tick = now => { on = vis; if (!vis) return; view(now / 1000); requestAnimationFrame(tick); };
  const io = new IntersectionObserver(e => { vis = e[0].isIntersecting; if (vis && !on && !still) { on = true; requestAnimationFrame(tick); } }); io.observe(top);
  show(); view(.4); if (still) slide.addEventListener('input', () => { path.length = 0; view(.4); });
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => { show(); view(.4); });
}
