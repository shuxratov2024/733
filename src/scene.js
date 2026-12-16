import * as THREE from 'three';

// Ashima 3D simplex noise (MIT)
const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const coreVertex = /* glsl */ `
uniform float uTime;
uniform float uAmp;
uniform float uHover;
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;
${NOISE}
void main(){
  float n = snoise(position * 1.1 + vec3(uTime * 0.25));
  float n2 = snoise(position * 3.0 - vec3(uTime * 0.4)) * 0.25;
  float d = (n + n2) * (uAmp + uHover * 0.18);
  vNoise = n;
  vec3 pos = position + normal * d;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  vView = normalize(-mv.xyz);
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mv;
}`;

const coreFragment = /* glsl */ `
uniform float uTime;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
varying vec3 vNormal;
varying vec3 vView;
varying float vNoise;
void main(){
  float fres = pow(1.0 - max(dot(normalize(vNormal), normalize(vView)), 0.0), 2.4);
  float t = vNoise * 0.5 + 0.5;
  vec3 base = mix(uColorB, uColorC, t);
  vec3 col = mix(base * 0.35, uColorA, fres);
  // thin contour bands
  float bands = smoothstep(0.92, 1.0, abs(sin(vNoise * 18.0 + uTime * 0.6)));
  col += uColorA * bands * 0.25;
  gl_FragColor = vec4(col, 1.0);
}`;

export function initScene(canvas) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = () => window.innerWidth < 760;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile() ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setClearColor(0x05060a, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05060a, 0.045);

  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.set(0, 0, 9);

  const accent = new THREE.Color('#b6ff3b');
  const violet = new THREE.Color('#7c5cff');
  const cyan = new THREE.Color('#1ee3cf');

  // ---------- Core blob ----------
  const world = new THREE.Group();
  scene.add(world);

  const coreUniforms = {
    uTime: { value: 0 },
    uAmp: { value: 0.32 },
    uHover: { value: 0 },
    uColorA: { value: accent },
    uColorB: { value: violet },
    uColorC: { value: cyan },
  };
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.45, isMobile() ? 40 : 64),
    new THREE.ShaderMaterial({ vertexShader: coreVertex, fragmentShader: coreFragment, uniforms: coreUniforms })
  );
  world.add(core);

  // Wireframe shell
  const shell = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(2.35, 1)),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.09 })
  );
  world.add(shell);

  // Orbit rings
  const ringMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.55 });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(3.0, 0.008, 8, 220), ringMat);
  ring1.rotation.set(1.2, 0.2, 0);
  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(3.5, 0.005, 8, 220),
    new THREE.MeshBasicMaterial({ color: violet, transparent: true, opacity: 0.5 })
  );
  ring2.rotation.set(-0.9, 0.6, 0.4);
  world.add(ring1, ring2);

  // Satellites on the rings
  const satGeo = new THREE.OctahedronGeometry(0.09, 0);
  const sat1 = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: accent }));
  const sat2 = new THREE.Mesh(satGeo, new THREE.MeshBasicMaterial({ color: violet }));
  ring1.add(sat1);
  ring2.add(sat2);

  // Floating shards
  const shards = new THREE.Group();
  const shardMat = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.22 });
  const shardGeos = [new THREE.TetrahedronGeometry(0.22), new THREE.OctahedronGeometry(0.18), new THREE.BoxGeometry(0.22, 0.22, 0.22)];
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(shardGeos[i % 3], shardMat);
    const r = 5 + Math.random() * 9;
    const a = Math.random() * Math.PI * 2;
    m.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 14, Math.sin(a) * r - 4);
    m.userData = { spin: (Math.random() - 0.5) * 0.6, bob: Math.random() * Math.PI * 2 };
    shards.add(m);
  }
  scene.add(shards);

  // ---------- Particles ----------
  const COUNT = isMobile() ? 1800 : 4200;
  const pos = new Float32Array(COUNT * 3);
  const col = new Float32Array(COUNT * 3);
  const tmp = new THREE.Color();
  for (let i = 0; i < COUNT; i++) {
    const r = 6 + Math.pow(Math.random(), 0.6) * 30;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th) * 0.7;
    pos[i * 3 + 2] = r * Math.cos(ph) - 6;
    const pick = Math.random();
    tmp.copy(pick < 0.12 ? accent : pick < 0.22 ? violet : new THREE.Color(0xffffff));
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const particles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({
      size: 0.05, vertexColors: true, transparent: true, opacity: 0.85,
      depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
    })
  );
  scene.add(particles);

  // ---------- Interaction ----------
  const mouse = new THREE.Vector2(0, 0);
  const smoothMouse = new THREE.Vector2(0, 0);
  window.addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  }, { passive: true });

  const raycaster = new THREE.Raycaster();
  let hoverTarget = 0;
  const hitSphere = new THREE.Sphere(new THREE.Vector3(), 1.6);

  // Scroll keyframes: [x, y, scale, rotY] per section progress stop
  const desktopKeys = [
    { x: 2.6, y: 0.0, s: 1.0 },  // hero
    { x: -3.2, y: 0.2, s: 0.8 }, // about
    { x: 0.0, y: 0.0, s: 1.45 }, // stack (behind, big)
    { x: 3.4, y: -0.2, s: 0.75 },// projects
    { x: 3.3, y: -0.3, s: 0.85 }, // contact (form ortida)
  ];
  const mobileKeys = [
    { x: 0.0, y: 2.25, s: 0.5 },
    { x: 0.0, y: 0.0, s: 0.6 },
    { x: 0.0, y: 0.0, s: 0.9 },
    { x: 0.0, y: 0.0, s: 0.55 },
    { x: 0.0, y: -1.2, s: 0.5 },
  ];
  let scrollP = 0;
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    scrollP = max > 0 ? window.scrollY / max : 0;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const target = { x: 0, y: 0, s: 1 };
  const current = { x: desktopKeys[0].x, y: 0, s: 1 };
  function sample(p) {
    let keys = desktopKeys;
    if (isMobile()) {
      // shorter phones: shrink and lift the object so it stays above the hero text
      const h = Math.min(1, window.innerHeight / 844);
      keys = mobileKeys.slice();
      keys[0] = { x: 0, y: 2.25 + (1 - h) * 1.5, s: 0.5 * h * h };
    }
    const f = p * (keys.length - 1);
    const i = Math.min(Math.floor(f), keys.length - 2);
    let t = f - i;
    t = t * t * (3 - 2 * t);
    const a = keys[i], b = keys[i + 1];
    target.x = a.x + (b.x - a.x) * t;
    target.y = a.y + (b.y - a.y) * t;
    target.s = a.s + (b.s - a.s) * t;
  }
  if (isMobile()) { current.x = 0; current.y = mobileKeys[0].y; current.s = mobileKeys[0].s; }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile() ? 1.5 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Pause when tab hidden
  let running = true;
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) loop(); });

  const clock = new THREE.Clock();
  const speed = reduceMotion ? 0.2 : 1;

  function loop() {
    if (!running) return;
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime * speed;

    coreUniforms.uTime.value = t;

    // hover on core
    raycaster.setFromCamera(mouse, camera);
    hitSphere.center.copy(world.position);
    hitSphere.radius = 1.6 * current.s;
    hoverTarget = raycaster.ray.intersectsSphere(hitSphere) ? 1 : 0;
    coreUniforms.uHover.value += (hoverTarget - coreUniforms.uHover.value) * 0.06;

    // scroll-driven placement
    sample(scrollP);
    const k = 1 - Math.pow(0.001, dt);
    current.x += (target.x - current.x) * k;
    current.y += (target.y - current.y) * k;
    current.s += (target.s - current.s) * k;
    world.position.set(current.x, current.y, 0);
    world.scale.setScalar(current.s);

    core.rotation.y = t * 0.15 + scrollP * Math.PI * 2;
    core.rotation.x = t * 0.08;
    shell.rotation.y = -t * 0.1 - scrollP * Math.PI;
    shell.rotation.z = t * 0.05;
    ring1.rotation.z = t * 0.3;
    ring2.rotation.z = -t * 0.22;
    sat1.position.set(Math.cos(t * 0.9) * 3.0, Math.sin(t * 0.9) * 3.0, 0);
    sat2.position.set(Math.cos(-t * 0.6 + 2) * 3.5, Math.sin(-t * 0.6 + 2) * 3.5, 0);

    particles.rotation.y = t * 0.012 + scrollP * 0.8;
    particles.position.y = scrollP * 4;
    shards.children.forEach((m) => {
      m.rotation.x += m.userData.spin * dt;
      m.rotation.y += m.userData.spin * dt * 0.7;
      m.position.y += Math.sin(t + m.userData.bob) * 0.0015;
    });
    shards.position.y = scrollP * 6;

    // camera parallax
    smoothMouse.lerp(mouse, 0.04);
    camera.position.x = smoothMouse.x * 0.6;
    camera.position.y = smoothMouse.y * 0.4;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  }
  loop();
}
