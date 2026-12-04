// The opening molecule, live in 3D: it assembles itself, floats and follows the pointer, can be dragged, and as
// the opening scrolls it turns and lights up its three functional groups one at a time, ending on the ester group.
// Same geometry and colours as the 3D lab (PubChem CID 2244). If WebGL or modules are unavailable, the still
// picture stays.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const hero = document.querySelector('.hero');
const stage = hero?.querySelector('.hero-stage');
if (stage) start();

function start() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return; }
  if (!renderer.getContext()) return;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.className = 'hero-gl';
  canvas.setAttribute('aria-hidden', 'true');
  stage.querySelector('.hero-mol').after(canvas);

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  const key = new THREE.DirectionalLight(0xfff6ea, 1.8); key.position.set(4, 7, 8);
  const fill = new THREE.DirectionalLight(0xbcd0ff, 0.9); fill.position.set(-7, -2, 4);
  const rim = new THREE.DirectionalLight(0xffffff, 1.2); rim.position.set(0, 4, -8);
  scene.add(key, fill, rim, new THREE.HemisphereLight(0xffffff, 0xd8d2c4, 0.55));
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 400);

  // --- Aspirin ---------------------------------------------------------------------------------------------------
  const SDF = {
    1: [1.2333, 0.5540, 0.7792], 2: [-0.6952, -2.7148, -0.7502], 3: [0.7958, -2.1843, 0.8685], 4: [1.7813, 0.8105, -1.4821],
    5: [-0.0857, 0.6088, 0.4403], 6: [-0.7927, -0.5515, 0.1244], 7: [-0.7288, 1.8464, 0.4133], 8: [-2.1426, -0.4741, -0.2184],
    9: [-2.0787, 1.9238, 0.0706], 10: [-2.7855, 0.7636, -0.2453], 11: [-0.1409, -1.8536, 0.1477], 12: [2.1094, 0.6715, -0.3113],
    13: [3.5305, 0.5996, 0.1635], 14: [-0.1851, 2.7545, 0.6593], 15: [-2.7247, -1.3605, -0.4564], 16: [-2.5797, 2.8872, 0.0506],
    17: [-3.8374, 0.8238, -0.5090], 18: [3.7290, 1.4184, 0.8593], 19: [4.2045, 0.6969, -0.6924], 20: [3.7105, -0.3659, 0.6426],
    21: [-0.2555, -3.5916, -0.7337],
  };
  // [atom, element, SDF index, functional group]
  const ATOMS = [
    [1, 'C', 6, 'ring'], [2, 'C', 5, 'ring'], [3, 'C', 7, 'ring'], [4, 'C', 9, 'ring'], [5, 'C', 10, 'ring'], [6, 'C', 8, 'ring'],
    [7, 'C', 11, 'acid'], [8, 'O', 3, 'acid'], [9, 'O', 2, 'acid'], [10, 'H', 21, 'acid'],
    [11, 'O', 1, 'ester'], [12, 'C', 12, 'ester'], [13, 'O', 4, 'ester'], [14, 'C', 13, 'ester'], [15, 'H', 18, 'ester'], [16, 'H', 19, 'ester'], [17, 'H', 20, 'ester'],
    [18, 'H', 14, 'ring'], [19, 'H', 16, 'ring'], [20, 'H', 17, 'ring'], [21, 'H', 15, 'ring'],
  ];
  const BONDS = [
    [11, 2, 1], [11, 12, 1], [9, 7, 1], [9, 10, 1], [8, 7, 2], [13, 12, 2],
    [2, 1, 'ar'], [2, 3, 'ar'], [1, 6, 'ar'], [3, 4, 'ar'], [6, 5, 'ar'], [4, 5, 'ar'],
    [1, 7, 1], [3, 18, 1], [6, 21, 1], [4, 19, 1], [5, 20, 1], [12, 14, 1], [14, 15, 1], [14, 16, 1], [14, 17, 1],
  ];
  const ELEM = { C: { c: 0x3c4049, r: 0.36 }, O: { c: 0xd92e36, r: 0.33 }, H: { c: 0xd7dae2, r: 0.22 } };
  const GROUP = {
    ring: { color: new THREE.Color(0x7b6cff) },
    acid: { color: new THREE.Color(0x1fb8c4) },
    ester: { color: new THREE.Color(0xff8a2a) },
  };
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const centre = V();
  for (const [, , s] of ATOMS) centre.add(V(...SDF[s]));
  centre.divideScalar(ATOMS.length);

  const mol = new THREE.Group();
  scene.add(mol);
  const sphere = new THREE.SphereGeometry(1, 64, 40), cyl = new THREE.CylinderGeometry(1, 1, 1, 32);
  const mat = (c, r = 0.24) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0, envMapIntensity: 1.15 });
  const atoms = {};
  ATOMS.forEach(([n, e, s, g], i) => {
    const m = mat(ELEM[e].c);
    const mesh = new THREE.Mesh(sphere, m);
    mesh.userData.group = g;
    mol.add(mesh);
    // Each atom flies in from a random point on a shell around the molecule.
    const dir = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    atoms[n] = { mesh, mat: m, base: new THREE.Color(ELEM[e].c), r: ELEM[e].r, g, home: V(...SDF[s]).sub(centre), from: dir.multiplyScalar(7 + Math.random() * 5), delay: 0.05 + i * 0.035 + Math.random() * 0.08 };
  });
  const ringIds = [1, 2, 3, 4, 5, 6];
  const bonds = BONDS.map(([a, b, order]) => {
    const parts = [];
    const add = (r, color) => { const m = mat(color, 0.38); const mesh = new THREE.Mesh(cyl, m); mol.add(mesh); parts.push({ mesh, m, r, base: new THREE.Color(color) }); return parts.at(-1); };
    const lines = order === 2 ? 2 : 1;
    for (let l = 0; l < lines; l++) { add(order === 2 ? 0.06 : 0.085, ELEM[ATOMS[a - 1][1]].c).end = 'a'; parts.at(-1).line = l; add(order === 2 ? 0.06 : 0.085, ELEM[ATOMS[b - 1][1]].c).end = 'b'; parts.at(-1).line = l; }
    const dashes = order === 'ar' ? [0, 1, 2].map(() => add(0.038, 0x8a91a3)) : [];
    dashes.forEach((d) => { d.dash = true; });
    return { a: atoms[a], b: atoms[b], order, parts, g: atoms[a].g === atoms[b].g ? atoms[a].g : null };
  });

  const _a = V(), _b = V(), _m = V(), _d = V(), _o = V(), _rc = V();
  function placeStick(mesh, p, q, r) {
    _d.subVectors(q, p);
    const len = _d.length();
    if (len < 1e-4 || r < 1e-3) { mesh.visible = false; return; }
    mesh.visible = true;
    mesh.position.addVectors(p, q).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(V(0, 1, 0), _d.divideScalar(len));
    mesh.scale.set(r, len, r);
  }
  function layoutBonds(build) {
    _rc.set(0, 0, 0);
    for (const n of ringIds) _rc.add(atoms[n].mesh.position);
    _rc.divideScalar(6);
    for (const bd of bonds) {
      const k = Math.min(build(bd.a), build(bd.b));
      const pa = bd.a.mesh.position, pb = bd.b.mesh.position;
      _m.addVectors(pa, pb).multiplyScalar(0.5);
      if (bd.order === 2) {
        const ref = bd.a === atoms[8] || bd.b === atoms[8] ? atoms[9] : atoms[14];
        _d.subVectors(pb, pa);
        _o.subVectors(ref.mesh.position, pa).cross(_d).cross(_d).normalize().multiplyScalar(-0.1);
      }
      for (const part of bd.parts) {
        if (part.dash) continue;
        const off = bd.order === 2 ? _o.clone().multiplyScalar(part.line ? -1 : 1) : V();
        if (part.end === 'a') placeStick(part.mesh, _a.copy(pa).add(off), _b.copy(_m).add(off), part.r * k);
        else placeStick(part.mesh, _a.copy(_m).add(off), _b.copy(pb).add(off), part.r * k);
      }
      if (bd.order === 'ar') {
        const off = V().subVectors(_rc, _m), dir = V().subVectors(pb, pa).normalize();
        off.addScaledVector(dir, -off.dot(dir)).normalize().multiplyScalar(0.26);
        bd.parts.filter((p) => p.dash).forEach((p, i) => {
          const f0 = 0.25 + (i / 3) * 0.5 + 0.03, f1 = 0.25 + ((i + 1) / 3) * 0.5 - 0.03;
          placeStick(p.mesh, V().lerpVectors(pa, pb, f0).add(off), V().lerpVectors(pa, pb, f1).add(off), p.r * k);
        });
      }
    }
  }

  // Resting orientation: ring facing you, as in the still picture.
  const n = V(...SDF[6]).sub(V(...SDF[5])).cross(V(...SDF[7]).sub(V(...SDF[5]))).normalize();
  const x = V(...SDF[13]).sub(V(...SDF[10]));
  x.addScaledVector(n, -x.dot(n)).normalize();
  const qBase = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.35, 0.55, 0.08))
    .multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, V().crossVectors(n, x), n).transpose()));

  // --- Labels that follow the atoms --------------------------------------------------------------------------------
  const labels = {};
  const box = document.createElement('div');
  box.className = 'mol-labels';
  box.setAttribute('aria-hidden', 'true');
  stage.append(box);
  const SIDE = { ring: [-1, 10], acid: [0, -90], ester: [1, 30] };
  const TEXT = { ring: 'Benzene ring', acid: '-COOH', ester: '-OCOCH<sub>3</sub>' };
  for (const g of Object.keys(TEXT)) {
    const el = document.createElement('span');
    el.className = `mol-label mol-label-${g}`;
    el.innerHTML = `<i></i><span>${TEXT[g]}</span>`;
    box.append(el);
    labels[g] = { g, el, ids: ATOMS.filter((a) => a[3] === g && a[1] !== 'H').map((a) => a[0]), glow: 0, on: false, w: 0 };
  }

  // --- Sizing --------------------------------------------------------------------------------------------------------
  let W = 1, H = 1, visW = 1, visH = 1;
  function resize() {
    const r = stage.getBoundingClientRect();
    W = r.width; H = r.height;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    // The molecule (about 9.6 Å across with its atoms) fills the same share of the screen as the still picture did.
    const target = Math.min(W * (W < 900 ? 0.84 : 0.44), H * 0.72);
    const tanH = Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
    visW = (9.6 * W) / target;
    camera.position.set(0, 0, visW / (2 * tanH));
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    visH = visW / camera.aspect;
    for (const l of Object.values(labels)) l.w = 0;
  }
  addEventListener('resize', resize);
  resize();

  // --- Pointer: tilt toward the cursor, drag to spin, hover a group to name it ------------------------------------
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, inside: false, px: 0, py: 0 };
  const drag = { on: false, yaw: 0, pitch: 0, vy: 0, vp: 0, lx: 0, ly: 0 };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let hoverGroup = null;
  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    pointer.tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
    pointer.px = e.clientX - r.left; pointer.py = e.clientY - r.top; pointer.inside = true;
    if (drag.on) {
      const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly;
      drag.yaw += dx * 0.008; drag.pitch += dy * 0.008;
      drag.vy = dx * 0.008; drag.vp = dy * 0.008;
      drag.lx = e.clientX; drag.ly = e.clientY;
    }
  });
  stage.addEventListener('pointerleave', () => { pointer.inside = false; pointer.tx = pointer.ty = 0; hoverGroup = null; });
  if (fine) {
    canvas.addEventListener('pointerdown', (e) => {
      if (!hoverGroup && !hitTest()) return;
      drag.on = true; drag.lx = e.clientX; drag.ly = e.clientY;
      canvas.setPointerCapture(e.pointerId);
      canvas.classList.add('dragging');
    });
    const end = () => { drag.on = false; canvas.classList.remove('dragging'); };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }
  function hitTest() {
    if (!pointer.inside) return null;
    ndc.set((pointer.px / W) * 2 - 1, -(pointer.py / H) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(Object.values(atoms).map((a) => a.mesh), false)[0];
    return hit ? hit.object.userData.group : null;
  }

  // --- Frame loop -----------------------------------------------------------------------------------------------------
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const seg = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
  const easeOutBack = (t) => { const c = 1.4; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const bell = (p, a, b, c, d) => Math.min(seg(p, a, b), 1 - seg(p, c, d));
  // The opening sequence (site.js) may ask the molecule to wait until its arch opens: window.__heroAt.
  const t0 = performance.now();
  let visible = true, last = performance.now(), assembled = reduce;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hero);
  const q = new THREE.Quaternion(), qSpin = new THREE.Quaternion(), qTilt = new THREE.Quaternion(), _p = V(), tmpC = new THREE.Color();
  hero.classList.add('gl-on');

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const time = (now - Math.max(t0, window.__heroAt || 0)) / 1000;
    const rect = hero.getBoundingClientRect();
    const p = clamp(-rect.top / Math.max(1, rect.height - innerHeight), 0, 1);

    // Assembly: atoms land with a little overshoot, then bonds grow between them.
    const build = (a) => (assembled ? 1 : seg(time - a.delay, 0.55, 0.95));
    for (const a of Object.values(atoms)) {
      const k = assembled ? 1 : easeOutBack(seg(time - a.delay, 0, 0.9));
      a.mesh.position.copy(a.from).lerp(a.home, Math.min(k, 1.2));
      a.mesh.scale.setScalar(a.r * (assembled ? 1 : clamp(seg(time - a.delay, 0, 0.35), 0.001, 1)));
    }
    if (!assembled && time > 2.2) assembled = true;
    layoutBonds(build);

    // Scroll story: the ring, then the acid group, then the ester group light up; the molecule turns to show its depth.
    const glow = { ring: bell(p, 0.1, 0.2, 0.36, 0.44), acid: bell(p, 0.38, 0.48, 0.62, 0.7), ester: seg(p, 0.66, 0.76) };
    if (hoverGroup && p < 0.08) glow[hoverGroup] = 1;
    for (const [g, l] of Object.entries(labels)) {
      l.glow += (glow[g] - l.glow) * (1 - Math.exp(-8 * dt));
    }
    for (const a of Object.values(atoms)) {
      const gl = labels[a.g].glow, col = GROUP[a.g].color;
      a.mat.color.copy(a.base).lerp(col, gl * 0.45);
      a.mat.emissive.copy(col).multiplyScalar(gl * 0.55);
    }
    for (const bd of bonds) for (const part of bd.parts) {
      const gl = bd.g ? labels[bd.g].glow : 0, col = bd.g ? GROUP[bd.g].color : null;
      part.m.color.copy(part.base);
      part.m.emissive.setRGB(0, 0, 0);
      if (col) { part.m.color.lerp(col, gl * 0.45); part.m.emissive.copy(col).multiplyScalar(gl * 0.5); }
    }

    // Orientation: resting pose, a slow sway, the scroll turn, the pointer tilt and any drag.
    if (!drag.on) { drag.yaw += drag.vy; drag.pitch += drag.vp; drag.vy *= 0.92; drag.vp *= 0.92; }
    const k = 1 - Math.exp(-3 * dt);
    pointer.x += (pointer.tx - pointer.x) * k; pointer.y += (pointer.ty - pointer.y) * k;
    const sway = reduce ? 0 : Math.sin(time * 0.45) * 0.16;
    qSpin.setFromAxisAngle(V(0, 1, 0), sway + Math.sin(p * Math.PI) * 0.7 + drag.yaw);
    qTilt.setFromAxisAngle(V(1, 0, 0), (reduce ? 0 : pointer.y * 0.22) + drag.pitch + Math.sin(time * 0.37) * (reduce ? 0 : 0.05));
    q.copy(qTilt).multiply(qSpin).multiply(qBase);
    if (!reduce) q.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), pointer.x * 0.3));
    mol.quaternion.copy(q);
    mol.position.set(0, -0.02 * visH + p * 0.1 * visH + (reduce ? 0 : Math.sin(time * 0.8) * 0.06), 0);
    mol.scale.setScalar(1 + p * 0.1);
    mol.updateMatrixWorld();

    // Hover (only before scrolling starts the story).
    if (fine && !drag.on) {
      const g = p < 0.08 ? hitTest() : null;
      if (g !== hoverGroup) { hoverGroup = g; canvas.classList.toggle('can-grab', !!g); }
    }

    // Labels follow their group, pushed outward from the molecule's centre.
        for (const l of Object.values(labels)) {
      const on = l.glow > 0.35;
      if (on !== l.on) { l.on = on; l.el.classList.toggle('on', on); }
      if (!on && l.glow < 0.02) continue;
      _p.set(0, 0, 0);
      for (const id of l.ids) _p.add(atoms[id].mesh.position);
      _p.divideScalar(l.ids.length).applyMatrix4(mol.matrixWorld).project(camera);
      let x = (_p.x * 0.5 + 0.5) * W, y = (-_p.y * 0.5 + 0.5) * H;
      if (!l.w) l.w = l.el.offsetWidth;
      const [ox, oy] = SIDE[l.g];
      x = ox < 0 ? x - l.w - 70 : ox > 0 ? x + 60 : x - l.w / 2;
      y += oy;
      x = clamp(x, 12, W - l.w - 12);
      l.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }

    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
}
