// Every picture is built from the same soft blocks. A shape is a function of
// u: how far the page is scrolled past the middle of its section (about -0.6 … 0.6).
// Block: c colour, p position, s size, o { round, r: [x, y, z] rotation }
// Forest green and white, plus a deep shade for small parts and a pale one for thin lines
const G = '#1f6b3a', K = '#123d24', L = '#cddad2', P = '#8fc3a2';
const b = (c, p, s, o = {}) => ({ c, p, s, round: o.round ?? 0.3, r: o.r ?? [0, 0, 0] });
const down = (d, list) => list.map((k) => ({ ...k, p: [k.p[0], k.p[1] - d, k.p[2]] })); // stand on the floor
const clamp = (v) => Math.min(1, Math.max(0, v));

const three = (x) => [
  b(G, [x - 0.1, 1.35, 0], [1.6, 0.62, 0.8]),
  b(G, [x + 0.05, 0, 0], [1.2, 0.62, 0.8]),
  b(G, [x - 0.1, -1.35, 0], [1.6, 0.62, 0.8]),
  b(G, [x + 0.5, 0.6, 0], [0.62, 2.1, 0.8]),
  b(G, [x + 0.5, -0.6, 0], [0.62, 2.1, 0.8]),
];

function home() {
  return [
    b(G, [-2.1, 1.35, 0], [1.7, 0.62, 0.8]),
    b(G, [-1.95, 0, 0], [0.62, 3.3, 0.8], { r: [0, 0, -0.27] }),
    ...three(0.1), ...three(2.15),
  ];
}

function taxi() {
  const wheels = [[-1.6, 1], [1.6, 1], [-1.6, -1], [1.6, -1]];
  return [
    b(G, [0, -0.35, 0], [5.4, 1.1, 2.3], { round: 0.42 }),
    b(G, [-0.25, 0.65, 0], [3, 1.4, 1.95], { round: 0.42 }),
    ...wheels.map(([x, z]) => b(K, [x, -0.95, z], [1.2, 1.2, 0.5], { round: 0.6 })),
    ...wheels.map(([x, z]) => b(L, [x, -0.95, z * 1.12], [0.5, 0.5, 0.4], { round: 0.25 })),
    b(L, [-0.93, 0.72, 0], [1.05, 0.7, 2.03], { round: 0.16 }),
    b(L, [0.4, 0.72, 0], [1.05, 0.7, 2.03], { round: 0.16 }),
    b(L, [1.2, 0.72, 0], [0.16, 0.7, 1.5], { round: 0.16 }),
    b(L, [-0.25, 1.52, 0], [0.95, 0.42, 0.6], { round: 0.14 }),
    b(L, [2.66, -0.25, 0.75], [0.16, 0.32, 0.46], { round: 0.14 }),
    b(L, [2.66, -0.25, -0.75], [0.16, 0.32, 0.46], { round: 0.14 }),
  ];
}

// Two people pass each other a book
function swap(u) {
  const k = clamp(0.5 + u * 1.5), a = Math.PI * k;
  const x = -Math.cos(a) * 1.05, h = Math.sin(a);
  const book = (c, px, py, pz) => [
    b(c, [px, py, pz], [0.95, 1.15, 0.36], { round: 0.1, r: [0, 0.35, 0] }),
    b(L, [px + 0.05, py, pz], [0.95, 1, 0.22], { round: 0.04, r: [0, 0.35, 0] }),
  ];
  return [
    b(G, [-2.3, 1.15, 0], [1.25, 1.25, 1.25], { round: 0.63 }),
    b(G, [-2.3, -0.75, 0], [1.75, 2.2, 1.2], { round: 0.8 }),
    b(L, [2.3, 1.15, 0], [1.25, 1.25, 1.25], { round: 0.63 }),
    b(L, [2.3, -0.75, 0], [1.75, 2.2, 1.2], { round: 0.8 }),
    ...book(G, x, 0.2 + h * 0.85, 0.5),
    ...book(K, -x, -0.2 - h * 0.85, 0.5),
  ];
}

// A document between camera corners, a bar reads it from top to bottom
function scan(u) {
  const corners = [[-1, 1], [1, 1], [-1, -1], [1, -1]].flatMap(([x, y]) => [
    b(K, [x * 2.55, y * 2, 0], [0.95, 0.2, 0.2], { round: 0.1 }),
    b(K, [x * 2.93, y * 1.62, 0], [0.2, 0.95, 0.2], { round: 0.1 }),
  ]);
  return [
    b(L, [0, 0, 0], [4.7, 3.1, 0.3], { round: 0.22 }),
    b(G, [-1.3, 0.15, 0.2], [1.4, 1.8, 0.2], { round: 0.14 }),
    b(L, [-1.3, 0.45, 0.35], [0.62, 0.62, 0.3], { round: 0.31 }),
    b(L, [-1.3, -0.4, 0.35], [1.05, 0.62, 0.24], { round: 0.28 }),
    b(K, [0.95, 0.85, 0.2], [2, 0.24, 0.14], { round: 0.12 }),
    b(K, [0.7, 0.3, 0.2], [1.5, 0.24, 0.14], { round: 0.12 }),
    b(K, [0.95, -0.25, 0.2], [2, 0.24, 0.14], { round: 0.12 }),
    ...corners,
    b(G, [0, 1.45 - clamp(0.5 + u * 1.5) * 2.9, 0.62], [5.3, 0.12, 0.12], { round: 0.06 }),
  ];
}

// A laptop whose lines get written while you scroll
function laptop(u) {
  const k = clamp(0.75 + u * 1.5), tilt = -0.2;
  const line = (c, x, y, w, i) => {
    const now = 0.12 + (w - 0.12) * clamp(k * 5 - i);
    return b(c, [x + now / 2, y, -1.12 + (y - 0.2) * tilt], [now, 0.2, 0.12], { round: 0.1, r: [tilt, 0, 0] });
  };
  return [
    b(L, [0, -1.4, 0.35], [4.9, 0.26, 3], { round: 0.13 }),
    b(K, [0, 0.2, -1.3], [4.9, 3.1, 0.24], { round: 0.2, r: [tilt, 0, 0] }),
    b(K, [0, -1.27, 0], [4.2, 0.08, 1.3], { round: 0.04 }),
    b(K, [0, -1.27, 1.25], [1.4, 0.06, 0.8], { round: 0.03 }),
    line(P, -1.9, 1.15, 1.6, 0), line(L, -1.5, 0.7, 2.6, 1), line(L, -1.5, 0.25, 1.9, 2),
    line(P, -1.5, -0.2, 2.3, 3), line(L, -1.9, -0.65, 0.9, 4),
  ];
}

function chat(u) {
  const dot = (x, i) => b(L, [x, 0.3 + Math.sin((u * 2.2 + 0.5) * Math.PI * 2 - i * 0.9) * 0.2, 0.55], [0.62, 0.62, 0.5], { round: 0.31 });
  return [
    b(G, [0, 0.3, 0], [5.2, 3, 0.95], { round: 0.47 }),
    b(G, [-1.5, -1.25, 0], [1.15, 1.15, 0.7], { round: 0.2, r: [0, 0, 0.6] }),
    dot(-1.3, 0), dot(0, 1), dot(1.3, 2),
  ];
}

export const SHAPES = [
  () => down(0.2, home()), () => down(0.55, taxi()), (u) => down(0.25, swap(u)),
  scan, (u) => down(0.5, laptop(u)), chat,
];
export const COUNT = 18;
