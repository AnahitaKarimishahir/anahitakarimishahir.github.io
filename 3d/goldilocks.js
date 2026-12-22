/* The Goldilocks Coil in 3D. Units are millimetres; the top of the base is y = 0. */
{
const $ = id => document.getElementById(id);
const canvas = $('gl'), stage = $('stage');
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const dark = () => {
  const t = document.documentElement.dataset.theme;
  return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
};
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
const mix = (a, b, t) => a + (b - a) * t;

/* measured values, from the July 2025 notebook */
const RM = 14, ARM = 70, DISK = 85;
const RC = [3.5, 7, 14, 28, 42], MV = [416, 768, 1000, 860, 688];

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { renderer = null; }

if (!renderer) {
  const im = new Image(); im.src = '../img/coil-apparatus.jpg'; im.alt = 'The finished wind-turbine apparatus'; im.className = 'fallback';
  canvas.replaceWith(im);
} else {
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 20, 6000), speed = Speed(renderer, scene, camera, stage);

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
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(-260, 620, 420); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 7; key.shadow.bias = -.0006; key.shadow.normalBias = 1;
  Object.assign(key.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 100, far: 1600 });
  scene.add(key, new THREE.HemisphereLight(0xffffff, 0xb9b2a8, .5));

  /* materials */
  const std = (color, roughness, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
  const slate = std(0x50565e, .55), slate2 = std(0x474c54, .6);
  const steel = std(0xc9ccd0, .25, 1), silver = std(0xe2e4e6, .16, 1), black = std(0x1d1e20, .5, .3);
  const card = std(0xb98d58, .9), copper = std(0xc2362a, .35, .35), tape = std(0xf4f4f2, .8, 0, { side: THREE.DoubleSide });
  const clear = std(0xc4dbe6, .06, 0, { transparent: true, opacity: .36, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6 });
  const rim = std(0xaec6d2, .12, 0, { transparent: true, opacity: .6, envMapIntensity: 1.4 });
  const blade = std(0x9a948a, .45, .3, { side: THREE.DoubleSide });

  const mesh = (geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
    m.castShadow = mat !== clear; m.receiveShadow = !mat.transparent; return m;
  };
  const cyl = (r, h, mat, x, y, z, seg = 48) => mesh(new THREE.CylinderGeometry(r, r, h, seg), mat, x, y, z);
  const slab = (pts, h, bevel = 1.2) => {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * bevel, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0); return g;
  };

  /* each part owns a solid group and a faint outline that shows where it will go */
  const parts = [];
  const lineMat = new THREE.LineBasicMaterial({ color: 0xa8552a, transparent: true, opacity: .5 });
  const part = (parent, from, build) => {
    const home = new THREE.Group(), solid = new THREE.Group(); home.add(solid); parent.add(home); build(solid);
    const mat = lineMat.clone(), ghost = new THREE.Group();
    solid.updateMatrixWorld(true);
    const inv = solid.matrixWorld.clone().invert();
    solid.traverse(o => {
      if (!o.isMesh || o.userData.noGhost) return;
      const l = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 35), mat);
      l.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); ghost.add(l);
    });
    home.add(ghost);
    const p = {
      home, solid, ghost,
      set(t, g) {
        const k = 1 - Math.pow(1 - clamp(t), 3);
        solid.visible = t > .001;
        solid.position.set(from[0] * (1 - k), from[1] * (1 - k), from[2] * (1 - k));
        solid.scale.setScalar(mix(.86, 1, k));
        mat.opacity = g * (1 - smooth(t * 1.3)); ghost.visible = mat.opacity > .004;
      }
    };
    parts.push(p); return p;
  };

  /* --- 1. body --- */
  const root = new THREE.Group(); scene.add(root);
  const frame = part(root, [0, 170, 0], g => {
    const S = 135, c = 9, w = 3.2, d = 50, pts = [];
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, R = (x, y) => pts.push([x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
      R(S, -S + c); R(S, -w); R(d, -w); R(d, w); R(S, w); R(S, S - c); R(S - c, S);
    }
    const base = mesh(slab(pts, 14), slate, 0, -14, 0); base.rotation.y = Math.PI / 4; g.add(base);
    const hex = [[-24, -10], [-12, -20], [12, -20], [24, -10], [24, 14], [-24, 14]];
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, leg = mesh(slab(hex, 62), slate2, Math.sin(a) * 146, -76, Math.cos(a) * 146);
      leg.rotation.y = a; g.add(leg);
    }
    for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(22, 272, 13), slate, s * 166, 136, 0));
    g.add(mesh(new THREE.BoxGeometry(372, 11, 26), slate, 0, 277, 0));
    g.add(cyl(8, 26, slate2, 0, 13, 0), cyl(12, 9, steel, 0, 267, 0));
  });

  /* --- 2. rotor --- */
  const rotor = new THREE.Group(); root.add(rotor);
  const spin = part(rotor, [0, 260, 0], g => {
    g.add(cyl(3, 238, steel, 0, 145, 0, 16));
    for (const y of [38, 49, 58, 212]) g.add(cyl(6.5, 5, steel, 0, y, 0, 6));
    /* clear disk with four rim slots */
    const pts = [], n = 180, half = Math.asin(3.2 / DISK);
    for (let i = 0; i < 4; i++) {
      const a0 = i * Math.PI / 2;
      const at = (r, a) => pts.push([r * Math.cos(a), r * Math.sin(a)]);
      const cut = (r, s) => pts.push([r * Math.cos(a0) - s * 3.2 * Math.sin(a0), r * Math.sin(a0) + s * 3.2 * Math.cos(a0)]);
      cut(DISK - .1, -1); cut(66, -1); cut(66, 1); cut(DISK - .1, 1);
      for (let k = 1; k < n / 4; k++) at(DISK, a0 + half + (Math.PI / 2 - 2 * half) * k / (n / 4));
    }
    const plate = mesh(slab(pts, 5, .6), clear, 0, 42, 0); plate.castShadow = true; g.add(plate);
    const edge = mesh(new THREE.TorusGeometry(DISK, .9, 6, 120), rim, 0, 44.5, 0); edge.rotation.x = Math.PI / 2; edge.userData.noGhost = true; g.add(edge);
    /* two half bottles, offset into an S */
    const r = 37, off = 25, h = 138, y = 135;
    for (const s of [1, -1]) {
      const start = s > 0 ? Math.PI / 2 : -Math.PI / 2;
      const shell = mesh(new THREE.CylinderGeometry(r, r, h, 40, 1, true, start, Math.PI), clear, s * off, y, 0);
      shell.castShadow = true; g.add(shell);
      for (const yy of [y - h / 2 + 7, y + h / 2 - 7, y - 18, y + 18]) {
        const band = mesh(new THREE.TorusGeometry(r + .3, .7, 6, 40, Math.PI), rim, s * off, yy, 0);
        band.rotation.set(Math.PI / 2, 0, s > 0 ? Math.PI : 0); band.userData.noGhost = true; g.add(band);
      }
      for (const e of [-1, 1]) { const lip = cyl(.9, h, rim, s * off + e * r, y, 0, 8); lip.userData.noGhost = true; g.add(lip); }
      const half2 = []; for (let i = 0; i <= 32; i++) { const a = Math.PI * i / 32; half2.push([r * Math.cos(a), r * Math.sin(a)]); }
      for (const yy of [y - h / 2, y + h / 2 - 5]) {
        const cap = mesh(slab(half2, 5, .4), card, s * off, yy, 0); cap.rotation.y = s > 0 ? 0 : Math.PI; g.add(cap);
      }
      for (const a of [.35, .62]) {
        const st = mesh(new THREE.CylinderGeometry(r - .8, r - .8, 104, 6, 1, true, start + a * Math.PI, .24), tape, s * off, y, 0);
        st.userData.noGhost = true; if (s < 0) g.add(st);
      }
    }
  });

  /* --- 3. magnet, on the +x arm of the disk --- */
  const magMat = silver.clone(), boltMat = black.clone(); magMat.transparent = boltMat.transparent = true;
  const magnet = part(rotor, [0, -95, 0], g => {
    g.add(cyl(RM, 5, magMat, ARM, 33.6, 0, 64), cyl(RM, 5, magMat, ARM, 38.9, 0, 64));
    g.add(cyl(9, 1.6, boltMat, ARM, 48, 0), cyl(5, 5, boltMat, ARM, 51, 0, 6));
  });

  /* --- 4. coil, sitting in a slot at 45 degrees --- */
  const CX = ARM * Math.SQRT1_2, CZ = CX, CA = -Math.PI / 4;   // rotor angle that puts the magnet over the coil
  let coilBody, coilTop; const rings = [];
  const coil = part(root, [120, 0, 120], g => {
    coilBody = cyl(1, 26, slate2, CX, 13, CZ, 64); coilTop = cyl(1, 3.4, slate, CX, 27.6, CZ, 64);
    g.add(coilBody, coilTop);
    for (let i = 0; i < 4; i++) {
      const t = mesh(new THREE.BufferGeometry(), copper, CX, 28 + (i > 1 ? 1.1 : 0), CZ);
      t.rotation.x = Math.PI / 2; t.userData.noGhost = true; rings.push(t); g.add(t);
    }
    const lead = (a, b, c) => {
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(CX + a, 3, CZ + b), new THREE.Vector3(76 + c, 1.4, 62 - c), new THREE.Vector3(104 + c, 1.6, 84 - c), new THREE.Vector3(112 + c, -8, 92 - c), new THREE.Vector3(116 + c, -50, 97 - c), new THREE.Vector3(140 + c, -75, 120 - c), new THREE.Vector3(230 + c, -75, 170 - c)]);
      const m = mesh(new THREE.TubeGeometry(curve, 60, .7, 6), copper); m.userData.noGhost = true; g.add(m);
    };
    lead(6, 2, 0); lead(2, 6, 9);
  });
  let rcNow = 0;
  const setCoil = rc => {
    if (Math.abs(rc - rcNow) < .05) return; rcNow = rc;
    const body = new THREE.CylinderGeometry(rc + 5, rc + 5, 26, 64), top = new THREE.CylinderGeometry(rc + 5, rc + 5, .8, 64);
    coilBody.geometry.dispose(); coilBody.geometry = body; coilTop.geometry.dispose(); coilTop.geometry = top; coilTop.position.y = 26.4;
    rings.forEach((t, i) => { t.geometry.dispose(); t.geometry = new THREE.TorusGeometry(Math.max(1.6, rc + (i % 2 ? .75 : -.75)), .85, 8, 72); });
    face.scale.set(rc, rc, 1);
    const u = clamp(RC.findIndex(r => r >= rc) - 1, 0, 3), f = clamp((rc - RC[u]) / (RC[u + 1] - RC[u]));
    pulse = pulses[u].map((v, k) => mix(v, pulses[u + 1][k], f));
  };

  /* --- 5. fan --- */
  const blades = new THREE.Group();
  const FZ = -400;
  const fan = part(root, [0, 0, -420], g => {
    const R = 185, y = 120, ring = (r, z, t = 1.6) => { const m = mesh(new THREE.TorusGeometry(r, t, 6, 96), black, 0, y, FZ + z); m.userData.noGhost = r !== R; g.add(m); };
    for (const z of [-34, 34]) ring(R, z, 4);
    for (let i = 1; i < 12; i++) { const r = 28 + i * 13; ring(r, 38 * Math.cos(i / 12 * 1.1) + 6, .8); }
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * 2 * Math.PI, pts = [];
      for (let k = 0; k <= 8; k++) { const r = mix(26, R, k / 8); pts.push(new THREE.Vector3(r * Math.cos(a), y + r * Math.sin(a), FZ + mix(46, 34, (k / 8) ** 2))); }
      const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, .8, 5), black); m.userData.noGhost = true; g.add(m);
    }
    const hub = cyl(28, 8, steel, 0, y, FZ + 48); hub.rotation.x = Math.PI / 2; g.add(hub);
    const motor = cyl(42, 60, black, 0, y, FZ - 50); motor.rotation.x = Math.PI / 2; g.add(motor);
    blades.position.set(0, y, FZ); g.add(blades);
    for (let i = 0; i < 3; i++) {
      const geo = new THREE.RingGeometry(26, 168, 16, 8, 0, 1.45), p = geo.attributes.position;
      for (let k = 0; k < p.count; k++) { const a = Math.atan2(p.getY(k), p.getX(k)); p.setZ(k, (a - .7) * 34); }
      geo.computeVertexNormals();
      const b = mesh(geo, blade); b.rotation.z = i * 2 * Math.PI / 3; b.userData.noGhost = true; blades.add(b);
    }
    for (const s of [-1, 1]) {
      const c = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 192, y, FZ), new THREE.Vector3(s * 192, -20, FZ), new THREE.Vector3(s * 180, -70, FZ + 20), new THREE.Vector3(s * 170, -72, FZ + 110)]);
      const m = mesh(new THREE.TubeGeometry(c, 40, 6, 8), black); m.userData.noGhost = true; g.add(m);
    }
    const bar = cyl(6, 350, black, 0, -72, FZ + 60, 12); bar.rotation.z = Math.PI / 2; g.add(bar);
  });

  /* wind streaks */
  const NW = 90, wind = new THREE.InstancedMesh(new THREE.BoxGeometry(.9, .9, 60), new THREE.MeshBasicMaterial({ color: 0x7fa3c4, transparent: true, opacity: 0, depthWrite: false }), NW);
  wind.frustumCulled = false; scene.add(wind);
  const gust = Array.from({ length: NW }, (_, i) => { const a = i * 2.399, r = 160 * Math.sqrt((i + .5) / NW); return [r * Math.cos(a), 125 + r * Math.sin(a) * .85, (i * .618) % 1, .8 + (i % 7) * .07]; });

  /* --- 6. field of a uniformly magnetised disk, as a stack of current rings --- */
  const RINGS = [-4, -2, 0, 2, 4], NS = 40;
  const cosT = Array.from({ length: NS }, (_, i) => Math.cos((i + .5) / NS * Math.PI));
  const B = (r, z) => {               // [radial, axial], arbitrary units
    let br = 0, bz = 0;
    for (const z0 of RINGS) {
      const h = z - z0;
      for (const c of cosT) { const d2 = r * r + RM * RM + h * h - 2 * r * RM * c, d3 = Math.pow(d2 + .4, 1.5); br += RM * h * c / d3; bz += RM * (RM - r * c) / d3; }
    }
    return [br, bz];
  };
  const field = new THREE.Group(); field.position.set(ARM, 36.2, 0); rotor.add(field);
  const fieldMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { time: { value: 0 }, op: { value: 0 }, len: { value: 1 }, up: { value: new THREE.Color(0xb83a68) }, dn: { value: new THREE.Color(0x3f6fb5) } },
    vertexShader: `varying vec2 vUv;varying float vN;void main(){vUv=uv;mat4 m=modelMatrix;\n#ifdef USE_INSTANCING\nm=modelMatrix*instanceMatrix;\n#endif\nvN=normal.y;gl_Position=projectionMatrix*viewMatrix*m*vec4(position,1.);}`,
    fragmentShader: `uniform float time,op,len;uniform vec3 up,dn;varying vec2 vUv;void main(){float s=vUv.x*len/26.-time;float d=smoothstep(.0,.12,fract(s))*smoothstep(1.,.45,fract(s));vec3 c=mix(up,dn,smoothstep(.3,.7,vUv.x));gl_FragColor=vec4(c,op*(.28+.72*d));\n#include <colorspace_fragment>\n}`
  });
  const fieldMats = [];
  for (const r0 of [2.5, 5, 7.5, 9.5, 11.2, 12.6]) {
    let r = r0, z = 5.4; const pts = [new THREE.Vector3(r, z, 0)];
    for (let i = 0; i < 1400; i++) {
      const [a, b] = B(r, z), n = Math.hypot(a, b) || 1, ds = Math.min(3, .5 + Math.hypot(r, z) * .02);
      r += a / n * ds; z += b / n * ds; pts.push(new THREE.Vector3(r, z, 0));
      if (z < -5.4 && r < RM) break;
      if (Math.hypot(r, z) > 260) break;
    }
    const curve = new THREE.CatmullRomCurve3(pts.filter((_, i) => i % 3 === 0 || i === pts.length - 1));
    const m = fieldMat.clone(); m.uniforms.len.value = curve.getLength(); fieldMats.push(m);
    const N = 12, inst = new THREE.InstancedMesh(new THREE.TubeGeometry(curve, 120, .55, 5), m, N), mx = new THREE.Matrix4();
    for (let i = 0; i < N; i++) { mx.makeRotationY((i + (r0 * 2 % 2) * .5) / N * 2 * Math.PI); inst.setMatrixAt(i, mx); }
    inst.frustumCulled = false; field.add(inst);
  }

  /* axial field just under the magnet, used to colour the coil face and shape the pulse */
  const PN = 256, PR = 110, prof = new Float32Array(PN);
  for (let i = 0; i < PN; i++) prof[i] = B(i / (PN - 1) * PR, -6.8)[1];
  const p0 = Math.max(...prof); for (let i = 0; i < PN; i++) prof[i] /= p0;
  const bz = r => { const u = Math.min(PN - 1.001, r / PR * (PN - 1)), i = u | 0; return mix(prof[i], prof[i + 1], u - i); };
  const tex = new THREE.DataTexture(prof, PN, 1, THREE.RedFormat, THREE.FloatType); tex.needsUpdate = true;
  const faceMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { p: { value: tex }, m: { value: new THREE.Vector2() }, op: { value: 0 } },
    vertexShader: `varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader: `uniform sampler2D p;uniform vec2 m;uniform float op;varying vec3 w;void main(){float r=distance(w.xz,m)/${PR}.;float b=texture2D(p,vec2(clamp(r,0.,1.)*${((PN - 1) / PN).toFixed(5)}+${(.5 / PN).toFixed(5)},.5)).r;float a=b>0.?pow(b,.6):min(1.,pow(-b,.5)*1.5);gl_FragColor=vec4(b>0.?vec3(.80,.12,.32):vec3(.13,.36,.78),op*a*.92);\n#include <colorspace_fragment>\n}`
  });
  const face = new THREE.Mesh(new THREE.CircleGeometry(1, 96), faceMat); face.rotation.x = -Math.PI / 2; face.position.set(CX, 30.2, CZ); coil.solid.add(face);

  /* voltage pulse for one coil: slope of the flux as the magnet passes, scaled to height 1 */
  const PH = 240;
  const shape = rc => {
    const flux = new Float32Array(PH + 1), out = new Float32Array(PH), nr = 30, na = 96;
    for (let k = 0; k <= PH / 2; k++) {                     // the pass is symmetric, so half of it is enough
      const a = (k / PH - .5) * 2 * Math.PI, mx = ARM * Math.cos(a) - ARM, my = ARM * Math.sin(a); let f = 0;
      for (let i = 0; i < nr; i++) { const r = (i + .5) / nr * rc; for (let j = 0; j < na; j++) { const t = (j + .5) / na * 2 * Math.PI; f += bz(Math.hypot(r * Math.cos(t) - mx, r * Math.sin(t) - my)) * r; } }
      flux[k] = flux[PH - k] = f;
    }
    let m = 1e-9; for (let k = 0; k < PH; k++) { out[k] = flux[k] - flux[k + 1]; m = Math.max(m, Math.abs(out[k])); }
    for (let k = 0; k < PH; k++) out[k] /= m; return out;
  };
  const pulses = RC.map(shape); let pulse = pulses[2];
  const volt = ang => { let u = ((ang - CA) / (2 * Math.PI) + .5) % 1; if (u < 0) u += 1; u *= PH; const i = u | 0; return mix(pulse[i % PH], pulse[(i + 1) % PH], u - i); };
  setCoil(14);

  /* ground shadow */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.ShadowMaterial({ opacity: .15 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -76.5; floor.receiveShadow = true; scene.add(floor);
  const theme = () => {
    const d = dark(); renderer.toneMappingExposure = d ? .95 : 1.05;
    slate.color.set(d ? 0x5c636d : 0x50565e); slate2.color.set(d ? 0x525862 : 0x474c54); black.color.set(d ? 0x4a4d52 : 0x1d1e20);
    floor.material.opacity = d ? .5 : .15; parts.forEach(p => p.ghost.children.forEach(l => l.material.color.set(d ? 0xe0915f : 0xa8552a)));
    wind.material.color.set(d ? 0xa9c6e0 : 0x7fa3c4);
  };
  theme();
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', theme);
  const mo = new MutationObserver(theme); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  /* camera stops: yaw, pitch (degrees), distance, target; one for the middle of each beat */
  const cams = [
    [28, 12, 1080, 0, 95, 0], [34, 22, 1120, 0, 88, 0], [12, 9, 1060, 0, 108, 0], [2, 5, 520, 40, 48, 40], [24, 26, 520, 48, 24, 48],
    [44, 13, 1420, 0, 80, -130], [30, 13, 640, 34, 46, 34], [45, 44, 500, 54, 24, 54], [30, 14, 1120, 0, 98, 0]
  ];
  const beats = [...document.querySelectorAll('.beat')];
  const where = () => {                       // beat index plus progress through it
    const y = innerHeight / 2; let P = 0;
    beats.forEach((b, i) => { const r = b.getBoundingClientRect(); if (r.top <= y) P = i + clamp((y - r.top) / r.height, 0, .9999); });
    return P;
  };
  const coilAt = P => {                       // which coil is on the stand
    if (P < 7.02) return 14; if (P >= 8.05) return 14;
    if (P >= 7.97) return mix(42, 14, smooth((P - 7.97) / .08));
    const u = (P - 7.06) / .18;               // five holds with quick swaps between
    if (u < 0) return mix(14, 3.5, smooth((P - 7.02) / .04));
    const i = Math.min(4, Math.floor(u)), f = u - i; return i < 4 ? mix(RC[i], RC[i + 1], smooth((f - .7) / .3)) : 42;
  };
  const mvAt = rc => { let i = 0; while (i < 3 && rc > RC[i + 1]) i++; return mix(MV[i], MV[i + 1], clamp((rc - RC[i]) / (RC[i + 1] - RC[i]))); };

  /* scope panel */
  const scope = $('scope'), wave = $('wave'), sR = $('sR'), sV = $('sV'), mini = $('mini'), rail = $('rail'), ns = 'http://www.w3.org/2000/svg', marks = [];
  {
    const X = r => 30 + r / 45 * 182, Y = v => 96 - v / 1100 * 82;
    const el = (t, a, s) => { const e = document.createElementNS(ns, t); for (const k in a) e.setAttribute(k, a[k]); if (s !== undefined) e.textContent = s; mini.append(e); return e; };
    for (const v of [0, 500, 1000]) { el('line', { x1: 30, x2: 214, y1: Y(v), y2: Y(v), stroke: 'currentColor', 'stroke-opacity': .14 }); el('text', { x: 26, y: Y(v) + 4, 'text-anchor': 'end', 'font-size': 11, fill: 'currentColor', 'fill-opacity': .7 }, v); }
    for (const r of [0, 14, 28, 42]) el('text', { x: X(r), y: 112, 'text-anchor': 'middle', 'font-size': 11, fill: 'currentColor', 'fill-opacity': .7 }, r + (r === 42 ? ' mm' : ''));
    RC.forEach((r, i) => { const c = el('circle', { cx: X(r), cy: Y(MV[i]), r: 5, fill: 'var(--accent)', opacity: 0 }); c.style.transition = 'opacity .3s'; marks.push(c); });
  }

  let W = 0, H = 0;
  const size = () => { W = stage.clientWidth; H = stage.clientHeight; renderer.setSize(W, H, false); camera.aspect = W / H; };
  const ro = new ResizeObserver(size); ro.observe(stage); size();

  /* drag to look around; it eases back on the next scroll */
  let yawD = 0, pitD = 0, hold = null;
  canvas.addEventListener('pointerdown', e => { hold = [e.clientX, e.clientY, yawD, pitD]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (hold) { yawD = hold[2] - (e.clientX - hold[0]) * .35; pitD = clamp(hold[3] + (e.clientY - hold[1]) * .25, -12, 45); } });
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, () => hold = null);

  const q = new THREE.Object3D(); let P = where(), ang = CA, run = 0, last = 0, tw = 0, moved = P, running = false;
  const frameAt = (now, target) => {
    const gap = Math.max(0, (now - last) / 1000 || 0), dt = Math.min(.05, gap); last = now; if (!running) speed.fresh();
    P = still ? target : P + (target - P) * (1 - Math.exp(-Math.min(.15, gap) * 7)); if (Math.abs(target - P) < .0004) P = target;
    const arrive = k => still ? (P >= k ? 1 : 0) : (P - (k - .15)) / .6;
    const ghost = .55 * (1 - smooth((P - 3.5) / 1));
    frame.set(arrive(1), ghost); spin.set(arrive(2), ghost); magnet.set(arrive(3), ghost); coil.set(arrive(4), ghost); fan.set(arrive(5), 0);
    setCoil(coilAt(P));

    /* rotor: parked for the build, then driven by the wind */
    const blow = smooth((P - 5.35) / .4), want = still ? 0 : blow * 2.1;
    run += (want - run) * (1 - Math.exp(-dt * 1.4));
    if (P < 5.2) { const park = P < 3.55 ? CA + .0 : CA + 1.15 * smooth((P - 3.7) / .4); let d = (park - ang) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; ang += still ? d : d * (1 - Math.exp(-dt * 5)); run *= .9; }
    else if (still) ang = CA + .25;
    /* while the coils are being compared, linger where the magnet crosses the coil */
    const see = smooth((P - 6.9) / .15) * (1 - smooth((P - 8) / .15)), off = Math.atan2(Math.sin(ang - CA), Math.cos(ang - CA));
    magMat.opacity = boltMat.opacity = 1 - .8 * see; magMat.depthWrite = boltMat.depthWrite = see < .05;
    ang += run * dt * (1 - .72 * see * Math.exp(-off * off * 3)); rotor.rotation.y = ang; blades.rotation.z -= dt * (still ? 0 : 14 * blow);
    if (still || dt === 0) run = want;

    tw += dt; wind.visible = blow > .01 && !still; wind.material.opacity = .5 * blow * (1 - .75 * smooth((P - 6) / .6));
    if (wind.visible) gust.forEach((g, i) => { const u = (tw * .55 * g[3] + g[2]) % 1, e = Math.sin(u * Math.PI); q.position.set(g[0] * (1 + u * .25), g[1], -340 + u * 760); q.scale.set(e, e, .4 + e); q.updateMatrix(); wind.setMatrixAt(i, q.matrix); });
    wind.instanceMatrix.needsUpdate = true;

    const fo = smooth((P - 6.0) / .45), dim = 1 - .72 * smooth((P - 6.95) / .15);
    field.visible = fo > .01; fieldMats.forEach(m => { m.uniforms.op.value = fo * dim * .95; m.uniforms.time.value = tw * .8; });
    faceMat.uniforms.op.value = smooth((P - 6.9) / .15) * (1 - .4 * smooth((P - 8.1) / .3)); face.visible = faceMat.uniforms.op.value > .01;
    faceMat.uniforms.m.value.set(ARM * Math.cos(ang), -ARM * Math.sin(ang));

    /* camera */
    const c = clamp(P - .5, 0, cams.length - 1), i = Math.min(cams.length - 2, Math.floor(c)), f = smooth((c - i - .12) / .76);
    const v = cams[i].map((a, k) => mix(a, cams[i + 1][k], f)), narrow = W < 761;
    if (Math.abs(P - moved) > .003 && !hold) { yawD *= Math.exp(-dt * 3); pitD *= Math.exp(-dt * 3); } moved = P;
    const yaw = (v[0] + yawD) * Math.PI / 180, pit = clamp(v[1] + pitD, 1, 80) * Math.PI / 180, D = v[2] * (narrow ? Math.max(1, .98 / camera.aspect) * .92 : Math.max(1, 1.5 / camera.aspect));
    camera.position.set(v[3] + D * Math.sin(yaw) * Math.cos(pit), v[4] + D * Math.sin(pit), v[5] + D * Math.cos(yaw) * Math.cos(pit));
    camera.lookAt(v[3], v[4], v[5]);
    if (narrow) camera.setViewOffset(W, H, 0, H * .13, W, H); else camera.setViewOffset(W, H, -W * .15, 0, W, H);

    /* oscilloscope: the last 1.6 turns of the magnet */
    rail.style.opacity = P < 1.2 ? 1 : 0;
    scope.classList.toggle('on', P > 4.5); scope.classList.toggle('data', P > 7.02);
    const mv = mvAt(rcNow), amp = clamp(still ? blow : run / 2.1) * mv / 1000 * 40; let s = '';
    for (let x = 0; x <= 220; x += 1) s += x + ',' + (48 - volt(ang - (220 - x) / 220 * 3.2 * Math.PI) * amp).toFixed(1) + ' ';
    wave.setAttribute('points', s);
    let n = 0; RC.forEach((r, k) => { if (Math.abs(r - rcNow) < Math.abs(RC[n] - rcNow)) n = k; });
    sR.textContent = RC[n] + ' mm coil'; sV.textContent = amp > 1 ? MV[n] + ' mV' : '0 mV';
    marks.forEach((m, k) => m.setAttribute('opacity', P >= 7.06 + k * .18 - .03 ? (k === n ? 1 : .45) : 0));

    renderer.render(scene, camera);
  };

  let live = true, auto = true;
  const loop = now => { if (!live || !auto || !running) return; speed.pace(now); frameAt(now, where()); requestAnimationFrame(loop); };
  const io = new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !live) { live = true; if (!running) return; last = performance.now(); requestAnimationFrame(loop); } else live = v; });
  io.observe(stage);
  speed.warm().then(() => { if (!auto) return; running = true; last = performance.now(); requestAnimationFrame(loop); });
  window.coilScene = { frameAt, stop() { auto = running = false; }, speed, off: () => Math.atan2(Math.sin(ang - CA), Math.cos(ang - CA)) };   // lets a test step the clock
}
}
