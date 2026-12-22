/* Keeps the 3D scenes smooth. pace() watches the frame rate and lowers the drawing resolution only on computers that cannot keep up;
   warm() prepares every material and shape before the first frame, so nothing stalls when a new part scrolls into view. */
const Speed = (renderer, scene, camera, stage) => {
  const canvas = renderer.domElement, dpr = Math.min(devicePixelRatio || 1, 1.5);
  const steps = [dpr, 1.25, 1, .8, .65, .5].filter((v, i) => i === 0 || v < dpr);
  let level = 0, last = 0, gaps = [], before = 0, tries = 0, skip = 10, frame = 0, settled = false;
  renderer.setPixelRatio(steps[0]);
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  const go = n => { level = n; renderer.setPixelRatio(steps[n]); renderer.shadowMap.needsUpdate = true; gaps = []; skip = 4; };

  return {
    /* call once per frame of the running loop, before drawing */
    pace(now) {
      const gap = now - last; last = now;
      renderer.shadowMap.needsUpdate = frame++ % (level > 2 ? 3 : 2) === 0;   // moving shadows look the same at half the rate
      if (settled || gap > 1500) return;
      if (skip > 0) { skip--; return; }
      gaps.push(gap); if (gaps.length < (gap > 60 ? 6 : 24)) return;
      const mid = gaps.sort((a, b) => a - b)[gaps.length >> 1]; gaps = [];
      if (before && mid > before * .93) {                                     // fewer pixels did not help: the limit is elsewhere
        before = 0; go(level - 1); if (++tries > 2) settled = true; return;
      }
      before = 0;
      if (mid > 22 && level < steps.length - 1) { before = mid; go(level + 1); }
    },
    /* a single stepped frame, outside the loop, always gets fresh shadows */
    fresh() { renderer.shadowMap.needsUpdate = true; },
    async warm() {
      canvas.style.opacity = 0;
      try { await Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 6000))]); } catch (e) { }
      /* draw everything once, tiny and unseen, so shapes, textures and shadow programs are already on the graphics card */
      const was = []; scene.traverse(o => { was.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
      renderer.setPixelRatio(.1); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera);
      was.forEach(([o, v, f]) => { o.visible = v; o.frustumCulled = f; });
      renderer.setPixelRatio(steps[level]); renderer.shadowMap.needsUpdate = true;
      canvas.style.transition = 'opacity .5s'; canvas.style.opacity = 1;
    },
    get ratio() { return steps[level]; }
  };
};
