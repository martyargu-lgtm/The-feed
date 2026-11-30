// SCENA 4 – PRANZO: tavolo da pranzo in legno (Fig. 1–16), alimenti del toast, oggetti della composizione.
// Misure reali in metri; colori presi dalle illustrazioni.
import { Node, mesh, mat, rbox, plane, cylinder, sphere, disc, torus, tube, lathe, Geometry } from './m3d.js';
import { prism } from './scene2world.js';

const M = (c, o = {}) => mat(c, { rough: 0.6, ...o });
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); c._ver = 1; return c; };

// ---------- legno del tavolo (venature scure ondulate e nodi, come nelle figure) ----------
function woodTex() {
  return canvasTex(1400, 900, (c, w, h) => {
    c.fillStyle = '#d6a688'; c.fillRect(0, 0, w, h);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const knots = [];
    for (let i = 0; i < 9; i++) knots.push({ x: rnd() * w, y: rnd() * h, r: 18 + rnd() * 22 });
    c.strokeStyle = '#8f5f43'; c.lineCap = 'round';
    for (let y = -20; y < h + 20; y += 13 + rnd() * 9) {
      c.lineWidth = 2.5 + rnd() * 3.5;
      const ph = rnd() * 10, amp = 3 + rnd() * 5;
      let x = -20; c.beginPath();
      while (x < w + 20) {
        const len = 60 + rnd() * 260, gap = 18 + rnd() * 60;
        c.moveTo(x, y + Math.sin(x * 0.01 + ph) * amp);
        for (let t = x; t < x + len; t += 12) {
          let dy = Math.sin(t * 0.01 + ph) * amp;
          for (const k of knots) { const dx = t - k.x, d = Math.hypot(dx, y - k.y); if (d < k.r * 3) dy += (y > k.y ? 1 : -1) * (k.r * 3 - d) * 0.35; }
          c.lineTo(t, y + dy);
        }
        x += len + gap;
      }
      c.stroke();
    }
    c.strokeStyle = '#8f5f43'; c.lineWidth = 4;
    for (const k of knots) { c.beginPath(); c.ellipse(k.x, k.y, k.r * 1.6, k.r * 0.55, 0, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.ellipse(k.x, k.y, k.r * 0.7, k.r * 0.22, 0, 0, Math.PI * 2); c.fillStyle = '#8f5f43'; c.fill(); }
  });
}

// zona della penisola bianca della cucina dove si prepara il pranzo (niente tagliere: il piatto sta direttamente sul piano)
// T = centro della zona sul piano della penisola; chair = sgabello centrale (dove la protagonista mangia); front = bordo della penisola
export const DINING = { T: [0.15, 0.9315, -0.35], W: 0.62, D: 0.42, chair: [0.15, 0, 0.42], SH: 0.705, front: 0.1 };
export function addDiningTable(level) {
  const g = new Node().at(DINING.T[0], 0, DINING.T[2]); level.root.add(g);
  return { root: g, T: DINING.T, chair: DINING.chair };
}

// ---------- piatto azzurro (come nelle figure) ----------
export const PLATE_R = 0.135;
export function lunchPlate() {
  const g = new Node();
  g.add(mesh(lathe([[0, 0], [0.085, 0], [0.09, 0.006], [0.095, 0.009], [0.125, 0.014], [0.135, 0.02], [0.136, 0.022], [0.13, 0.021], [0.093, 0.012], [0, 0.011]], 56), mat('#9ccfe4', { rough: 0.35, spec: 0.25, shin: 50 })));
  g.add(mesh(disc(0.093, 48), mat('#b3dbeb', { rough: 0.4, spec: 0.2, shin: 40 }), false).at(0, 0.0115, 0));
  g.top = 0.012;
  return g;
}

// ---------- alimenti ----------
// fetta di pane: crosta e mollica (prisma dal contorno della fetta, cupola in alto = verso −z)
function sliceOutline(s = 1) {
  const p = [];
  for (let i = 0; i <= 6; i++) p.push([(-0.055 + i * 0.11 / 6) * s, 0.062 * s]);                      // lato basso
  for (let i = 1; i <= 5; i++) p.push([0.056 * s, (0.062 - i * 0.017) * s]);                           // lato destro
  for (let i = 1; i < 20; i++) { const a = i / 20 * Math.PI; p.push([Math.cos(a) * 0.056 * (1 + 0.1 * Math.sin(a)) * s, (-0.023 - Math.sin(a) * 0.058) * s]); }   // cupola
  for (let i = 0; i < 5; i++) p.push([-0.056 * s, (-0.023 + i * 0.017) * s]);                          // lato sinistro
  return p.reverse();
}
const BREAD = {
  normale: { crust: '#e2a35c', crumb: '#f7dfb2' },
  integrale: { crust: '#7d5136', crumb: '#a77b54', seeds: '#e1c99a' },
};
export function bread(kind) {
  const g = new Node(), B = BREAD[kind];
  g.add(mesh(prism(sliceOutline(1), 0.016), M(B.crust)));
  g.add(mesh(prism(sliceOutline(0.88), 0.0005), M(B.crumb, { rough: 0.9 }), false).at(0, 0.0162, 0.003));
  if (B.seeds) { let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) g.add(mesh(sphere(6, 4), M(i % 3 ? B.seeds : '#5b3a26'), false).at((r() - 0.5) * 0.09, 0.0168, (r() - 0.55) * 0.1).sc(0.0035, 0.0012, 0.002).rot(0, r() * 3, 0)); }
  g.top = 0.0168;
  return g;
}
// fascia piatta tra due contorni con lo stesso numero di punti (forme concave: mezzaluna) estrusa in altezza h
function band(outer, inner, h) {
  const pos = [], nrm = [], idx = [];
  const quad = (a, b, c, d, n) => { const k = pos.length / 3; for (const v of [a, b, c, d]) { pos.push(...v); nrm.push(...n); } idx.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const P = (q, y) => [q[0], y, q[1]];
  for (let i = 0; i < outer.length - 1; i++) {
    const o0 = outer[i], o1 = outer[i + 1], i0 = inner[i], i1 = inner[i + 1];
    quad(P(o0, h), P(i0, h), P(i1, h), P(o1, h), [0, 1, 0]);
    quad(P(o0, 0), P(o1, 0), P(i1, 0), P(i0, 0), [0, -1, 0]);
    const side = (a, b, out) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, n = [dz / l * out, 0, -dx / l * out]; quad(P(a, 0), P(a, h), P(b, h), P(b, 0), n); };
    side(o0, o1, 1); side(i1, i0, 1);
  }
  const g = new Geometry(pos, nrm, null, idx);
  return g;
}
// fetta di avocado a mezzaluna (polpa chiara, buccia verde scuro)
function avoSlice() {
  const g = new Node(), arc = (r, k) => { const p = []; for (let i = 0; i <= 14; i++) { const a = -1.25 + 2.5 * i / 14; p.push([Math.sin(a) * r, -Math.cos(a) * r * k]); } return p; };
  g.add(mesh(band(arc(0.044, 1), arc(0.026, 0.72), 0.006), M('#5f8a33', { double: true })));
  g.add(mesh(band(arc(0.041, 1), arc(0.028, 0.74), 0.0014), M('#d3df8e', { rough: 0.5, double: true }), false).at(0, 0.006, 0));
  g.add(mesh(band(arc(0.036, 1), arc(0.03, 0.78), 0.001), M('#e8eaa8', { double: true }), false).at(0, 0.0074, 0));
  return g;
}
export function avocado() {
  const g = new Node();
  for (let i = 0; i < 4; i++) g.add(avoSlice().at(-0.02 + i * 0.014, i * 0.0022, -0.028 + i * 0.019).rot(0, -0.75, 0));
  g.h = 0.012; return g;
}
// striscia di bacon ondulata (revisione 30/11): superfici continue e lisce, contorni netti;
// carne rosso scuro con una venatura più chiara e due strisce di grasso color crema ben distinte
function ribbon(len, w, th, wave, n = 64) {
  const pos = [], nrm = [], idx = [];
  const yAt = (x) => wave(x), slope = (x) => (wave(x + 1e-4) - wave(x - 1e-4)) / 2e-4;
  const push = (p, q) => { pos.push(...p); nrm.push(...q); return pos.length / 3 - 1; };
  const top = [], bot = [];
  for (let i = 0; i <= n; i++) {
    const x = -len / 2 + len * i / n, y = yAt(x), sl = slope(x), l = Math.hypot(sl, 1), N = [-sl / l, 1 / l, 0];
    top.push([push([x, y + th, -w / 2], N), push([x, y + th, w / 2], N)]);
    bot.push([push([x, y, -w / 2], N.map(v => -v)), push([x, y, w / 2], N.map(v => -v))]);
  }
  for (let i = 0; i < n; i++) {
    const [a, b] = top[i], [c, d] = top[i + 1]; idx.push(a, b, d, a, d, c);
    const [e, f] = bot[i], [g2, h] = bot[i + 1]; idx.push(e, g2, h, e, h, f);
  }
  // bordi laterali
  for (const side of [0, 1]) {
    const z = side ? w / 2 : -w / 2, nz = side ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const x0 = -len / 2 + len * i / n, x1 = -len / 2 + len * (i + 1) / n;
      const k = [push([x0, yAt(x0), z], [0, 0, nz]), push([x0, yAt(x0) + th, z], [0, 0, nz]), push([x1, yAt(x1) + th, z], [0, 0, nz]), push([x1, yAt(x1), z], [0, 0, nz])];
      if (side) idx.push(k[0], k[2], k[1], k[0], k[3], k[2]); else idx.push(k[0], k[1], k[2], k[0], k[2], k[3]);
    }
  }
  return new Geometry(pos, nrm, null, idx);
}
function baconStrip(len = 0.11) {
  const g = new Node(), wave = (x) => Math.sin(x * 70) * 0.005;
  g.add(mesh(ribbon(len, 0.03, 0.0026, wave), M('#a9302c', { rough: 0.5, spec: 0.2, shin: 30, double: true })));                        // carne
  g.add(mesh(ribbon(len * 0.99, 0.0072, 0.0028, (x) => wave(x) + 0.0002), M('#f6e0cf', { rough: 0.6, double: true }), false).at(0, 0, -0.0112));   // grasso sul bordo
  g.add(mesh(ribbon(len * 0.97, 0.0032, 0.0028, (x) => wave(x) + 0.0002), M('#efcfbb', { rough: 0.6, double: true }), false).at(0, 0, 0.0045));    // venatura di grasso
  g.add(mesh(ribbon(len * 0.96, 0.0042, 0.0029, (x) => wave(x) + 0.0002), M('#cf5548', { rough: 0.5, double: true }), false).at(0, 0, -0.0035));   // carne più chiara
  return g;
}
export function bacon() {
  const g = new Node();
  g.add(baconStrip().at(0, 0, -0.016).rot(0, 0.55, 0)); g.add(baconStrip(0.1).at(0.004, 0.003, 0.02).rot(0, 0.55, 0));
  g.h = 0.012; return g;
}
// uovo all'occhio di bue
export function egg() {
  const g = new Node();
  g.add(mesh(sphere(40, 10, (p, d) => { const a = Math.atan2(d[0], d[2]), r = 1 + 0.1 * Math.sin(3 * a + 0.5) + 0.06 * Math.sin(5 * a + 1.7); return [d[0] * r, Math.max(-0.2, d[1]) * 0.12, d[2] * r]; }), M('#fdfbf6', { rough: 0.35, spec: 0.25, shin: 40 })).sc(0.04, 0.04, 0.04).at(0, 0.004, 0));
  g.add(mesh(sphere(24, 14), M('#f6a21f', { rough: 0.3, spec: 0.35, shin: 60 })).at(0.005, 0.0065, -0.003).sc(0.017, 0.01, 0.017));
  g.h = 0.012; return g;
}
// fette di salmone affumicato piegate, con le venature chiare
function salmonSlice() {
  const g = new Node();
  g.add(mesh(sphere(28, 10, (p, d) => [d[0], d[1] * (1 + 0.3 * Math.sin(d[0] * 9)), d[2]]), M('#ef7d55', { rough: 0.45, spec: 0.2 })).sc(0.05, 0.007, 0.024));
  for (let i = -3; i <= 3; i++) g.add(mesh(tube([[i * 0.012 - 0.006, 0.0066, -0.016], [i * 0.012, 0.0072, 0], [i * 0.012 + 0.006, 0.0066, 0.016]], 0.0011, 4, 6), M('#fbd3c1'), false));
  return g;
}
export function salmon() {
  const g = new Node();
  g.add(salmonSlice().at(-0.005, 0.0, -0.03).rot(0, 0.15, 0.06));
  g.add(salmonSlice().at(0.004, 0.004, 0.0).rot(0, -0.1, -0.05));
  g.add(salmonSlice().at(-0.002, 0.008, 0.03).rot(0, 0.2, 0.05));
  g.h = 0.016; return g;
}
export function cheddar() {
  const g = new Node();
  g.add(mesh(rbox(0.085, 0.004, 0.085, 0.15), M('#f5c33f', { rough: 0.45, spec: 0.15 })).at(0, 0.002, 0).rot(0, Math.PI / 4, 0));
  g.add(mesh(rbox(0.06, 0.0015, 0.06, 0.2), M('#f8d264'), false).at(-0.004, 0.0042, -0.004).rot(0, Math.PI / 4, 0));
  g.h = 0.005; return g;
}
export function feta() {
  const g = new Node(), m = M('#fbf8ef', { rough: 0.85 });
  const cubes = [[-0.03, -0.035, 0.2], [0.02, -0.03, 0.7], [-0.006, -0.008, 0.4], [0.03, 0.006, 0.1], [-0.03, 0.012, 0.9], [0.006, 0.03, 0.5], [-0.018, 0.045, 0.3], [0.028, 0.045, 1.1], [0.0, -0.055, 0.8]];
  for (const [x, z, a] of cubes) g.add(mesh(rbox(0.017, 0.015, 0.017, 0.12), m).at(x, 0.0075, z).rot(0.1 * a, a, 0.05));
  g.h = 0.015; return g;
}
export const FOOD = { normale: () => bread('normale'), integrale: () => bread('integrale'), avocado, bacon, uovo: egg, salmone: salmon, cheddar, feta };
export const NOT_AESTHETIC = ['normale', 'bacon', 'uovo', 'cheddar'];

// tessera bianca su cui sta un'alternativa (come le schede delle figure)
export function choiceTile() { const g = new Node(); g.add(mesh(rbox(0.165, 0.008, 0.195, 0.12), mat('#ffffff', { rough: 0.6 }))); g.add(mesh(plane(0.15, 0.18), mat('#ffffff', { rough: 0.6 }), false).at(0, 0.0042, 0)); return g; }   // scheda bianca: alimento in basso, nome in alto con spazio

// ---------- oggetti della composizione (Fig. 9–10) ----------
export function waterGlass() {
  const g = new Node(), glass = mat('#e4f3f7', { opacity: 0.5, rough: 0.08, spec: 0.6, shin: 90, double: true });
  g.add(mesh(lathe([[0, 0], [0.034, 0], [0.036, 0.004], [0.042, 0.11], [0.043, 0.112]], 32), glass));
  g.add(mesh(cylinder(0.039, 0.033, 0.085, 28), mat('#c9e8f2', { opacity: 0.6, rough: 0.1, spec: 0.5, shin: 80 })).at(0, 0.005, 0));
  g.add(mesh(torus(0.0425, 0.0016, 36, 6), mat('#f4fbfd', { rough: 0.1, spec: 0.6, shin: 90 })).at(0, 0.112, 0));
  return g;
}
export function napkin() {
  const g = new Node();
  g.add(mesh(rbox(0.13, 0.008, 0.22, 0.15), M('#f4e8d6', { rough: 0.95 })));
  for (const z of [0.06, 0.075]) g.add(mesh(rbox(0.128, 0.001, 0.008, 0.1), M('#a5ad8e'), false).at(0, 0.0045, z));
  g.add(mesh(rbox(0.004, 0.0012, 0.21, 0.1), M('#e9dcc8'), false).at(0.03, 0.0046, 0));
  return g;
}
export function fork() {   // forchetta GRIGIO SCURO (revisione): ben visibile sul piano bianco
  const g = new Node(), steel = mat('#4a4a4f', { rough: 0.35, spec: 0.4, shin: 60 }), handle = mat('#3d3d42', { rough: 0.45, spec: 0.3, shin: 40 });
  g.add(mesh(rbox(0.02, 0.006, 0.12, 0.5), handle).at(0, 0.003, 0.05));
  g.add(mesh(rbox(0.014, 0.005, 0.045, 0.4), steel).at(0, 0.003, -0.026));
  g.add(mesh(rbox(0.03, 0.005, 0.02, 0.3), steel).at(0, 0.003, -0.054));
  for (let i = 0; i < 4; i++) g.add(mesh(rbox(0.005, 0.005, 0.045, 0.4), steel).at(-0.012 + i * 0.008, 0.003, -0.085));
  g.sc(1.15);
  return g;
}
// vasetto bianco con margherite e foglie
export function flowerVase() {
  const g = new Node();
  g.add(mesh(lathe([[0, 0], [0.035, 0], [0.042, 0.04], [0.036, 0.075], [0.03, 0.085], [0.032, 0.09]], 28), mat('#f7f3ee', { rough: 0.4, spec: 0.2, shin: 40 })));
  const leaf = M('#77956a'), leaf2 = M('#9bb48c'), petal = M('#fffdf8', { rough: 0.5 }), heart = M('#f4c33e');
  for (let i = 0; i < 10; i++) { const a = i * 2.4, r = 0.05 + (i % 3) * 0.012; g.add(mesh(sphere(12, 6), i % 2 ? leaf : leaf2).at(Math.cos(a) * r, 0.1 + (i % 2) * 0.008, Math.sin(a) * r).rot(0, -a, 0.2).sc(0.034, 0.006, 0.014)); }
  const daisies = [[0, 0, 0.13], [0.045, -0.03, 0.12], [-0.045, -0.02, 0.118], [0.02, 0.045, 0.121], [-0.03, 0.04, 0.119], [0.06, 0.03, 0.112]];
  for (const [x, z, y] of daisies) {
    const d = new Node().at(x, y, z); g.add(d);
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; d.add(mesh(sphere(10, 6), petal, false).at(Math.cos(a) * 0.012, 0, Math.sin(a) * 0.012).rot(0, -a, 0).sc(0.011, 0.003, 0.005)); }
    d.add(mesh(sphere(10, 8), heart, false).at(0, 0.002, 0).sc(0.007, 0.004, 0.007));
  }
  return g;
}
