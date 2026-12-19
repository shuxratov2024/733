import * as THREE from 'three';
import { SHAPES, COUNT } from './shapes.js';

const FIT = { w: 7.4, h: 5.9 };   // space a picture needs, in scene units
const smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

// One block with soft edges. The shader gives every copy its own size without stretching the edges.
function blockGeometry(seg = 13) {
  const g = new THREE.BoxGeometry(1, 1, 1, seg, seg, seg);
  const pos = g.attributes.position, side = new Float32Array(pos.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const s = [Math.sign(v.x), Math.sign(v.y), Math.sign(v.z)];
    side.set(s, i * 3);
    v.set(v.x - s[0] * 0.5 / seg, v.y - s[1] * 0.5 / seg, v.z - s[2] * 0.5 / seg).normalize();
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute('aSide', new THREE.BufferAttribute(side, 3));
  return g;
}
function soften(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aSide; attribute vec4 aSize;')
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(position / max(min(vec3(aSize.w), aSize.xyz), vec3(1e-4)));')
      .replace('#include <begin_vertex>', 'vec3 soft = min(vec3(aSize.w), aSize.xyz);\nvec3 transformed = aSide * (aSize.xyz - soft) + position * soft;');
  };
  return material;
}

// Same number of blocks in every picture: spare ones wait, at zero size, inside a visible one
function pose(index, u) {
  const list = SHAPES[index](u);
  return Array.from({ length: COUNT }, (_, i) => list[i] ?? { ...list[i % list.length], s: [0, 0, 0], round: 0 });
}

export function createStage(canvas, reduced) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 60);
  scene.add(new THREE.HemisphereLight('#ffffff', '#d5d9de', 2.3));
  const sun = new THREE.DirectionalLight('#ffffff', 2.2);
  sun.position.set(-4, 9, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 26 });
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 5;
  scene.add(sun);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.11;
  floor.receiveShadow = true;
  scene.add(floor);

  const geometry = blockGeometry();
  const size = new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 4), 4);
  geometry.setAttribute('aSize', size);
  const mesh = new THREE.InstancedMesh(geometry, soften(new THREE.MeshStandardMaterial({ roughness: 0.55 })), COUNT);
  mesh.customDepthMaterial = soften(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const object = new THREE.Group();
  object.add(mesh);
  scene.add(object);

  const M = new THREE.Matrix4(), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
  const Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler(), C = new THREE.Color(), C2 = new THREE.Color();
  const mix = THREE.MathUtils.lerp;

  // p: 0 is the first section, 1 the second, 1.5 is halfway between the second and the third
  function draw(p) {
    const i = Math.min(SHAPES.length - 1, Math.floor(p)), j = Math.min(SHAPES.length - 1, i + 1), f = p - i;
    const from = pose(i, f), to = pose(j, f - 1);
    for (let n = 0; n < COUNT; n++) {
      const a = from[n], z = to[n];
      const t = smooth((f - 0.26 - (n * 7 % COUNT) / COUNT * 0.16) / 0.32), lift = Math.sin(Math.PI * t);
      P.set(mix(a.p[0], z.p[0], t), mix(a.p[1], z.p[1], t) + lift * 0.25, mix(a.p[2], z.p[2], t) + lift * ((n % 3) - 1) * 1.1);
      Q.setFromEuler(E.set(...a.r)).slerp(Q2.setFromEuler(E.set(...z.r)), t);
      mesh.setMatrixAt(n, M.compose(P, Q, ONE));
      size.setXYZW(n, mix(a.s[0], z.s[0], t) / 2, mix(a.s[1], z.s[1], t) / 2, mix(a.s[2], z.s[2], t) / 2, mix(a.round, z.round, t));
      mesh.setColorAt(n, C.set(a.c).lerp(C2.set(z.c), t));
    }
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = size.needsUpdate = true;
    // Each picture turns from one side to the other while its section goes by
    const turn = -0.42 + (f < 0.5 ? f : f - 1) * 0.9 * (1 - smooth((Math.abs(f - 0.5) < 0.24 ? 0.24 - Math.abs(f - 0.5) : 0) / 0.24));
    object.rotation.set(tilt.y * 0.12, turn + tilt.x * 0.22, 0);
    renderer.render(scene, camera);
  }

  let target = 0, now = null, last = 0, frame = 0;
  const aim = { x: 0, y: 0 }, tilt = { x: 0, y: 0 };
  function tick(time) {
    const k = reduced ? 1 : 1 - Math.exp(-Math.min(0.05, (time - last) / 1000 || 0.016) * 9);
    last = time;
    now = now === null ? target : now + (target - now) * k;
    tilt.x += (aim.x - tilt.x) * k;
    tilt.y += (aim.y - tilt.y) * k;
    const moving = Math.abs(target - now) + Math.abs(aim.x - tilt.x) + Math.abs(aim.y - tilt.y) > 0.0008;
    if (!moving) now = target;
    draw(now);
    frame = moving ? requestAnimationFrame(tick) : 0;
  }
  const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max(FIT.h / 2 / half, FIT.w / 2 / half / camera.aspect) + 1;
    camera.position.set(0, d * 0.2, d * 0.98);
    camera.lookAt(0, -0.15, 0);
    camera.updateProjectionMatrix();
    wake();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  if (!reduced && matchMedia('(hover: hover)').matches) {
    addEventListener('pointermove', (e) => {
      aim.x = e.clientX / innerWidth * 2 - 1;
      aim.y = e.clientY / innerHeight * 2 - 1;
      wake();
    }, { passive: true });
  }
  return { goTo(p) { target = reduced ? Math.round(p) : p; wake(); } };
}
