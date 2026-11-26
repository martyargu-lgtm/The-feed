// SCENA 5 – il negozio di abbigliamento (Fig. 1–2): estetica minimal e luminosa, stile Clean Girl.
// Specchio ad arco al centro con la panca rosa, due stender con i capi, mensole con scarpe, borse e capi piegati,
// lampade a sospensione, pouf, cassa vicino all'ingresso.
import { Node, mesh, mat, rbox, plane, cylinder, sphere, disc, tube, lathe, Geometry } from './m3d.js';
import { RACK_ITEMS, decollete, borsaBeige, borsaGrigia, inflate } from './shopItems.js';

export const SHOP = {
  W: 4.0, D: 3.2, H: 3.0,
  mirror: [0, 0, -3.15],
  rackL: [-2.15, 0, -1.0], rackR: [2.15, 0, -1.0],
  counter: [3.15, 0, 1.25],
  spots: {
    spawn: [-0.2, 0, 2.3],
    commessa: [0, 0, -1.85], giorgia: [1.55, 0, -0.35],
    // Fig. 2: le tre ragazze davanti allo specchio
    meMirror: [-0.62, 0, -1.5], giorgiaMirror: [0.66, 0, -1.5],
    // alla cassa: la commessa dietro al banco, le due amiche davanti
    commessaCassa: [3.72, 0, 1.2], meCassa: [2.38, 0, 0.6], giorgiaCassa: [2.38, 0, 1.8],
  },
};
const box = (w, h, d, col, r = 0.1, o = {}) => mesh(rbox(w, h, d, r), mat(col, o));
const quadXY = (w, h) => new Geometry([-w / 2, -h / 2, 0, w / 2, -h / 2, 0, -w / 2, h / 2, 0, w / 2, h / 2, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], null, [0, 1, 2, 2, 1, 3]);

// capi piegati impilati (mensole)
function folded(cols, w = 0.32, d = 0.26) {
  const g = new Node(); let y = 0;
  cols.forEach((c, i) => { const h = 0.045; g.add(box(w - i * 0.01, h, d, c, 0.45, { rough: 0.9 }).at(i % 2 ? 0.006 : -0.004, y + h / 2, 0)); y += h * 0.92; });
  return g;
}
// scarpe col tacco rosa nude (mensola destra, Fig. 1)
function pinkHeels() { const p = decollete(); p.children.forEach(s => s.children.forEach(m => { if (m.mesh) m.mesh.mat = mat('#d9a493', { rough: 0.6, spec: 0.12, shin: 30 }); })); return p; }
function bagTaupe() { const b = borsaBeige(); b.children.forEach(m => { if (m.mesh && m.mesh.mat.hex === '#b1836a') m.mesh.mat = mat('#c7a58c', { rough: 0.6, spec: 0.12, shin: 30 }); }); return b; }
function bagCream() { const b = borsaBeige(); b.children.forEach(m => { if (m.mesh && m.mesh.mat.hex === '#b1836a') m.mesh.mat = mat('#e3cfbc', { rough: 0.6, spec: 0.12, shin: 30 }); if (m.mesh && m.mesh.mat.hex === '#9a6f57') m.mesh.mat = mat('#d4bba5', { rough: 0.6, spec: 0.12, shin: 30 }); }); return b; }

// stender con quattro capi appesi
function rack(ids) {
  const g = new Node(), metal = mat('#4c4646', { rough: 0.4, spec: 0.3, shin: 50 }), W = 2.25, Hb = 1.78;
  for (const s of [-1, 1]) {
    g.add(mesh(cylinder(0.016, 0.016, Hb, 10), metal).at(s * W / 2, 0, 0));
    g.add(mesh(cylinder(0.014, 0.014, 0.5, 8), metal).at(s * W / 2, 0.03, 0).rot(Math.PI / 2, 0, 0).at(s * W / 2, 0.03, -0.25));
  }
  g.add(mesh(cylinder(0.016, 0.016, W + 0.06, 10), metal).at(-W / 2 - 0.03, Hb, 0).rot(0, 0, -Math.PI / 2));
  g.add(mesh(cylinder(0.012, 0.012, W, 8), metal).at(-W / 2, 0.12, 0).rot(0, 0, -Math.PI / 2));
  g.hangers = [];
  ids.forEach((id, i) => {
    const x = (i - 1.5) * 0.5, n = new Node(); n.position = [x, Hb - 0.135, 0];
    const gar = RACK_ITEMS[id](); n.add(gar); g.add(n); g.hangers.push(n);
  });
  return g;
}
// lampada a sospensione (cono rosato con la lampadina)
function pendant(len) {
  const g = new Node();
  g.add(mesh(cylinder(0.006, 0.006, len, 6), mat('#8a7a72')).at(0, -len, 0));
  g.add(mesh(lathe([[0.2, 0], [0.19, 0.04], [0.12, 0.16], [0.05, 0.2], [0.03, 0.24], [0, 0.245]], 32), mat('#e3b6a2', { rough: 0.6 })).at(0, -len - 0.24, 0));
  g.add(mesh(sphere(16, 10), mat('#fff6e8', { unlit: true }), false).at(0, -len - 0.24, 0).sc(0.075, 0.045, 0.075));
  g.add(mesh(cylinder(0.03, 0.03, 0.05, 12), mat('#c79a86')).at(0, -len - 0.02, 0));
  return g;
}
// specchio ad arco con la cornice in legno chiaro e i riflessi a strisce (Fig. 1)
function archMirror() {
  const g = new Node(), w = 1.1, h = 2.05, r = w / 2, base = 0.35;
  const arch = (W2, H2, R2, n = 24) => { const p = [[-W2 / 2, 0, 1], [W2 / 2, 0, 1]]; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI; p.push([Math.cos(a) * R2, H2 - R2 + Math.sin(a) * R2]); } return p; };
  // cornice: tubo lungo l'arco
  const pts = [[-r, 0, 0]]; for (let i = 0; i <= 24; i++) { const a = Math.PI - i / 24 * Math.PI; pts.push([Math.cos(a) * r, h - r + Math.sin(a) * r, 0]); } pts.push([r, 0, 0]);
  const fr = new Node(); fr.position = [0, base, 0];
  fr.add(mesh(tube(pts, 0.055, 12, 140), mat('#dba873', { rough: 0.55 })));
  fr.add(mesh(cylinder(0.055, 0.055, w + 0.11, 12), mat('#dba873', { rough: 0.55 })).at(-r - 0.055, 0, 0).rot(0, 0, -Math.PI / 2));
  fr.add(mesh(inflate(arch(w, h, r), 0.02, 0.008, { smooth: 0 }), mat('#d8ecea', { rough: 0.15, spec: 0.6, shin: 90 })).at(0, 0, -0.01));
  for (const [x, wd] of [[-0.18, 0.2], [0.18, 0.09]]) fr.add(mesh(quadXY(wd, 1.2), mat('#ffffff', { opacity: 0.6, unlit: true }), false).at(x, 1.0, 0.004).rot(0, 0, -0.75));
  g.add(fr);
  return g;
}
// banco della cassa: mobile chiaro con il piano in legno, registratore, vasetto, sacchetti
function counter() {
  const g = new Node();
  g.add(box(0.72, 0.98, 1.85, '#f6efe9', 0.05).at(0, 0.49, 0));
  g.add(box(0.8, 0.05, 1.95, '#dba873', 0.15).at(0, 1.005, 0));
  for (const z of [-0.6, 0, 0.6]) g.add(box(0.02, 0.8, 0.54, '#efe4da', 0.2).at(-0.365, 0.49, z));
  // registratore di cassa
  g.add(box(0.3, 0.1, 0.32, '#f2f0ee', 0.25).at(0.05, 1.08, -0.45));
  g.add(box(0.03, 0.2, 0.26, '#3a3636', 0.3).at(0.12, 1.22, -0.45).rot(0, 0, 0.35));
  g.add(mesh(quadXY(0.22, 0.15), mat('#cfe3ec', { unlit: true }), false).at(0.1, 1.22, -0.45).rot(0, -Math.PI / 2, 0.35));
  // vasetto con rametti e pila di sacchetti
  g.add(mesh(cylinder(0.06, 0.05, 0.16, 16), mat('#ffffff')).at(0.12, 1.03, 0.65));
  for (let i = 0; i < 5; i++) g.add(mesh(tube([[0.12, 1.15, 0.65], [0.12 + Math.cos(i * 1.3) * 0.05, 1.32, 0.65 + Math.sin(i * 1.3) * 0.05], [0.12 + Math.cos(i * 1.3) * 0.09, 1.45 + (i % 2) * 0.05, 0.65 + Math.sin(i * 1.3) * 0.08]], 0.004, 5), mat('#a99b7c')));
  for (let i = 0; i < 4; i++) g.add(box(0.36, 0.008, 0.46, '#efe1cf', 0.4).at(0.08, 1.04 + i * 0.009, 0.1));
  return g;
}
// sacchetto di carta del negozio (consegnato alla cassa)
export function shopBag() {
  const g = new Node();
  g.add(box(0.3, 0.34, 0.14, '#f2e5d6', 0.12, { rough: 0.9 }).at(0, 0.17, 0));
  g.add(box(0.31, 0.04, 0.145, '#e8b4b8', 0.3).at(0, 0.3, 0));
  for (const s of [-1, 1]) g.add(mesh(tube([[s * 0.07, 0.33, 0.04], [s * 0.06, 0.43, 0.04], [s * 0.02, 0.46, 0.04]], 0.006, 6), mat('#c79a86')));
  g.add(mesh(tube([[-0.07, 0.33, 0.04], [-0.06, 0.43, 0.04], [0, 0.46, 0.04], [0.06, 0.43, 0.04], [0.07, 0.33, 0.04]], 0.006, 6), mat('#c79a86')));
  return g;
}
function plant(h = 1.0) {
  const g = new Node();
  g.add(mesh(cylinder(0.2, 0.16, 0.38, 20), mat('#efe6dc')));
  for (let i = 0; i < 10; i++) g.add(mesh(sphere(12, 10), mat(i % 2 ? '#8db08a' : '#a3c49b')).at(Math.cos(i * 0.7) * 0.16, 0.6 + (i % 4) * h * 0.18, Math.sin(i * 0.7) * 0.16).sc(0.09, 0.24, 0.09).rot(0, 0, Math.cos(i) * 0.5));
  return g;
}

export function buildShop() {
  const root = new Node(), { W, D, H } = SHOP;
  const colliders = [];
  const solid = (x, z, w, d) => colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  const put = (n, x, y, z) => { n.at(x, y, z); root.add(n); return n; };

  // pavimento in legno color pesca a doghe (Fig. 1), pareti beige rosato
  put(mesh(plane(W * 2, D * 2), mat('#f6cb98'), false), 0, 0, 0);
  for (let j = -10; j <= 10; j++) put(mesh(plane(W * 2, 0.012), mat('#e7ad78'), false), 0, 0.002, j * 0.3);
  for (let j = -10; j <= 10; j++) for (let i = -3; i <= 3; i++) put(mesh(plane(0.01, 0.3), mat('#ebb683'), false), i * 1.3 + (j % 2) * 0.65, 0.0021, j * 0.3 + 0.15);
  const wall = mat('#e8ddd6');
  put(mesh(rbox(W * 2 + 0.2, H, 0.12, 0.08), wall, false), 0, H / 2, -D - 0.06);
  put(mesh(rbox(W * 2 + 0.2, H, 0.12, 0.08), wall, false), 0, H / 2, D + 0.06);
  put(mesh(rbox(0.12, H, D * 2 + 0.2, 0.08), wall, false), -W - 0.06, H / 2, 0);
  put(mesh(rbox(0.12, H, D * 2 + 0.2, 0.08), wall, false), W + 0.06, H / 2, 0);
  const sk = mat('#f8f2ee');
  put(mesh(rbox(W * 2, 0.1, 0.03, 0.2), sk, false), 0, 0.05, -D + 0.015); put(mesh(rbox(W * 2, 0.1, 0.03, 0.2), sk, false), 0, 0.05, D - 0.015);
  put(mesh(rbox(0.03, 0.1, D * 2, 0.2), sk, false), -W + 0.015, 0.05, 0); put(mesh(rbox(0.03, 0.1, D * 2, 0.2), sk, false), W - 0.015, 0.05, 0);

  // specchio ad arco e panca rosa (centro della parete di fondo)
  put(archMirror(), 0, 0, -D + 0.07);
  const bench = put(new Node(), 0, 0, -D + 0.62);
  bench.add(box(1.7, 0.13, 0.46, '#d3a092', 0.35).at(0, 0.44, 0));
  bench.add(box(1.66, 0.05, 0.42, '#c38f81', 0.3).at(0, 0.38, 0));
  for (const sx of [-1, 1]) bench.add(mesh(tube([[sx * 0.62, 0.38, 0], [sx * 0.68, 0.0, 0.02]], 0.03, 8), mat('#dba46c')));
  solid(0, -D + 0.62, 1.8, 0.56);

  // lampade a sospensione
  put(pendant(0.55), -0.95, H, -1.1); put(pendant(0.55), 0.95, H, -1.1);
  put(pendant(0.4), -2.4, H, 1.4); put(pendant(0.4), 2.0, H, 1.6);

  // mensole in legno con scarpe, borse e capi piegati (sinistra e destra della parete di fondo)
  const shelfL = put(new Node(), -2.75, 0, -D + 0.2), shelfR = put(new Node(), 2.75, 0, -D + 0.2);
  const board = (n, y, w) => n.add(box(w, 0.045, 0.34, '#dba878', 0.2).at(0, y, 0.02));
  board(shelfL, 1.95, 2.3); board(shelfL, 1.45, 2.2); board(shelfR, 1.8, 2.2); board(shelfR, 1.32, 2.2);
  const onShelf = (n, obj, x, y, s = 1, ry = 0) => { obj.position = [x, y, 0.04]; obj.scale = [s, s, s]; obj.rotation = [0, ry, 0]; n.add(obj); return obj; };
  onShelf(shelfL, decollete(), -0.75, 1.975, 1.05, 0.1);
  onShelf(shelfL, bagCream(), -0.05, 1.975, 1.0);
  onShelf(shelfL, bagTaupe(), 0.55, 1.975, 1.05);
  onShelf(shelfL, folded(['#f8f4ef', '#f8f4ef', '#efe3d8']), -0.65, 1.475);
  onShelf(shelfL, folded(['#e8cdbf', '#f1ddd1', '#ecd6c9']), 0.05, 1.475);
  onShelf(shelfL, folded(['#d9aa9b', '#e6bcae']), 0.6, 1.475);
  onShelf(shelfR, folded(['#e6c5b8', '#ecd9cf']), -0.6, 1.825);
  onShelf(shelfR, folded(['#f2e2d6', '#d9b9a8']), -0.15, 1.825, 0.8);
  onShelf(shelfR, borsaBeige(), 0.6, 1.825, 1.05);
  onShelf(shelfR, borsaGrigia(), -0.5, 1.345, 1.05);
  onShelf(shelfR, folded(['#f8f4ef', '#efe5dc']), 0.15, 1.345, 0.9);
  onShelf(shelfR, pinkHeels(), 0.72, 1.345, 1.0, -0.15);

  // stender con i capi (Fig. 1): a sinistra pantaloni scuri, abito cipria, blusa bianca, pantaloni cammello;
  // a destra camicia bianca, abito beige, t-shirt rosa, abito marrone
  const rL = put(rack(['grigi', 'abitoCipria', 'blusa', 'cammello']), ...SHOP.rackL);
  const rR = put(rack(['camicia', 'abitoBeige', 'teeRosa', 'abitoMarrone']), ...SHOP.rackR);
  solid(SHOP.rackL[0], SHOP.rackL[2], 2.35, 0.55); solid(SHOP.rackR[0], SHOP.rackR[2], 2.35, 0.55);

  // pouf, piante, porta d'ingresso e vetrina
  put(mesh(cylinder(0.36, 0.38, 0.42, 32), mat('#cbb6a8', { rough: 0.9 })), -3.2, 0, 0.9); solid(-3.2, 0.9, 0.78, 0.78);
  put(mesh(disc(0.36, 32), mat('#d6c3b6'), false), -3.2, 0.425, 0.9);
  put(plant(), -3.55, 0, 2.75); solid(-3.55, 2.75, 0.45, 0.45);
  put(plant(1.2), 3.55, 0, -0.35); solid(3.55, -0.35, 0.45, 0.45);
  const door = put(new Node(), -1.6, 0, D - 0.03);
  door.add(box(1.2, 2.3, 0.06, '#f4ece6', 0.08).at(0, 1.15, 0));
  door.add(mesh(rbox(1.0, 1.9, 0.02, 0.1), mat('#d7e9ee', { rough: 0.15, spec: 0.5, shin: 80 })).at(0, 1.2, -0.035));
  door.add(box(0.03, 0.4, 0.04, '#c9a77d', 0.3).at(0.42, 1.1, -0.06));
  const shopWin = put(new Node(), 1.4, 1.55, D - 0.03);
  shopWin.add(box(2.4, 1.6, 0.06, '#f4ece6', 0.08));
  shopWin.add(mesh(rbox(2.24, 1.44, 0.02, 0.05), mat('#d7e9ee', { rough: 0.15, spec: 0.5, shin: 80 })).at(0, 0, -0.035));
  // insegna sopra lo specchio: piccole lettere in rilievo
  put(box(1.3, 0.05, 0.02, '#dba873', 0.3), 0, 2.72, -D + 0.04);

  // cassa
  const ctr = put(counter(), ...SHOP.counter);
  solid(SHOP.counter[0], SHOP.counter[2], 0.85, 2.0);

  return {
    root, colliders,
    interactables: [],
    bounds: { minX: -W + 0.25, maxX: W - 0.25, minZ: -D + 0.25, maxZ: D - 0.25 },
    camBounds: { minX: -W + 0.15, maxX: W - 0.15, minZ: -D + 0.15, maxZ: D - 0.15, maxY: H - 0.1 },
    spawn: SHOP.spots.spawn, spawnYaw: Math.PI,
    racks: { rackL: rL, rackR: rR }, shelves: { shelfL, shelfR }, counterNode: ctr,
    shadowBox: { center: [0, 1, -0.3], size: 5.0 },
    clear: '#f3e9e3',
    camDist: 2.1, pitchMax: 0.2, camY: 1.36,   // inquadratura in esplorazione: dal busto in su, senza i piedi
  };
}

// ---------- SHOPPING ONLINE: divano del salotto (la protagonista ci si siede con il telefono) ----------
export const SOFA = { pos: [1.25, 0, 1.15], seat: 0.46, me: [0.88, 0, 1.12] };
export function addSofa(level) {
  const root = level.root, g = new Node().at(...SOFA.pos); root.add(g);
  const fab = mat('#e9dccb', { rough: 0.95 }), cush = mat('#f2e8dc', { rough: 0.95 });
  g.add(mesh(rbox(2.05, 0.26, 0.88, 0.25), fab).at(0, 0.2, 0));
  for (const sx of [-1, 1]) g.add(mesh(rbox(0.96, 0.15, 0.74, 0.45), cush).at(sx * 0.48, 0.39, -0.04));
  g.add(mesh(rbox(2.05, 0.52, 0.24, 0.35), fab).at(0, 0.58, 0.34));
  for (const sx of [-1, 1]) {
    g.add(mesh(rbox(0.9, 0.36, 0.16, 0.5), cush).at(sx * 0.48, 0.66, 0.2).rot(-0.15, 0, 0));
    g.add(mesh(rbox(0.2, 0.58, 0.88, 0.4), fab).at(sx * 1.02, 0.3, 0));
    g.add(mesh(cylinder(0.025, 0.02, 0.08, 10), mat('#b99674')).at(sx * 0.9, 0, -0.32));
    g.add(mesh(cylinder(0.025, 0.02, 0.08, 10), mat('#b99674')).at(sx * 0.9, 0, 0.32));
  }
  g.add(mesh(rbox(0.42, 0.34, 0.12, 0.6), mat('#e7b8a8', { rough: 0.95 })).at(0.62, 0.62, 0.12).rot(-0.2, -0.2, 0.1));   // cuscino rosa
  level.colliders.push({ minX: SOFA.pos[0] - 1.12, maxX: SOFA.pos[0] + 1.12, minZ: SOFA.pos[2] - 0.45, maxZ: SOFA.pos[2] + 0.45 });
  // tappeto chiaro e tavolino rotondo accanto al divano, con una lampada
  root.add(mesh(disc(1.0, 48), mat('#efe2d4'), false).at(SOFA.pos[0], 0.004, SOFA.pos[2] - 0.9).sc(1.3, 1, 0.8));
  const st = new Node().at(SOFA.pos[0] + 1.45, 0, SOFA.pos[2]); root.add(st);
  st.add(mesh(cylinder(0.24, 0.24, 0.03, 32), mat('#d9b48a')).at(0, 0.5, 0));
  st.add(mesh(cylinder(0.025, 0.04, 0.5, 12), mat('#b99674')));
  st.add(mesh(cylinder(0.06, 0.08, 0.16, 16), mat('#ffffff')).at(0, 0.53, 0));
  st.add(mesh(cylinder(0.1, 0.16, 0.18, 24, false), mat('#fff1e2', { double: true })).at(0, 0.72, 0));
  return g;
}
