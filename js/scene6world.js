// SCENA 6 – la cucina della nonna (Fig. 4, 10–13) e gli oggetti 3D della cena:
// pareti beige pesca, mobili color prugna, piastrelle con i fiorellini grigi, cucina a gas crema con il forno,
// frigorifero crema, cassettiera con la pianta, tavolo con la tovaglia a quadretti e sedie marrone scuro, porta d'ingresso.
// Oggetti: ricettario della nonna (Fig. 5–6), ingredienti (Fig. 7–8), teglia, lasagna, piatti, bicchieri, posate.
import { Node, mesh, mat, rbox, plane, cylinder, sphere, disc, tube, lathe, torus, Geometry } from './m3d.js';

export const NK = {
  W: 3.0, D: 2.6, H: 2.7,
  table: [-0.7, 0, 0.35], TW: 1.6, TD: 0.95, TH: 0.76,
  stove: [1.2, 0, -2.29],
  door: { x: 3.0, z: 1.25, w: 0.95, h: 2.1 },
  spots: {
    start: [0.75, 0, -1.25], nonna: [1.65, 0, -1.4],
    // Fig. 10–12: la nonna accanto al frigorifero, le ragazze davanti alla cucina
    nonnaFrigo: [-0.25, 0, -1.55], meStove: [0.85, 0, -1.35], matildeStove: [1.55, 0, -1.3],
    meDoor: [2.35, 0, 1.25], matildeOut: [3.75, 0, 1.25], matildeIn: [2.95, 0, 1.25],
    // a tavola (Fig. 13): nonna, protagonista, cugina sedute dietro al tavolo, rivolte verso la telecamera
    seats: [[-1.25, 0, -0.33], [-0.7, 0, -0.33], [-0.15, 0, -0.33]],
  },
  SEAT: 0.47,
};
const box = (w, h, d, col, r = 0.1, o = {}) => mesh(rbox(w, h, d, r), mat(col, o));
const quadXY = (w, h) => new Geometry([-w / 2, -h / 2, 0, w / 2, -h / 2, 0, -w / 2, h / 2, 0, w / 2, h / 2, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 0, 1, 0, 0, 1, 1, 1], [0, 1, 2, 2, 1, 3]);
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---------- texture disegnate ----------
// tovaglia a quadretti marrone rosato e crema (Fig. 4)
export function ginghamTex(a = '#b8735f', b = '#ecd2b8', n = 16) {
  const c = canvas(512, 512), g = c.getContext('2d'), s = 512 / n;
  g.fillStyle = b; g.fillRect(0, 0, 512, 512);
  g.globalAlpha = 0.55; g.fillStyle = a;
  for (let i = 0; i < n; i += 2) { g.fillRect(i * s, 0, s, 512); g.fillRect(0, i * s, 512, s); }
  g.globalAlpha = 1;
  for (let i = 0; i < n; i += 2) for (let j = 0; j < n; j += 2) g.fillRect(i * s, j * s, s, s);
  return c;
}
// piastrelle chiare con i fiorellini grigi (paraschizzi)
function tileTex() {
  const c = canvas(512, 256), g = c.getContext('2d');
  g.fillStyle = '#ecdcca'; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = '#d9c5b1'; g.lineWidth = 3;
  for (let x = 0; x <= 512; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  for (let y = 0; y <= 256; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.fillStyle = '#a6a09d';
  for (let x = 32; x < 512; x += 64) for (let y = 32; y < 256; y += 64) {
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 5.5, 5.5, 0, 0, 7); g.fill(); }
    g.fillStyle = '#ecdcca'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); g.fillStyle = '#a6a09d';
  }
  return c;
}

// ---------- arredi ----------
function chair() {
  const g = new Node(), w = mat('#5b3a3a', { rough: 0.7 });
  g.add(mesh(rbox(0.44, 0.05, 0.42, 0.15), w).at(0, NK.SEAT - 0.025, 0));
  for (const [x, z] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) g.add(mesh(cylinder(0.02, 0.02, NK.SEAT - 0.04, 10), w).at(x, 0, z));
  for (const x of [-0.19, 0.19]) g.add(mesh(cylinder(0.022, 0.022, 0.52, 10), w).at(x, NK.SEAT, -0.19));
  g.add(mesh(rbox(0.44, 0.13, 0.04, 0.3), w).at(0, NK.SEAT + 0.42, -0.19));
  g.add(mesh(rbox(0.38, 0.04, 0.03, 0.3), w).at(0, NK.SEAT + 0.22, -0.19));
  return g;
}
function plantPot(s = 1, leaf = '#7c8048') {
  const g = new Node();
  g.add(mesh(lathe([[0, 0], [0.1, 0], [0.13, 0.2], [0.135, 0.21], [0, 0.21]], 24), mat('#d6b089')).sc(s, s, s));
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4, t = 0.3 + (i % 3) * 0.25, h = (0.25 + (i % 4) * 0.06) * s;
    const tip = [Math.sin(a) * Math.sin(t) * h, 0.2 * s + Math.cos(t) * h, Math.cos(a) * Math.sin(t) * h];
    g.add(mesh(tube([[0, 0.18 * s, 0], [tip[0] / 2, (0.2 * s + tip[1]) / 2 + 0.03, tip[2] / 2], tip], 0.006 * s, 5, 6), mat('#6b6a3a'), false));
    g.add(mesh(sphere(10, 8), mat(i % 2 ? leaf : '#8e9157'), false).at(...tip).rot(t * Math.cos(a), a, -t * Math.sin(a)).sc(0.06 * s, 0.11 * s, 0.015 * s));
  }
  return g;
}
// pothos che ricade (sopra il frigorifero)
function hangingPlant() {
  const g = new Node();
  g.add(mesh(lathe([[0, 0], [0.11, 0], [0.13, 0.16], [0, 0.16]], 22), mat('#d0a982')));
  const lf = mat('#7d8a45'), lf2 = mat('#93a056');
  for (let v = 0; v < 6; v++) {
    const a = v / 6 * Math.PI * 2, pts = [];
    for (let k = 0; k <= 6; k++) pts.push([Math.cos(a) * (0.1 + k * 0.03), 0.15 - k * k * 0.012, Math.sin(a) * (0.1 + k * 0.03)]);
    g.add(mesh(tube(pts, 0.005, 5, 14), mat('#6b6a3a'), false));
    pts.forEach((p, k) => { if (k) g.add(mesh(sphere(8, 6), k % 2 ? lf : lf2, false).at(p[0], p[1], p[2]).rot(0.4, a, 0.3).sc(0.045, 0.055, 0.012)); });
  }
  return g;
}

export function buildNonnaKitchen() {
  const root = new Node(), { W, D, H } = NK, colliders = [];
  const solid = (x, z, w, d) => colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  const put = (n, x, y, z) => { n.at(x, y, z); root.add(n); return n; };

  // pavimento a piastrelle chiare e pareti beige pesca
  put(mesh(plane(W * 2 + 3, D * 2), mat('#dcb698', { rough: 0.85 }), false), 1.5, 0, 0);
  for (let i = -6; i <= 6; i++) put(mesh(plane(W * 2, 0.012), mat('#cda283'), false), 0, 0.002, i * 0.42);
  for (let i = -7; i <= 7; i++) put(mesh(plane(0.012, D * 2), mat('#cda283'), false), i * 0.42, 0.002, 0);
  const wall = mat('#ebc7a5'), wall2 = mat('#e6bf9c');
  put(mesh(quadXY(W * 2, H), wall, false), 0, H / 2, -D);
  put(mesh(quadXY(W * 2, H), wall, false).rot(0, Math.PI, 0), 0, H / 2, D);
  put(mesh(quadXY(D * 2, H), wall2, false).rot(0, Math.PI / 2, 0), -W, H / 2, 0);
  // parete destra con l'apertura della porta d'ingresso
  const dr = NK.door, z0 = dr.z - dr.w / 2, z1 = dr.z + dr.w / 2;
  put(mesh(quadXY(z0 + D, H), wall2, false).rot(0, -Math.PI / 2, 0), W, H / 2, (-D + z0) / 2);
  put(mesh(quadXY(D - z1, H), wall2, false).rot(0, -Math.PI / 2, 0), W, H / 2, (z1 + D) / 2);
  put(mesh(quadXY(dr.w, H - dr.h), wall2, false).rot(0, -Math.PI / 2, 0), W, (H + dr.h) / 2, dr.z);
  put(mesh(quadXY(W * 2 + 3, D * 2), mat('#f3e3d1', { unlit: true }), false).rot(Math.PI / 2, 0, 0), 1.5, H, 0);
  // battiscopa
  put(box(W * 2, 0.09, 0.025, '#d7ad8c', 0.2), 0, 0.045, -D + 0.012);
  put(box(0.025, 0.09, D * 2, '#d7ad8c', 0.2), -W + 0.012, 0.045, 0);

  // ---- parete di fondo: piano di lavoro con i mobili prugna, cucina a gas crema, pensili, cappa ----
  const plum = '#7a4c4d', plumD = '#6a4142', top = '#dccdbd';
  const runX0 = -0.35, runX1 = 2.95, cz = -D + 0.31, st = NK.stove[0];
  const cab = (x0, x1) => {
    const w = x1 - x0, x = (x0 + x1) / 2;
    put(box(w, 0.86, 0.6, plum, 0.05), x, 0.43, cz);
    const n = Math.max(1, Math.round(w / 0.5));
    for (let i = 0; i < n; i++) {
      const dx = x0 + (i + 0.5) * w / n;
      put(box(w / n - 0.04, 0.72, 0.02, plumD, 0.15), dx, 0.45, cz + 0.305);
      put(mesh(sphere(10, 8), mat('#5a3536')), dx + (i % 2 ? -1 : 1) * (w / n / 2 - 0.08), 0.7, cz + 0.33).sc(0.018);
    }
  };
  cab(runX0, st - 0.33); cab(st + 0.33, runX1);
  put(box(runX1 - runX0, 0.04, 0.64, top, 0.1, { rough: 0.5 }), (runX0 + runX1) / 2, 0.88, cz);
  solid((runX0 + runX1) / 2, cz, runX1 - runX0, 0.66);
  // paraschizzi a piastrelle
  const tiles = mat('#ffffff', { map: tileTex(), rough: 0.6 });
  put(mesh(quadXY(runX1 - runX0, 0.66), tiles, false), (runX0 + runX1) / 2, 0.9 + 0.33, -D + 0.005);
  // cucina a gas crema: quattro manopole, finestra del forno scura (con lo sportello apribile)
  const stove = put(new Node(), st, 0, cz);
  const cream = '#ecdcc3';
  // corpo della cucina come guscio: il vano del forno è una vera cavità (scura, profonda) dove la lasagna si vede sulla griglia
  const OY0 = 0.15, OY1 = 0.59, OW = 0.54, OZ0 = -0.27, OZ1 = 0.31;   // vano: da OY0 a OY1 in altezza, largo OW, profondo da OZ0 a OZ1
  // ogni pezzo ha la facciata piatta davanti (niente cuciture di luce)
  const shell = (w, h, d, x, y, z, col = cream) => { stove.add(mesh(rbox(w, h, d, 0.06), mat(col), false).at(x, y, z)); if (z + d / 2 > 0.28) stove.add(mesh(quadXY(w - 0.012, h - 0.012), mat(col), false).at(x, y, z + d / 2 + 0.001)); };
  shell(0.66, 0.9 - OY1, 0.62, 0, (0.9 + OY1) / 2, 0);                 // parte alta (comandi e piano cottura)
  shell(0.66, OY0, 0.62, 0, OY0 / 2, 0);                                 // zoccolo
  shell((0.66 - OW) / 2, OY1 - OY0, 0.62, -(OW / 2 + (0.66 - OW) / 4), (OY0 + OY1) / 2, 0);   // fianchi
  shell((0.66 - OW) / 2, OY1 - OY0, 0.62, OW / 2 + (0.66 - OW) / 4, (OY0 + OY1) / 2, 0);
  shell(OW, OY1 - OY0, 0.04, 0, (OY0 + OY1) / 2, OZ0 - 0.02);           // schiena
  stove.add(mesh(quadXY(0.62, 0.9 - OY1 - 0.02), mat(cream), false).at(0, (0.9 + OY1) / 2, 0.311));   // fronte piatto (niente cuciture di luce)
  stove.add(box(0.66, 0.03, 0.62, '#e2cfb5', 0.2).at(0, 0.9, 0));
  for (const [dx, dz] of [[-0.15, -0.12], [0.15, -0.12], [-0.15, 0.12], [0.15, 0.12]]) stove.add(mesh(torus(0.065, 0.008, 20, 6), mat('#4a3f3a'), false).at(dx, 0.925, dz));
  for (let i = 0; i < 4; i++) stove.add(mesh(cylinder(0.028, 0.028, 0.03, 16), mat('#c9b298')).at(-0.21 + i * 0.14, 0.8, 0.31).rot(Math.PI / 2, 0, 0));
  stove.add(box(0.5, 0.035, 0.03, '#c9b298', 0.4).at(0, 0.66, 0.33));   // maniglia
  // interno del forno: pareti quasi nere, più chiare verso il fondo (prospettiva), con la luce calda quando è acceso
  const IN = {
    back: mesh(quadXY(OW, OY1 - OY0), mat('#2a211e', { unlit: true }), false).at(0, (OY0 + OY1) / 2, OZ0 + 0.001),
    top: mesh(quadXY(OW, OZ1 - OZ0), mat('#151110', { unlit: true }), false).at(0, OY1 - 0.001, (OZ0 + OZ1) / 2).rot(Math.PI / 2, 0, 0),
    floor: mesh(quadXY(OW, OZ1 - OZ0), mat('#1d1715', { unlit: true }), false).at(0, OY0 + 0.001, (OZ0 + OZ1) / 2).rot(-Math.PI / 2, 0, 0),
    left: mesh(quadXY(OZ1 - OZ0, OY1 - OY0), mat('#120e0d', { unlit: true }), false).at(-OW / 2 + 0.001, (OY0 + OY1) / 2, (OZ0 + OZ1) / 2).rot(0, Math.PI / 2, 0),
    right: mesh(quadXY(OZ1 - OZ0, OY1 - OY0), mat('#120e0d', { unlit: true }), false).at(OW / 2 - 0.001, (OY0 + OY1) / 2, (OZ0 + OZ1) / 2).rot(0, -Math.PI / 2, 0),
  };
  for (const m of Object.values(IN)) stove.add(m);
  // guide laterali e griglia metallica su cui appoggia la teglia
  const steel = mat('#8d8a88', { rough: 0.35, spec: 0.5, shin: 70 });
  const RACK_Y = 0.27;
  for (const sx of [-1, 1]) for (const y of [RACK_Y - 0.008, 0.42]) stove.add(mesh(rbox(0.012, 0.008, OZ1 - OZ0 - 0.04, 0.4), steel, false).at(sx * (OW / 2 - 0.008), y, (OZ0 + OZ1) / 2));
  const rack = new Node().at(0, RACK_Y, (OZ0 + OZ1) / 2 + 0.01); stove.add(rack);
  for (let i = 0; i < 9; i++) rack.add(mesh(cylinder(0.003, 0.003, OZ1 - OZ0 - 0.06, 6), steel, false).at(-OW / 2 + 0.03 + i * (OW - 0.06) / 8, 0, -(OZ1 - OZ0 - 0.06) / 2).rot(Math.PI / 2, 0, 0));
  for (const z of [-0.2, 0, 0.2]) rack.add(mesh(cylinder(0.003, 0.003, OW - 0.02, 6), steel, false).at(-(OW - 0.02) / 2, 0.003, z).rot(0, 0, -Math.PI / 2));
  stove.rackY = RACK_Y; stove.cavityZ = (OZ0 + OZ1) / 2 - 0.02;
  const cavity = IN.back; stove.cavity = cavity;
  // luce interna: le pareti si scaldano di arancio (il fondo più chiaro), la lampadina si accende
  const OFF = { back: '#2a211e', top: '#151110', floor: '#1d1715', left: '#120e0d', right: '#120e0d' };
  const ON = { back: '#7a4a2a', top: '#3c2618', floor: '#4f3220', left: '#33200f', right: '#33200f' };
  stove.setLight = (on) => { for (const [k, m] of Object.entries(IN)) m.mesh.mat = mat((on ? ON : OFF)[k], { unlit: true }); };
  const ovenLight = mesh(sphere(10, 8), mat('#ffe6b0', { unlit: true }), false).at(OW / 2 - 0.05, OY1 - 0.04, OZ0 + 0.06).sc(0.018); stove.add(ovenLight); ovenLight.visible = false;
  const ovenDoor = new Node().at(0, 0.13, 0.315); stove.add(ovenDoor);   // cerniera in basso
  // sportello: cornice crema e vetro scuro trasparente al centro (attraverso il vetro si vede l'interno)
  const frm = (w, h, x, y) => { ovenDoor.add(mesh(rbox(w, h, 0.03, 0.1), mat(cream), false).at(x, y, 0)); ovenDoor.add(mesh(quadXY(w - 0.006, h - 0.006), mat(cream), false).at(x, y, 0.0155)); };
  frm(0.6, 0.09, 0, 0.045); frm(0.6, 0.09, 0, 0.435); frm(0.07, 0.3, -0.265, 0.24); frm(0.07, 0.3, 0.265, 0.24);
  const glass = mesh(rbox(0.46, 0.3, 0.008, 0.2), mat('#3a2c27', { rough: 0.15, spec: 0.5, shin: 80, opacity: 0.32 }), false).at(0, 0.24, 0.004);
  ovenDoor.add(glass);
  ovenDoor.add(box(0.46, 0.03, 0.03, '#c9b298', 0.4).at(0, 0.44, 0.03));
  // pensili, cappa, mensola con i barattoli, barra con presina e utensili
  const upper = (x0, x1) => { const w = x1 - x0, x = (x0 + x1) / 2; put(box(w, 0.7, 0.34, plum, 0.05), x, 1.92, -D + 0.17); for (let i = 0; i < 2; i++) put(box(w / 2 - 0.03, 0.62, 0.02, plumD, 0.15), x0 + (i + 0.5) * w / 2, 1.92, -D + 0.345); };
  upper(-0.3, 0.55); upper(1.9, 2.95);
  put(box(0.76, 0.05, 0.42, '#e3cfb8', 0.2), st, 1.72, -D + 0.21);
  put(mesh(lathe([[0.38, 0], [0.36, 0.1], [0.16, 0.42], [0.14, 0.45], [0, 0.45]], 4), mat('#e3cfb8')), st, 1.74, -D + 0.21).rot(0, Math.PI / 4, 0).sc(1, 1, 0.55);
  put(box(0.22, 0.55, 0.2, '#e3cfb8', 0.1), st, 2.17, -D + 0.13);
  put(mesh(cylinder(0.008, 0.008, 0.82, 8), mat('#7b6650')).rot(0, 0, Math.PI / 2), 0.62, 1.46, -D + 0.05);
  put(box(0.09, 0.14, 0.03, '#b6624d', 0.5), 0.3, 1.36, -D + 0.06);
  put(mesh(sphere(10, 8), mat('#b6624d')), 0.3, 1.27, -D + 0.06).sc(0.07, 0.05, 0.02);
  put(mesh(cylinder(0.006, 0.006, 0.22, 6), mat('#8d8d8d')), 0.5, 1.24, -D + 0.05);
  put(mesh(sphere(10, 8), mat('#8d8d8d')), 0.5, 1.22, -D + 0.07).sc(0.04, 0.03, 0.03);
  put(mesh(cylinder(0.006, 0.006, 0.2, 6), mat('#6f6f6f')), 0.66, 1.26, -D + 0.05);
  put(box(0.06, 0.08, 0.008, '#6f6f6f', 0.3), 0.66, 1.24, -D + 0.05);
  put(plantPot(0.9), 0.05, 0.9, -D + 0.25);
  // ---- a sinistra: frigorifero crema con il pothos, cassettiera prugna con la pianta, mensola con i barattoli ----
  const fr = put(new Node(), -1.0, 0, -D + 0.36);
  fr.add(box(0.74, 1.9, 0.68, '#f4e7d7', 0.12).at(0, 0.95, 0));
  fr.add(mesh(quadXY(0.68, 1.84), mat('#f4e7d7'), false).at(0, 0.95, 0.341));
  fr.add(box(0.025, 0.4, 0.04, '#d8c4ad', 0.4).at(0.3, 1.2, 0.35));
  fr.add(box(0.025, 0.25, 0.04, '#d8c4ad', 0.4).at(0.3, 0.55, 0.35));
  fr.add(box(0.7, 0.01, 0.01, '#dfcdb9', 0.2).at(0, 0.85, 0.345));
  fr.add(hangingPlant().at(0.05, 1.9, 0));
  solid(-1.0, -D + 0.36, 0.78, 0.72);
  const dresser = put(new Node(), -2.3, 0, -D + 0.26);
  dresser.add(box(1.0, 0.82, 0.5, '#6e4546', 0.05).at(0, 0.41, 0));
  for (const y of [0.25, 0.58]) { dresser.add(box(0.44, 0.26, 0.02, '#5d393a', 0.15).at(-0.23, y, 0.255)); dresser.add(box(0.44, 0.26, 0.02, '#5d393a', 0.15).at(0.23, y, 0.255)); }
  dresser.add(plantPot(1.25).at(0.1, 0.82, 0));
  solid(-2.3, -D + 0.26, 1.04, 0.54);
  const shelf = put(new Node(), -2.15, 1.72, -D + 0.12);
  shelf.add(box(0.9, 0.04, 0.22, '#6e4546', 0.2));
  for (const [x, h] of [[-0.25, 0.2], [0.05, 0.16]]) {
    shelf.add(mesh(cylinder(0.07, 0.07, h, 20), mat('#efe5d8')).at(x, 0.02, 0));
    shelf.add(mesh(cylinder(0.073, 0.073, 0.03, 20), mat('#c7b4a2')).at(x, 0.02 + h, 0));
    shelf.add(mesh(sphere(10, 8), mat('#c7b4a2')).at(x, 0.05 + h, 0).sc(0.02));
  }
  put(plantPot(1.1), -2.75, 0, 1.9); solid(-2.75, 1.9, 0.4, 0.4);
  // tappeto grigio davanti alla cucina (Fig. 11)
  put(mesh(rbox(1.9, 0.01, 0.85, 0.3), mat('#948782', { rough: 0.95 }), false), 1.15, 0.005, -1.35);

  // ---- tavolo con la tovaglia a quadretti e le sedie ----
  const T = NK.table, tb = put(new Node(), T[0], 0, T[2]);
  const wood = mat('#5b3a3a', { rough: 0.7 });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) tb.add(mesh(cylinder(0.03, 0.03, NK.TH - 0.03, 10), wood).at(x * (NK.TW / 2 - 0.08), 0, z * (NK.TD / 2 - 0.08)));
  const cloth = mat('#ffffff', { map: ginghamTex(), rough: 0.9, double: true });
  const CT = NK.TH, ov = 0.22, cw = NK.TW + 0.06, cd = NK.TD + 0.06;
  tb.add(box(NK.TW, 0.03, NK.TD, '#6a4545', 0.1).at(0, CT - 0.035, 0));
  const top2 = mesh(plane(cw, cd), cloth, false); top2.at(0, CT + 0.001, 0); tb.add(top2);
  for (const [w, x, z, ry] of [[cw, 0, cd / 2, 0], [cw, 0, -cd / 2, Math.PI], [cd, cw / 2, 0, Math.PI / 2], [cd, -cw / 2, 0, -Math.PI / 2]]) tb.add(mesh(quadXY(w, ov), cloth, false).at(x, CT - ov / 2, z).rot(0, ry, 0));
  solid(T[0], T[2], NK.TW + 0.1, NK.TD + 0.1);
  const chairs = NK.spots.seats.map(p => { const c = put(chair(), p[0], 0, p[2] - 0.05); return c; });
  const endChair = put(chair(), T[0] - NK.TW / 2 - 0.3, 0, T[2]); endChair.rotation = [0, Math.PI / 2, 0];
  colliders.push({ minX: T[0] - NK.TW / 2 - 0.55, maxX: T[0] + NK.TW / 2, minZ: -0.65, maxZ: 1.0 });

  // ---- porta d'ingresso (parete destra): telaio, anta apribile (cerniera verso il fondo), pianerottolo fuori ----
  const dn = put(new Node(), W, 0, dr.z);
  for (const s of [-1, 1]) dn.add(box(0.1, dr.h + 0.06, 0.08, '#f2e4d2', 0.2).at(-0.02, (dr.h + 0.06) / 2, s * (dr.w / 2 + 0.04)));
  dn.add(box(0.1, 0.08, dr.w + 0.16, '#f2e4d2', 0.2).at(-0.02, dr.h + 0.04, 0));
  const leaf = new Node().at(-0.03, 0, -dr.w / 2); dn.add(leaf);   // cerniera sul lato verso il fondo
  leaf.add(box(0.05, dr.h, dr.w - 0.02, '#8a5a56', 0.05).at(0, dr.h / 2, dr.w / 2));
  for (const y of [0.55, 1.45]) leaf.add(box(0.012, 0.62, dr.w - 0.24, '#7a4c4a', 0.15).at(-0.028, y, dr.w / 2));
  leaf.add(mesh(sphere(10, 8), mat('#d8b56f', { spec: 0.4, shin: 60 })).at(-0.05, 1.0, dr.w - 0.12).sc(0.03));
  // fuori: pianerottolo con pareti chiare e una lampada calda
  const out = put(new Node(), W + 1.0, 0, dr.z);
  out.add(mesh(quadXY(2.4, H), mat('#efdcc6'), false).at(0.9, H / 2, 0).rot(0, -Math.PI / 2, 0));
  out.add(mesh(quadXY(2.0, H), mat('#e9d3bb'), false).at(0, H / 2, -1.1));
  out.add(mesh(quadXY(2.0, H), mat('#e9d3bb'), false).at(0, H / 2, 1.1).rot(0, Math.PI, 0));
  out.add(mesh(sphere(14, 10), mat('#fff3dc', { unlit: true }), false).at(0.85, 2.2, 0).sc(0.09, 0.09, 0.05));
  colliders.push({ minX: W - 0.05, maxX: W + 3, minZ: -D, maxZ: D });   // la protagonista non esce

  return {
    root, colliders, interactables: [],
    bounds: { minX: -W + 0.25, maxX: W - 0.25, minZ: -D + 0.3, maxZ: D - 0.3 },
    camBounds: { minX: -W + 0.15, maxX: W - 0.15, minZ: -D + 0.15, maxZ: D - 0.15, maxY: H - 0.1 },
    spawn: NK.spots.start, spawnYaw: 0,
    shadowBox: { center: [0, 1, -0.6], size: 4.4 },
    clear: '#ebc7a5',
    camDist: 2.3, pitchMax: 0.25, camY: 1.36,
    stove, ovenDoor, ovenLight, doorLeaf: leaf, chairs, tableNode: tb,
  };
}

// ======================================================================
// OGGETTI DELLA CENA
// ======================================================================
const bowlGeo = lathe([[0, 0], [0.05, 0], [0.065, 0.006], [0.085, 0.035], [0.095, 0.058], [0.098, 0.062], [0.092, 0.062], [0.082, 0.04], [0.062, 0.016], [0, 0.014]], 40);
function spoon() {
  const g = new Node(), w = mat('#b07a4c', { rough: 0.6 });
  g.add(mesh(tube([[0, 0, 0], [0.09, 0.06, 0], [0.17, 0.1, 0]], 0.008, 8, 8), w));
  g.add(mesh(sphere(12, 8), w).at(-0.01, -0.004, 0).sc(0.032, 0.012, 0.024));
  return g;
}
function lumps(g, cols, r, n, y, seed = 1, sz = 0.012) {
  let s = seed; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r;
    g.add(mesh(sphere(8, 6), mat(cols[i % cols.length], { rough: 0.7 }), false).at(Math.cos(a) * d, y, Math.sin(a) * d).sc(sz * (0.7 + rnd() * 0.6), sz * 0.5, sz * (0.7 + rnd() * 0.6)));
  }
}
// ciotola di ragù con il cucchiaio di legno (Fig. 7)
export function raguBowl() {
  const g = new Node();
  g.add(mesh(bowlGeo, mat('#efe2cf', { rough: 0.45, spec: 0.2, shin: 40 })));
  g.add(mesh(disc(0.085, 32), mat('#b2361f', { rough: 0.6 }), false).at(0, 0.05, 0));
  lumps(g, ['#c9482a', '#8f2a17', '#d8642f', '#a63520'], 0.07, 26, 0.052, 3);
  g.add(spoon().at(0.02, 0.06, 0).rot(0, 0.5, 0.15));
  return g;
}
// ciotola di besciamella con il cucchiaio di legno
export function besciamellaBowl() {
  const g = new Node();
  g.add(mesh(bowlGeo, mat('#efe2cf', { rough: 0.45, spec: 0.2, shin: 40 })));
  g.add(mesh(disc(0.085, 32), mat('#f6eed8', { rough: 0.35, spec: 0.2, shin: 40 }), false).at(0, 0.05, 0));
  lumps(g, ['#f0e5c8', '#fbf4e2'], 0.06, 12, 0.053, 7, 0.02);
  g.add(spoon().at(0.02, 0.06, 0).rot(0, 0.5, 0.15));
  return g;
}
// spicchio di parmigiano con un po' di grattugiato
// REVISIONE (30/11 bis): spicchio vero, tagliato dalla forma: pasta paglierina granulosa, crosta dorata sul dorso
// e sui bordi, cristalli chiari; accanto un mucchietto di grattugiato
function facesGeo(quads) {   // facce piane (normali nette): ogni faccia ha i suoi vertici
  const pos = [], idx = [];
  for (const q of quads) { const b = pos.length / 3; q.forEach(p => pos.push(...p)); for (let i = 1; i < q.length - 1; i++) idx.push(b, b + i, b + i + 1); }
  return new Geometry(pos, Geometry.computeNormals(new Float32Array(pos), idx), null, idx);
}
export function parmigiano() {
  const g = new Node(), w = new Node(); g.add(w);
  const R = 0.17, H = 0.075, TH = 0.4, RIND = 0.016, N = 10;
  const P = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
  const pasta = [], crosta = [], arc = (k) => -TH + 2 * TH * k / N;
  for (let i = 0; i < N; i++) {
    const a0 = arc(i), a1 = arc(i + 1), Ri = R - RIND;
    // sopra e sotto: pasta fino alla crosta, poi il bordo di crosta
    pasta.push([[0, H, 0], P(Ri, a1, H), P(Ri, a0, H)], [[0, 0, 0], P(Ri, a0, 0), P(Ri, a1, 0)]);
    crosta.push([P(Ri, a0, H), P(Ri, a1, H), P(R, a1, H - 0.004), P(R, a0, H - 0.004)].reverse(), [P(Ri, a0, 0), P(R, a0, 0.004), P(R, a1, 0.004), P(Ri, a1, 0)].reverse());
    crosta.push([P(R, a0, 0.004), P(R, a0, H - 0.004), P(R, a1, H - 0.004), P(R, a1, 0.004)]);   // il dorso della forma
  }
  for (const [a, s] of [[-TH, 1], [TH, -1]]) {   // le due facce del taglio
    const Ri = R - RIND, q = [[0, 0, 0], P(Ri, a, 0), P(Ri, a, H), [0, H, 0]], c = [P(Ri, a, 0), P(R, a, 0.004), P(R, a, H - 0.004), P(Ri, a, H)];
    pasta.push(s > 0 ? q : q.slice().reverse()); crosta.push(s > 0 ? c : c.slice().reverse());
  }
  w.add(mesh(facesGeo(pasta), mat('#f3d98e', { rough: 0.85, double: true })));
  w.add(mesh(facesGeo(crosta), mat('#d39a42', { rough: 0.6, spec: 0.2, shin: 30, double: true })));
  // granulosità: cristalli chiari e piccole scaglie sulle facce
  let sd = 7; const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 26; i++) {
    const a = (rnd() * 2 - 1) * TH * 0.8, r = 0.03 + rnd() * (R - RIND - 0.04);
    w.add(mesh(sphere(6, 4), mat(i % 3 ? '#fbeec4' : '#e9c873', { rough: 0.6 }), false).at(Math.cos(a) * r, H + 0.001, Math.sin(a) * r).sc(0.004 + rnd() * 0.003, 0.0012, 0.004 + rnd() * 0.003));
  }
  for (let i = 0; i < 12; i++) {
    const s = rnd() < 0.5 ? -1 : 1, a = s * TH, r = 0.03 + rnd() * 0.11, y = 0.01 + rnd() * (H - 0.02), n = [-Math.sin(a) * s, 0, Math.cos(a) * s];
    w.add(mesh(sphere(6, 4), mat('#fbeec4', { rough: 0.6 }), false).at(Math.cos(a) * r - n[0] * 0.001 * -1, y, Math.sin(a) * r - n[2] * 0.001 * -1).sc(0.0035, 0.0035, 0.0035));
  }
  w.position = [-0.1, 0, 0]; w.rotation = [0, 0.25, 0];
  lumps(g, ['#f6dc8f', '#f1cf76', '#fbe7a6'], 0.045, 34, 0.005, 5, 0.0072);
  g.children.slice(1).forEach(n => { n.position = [n.position[0] + 0.1, n.position[1], n.position[2] + 0.08]; });
  return g;
}
// mozzarella (l'ingrediente intruso)
export function mozzarella() {
  const g = new Node(), m = mat('#f7f4ef', { rough: 0.35, spec: 0.25, shin: 40, sss: 0.4 });
  g.add(mesh(sphere(26, 18), m).at(0, 0.055, 0).sc(0.08, 0.06, 0.075));
  g.add(mesh(sphere(14, 10), m).at(-0.01, 0.11, 0.0).sc(0.025, 0.022, 0.025));
  return g;
}
// pila di sfoglie
export function sfoglia() {
  const g = new Node();
  for (let i = 0; i < 6; i++) g.add(mesh(rbox(0.19, 0.006, 0.13, 0.4), mat(i % 2 ? '#f6d977' : '#f2cc5c', { rough: 0.6 })).at((i % 3 - 1) * 0.006, 0.004 + i * 0.008, (i % 2) * 0.006).rot(0, (i % 3 - 1) * 0.04, 0));
  return g;
}
export const INGREDIENTS = {
  ragu: { name: 'Ragù', make: raguBowl, spread: true, col: ['#b2361f', '#c9482a', '#8f2a17', '#d8642f'] },
  parmigiano: { name: 'Parmigiano', make: parmigiano, spread: true, col: ['#f6dc8f', '#f1cf76', '#fbe7a6'] },
  besciamella: { name: 'Besciamella', make: besciamellaBowl, spread: true, col: ['#f6eed8', '#efe3c4', '#fbf6e8'] },
  mozzarella: { name: 'Mozzarella', make: mozzarella },
  sfoglia: { name: 'Sfoglia', make: sfoglia },
};
export const RECIPE = ['ragu', 'sfoglia', 'ragu', 'besciamella', 'parmigiano'];

// teglia grigia (vista dall'alto, Fig. 8). L'interno è IW × ID, profondo DEPTH.
export const TEGLIA = { IW: 0.3, ID: 0.2, DEPTH: 0.05 };
export function teglia() {
  // REVISIONE 30/11: teglia in alluminio ben riconoscibile: pareti inclinate, angoli arrotondati, bordo arrotolato
  // lucido, fondo un po' più scuro con le nervature tipiche e un profilo scuro che separa bene i bordi
  const g = new Node(), { IW, ID, DEPTH } = TEGLIA, FL = 0.022, RC = 0.022;
  const alu = mat('#c7cdd3', { rough: 0.28, spec: 0.6, shin: 90, double: true }), inn = mat('#a9b0b7', { rough: 0.35, spec: 0.4, shin: 70 });
  const rimM = mat('#e4e8ec', { rough: 0.2, spec: 0.75, shin: 110 }), edge = mat('#7d858d', { rough: 0.4, spec: 0.3, shin: 50 });
  // contorno a rettangolo arrotondato (n punti) di semilati w,d e raggio r
  const rr = (w, d, r, n = 10) => { const p = []; for (const [cx, cz, a0] of [[w - r, d - r, 0], [-(w - r), d - r, Math.PI / 2], [-(w - r), -(d - r), Math.PI], [w - r, -(d - r), 1.5 * Math.PI]]) for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI / 2; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return p; };
  const bot = rr(IW / 2, ID / 2, RC), top = rr(IW / 2 + FL, ID / 2 + FL, RC + FL), N = bot.length;
  const pos = [], idx = [];
  for (const [x, z] of bot) pos.push(x, 0.004, z);
  for (const [x, z] of top) pos.push(x, DEPTH, z);
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; idx.push(i, j, N + j, i, N + j, N + i); }
  g.add(mesh(new Geometry(pos, Geometry.computeNormals(new Float32Array(pos), idx), null, idx), alu));
  // fondo con nervature (rettangoli arrotondati concentrici)
  const fpos = [0, 0.004, 0], fidx = [];
  for (const [x, z] of bot) fpos.push(x, 0.004, z);
  for (let i = 0; i < N; i++) fidx.push(0, 1 + (i + 1) % N, 1 + i);
  g.add(mesh(new Geometry(fpos, Geometry.computeNormals(new Float32Array(fpos), fidx), null, fidx), inn));
  for (const k of [0.72, 0.45]) {
    const ring = rr(IW / 2 * k, ID / 2 * k, RC * k, 6);
    for (let i = 0; i < ring.length; i++) { const a = ring[i], b2 = ring[(i + 1) % ring.length]; g.add(mesh(tube([[a[0], 0.0055, a[1]], [b2[0], 0.0055, b2[1]]], 0.0018, 6), inn, false)); }
  }
  // bordo arrotolato lucido, con una linea scura sotto che ne disegna bene il contorno
  const rim = rr(IW / 2 + FL + 0.004, ID / 2 + FL + 0.004, RC + FL + 0.004, 10).map(([x, z]) => [x, DEPTH, z]);
  g.add(mesh(tube([...rim, rim[0], rim[1]], 0.0065, 10), rimM));
  const low = rr(IW / 2 + FL + 0.006, ID / 2 + FL + 0.006, RC + FL + 0.006, 10).map(([x, z]) => [x, DEPTH - 0.007, z]);
  g.add(mesh(tube([...low, low[0], low[1]], 0.0035, 8), edge, false));
  return g;
}
// lasagna nella teglia: strati visti di lato e superficie gratinata (k = cottura 0…1)
export function lasagnaFill(k = 0) {
  const g = new Node(), { IW, ID } = TEGLIA, cols = ['#b4391f', '#f2d07a', '#b4391f', '#f3ead3', '#f2d07a', '#b4391f'];
  cols.forEach((c, i) => g.add(mesh(rbox(IW - 0.002, 0.0075, ID - 0.002, 0.15), mat(c, { rough: 0.7 })).at(0, 0.006 + i * 0.0075, 0)));
  const topM = mat('#f0e3bf', { rough: 0.7 });
  const topN = mesh(rbox(IW - 0.002, 0.006, ID - 0.002, 0.15), topM).at(0, 0.006 + cols.length * 0.0075, 0); g.add(topN);
  const spots = new Node(); g.add(spots);
  lumps(spots, ['#c5492b', '#dca047', '#f3dd93'], 0.09, 30, 0.056, 11, 0.016);
  spots.children.forEach(n => { n.position = [n.position[0] * 1.4, n.position[1], n.position[2] * 0.9]; });
  g.setCook = (t) => { const a = [0xf0, 0xe3, 0xbf], b = [0xd9, 0x9a, 0x4a]; const c = a.map((v, i) => Math.round(v + (b[i] - v) * t)); topN.mesh.mat = mat('#' + c.map(v => v.toString(16).padStart(2, '0')).join(''), { rough: 0.7 }); };
  g.setCook(k);
  return g;
}
// porzione di lasagna nel piatto (fetta a strati, Fig. 13)
export function lasagnaSlice() {
  const g = new Node(), cols = ['#b4391f', '#f2d07a', '#b4391f', '#f3ead3', '#f2d07a', '#d4923f'];
  cols.forEach((c, i) => g.add(mesh(rbox(0.1, 0.009, 0.07, 0.2), mat(c, { rough: 0.7 })).at(0, 0.0045 + i * 0.009, 0)));
  lumps(g, ['#c5492b', '#e0a94f'], 0.03, 8, 0.056, 4, 0.012);
  g.h = 0.06;
  return g;
}
export function dinnerPlate() {
  const g = new Node();
  g.add(mesh(lathe([[0, 0], [0.07, 0], [0.075, 0.005], [0.1, 0.012], [0.115, 0.018], [0.117, 0.02], [0.11, 0.019], [0.077, 0.01], [0, 0.009]], 48), mat('#fbf7f0', { rough: 0.3, spec: 0.3, shin: 60 })));
  return g;
}
export function waterGlass() {
  const g = new Node();
  g.add(mesh(cylinder(0.034, 0.03, 0.1, 24, false), mat('#e5f2f6', { rough: 0.1, spec: 0.6, shin: 90, opacity: 0.45, double: true }), false));
  g.add(mesh(cylinder(0.031, 0.028, 0.065, 24), mat('#bfe0ec', { rough: 0.1, spec: 0.6, shin: 90, opacity: 0.6 }), false).at(0, 0.004, 0));
  return g;
}
export function cutlery() {
  const g = new Node(), m = mat('#9fa3a8', { rough: 0.3, spec: 0.5, shin: 70 });
  g.add(mesh(rbox(0.012, 0.003, 0.16, 0.4), m).at(-0.15, 0.002, 0));           // forchetta
  for (let i = 0; i < 3; i++) g.add(mesh(rbox(0.003, 0.003, 0.04, 0.4), m).at(-0.155 + i * 0.005, 0.002, -0.095));
  g.add(mesh(rbox(0.014, 0.003, 0.2, 0.4), m).at(0.15, 0.002, 0));             // coltello
  g.add(mesh(rbox(0.06, 0.004, 0.16, 0.3), mat('#f2e3d3', { rough: 0.9 })).at(0.21, 0.002, 0));   // tovagliolo
  return g;
}

// ---------- ricettario della nonna (Fig. 5–6) ----------
const BW = 0.24, BH = 0.31;
function coverTex() {
  const c = canvas(512, 660), g = c.getContext('2d');
  g.drawImage(ginghamTex('#d9564b', '#f4c3a6', 12), 0, 0, 512, 660);
  g.fillStyle = 'rgba(160,40,35,.25)'; g.fillRect(0, 0, 18, 660);
  // etichetta ondulata crema con il titolo, il cuore e il rametto
  g.fillStyle = '#f6d6b4'; g.beginPath();
  const cx = 256, cy = 230, rx = 200, ry = 120;
  for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2, r = 1 + 0.05 * Math.sin(a * 10); g.lineTo(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r); }
  g.fill();
  g.fillStyle = '#7b2e22'; g.textAlign = 'center';
  g.font = '700 54px Georgia, "Times New Roman", serif'; g.fillText('Le Ricette', cx, cy - 22);
  g.fillText('della Nonna', cx, cy + 40);
  g.strokeStyle = '#7b2e22'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 110, cy + 80); g.lineTo(cx - 30, cy + 74); g.moveTo(cx + 30, cy + 74); g.lineTo(cx + 110, cy + 68); g.stroke();
  heart(g, cx, cy + 72, 16, '#b8322c');
  g.strokeStyle = '#7b6a3c'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - 70, 420); g.quadraticCurveTo(cx, 400, cx + 70, 430); g.stroke();
  g.fillStyle = '#857447';
  for (let i = 0; i < 6; i++) { const x = cx - 55 + i * 22, y = 418 + Math.sin(i) * 4; g.beginPath(); g.ellipse(x, y - 12, 7, 14, -0.6 + (i % 2) * 1.2, 0, 7); g.fill(); }
  return c;
}
function heart(g, x, y, s, col) {
  g.fillStyle = col; g.beginPath(); g.moveTo(x, y + s);
  g.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.7, y - s * 1.4, x, y - s * 0.4);
  g.bezierCurveTo(x + s * 0.7, y - s * 1.4, x + s * 1.6, y - s * 0.2, x, y + s); g.fill();
}
// piccole illustrazioni stampate sulla pagina della ricetta
const ICON = {
  ragu: (g, x, y) => { g.fillStyle = '#b3402b'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(x - 22 + i * 11, y + (i % 2) * 4, 14, 10, 0, 0, 7); g.fill(); } },
  sfoglia: (g, x, y) => { g.fillStyle = '#f0c75a'; g.beginPath(); g.moveTo(x - 34, y + 6); g.lineTo(x - 8, y - 12); g.lineTo(x + 34, y - 6); g.lineTo(x + 8, y + 12); g.closePath(); g.fill(); },
  besciamella: (g, x, y) => { g.fillStyle = '#e9e4da'; g.beginPath(); g.ellipse(x - 6, y + 4, 22, 9, 0, 0, 7); g.fill(); g.strokeStyle = '#b9b2a6'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 8, y + 2); g.lineTo(x + 30, y - 22); g.stroke(); },
  parmigiano: (g, x, y) => { g.fillStyle = '#f1c35c'; g.beginPath(); g.moveTo(x - 26, y + 12); g.lineTo(x + 26, y + 6); g.lineTo(x + 18, y - 14); g.closePath(); g.fill(); },
};
export function recipeBook() {
  const g = new Node();
  const back = mat('#c8443a', { rough: 0.7 }), pages = mat('#f6e7cf', { rough: 0.9 });
  g.add(mesh(rbox(BW, 0.012, BH, 0.1), back).at(BW / 2, 0.006, 0));                 // copertina posteriore
  g.add(mesh(rbox(BW - 0.012, 0.022, BH - 0.014, 0.1), pages).at(BW / 2, 0.023, 0));  // pagine
  // pagina destra (sopra le pagine)
  const rightCv = canvas(400, 520), leftCv = canvas(400, 520);
  const rp = mesh(plane(BW - 0.02, BH - 0.024), mat('#ffffff', { map: rightCv, rough: 0.9 }), false); rp.at(BW / 2, 0.0345, 0); g.add(rp);
  // copertina anteriore: cerniera sul dorso (x = 0); l'interno è la pagina sinistra
  const cover = new Node().at(0, 0.036, 0); g.add(cover);
  cover.add(mesh(rbox(BW + 0.006, 0.01, BH + 0.006, 0.1), back).at(BW / 2, 0.005, 0));
  const outC = mesh(plane(BW, BH), mat('#ffffff', { map: coverTex(), rough: 0.8 }), false); outC.at(BW / 2, 0.0105, 0); cover.add(outC);
  const inC = mesh(plane(BW - 0.02, BH - 0.024), mat('#ffffff', { map: leftCv, rough: 0.9, double: true }), false); inC.at(BW / 2, -0.0005, 0).rot(Math.PI, 0, 0); cover.add(inC);
  g.add(mesh(rbox(0.02, 0.05, BH + 0.006, 0.3), back).at(0.0, 0.022, 0));   // dorso
  const book = { node: g, cover, leftCv, rightCv };
  // pagina destra: la ricetta numerata
  const r = rightCv.getContext('2d');
  r.fillStyle = '#f6e7cf'; r.fillRect(0, 0, 400, 520);
  r.fillStyle = '#7b2e22'; r.textAlign = 'center'; r.font = '700 44px Georgia, serif'; r.fillText('Ricetta Lasagne', 200, 70);
  r.strokeStyle = '#7b2e22'; r.lineWidth = 3; r.beginPath(); r.moveTo(60, 98); r.lineTo(170, 94); r.moveTo(230, 94); r.lineTo(340, 98); r.stroke(); heart(r, 200, 96, 9, '#b8322c');
  const names = { ragu: 'Ragù', sfoglia: 'Sfoglia', besciamella: 'Besciamella', parmigiano: 'Parmigiano' };
  RECIPE.forEach((id, i) => {
    const y = 170 + i * 72; r.textAlign = 'left'; r.fillStyle = '#7b2e22';
    r.font = '700 36px Georgia, serif'; r.fillText((i + 1) + '.', 34, y + 12);
    ICON[id](r, 120, y); r.fillStyle = '#7b2e22'; r.font = '600 38px Georgia, serif'; r.fillText(names[id], 175, y + 13);
  });
  // pagina sinistra: «Memorizza la ricetta!» e il conto alla rovescia
  book.drawLeft = (n) => {
    const l = leftCv.getContext('2d');
    l.setTransform(-1, 0, 0, -1, 400, 520);   // la pagina sta sul retro della copertina: disegnata ruotata di mezzo giro
    l.fillStyle = '#f6e7cf'; l.fillRect(0, 0, 400, 520);
    l.fillStyle = '#7b2e22'; l.textAlign = 'center'; l.font = '700 40px Georgia, serif'; l.fillText('Memorizza', 200, 90); l.fillText('la ricetta!', 200, 140);
    l.font = '700 120px Georgia, serif'; l.fillText(n > 0 ? String(n) : '', 200, 330);
    leftCv._ver = (leftCv._ver || 0) + 1;
  };
  book.drawLeft(5); rightCv._ver = 1;
  return book;
}
