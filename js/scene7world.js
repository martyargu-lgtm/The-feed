// SCENA 7 – La camera da letto della protagonista, di sera (Post 5 dell'utente).
// Pareti crema, armadio a sinistra, letto al centro con testiera color cuoio arrotondata, due comodini con le lampade
// a fungo (luce soffusa), mensola con piante e libri, specchio ad arco appoggiato a destra, tappeto chiaro.
// Sulla parete di fondo, in alto a sinistra, le Polaroid dei personaggi conosciuti (Caso B).
import { Node, mesh, mat, rbox, plane, cylinder, sphere, sphereCap, disc, tube, Geometry } from './m3d.js';

export const BR = {
  W: 2.6, D: 2.4, H: 2.75,
  bed: [0.1, 0, -1.3],
  nsL: [-1.08, 0, -2.13], nsR: [1.28, 0, -2.13],
  // zona delle polaroid sulla parete di fondo (centro), come nel Post 5: in alto a sinistra sopra il comodino
  wall: { x: -1.0, y: 1.86, z: -2.4 + 0.012 },
  spawn: [0.6, 0, 0.45],
};

const box = (w, h, d, col, r = 0.1, o = {}) => mesh(rbox(w, h, d, r), mat(col, o));
const quadXY = (w, h) => new Geometry([-w / 2, -h / 2, 0, w / 2, -h / 2, 0, -w / 2, h / 2, 0, w / 2, h / 2, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 0, 1, 0, 0, 1, 1, 1], [0, 1, 2, 2, 1, 3]);
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); c._ver = 1; return c; };

// forma piatta ad arco (rettangolo con semicerchio in alto), nel piano xy, base a y = 0
function archGeo(w, h, seg = 28) {
  const r = w / 2, hs = h - r, pts = [[r, 0], [r, hs]];
  for (let i = 1; i < seg; i++) { const a = i / seg * Math.PI; pts.push([Math.cos(a) * r, hs + Math.sin(a) * r]); }
  pts.push([-r, hs], [-r, 0]);
  const pos = [0, h * 0.45, 0], nrm = [0, 0, 1], uv = [0.5, 0.45], idx = [];
  for (const [x, y] of pts) { pos.push(x, y, 0); nrm.push(0, 0, 1); uv.push(x / w + 0.5, y / h); }
  for (let i = 1; i < pts.length; i++) idx.push(0, i, i + 1);
  idx.push(0, pts.length, 1);
  return new Geometry(pos, nrm, uv, idx);
}
// contorno dell'arco (per la cornice a tubo)
function archLine(w, h, seg = 28) {
  const r = w / 2, hs = h - r, pts = [[r, 0, 0], [r, hs, 0]];
  for (let i = 1; i < seg; i++) { const a = i / seg * Math.PI; pts.push([Math.cos(a) * r, hs + Math.sin(a) * r, 0]); }
  pts.push([-r, hs, 0], [-r, 0, 0]);
  return pts;
}

// alone caldo della lampada: disco trasparente con sfumatura radiale (luce soffusa sulla parete)
function glowSprite(size, color = '255,214,160', alpha = 0.55) {
  const tex = canvasTex(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, `rgba(${color},${alpha})`); g.addColorStop(0.45, `rgba(${color},${alpha * 0.45})`); g.addColorStop(1, `rgba(${color},0)`);
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
  const m = mesh(quadXY(size, size), mat('#ffffff', { map: tex, unlit: true, opacity: 0.99, double: true }), false);
  m.mesh.castShadow = false; return m;
}

// lampada a fungo color cuoio (Post 5) con la luce accesa sotto il cappello
export function mushroomLamp() {
  const g = new Node(), tan = mat('#d29d79', { rough: 0.6 });
  g.add(mesh(cylinder(0.075, 0.085, 0.025, 24), tan).at(0, 0, 0));
  g.add(mesh(cylinder(0.014, 0.014, 0.3, 10), tan).at(0, 0.02, 0));
  const shade = mesh(sphereCap(Math.PI / 2, 32, 10), mat('#d6a27e', { rough: 0.55, double: true })); shade.position = [0, 0.3, 0]; shade.scale = [0.17, 0.11, 0.17]; g.add(shade);
  const bulb = mesh(sphere(14, 10), mat('#fff1d6', { unlit: true })); bulb.position = [0, 0.3, 0]; bulb.scale = [0.05, 0.035, 0.05]; bulb.mesh.castShadow = false; g.add(bulb);
  // l'interno del cappello illuminato
  const inner = mesh(disc(0.165, 32), mat('#ffe7c2', { unlit: true, double: true }), false); inner.position = [0, 0.299, 0]; inner.rotation = [Math.PI, 0, 0]; g.add(inner);
  return g;
}

// comodino a due cassetti (Post 5)
function nightstand() {
  const g = new Node();
  g.add(box(0.56, 0.5, 0.42, '#ecd3be', 0.05).at(0, 0.31, 0));
  for (const y of [0.2, 0.42]) {
    g.add(box(0.5, 0.18, 0.01, '#e4c6ae', 0.2).at(0, y, 0.212));
    g.add(box(0.14, 0.022, 0.02, '#c69a7b', 0.4).at(0, y + 0.03, 0.222));
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(mesh(cylinder(0.018, 0.014, 0.06, 8), mat('#b88763')).at(sx * 0.22, 0.0, sz * 0.15));
  return g;
}

// telefono appoggiato (schermo spento, nero)
function lyingPhone() {
  const g = new Node();
  g.add(box(0.075, 0.009, 0.155, '#1d1c1c', 0.3));
  g.add(mesh(rbox(0.067, 0.002, 0.146, 0.3), mat('#2e3440', { spec: 0.4, shin: 60 })).at(0, 0.005, 0));
  return g;
}

// pianta ricadente in vaso (pothos)
function trailingPlant(rnd) {
  const g = new Node();
  g.add(mesh(cylinder(0.075, 0.06, 0.13, 16), mat('#e9d6c3')).at(0, 0, 0));
  const leaf = [mat('#6f8a5e'), mat('#89a273'), mat('#5f7a52')];
  for (let s = 0; s < 6; s++) {
    const a = s / 6 * Math.PI * 2, len = 0.25 + rnd() * 0.35;
    for (let i = 0; i < 9; i++) {
      const t = i / 8, x = Math.cos(a) * (0.06 + t * 0.06), z = Math.sin(a) * (0.06 + t * 0.05) + 0.03, y = 0.14 - t * len + Math.sin(t * 3) * 0.02;
      g.add(mesh(sphere(8, 6), leaf[(s + i) % 3]).at(x, y, z).sc(0.03, 0.022, 0.012).rot(0, a, 0.6));
    }
  }
  for (let i = 0; i < 7; i++) g.add(mesh(sphere(8, 6), leaf[i % 3]).at(Math.cos(i) * 0.05, 0.17 + (i % 2) * 0.03, Math.sin(i) * 0.04).sc(0.035, 0.025, 0.02));
  return g;
}

export function buildNightRoom() {
  const root = new Node();
  const { W, D, H } = BR;
  const colliders = [];
  const solid = (x, z, w, d) => colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  const put = (n, x, y, z) => { n.at(x, y, z); root.add(n); return n; };
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  // pavimento beige grigio con listelli, pareti crema (la sinistra un poco più scura come nel Post 5)
  put(mesh(plane(W * 2, D * 2), mat('#cdb9a7', { rough: 0.9 }), false), 0, 0, 0);
  for (let i = -5; i <= 5; i++) put(mesh(plane(0.01, D * 2), mat('#c2ad9b'), false), i * 0.48, 0.002, 0);
  const back = mat('#f3e6dc'), side = mat('#ecd8ca');
  put(mesh(rbox(W * 2 + 0.2, H, 0.12, 0.05), back, false), 0, H / 2, -D - 0.06);
  put(mesh(rbox(W * 2 + 0.2, H, 0.12, 0.05), back, false), 0, H / 2, D + 0.06);
  put(mesh(rbox(0.12, H, D * 2 + 0.2, 0.05), side, false), -W - 0.06, H / 2, 0);
  put(mesh(rbox(0.12, H, D * 2 + 0.2, 0.05), mat('#efdfd3'), false), W + 0.06, H / 2, 0);
  const sk = mat('#e9d6c6');
  put(mesh(rbox(W * 2, 0.08, 0.02, 0.2), sk, false), 0, 0.04, -D + 0.01);
  put(mesh(rbox(0.02, 0.08, D * 2, 0.2), sk, false), W - 0.01, 0.04, 0);

  // tappeto chiaro sotto il letto
  put(mesh(rbox(2.7, 0.012, 2.6, 0.06), mat('#e5d3c1', { rough: 1 }), false), BR.bed[0], 0.006, -0.95);

  // ---------- letto (testiera cuoio arrotondata, lenzuola crema, cuscini bianchi, cuscino verde) ----------
  const bed = put(new Node(), ...BR.bed);
  const leather = '#c8977a';
  const hb = new Node(); hb.position = [0, 0.18, -0.98]; bed.add(hb);
  hb.add(mesh(rbox(1.78, 1.12, 0.12, 0.4), mat(leather, { rough: 0.55 })).at(0, 0.56, 0));
  hb.add(mesh(rbox(1.6, 0.94, 0.03, 0.4), mat('#c08d70', { rough: 0.55 })).at(0, 0.53, 0.06));
  bed.add(box(1.76, 0.3, 2.06, leather, 0.08).at(0, 0.17, 0.02));
  bed.add(box(1.66, 0.2, 1.96, '#f5ebe2', 0.25).at(0, 0.4, 0.02));
  bed.add(box(1.72, 0.12, 1.42, '#e8d5bf', 0.3).at(0, 0.5, 0.3));
  bed.add(box(1.74, 0.07, 0.26, '#f3e8dc', 0.4).at(0, 0.56, -0.38));
  for (const sx of [-1, 1]) bed.add(box(0.7, 0.2, 0.36, '#f8f0e8', 0.5).at(sx * 0.4, 0.62, -0.74).rot(-0.32, 0, 0));
  bed.add(box(0.84, 0.2, 0.14, '#84906a', 0.5).at(0, 0.6, -0.5).rot(-0.25, 0, 0));
  solid(BR.bed[0], BR.bed[2] + 0.02, 1.82, 2.15);

  // ---------- comodini e lampade accese ----------
  const lamps = [], stands = [];
  for (const P of [BR.nsL, BR.nsR]) {
    const ns = put(nightstand(), ...P); solid(P[0], P[2], 0.6, 0.48); stands.push(ns);
    const lp = mushroomLamp(); lp.position = [0, 0.56, -0.03]; ns.add(lp); lamps.push([P[0], 0.86, P[2]]);
    // alone caldo sulla parete dietro la lampada e cerchio di luce sul piano
    put(glowSprite(1.25), P[0], 0.95, -D + 0.02);
    const pool = glowSprite(0.7, '255,226,180', 0.45); pool.rotation = [-Math.PI / 2, 0, 0]; pool.position = [0, 0.563, 0]; ns.add(pool);
  }
  // il telefono sul comodino di destra (Caso B: si prende con Interagisci)
  const phone = lyingPhone(); phone.position = [0.13, 0.565, 0.06]; phone.rotation = [0, -0.35, 0];
  stands[1].add(phone);

  // ---------- armadio sulla parete sinistra (ante alte, maniglie verticali) ----------
  const wr = put(new Node(), -W + 0.33, 0, -0.35);
  wr.add(box(0.62, 2.35, 2.3, '#ead3c3', 0.04).at(0, 1.2, 0));
  wr.add(box(0.03, 2.2, 2.2, '#e3c9b7', 0.1).at(0.315, 1.2, 0));
  for (const z of [-0.55, 0, 0.55]) wr.add(box(0.012, 2.15, 0.012, '#d2b39f', 0.3).at(0.335, 1.2, z));
  for (const z of [-0.08, 0.08, -0.63, 0.47]) wr.add(box(0.03, 0.42, 0.03, '#c69a7b', 0.4).at(0.35, 1.18, z));
  wr.add(box(0.6, 0.06, 2.28, '#e0c4b0', 0.1).at(0, 0.04, 0));
  solid(-W + 0.33, -0.35, 0.68, 2.34);

  // ---------- mensola con piante, libri e diffusore (parete di fondo, a destra) ----------
  const sh = put(new Node(), 1.9, 1.48, -D + 0.13);
  sh.add(box(0.95, 0.04, 0.24, '#d8b398', 0.2));
  const pl = trailingPlant(rnd); pl.position = [-0.15, 0.02, 0]; sh.add(pl);
  [['#6f8a5e', 0.26], ['#a8b48a', 0.22], ['#c9a88a', 0.24]].forEach(([c, h], i) => sh.add(box(0.045, h, 0.16, c, 0.15).at(0.18 + i * 0.05, 0.02 + h / 2, 0).rot(0, 0, i === 2 ? -0.18 : 0)));
  sh.add(mesh(cylinder(0.035, 0.05, 0.13, 14), mat('#b3764d', { spec: 0.3, shin: 50 })).at(-0.36, 0.02, 0));
  for (let i = 0; i < 5; i++) sh.add(mesh(cylinder(0.004, 0.004, 0.26, 5), mat('#6b4a33')).at(-0.36 + (i - 2) * 0.008, 0.14, 0).rot(0, 0, (i - 2) * 0.12));

  // ---------- specchio ad arco appoggiato alla parete destra ----------
  const mr = put(new Node(), W - 0.16, 0, -0.15); mr.rotation = [0, -Math.PI / 2, 0];
  const mirror = new Node(); mirror.rotation = [-0.06, 0, 0]; mr.add(mirror);
  mirror.add(mesh(archGeo(0.66, 1.9), mat('#dfe5e4', { spec: 0.5, shin: 80 }), false).at(0, 0.02, 0));
  mirror.add(mesh(tube(archLine(0.69, 1.93), 0.028, 10), mat('#c48a64', { rough: 0.5 })).at(0, 0.005, 0));
  solid(W - 0.16, -0.15, 0.3, 0.8);

  return {
    root, colliders, lamps,
    interactables: [],
    bounds: { minX: -W + 0.75, maxX: W - 0.3, minZ: -D + 0.3, maxZ: D - 0.25 },
    camBounds: { minX: -W + 0.12, maxX: W - 0.12, minZ: -D + 0.12, maxZ: D - 0.12, maxY: H - 0.1 },
    spawn: BR.spawn.slice(), spawnYaw: Math.PI,
    shadowBox: { center: [0, 1, -0.6], size: 4.4 },
    camDist: 2.0, camY: 1.3,   // stanza piccola: telecamera più vicina
    clear: '#e9d8cc',
    phonePos: [BR.nsR[0] + 0.13, 0.6, BR.nsR[2] + 0.06],
  };
}

// polaroid 3D da appendere: cornice bianca con la foto (selfie) e un pezzetto di nastro adesivo
export function wallPolaroid(img) {
  const g = new Node();
  g.add(box(0.27, 0.32, 0.012, '#fdfbf7', 0.1).at(0, 0, 0));
  // REVISIONE (30/11 bis): faccia anteriore piatta sopra la cornice (copre la cucitura verticale in mezzo)
  g.add(mesh(quadXY(0.262, 0.316), mat('#fdfbf7', { rough: 0.9 }), false).at(0, 0, 0.0062));
  const tex = canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#f6dfe1'; c.fillRect(0, 0, w, h); if (img) c.drawImage(img, 0, 0, w, h); });
  g.add(mesh(quadXY(0.23, 0.23), mat('#ffffff', { map: tex, rough: 0.6 }), false).at(0, 0.03, 0.0065));
  g.add(box(0.09, 0.03, 0.004, '#f3d9a8', 0.2).at(0, 0.16, 0.008).rot(0, 0, 0.12));
  return g;
}
// posizioni armoniose delle polaroid sulla parete (da una a quattro), centrate nella zona del Post 5
export function wallLayout(n) {
  const { x, y } = BR.wall;
  const L = {
    1: [[0, 0, -0.04]],
    2: [[-0.2, 0.08, -0.06], [0.16, -0.12, 0.05]],                                  // come nel Post 5: in diagonale
    3: [[-0.3, 0.1, -0.06], [0.04, -0.1, 0.04], [0.36, 0.1, -0.03]],
    4: [[-0.2, 0.17, -0.05], [0.18, 0.2, 0.04], [-0.18, -0.2, 0.03], [0.2, -0.17, -0.06]],
  }[Math.max(1, Math.min(4, n))];
  return L.map(([dx, dy, rz]) => ({ pos: [x + dx, y + dy, BR.wall.z], rz }));
}
