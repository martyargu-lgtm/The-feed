// SCENA 3 – ambienti 3D: soggiorno con tappetino e TV (Fig. 1–2), parco con il sentiero a ostacoli (Fig. 3–4).
import { Node, Mesh, mesh, mat, rbox, plane, cylinder, sphere, disc, tube, catmull, Geometry, M4 } from './m3d.js';

// ---------- geometrie unite: tanti oggetti fissi dello stesso colore diventano un solo disegno ----------
class Merger {
  constructor() { this.b = new Map(); }
  add(geo, color, m, o = {}) {
    const key = color + JSON.stringify(o);
    if (!this.b.has(key)) this.b.set(key, { color, o, pos: [], nrm: [], idx: [] });
    const B = this.b.get(key), base = B.pos.length / 3, N = M4.normalMat(m);
    for (let i = 0; i < geo.pos.length; i += 3) {
      const p = M4.apply(m, [geo.pos[i], geo.pos[i + 1], geo.pos[i + 2]]), x = geo.nrm[i], y = geo.nrm[i + 1], z = geo.nrm[i + 2];
      const n = [N[0] * x + N[3] * y + N[6] * z, N[1] * x + N[4] * y + N[7] * z, N[2] * x + N[5] * y + N[8] * z], l = Math.hypot(...n) || 1;
      B.pos.push(p[0], p[1], p[2]); B.nrm.push(n[0] / l, n[1] / l, n[2] / l);
    }
    for (const k of geo.idx) B.idx.push(base + k);
  }
  // m da posizione, rotazione e scala
  put(geo, color, p, r = [0, 0, 0], s = [1, 1, 1], o = {}) { this.add(geo, color, M4.compose(p, r, typeof s === 'number' ? [s, s, s] : s), o); }
  build(root, cast = true) {
    for (const B of this.b.values()) { const g = new Geometry(B.pos, B.nrm, null, B.idx); root.add(mesh(g, mat(B.color, B.o), cast && !B.o.noShadow)); }
    this.b.clear();
  }
}

function wallQuad(w, h) { return new Geometry([-w / 2, -h / 2, 0, w / 2, -h / 2, 0, -w / 2, h / 2, 0, w / 2, h / 2, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], null, [0, 1, 2, 2, 1, 3]); }
const SPH = sphere(14, 10), SPH_HI = sphere(22, 16), CYL = cylinder(1, 1, 1, 14), BOX = rbox(1, 1, 1, 0.2, 8);

// ======================================================================
// SOGGIORNO (Fig. 1): parete color crema, parquet, tappetino viola, scaffale con palla, rullo e manubri, piante, TV
// ======================================================================
export const LIVING = { mat: [0.1, 0, -0.55], tv: [1.25, 1.9, -2.93], tvW: 1.5, tvH: 0.95 };
export function buildLivingRoom() {
  const root = new Node(), M = new Merger();
  const W = 3.4, D = 3.0, H = 2.8;
  const colliders = [];
  const solid = (x, z, w, d) => colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  // pavimento in parquet arancio con le linee delle doghe (in profondità, come nell'illustrazione)
  root.add(mesh(plane(W * 2, D * 2), mat('#f2bf80', { rough: 0.85 }), false));
  for (let j = -9; j <= 9; j++) M.put(plane(W * 2, 0.018), '#d9a872', [0, 0.002, j * 0.33]);
  // pareti: fondo crema, parete sinistra un po' più scura (come la luce della Fig. 1)
  // pareti piatte (rettangoli): niente cuciture di luce sulla superficie
  root.add(mesh(wallQuad(W * 2, H), mat('#faecdc'), false).at(0, H / 2, -D));
  root.add(mesh(wallQuad(W * 2, H), mat('#fff4e8'), false).at(0, H / 2, D).rot(0, Math.PI, 0));
  root.add(mesh(wallQuad(W * 2, D * 2), mat('#fbefe3', { unlit: true }), false).at(0, H, 0).rot(Math.PI / 2, 0, 0));   // soffitto (si vede nelle foto)
  root.add(mesh(wallQuad(D * 2, H), mat('#f4e2cf'), false).at(-W, H / 2, 0).rot(0, Math.PI / 2, 0));
  root.add(mesh(wallQuad(D * 2, H), mat('#f8e8d8'), false).at(W, H / 2, 0).rot(0, -Math.PI / 2, 0));
  M.put(BOX, '#f0dcc6', [0, 0.05, -D + 0.012], [0, 0, 0], [W * 2, 0.1, 0.025]);
  M.put(BOX, '#f0dcc6', [-W + 0.012, 0.05, 0], [0, 0, 0], [0.025, 0.1, D * 2]);
  // tappetino da pilates viola (al centro)
  const mt = LIVING.mat;
  root.add(mesh(rbox(1.9, 0.016, 0.72, 0.15), mat('#a898c2', { rough: 0.9 }), false).at(mt[0], 0.006, mt[2]));
  root.add(mesh(plane(1.84, 0.66), mat('#a898c2', { rough: 0.9 }), false).at(mt[0], 0.0145, mt[2]));   // superficie piatta (senza cuciture di luce)
  // scaffale in legno con palla, rullo e manubri (a sinistra)
  const sx = -1.75, sz = -2.62, wood = '#b99674';
  for (const [dx, dz] of [[-0.62, -0.17], [0.62, -0.17], [-0.62, 0.17], [0.62, 0.17]]) M.put(CYL, wood, [sx + dx, 0, sz + dz], [0, 0, 0], [0.025, 1.05, 0.025]);
  for (const y of [0.1, 0.5, 0.98]) M.put(BOX, wood, [sx, y, sz], [0, 0, 0], [1.32, 0.04, 0.42]);
  root.add(mesh(SPH_HI, mat('#a99ac2', { rough: 0.6, spec: 0.15 })).at(sx - 0.15, 1.0 + 0.33, sz).sc(0.33));
  const roll = new Node().at(sx + 0.05, 0.52 + 0.1, sz).rot(0, 0, Math.PI / 2); roll.add(mesh(cylinder(0.1, 0.1, 0.5, 22), mat('#9a88bf', { rough: 0.8 })).at(0, -0.25, 0)); root.add(roll);
  for (let i = 0; i < 4; i++) {
    const dz = i % 2 ? 0.06 : -0.06, x = sx - 0.42 + i * 0.13;
    M.put(SPH, '#566b7c', [x, 0.12 + 0.07, sz + dz], [0, 0, 0], [0.065, 0.07, 0.065], { spec: 0.25, shin: 40 });
  }
  solid(sx, sz, 1.4, 0.5);
  // piante con grandi foglie (due vasi)
  const plantAt = (x, z, s) => {
    M.put(cylinder(0.18, 0.13, 0.42, 20), '#e5cfb4', [x, 0, z], [0, 0, 0], s);
    M.put(CYL, '#d6bd9f', [x, 0.42 * s, z], [0, 0, 0], [0.185 * s, 0.015, 0.185 * s]);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, tilt = 0.35 + (i % 3) * 0.22, h = (0.55 + (i % 4) * 0.18) * s;
      const tip = [x + Math.sin(a) * Math.sin(tilt) * h, 0.42 * s + Math.cos(tilt) * h, z + Math.cos(a) * Math.sin(tilt) * h];
      M.add(tube([[x, 0.4 * s, z], [(x + tip[0]) / 2, (0.42 * s + tip[1]) / 2 + 0.05, (z + tip[2]) / 2], tip], 0.011 * s, 6, 8), '#6f8f4a', M4.ident());
      M.put(SPH, i % 2 ? '#6d8c47' : '#5f7d3d', tip, [tilt * Math.cos(a), a, -tilt * Math.sin(a)], [0.13 * s, 0.26 * s, 0.025 * s]);
    }
    solid(x, z, 0.5 * s, 0.5 * s);
  };
  plantAt(-2.95, -1.25, 1.05); plantAt(3.0, -2.55, 1.0);
  // TV appesa alla parete (cornice scura, schermo chiaro)
  const tv = LIVING.tv, tvN = new Node().at(...tv); root.add(tvN);
  const frame = mat('#4a4848', { rough: 0.4, spec: 0.3 }), fw = LIVING.tvW + 0.1, fh = LIVING.tvH + 0.1;
  tvN.add(mesh(wallQuad(fw, fh), frame, false).at(0, 0, 0.012));
  for (const [x, y, w, h] of [[0, fh / 2 - 0.035, fw, 0.07], [0, -fh / 2 + 0.035, fw, 0.07], [-fw / 2 + 0.035, 0, 0.07, fh], [fw / 2 - 0.035, 0, 0.07, fh]]) tvN.add(mesh(rbox(w, h, 0.055, 0.35, 10), frame).at(x, y, 0.03));
  tvN.add(mesh(wallQuad(LIVING.tvW - 0.04, LIVING.tvH - 0.04), mat('#efefef', { rough: 0.6 }), false).at(0, 0, 0.032));
  // parete davanti (si vede nelle foto frontali): porta, quadro e una pianta
  const door = new Node().at(1.8, 0, D - 0.02); root.add(door);
  door.add(mesh(rbox(0.95, 2.1, 0.06, 0.1), mat('#fff7ee')).at(0, 1.05, 0));
  door.add(mesh(sphere(10, 8), mat('#c9a77d')).at(-0.36, 1.0, -0.05).sc(0.035));
  M.put(BOX, '#ffffff', [-1.2, 1.6, D - 0.03], [0, 0, 0], [0.9, 0.65, 0.04]);
  M.put(BOX, '#c9d9c0', [-1.2, 1.6, D - 0.05], [0, 0, 0], [0.74, 0.5, 0.01]);
  M.put(SPH, '#f3d3b1', [-1.32, 1.56, D - 0.06], [0, 0, 0], [0.12, 0.1, 0.01]);
  plantAt(-2.9, 2.5, 0.9);
  M.build(root);
  return {
    root, colliders, interactables: [],
    bounds: { minX: -W + 0.3, maxX: W - 0.3, minZ: -D + 0.3, maxZ: D - 0.3 },
    camBounds: { minX: -W + 0.15, maxX: W - 0.15, minZ: -D + 0.15, maxZ: D - 0.15, maxY: H - 0.1 },
    spawn: [0.7, 0, 1.0], spawnYaw: Math.PI,
    shadowBox: { center: [0, 1, -0.5], size: 3.6 },
    clear: '#faecdc',
  };
}

// ======================================================================
// PARCO (Fig. 3–4): prato, sentiero sabbioso che serpeggia, laghetto, alberi, cespugli fioriti, lampioni, panchine
// ======================================================================
export const PARK = { width: 2.4 };
const PATH_PTS = [[0, 62], [2.5, 52], [-3.5, 41], [1.5, 30], [5.5, 19], [-1.5, 8], [-5, -3], [0.5, -14], [0, -26], [0, -33.2]];
// sentiero: punti campionati ogni ~0,4 m con lunghezza progressiva, tangente e normale (a destra di chi corre)
export function makePath() {
  const raw = catmull(PATH_PTS.map(([x, z]) => [x, 0, z]), 600), pts = [];
  let s = 0;
  for (let i = 0; i < raw.length; i++) {
    if (i) s += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][2] - raw[i - 1][2]);
    pts.push({ x: raw[i][0], z: raw[i][2], s });
  }
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    pts[i].tx = (b.x - a.x) / l; pts[i].tz = (b.z - a.z) / l; pts[i].nx = -pts[i].tz; pts[i].nz = pts[i].tx;   // normale verso sinistra di chi corre
  }
  const L = pts[pts.length - 1].s;
  const at = (q) => { q = Math.max(0, Math.min(L, q)); let lo = 0, hi = pts.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m].s < q) lo = m; else hi = m; } const A = pts[lo], B = pts[hi], t = (q - A.s) / ((B.s - A.s) || 1); return { x: A.x + (B.x - A.x) * t, z: A.z + (B.z - A.z) * t, tx: A.tx, tz: A.tz, nx: A.nx, nz: A.nz, s: q }; };
  // proiezione di un punto sul sentiero: lunghezza s e scostamento laterale d (positivo a sinistra)
  let hint = 0;
  const project = (x, z) => {
    let best = hint, bd = Infinity;
    const from = Math.max(0, hint - 60), to = Math.min(pts.length - 1, hint + 60);
    for (let i = from; i <= to; i++) { const d = (pts[i].x - x) ** 2 + (pts[i].z - z) ** 2; if (d < bd) { bd = d; best = i; } }
    hint = best; const P = pts[best];
    return { s: P.s + (x - P.x) * P.tx + (z - P.z) * P.tz, d: (x - P.x) * P.nx + (z - P.z) * P.nz, i: best };
  };
  const reset = () => { hint = 0; };
  return { pts, L, at, project, reset };
}
// distanza minima di un punto dal sentiero (per non mettere alberi sulla strada)
function distToPath(path, x, z) { let bd = Infinity; for (let i = 0; i < path.pts.length; i += 3) { const p = path.pts[i]; bd = Math.min(bd, Math.hypot(p.x - x, p.z - z)); } return bd; }

// ---------- pezzi del parco ----------
export function benchModel() {   // panchina: doghe rosso mattone, gambe verde petrolio (Fig. 3)
  const g = new Node(), wood = mat('#8c5254', { rough: 0.7 }), iron = mat('#2f5361', { rough: 0.5, spec: 0.2 });
  for (let i = 0; i < 3; i++) g.add(mesh(rbox(1.62, 0.04, 0.13, 0.25), wood).at(0, 0.47, -0.17 + i * 0.14));
  for (let i = 0; i < 3; i++) g.add(mesh(rbox(1.62, 0.1, 0.035, 0.25), wood).at(0, 0.62 + i * 0.13, -0.29).rot(-0.12, 0, 0));
  for (const sx of [-1, 1]) {
    g.add(mesh(rbox(0.05, 0.47, 0.05, 0.3), iron).at(sx * 0.68, 0.235, 0.15));
    g.add(mesh(rbox(0.05, 0.92, 0.05, 0.3), iron).at(sx * 0.68, 0.46, -0.28).rot(-0.08, 0, 0));
    g.add(mesh(rbox(0.05, 0.04, 0.48, 0.3), iron).at(sx * 0.68, 0.44, -0.06));
  }
  return g;
}
export function lampModel() {   // lampione verde petrolio con la lanterna gialla
  const g = new Node(), iron = mat('#2f5361', { rough: 0.45, spec: 0.25 });
  g.add(mesh(cylinder(0.16, 0.2, 0.12, 18), iron));
  g.add(mesh(cylinder(0.07, 0.11, 0.55, 16), iron).at(0, 0.1, 0));
  g.add(mesh(sphere(14, 10), iron).at(0, 0.7, 0).sc(0.075, 0.1, 0.075));
  g.add(mesh(cylinder(0.035, 0.04, 2.0, 12), iron).at(0, 0.7, 0));
  g.add(mesh(cylinder(0.09, 0.06, 0.06, 16), iron).at(0, 2.66, 0));
  g.add(mesh(cylinder(0.12, 0.085, 0.3, 6), mat('#eef09a', { unlit: true }), false).at(0, 2.72, 0));
  g.add(mesh(cylinder(0.04, 0.17, 0.13, 6), iron).at(0, 3.02, 0));
  g.add(mesh(sphere(10, 8), iron).at(0, 3.17, 0).sc(0.035));
  return g;
}
function addTree(M, x, z, s = 1, rnd = Math.random) {
  const trunk = '#9b7663';
  M.put(cylinder(0.16, 0.24, 2.3, 12), trunk, [x, 0, z], [0, 0, 0], s);
  for (const a of [0.7, -0.6, 2.3]) M.add(tube([[x, 1.5 * s, z], [x + Math.cos(a) * 0.5 * s, 2.2 * s, z + Math.sin(a) * 0.5 * s], [x + Math.cos(a) * 0.9 * s, 2.9 * s, z + Math.sin(a) * 0.9 * s]], 0.08 * s, 8, 8), trunk, M4.ident());
  for (let i = 0; i < 11; i++) {
    const a = i * 2.39, r = (i < 3 ? 0.4 : 1.15) * s, y = (3.0 + (i % 3) * 0.45 + (i < 3 ? 0.8 : 0)) * s;
    M.put(SPH, i % 4 === 0 ? '#71866a' : '#667a58', [x + Math.cos(a) * r, y, z + Math.sin(a) * r], [0, a, 0], (0.75 + rnd() * 0.25) * s);
  }
}
function addBush(M, x, z, s = 1, flowers = true, rnd = Math.random) {
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + rnd(); M.put(SPH, i % 2 ? '#8ea879' : '#667a58', [x + Math.cos(a) * 0.35 * s, 0.2 * s, z + Math.sin(a) * 0.3 * s], [0, a, 0], [0.48 * s, 0.42 * s, 0.42 * s], { noShadow: true }); }
  if (flowers) for (let i = 0; i < 3; i++) {
    const a = rnd() * 6.28, fx = x + Math.cos(a) * 0.4 * s, fz = z + Math.sin(a) * 0.35 * s, fy = 0.42 * s + rnd() * 0.15;
    for (let k = 0; k < 5; k++) { const b = k * 1.2566; M.put(SPH, '#fffbea', [fx + Math.cos(b) * 0.035, fy, fz + Math.sin(b) * 0.035], [0, 0, 0], [0.03, 0.012, 0.03], { noShadow: true }); }
    M.put(SPH, '#f3c45b', [fx, fy + 0.008, fz], [0, 0, 0], 0.02, { noShadow: true });
  }
}
function addCloud(M, x, y, z, s) { for (let i = 0; i < 5; i++) M.put(SPH, '#fbf4dc', [x + (i - 2) * 1.1 * s, y + (i % 2 ? 0.5 : 0) * s + (i === 2 ? 0.7 * s : 0), z], [0, 0, 0], [1.1 * s, 0.85 * s, 0.6 * s], { unlit: true, noShadow: true }); }
function puddleGeo(rx, rz, seed = 1) {   // pozzanghera dal bordo irregolare
  const n = 28, pos = [0, 0, 0], nrm = [0, 1, 0], idx = [];
  for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, k = 1 + 0.12 * Math.sin(a * 3 + seed) + 0.08 * Math.sin(a * 5 + seed * 2); pos.push(Math.cos(a) * rx * k, 0, Math.sin(a) * rz * k); nrm.push(0, 1, 0); if (i) idx.push(0, i + 1, i); }
  return new Geometry(pos, nrm, null, idx);
}
export function logModel(len = 2.6) {   // tronco caduto (Fig. 4)
  const g = new Node();
  g.add(mesh(cylinder(0.16, 0.16, len, 18), mat('#9c6a4b', { rough: 0.85 })).rot(0, 0, Math.PI / 2).at(len / 2, 0.16, 0));
  for (const sx of [-1, 1]) g.add(mesh(disc(0.14, 20), mat('#e0b48a'), false).at(sx * (len / 2 + 0.002), 0.16, 0).rot(0, 0, sx * Math.PI / 2));
  return g;
}
export function branchModel(len = 2.6) {   // ramo caduto con qualche foglia (Fig. 4)
  const g = new Node(), wood = mat('#8d6248', { rough: 0.8 }), leaf = mat('#7da35c', { double: true });
  g.add(mesh(tube([[-len / 2, 0.07, 0], [-len / 6, 0.09, 0.05], [len / 6, 0.08, -0.04], [len / 2, 0.06, 0.02]], 0.055, 10, 24), wood));
  g.add(mesh(tube([[-0.3, 0.08, 0], [-0.55, 0.14, 0.25], [-0.8, 0.12, 0.42]], 0.03, 8, 10), wood));
  for (let i = 0; i < 6; i++) g.add(mesh(sphere(10, 8), leaf).at(-0.8 + (i % 3) * 0.12 - (i > 2 ? 0.5 : 0), 0.14, 0.42 - (i > 2 ? 0.3 : 0) + (i % 2) * 0.06).sc(0.09, 0.015, 0.05).rot(0, i, 0));
  return g;
}
export function rootsModel(len = 2.6) {   // radici affioranti che attraversano il sentiero
  const g = new Node(), wood = mat('#7f5a42', { rough: 0.9 });
  for (let k = 0; k < 3; k++) {
    const pts = []; for (let i = 0; i <= 6; i++) { const x = -len / 2 + i * len / 6; pts.push([x, 0.03 + 0.05 * Math.abs(Math.sin(i * 1.3 + k)), (k - 1) * 0.07 + 0.05 * Math.sin(i * 2 + k)]); }
    g.add(mesh(tube(pts, 0.045 - k * 0.008, 8, 30), wood));
  }
  return g;
}
export function curbModel(len = 2.6) {   // bordo di un'aiuola: pietre basse con fiori dietro
  const g = new Node();
  for (let i = 0; i < 9; i++) g.add(mesh(rbox(len / 9 - 0.02, 0.17, 0.16, 0.35), mat(i % 2 ? '#c9c2b8' : '#bdb5aa', { rough: 0.9 })).at(-len / 2 + (i + 0.5) * len / 9, 0.085, 0));
  return g;
}
export function puddleModel(rx = 0.62, rz = 0.42, seed = 1) { return mesh(puddleGeo(rx, rz, seed), mat('#8ccbe2', { rough: 0.2, spec: 0.5, shin: 70 }), false); }

export function buildPark() {
  const root = new Node(), M = new Merger(), path = makePath();
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // prato
  root.add(mesh(plane(150, 170), mat('#9cc17f', { rough: 0.95 }), false).at(0, 0, 10));
  // sentiero: nastro sabbioso con bordi morbidi
  const W = PARK.width, pos = [], nrm = [], idx = [], pos2 = [], idx2 = [];
  path.pts.forEach((p, i) => {
    for (const [arr, w, y] of [[pos, W / 2, 0.012], [pos2, W / 2 + 0.12, 0.008]]) arr.push(p.x + p.nx * w, y, p.z + p.nz * w, p.x - p.nx * w, y, p.z - p.nz * w);
    nrm.push(0, 1, 0, 0, 1, 0);
    if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); idx2.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const fix = (I) => { for (let k = 0; k < I.length; k += 3) { const t = I[k + 1]; I[k + 1] = I[k + 2]; I[k + 2] = t; } return I; };
  // verso delle facce: deve guardare in alto
  const testUp = () => { const a = idx[0] * 3, b = idx[1] * 3, c = idx[2] * 3; const e1 = [pos[b] - pos[a], 0, pos[b + 2] - pos[a + 2]], e2 = [pos[c] - pos[a], 0, pos[c + 2] - pos[a + 2]]; return e1[2] * e2[0] - e1[0] * e2[2] > 0; };
  if (!testUp()) { fix(idx); fix(idx2); }
  root.add(mesh(new Geometry(pos, nrm, null, idx), mat('#efd6a1', { rough: 0.95 }), false));
  root.add(mesh(new Geometry(pos2, nrm, null, idx2), mat('#e3c88f', { rough: 0.95 }), false));
  // piazzola finale (Fig. 3): striscia di sabbia davanti alle due panchine, lampione al centro, laghetto dietro
  const E = path.pts[path.pts.length - 1], BZ = E.z - 1.9;
  root.add(mesh(plane(16, 2.3), mat('#efd6a1', { rough: 0.95 }), false).at(0, 0.011, BZ + 0.65));
  root.add(mesh(plane(16, 0.12), mat('#e3c88f', { rough: 0.95 }), false).at(0, 0.009, BZ + 1.86));
  root.add(mesh(plane(16, 0.12), mat('#e3c88f', { rough: 0.95 }), false).at(0, 0.009, BZ - 0.56));
  const benches = [];
  for (const sx of [-1, 1]) { const b = benchModel(); b.position = [sx * 1.95, 0, BZ]; root.add(b); benches.push({ pos: [sx * 1.95, 0, BZ], yaw: 0 }); }
  const lamp = lampModel(); lamp.position = [0, 0, BZ - 0.1]; root.add(lamp);
  root.add(mesh(puddleGeo(4.2, 1.15, 3), mat('#88d3e2', { rough: 0.2, spec: 0.4, shin: 60 }), false).at(0.4, 0.01, BZ - 2.4));
  addTree(M, -5.6, BZ - 2.6, 1.15, rnd); addTree(M, 5.8, BZ - 2.9, 1.1, rnd);
  for (let i = -6; i <= 6; i++) if (Math.abs(i) > 1) addBush(M, i * 1.25, BZ - 4.3 - (i % 2) * 0.4, 1.3, i % 3 === 0, rnd);
  for (let i = 0; i < 12; i++) addBush(M, -9 + i * 1.6, BZ - 7, 1.9, false, rnd);
  // laghetto lungo il percorso con tife e masso (Fig. 4)
  const mid = path.at(path.L * 0.36), px = mid.x + mid.nx * 6.5, pz = mid.z + mid.nz * 6.5;
  root.add(mesh(puddleGeo(3.4, 2.2, 5), mat('#86c7e2', { rough: 0.2, spec: 0.4, shin: 60 }), false).at(px, 0.012, pz));
  M.put(SPH, '#a9a6a4', [px - mid.nx * 2.6, 0.12, pz - mid.nz * 2.6], [0, 0.4, 0], [0.75, 0.48, 0.55]);
  for (let i = 0; i < 4; i++) {
    const bx = px - mid.nx * 2.2 + (i - 1.5) * 0.18, bz = pz - mid.nz * 2.2 + 0.4;
    M.add(tube([[bx, 0, bz], [bx + 0.02, 0.6, bz], [bx + 0.05 * (i - 1.5), 1.1, bz]], 0.012, 6, 6), '#5f7f4a', M4.ident());
    if (i % 2) M.put(cylinder(0.035, 0.035, 0.22, 10), '#9a6b45', [bx + 0.05 * (i - 1.5), 0.95, bz]);
    M.put(SPH, '#6d8c4f', [bx, 0.35, bz + 0.05], [0.2 * i, 0, 0.3], [0.03, 0.35, 0.015]);
  }
  // alberi, cespugli fioriti e sassi lontani dal sentiero
  const placed = [];
  const free = (x, z, r) => distToPath(path, x, z) > r && Math.hypot(x - px, z - pz) > 4.2 && placed.every(([a, b, q]) => Math.hypot(a - x, b - z) > q + r * 0.6);
  for (let n = 0, tries = 0; n < 34 && tries < 900; tries++) {
    const x = (rnd() - 0.5) * 34, z = -30 + rnd() * 100, s = 0.9 + rnd() * 0.35;
    if (!free(x, z, 3.3 * s)) continue; addTree(M, x, z, s, rnd); placed.push([x, z, 2.2 * s]); n++;
  }
  for (let n = 0, tries = 0; n < 46 && tries < 1200; tries++) {
    const x = (rnd() - 0.5) * 26, z = -30 + rnd() * 98, s = 0.8 + rnd() * 0.6;
    if (!free(x, z, 2.0)) continue; addBush(M, x, z, s, rnd() < 0.7, rnd); placed.push([x, z, 1.0 * s]); n++;
  }
  for (let n = 0; n < 40; n++) { const q = path.at(rnd() * path.L), side = rnd() < 0.5 ? -1 : 1, off = W / 2 + 0.3 + rnd() * 1.2; M.put(SPH, rnd() < 0.5 ? '#a8a5a3' : '#bab6b2', [q.x + q.nx * off * side, 0.03, q.z + q.nz * off * side], [0, rnd() * 3, 0], [0.12 + rnd() * 0.12, 0.07, 0.1 + rnd() * 0.08]); }
  // cespugli e colline in fondo, nuvole
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, R = 48 + (i % 3) * 4; addBush(M, Math.cos(a) * R, 15 + Math.sin(a) * R * 1.1, 6 + (i % 4), false, rnd); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.3; addCloud(M, Math.cos(a) * 70, 22 + (i % 3) * 4, 15 + Math.sin(a) * 70, 2.2 + (i % 2)); }
  // lampioni lungo il sentiero
  const lamps = [];
  for (let q = 12; q < path.L - 8; q += 19) { const p = path.at(q), side = (Math.round(q / 19) % 2) ? 1 : -1; const l = lampModel(); l.position = [p.x + p.nx * (W / 2 + 0.5) * side, 0, p.z + p.nz * (W / 2 + 0.5) * side]; root.add(l); lamps.push(l); }
  M.build(root);
  return {
    root, path, benches, benchZ: BZ, interactables: [], colliders: [],
    shadowBox: { center: [0, 1, 0], size: 7 },
    clear: '#c3eaf0',
  };
}

// stella 3D (vite del minigioco della corsa)
export { starGeo } from './scene2world.js';
