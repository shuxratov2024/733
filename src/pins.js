// A wall of identical pins. Pins never leave their place, they only move in and out.
import * as THREE from 'three';

const DEPTH = 3.2;
const REST = 0.1; // how far a resting pin stands out of the wall
const WORDS = { home: '733', contact: '@' };
const FONT = 'Onest';

/* ---------- Reliefs: drawn in their own box, white = fully out ---------- */
const bar = (g, x, y, w, h, r = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
const tone = (g, v) => { const c = Math.round(v * 255); g.fillStyle = `rgb(${c},${c},${c})`; };

const RELIEFS = {
  pegas: [124, 62, (g) => {
    tone(g, 0.8); bar(g, 52, 0, 20, 8, 2);
    poly(g, [[34, 30], [44, 10], [82, 10], [98, 30]]);
    bar(g, 2, 28, 120, 24, 8);
    tone(g, 0); poly(g, [[41, 28], [48, 15], [61, 15], [61, 28]]); poly(g, [[66, 28], [66, 15], [79, 15], [90, 28]]);
    for (const x of [30, 94]) {
      tone(g, 0); g.beginPath(); g.arc(x, 50, 13, 0, 7); g.fill();
      tone(g, 1); g.beginPath(); g.arc(x, 50, 10, 0, 7); g.fill();
    }
  }],
  swaply: [110, 64, (g) => {
    tone(g, 1);
    bar(g, 0, 12, 84, 10); poly(g, [[80, 0], [110, 17], [80, 34]]);
    tone(g, 0.6);
    bar(g, 26, 42, 84, 10); poly(g, [[30, 30], [0, 47], [30, 64]]);
  }],
  vision: [84, 74, (g) => {
    tone(g, 1);
    for (const [x, y, sx, sy] of [[0, 0, 1, 1], [84, 0, -1, 1], [0, 74, 1, -1], [84, 74, -1, -1]]) {
      g.save(); g.translate(x, y); g.scale(sx, sy); bar(g, 0, 0, 18, 5); bar(g, 0, 0, 5, 18); g.restore();
    }
    tone(g, 0.5); bar(g, 18, 10, 48, 54, 2);
    tone(g, 1); bar(g, 24, 17, 14, 16);
    for (const [y, w] of [[18, 16], [27, 16], [41, 36], [50, 26]]) bar(g, w === 16 ? 44 : 24, y, w, 5);
  }],
  about: [90, 70, (g) => {
    g.strokeStyle = '#fff'; g.lineWidth = 10; g.lineJoin = 'miter';
    for (const s of [1, -1]) {
      g.save(); g.translate(45, 0); g.scale(s, 1);
      g.beginPath(); g.moveTo(-18, 5); g.lineTo(-30, 5); g.lineTo(-30, 26); g.lineTo(-40, 35); g.lineTo(-30, 44); g.lineTo(-30, 65); g.lineTo(-18, 65); g.stroke();
      g.restore();
    }
  }],
};

export function createWall(canvas, onStep) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(22, 1, 1, 800);
  const board = new THREE.Group();
  scene.add(board);
  scene.add(new THREE.HemisphereLight('#ffffff', '#b9c0bd', 1.75));
  const sun = new THREE.DirectionalLight('#ffffff', 2.1);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(2048);
  sun.shadow.radius = 3;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  const geo = new THREE.CylinderGeometry(0.43, 0.43, 1, 18);
  geo.rotateX(Math.PI / 2); geo.translate(0, 0, 0.5);
  const material = new THREE.MeshLambertMaterial({ color: '#eceeed' });

  // The wall itself is the page: only the shadows on it are drawn
  const back = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ color: '#2b3531', opacity: 0.34 }));
  back.receiveShadow = true;
  board.add(back);

  let mesh = null, cols = 0, rows = 0, n = 0;
  let h, goal, next, delay, push;
  let view = 'home', word = '', clock = 0, W = 1, H = 1;
  const pointer = { x: 0, y: 0, u: 0, v: 0, on: false };
  const tilt = { x: 0, y: 0 };

  /* ---------- Drawing a relief into pin heights ---------- */
  const pad = document.createElement('canvas');
  const SS = 4;
  function heights() {
    pad.width = cols * SS; pad.height = rows * SS;
    const g = pad.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#000'; g.fillRect(0, 0, pad.width, pad.height);
    g.scale(SS, SS);
    const text = word || WORDS[view];
    if (text) {
      g.font = `800 100px ${FONT}, sans-serif`;
      const m = g.measureText(text);
      const a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent;
      const l = m.actualBoundingBoxLeft, w = l + m.actualBoundingBoxRight;
      const s = Math.min((cols * 0.9) / w, (rows * 0.78) / (a + d));
      g.translate(cols / 2, rows / 2); g.scale(s, s);
      g.fillStyle = '#fff'; g.fillText(text, l - w / 2, (a - d) / 2);
    } else {
      const [w, b, draw] = RELIEFS[view];
      const s = Math.min((cols * 0.86) / w, (rows * 0.78) / b);
      g.translate((cols - w * s) / 2, (rows - b * s) / 2); g.scale(s, s);
      draw(g);
    }
    const px = g.getImageData(0, 0, pad.width, pad.height).data;
    const out = new Float32Array(n);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      let sum = 0;
      for (let y = 0; y < SS; y++) for (let x = 0; x < SS; x++) sum += px[((r * SS + y) * pad.width + c * SS + x) * 4];
      out[r * cols + c] = (sum / (SS * SS * 255)) * DEPTH;
    }
    return out;
  }

  // The change travels across the wall from one corner
  function reshape(instant) {
    if (!n) return;
    next = heights();
    for (let i = 0; i < n; i++) delay[i] = instant || reduced ? 0 : ((i % cols) + Math.floor(i / cols) * 0.6) * (0.75 / cols);
    clock = 0;
    if (instant || reduced) { goal.set(next); h.set(next); }
    wake();
  }

  function build() {
    if (mesh) { board.remove(mesh); mesh.dispose(); }
    rows = 42;
    cols = Math.max(20, Math.round(rows * (W / H)));
    if (cols > 120) { rows = Math.round(rows * 120 / cols); cols = 120; }
    if (W < 700) { cols = 46; rows = Math.round(cols * (H / W)); }
    n = cols * rows;
    h = new Float32Array(n); goal = new Float32Array(n); next = new Float32Array(n);
    delay = new Float32Array(n); push = new Float32Array(n);
    mesh = new THREE.InstancedMesh(geo, material, n);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    board.add(mesh);
    back.scale.set(cols * 3, rows * 3, 1);
    const c = sun.shadow.camera, s = Math.hypot(cols, rows) / 2 + 4;
    Object.assign(c, { left: -s, right: s, top: s, bottom: -s, near: 1, far: s * 6 });
    c.updateProjectionMatrix();
    reshape(true);
  }

  function resize() {
    const w = canvas.clientWidth, t = canvas.clientHeight;
    if (!w || !t || (w === W && t === H)) return;
    W = w; H = t;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    build();
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.z = Math.max((rows / 2 + 1) / tan, (cols / 2 + 1) / (tan * camera.aspect)) + 1;
    camera.updateProjectionMatrix();
    wake();
  }

  /* ---------- Frame: runs only while something moves ---------- */
  let raf = 0, last = 0;
  const m4 = new THREE.Matrix4();
  function wake() {
    if (raf || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now; clock += dt;
    let moving = false;

    const k = reduced ? 1 : 1 - Math.exp(-dt * 7);
    const kp = reduced ? 1 : 1 - Math.exp(-dt * 11);
    const e = m4.elements;
    for (let i = 0; i < n; i++) {
      const c = i % cols, r = (i / cols) | 0;
      if (clock >= delay[i]) goal[i] = next[i]; else moving = true;
      let p = 0;
      if (pointer.on) {
        const dx = c - pointer.u, dy = r - pointer.v, d = dx * dx + dy * dy;
        if (d < 60) p = Math.exp(-d / 11) * 2.1 * (goal[i] > DEPTH * 0.4 ? -1 : 1);
      }
      const dh = goal[i] - h[i], dp = p - push[i];
      if (Math.abs(dh) > 0.004 || Math.abs(dp) > 0.004) moving = true;
      h[i] += dh * k; push[i] += dp * kp;
      e[0] = e[5] = 1; e[10] = REST + Math.max(0, h[i] + push[i]);
      e[12] = c - (cols - 1) / 2; e[13] = (rows - 1) / 2 - r; e[14] = 0;
      m4.toArray(mesh.instanceMatrix.array, i * 16);
    }
    mesh.instanceMatrix.needsUpdate = true;

    const tx = pointer.x * 0.16, ty = -0.13 + pointer.y * 0.1;
    if (Math.abs(tx - tilt.x) + Math.abs(ty - tilt.y) > 0.0006) moving = true;
    const kt = reduced ? 1 : 1 - Math.exp(-dt * 4);
    tilt.x += (tx - tilt.x) * kt; tilt.y += (ty - tilt.y) * kt;
    board.rotation.set(tilt.y, tilt.x, 0);
    const s = Math.hypot(cols, rows);
    sun.position.set(-s * 0.75, s * 0.8, s * 0.62);

    renderer.render(scene, camera);
    raf = 0;
    if (moving && !document.hidden) raf = requestAnimationFrame(frame);
  }

  /* ---------- Touching the wall ---------- */
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(), hit = new THREE.Vector3(), v2 = new THREE.Vector2();
  function locate(ev) {
    const r = canvas.getBoundingClientRect();
    v2.set(((ev.clientX - r.left) / r.width) * 2 - 1, 1 - ((ev.clientY - r.top) / r.height) * 2);
    pointer.x = THREE.MathUtils.clamp(v2.x, -1, 1); pointer.y = THREE.MathUtils.clamp(-v2.y, -1, 1);
    board.updateMatrixWorld();
    plane.setFromNormalAndCoplanarPoint(hit.set(0, 0, 1).transformDirection(board.matrixWorld), board.position);
    ray.setFromCamera(v2, camera);
    if (!ray.ray.intersectPlane(plane, hit)) return;
    board.worldToLocal(hit);
    pointer.u = hit.x + (cols - 1) / 2; pointer.v = (rows - 1) / 2 - hit.y;
    wake();
  }
  let down = null;
  canvas.addEventListener('pointermove', (ev) => { pointer.on = true; locate(ev); });
  canvas.addEventListener('pointerdown', (ev) => { down = [ev.clientX, ev.clientY]; pointer.on = true; locate(ev); });
  const leave = () => { pointer.on = false; pointer.x = pointer.y = 0; wake(); };
  canvas.addEventListener('pointerleave', leave);
  canvas.addEventListener('pointercancel', leave);
  canvas.addEventListener('pointerup', (ev) => {
    if (ev.pointerType !== 'touch') return;
    leave();
    const dx = ev.clientX - down[0];
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(ev.clientY - down[1]) * 2) onStep(dx < 0 ? 1 : -1);
  });

  new ResizeObserver(resize).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  document.fonts?.load(`800 100px ${FONT}`, '733@').then(() => reshape(true)).catch(() => {});
  resize();

  return {
    show(id) { view = id; word = ''; reshape(); },
    async spell(text) {
      word = text;
      await document.fonts?.load(`800 100px ${FONT}`, text).catch(() => {});
      if (word === text) reshape();
    },
  };
}
