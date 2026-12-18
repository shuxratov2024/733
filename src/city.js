// A small Khorezm town on a tiled slab. Every project is a building, the taxi takes you there.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const C = {
  cobalt: '#1b3a8c', turquoise: '#17a2a6', aqua: '#7fd4d0', glaze: '#f4f9f8',
  clay: '#d9a972', clayDark: '#b98450', sand: '#ecd3a8', road: '#56617a',
  taxi: '#ffc21a', leaf: '#3f9a6b', leafDark: '#2c7a58', wood: '#7a4a2b', glass: '#22315f',
};

/* ---------- Tile textures, drawn on canvas ---------- */
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

function star(g, x, y, r, color) {
  g.fillStyle = color;
  for (const a of [0, Math.PI / 4]) {
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillRect(-r * 0.71, -r * 0.71, r * 1.42, r * 1.42);
    g.restore();
  }
}

const girihTexture = () => canvasTexture(128, 128, (g, w, h) => {
  g.fillStyle = C.cobalt; g.fillRect(0, 0, w, h);
  g.strokeStyle = C.aqua; g.lineWidth = 5;
  g.strokeRect(0, 0, w, h);
  star(g, 64, 64, 50, C.glaze);
  star(g, 64, 64, 39, C.turquoise);
  star(g, 64, 64, 18, C.glaze);
  for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) star(g, x, y, 20, C.aqua);
});

// Horizontal majolica bands for the minaret
const minaretTexture = () => canvasTexture(1024, 1024, (g, w) => {
  g.fillStyle = C.turquoise; g.fillRect(0, 0, w, w);
  const bands = [
    ['plain', 40, C.cobalt], ['star', 120, C.cobalt], ['plain', 22, C.glaze], ['zig', 110, C.turquoise],
    ['plain', 22, C.cobalt], ['diamond', 150, C.glaze], ['plain', 22, C.cobalt], ['zig', 110, C.aqua],
    ['plain', 22, C.glaze], ['star', 130, C.turquoise], ['plain', 22, C.cobalt], ['diamond', 150, C.aqua], ['plain', 104, C.cobalt],
  ];
  let y = 0;
  for (const [kind, h, color] of bands) {
    g.fillStyle = color; g.fillRect(0, y, w, h);
    const n = 16, s = w / n;
    for (let i = 0; i <= n; i++) {
      const x = i * s;
      if (kind === 'star') {
        star(g, x, y + h / 2, 30, C.glaze);
        star(g, x, y + h / 2, 16, color === C.cobalt ? C.turquoise : C.cobalt);
      } else if (kind === 'zig') {
        g.strokeStyle = i % 2 ? C.glaze : C.cobalt; g.lineWidth = 14;
        g.beginPath(); g.moveTo(x - s, y + h - 12); g.lineTo(x - s / 2, y + 12); g.lineTo(x, y + h - 12); g.stroke();
      } else if (kind === 'diamond') {
        for (const [k, col] of [[0.48, C.cobalt], [0.3, C.turquoise], [0.13, C.glaze]]) {
          g.fillStyle = col; g.beginPath();
          g.moveTo(x, y + h / 2 - h * k); g.lineTo(x + s * k, y + h / 2);
          g.lineTo(x, y + h / 2 + h * k); g.lineTo(x - s * k, y + h / 2); g.fill();
        }
      }
    }
    y += h;
  }
});

const checkerTexture = () => canvasTexture(64, 16, (g) => {
  g.fillStyle = C.glaze; g.fillRect(0, 0, 64, 16);
  g.fillStyle = '#1a1f33';
  for (let i = 0; i < 8; i++) g.fillRect(i * 8, i % 2 ? 8 : 0, 8, 8);
});

/* ---------- Map ---------- */
const NODES = {
  a: [-11, -7], b: [0, -7], c: [11, -7], d: [11, 7], e: [0, 7], f: [-11, 7],
  pegas: [-5.6, 7], vision: [6, 7], swaply: [-11, -2.4], contact: [0, -2.4],
};
const EDGES = [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'vision'], ['vision', 'e'], ['e', 'pegas'],
  ['pegas', 'f'], ['f', 'swaply'], ['swaply', 'a'], ['b', 'contact'], ['contact', 'e']];
const SITES = {
  pegas: new THREE.Vector3(-5.8, 2.9, 3.4),
  swaply: new THREE.Vector3(-6.6, 4.1, -4),
  vision: new THREE.Vector3(6, 3.6, 3),
  contact: new THREE.Vector3(3.9, 7.1, -3),
};
const BOUND = { x: 14, z: 10 };

const dist2 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);

function findRoute(from, to) {
  const cost = { [from]: 0 }, prev = {}, open = new Set([from]), done = new Set();
  while (open.size) {
    const cur = [...open].sort((p, q) => cost[p] - cost[q])[0];
    if (cur === to) break;
    open.delete(cur); done.add(cur);
    for (const e of EDGES) {
      if (!e.includes(cur)) continue;
      const nxt = e[0] === cur ? e[1] : e[0];
      if (done.has(nxt)) continue;
      const k = cost[cur] + dist2(NODES[cur], NODES[nxt]);
      if (k < (cost[nxt] ?? Infinity)) { cost[nxt] = k; prev[nxt] = cur; open.add(nxt); }
    }
  }
  const path = [to];
  while (path[0] !== from) path.unshift(prev[path[0]]);
  return path;
}

export function createCity(canvas, { labels, onArrive, onNear }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = () => canvas.clientWidth < 760;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 1, 200);

  const hemi = new THREE.HemisphereLight('#ffffff', '#d9b98c', 1.7);
  const sun = new THREE.DirectionalLight('#fff1d6', 2.6);
  sun.position.set(-14, 22, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small() ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 18, bottom: -18, near: 1, far: 60 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  scene.add(hemi, sun);

  /* ---------- Static geometry, merged per material ---------- */
  const mats = {};
  const mat = (color) => (mats[color] ??= new THREE.MeshLambertMaterial({ color }));
  const windowMat = new THREE.MeshLambertMaterial({ color: C.glass, emissive: '#ffc766', emissiveIntensity: 0 });
  const lampMat = new THREE.MeshLambertMaterial({ color: C.glaze, emissive: '#ffd27a', emissiveIntensity: 0 });
  const girih = girihTexture();
  girih.repeat.set(0.8, 0.8);
  const tileMat = new THREE.MeshLambertMaterial({ map: girih });
  const minaretMat = new THREE.MeshLambertMaterial({ map: minaretTexture() });

  const buckets = new Map();
  const put = (geo, material, x, y, z, ry = 0) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    if (!buckets.has(material)) buckets.set(material, []);
    buckets.get(material).push(g);
  };
  const box = (w, h, d, material, x, y, z, ry) => put(new THREE.BoxGeometry(w, h, d), material, x, y + h / 2, z, ry);
  const solids = []; // [minX, maxX, minZ, maxZ]
  const solid = (x, z, w, d) => solids.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2]);

  // Slab with a tiled edge
  {
    const w = 15.2, d = 11.2, r = 2.4, s = new THREE.Shape();
    s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.quadraticCurveTo(w, -d, w, -d + r);
    s.lineTo(w, d - r); s.quadraticCurveTo(w, d, w - r, d); s.lineTo(-w + r, d);
    s.quadraticCurveTo(-w, d, -w, d - r); s.lineTo(-w, -d + r); s.quadraticCurveTo(-w, -d, -w + r, -d);
    const g = new THREE.ExtrudeGeometry(s, { depth: 1.25, bevelEnabled: false, curveSegments: 10 });
    g.rotateX(-Math.PI / 2); g.translate(0, -1.25, 0);
    const slab = new THREE.Mesh(g, [mat(C.sand), tileMat]);
    slab.receiveShadow = true;
    scene.add(slab);
  }

  // Roads
  const RW = 2.5;
  const strip = (w, d, material, x, y, z) => box(w, 0.04, d, material, x, y, z);
  const road = mat(C.road), paint = mat(C.glaze);
  for (const z of [-7, 7]) strip(22 + RW, RW, road, 0, 0, z);
  for (const x of [-11, 0, 11]) strip(RW, 14 - RW, road, x, 0, 0);
  for (const z of [-7, 7]) for (let x = -9; x <= 9; x += 1.8) if (Math.abs(x) > 1.4) strip(0.8, 0.1, paint, x, 0.012, z);
  for (const x of [-11, 0, 11]) for (let z = -4.8; z <= 4.8; z += 1.6) strip(0.1, 0.7, paint, x, 0.012, z);

  // Mud-brick house
  const house = (x, z, w, h, d, tone = C.clay) => {
    box(w, h, d, mat(tone), x, 0, z);
    box(w + 0.16, 0.16, d + 0.16, mat(C.clayDark), x, h, z);
    box(0.42, 0.85, 0.06, mat(C.wood), x - w * 0.22, 0, z + d / 2);
    box(0.45, 0.4, 0.06, windowMat, x + w * 0.22, h * 0.5, z + d / 2);
    box(0.06, 0.4, 0.45, windowMat, x + w / 2, h * 0.5, z);
    solid(x, z, w, d);
  };
  const tree = (x, z, s = 1) => {
    put(new THREE.CylinderGeometry(0.08 * s, 0.11 * s, 0.7 * s, 6), mat(C.wood), x, 0.35 * s, z);
    put(new THREE.IcosahedronGeometry(0.62 * s, 1), mat(C.leaf), x, 1.15 * s, z);
    put(new THREE.IcosahedronGeometry(0.42 * s, 1), mat(C.leafDark), x + 0.3 * s, 0.95 * s, z + 0.2 * s);
    solid(x, z, 0.4, 0.4);
  };
  const poplar = (x, z, s = 1) => {
    put(new THREE.CylinderGeometry(0.07, 0.09, 0.6, 6), mat(C.wood), x, 0.3, z);
    put(new THREE.ConeGeometry(0.42 * s, 2.5 * s, 8), mat(C.leafDark), x, 0.5 + 1.25 * s, z);
    solid(x, z, 0.4, 0.4);
  };

  // Park Pegas: taxi depot
  {
    const [x, z] = [-5.8, 3.4];
    box(6.6, 0.06, 3.9, mat('#cfd9de'), x, 0, z);
    box(6.6, 1.9, 1.1, mat(C.glaze), x, 0, z - 1.6);
    solid(x, z - 1.6, 6.6, 1.1);
    for (const dx of [-2.3, -0.75, 0.8, 2.35]) box(0.95, 0.7, 0.06, windowMat, x + dx, 0.8, z - 1.04);
    box(6.9, 0.22, 3, mat(C.taxi), x, 2.1, z - 0.6);
    box(6.9, 0.34, 0.1, tileMat, x, 2.05, z + 0.92);
    for (const dx of [-3.2, 0, 3.2]) { box(0.14, 2.1, 0.14, mat(C.cobalt), x + dx, 0, z + 0.75); solid(x + dx, z + 0.75, 0.3, 0.3); }
  }

  // Swaply: two different houses joined by a bridge
  {
    const z = -4;
    box(2, 2.5, 2.2, mat(C.turquoise), -8.3, 0, z); box(2.2, 0.18, 2.4, mat(C.cobalt), -8.3, 2.5, z);
    box(2, 2.1, 2.2, mat(C.clay), -4.9, 0, z); box(2.2, 0.18, 2.4, mat(C.clayDark), -4.9, 2.1, z);
    box(1.6, 0.16, 0.8, mat(C.glaze), -6.6, 1.45, z);
    box(1.6, 0.3, 0.07, tileMat, -6.6, 1.6, z + 0.4);
    for (const x of [-8.3, -4.9]) {
      box(0.5, 0.95, 0.06, mat(C.wood), x, 0, z + 1.1);
      for (const dx of [-0.55, 0.55]) box(0.42, 0.45, 0.06, windowMat, x + dx, 1.35, z + 1.1);
      solid(x, z, 2, 2.2);
    }
  }

  // Auto-Reg Vision: an arch with a lens that scans a document
  {
    const [x, z] = [6, 2.9];
    box(5, 0.06, 3.6, mat('#cfd9de'), x, 0, z);
    for (const dx of [-1.75, 1.75]) { box(0.6, 2.7, 1.1, mat(C.cobalt), x + dx, 0, z - 0.4); solid(x + dx, z - 0.4, 0.6, 1.1); }
    box(4.1, 0.7, 1.1, mat(C.cobalt), x, 2.4, z - 0.4);
    const lens = (r, depth, m, oz) => {
      const g = new THREE.CylinderGeometry(r, r, depth, 28); g.rotateX(Math.PI / 2);
      put(g, m, x, 2.75, z + oz);
    };
    lens(0.62, 0.3, mat(C.glaze), 0.25); lens(0.46, 0.34, mat(C.turquoise), 0.27); lens(0.24, 0.38, windowMat, 0.28);
  }

  // Tiled minaret and portal
  {
    const [x, z] = [3.9, -3];
    put(new THREE.CylinderGeometry(1.15, 1.65, 6, 40, 1, true), minaretMat, x, 3, z);
    put(new THREE.CylinderGeometry(1.28, 1.2, 0.4, 40), mat(C.clay), x, 6.1, z);
    put(new THREE.CylinderGeometry(1.0, 1.28, 0.22, 40), mat(C.clayDark), x, 6.4, z);
    solid(x, z, 3, 3);
    const s = new THREE.Shape();
    s.moveTo(-1.5, 0); s.lineTo(1.5, 0); s.lineTo(1.5, 3.5); s.lineTo(-1.5, 3.5); s.lineTo(-1.5, 0);
    const a = new THREE.Path();
    a.moveTo(-0.8, 0); a.lineTo(-0.8, 1.5); a.quadraticCurveTo(-0.75, 2.3, 0, 2.75);
    a.quadraticCurveTo(0.75, 2.3, 0.8, 1.5); a.lineTo(0.8, 0); a.lineTo(-0.8, 0);
    s.holes.push(a);
    put(new THREE.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: false, curveSegments: 10 }), tileMat, 7.6, 0, z - 0.2);
    box(3, 3.1, 1.5, mat(C.clay), 7.6, 0, z - 1);
    box(1.5, 2, 0.05, mat(C.wood), 7.6, 0, z - 0.22);
    solid(7.6, z - 0.5, 3, 2.4);
  }

  // The rest of the town
  house(-13.3, -4.5, 1.9, 1.5, 2.6); house(-13.4, -0.6, 1.8, 1.9, 2.2, '#e3b985'); house(-13.3, 3.6, 1.9, 1.4, 2.8);
  house(13.4, -3.8, 1.9, 1.8, 2.6, '#e3b985'); house(13.4, 0.2, 1.8, 1.4, 2.4); house(13.4, 4, 1.8, 1.7, 2.2);
  house(-7, -9.8, 3, 1.5, 1.8); house(-2.8, -9.9, 2.4, 1.9, 1.6, '#e3b985'); house(3, -9.8, 3.2, 1.4, 1.8); house(7.4, -9.9, 2.4, 1.8, 1.6);
  for (const [x, z, s] of [[-2.3, -5, 1], [-2.2, -1, 1.1], [2, 0.2, 0.9], [9, 0.4, 1], [9.1, -5, 1], [2.2, 4.8, 0.9], [-9.1, 0.1, 0.9], [12.9, 9.4, 1], [-5, 9.7, 1], [5, 9.8, 0.9]]) tree(x, z, s);
  for (const x of [-11.5, -10.3, -9.1, 9.2, 10.4, 11.6]) poplar(x, 9.7, 0.85);
  for (const x of [-11, 0, 11]) poplar(x, -9.8, 1);

  // Street lamps
  const lampLights = [];
  for (const [x, z] of [[-1.8, 5.2], [1.8, -5.2], [-9.2, 5.3], [9.2, 5.3], [-9.3, -5.2]]) {
    box(0.09, 2.3, 0.09, mat(C.cobalt), x, 0, z);
    put(new THREE.SphereGeometry(0.2, 12, 10), lampMat, x, 2.42, z);
    const l = new THREE.PointLight('#ffc46b', 0, 8, 1.6);
    l.position.set(x, 2.3, z);
    lampLights.push(l); scene.add(l);
  }

  for (const [material, geos] of buckets) {
    const m = new THREE.Mesh(mergeGeometries(geos), material);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  }

  /* ---------- Moving parts ---------- */
  const doc = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1, 0.06), mat(C.glaze));
  doc.position.set(6, 1.15, 2.5); doc.castShadow = true;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 0.5), new THREE.MeshBasicMaterial({ color: C.taxi }));
  beam.position.set(6, 1, 2.6);
  scene.add(doc, beam);

  const walkers = [C.taxi, C.cobalt].map((color) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.28, 4, 10), mat(color));
    body.position.y = 0.3;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mat('#e2b08a'));
    head.position.y = 0.68;
    g.add(body, head); g.position.set(-6.6, 1.6, -4); scene.add(g);
    return g;
  });

  const rings = {};
  for (const id of Object.keys(SITES)) {
    const r = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.05, 40), new THREE.MeshBasicMaterial({ color: C.taxi, transparent: true }));
    r.rotation.x = -Math.PI / 2;
    r.position.set(NODES[id][0], 0.07, NODES[id][1]);
    rings[id] = r; scene.add(r);
  }

  function makeTaxi() {
    const g = new THREE.Group();
    const part = (geo, m, x, y, z) => { const p = new THREE.Mesh(geo, m); p.position.set(x, y, z); p.castShadow = true; g.add(p); return p; };
    part(new RoundedBoxGeometry(0.98, 0.42, 1.95, 3, 0.12), mat(C.taxi), 0, 0.42, 0);
    part(new RoundedBoxGeometry(0.84, 0.4, 1.02, 3, 0.12), mat(C.taxi), 0, 0.76, -0.1);
    part(new THREE.BoxGeometry(0.87, 0.23, 0.72), mat(C.glass), 0, 0.77, -0.1);
    part(new THREE.BoxGeometry(0.66, 0.23, 1.05), mat(C.glass), 0, 0.77, -0.1);
    part(new THREE.BoxGeometry(1.0, 0.11, 1.3), new THREE.MeshLambertMaterial({ map: checkerTexture() }), 0, 0.46, 0);
    part(new THREE.BoxGeometry(0.4, 0.14, 0.18), lampMat, 0, 1.03, -0.1);
    const wheel = new THREE.CylinderGeometry(0.2, 0.2, 0.15, 16); wheel.rotateZ(Math.PI / 2);
    for (const x of [-0.45, 0.45]) for (const z of [-0.6, 0.6]) part(wheel, mat('#1a1f33'), x, 0.2, z);
    for (const x of [-0.3, 0.3]) part(new THREE.BoxGeometry(0.2, 0.12, 0.05), lampMat, x, 0.45, 0.97);
    return g;
  }
  const taxi = makeTaxi();
  scene.add(taxi);
  for (const dx of [-2.3, -0.75, 0.8, 2.35]) {
    if (dx === 0.8) continue; // one bay is empty: that car is on the road
    const p = makeTaxi(); p.position.set(-5.8 + dx, 0.05, 3.4); scene.add(p);
  }
  const beamLight = new THREE.SpotLight('#ffe3a6', 0, 11, 0.5, 0.6, 1.2);
  beamLight.position.set(0, 0.6, 0.9); beamLight.target.position.set(0, 0, 5);
  taxi.add(beamLight, beamLight.target);

  /* ---------- Car ---------- */
  const car = { x: 0, z: 7, h: -Math.PI / 2, v: 0 };
  const keys = { up: false, down: false, left: false, right: false };
  const stick = { x: 0, y: 0 };
  let driving = false, route = [], goal = null, wait = 1.2, near = null, lastStop = 'e';

  const nearestNode = () => Object.keys(NODES).sort((p, q) => dist2(NODES[p], [car.x, car.z]) - dist2(NODES[q], [car.x, car.z]))[0];
  const turnTo = (angle, max) => {
    const d = Math.atan2(Math.sin(angle - car.h), Math.cos(angle - car.h));
    car.h += THREE.MathUtils.clamp(d, -max, max);
    return Math.abs(d);
  };

  function follow(dt) {
    if (!route.length) {
      car.v = 0;
      if (goal) { const g = goal; goal = null; wait = 5; onArrive(g); return; }
      if (reduced || (wait -= dt) > 0) return;
      const options = Object.keys(SITES).filter((k) => k !== lastStop);
      lastStop = options[Math.floor(Math.random() * options.length)];
      route = findRoute(nearestNode(), lastStop); wait = 2;
    }
    const [tx, tz] = NODES[route[0]];
    const d = Math.hypot(tx - car.x, tz - car.z);
    const last = route.length === 1;
    if (d < (last ? 0.25 : 1)) { route.shift(); return; }
    const off = turnTo(Math.atan2(tx - car.x, tz - car.z), (goal ? 7 : 4.5) * dt);
    const top = goal ? 10 : 3.6;
    const want = Math.min(top, last ? 0.8 + d * 2.5 : top) * (off > 0.7 ? 0.3 : 1);
    car.v += (want - car.v) * Math.min(1, dt * 6);
  }

  function steer(dt) {
    const amount = Math.hypot(stick.x, stick.y);
    if (amount > 0.15) {
      const yaw = Math.atan2(camDir.x, camDir.z);
      const dx = stick.x * Math.cos(yaw) + stick.y * Math.sin(yaw);
      const dz = -stick.x * Math.sin(yaw) + stick.y * Math.cos(yaw);
      turnTo(Math.atan2(dx, dz), 4.5 * dt);
      car.v += (amount * 7 - car.v) * Math.min(1, dt * 4);
      return;
    }
    const gas = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
    car.v += (gas * (gas < 0 ? 3.5 : 8) - car.v) * Math.min(1, dt * (gas ? 2.2 : 3));
    const turn = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
    car.h += turn * 2.9 * dt * THREE.MathUtils.clamp(car.v / 2.5, -1, 1);
  }

  function move(dt) {
    const R = 0.6;
    const free = (x, z) => Math.abs(x) < BOUND.x && Math.abs(z) < BOUND.z
      && !solids.some(([a, b, c, d]) => x > a - R && x < b + R && z > c - R && z < d + R);
    const nx = car.x + Math.sin(car.h) * car.v * dt;
    const nz = car.z + Math.cos(car.h) * car.v * dt;
    if (!driving || free(nx, nz)) { car.x = nx; car.z = nz; }
    else if (free(nx, car.z)) { car.x = nx; car.v *= 0.94; }
    else if (free(car.x, nz)) { car.z = nz; car.v *= 0.94; }
    else car.v *= -0.3;
  }

  /* ---------- Camera ---------- */
  const camDir = new THREE.Vector3(0.36, 0.86, 1).normalize();
  const cam = { tx: 0, tz: 0, dist: 60, ox: 0, oy: 0 };
  const pointer = { x: 0, y: 0 };
  let W = 1, H = 1;

  function frame(snap, dt) {
    const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const tanH = tanV * (W / H);
    const s = small();
    const far = Math.max(17.5 / (tanH * (s ? 1.12 : 0.66)), 12.5 / (tanV * (s ? 0.6 : 0.84)));
    const want = driving
      ? { tx: car.x, tz: car.z, dist: s ? 36 : 31, ox: 0, oy: 0 }
      : { tx: 0, tz: 0, dist: far, ox: s ? 0 : -0.185, oy: s ? -0.17 : -0.045 };
    const k = snap ? 1 : 1 - Math.exp(-dt * 3.2);
    for (const p in want) cam[p] += (want[p] - cam[p]) * k;
    const sway = driving || reduced ? 0 : 1;
    camera.position.set(
      cam.tx + camDir.x * cam.dist + pointer.x * 2.4 * sway,
      camDir.y * cam.dist - pointer.y * 1.4 * sway,
      cam.tz + camDir.z * cam.dist,
    );
    camera.lookAt(cam.tx, 0.6, cam.tz);
    camera.setViewOffset(W, H, cam.ox * W, cam.oy * H, W, H);
  }

  function resize() {
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small() ? 1.75 : 2));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    frame(true, 0);
  }
  new ResizeObserver(resize).observe(canvas);
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer.x += ((e.clientX / innerWidth - 0.5) * 2 - pointer.x) * 0.15;
    pointer.y += ((e.clientY / innerHeight - 0.5) * 2 - pointer.y) * 0.15;
  }, { passive: true });

  /* ---------- Day and night ---------- */
  let night = 0, nightGoal = 0;
  const dayGround = new THREE.Color('#d9b98c'), nightGround = new THREE.Color('#26377f');
  const daySky = new THREE.Color('#ffffff'), nightSky = new THREE.Color('#7f9bff');
  const daySun = new THREE.Color('#fff1d6'), nightSun = new THREE.Color('#9db4ff');
  function light() {
    hemi.intensity = THREE.MathUtils.lerp(1.7, 0.75, night);
    hemi.color.lerpColors(daySky, nightSky, night);
    hemi.groundColor.lerpColors(dayGround, nightGround, night);
    sun.intensity = THREE.MathUtils.lerp(2.6, 0.7, night);
    sun.color.lerpColors(daySun, nightSun, night);
    windowMat.emissiveIntensity = night * 1.3;
    lampMat.emissiveIntensity = night * 1.5;
    lampLights.forEach((l) => { l.intensity = night * 16; });
    beamLight.intensity = night * 45;
  }
  light();

  /* ---------- Loop ---------- */
  const v3 = new THREE.Vector3();
  function placeLabels() {
    for (const id in labels) {
      v3.copy(SITES[id]).project(camera);
      labels[id].style.transform = `translate(${((v3.x + 1) / 2) * W}px, ${((1 - v3.y) / 2) * H}px) translate(-50%, -100%)`;
    }
  }

  let last = 0, time = 0, raf = 0, visible = true;
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now; time += dt;

    if (driving) steer(dt); else follow(dt);
    move(dt);
    taxi.position.set(car.x, 0.05, car.z);
    taxi.rotation.y = car.h;

    const found = Object.keys(SITES).find((id) => dist2(NODES[id], [car.x, car.z]) < 1.9) ?? null;
    if (found !== near) { near = found; onNear(near, driving); }
    for (const id in rings) {
      const pulse = id === near ? 1.3 : reduced ? 1 : 1 + Math.sin(time * 2.5) * 0.06;
      rings[id].scale.setScalar(pulse);
    }

    if (!reduced) {
      beam.position.y = 1.15 + Math.sin(time * 2) * 0.48;
      const p = Math.sin(time * 0.8) * 0.75;
      walkers[0].position.x = -6.6 + p; walkers[1].position.x = -6.6 - p;
      walkers[0].position.z = -3.85; walkers[1].position.z = -4.15;
    }
    if (Math.abs(nightGoal - night) > 0.002) { night += (nightGoal - night) * Math.min(1, dt * 4); light(); }

    frame(false, dt);
    renderer.render(scene, camera);
    placeLabels();
  }
  const sync = () => {
    cancelAnimationFrame(raf);
    if (visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); }
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(canvas);
  document.addEventListener('visibilitychange', sync);
  resize(); sync();

  return {
    keys, stick,
    setNight(on, instant) { nightGoal = on ? 1 : 0; if (instant) { night = nightGoal; light(); } },
    setDriving(on) {
      driving = on; route = []; goal = null; wait = 1.5; car.v = 0;
      keys.up = keys.down = keys.left = keys.right = false; stick.x = stick.y = 0;
      near = null;
    },
    rideTo(id) {
      const [x, z] = NODES[id];
      if (reduced || Math.hypot(x - car.x, z - car.z) < 1) { car.x = x; car.z = z; route = []; goal = id; return; }
      goal = id; lastStop = id;
      route = findRoute(nearestNode(), id);
      // do not drive back to a node we have already passed
      if (route.length > 1 && dist2([car.x, car.z], NODES[route[1]]) < dist2(NODES[route[0]], NODES[route[1]])) route.shift();
    },
  };
}
