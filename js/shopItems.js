// SCENA 5 – capi e accessori 3D (Fig. 1–7): cappelli, borse, magliette e top, pantaloni e gonne, scarpe.
// Forme piatte e campiture come nelle illustrazioni, ma con volume: sagome estruse con i bordi arrotondati, cappelli al tornio.
import { Node, mesh, mat, rbox, cylinder, sphere, lathe, tube, torus, Geometry, M4 } from './m3d.js';

// ---------- geometria: sagoma 2D (piano xy, senso antiorario) → solido con bordi arrotondati ----------
function chaikin(pts, it = 2) {   // arrotonda gli spigoli; i punti con il terzo valore = 1 restano spigoli vivi
  let p = pts;
  for (let k = 0; k < it; k++) {
    const o = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      if (a[2]) o.push(a); else o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
      if (!b[2]) o.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    p = o;
  }
  return p.map(q => [q[0], q[1]]);
}
const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
// triangolazione a "orecchie" (poligono semplice, antiorario)
function earcut(p) {
  const n = p.length, V = [...Array(n).keys()], out = [];
  const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const same = (q, a) => Math.abs(q[0] - a[0]) < 1e-9 && Math.abs(q[1] - a[1]) < 1e-9;
  const inside = (q, a, b, c) => !same(q, a) && !same(q, b) && !same(q, c) && cr(a, b, q) >= -1e-12 && cr(b, c, q) >= -1e-12 && cr(c, a, q) >= -1e-12;
  let guard = 0;
  while (V.length > 3 && guard++ < 10000) {
    let cut = false;
    for (let i = 0; i < V.length; i++) {
      const ia = V[(i + V.length - 1) % V.length], ib = V[i], ic = V[(i + 1) % V.length];
      const a = p[ia], b = p[ib], c = p[ic];
      if (cr(a, b, c) <= 1e-12) continue;
      let ok = true;
      for (const j of V) { if (j === ia || j === ib || j === ic) continue; if (inside(p[j], a, b, c)) { ok = false; break; } }
      if (!ok) continue;
      out.push(ia, ib, ic); V.splice(i, 1); cut = true; break;
    }
    if (!cut) { // poligono degenere: chiude a ventaglio
      for (let i = 1; i < V.length - 1; i++) out.push(V[0], V[i], V[i + 1]);
      return out;
    }
  }
  if (V.length === 3) out.push(V[0], V[1], V[2]);
  return out;
}
// d = spessore totale, b = raggio dello smusso, puff = gonfiore al centro delle facce
export function inflate(outline, d, b, { smooth = 2, segs = 3, wrinkle = null } = {}) {
  let P = chaikin(outline, smooth);
  if (area(P) < 0) P = P.reverse();
  const n = P.length, N = [];
  for (let i = 0; i < n; i++) {   // normali esterne (bisettrici)
    const a = P[(i + n - 1) % n], c = P[i], e = P[(i + 1) % n];
    const n1 = [c[1] - a[1], -(c[0] - a[0])], n2 = [e[1] - c[1], -(e[0] - c[0])];
    const l1 = Math.hypot(...n1) || 1, l2 = Math.hypot(...n2) || 1;
    let m = [n1[0] / l1 + n2[0] / l2, n1[1] / l1 + n2[1] / l2]; const lm = Math.hypot(...m) || 1; m = [m[0] / lm, m[1] / lm];
    const cosh = Math.max(0.5, m[0] * n1[0] / l1 + m[1] * n1[1] / l1);
    N.push([m[0] / cosh, m[1] / cosh]);
  }
  const zs = Math.max(0, d / 2 - b), rings = [];
  const ring = (inset, z) => P.map((q, i) => [q[0] - N[i][0] * inset, q[1] - N[i][1] * inset, z]);
  for (let k = segs; k >= 0; k--) { const a = k / segs * Math.PI / 2; rings.push(ring(b * (1 - Math.cos(a)), -zs - b * Math.sin(a))); }
  for (let k = 0; k <= segs; k++) { const a = k / segs * Math.PI / 2; rings.push(ring(b * (1 - Math.cos(a)), zs + b * Math.sin(a))); }
  const pos = [], idx = [];
  rings.forEach(r => r.forEach(v => pos.push(...v)));
  if (wrinkle) for (let i = 0; i < pos.length; i += 3) { const dz = wrinkle(pos[i], pos[i + 1]); pos[i + 2] += Math.sign(pos[i + 2] || 1) * dz; }   // pieghe della stoffa
  for (let m = 0; m < rings.length - 1; m++) for (let i = 0; i < n; i++) {
    const a = m * n + i, b2 = m * n + (i + 1) % n, c = (m + 1) * n + (i + 1) % n, e = (m + 1) * n + i;
    idx.push(a, b2, c, a, c, e);
  }
  // facce: poligono rientrato, con un punto centrale gonfiato per lato (volume morbido)
  const tri = earcut(P), last = (rings.length - 1) * n;
  for (let t = 0; t < tri.length; t += 3) { idx.push(last + tri[t], last + tri[t + 1], last + tri[t + 2]); idx.push(tri[t], tri[t + 2], tri[t + 1]); }
  const g = new Geometry(pos, Geometry.computeNormals(new Float32Array(pos), idx), null, idx);
  return g;
}
// metà destra (dal fondo al centro del collo, x ≥ 0) → sagoma completa simmetrica
function sym(half) {
  const L = half.slice(1, -1).reverse().map(([x, y, c]) => [-x, y, c]);
  return [...half, ...L];
}
const M = (c, o = {}) => mat(c, { rough: 0.85, double: true, ...o });
const W = (c, o = {}) => mat(c, { rough: 0.6, spec: 0.12, shin: 30, ...o });

// ---------- gruccia ----------
const WOOD = '#b98a62';
function hanger(w = 0.2, y = 0.0, clips = false) {
  const g = new Node(), m = W(WOOD);
  g.add(mesh(tube([[0, y + 0.02, 0], [0, y + 0.07, 0], [0.012, y + 0.105, 0], [0.032, y + 0.125, 0], [0.02, y + 0.15, 0], [-0.005, y + 0.145, 0]], 0.0045, 8), W('#9a7a5c')));
  if (clips) {
    g.add(mesh(tube([[-w, y, 0], [0, y + 0.012, 0], [w, y, 0]], 0.011, 10), m));
    for (const s of [-1, 1]) g.add(mesh(rbox(0.018, 0.05, 0.03, 0.3), W('#5a5654')).at(s * (w - 0.03), y - 0.025, 0));
  } else g.add(mesh(tube([[-w, y - 0.055, 0], [-w * 0.5, y - 0.02, 0], [0, y + 0.015, 0], [w * 0.5, y - 0.02, 0], [w, y - 0.055, 0]], 0.012, 10), m));
  return g;
}

// ---------- sagome dei capi (metri; y = 0 alla linea delle spalle o della vita) ----------
const OUT = {
  tee: sym([[0, -0.6], [0.2, -0.6], [0.205, -0.22, 1], [0.33, -0.3], [0.37, -0.17], [0.15, -0.015], [0.07, 0.0, 1], [0.035, -0.035], [0, -0.06]]),
  shirt: sym([[0, -0.66], [0.2, -0.64], [0.205, -0.22, 1], [0.24, -0.63], [0.31, -0.63], [0.25, -0.08], [0.15, -0.015], [0.065, 0.005, 1], [0, -0.09]]),
  sweater: sym([[0, -0.6], [0.21, -0.6], [0.21, -0.25, 1], [0.28, -0.66], [0.35, -0.64], [0.29, -0.1], [0.16, -0.01], [0.07, 0.0, 1], [0, -0.04]]),
  tank: sym([[0, -0.45], [0.17, -0.45], [0.175, -0.16], [0.13, -0.08], [0.11, 0.0, 1], [0.07, 0.0, 1], [0.035, -0.05], [0, -0.06]]),
  dress: sym([[0, -1.0], [0.3, -1.0], [0.16, -0.36], [0.15, -0.2], [0.17, -0.1], [0.12, 0.0, 1], [0.07, 0.0, 1], [0.03, -0.05], [0, -0.07]]),
  dressS: sym([[0, -1.02], [0.29, -1.02], [0.17, -0.38], [0.165, -0.2], [0.27, -0.25], [0.3, -0.15], [0.15, -0.015], [0.07, 0.0, 1], [0.03, -0.05], [0, -0.07]]),
  skirt: sym([[0, -0.52], [0.33, -0.5], [0.15, -0.02], [0.15, 0.03, 1], [0, 0.03]]),
  skirtLong: sym([[0, -0.8], [0.37, -0.78], [0.15, -0.02], [0.15, 0.03, 1], [0, 0.03]]),
  wide: sym([[0, -0.2], [0.025, -0.24], [0.045, -1.02, 1], [0.3, -1.02, 1], [0.2, -0.05], [0.18, 0.03, 1], [0, 0.03]]),
  flare: sym([[0, -0.22], [0.025, -0.26], [0.05, -0.68], [0.03, -1.0, 1], [0.25, -1.0, 1], [0.17, -0.66], [0.19, -0.1], [0.175, 0.03, 1], [0, 0.03]]),
  straight: sym([[0, -0.2], [0.025, -0.24], [0.05, -1.0, 1], [0.19, -1.0, 1], [0.18, 0.0], [0.17, 0.03, 1], [0, 0.03]]),
};
function garment(kind, col, { hang = true, detail = null } = {}) {
  const g = new Node(), m = M(col);
  const top = !['skirt', 'skirtLong', 'wide', 'flare', 'straight'].includes(kind);
  // revisione 30/11: capi più sottili, come stoffa vera, con pieghe morbide verticali che si aprono verso l'orlo
  const lowest = Math.min(...OUT[kind].map(p => p[1]));
  const wrinkle = (x, y) => { const f = Math.max(0, Math.min(1, (y - lowest * 0.35) / (lowest * 0.65))); return f * 0.0065 * (Math.sin(x * 46 + 0.6) + 0.5 * Math.sin(x * 97 + 2.1)); };
  g.add(mesh(inflate(OUT[kind], top ? 0.034 : 0.032, 0.012, { wrinkle }), m));
  detail?.(g);
  if (hang) g.add(hanger(top ? 0.17 : 0.16, top ? 0.0 : 0.05, !top));
  return g;
}
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return '#' + [n >> 16 & 255, n >> 8 & 255, n & 255].map(f).map(v => v.toString(16).padStart(2, '0')).join(''); };
const flat = (w, h, col, x, y, z = 0.018) => mesh(rbox(w, h, 0.006, 0.3), M(col)).at(x, y, z);

// ---------- capi del gioco (Fig. 3–6) ----------
export function teeRosa() { return garment('tee', '#d8ab9a', { detail: (g) => g.add(mesh(inflate([[-0.06, 0.0], [0, -0.055], [0.06, 0.0], [0, -0.02]], 0.006, 0.002, { smooth: 1 }), M('#b98d7d')).at(0, -0.004, 0.017)) }); }
export function camiciaBianca() {
  return garment('shirt', '#f7f0ea', { detail: (g) => {
    g.add(flat(0.012, 0.56, '#e9dfd6', 0, -0.36));
    for (const s of [-1, 1]) g.add(mesh(inflate([[0, -0.09], [s * 0.08, -0.03], [s * 0.07, 0.01], [0, -0.03]].map(p => s < 0 ? p : p), 0.008, 0.003, { smooth: 1 }), M('#efe5dc')).at(0, 0, 0.017));
    for (let i = 0; i < 5; i++) g.add(mesh(sphere(8, 6), W('#d9cfc6')).at(0.012, -0.15 - i * 0.1, 0.021).sc(0.007));
  } });
}
export function magliaVerde() { return garment('sweater', '#27a24b', { detail: (g) => { g.add(mesh(torus(0.065, 0.008, 24, 6, Math.PI), M('#1f8a3e')).at(0, 0.005, 0.013).rot(Math.PI / 2, 0, Math.PI)); g.add(flat(0.4, 0.03, '#1f8a3e', 0, -0.585)); } }); }
export function canottaFucsia() { return garment('tank', '#ef44c9', { detail: (g) => g.add(mesh(inflate([[-0.07, 0.0], [0, -0.06], [0.07, 0.0], [0, -0.035]], 0.006, 0.002, { smooth: 1 }), M('#cf2fae')).at(0, -0.003, 0.017)) }); }
// ---------- gonne in 3D vero (revisione 30/11): corpo a tronco di cono con pieghe morbide che si aprono verso l'orlo,
// orlo leggermente ondulato, cintura in vita, interno visibile sotto l'orlo; appese alla gruccia con le pinze ----------
function skirtGeo({ len, rw, rh, depth = 0.72, folds = 9, fold = 0.018, flare = 1, n = 72, m = 28 }) {
  const pos = [], idx = [];
  for (let j = 0; j <= m; j++) {
    const v = j / m, k = Math.pow(v, flare), r = rw + (rh - rw) * k, a = fold * Math.pow(v, 1.3);
    for (let i = 0; i <= n; i++) {
      const u = i / n * Math.PI * 2, wav = Math.sin(u * folds) + 0.35 * Math.sin(u * folds * 2 + 1.1);
      const rr = r + a * wav, y = -len * v + (v > 0.98 ? 0.006 * Math.sin(u * folds + 0.7) : 0);
      pos.push(Math.sin(u) * rr, y + 0.03, Math.cos(u) * rr * depth);
    }
  }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  return new Geometry(pos, Geometry.computeNormals(new Float32Array(pos), idx), null, idx);
}
function skirt3d(col, { len, rw = 0.15, rh, folds, fold, flare, band }) {
  const g = new Node();
  g.add(mesh(skirtGeo({ len, rw, rh, folds, fold, flare }), M(col, { rough: 0.8 })));
  // cintura in vita (un po' più scura) e piccolo bottone
  g.add(mesh(cylinder(rw + 0.004, rw + 0.004, 0.04, 48, false), M(band)).at(0, 0.01, 0).sc(1, 1, 0.72));
  g.add(mesh(sphere(10, 8), W(band)).at(0, 0.03, (rw + 0.006) * 0.72).sc(0.009));
  g.add(hanger(0.16, 0.05, true));
  return g;
}
export function gonnaAzzurra() { return skirt3d('#ccf0f1', { len: 0.52, rh: 0.3, folds: 8, fold: 0.032, flare: 0.85, band: '#b2e0e3' }); }
export function pantaloneMarrone() { return garment('wide', '#a97c6c', { detail: (g) => { g.add(flat(0.36, 0.035, '#97695a', 0, 0.01)); g.add(flat(0.006, 0.72, '#97695a', -0.11, -0.6)); g.add(flat(0.006, 0.72, '#97695a', 0.11, -0.6)); } }); }
export function jeansZampa() { return garment('flare', '#4e7ea8', { detail: (g) => { g.add(flat(0.33, 0.035, '#3f6b92', 0, 0.01)); for (const s of [-1, 1]) { g.add(flat(0.005, 0.86, '#6f9bc2', s * 0.1, -0.55)); g.add(mesh(inflate([[0, 0], [s * 0.1, -0.02], [s * 0.12, -0.09]].map(p => p), 0.004, 0.0015, { smooth: 1 }), M('#3f6b92')).at(s * 0.02, -0.03, 0.017)); } } }); }
export function gonnaGialla() { return skirt3d('#f1dc52', { len: 0.8, rh: 0.34, folds: 11, fold: 0.034, flare: 1.15, band: '#ddc63b' }); }
// capi appesi negli espositori del negozio (Fig. 1)
export const RACK_ITEMS = {
  grigi: () => garment('straight', '#4b4644'),
  abitoCipria: () => garment('dress', '#e2b0a0'),
  blusa: () => garment('shirt', '#f8f1ec'),
  cammello: () => garment('wide', '#a77c6c'),
  camicia: () => garment('shirt', '#faf4ef'),
  abitoBeige: () => garment('dressS', '#ead2c4'),
  teeRosa: () => garment('tee', '#d8a798'),
  abitoMarrone: () => garment('dress', '#6e5752'),
};

// ---------- cappelli ----------
export function fedora() {
  const g = new Node(), c = W('#7d5b48', { rough: 0.8 });
  g.add(mesh(lathe([[0.1, 0], [0.1, 0.03], [0.098, 0.09], [0.08, 0.12], [0.04, 0.128], [0, 0.118]], 32, { zs: 0.82 }), c));
  g.add(mesh(cylinder(0.104, 0.104, 0.032, 32, false), W('#573d2f')).at(0, 0.0, 0).sc(1, 1, 0.82));
  g.add(mesh(lathe([[0.1, -0.002], [0.17, 0.004], [0.205, 0.022], [0.207, 0.03], [0.17, 0.014], [0.1, 0.01]], 40, { zs: 0.86 }), c));
  return g;
}
export function cloche() {
  const g = new Node(), c = W('#7f919b', { rough: 0.85 });
  g.add(mesh(lathe([[0.105, 0], [0.108, 0.05], [0.1, 0.1], [0.075, 0.13], [0.03, 0.14], [0, 0.138]], 32), c));
  g.add(mesh(cylinder(0.108, 0.108, 0.03, 32, false), W('#61737e')).at(0, 0.012, 0));
  g.add(mesh(cylinder(0.106, 0.17, 0.055, 40, false), c).at(0, -0.05, 0));
  return g;
}
export function berretto() {
  const g = new Node(), c = W('#c88e3c', { rough: 0.95 });
  g.add(mesh(lathe([[0.1, 0.04], [0.104, 0.08], [0.096, 0.14], [0.07, 0.175], [0.03, 0.188], [0, 0.19]], 32), c));
  g.add(mesh(cylinder(0.112, 0.112, 0.065, 32), W('#b97f31', { rough: 0.95 })).at(0, 0.0, 0));
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; g.add(mesh(rbox(0.004, 0.06, 0.004, 0.5), W('#a87129')).at(Math.sin(a) * 0.113, 0.033, Math.cos(a) * 0.113)); }
  return g;
}
export function basco() {
  const g = new Node(), c = W('#a9d8f0', { rough: 0.9 });   // revisione 30/11: azzurro chiaro (forma e misure invariate)
  g.add(mesh(sphere(32, 16), c).at(0.015, 0.045, 0).sc(0.16, 0.05, 0.15).rot(0, 0, -0.12));
  g.add(mesh(cylinder(0.098, 0.1, 0.03, 32), W('#8cc4e2')).at(0, 0.0, 0));
  g.add(mesh(cylinder(0.006, 0.01, 0.03, 10), W('#8cc4e2')).at(0.01, 0.09, 0));
  return g;
}

// ---------- borse ----------
function handbag(col, dark, clasp = '#e8e2dc') {
  const g = new Node();
  g.add(mesh(inflate([[-0.135, 0], [0.135, 0], [0.12, 0.16, 1], [-0.12, 0.16, 1]], 0.1, 0.03, { smooth: 2 }), W(col)));
  g.add(mesh(inflate([[-0.125, 0.07], [0.125, 0.07], [0.125, 0.17, 1], [-0.125, 0.17, 1]], 0.012, 0.005, { smooth: 2 }), W(dark)).at(0, 0, 0.05));
  g.add(mesh(rbox(0.03, 0.022, 0.012, 0.3), W(clasp, { spec: 0.4, shin: 60 })).at(0, 0.085, 0.058));
  g.add(mesh(tube([[-0.075, 0.16, 0], [-0.065, 0.24, 0], [0, 0.27, 0], [0.065, 0.24, 0], [0.075, 0.16, 0]], 0.009, 10), W(dark)));
  return g;
}
export function borsaGrigia() { return handbag('#5f5755', '#4b4442'); }
export function borsaBeige() { return handbag('#b1836a', '#9a6f57'); }
export function borsaVerde() {
  const g = new Node();
  g.add(mesh(inflate([[-0.13, 0.0], [0.13, 0.0], [0.135, 0.15, 1], [-0.135, 0.15, 1]], 0.08, 0.035, { smooth: 2 }), W('#8c9c7c')));
  g.add(mesh(inflate([[-0.135, 0.04], [0.135, 0.04], [0.14, 0.16, 1], [-0.14, 0.16, 1]], 0.012, 0.005), W('#7c8c6c')).at(0, 0, 0.042));
  g.add(mesh(rbox(0.035, 0.12, 0.01, 0.3), W('#6c7c5d')).at(0, 0.07, 0.052));
  g.add(mesh(rbox(0.04, 0.03, 0.012, 0.2), W('#c9c2b0', { spec: 0.4, shin: 60 })).at(0, 0.05, 0.058));
  g.add(mesh(tube([[-0.125, 0.14, 0], [-0.1, 0.33, 0], [0, 0.42, 0], [0.1, 0.33, 0], [0.125, 0.14, 0]], 0.008, 10), W('#7c8c6c')));
  return g;
}
export function borsaBlu() {
  const g = new Node();
  g.add(mesh(inflate([[-0.13, 0.0], [0.13, 0.0], [0.13, 0.14, 1], [-0.13, 0.14, 1]], 0.09, 0.035), W('#5c50ef')));
  g.add(mesh(inflate([[-0.13, 0.05], [0.13, 0.05], [0.13, 0.15, 1], [-0.13, 0.15, 1]], 0.012, 0.005), W('#4f43dc')).at(0, 0, 0.047));
  for (const s of [-1, 1]) { g.add(mesh(rbox(0.03, 0.11, 0.01, 0.3), W('#3e33c0')).at(s * 0.06, 0.07, 0.056)); g.add(mesh(rbox(0.036, 0.028, 0.012, 0.2), W('#c9c6dd', { spec: 0.4, shin: 60 })).at(s * 0.06, 0.04, 0.06)); }
  g.add(mesh(tube([[-0.09, 0.14, 0], [-0.085, 0.24, 0], [0, 0.27, 0], [0.085, 0.24, 0], [0.09, 0.14, 0]], 0.009, 10), W('#4f43dc')));
  return g;
}

// ---------- scarpe 3D (revisione 9: più realistiche) ----------
// Ogni scarpa è costruita «a sezioni» dal tallone (t = 0) alla punta (t = 1): suola con spessore, sottopiede che sale verso il
// tacco, tomaia (due pareti che si chiudono sulla punta e si aprono sul collo del piede), fodera interna più chiara, tacco.
// Asse x = lunghezza (punta verso +x), y = alto, z = larghezza (come prima: bounds/fitted e le inquadrature non cambiano).
const sstep = (a, b, t) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const lerpN = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
// mezza larghezza della pianta del piede (tallone tondo, pianta larga, punta arrotondata)
function footW(t, wide = 1) {
  let w = (0.027 + 0.016 * Math.sin(Math.min(1, t / 0.7) * Math.PI / 2)) * wide;
  if (t < 0.1) w *= Math.sqrt(Math.max(0, 1 - Math.pow((0.1 - t) / 0.1, 2)));
  if (t > 0.72) w *= Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.72) / 0.28, 2)));
  return w;
}
function loftGeo(N, M, pt, closed = false) {
  const pos = [], uv = [], idx = [], cols = closed ? M : M + 1;
  for (let i = 0; i <= N; i++) for (let j = 0; j < cols; j++) { pos.push(...pt(i / N, j / M)); uv.push(j / M, i / N); }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = i * cols + j, b = i * cols + (closed ? (j + 1) % cols : j + 1), c = a + cols, d = b + cols;
    idx.push(a, b, c, b, d, c);
  }
  return new Geometry(pos, Geometry.computeNormals(pos, idx), uv, idx);
}
// S: { L, y0(t) sottopiede, H(t) altezza della tomaia, c(t) altezza delle pareti (≥ H = chiusa), sole, wide }
function shoe3d(S, col, lining, soleCol, gloss = false) {
  const g = new Node(), L = S.L, X = (t) => -L / 2 + t * L, wide = S.wide || 1, N = 40;
  const up = W(col, { double: true, ...(gloss ? { spec: 0.75, shin: 90 } : {}) }), lin = M(lining), so = W(soleCol, { double: true });
  // suola (sezione a rettangolo arrotondato che segue il sottopiede)
  const st = S.sole || 0.009;
  g.add(mesh(loftGeo(N, 16, (t, u) => {
    const a = u * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), w = footW(t, wide) * 1.06;
    const zz = w * Math.sign(ca) * Math.pow(Math.abs(ca), 0.35), hh = st / 2, yc = S.y0(t) - hh;
    return [X(t), yc + hh * Math.sign(sa) * Math.pow(Math.abs(sa), 0.35), zz];
  }, true), so));
  // tomaia: due pareti (destra e sinistra) che salgono fino a c(t) e si uniscono quando c(t) ≥ H(t)
  for (const side of [1, -1]) for (const [mat_, k] of [[up, 1], [lin, 0.94]]) {
    g.add(mesh(loftGeo(N, 10, (t, u) => {
      const w = footW(t, wide) * k, H = S.H(t) * k, c = S.c(t), fl = c >= H ? Math.PI / 2 : Math.asin(Math.max(0, Math.min(1, c / Math.max(1e-4, H))));
      const f = u * fl;
      return [X(t), S.y0(t) + Math.sin(f) * H, side * w * Math.cos(f)];
    }), mat_));
  }
  return g;
}
const PUMP_S = {
  L: 0.235, sole: 0.006,
  y0: (t) => 0.072 * (1 - sstep(0.16, 0.62, t)) + 0.006,
  H: (t) => t > 0.55 ? 0.012 + 0.03 * Math.sqrt(Math.max(0, (1 - t) / 0.45)) : 0.06,
  c: (t) => t < 0.2 ? 0.058 : t < 0.46 ? lerpN(0.058, 0.016, (t - 0.2) / 0.26) : t < 0.6 ? lerpN(0.016, 0.06, (t - 0.46) / 0.14) : 1,
};
const FLAT_S = {
  L: 0.235, sole: 0.008,
  y0: () => 0.008,
  H: (t) => t > 0.5 ? 0.01 + 0.027 * Math.sqrt(Math.max(0, (1 - t) / 0.5)) : 0.05,
  c: (t) => t < 0.52 ? 0.027 - 0.004 * sstep(0.2, 0.5, t) : t < 0.6 ? lerpN(0.023, 0.05, (t - 0.52) / 0.08) : 1,
};
const MJ_S = {
  L: 0.235, sole: 0.01, wide: 1.04,
  y0: (t) => 0.016 * (1 - sstep(0.2, 0.55, t)) + 0.01,
  H: (t) => t > 0.48 ? 0.013 + 0.032 * Math.sqrt(Math.max(0, (1 - t) / 0.52)) : 0.055,
  c: (t) => t < 0.48 ? 0.036 : t < 0.56 ? lerpN(0.036, 0.06, (t - 0.48) / 0.08) : 1,
};
const BOOT_S = {
  L: 0.24, sole: 0.012, wide: 1.05,
  y0: (t) => 0.03 * (1 - sstep(0.18, 0.55, t)) + 0.012,
  H: (t) => t > 0.5 ? 0.016 + 0.04 * Math.sqrt(Math.max(0, (1 - t) / 0.5)) : 0.075,
  c: () => 1,
};
function heelPost(x, h, rTop, rBot, col) {   // tacco (rastremato) sotto il tallone
  const n = mesh(cylinder(rTop, rBot, h, 18), W(col, { spec: 0.4, shin: 60 })); n.position = [x, 0, 0]; return n;
}
function pair(make, gap = 0.1) {
  const g = new Node();
  const a = make(), b = make();
  a.at(-gap * 0.35, 0.045, -0.06); b.at(gap * 0.35, 0, 0.03);
  g.add(a, b); return g;
}
export function decollete() {
  return pair(() => {
    const s = shoe3d(PUMP_S, '#2b2727', '#c7ad9b', '#1c1a1a', true);
    s.add(heelPost(-PUMP_S.L / 2 + 0.022, 0.074, 0.012, 0.0045, '#1f1c1c'));
    return s;
  });
}
export function ballerine() {
  return pair(() => {
    const s = shoe3d(FLAT_S, '#262222', '#cdb7a6', '#3a3433');
    const x = -FLAT_S.L / 2 + 0.6 * FLAT_S.L, y = 0.008 + FLAT_S.H(0.6) + 0.002;   // fiocchetto sulla punta
    for (const z of [-1, 1]) s.add(mesh(sphere(14, 10), W('#3a3433')).at(x, y, z * 0.011).sc(0.007, 0.004, 0.011).rot(0, 0, 0.2));
    s.add(mesh(sphere(10, 8), W('#3a3433')).at(x, y + 0.001, 0).sc(0.005));
    return s;
  });
}
export function stivali() {
  return pair(() => {
    const s = shoe3d(BOOT_S, '#4a382f', '#7a5b49', '#2f231e');
    const hx = -BOOT_S.L / 2 + 0.06;
    // gambale (tubo aperto in alto, appena svasato) e orlo
    const sh = mesh(loftGeo(16, 24, (t, u) => { const a = u * Math.PI * 2, y = 0.05 + t * 0.3, r = 0.039 + 0.006 * t; return [hx + Math.cos(a) * r * 1.12, y, Math.sin(a) * r]; }, true), W('#4a382f', { double: true }));
    s.add(sh);
    s.add(mesh(cylinder(0.046, 0.046, 0.012, 24), W('#3d2e26')).at(hx, 0.345, 0).sc(1.12, 1, 1));
    s.add(heelPost(-BOOT_S.L / 2 + 0.024, 0.036, 0.02, 0.018, '#2f231e'));
    return s;
  });
}
export function maryJane() {
  return pair(() => {
    const s = shoe3d(MJ_S, '#a43234', '#e3c7b8', '#5e1d1f', true);
    const x = -MJ_S.L / 2 + 0.44 * MJ_S.L, w = footW(0.44, 1.04);
    // cinturino sul collo del piede con il bottoncino
    s.add(mesh(tube([[x, 0.03, -w], [x + 0.004, 0.056, -w * 0.55], [x + 0.006, 0.064, 0], [x + 0.004, 0.056, w * 0.55], [x, 0.03, w]], 0.0045, 8), W('#8f2a2c')));
    s.add(mesh(sphere(10, 8), W('#efe4d6', { spec: 0.4, shin: 60 })).at(x, 0.034, w + 0.003).sc(0.006));
    // calzino bianco (come nella figura)
    s.add(mesh(cylinder(0.031, 0.029, 0.12, 20), M('#f6efea')).at(-MJ_S.L / 2 + 0.05, 0.03, 0).sc(1.15, 1, 1));
    s.add(heelPost(-MJ_S.L / 2 + 0.024, 0.026, 0.02, 0.019, '#5e1d1f'));
    return s;
  }, 0.11);
}

// ---------- catalogo dell'outfit: categorie nell'ordine delle figure (cappelli, borse, top, sotto, scarpe) ----------
// cg = capo in stile Clean Girl (colori neutri), come confermato dall'utente
export const OUTFIT = [
  { key: 'cappello', name: 'Cappelli', items: [
    { id: 'fedora', name: 'Fedora marrone', cg: true, make: fedora, fit: 0.42 },
    { id: 'cloche', name: 'Cloche grigio', cg: true, make: cloche, fit: 0.4 },
    { id: 'berretto', name: 'Berretto senape', cg: false, make: berretto, fit: 0.32 },
    { id: 'basco', name: 'Basco azzurro', cg: false, make: basco, fit: 0.36 },
  ] },
  { key: 'borsa', name: 'Accessori', items: [
    { id: 'borsaGrigia', name: 'Borsa grigio scuro', cg: true, make: borsaGrigia, fit: 0.32 },
    { id: 'borsaBeige', name: 'Borsa cammello', cg: true, make: borsaBeige, fit: 0.32 },
    { id: 'borsaVerde', name: 'Borsa a tracolla verde', cg: false, make: borsaVerde, fit: 0.45 },
    { id: 'borsaBlu', name: 'Borsa blu elettrico', cg: false, make: borsaBlu, fit: 0.33 },
  ] },
  { key: 'top', name: 'Magliette e top', items: [
    { id: 'tee', name: 'T-shirt rosa cipria', cg: true, make: teeRosa, fit: 0.78 },
    { id: 'maglia', name: 'Maglia verde', cg: false, make: magliaVerde, fit: 0.82 },
    { id: 'canotta', name: 'Canotta fucsia', cg: false, make: canottaFucsia, fit: 0.62 },
    { id: 'camicia', name: 'Camicia bianca', cg: true, make: camiciaBianca, fit: 0.84 },
  ] },
  { key: 'sotto', name: 'Pantaloni e gonne', items: [
    { id: 'gonnaAzzurra', name: 'Gonna azzurra', cg: true, make: gonnaAzzurra, fit: 0.72 },
    { id: 'pantalone', name: 'Pantalone ampio marrone', cg: true, make: pantaloneMarrone, fit: 1.18 },
    { id: 'jeans', name: 'Jeans a zampa', cg: false, make: jeansZampa, fit: 1.18 },
    { id: 'gonnaGialla', name: 'Gonna gialla', cg: false, make: gonnaGialla, fit: 0.95 },
  ] },
  { key: 'scarpe', name: 'Scarpe', items: [
    { id: 'maryJane', name: 'Mary Jane rosse', cg: false, make: maryJane, fit: 0.36 },
    { id: 'decollete', name: 'Décolleté nere', cg: true, make: decollete, fit: 0.33 },
    { id: 'stivali', name: 'Stivali marroni', cg: false, make: stivali, fit: 0.5 },
    { id: 'ballerine', name: 'Ballerine nere', cg: true, make: ballerine, fit: 0.33 },
  ] },
];
export const ITEM = Object.fromEntries(OUTFIT.flatMap(c => c.items.map(i => [i.id, { ...i, cat: c.key }])));

// riquadro (min/max) di un oggetto, nelle coordinate del suo nodo radice
export function bounds(node) {
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
  const saved = [node.position, node.rotation, node.scale];
  node.position = [0, 0, 0]; node.rotation = [0, 0, 0]; node.scale = [1, 1, 1];
  node.update(null);
  const walk = (n) => {
    if (n.mesh) { const p = n.mesh.geo.pos, w = n.world; for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; const v = [w[0] * x + w[4] * y + w[8] * z + w[12], w[1] * x + w[5] * y + w[9] * z + w[13], w[2] * x + w[6] * y + w[10] * z + w[14]]; for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], v[k]); mx[k] = Math.max(mx[k], v[k]); } } }
    n.children.forEach(walk);
  };
  walk(node);
  [node.position, node.rotation, node.scale] = saved;
  return { mn, mx, c: [0, 1, 2].map(k => (mn[k] + mx[k]) / 2), s: [0, 1, 2].map(k => mx[k] - mn[k]) };
}
// nodo centrato e scalato per stare in un riquadro largo maxW e alto maxH (unità del livello 3D)
export function fitted(node, maxW, maxH = maxW) {
  const b = bounds(node), k = Math.min(maxW / b.s[0], maxH / b.s[1]);
  const inner = new Node(); inner.add(node); node.position = b.c.map(v => -v);
  const outer = new Node(); outer.add(inner); inner.scale = [k, k, k];
  outer.inner = inner; return outer;
}
