/* Measuring torque three ways: the scroll story */
const K = Kit({
  fallback: ['../img/torque-apparatus.jpg', 'The rotating disk apparatus with hanging weights'], floor: -760, shadow: 950, low: -4,
  cams: [[26, 14, 2700, 60, -230, 0], [30, 17, 1250, 20, 110, 0], [16, 12, 1350, 150, 60, 0], [20, 11, 1950, 290, -40, 0], [14, 11, 2700, 270, -230, 0], [26, 9, 1800, 350, -340, 0],
    [24, 30, 1050, 40, 180, 0], [18, 13, 1850, 270, -20, 0], [24, 13, 3000, 170, -240, 0]], long: [7],
  small: { 3: [20, 11, 2300, 210, 210, 0], 4: [14, 11, 2900, 220, 120, 0], 5: [26, 9, 2300, 320, -130, 0], 6: [24, 30, 1500, 90, 330, 0], 7: [18, 13, 2300, 210, 210, 0], 8: [24, 13, 3100, 170, 60, 0] }
});
if (K) {
  const root = new THREE.Group(); K.scene.add(root); const m = torqueModel(K, root);
  const $ = id => document.getElementById(id), scope = $('scope'), sR = $('sR'), sV = $('sV'), cap = $('cap'), pan = K.panel(196);
  const noise = (() => { const r = seeded(11); return Array.from({ length: 80 }, () => r() * 2 - 1); })(), fuzz = (() => { const r = seeded(5); return Array.from({ length: 40 }, () => r() * 2 - 1); })();
  /* one drop: hold, fall at the measured rate, pause, wind back up */
  let n = 1, clock = 0, s = 0, fallT = 0;
  const time = a => Math.sqrt(2 * DROP.len / DROP.r / a);
  K.run((P, dt, tw) => {
    const A = K.arrive, ghost = .5 * (1 - smooth((P - 1.7) / .6));
    m.bench.set(1); m.stand.set(A(1), ghost); m.disk.set(A(1.12), ghost); m.wheel.set(A(2), ghost); m.load.set(A(2.1), ghost); m.video.set(Math.min(1, A(4)) * (1 - smooth((P - 4.95) / .25)) + (P > 6 ? smooth((P - 7.95) / .3) : 0), 0); m.sonic.set(A(5), 0); m.phone.set(A(6), 0);
    const want = P < 7.05 ? 1 : 1 + Math.min(4, Math.floor((P - 7.05) / .18)); if (want !== n) { n = want; clock = 0; } m.stack(n);
    const a = ALPHA.gyro[n - 1], T = time(a), t = clock - .7;
    if (P > 2.85 && !still) clock += dt; else clock = 0;
    fallT = clamp(t, 0, T); s = .5 * a * fallT * fallT * DROP.r; if (t > T + .9) { const u = smooth((t - T - .9) / 1.1); s *= 1 - u; if (u >= 1) clock = 0; }
    if (still) { s = P > 3 ? 150 : 0; fallT = T * .7; } m.fall(s);
    const w = a * fallT;

    /* sound pulses between the sensor and the mass */
    const son = smooth((P - 5.2) / .2) * (1 - smooth((P - 5.95) / .15));
    m.rings.forEach((r, i) => { const u = still ? i / 5 : (tw * .9 + i / 5) % 1, gap = m.mass.position.y - DROP.sensor - 8, k = u < .5 ? u * 2 : 2 - u * 2; r.visible = son > .01; r.position.set(358, DROP.sensor + 6 + k * gap, 0); r.scale.setScalar(12 + k * gap * .16); r.material.opacity = son * .85 * Math.sin(Math.PI * Math.min(1, u * 1.02)); });

    /* panel */
    scope.classList.toggle('on', P > 3.2); const chart = P > 7.02;
    sR.textContent = n * 50 + ' g'; sV.textContent = w.toFixed(1) + ' rad/s';
    cap.textContent = chart ? 'Angular acceleration (rad/s²) against torque. My measured values.' : 'Slopes are my results for 50 g. The jitter is drawn in to show how each one behaved.';
    pan.draw((g, W, H) => {
      const line = (y, o = .16) => { g.strokeStyle = K.ink; g.globalAlpha = o; g.lineWidth = 1; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.globalAlpha = 1; };
      if (!chart) {
        const X = q => q / T * W;
        [['Video', K.accent, 4.1], ['Ultrasonic', K.blue, 5.1], ['Phone gyroscope', K.accent, 6.1]].forEach(([name, col, from], i) => {
          const y0 = 60 + i * 64, on = P > from; line(y0); g.fillStyle = K.soft; g.globalAlpha = on ? 1 : .35; g.fillText(name, 0, y0 - 44); g.globalAlpha = 1; if (!on) return;
          g.strokeStyle = g.fillStyle = col; g.lineWidth = 2; const av = i ? ALPHA.gyro[n - 1] : ALPHA.video[n - 1], Y = v => y0 - v / 5.2 * 42;
          if (i === 0) for (let q = 0; q <= 16; q++) { const h = q / 16 * T; if (h > fallT) break; g.beginPath(); g.arc(X(h), Math.min(y0, Y(av * h + fuzz[q] * .3)), 2.6, 0, 7); g.fill(); }
          if (i === 1) { g.beginPath(); for (let q = 0; q < 60; q++) { const h = q / 59 * T; if (h > fallT) break; const y = y0 - 18 - noise[q] * 20; q ? g.lineTo(X(h), y) : g.moveTo(X(h), y); } g.stroke(); }
          if (i === 2) { g.beginPath(); g.moveTo(0, y0); g.lineTo(X(fallT), Y(av * fallT)); g.stroke(); }
        });
        return;
      }
      const X = q => 24 + q / .053 * (W - 30), Y = v => 156 - v / 2.6 * 116; g.fillStyle = K.soft; for (const v of [0, 1, 2]) { line(Y(v)); g.fillText(v, 0, Y(v) + 4); }
      g.textAlign = 'center'; for (const v of [.01, .03, .05]) g.fillText(v.toFixed(2), X(v) - 4, 174); g.fillText(K.narrow ? '● phone  ○ video' : 'Torque (N·m)', W / 2 + 10, 192); g.textAlign = 'left';
      const last = P > 7.95 ? 5 : n; if (last === 5) { g.strokeStyle = K.accent; g.globalAlpha = .5; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(TAU[0]), Y(.791)); g.lineTo(X(TAU[4]), Y(2.369)); g.stroke(); g.globalAlpha = 1; }
      for (let i = 0; i < last; i++) { g.fillStyle = K.accent; g.beginPath(); g.arc(X(TAU[i]), Y(ALPHA.gyro[i]), 5, 0, 7); g.fill(); g.strokeStyle = K.accent; g.lineWidth = 1.6; g.beginPath(); g.arc(X(TAU[i]), Y(ALPHA.video[i]), 4.4, 0, 7); g.stroke(); g.fillStyle = K.blue; g.beginPath(); g.moveTo(X(TAU[i]), 20); g.lineTo(X(TAU[i]) - 5, 29); g.lineTo(X(TAU[i]) + 5, 29); g.fill(); }
      g.fillStyle = K.blue; g.fillText('Ultrasonic: ▲ about 20', 0, 12);
    });
    if (chart) cap.textContent = '● phone  ○ video. Vertical axis: angular acceleration, rad/s².';
  });
}
