// SCENA 2 – ambienti e oggetti 3D: cucina (Fig. 1–5), bar del quartiere (Fig. 6–7), cibi del menù, telefono, stelline.
import { Node, mesh, mat, rbox, plane, cylinder, sphere, disc, torus, tube, lathe, Geometry } from './m3d.js';

// ---------- forme di base ----------
function quad(w, h, uvx = 1, uvy = 1) {   // rettangolo verticale (piano xy) rivolto verso +z
  return new Geometry([-w / 2, -h / 2, 0, w / 2, -h / 2, 0, -w / 2, h / 2, 0, w / 2, h / 2, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 0, uvx, 0, 0, uvy, uvx, uvy], [0, 1, 2, 2, 1, 3]);
}
function floorQuad(w, d, uvx = 1, uvy = 1) {
  return new Geometry([-w / 2, 0, -d / 2, w / 2, 0, -d / 2, -w / 2, 0, d / 2, w / 2, 0, d / 2], [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], [0, uvy, uvx, uvy, 0, 0, uvx, 0], [0, 2, 1, 1, 2, 3]);
}
// prisma a facce piatte da un profilo 2D (x, z) estruso in altezza h (per i toast triangolari e la stella)
export function prism(pts, h) {
  const pos = [], nrm = [], idx = [], n = pts.length;
  const cap = (y, ny) => { const b = pos.length / 3; pts.forEach(([x, z]) => { pos.push(x, y, z); nrm.push(0, ny, 0); }); for (let i = 1; i < n - 1; i++) ny > 0 ? idx.push(b, b + i + 1, b + i) : idx.push(b, b + i, b + i + 1); };
  cap(h, 1); cap(0, -1);
  for (let i = 0; i < n; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[(i + 1) % n], l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = (z1 - z0) / l, nz = -(x1 - x0) / l, b = pos.length / 3;
    pos.push(x0, 0, z0, x1, 0, z1, x0, h, z0, x1, h, z1); for (let k = 0; k < 4; k++) nrm.push(-nx, 0, -nz);
    idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
  }
  return new Geometry(pos, nrm, null, idx);
}
// cornice a rettangolo arrotondato (telefono): anello piatto con bordo, spessore d
export function roundedFrame(w, h, r, t, d) {
  const ring = (W, H, R, N = 10) => { const p = []; const c = [[W / 2 - R, H / 2 - R, 0], [-W / 2 + R, H / 2 - R, Math.PI / 2], [-W / 2 + R, -H / 2 + R, Math.PI], [W / 2 - R, -H / 2 + R, Math.PI * 1.5]];
    for (const [cx, cy, a0] of c) for (let i = 0; i <= N; i++) { const a = a0 + i / N * Math.PI / 2; p.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); } return p; };
  const O = ring(w, h, r), I = ring(w - 2 * t, h - 2 * t, Math.max(0.0005, r - t)), n = O.length, pos = [], nrm = [], idx = [];
  // faccia davanti (z = d/2)
  for (let i = 0; i < n; i++) { pos.push(O[i][0], O[i][1], d / 2, I[i][0], I[i][1], d / 2); nrm.push(0, 0, 1, 0, 0, 1); }
  for (let i = 0; i < n; i++) { const a = i * 2, b = ((i + 1) % n) * 2; idx.push(a, b, a + 1, b, b + 1, a + 1); }   // faccia davanti rivolta verso la telecamera
  // bordo esterno
  const base = pos.length / 3;
  for (let i = 0; i < n; i++) { const [x, y] = O[i], l = Math.hypot(x, y) || 1; const j = (i + 1) % n, dx = O[j][0] - O[(i + n - 1) % n][0], dy = O[j][1] - O[(i + n - 1) % n][1], ll = Math.hypot(dx, dy) || 1; pos.push(x, y, d / 2, x, y, -d / 2); nrm.push(dy / ll, -dx / ll, 0.3, dy / ll, -dx / ll, 0); }
  for (let i = 0; i < n; i++) { const a = base + i * 2, b = base + ((i + 1) % n) * 2; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  return new Geometry(pos, nrm, null, idx);
}
export function starGeo(R = 1, r = 0.45, h = 0.25) {
  const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; pts.push([Math.cos(a) * q, Math.sin(a) * q]); }
  const g = prism(pts.reverse(), h);
  // la stella sta in piedi (piano xy): ruota il prisma
  for (let i = 0; i < g.pos.length; i += 3) { const y = g.pos[i + 1], z = g.pos[i + 2]; g.pos[i + 1] = -z; g.pos[i + 2] = y - h / 2; const ny = g.nrm[i + 1], nz = g.nrm[i + 2]; g.nrm[i + 1] = -nz; g.nrm[i + 2] = ny; }
  return g;
}
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); c._ver = 1; return c; };

// ---------- telefono in mano (piccolo, Fig. 3) ----------
export function handPhone(time = '7.00') {   // orario sullo schermo (revisione 9: uguale alla schermata precedente)
  const g = new Node();
  g.add(mesh(rbox(0.074, 0.152, 0.01, 0.3), mat('#2a2828', { rough: 0.4, spec: 0.3, shin: 50 })));
  const scr = canvasTex(128, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#a9c3e6'); gr.addColorStop(1, '#8fb0dc'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '600 40px Lexend, sans-serif'; c.textAlign = 'center'; c.fillText(time, w / 2, 70); c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.roundRect(12, 110, w - 24, 44, 12); c.fill(); });
  g.add(mesh(quad(0.066, 0.142), mat('#ffffff', { map: scr, unlit: true }), false).at(0, 0, 0.0052));
  return g;
}

// ---------- cucina (Fig. 1 e 3) ----------
export function buildKitchen() {
  const root = new Node();
  const W = 3.0, D = 2.5, H = 2.75;
  const colliders = [];
  const solid = (x, z, w, d) => colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  const box = (w, h, d, col, r = 0.1, o = {}) => mesh(rbox(w, h, d, r), mat(col, o));
  const put = (n, x, y, z) => { n.at(x, y, z); root.add(n); return n; };

  // pavimento in legno chiaro, pareti color pesca
  put(mesh(plane(W * 2, D * 2), mat('#ead6bf'), false), 0, 0, 0);
  for (let i = -8; i <= 8; i++) put(mesh(plane(0.01, D * 2), mat('#dcc4aa'), false), i * 0.36, 0.002, 0);
  const wall = mat('#f8e8dc');
  put(mesh(rbox(W * 2 + 0.2, H, 0.12, 0.08), wall, false), 0, H / 2, -D - 0.06);
  put(mesh(rbox(W * 2 + 0.2, H, 0.12, 0.08), wall, false), 0, H / 2, D + 0.06);
  put(mesh(rbox(0.12, H, D * 2 + 0.2, 0.08), wall, false), -W - 0.06, H / 2, 0);
  put(mesh(rbox(0.12, H, D * 2 + 0.2, 0.08), wall, false), W + 0.06, H / 2, 0);

  // colonna a sinistra (dispensa color tortora) con mensole in legno, ciotole e tazze
  const col = put(new Node(), -2.35, 0, -D + 0.33);
  col.add(box(1.1, 2.4, 0.62, '#cdb9a6', 0.06).at(0, 1.2, 0));
  for (const [y, h] of [[0.45, 0.75], [1.2, 0.62]]) col.add(box(1.0, h, 0.02, '#d8c6b4', 0.2).at(0, y, 0.315));
  col.add(box(1.0, 0.02, 0.5, '#e2bf92', 0.3).at(0, 1.62, 0.07)); col.add(box(1.0, 0.02, 0.5, '#e2bf92', 0.3).at(0, 1.98, 0.07));
  col.add(box(1.0, 0.75, 0.02, '#e9d6c0', 0.2).at(0, 1.98, -0.2));
  const bowl = (n, x, y, z, s, c = '#ffffff') => { n.add(mesh(lathe([[0, 0], [0.5, 0.02], [0.95, 0.35], [1, 0.42]], 20), mat(c, { double: true })).at(x, y, z).sc(s, s, s)); };
  bowl(col, -0.3, 1.63, 0.1, 0.09); bowl(col, -0.05, 1.63, 0.1, 0.075, '#cfe0ea'); bowl(col, 0.25, 1.63, 0.1, 0.09);
  for (const x of [-0.35, -0.15, 0.1, 0.32]) col.add(mesh(cylinder(0.04, 0.035, 0.09, 14), mat(x > 0 ? '#ffffff' : '#cfe0ea')).at(x, 1.99, 0.1));
  solid(-2.35, -D + 0.33, 1.15, 0.7);

  // piano di lavoro sul fondo: mobili chiari, top grigio chiaro, lavello, piano cottura
  const cx = 0.45, cw = 3.6, cz = -D + 0.32;
  const ctr = put(new Node(), cx, 0, cz);
  ctr.add(box(cw, 0.86, 0.6, '#f2e6d9', 0.05).at(0, 0.43, 0));
  for (let i = 0; i < 5; i++) { const dx = -cw / 2 + cw / 10 + i * cw / 5; ctr.add(box(cw / 5 - 0.03, 0.74, 0.02, '#f6ece2', 0.2).at(dx, 0.44, 0.305)); ctr.add(box(0.12, 0.022, 0.025, '#c9a77d', 0.4).at(dx, 0.76, 0.32)); }
  ctr.add(box(cw + 0.06, 0.05, 0.66, '#e9e5e1', 0.15).at(0, 0.885, 0.02));
  ctr.add(box(cw + 0.06, 0.62, 0.03, '#e2deda', 0.1).at(0, 1.22, -0.29));   // alzatina
  // lavello e rubinetto
  ctr.add(box(0.62, 0.02, 0.38, '#cfd2d4', 0.2, { rough: 0.3, spec: 0.3, shin: 60 }).at(-0.55, 0.905, 0.02));
  const tap = mat('#3a3838', { rough: 0.35, spec: 0.4, shin: 60 });
  ctr.add(mesh(cylinder(0.018, 0.022, 0.26, 12), tap).at(-0.55, 0.9, -0.2));
  ctr.add(mesh(tube([[-0.55, 1.15, -0.2], [-0.55, 1.22, -0.12], [-0.55, 1.17, -0.03]], 0.016, 8, 12), tap));
  // piano cottura nero
  ctr.add(box(0.62, 0.012, 0.44, '#2f2d2d', 0.2, { rough: 0.25, spec: 0.4, shin: 70 }).at(0.55, 0.915, 0.02));
  for (const [dx, dz, r] of [[0.4, -0.08, 0.075], [0.7, -0.08, 0.06], [0.4, 0.12, 0.06], [0.7, 0.12, 0.075]]) ctr.add(mesh(torus(r, 0.005, 24, 6), mat('#4b4848'), false).at(dx, 0.923, dz));
  // tagliere e tagliere rotondo a destra
  ctr.add(box(0.26, 0.36, 0.025, '#d9b48a', 0.25).at(1.35, 1.09, -0.24).rot(-0.12, 0, 0));
  ctr.add(mesh(cylinder(0.14, 0.14, 0.022, 28), mat('#e0b07a')).at(1.08, 1.06, -0.25).rot(Math.PI / 2 - 0.1, 0, 0));
  // barra con padelle sopra il piano cottura
  ctr.add(mesh(cylinder(0.008, 0.008, 0.9, 8), tap).at(0.15, 1.82, -0.24).rot(0, 0, Math.PI / 2));
  for (const [dx, r] of [[0.0, 0.11], [0.35, 0.09]]) {
    ctr.add(mesh(cylinder(0.006, 0.006, 0.26, 6), tap).at(dx, 1.56, -0.24));
    ctr.add(mesh(cylinder(r, r * 0.92, 0.04, 26), mat('#5a5654', { rough: 0.4 })).at(dx, 1.56 - r, -0.24).rot(Math.PI / 2, 0, 0));
  }
  ctr.add(mesh(rbox(0.07, 0.07, 0.01, 0.4), mat('#a7c49a')).at(-0.2, 1.62, -0.24).rot(0, 0, 0.78));
  solid(cx, cz, cw + 0.1, 0.7);
  // mensole in legno sopra il lavello con stoviglie (come nell'illustrazione)
  const sh = put(new Node(), -0.75, 1.72, -D + 0.14);
  sh.add(box(1.25, 0.035, 0.26, '#e2bf92', 0.3)); sh.add(box(1.25, 0.035, 0.26, '#e2bf92', 0.3).at(0, 0.42, 0));
  bowl(sh, -0.4, 0.02, 0.02, 0.08); bowl(sh, -0.15, 0.02, 0.02, 0.06, '#cfe0ea'); bowl(sh, 0.3, 0.02, 0.02, 0.1);
  for (const x of [-0.42, -0.2, 0.05]) sh.add(mesh(cylinder(0.035, 0.03, 0.09, 14), mat('#ffffff')).at(x, 0.44, 0.02));
  sh.add(mesh(cylinder(0.055, 0.05, 0.12, 16), mat('#e8c7a0')).at(0.35, 0.44, 0.02));
  // finestra sopra il piano a destra
  const win = put(new Node(), 1.75, 1.68, -D + 0.04);
  win.add(box(1.0, 0.9, 0.07, '#ffffff', 0.1)); win.add(mesh(rbox(0.86, 0.76, 0.02, 0.1), mat('#d3e7f1')).at(0, 0, 0.035));
  win.add(box(0.04, 0.78, 0.04, '#ffffff', 0.3).at(0, 0, 0.05));
  // frigorifero
  const fr = put(new Node(), 2.62, 0, -D + 0.4);
  fr.add(box(0.72, 1.95, 0.7, '#f4efe9', 0.05, { rough: 0.4, spec: 0.15, shin: 40 }).at(0, 0.975, 0));
  fr.add(box(0.7, 0.012, 0.01, '#d9d2ca', 0.3).at(0, 1.3, 0.352));
  for (const y of [0.95, 1.6]) fr.add(box(0.025, 0.32, 0.03, '#c9c2ba', 0.4).at(-0.28, y, 0.37));
  solid(2.62, -D + 0.4, 0.76, 0.76);
  // isola / tavolo della cucina con tre sgabelli
  const isl = put(new Node(), 0.15, 0, -0.35);
  isl.add(box(2.3, 0.88, 0.78, '#b4a598', 0.05).at(0, 0.44, 0));
  isl.add(box(2.42, 0.05, 0.9, '#f6f2ee', 0.12).at(0, 0.905, 0));
  isl.add(mesh(plane(2.36, 0.84), mat('#f1e8de', { rough: 0.7 }), false).at(0, 0.9305, 0));   // piano liscio (copre la cucitura del bordo arrotondato)
  for (const dx of [-0.77, 0, 0.77]) isl.add(box(0.72, 0.7, 0.02, '#bdaea2', 0.2).at(dx, 0.46, 0.395));
  solid(0.15, -0.35, 2.45, 0.92);
  for (const dx of [-0.75, 0, 0.75]) {
    const st = put(new Node(), 0.15 + dx, 0, 0.42);
    st.add(box(0.42, 0.09, 0.4, '#efe3cf', 0.35).at(0, 0.66, 0));
    st.add(box(0.4, 0.22, 0.05, '#efe3cf', 0.35).at(0, 0.82, 0.19).rot(-0.1, 0, 0));
    for (const [lx, lz] of [[-0.15, -0.14], [0.15, -0.14], [-0.15, 0.14], [0.15, 0.14]]) st.add(mesh(cylinder(0.015, 0.02, 0.62, 8), mat('#a5825e')).at(lx, 0, lz).rot(lz * 0.25, 0, -lx * 0.25));
    st.add(mesh(torus(0.15, 0.008, 20, 6), mat('#a5825e')).at(0, 0.24, 0));
    solid(0.15 + dx, 0.42, 0.42, 0.4);
  }
  // fruttiera e caraffa sull'isola, pianta nell'angolo
  isl.add(mesh(lathe([[0, 0], [0.12, 0.01], [0.16, 0.07]], 24), mat('#ffffff', { double: true })).at(-0.7, 0.93, 0.05));
  for (const [dx, dz, c] of [[-0.74, 0.04, '#f19a3e'], [-0.66, 0.08, '#f2c14e'], [-0.7, 0.0, '#e7685a']]) isl.add(mesh(sphere(12, 10), mat(c)).at(dx, 1.0, dz).sc(0.045));
  put(mesh(cylinder(0.18, 0.15, 0.36, 18), mat('#f3e6d8')), -2.6, 0, 1.9);
  for (let i = 0; i < 9; i++) put(mesh(sphere(12, 10), mat(i % 2 ? '#8db08a' : '#a3c49b')), -2.6 + Math.cos(i * 0.7) * 0.15, 0.65 + (i % 3) * 0.16, 1.9 + Math.sin(i * 0.7) * 0.15).sc(0.09, 0.24, 0.09).rot(0, 0, Math.cos(i) * 0.5);
  solid(-2.6, 1.9, 0.4, 0.4);
  put(box(0.5, 0.04, 1.3, '#efd9c3', 0.3), -W + 0.03, 1.55, 1.0).rot(0, 0, 0);
  return {
    root, colliders, interactables: [],
    bounds: { minX: -W + 0.25, maxX: W - 0.25, minZ: -D + 0.25, maxZ: D - 0.25 },
    camBounds: { minX: -W + 0.15, maxX: W - 0.15, minZ: -D + 0.15, maxZ: D - 0.15, maxY: H - 0.1 },
    spawn: [0.25, 0, -1.33], spawnYaw: 0,
    spots: { phone: [0.35, 0, -1.33] },
    shadowBox: { center: [0, 1, -0.6], size: 4 },
  };
}

// ---------- bar del quartiere: dehors davanti al bar (Fig. 6) ----------
function brickTex() {
  return canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = '#efe0da'; c.fillRect(0, 0, w, h);
    const bh = 32, bw = 96;
    for (let r = 0; r < h / bh; r++) for (let k = -1; k < w / bw + 1; k++) {
      const x = k * bw + (r % 2 ? bw / 2 : 0); c.fillStyle = (r * 7 + k * 3) % 5 === 0 ? '#fbf3ef' : '#f8ece7';
      c.fillRect(x + 3, r * bh + 3, bw - 6, bh - 6);
    }
  });
}
export function buildBar() {
  const root = new Node();
  const colliders = [];
  const solid = (x, z, w, d) => colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  const box = (w, h, d, col, r = 0.1, o = {}) => mesh(rbox(w, h, d, r), mat(col, o));
  const put = (n, x, y, z) => { n.at(x, y, z); root.add(n); return n; };
  const FZ = -2.2;   // facciata del bar

  // marciapiede in pietra chiara con lastre
  put(mesh(plane(14, 12), mat('#ece2da'), false), 0, 0, 0);
  for (let i = -10; i <= 10; i++) put(mesh(plane(0.012, 12), mat('#ddd0c6'), false), i * 0.6, 0.002, 0);
  for (let j = -8; j <= 8; j++) put(mesh(plane(14, 0.012), mat('#ddd0c6'), false), 0, 0.002, j * 0.6);
  // facciata in mattoni bianchi
  const bt = brickTex(), bw = 9, bh = 3.4;
  put(mesh(quad(bw, bh, bw / 1.6, bh / 1.6), mat('#ffffff', { map: bt, rough: 0.9 }), false), 0, bh / 2, FZ);
  put(box(bw, 0.15, 0.3, '#f6ece7', 0.2), 0, bh + 0.05, FZ - 0.05);
  put(box(bw, 0.12, 0.08, '#e8b4bc', 0.3), 0, 0.06, FZ + 0.03);
  // vetrina grande con cornice rosa: dentro si vedono le mensole con tazze e bottiglie
  const win = put(new Node(), 0.55, 1.35, FZ);
  win.add(mesh(rbox(2.5, 1.7, 0.1, 0.08), mat('#e9b3bd')).at(0, 0, -0.02));
  win.add(mesh(quad(2.32, 1.52), mat('#f6dfe1'), false).at(0, 0, 0.0));            // parete interna rosa
  for (const y of [-0.3, 0.12, 0.5]) win.add(box(2.1, 0.035, 0.2, '#ffffff', 0.3).at(0, y, 0.1));
  for (let i = 0; i < 9; i++) win.add(mesh(cylinder(0.045, 0.04, 0.1, 14), mat(i % 3 ? '#ffffff' : '#f2c6cd')).at(-0.9 + i * 0.22, 0.137, 0.1));
  for (let i = 0; i < 7; i++) { win.add(mesh(cylinder(0.03, 0.03, 0.2, 12), mat(i % 2 ? '#7d3b3b' : '#a85a4f')).at(-0.85 + i * 0.28, 0.517, 0.1)); win.add(mesh(cylinder(0.01, 0.014, 0.08, 8), mat('#3b2b2b')).at(-0.85 + i * 0.28, 0.717, 0.1)); }
  for (let i = 0; i < 6; i++) win.add(mesh(lathe([[0, 0], [0.5, 0.02], [0.95, 0.35], [1, 0.42]], 18), mat('#ffffff', { double: true })).at(-0.8 + i * 0.32, -0.283, 0.1).sc(0.07));
  win.add(mesh(quad(2.32, 1.52), mat('#dcebf3', { opacity: 0.28, rough: 0.1, spec: 0.5, shin: 90 }), false).at(0, 0, 0.2));
  for (const [dx, w] of [[-0.6, 0.18], [0.1, 0.08], [0.7, 0.22]]) win.add(mesh(quad(w, 1.5), mat('#ffffff', { opacity: 0.25, unlit: true }), false).at(dx, 0, 0.205).rot(0, 0, -0.45));
  win.add(box(2.6, 0.08, 0.3, '#e9b3bd', 0.3).at(0, -0.88, 0.1));
  // porta d'ingresso
  const door = put(new Node(), -2.2, 0, FZ);
  door.add(mesh(rbox(1.1, 2.3, 0.1, 0.08), mat('#e9b3bd')).at(0, 1.15, 0));
  door.add(mesh(quad(0.88, 1.95), mat('#d9e6ee', { rough: 0.15, spec: 0.5, shin: 80 }), false).at(0, 1.18, 0.06));
  door.add(mesh(cylinder(0.012, 0.012, 0.4, 8), mat('#c9a96a', { spec: 0.4, shin: 50 })).at(0.32, 0.95, 0.1));
  // tenda da sole a righe rosa e bianche con il bordo a festoni
  const aw = put(new Node(), -0.4, 2.55, FZ + 0.45); aw.rotation = [0.42, 0, 0];
  const N = 22, aww = 5.4;
  for (let i = 0; i < N; i++) {
    const c = i % 2 ? '#ffffff' : '#ef9fb0';
    aw.add(mesh(rbox(aww / N + 0.004, 0.025, 1.0, 0.2), mat(c, { double: true })).at(-aww / 2 + (i + 0.5) * aww / N, 0, 0));
    aw.add(mesh(cylinder(aww / N / 2, aww / N / 2, 0.02, 16), mat(c)).at(-aww / 2 + (i + 0.5) * aww / N, -0.02, 0.5).rot(Math.PI / 2, 0, 0).sc(1, 1, 1));
  }
  // insegna
  const sign = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.fillStyle = '#e46c8b'; c.font = '700 74px Lexend, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BAR CAFFÈ', w / 2, h / 2 + 4); });
  put(box(2.0, 0.5, 0.06, '#ffffff', 0.15), -0.4, 3.08, FZ + 0.04);
  put(mesh(quad(1.9, 0.46), mat('#ffffff', { map: sign, unlit: true }), false), -0.4, 3.08, FZ + 0.075);
  // lavagna con il menù (cavalletto)
  const chalk = canvasTex(256, 360, (c, w, h) => {
    c.fillStyle = '#343434'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.textAlign = 'center';
    c.font = '600 34px Lexend, sans-serif'; c.fillText('MENÙ', w / 2, 52);
    c.font = '400 19px Lexend, sans-serif';
    ['Cappuccino', 'Caffè', 'Tè', "Succo d'arancia", '—', 'Brioche', 'Biscotti', 'Toast'].forEach((t, i) => c.fillText(t, w / 2, 100 + i * 32));
  });
  const ch = put(new Node(), -3.1, 0, -1.35); ch.rotation = [0, 0.5, 0];
  ch.add(box(0.62, 0.9, 0.05, '#8a5a3a', 0.15).at(0, 0.82, 0).rot(-0.18, 0, 0));
  ch.add(mesh(quad(0.54, 0.8), mat('#ffffff', { map: chalk, rough: 0.95 }), false).at(0, 0.83, 0.035).rot(-0.18, 0, 0));
  for (const sx of [-1, 1]) { ch.add(mesh(cylinder(0.015, 0.015, 1.3, 6), mat('#8a5a3a')).at(sx * 0.27, 0, 0.18).rot(-0.18, 0, 0)); ch.add(mesh(cylinder(0.015, 0.015, 1.25, 6), mat('#8a5a3a')).at(sx * 0.27, 0, -0.22).rot(0.2, 0, 0)); }
  solid(-3.1, -1.35, 0.7, 0.55);
  // piante in vaso (come nell'illustrazione) e fioriere
  const plant = (x, z, s = 1) => {
    put(mesh(cylinder(0.22 * s, 0.17 * s, 0.42 * s, 18), mat('#f2e6dc')), x, 0, z);
    for (let i = 0; i < 11; i++) put(mesh(sphere(12, 10), mat(i % 3 ? '#7aa36d' : '#5e8b5a')), x + Math.cos(i * 0.6) * 0.17 * s, (0.6 + (i % 4) * 0.2) * s, z + Math.sin(i * 0.6) * 0.17 * s).sc(0.12 * s, 0.3 * s, 0.12 * s).rot(0, 0, Math.cos(i) * 0.5);
    solid(x, z, 0.5 * s, 0.5 * s);
  };
  plant(-1.35, FZ + 0.35, 1.1); plant(2.25, FZ + 0.35, 1.2); plant(3.3, -0.4, 1.0); plant(-3.6, 0.6, 1.0);
  // fioriera bassa sul lato destro
  put(box(0.4, 0.45, 2.2, '#e9b3bd', 0.15), 3.85, 0.225, 1.2); for (let i = 0; i < 8; i++) put(mesh(sphere(10, 8), mat(i % 2 ? '#7aa36d' : '#8fb57f')), 3.85, 0.5, 0.25 + i * 0.27).sc(0.18, 0.14, 0.16);
  solid(3.85, 1.2, 0.45, 2.25);

  // tavolino alto tondo nero con piede a X e tre sgabelli (cuscino rosa)
  const T = [0.3, 0, -0.7], TH = 1.02;
  const tb = put(new Node(), T[0], 0, T[2]);
  tb.add(mesh(cylinder(0.42, 0.42, 0.035, 40), mat('#2b2a2a', { rough: 0.35, spec: 0.3, shin: 50 })).at(0, TH - 0.035, 0));
  tb.add(mesh(cylinder(0.035, 0.04, TH - 0.03, 12), mat('#2f2b28')).at(0, 0, 0));
  for (const a of [0.78, -0.78]) tb.add(box(0.8, 0.04, 0.06, '#2f2b28', 0.3).at(0, 0.03, 0).rot(0, a, 0));
  solid(T[0], T[2], 0.86, 0.86);
  const seats = {}, SH = 0.72;   // altezza della seduta degli sgabelli
  const chair = (key, ang, R = 0.7) => {
    const x = T[0] + Math.sin(ang) * R, z = T[2] + Math.cos(ang) * R, c = put(new Node(), x, 0, z);
    c.rotation = [0, ang + Math.PI, 0];
    c.add(mesh(cylinder(0.2, 0.19, 0.04, 28), mat('#6b4a35')).at(0, SH - 0.06, 0));
    c.add(mesh(sphere(28, 12), mat('#f2a7b8', { rough: 0.9 })).at(0, SH - 0.025, 0).sc(0.195, 0.045, 0.195));
    // gambe unite alla seduta: partono da un anello sotto il sedile e si allargano fino a terra
    const wood = mat('#6b4a35'), TOP = SH - 0.07, rAt = (y) => 0.115 + (0.175 - 0.115) * (1 - y / TOP);
    c.add(mesh(cylinder(0.155, 0.15, 0.035, 28), wood).at(0, TOP - 0.01, 0));          // telaio sotto la seduta
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + k * Math.PI / 2, h = TOP + 0.02, d = rAt(0) - rAt(h), t = Math.atan2(d, h);
      const arm = new Node(); arm.rotation = [0, -a, 0]; c.add(arm);
      arm.add(mesh(cylinder(0.016, 0.019, Math.hypot(h, d), 10), wood).at(rAt(0), 0, 0).rot(0, 0, t));
    }
    c.add(mesh(torus(rAt(0.28), 0.012, 32, 8), wood).at(0, 0.28, 0));   // poggiapiedi, tocca le gambe
    solid(x, z, 0.4, 0.4);
    const yaw = ang + Math.PI, back = 0.03;
    seats[key] = { pos: [x - Math.sin(yaw) * back, SH + 0.06 - 0.8, z - Math.cos(yaw) * back], yaw, chairPos: [x, 0, z] };
    return c;
  };
  chair('player', -Math.PI / 2 - 0.25);   // a sinistra del tavolino
  chair('giorgia', Math.PI / 2 + 0.25);   // a destra
  chair('alice', Math.PI);                // dietro, di fronte alla telecamera
  // tavolino vuoto accanto (atmosfera)
  const t2 = put(new Node(), -1.9, 0, 0.9);
  t2.add(mesh(cylinder(0.36, 0.36, 0.035, 36), mat('#2b2a2a', { rough: 0.35, spec: 0.3, shin: 50 })).at(0, 0.72, 0));
  t2.add(mesh(cylinder(0.035, 0.04, 0.72, 12), mat('#2f2b28')));
  t2.add(mesh(cylinder(0.03, 0.025, 0.12, 12), mat('#ffffff')).at(0, 0.755, 0)); t2.add(mesh(sphere(10, 8), mat('#ef85a0')).at(0, 0.9, 0).sc(0.04));
  solid(-1.9, 0.9, 0.75, 0.75);
  // lampioncini
  for (const x of [-4.2, 4.6]) { put(mesh(cylinder(0.03, 0.04, 2.6, 10), mat('#3a3636')), x, 0, 2.2); put(mesh(sphere(16, 12), mat('#fff6d8', { unlit: true })), x, 2.7, 2.2).sc(0.14); }

  return {
    root, colliders, interactables: [],
    bounds: { minX: -3.9, maxX: 3.5, minZ: FZ + 0.35, maxZ: 3.2 },
    camBounds: { minX: -6, maxX: 6, minZ: FZ + 0.15, maxZ: 6, maxY: 3.6 },
    spawn: [2.6, 0, 2.5], spawnYaw: Math.PI + 0.5,
    clear: '#e4eff5',
    table: T, tableH: TH, seats,
    spots: { waitressHome: [-2.2, 0, FZ + 0.55], waitressTable: [T[0] + 0.62, 0, T[2] + 0.62], door: [-2.2, 0, FZ + 0.2] },
    shadowBox: { center: [0, 1, -0.5], size: 5.2 },
  };
}

// ---------- cibi e bevande del menù (dalle illustrazioni "alimenti") ----------
export const MENU = {
  bevande: [
    { id: 'cappuccino', name: 'Cappuccino' }, { id: 'caffe', name: 'Caffè' },
    { id: 'te', name: 'Tè' }, { id: 'succo', name: "Succo d'arancia" },
  ],
  cibi: [
    { id: 'brioche', name: 'Brioche semplice' }, { id: 'briocheCrema', name: 'Brioche alla crema' },
    { id: 'briocheCioccolato', name: 'Brioche al cioccolato' }, { id: 'biscotti', name: 'Biscotti' }, { id: 'toast', name: 'Toast' },
  ],
};
export const MENU_NAME = Object.fromEntries([...MENU.bevande, ...MENU.cibi].map(m => [m.id, m.name]));
const strip = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'");
// riconosce le voci del menù nel testo libero digitato dalla giocatrice
export function parseOrder(text) {
  const t = ' ' + strip(text).replace(/[^a-z' ]+/g, ' ') + ' ';
  const out = [];
  const has = (re) => re.test(t);
  if (has(/cappuc/)) out.push('cappuccino');
  if (has(/\bcaff|\bespresso|\bmacchiat/)) out.push('caffe');
  if (has(/\b(te|the|tea|tisana)\b/)) out.push('te');
  if (has(/succo|spremut|arancia|aranciata/)) out.push('succo');
  const crema = has(/crema/), ciocc = has(/ciocc|nutella|cacao/), plain = has(/semplice|vuot|liscia|normale/);
  const brioche = has(/brioch|cornett|croissant|briosc/);
  if (crema) out.push('briocheCrema');
  if (ciocc) out.push('briocheCioccolato');
  if ((brioche && !crema && !ciocc) || (brioche && plain)) out.push('brioche');
  if (has(/biscott|cookie|frollin/)) out.push('biscotti');
  if (has(/toast|tost|tramezz|panin/)) out.push('toast');
  return [...new Set(out)];
}
export const isDrink = (id) => MENU.bevande.some(m => m.id === id);

function croissant(col = '#efb15b') {
  const g = new Node(), pts = [];
  for (let i = 0; i <= 16; i++) { const a = -1.05 + 2.1 * i / 16; pts.push([Math.sin(a) * 0.07, 0, -Math.cos(a) * 0.07 + 0.05]); }
  g.add(mesh(tube(pts, (t) => 0.012 + 0.03 * Math.sin(Math.PI * t) ** 0.8, 14, 32), mat(col, { rough: 0.6 })).sc(1, 0.75, 1));
  for (let k = 1; k < 5; k++) { const t = k / 5, a = -1.05 + 2.1 * t, r = 0.012 + 0.03 * Math.sin(Math.PI * t) ** 0.8; g.add(mesh(torus(r * 1.02, 0.003, 18, 5), mat('#c98436'), false).at(Math.sin(a) * 0.07, 0, -Math.cos(a) * 0.07 + 0.05).rot(0, -a, Math.PI / 2).sc(1, 0.75, 1)); }
  return g;
}
const white = () => mat('#ffffff', { rough: 0.35, spec: 0.25, shin: 50 });
// piatti BIANCHI (#FFFFFF) ben visibili sul tavolo nero: fondo pieno, bordo rialzato, visibili da ogni lato
// colore dei piatti: bianco nel bar; grigio nel questionario (foodModel(id, { plate: '#…' }))
let PLATE_COL = null;
const plateMat = () => PLATE_COL ? mat(PLATE_COL, { rough: 0.32, spec: 0.35, shin: 60, double: true }) : mat('#ffffff', { rough: 0.35, spec: 0.25, shin: 50, double: true });
function plate(r = 0.09) {
  const g = new Node();
  g.add(mesh(cylinder(r * 0.72, r * 0.68, 0.006, 32), plateMat()));
  g.add(mesh(lathe([[r * 0.7, 0.006], [r, 0.014], [r * 1.02, 0.018], [r * 0.99, 0.02], [r * 0.68, 0.009]], 32), plateMat()));
  return g;
}
function saucer() {
  const g = new Node();
  g.add(mesh(cylinder(0.05, 0.047, 0.005, 28), plateMat()));
  g.add(mesh(lathe([[0.049, 0.005], [0.07, 0.011], [0.071, 0.014], [0.068, 0.015], [0.048, 0.008]], 28), plateMat()));
  return g;
}
// ogni modello ha: node (radice) e edible (parti che si consumano mangiando)
export function foodModel(id, { plate: plateCol = null } = {}) {
  PLATE_COL = plateCol;
  try { return foodModelIn(id, !!plateCol); } finally { PLATE_COL = null; }
}
function foodModelIn(id, onPlate) {
  const g = new Node(), edible = [];
  const E = (n) => { edible.push(n); return n; };
  if (id === 'cappuccino' || id === 'caffe') {
    const big = id === 'cappuccino', r = big ? 0.045 : 0.03, h = big ? 0.07 : 0.05;
    g.add(saucer());
    g.add(mesh(lathe([[0, 0], [r * 0.7, 0], [r, h * 0.85], [r * 1.02, h]], 24), white()).at(0, 0.008, 0));
    // revisione 30/11 bis: tazze senza manico
    const liq = E(new Node().at(0, 0.008 + h * 0.86, 0)); g.add(liq);
    liq.add(mesh(disc(r * 0.93, 24), mat(big ? '#f3e2c6' : '#5a3420', { rough: 0.5 }), false));
    if (big) { liq.add(mesh(disc(r * 0.45, 20), mat('#c48a58'), false).at(0, 0.001, 0).sc(1, 1, 0.8)); }
  } else if (id === 'te') {
    g.add(saucer());
    g.add(mesh(lathe([[0, 0], [0.034, 0], [0.04, 0.085], [0.041, 0.09]], 24), mat('#d9eef5', { opacity: 0.55, rough: 0.1, spec: 0.5, shin: 80, double: true })).at(0, 0.008, 0));
    const liq = E(mesh(cylinder(0.036, 0.032, 0.06, 20), mat('#e9b65a', { opacity: 0.85 })).at(0, 0.012, 0)); g.add(liq);
    g.add(mesh(tube([[0.0, 0.09, 0], [0.03, 0.1, 0.01], [0.05, 0.06, 0.03]], 0.0012, 4, 6), mat('#ffffff'), false));
    g.add(mesh(rbox(0.022, 0.026, 0.003, 0.2), mat('#f6cf73')).at(0.05, 0.05, 0.032));
  } else if (id === 'succo') {
    if (onPlate) g.add(saucer().at(0, -0.005, 0));   // nel questionario anche il succo sta su un piattino
    g.add(mesh(lathe([[0, 0], [0.03, 0], [0.036, 0.12], [0.037, 0.125]], 24), mat('#e8f3f7', { opacity: 0.45, rough: 0.1, spec: 0.5, shin: 80, double: true })));
    const liq = E(mesh(cylinder(0.033, 0.029, 0.1, 20), mat('#f5a23a', { opacity: 0.92 })).at(0, 0.004, 0)); g.add(liq);
    g.add(mesh(cylinder(0.03, 0.03, 0.008, 20, true), mat('#f7b04a')).at(0.03, 0.115, 0).rot(Math.PI / 2, 0, 0.3).sc(1, 1, 1));
    g.add(mesh(tube([[-0.01, 0.06, 0], [-0.015, 0.16, 0.01]], 0.003, 6, 3), mat('#ef85a0')));
  } else if (id.startsWith('brioche')) {
    g.add(plate());
    const c = E(croissant()); c.at(0, 0.03, -0.02); g.add(c);
    if (id === 'briocheCrema') { c.add(mesh(sphere(12, 10), mat('#f7e08a', { rough: 0.4 })).at(0.06, 0.005, 0.05).sc(0.016, 0.012, 0.016)); for (let i = 0; i < 12; i++) c.add(mesh(sphere(6, 4), mat('#ffffff'), false).at(Math.cos(i * 2.4) * 0.05, 0.03, Math.sin(i * 2.4) * 0.03 + 0.03).sc(0.003)); }
    if (id === 'briocheCioccolato') { const z = []; for (let i = 0; i <= 12; i++) z.push([-0.06 + i * 0.01, 0.034 - Math.abs(i / 12 - 0.5) * 0.02, (i % 2 ? 0.035 : -0.0) + 0.0]); c.add(mesh(tube(z, 0.004, 6, 30), mat('#5a3320', { rough: 0.3, spec: 0.3, shin: 40 }), false)); }
  } else if (id === 'biscotti') {
    g.add(plate(0.085));
    for (const [x, z, a] of [[-0.03, 0.01, 0.2], [0.03, -0.015, -0.3], [0.005, 0.035, 0.1]]) {
      const b = E(new Node().at(x, 0.018, z).rot(a, a, 0)); g.add(b);
      b.add(mesh(cylinder(0.03, 0.03, 0.01, 20), mat('#d9a35e', { rough: 0.8 })));
      for (let i = 0; i < 5; i++) b.add(mesh(sphere(6, 4), mat('#4e2f1d'), false).at(Math.cos(i * 1.3) * 0.017, 0.01, Math.sin(i * 1.3) * 0.017).sc(0.005));
    }
  } else if (id === 'toast') {
    g.add(plate());
    for (const [x, a] of [[-0.025, 0.4], [0.03, -0.5]]) {
      const t = E(new Node().at(x, 0.012, 0).rot(0, a, 0)); g.add(t);
      const tri = [[-0.045, -0.04], [0.045, -0.04], [-0.045, 0.05]];
      t.add(mesh(prism(tri, 0.012), mat('#f2d29a')));
      t.add(mesh(prism(tri.map(([u, v]) => [u * 1.02, v * 1.02]), 0.006), mat('#f2a3a3')).at(0, 0.012, 0));
      t.add(mesh(prism(tri.map(([u, v]) => [u * 1.03, v * 1.03]), 0.004), mat('#f7d35c')).at(0, 0.018, 0));
      t.add(mesh(prism(tri, 0.012), mat('#efc98a')).at(0, 0.022, 0));
    }
  }
  return { node: g, edible };
}
