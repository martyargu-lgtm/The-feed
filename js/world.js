// Ambienti 3D (motore m3d), telecamera in terza persona, collisioni e oggetti interattivi.
import { Node, mesh, mat, rbox, plane, cylinder, sphere, disc, torus, tube, Geometry } from './m3d.js';

// ---------- Camera della protagonista ----------
export function buildBedroom() {
  const root = new Node();
  const W = 3.6, D = 3.0, H = 2.75;
  const colliders = [];
  const solid = (x, z, w, d) => colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  const box = (w, h, d, col, r = 0.12) => mesh(rbox(w, h, d, r), mat(col));
  const put = (n, x, y, z) => { n.at(x, y, z); root.add(n); return n; };

  // pavimento, listelli e pareti
  put(mesh(plane(W * 2, D * 2), mat('#ecd6c1'), false), 0, 0, 0);
  for (let i = -6; i <= 6; i++) put(mesh(plane(0.012, D * 2), mat('#dec4ac'), false), i * 0.55, 0.002, 0);
  const wall = mat('#f6e4de');
  put(mesh(rbox(W * 2 + 0.2, H, 0.12, 0.08), wall, false), 0, H / 2, -D - 0.06);
  put(mesh(rbox(W * 2 + 0.2, H, 0.12, 0.08), wall, false), 0, H / 2, D + 0.06);
  put(mesh(rbox(0.12, H, D * 2 + 0.2, 0.08), wall, false), -W - 0.06, H / 2, 0);
  put(mesh(rbox(0.12, H, D * 2 + 0.2, 0.08), wall, false), W + 0.06, H / 2, 0);
  const sk = mat('#fffaf6');
  put(mesh(rbox(W * 2, 0.1, 0.03, 0.2), sk, false), 0, 0.05, -D + 0.015); put(mesh(rbox(W * 2, 0.1, 0.03, 0.2), sk, false), 0, 0.05, D - 0.015);
  put(mesh(rbox(0.03, 0.1, D * 2, 0.2), sk, false), -W + 0.015, 0.05, 0); put(mesh(rbox(0.03, 0.1, D * 2, 0.2), sk, false), W - 0.015, 0.05, 0);

  // finestra con tende (parete di fondo)
  const win = put(new Node(), 0.9, 1.55, -D + 0.04);
  win.add(box(1.5, 1.25, 0.08, '#ffffff', 0.1));
  win.add(mesh(rbox(1.32, 1.08, 0.02, 0.1), mat('#cfe6f2')).at(0, 0, 0.04));
  win.add(box(0.05, 1.1, 0.05, '#ffffff', 0.3).at(0, 0, 0.06)); win.add(box(1.34, 0.05, 0.05, '#ffffff', 0.3).at(0, 0.1, 0.06));
  for (const sx of [-1, 1]) win.add(box(0.36, 1.75, 0.09, '#fbf3ee', 0.35).at(sx * 0.95, -0.12, 0.12));
  win.add(box(2.4, 0.04, 0.04, '#d9b98c', 0.4).at(0, 0.8, 0.15));

  // letto
  const bx = -2.15, bz = -1.85, bed = put(new Node(), bx, 0, bz);
  bed.add(box(1.75, 0.32, 2.15, '#e2c4a6', 0.12).at(0, 0.2, 0));
  bed.add(box(1.62, 0.2, 2.0, '#fdf9f6', 0.25).at(0, 0.45, 0));
  bed.add(box(1.7, 0.14, 1.35, '#f5d2cf', 0.25).at(0, 0.56, 0.36));
  bed.add(box(1.72, 0.1, 0.22, '#fdf9f6', 0.35).at(0, 0.62, -0.3));
  for (const sx of [-1, 1]) bed.add(box(0.62, 0.17, 0.38, sx < 0 ? '#ffffff' : '#f7dcd8', 0.5).at(sx * 0.38, 0.64, -0.72).rot(-0.25, 0, 0));
  bed.add(box(1.8, 1.0, 0.12, '#e8cdb2', 0.12).at(0, 0.7, -1.05));
  solid(bx, bz, 1.8, 2.25);

  // comodino + lampada
  const ns = put(new Node(), -0.95, 0, -2.7);
  ns.add(box(0.5, 0.52, 0.42, '#efd9c3', 0.15).at(0, 0.26, 0));
  ns.add(mesh(sphere(10, 8), mat('#c9a77d')).at(0, 0.32, 0.22).sc(0.02));
  ns.add(mesh(cylinder(0.06, 0.08, 0.2, 16), mat('#ffffff')).at(0, 0.52, 0));
  ns.add(mesh(cylinder(0.1, 0.17, 0.2, 20, false), mat('#fff1e2', { double: true })).at(0, 0.72, 0));
  solid(-0.95, -2.7, 0.55, 0.5);

  // scrivania con laptop, telefono, pianta
  const desk = put(new Node(), -3.18, 0, 1.15);
  desk.add(box(0.72, 0.05, 1.45, '#f3e6d8', 0.2).at(0, 0.76, 0));
  for (const [dx, dz] of [[-0.3, -0.66], [0.3, -0.66], [-0.3, 0.66], [0.3, 0.66]]) desk.add(mesh(cylinder(0.022, 0.022, 0.74, 10), mat('#d6b48f')).at(dx, 0, dz));
  desk.add(box(0.32, 0.02, 0.24, '#d8d8dc', 0.3).at(0.05, 0.79, 0.05));
  desk.add(box(0.015, 0.22, 0.32, '#d8d8dc', 0.3).at(-0.08, 0.9, 0.05).rot(0, 0, 0.2));
  desk.add(box(0.08, 0.012, 0.15, '#f2b9c6', 0.3).at(0.15, 0.79, -0.35));
  desk.add(mesh(cylinder(0.09, 0.07, 0.16, 16), mat('#e9b49b')).at(-0.12, 0.78, -0.52));
  for (let i = 0; i < 6; i++) desk.add(mesh(sphere(12, 10), mat(i % 2 ? '#8db08a' : '#a3c49b')).at(-0.12 + Math.cos(i) * 0.06, 1.0 + (i % 3) * 0.05, -0.52 + Math.sin(i) * 0.06).sc(0.07, 0.1, 0.05));
  desk.add(mesh(cylinder(0.035, 0.03, 0.09, 14), mat('#ffffff')).at(0.2, 0.78, 0.45));
  solid(-3.18, 1.15, 0.78, 1.5);
  const chair = put(new Node(), -2.5, 0, 1.15);
  chair.add(box(0.46, 0.06, 0.46, '#ffffff', 0.3).at(0, 0.46, 0)); chair.add(box(0.06, 0.5, 0.46, '#ffffff', 0.3).at(0.22, 0.74, 0));
  for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) chair.add(mesh(cylinder(0.018, 0.018, 0.44, 8), mat('#d6b48f')).at(dx, 0, dz));
  solid(-2.5, 1.15, 0.48, 0.48);
  put(box(0.25, 0.04, 1.2, '#e2c4a6', 0.3), -3.47, 1.55, 1.15);
  ['#f2b9c6', '#c9d8e6', '#f6e3b5', '#bfd6b8', '#ffffff', '#e8c3d9'].forEach((c, i) => put(box(0.18, 0.22 + (i % 3) * 0.04, 0.06, c, 0.2), -3.47, 1.69 + (i % 3) * 0.02, 0.7 + i * 0.09));

  // armadio
  const wr = put(new Node(), 2.85, 0, -2.62);
  wr.add(box(1.25, 2.15, 0.62, '#f3e6d8', 0.08).at(0, 1.075, 0));
  wr.add(box(0.012, 2.0, 0.01, '#dcc8b4', 0.3).at(0, 1.08, 0.315));
  for (const sx of [-1, 1]) wr.add(box(0.025, 0.25, 0.03, '#c9a77d', 0.4).at(sx * 0.07, 1.1, 0.33));
  solid(2.85, -2.62, 1.3, 0.7);

  // specchio a figura intera
  const mir = put(new Node(), W - 0.06, 1.05, -0.3);
  mir.add(box(0.07, 1.75, 0.72, '#e3c290', 0.3));
  mir.add(mesh(rbox(0.02, 1.6, 0.6, 0.3), mat('#e3eff3')).at(-0.035, 0, 0));
  solid(W - 0.1, -0.3, 0.2, 0.75);

  // tappeto, pouf, pianta grande, quadri, porta
  put(mesh(disc(1.35, 64), mat('#f6cfcd'), false), 0.2, 0.006, 0.35);
  put(mesh(torus(1.18, 0.035, 64, 6), mat('#fbe3e1'), false), 0.2, 0.006, 0.35).sc(1, 0.2, 1);
  put(mesh(sphere(24, 16), mat('#fdf6ef')), 1.2, 0.2, 1.3).sc(0.34, 0.21, 0.34); solid(1.2, 1.3, 0.6, 0.6);
  put(mesh(cylinder(0.22, 0.17, 0.42, 18), mat('#f3e6d8')), 3.1, 0, 2.5);
  for (let i = 0; i < 9; i++) put(mesh(sphere(12, 10), mat(i % 2 ? '#8db08a' : '#a3c49b')), 3.1 + Math.cos(i * 0.7) * 0.18, 0.75 + (i % 3) * 0.18, 2.5 + Math.sin(i * 0.7) * 0.18).sc(0.1, 0.26, 0.1).rot(0, 0, Math.cos(i) * 0.5);
  solid(3.1, 2.5, 0.5, 0.5);
  [[-2.6, 1.85, '#f6e3b5', 0.5, 0.65], [-1.85, 1.95, '#cfe0d3', 0.45, 0.45], [-1.4, 1.7, '#f2c3cc', 0.32, 0.42]].forEach(([x, y, c, w, h]) => {
    put(box(w, h, 0.04, '#ffffff', 0.15), x, y, -D + 0.03);
    put(mesh(rbox(w * 0.78, h * 0.78, 0.01, 0.1), mat(c)), x, y, -D + 0.055);
  });
  const door = put(new Node(), 1.9, 0, D - 0.02);
  door.add(box(0.95, 2.1, 0.06, '#fffaf5', 0.1).at(0, 1.05, 0));
  door.add(mesh(sphere(10, 8), mat('#d9b98c')).at(0.36, 1.0, -0.05).sc(0.035));

  return {
    root, colliders,
    interactables: [], // gli oggetti interattivi vengono aggiunti solo dagli script delle scene
    bounds: { minX: -W + 0.25, maxX: W - 0.25, minZ: -D + 0.25, maxZ: D - 0.25 },
    camBounds: { minX: -W + 0.15, maxX: W - 0.15, minZ: -D + 0.15, maxZ: D - 0.15, maxY: H - 0.1 },
    spawn: [0.3, 0, 0.6], spawnYaw: Math.PI,
    shadowBox: { center: [0, 1, 0], size: 4.2 },
  };
}

// rettangolo di un tavolo (il collisore che contiene il punto x,z): con { zone } l'interazione vale da ogni lato
export function tableZone(level, x, z) {
  const hits = level.colliders.filter(c => x >= c.minX && x <= c.maxX && z >= c.minZ && z <= c.maxZ);
  if (!hits.length) return null;
  return hits.reduce((a, c) => ((c.maxX - c.minX) * (c.maxZ - c.minZ) < (a.maxX - a.minX) * (a.maxZ - a.minZ) ? c : a));
}

// ---------- Controller in terza persona ----------
export class ThirdPerson {
  constructor(camera, avatar, level) {
    this.camera = camera; this.avatar = avatar; this.level = level;
    this.pos = level.spawn.slice(); this.facing = level.spawnYaw ?? 0;
    this.yaw = this.facing + Math.PI; this.pitch = 0.3; this.dist = level.camDist ?? 3.0;
    this.pitchMax = level.pitchMax ?? 1.05; this.camY = level.camY ?? 1.22;   // (negozio: telecamera più vicina e bassa, i piedi restano fuori campo)
    this.speed = 1.9; this.radius = 0.22; this.camPos = [0, 0, 0]; this.near = null;
    this.updateCamera(1, true);
  }
  snapCamera() { this.updateCamera(1, true); }
  update(dt, move, look) {
    this.yaw -= look.x * dt * 2.6;
    this.pitch = Math.max(-0.05, Math.min(this.pitchMax, this.pitch + look.y * dt * 1.6));
    const mag = Math.min(1, Math.hypot(move.x, move.y));
    if (mag > 0.08) {
      const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
      const vx = rx * move.x - fx * move.y, vz = rz * move.x - fz * move.y, l = Math.hypot(vx, vz) || 1;
      const sp = this.speed * mag * dt;
      this.tryMove(vx / l * sp, vz / l * sp);
      let d = Math.atan2(vx, vz) - this.facing; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.facing += d * Math.min(1, dt * 12);
    }
    this.avatar.walk += ((mag > 0.08 ? mag : 0) - this.avatar.walk) * Math.min(1, dt * 10);
    this.avatar.root.position = this.pos.slice();
    this.avatar.root.rotation = [0, this.facing, 0];
    this.avatar.update(dt);
    this.updateCamera(dt);
    let best = null, bd = Infinity;
    for (const it of this.level.interactables) {
      if (it.enabled === false) continue;
      // tavoli (it.zone): interagibili da qualsiasi lato, misurando la distanza dal bordo del piano
      let d, lim = it.r;
      if (it.zone) { const z = it.zone, cx = Math.max(z.minX, Math.min(this.pos[0], z.maxX)), cz = Math.max(z.minZ, Math.min(this.pos[2], z.maxZ)); d = Math.hypot(cx - this.pos[0], cz - this.pos[2]); lim = it.pad ?? 0.8; }
      else d = Math.hypot(it.pos[0] - this.pos[0], it.pos[2] - this.pos[2]);
      if (d < lim && d < bd) { bd = d; best = it; }
    }
    this.near = best;
  }
  tryMove(dx, dz) {
    const b = this.level.bounds, r = this.radius;
    const ok = (x, z) => {
      if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) return false;
      return !this.level.colliders.some(c => { const cx = Math.max(c.minX, Math.min(x, c.maxX)), cz = Math.max(c.minZ, Math.min(z, c.maxZ)); return (x - cx) ** 2 + (z - cz) ** 2 < r * r; });
    };
    const [x, , z] = this.pos;
    if (ok(x + dx, z + dz)) { this.pos[0] += dx; this.pos[2] += dz; }
    else if (ok(x + dx, z)) this.pos[0] += dx;
    else if (ok(x, z + dz)) this.pos[2] += dz;
  }
  updateCamera(dt, snap = false) {
    const t = [this.pos[0], this.camY, this.pos[2]], cb = this.level.camBounds;
    this.pitch = Math.min(this.pitch, this.pitchMax);
    const dir = [Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)];
    let dist = this.dist;
    for (let i = 0; i < 14; i++) {
      const p = [t[0] + dir[0] * dist, t[1] + dir[1] * dist, t[2] + dir[2] * dist];
      if (p[0] > cb.minX && p[0] < cb.maxX && p[2] > cb.minZ && p[2] < cb.maxZ && p[1] < cb.maxY) break;
      dist *= 0.88;
    }
    dist = Math.max(dist, 0.9);
    const want = [t[0] + dir[0] * dist, t[1] + dir[1] * dist, t[2] + dir[2] * dist];
    const k = snap ? 1 : Math.min(1, dt * 10);
    this.camPos = this.camPos.map((v, i) => v + (want[i] - v) * k);
    this.camera.position = this.camPos.slice();
    this.camera.target = [t[0], t[1] + 0.08, t[2]];
  }
}

// ---------- Bagno (Scena 1 – la routine del mattino, Fig. 4) ----------
// Mobile lavabo con grande specchio, prodotti skincare sul piano, ring light con telefono, doccia, finestra.
export const SKIN_PRODUCTS_3D = [ // colori come nelle illustrazioni (Fig. 4 e 6)
  { id: 'spf', kind: 'tube', body: '#f6cf73', cap: '#f6cf73', x: -1.0, z: 0.06 },
  { id: 'crema', kind: 'jar', body: '#e9eef6', cap: '#86a8d8', x: -0.8, z: 0.15 },
  { id: 'detergente', kind: 'pump', body: '#b9d5f0', cap: '#4f7ea6', x: -0.82, z: -0.1 },
  { id: 'tonico', kind: 'bottle', body: '#a9d6b2', cap: '#5f9c6e', x: -0.6, z: -0.14 },
  { id: 'esfoliante', kind: 'bottle', body: '#b5807a', cap: '#8c5650', x: -0.58, z: 0.1 },
  { id: 'olio', kind: 'dropper', body: '#f3b77e', cap: '#f6e7d8', x: 0.45, z: -0.08 },
  { id: 'contorno', kind: 'tube', body: '#bba8e0', cap: '#8f7bc2', x: 0.66, z: -0.12 },
  { id: 'scrub', kind: 'jar', body: '#e3b4e2', cap: '#b37cc0', x: 0.64, z: 0.13 },
];
export const PRODUCT_3D = Object.fromEntries(SKIN_PRODUCTS_3D.map(p => [p.id, p]));
export const PRODUCT_TOP = { pump: 0.26, bottle: 0.19, tube: 0.2, jar: 0.085, dropper: 0.16 };   // altezza della punta
// etichette dei prodotti (texture disegnate come nelle illustrazioni: nome + icona)
const LABELS = {
  detergente: { t: ['DETERGENTE'], ic: 'drop', c: '#86b4dc' }, tonico: { t: ['TONICO'], ic: 'leaf', c: '#7cb98a' },
  esfoliante: { t: ['ESFOLIANTE'], ic: 'leaf', c: '#b5807a' }, crema: { t: ['CREMA', 'IDRATANTE'], ic: 'drop', c: '#6f93c9' },
  scrub: { t: ['SCRUB'], ic: 'dots', c: '#b37cc0' }, spf: { t: ['SPF', '50'], ic: 'sun', c: '#f0a53a', bg: '#f6cf73', big: true },
  contorno: { t: ['CONTORNO', 'OCCHI'], ic: 'eye', c: '#8f7bc2' }, olio: { t: ['OLIO VISO'], ic: 'drop', c: '#f0a768' },
};
const labelCache = new Map();
function labelTex(id) {
  if (labelCache.has(id)) return labelCache.get(id);
  const L = LABELS[id], cv = document.createElement('canvas'); cv.width = 256; cv.height = 320;
  const g = cv.getContext('2d');
  g.fillStyle = L.bg || '#ffffff'; g.fillRect(0, 0, 256, 320);
  g.fillStyle = L.big ? L.c : '#9c8a86'; g.textAlign = 'center'; g.font = `600 ${L.big ? 64 : 34}px Lexend, sans-serif`;
  L.t.forEach((t, i) => g.fillText(t, 128, (L.big ? 90 : 70) + i * (L.big ? 70 : 42), 236));
  const cy = L.big ? 250 : 215; g.fillStyle = L.c; g.strokeStyle = L.c; g.lineWidth = 6; g.lineCap = 'round';
  if (L.ic === 'drop') { g.beginPath(); g.moveTo(128, cy - 34); g.bezierCurveTo(150, cy - 4, 156, cy + 8, 156, cy + 18); g.arc(128, cy + 18, 28, 0, Math.PI); g.bezierCurveTo(100, cy + 8, 106, cy - 4, 128, cy - 34); g.fill(); }
  if (L.ic === 'leaf') { for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(128 + sx * 18, cy, 14, 30, sx * 0.6, 0, 6.283); g.fill(); } g.fillRect(125, cy, 6, 34); }
  if (L.ic === 'dots') for (const [dx, dy] of [[-22, 0], [0, 10], [22, -4], [-10, -18], [12, 22]]) { g.beginPath(); g.arc(128 + dx, cy + dy, 8, 0, 6.283); g.fill(); }
  if (L.ic === 'sun') { g.beginPath(); g.arc(128, cy, 22, 0, 6.283); g.fill(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(128 + Math.cos(a) * 32, cy + Math.sin(a) * 32); g.lineTo(128 + Math.cos(a) * 44, cy + Math.sin(a) * 44); g.stroke(); } }
  if (L.ic === 'eye') { g.beginPath(); g.moveTo(88, cy); g.quadraticCurveTo(128, cy - 34, 168, cy); g.quadraticCurveTo(128, cy + 34, 88, cy); g.stroke(); g.beginPath(); g.arc(128, cy, 12, 0, 6.283); g.fill(); }
  cv._ver = 1; labelCache.set(id, cv); return cv;
}
function quad(w, h) { return new Geometry([-w / 2, -h / 2, 0, w / 2, -h / 2, 0, -w / 2, h / 2, 0, w / 2, h / 2, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 0, 1, 0, 0, 1, 1, 1], [0, 1, 2, 2, 1, 3]); }
export function productModel(p, s = 1) {
  const g = new Node(), M = (c, o) => mat(c, { rough: 0.55, spec: 0.12, shin: 30, ...o });
  const lm = mat('#ffffff', { map: labelTex(p.id), rough: 0.8 });
  const label = (w, h, x, y, z) => g.add(mesh(quad(w, h), lm, false).at(x, y, z));
  if (p.kind === 'pump') {
    g.add(mesh(rbox(0.09, 0.2, 0.06, 0.3), M(p.body)).at(0, 0.1, 0));
    label(0.058, 0.0725, 0, 0.09, 0.0312);
    g.add(mesh(cylinder(0.015, 0.015, 0.05, 12), M(p.cap)).at(0, 0.2, 0));
    g.add(mesh(rbox(0.06, 0.02, 0.025, 0.4), M(p.cap)).at(0.015, 0.25, 0));
  } else if (p.kind === 'bottle') {
    g.add(mesh(rbox(0.075, 0.17, 0.05, 0.25), M(p.body)).at(0, 0.085, 0));
    label(0.052, 0.065, 0, 0.08, 0.0262);
    g.add(mesh(cylinder(0.02, 0.022, 0.04, 12), M(p.cap)).at(0, 0.17, 0));
  } else if (p.kind === 'tube') {
    g.add(mesh(rbox(0.07, 0.17, 0.035, 0.45), M(p.body)).at(0, 0.11, 0));
    label(0.046, 0.0575, 0, 0.12, 0.0185);
    g.add(mesh(cylinder(0.03, 0.03, 0.035, 14), M(p.cap)).at(0, 0, 0));
  } else if (p.kind === 'jar') {
    g.add(mesh(cylinder(0.055, 0.055, 0.06, 20), M(p.body)).at(0, 0, 0));
    g.add(mesh(cylinder(0.057, 0.057, 0.025, 20), M(p.cap)).at(0, 0.06, 0));
    label(0.044, 0.044, 0, 0.03, 0.0565);
  } else if (p.kind === 'dropper') {
    g.add(mesh(cylinder(0.035, 0.035, 0.09, 16), M(p.body, { opacity: 1 })).at(0, 0, 0));
    label(0.036, 0.045, 0, 0.045, 0.0362);
    g.add(mesh(cylinder(0.018, 0.022, 0.03, 12), M(p.cap)).at(0, 0.09, 0));
    g.add(mesh(sphere(12, 10), M(p.cap)).at(0, 0.13, 0).sc(0.02, 0.03, 0.02));
  }
  g.scale = [s, s, s];
  return g;
}

export function buildBathroom() {
  const root = new Node();
  const W = 2.6, D = 2.6, H = 2.75;
  const colliders = [];
  const solid = (x, z, w, d) => colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  const box = (w, h, d, col, r = 0.12, o = {}) => mesh(rbox(w, h, d, r), mat(col, o));
  const put = (n, x, y, z) => { n.at(x, y, z); root.add(n); return n; };

  // pavimento a piastrelle chiare, pareti color cipria, piastrelle basse rosa
  put(mesh(plane(W * 2, D * 2), mat('#efe0d8'), false), 0, 0, 0);
  for (let i = -4; i <= 4; i++) put(mesh(plane(0.01, D * 2), mat('#e2cfc5'), false), i * 0.6, 0.002, 0);
  for (let j = -3; j <= 3; j++) put(mesh(plane(W * 2, 0.01), mat('#e2cfc5'), false), 0, 0.002, j * 0.6);
  const wall = mat('#f9ece6');
  put(mesh(rbox(W * 2 + 0.2, H, 0.12, 0.08), wall, false), 0, H / 2, -D - 0.06);
  put(mesh(rbox(W * 2 + 0.2, H, 0.12, 0.08), wall, false), 0, H / 2, D + 0.06);
  put(mesh(rbox(0.12, H, D * 2 + 0.2, 0.08), wall, false), -W - 0.06, H / 2, 0);
  put(mesh(rbox(0.12, H, D * 2 + 0.2, 0.08), wall, false), W + 0.06, H / 2, 0);
  const tile = mat('#f4d9d3');
  put(mesh(rbox(W * 2, 1.0, 0.03, 0.05), tile, false), 0, 0.5, -D + 0.015);
  put(mesh(rbox(0.03, 1.0, D * 2, 0.05), tile, false), -W + 0.015, 0.5, 0);
  put(mesh(rbox(0.03, 1.0, D * 2, 0.05), tile, false), W - 0.015, 0.5, 0);
  for (let i = -8; i <= 8; i++) put(mesh(rbox(0.008, 1.0, 0.01, 0.2), mat('#ecc9c2'), false), i * 0.3, 0.5, -D + 0.032);
  put(mesh(rbox(W * 2, 0.04, 0.05, 0.3), mat('#fffaf6'), false), 0, 1.0, -D + 0.03);

  // mobile lavabo (fondo), piano, lavandino e rubinetto
  const vx = -0.3, vz = -D + 0.32, vw = 2.3;
  const van = put(new Node(), vx, 0, vz);
  van.add(box(vw, 0.8, 0.6, '#ead3ca', 0.06).at(0, 0.4, 0));
  for (const dx of [-0.77, 0, 0.77]) { van.add(box(0.72, 0.62, 0.02, '#f2e0d8', 0.2).at(dx, 0.42, 0.305)); van.add(box(0.14, 0.025, 0.03, '#d8b48e', 0.4).at(dx, 0.66, 0.32)); }
  van.add(box(vw + 0.08, 0.06, 0.66, '#f6e8e2', 0.15).at(0, 0.83, 0.02));
  van.add(mesh(cylinder(0.24, 0.2, 0.11, 36), mat('#ffffff', { rough: 0.3, spec: 0.3, shin: 60 })).at(0.0, 0.86, 0.04));
  van.add(mesh(cylinder(0.205, 0.17, 0.02, 36), mat('#e9eef0', { rough: 0.3 })).at(0.0, 0.955, 0.04));
  const tap = mat('#9a9693', { rough: 0.3, spec: 0.5, shin: 70 });
  van.add(mesh(cylinder(0.025, 0.03, 0.22, 14), tap).at(0, 0.86, -0.22));
  van.add(mesh(tube([[0, 1.07, -0.22], [0, 1.12, -0.17], [0, 1.1, -0.08]], 0.02, 10, 12), tap));
  van.add(mesh(cylinder(0.015, 0.015, 0.06, 10), tap).at(0.07, 1.04, -0.22));
  // prodotti skincare sul piano
  // appoggiati sul piano (dentro il bordo) con una piccola ombra di contatto sotto ciascuno
  const contact = mat('#7a5048', { opacity: 0.22, unlit: true });
  for (const p of SKIN_PRODUCTS_3D) {
    const r = p.kind === 'jar' ? 0.07 : p.kind === 'dropper' ? 0.05 : 0.06;
    van.add(mesh(disc(r, 24), contact, false).at(p.x, 0.8615, p.z).sc(1, 1, p.kind === 'jar' || p.kind === 'dropper' ? 1 : 0.75));
    van.add(productModel(p, 1.05).at(p.x, 0.8605, p.z));
  }
  solid(vx, vz, vw + 0.1, 0.7);

  // grande specchio con cornice in legno chiaro (riflesso stilizzato a strisce, come nell'illustrazione)
  const mir = put(new Node(), vx, 1.72, -D + 0.04);
  mir.add(box(1.75, 1.3, 0.06, '#d9a76f', 0.12).at(0, 0, 0));
  mir.add(mesh(rbox(1.62, 1.17, 0.02, 0.06), mat('#dcecef', { rough: 0.15, spec: 0.6, shin: 90 })).at(0, 0, 0.035));
  for (const [dx, w] of [[-0.3, 0.16], [0.05, 0.08], [0.45, 0.2]]) mir.add(mesh(rbox(w, 1.6, 0.005, 0.1), mat('#ffffff', { opacity: 0.45, unlit: true }), false).at(dx, 0, 0.048).rot(0, 0, -0.5));

  // ring light su treppiede con il telefono (a destra del lavabo)
  const rl = put(new Node(), 1.45, 0, -1.45);
  rl.rotation = [0, -0.55, 0]; rl.isRingLight = true;
  for (let k = 0; k < 3; k++) { const a = k * 2.094; rl.add(mesh(tube([[0, 0.55, 0], [Math.sin(a) * 0.32, 0, Math.cos(a) * 0.32]], 0.012, 6, 4), mat('#2d2b2b', { rough: 0.5 }))); }
  rl.add(mesh(cylinder(0.016, 0.016, 0.95, 10), mat('#2d2b2b', { rough: 0.5 })).at(0, 0.5, 0));
  rl.add(mesh(torus(0.26, 0.035, 48, 12), mat('#fbf59a', { unlit: true }), false).at(0, 1.72, 0).rot(Math.PI / 2, 0, 0));
  rl.add(mesh(torus(0.26, 0.012, 48, 8), mat('#2d2b2b')).at(0, 1.72, -0.03).rot(Math.PI / 2, 0, 0));
  rl.add(mesh(cylinder(0.012, 0.012, 0.28, 8), mat('#2d2b2b')).at(0, 1.45, 0));
  rl.add(box(0.085, 0.17, 0.012, '#1f1d1d', 0.3).at(0, 1.72, 0.02));
  rl.add(box(0.074, 0.155, 0.004, '#3a3f52', 0.3).at(0, 1.72, 0.027));
  solid(1.45, -1.45, 0.55, 0.55);

  // doccia nell'angolo destro: piatto, vetro, soffione
  const sh = put(new Node(), W - 0.5, 0, -D + 0.5);
  sh.add(box(0.95, 0.06, 0.95, '#ffffff', 0.15).at(0, 0.03, 0));
  sh.add(mesh(rbox(0.02, 1.95, 0.92, 0.05), mat('#d7ecf2', { opacity: 0.32, rough: 0.1, spec: 0.6, shin: 90, double: true }), false).at(-0.47, 1.04, 0));
  sh.add(mesh(rbox(0.04, 1.95, 0.04, 0.3), tap).at(-0.47, 1.04, 0.46));
  sh.add(mesh(cylinder(0.015, 0.015, 1.2, 10), tap).at(0.42, 1.0, -0.43));
  sh.add(mesh(tube([[0.42, 2.18, -0.43], [0.42, 2.25, -0.3], [0.38, 2.2, -0.15]], 0.016, 8, 10), tap));
  sh.add(mesh(cylinder(0.12, 0.09, 0.04, 24), tap).at(0.38, 2.14, -0.15));
  solid(W - 0.5, -D + 0.5, 1.0, 1.0);

  // finestra con tenda sulla parete sinistra
  const win = put(new Node(), -W + 0.04, 1.65, -0.5);
  win.rotation = [0, Math.PI / 2, 0];
  win.add(box(1.1, 0.95, 0.08, '#ffffff', 0.1));
  win.add(mesh(rbox(0.96, 0.8, 0.02, 0.1), mat('#cfe6f2')).at(0, 0, 0.04));
  win.add(box(0.04, 0.82, 0.05, '#ffffff', 0.3).at(0, 0, 0.06));
  win.add(box(0.5, 1.1, 0.06, '#fbe9e6', 0.35).at(0.42, -0.05, 0.12));

  // portasciugamani con asciugamani rosa, cesto, pianta, tappetino, porta
  const tr = put(new Node(), -W + 0.05, 1.15, 1.2); tr.rotation = [0, Math.PI / 2, 0];
  tr.add(mesh(cylinder(0.012, 0.012, 0.7, 10), tap).at(0, 0, 0.08).rot(0, 0, Math.PI / 2));
  tr.add(box(0.5, 0.6, 0.05, '#f2b8c3', 0.3).at(0, -0.25, 0.1));
  tr.add(box(0.5, 0.04, 0.055, '#f7d4da', 0.4).at(0, -0.45, 0.103));
  put(mesh(cylinder(0.2, 0.17, 0.42, 20), mat('#e4c7a6', { rough: 0.95 })), -W + 0.35, 0, 0.45); solid(-W + 0.35, 0.45, 0.42, 0.42);
  put(box(0.3, 0.06, 0.3, '#f8f1ec', 0.4), -W + 0.35, 0.44, 0.45);
  put(mesh(cylinder(0.16, 0.13, 0.3, 18), mat('#ffffff')), W - 0.35, 0, 1.6);
  for (let i = 0; i < 8; i++) put(mesh(sphere(12, 10), mat(i % 2 ? '#8db08a' : '#a3c49b')), W - 0.35 + Math.cos(i * 0.8) * 0.12, 0.5 + (i % 3) * 0.14, 1.6 + Math.sin(i * 0.8) * 0.12).sc(0.08, 0.2, 0.08).rot(0, 0, Math.cos(i) * 0.5);
  solid(W - 0.35, 1.6, 0.36, 0.36);
  put(mesh(disc(0.55, 48), mat('#f6cfd3'), false), vx, 0.006, -D + 1.05).sc(1.3, 1, 0.7);
  put(mesh(disc(0.9, 48), mat('#f9e1dc'), false), 0.1, 0.005, 0.6).sc(1.2, 1, 0.8);
  const door = put(new Node(), 0.6, 0, D - 0.02);
  door.add(box(0.9, 2.05, 0.06, '#fffaf5', 0.1).at(0, 1.025, 0));
  door.add(mesh(sphere(10, 8), mat('#d9b98c')).at(0.34, 1.0, -0.05).sc(0.035));
  // lampada a parete sopra lo specchio
  put(box(0.9, 0.05, 0.08, '#fffaf2', 0.4, { unlit: true }), vx, 2.45, -D + 0.08);

  return {
    root, colliders,
    interactables: [],
    bounds: { minX: -W + 0.25, maxX: W - 0.25, minZ: -D + 0.25, maxZ: D - 0.25 },
    camBounds: { minX: -W + 0.15, maxX: W - 0.15, minZ: -D + 0.15, maxZ: D - 0.15, maxY: H - 0.1 },
    spawn: [0.1, 0, 0.2], spawnYaw: Math.PI,
    // punti della scena: dove sta la protagonista davanti alla ring light, e dove sta il telefono
    spots: { routine: [0.75, 0, -1.02], phone: [1.45, 1.72, -1.45], products: [-0.3, 1.0, -1.6] },
    shadowBox: { center: [0, 1, 0], size: 3.4 },
  };
}
