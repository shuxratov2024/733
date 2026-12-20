import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// One closed ribbon, green on one side and white on the other.
// Every section only bends and turns it a little; nothing breaks apart.
//   x, y: how long it is · fold: depth of the saddle · wave: ripple · twist: extra twist · w: width · r: rotation
const POSES = [
  { x: 2.15, y: 2.15, fold: 0.35, wave: 0.0, twist: 0.0, w: 1.5, r: [-0.35, 0.45, 0.0] },
  { x: 2.6, y: 1.6, fold: 0.7, wave: 0.1, twist: 0.5, w: 1.35, r: [-0.7, 1.0, 0.35] },
  { x: 2.0, y: 2.3, fold: 1.15, wave: 0.0, twist: 0.2, w: 1.3, r: [-0.4, 1.9, 0.75] },
  { x: 2.35, y: 1.9, fold: 0.3, wave: 0.35, twist: 0.75, w: 1.25, r: [-0.9, 2.7, 0.9] },
  { x: 1.8, y: 2.4, fold: 0.8, wave: 0.2, twist: 0.35, w: 1.45, r: [-0.5, 3.5, 1.2] },
  { x: 2.25, y: 2.25, fold: 0.0, wave: 0.0, twist: 0.0, w: 1.0, r: [-0.3, 4.1, 1.57] },
];
const LONG = 260, ROUND = 28, THICK = 0.13, SPACE = 6.5;
const mix = THREE.MathUtils.lerp;

function poseAt(p) {
  const i = Math.min(POSES.length - 2, Math.floor(p)), f = Math.min(1, p - i), a = POSES[i], b = POSES[i + 1];
  const t = mix(f, f * f * (3 - 2 * f), 0.7);   // rests a little at each section, never stops dead
  const out = { r: a.r.map((v, n) => mix(v, b.r[n], t)) };
  for (const k of ['x', 'y', 'fold', 'wave', 'twist', 'w']) out[k] = mix(a[k], b[k], t);
  return out;
}

function createRibbon() {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(LONG * ROUND * 3), col = new Float32Array(LONG * ROUND * 3), index = [];
  const green = new THREE.Color('#17693a'), white = new THREE.Color('#bfd2c6');
  for (let i = 0; i < LONG; i++) for (let j = 0; j < ROUND; j++) {
    (j > 0 && j < ROUND / 2 ? white : green).toArray(col, (i * ROUND + j) * 3);
    const a = i * ROUND + j, b = ((i + 1) % LONG) * ROUND + j, c = ((i + 1) % LONG) * ROUND + (j + 1) % ROUND, d = i * ROUND + (j + 1) % ROUND;
    index.push(a, b, d, b, c, d);
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(index);
  // Cross-section: a flat bar with round edges
  const bar = Array.from({ length: ROUND }, (_, j) => {
    const a = j / ROUND * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    return [c, Math.sign(s) * Math.abs(s) ** 0.45];
  });
  const P = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3();
  const path = (o, u, v) => v.set(Math.cos(u) * o.x, Math.sin(u) * o.y, Math.sin(u * 2) * o.fold + Math.sin(u * 3) * o.wave);
  g.bend = (o) => {
    for (let i = 0; i < LONG; i++) {
      const u = i / LONG * Math.PI * 2;
      path(o, u + 0.005, T).sub(path(o, u - 0.005, P)).normalize();
      path(o, u, P);
      N.set(Math.cos(u), Math.sin(u), 0).addScaledVector(T, -(Math.cos(u) * T.x + Math.sin(u) * T.y)).normalize();
      B.crossVectors(T, N);
      const a = u + o.twist * Math.sin(u * 2), ca = Math.cos(a), sa = Math.sin(a);
      for (let j = 0; j < ROUND; j++) {
        const wide = bar[j][0] * o.w / 2, thin = bar[j][1] * THICK / 2;
        const n = wide * ca - thin * sa, b = wide * sa + thin * ca, k = (i * ROUND + j) * 3;
        pos[k] = P.x + N.x * n + B.x * b;
        pos[k + 1] = P.y + N.y * n + B.y * b;
        pos[k + 2] = P.z + N.z * n + B.z * b;
      }
    }
    g.attributes.position.needsUpdate = true;
    g.computeVertexNormals();
  };
  return g;
}

export function createStage(canvas, reduced) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 60);
  const sun = new THREE.DirectionalLight('#ffffff', 1.9);
  sun.position.set(-4, 6, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 22 });
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 6;
  scene.add(sun);

  const geometry = createRibbon();
  const ribbon = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, specularIntensity: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.35 }));
  ribbon.castShadow = ribbon.receiveShadow = true;
  ribbon.frustumCulled = false;
  scene.add(ribbon);

  // p: 0 is the first section, 1 the second, 1.5 is halfway between the second and the third
  let target = 0, now = null, last = 0, frame = 0, calm = 0;
  const aim = { x: 0, y: 0 }, tilt = { x: 0, y: 0 };
  function tick(time) {
    const dt = Math.min(0.05, (time - last) / 1000);
    const k = reduced ? 1 : 1 - Math.exp(-dt * 5);
    last = time;
    now = now === null ? target : now + (target - now) * k;
    tilt.x += (aim.x - tilt.x) * k;
    tilt.y += (aim.y - tilt.y) * k;
    if (!reduced) calm += dt;
    const o = poseAt(now);
    geometry.bend(o);
    // Left alone, it only breathes
    ribbon.rotation.set(o.r[0] + tilt.y * 0.12 + Math.sin(calm * 0.5) * 0.05, o.r[1] + tilt.x * 0.18 + Math.sin(calm * 0.35) * 0.09, o.r[2]);
    renderer.render(scene, camera);
    frame = reduced ? 0 : requestAnimationFrame(tick);
  }
  const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = SPACE / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.min(1, camera.aspect) + 1;
    camera.updateProjectionMatrix();
    wake();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  if (!reduced && matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => {
      aim.x = e.clientX / innerWidth * 2 - 1;
      aim.y = e.clientY / innerHeight * 2 - 1;
    }, { passive: true });
  }
  return { goTo(p) { target = reduced ? Math.round(p) : p; wake(); } };
}
