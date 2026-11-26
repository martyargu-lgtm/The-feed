// SCENA 6 – ESITO B (a casa): il supermercato 3D (Fig. 1–6) e la poke.
// Reparti: ORTOFRUTTA (bancone di legno a due file di cassette, Fig. 1), RISO (scaffale con i sacchetti, Fig. 3),
// PESCHERIA (banco del pesce con il ghiaccio, Fig. 5), SALSE (scaffaletto con le bottiglie, nello stesso stile).
// Ogni alimento ha due modelli 3D: il prodotto (scaffale, riquadro, carrello, piano della cucina) e il condimento nella ciotola.
import { Node, Mesh, mesh, mat, rbox, plane, cylinder, sphere, disc, tube, lathe, torus, Geometry, M4 } from './m3d.js';

// ---------------------------------------------------------------- utilità
const SPH = sphere(14, 10), SPH_LO = sphere(9, 7), CYL = cylinder(1, 1, 1, 18), BOX = rbox(1, 1, 1, 0.22, 8), BOXS = rbox(1, 1, 1, 0.08, 6);
const M = (c, o = {}) => mat(c, { rough: 0.6, ...o });
const S = (col, x, y, z, sx, sy = sx, sz = sx, o) => mesh(SPH, M(col, o)).at(x, y, z).sc(sx, sy, sz);
const B = (col, w, h, d, x = 0, y = 0, z = 0, o) => mesh(BOX, M(col, o)).at(x, y, z).sc(w, h, d);
const Bs = (col, w, h, d, x = 0, y = 0, z = 0, o) => mesh(BOXS, M(col, o)).at(x, y, z).sc(w, h, d);
// scatola grande con la facciata piatta davanti (le superfici grandi arrotondate mostrano una cucitura di luce al centro)
const Bf = (col, w, h, d, x = 0, y = 0, z = 0) => { const n = new Node(); n.add(Bs(col, w, h, d, x, y, z)); n.add(mesh(quadXY(w - 0.05, h - 0.05), M(col), false).at(x, y, z + d / 2 + 0.002)); return n; };
const C = (col, r, h, x = 0, y = 0, z = 0, o) => mesh(CYL, M(col, o)).at(x, y, z).sc(r, h, r);
export const quadXY = (w, h) => new Geometry([-w / 2, -h / 2, 0, w / 2, -h / 2, 0, -w / 2, h / 2, 0, w / 2, h / 2, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 0, 1, 0, 0, 1, 1, 1], [0, 1, 2, 2, 1, 3]);
const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); c._ver = 1; return c; };
const tq = (canvas, w, h, o = {}) => mesh(quadXY(w, h), mat('#ffffff', { map: canvas, rough: 0.7, ...o }), false);
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + (b - a) * rnd();
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

// unisce i pezzi fissi dello stesso materiale in un solo disegno (meno chiamate di disegno); le parti con texture restano a sé
export function bake(node) {
  node.update(null);
  const out = new Node(), groups = new Map();
  const visit = (n) => {
    if (!n.visible) return;
    const m = n.mesh;
    if (m && !m.mat.map && !m.bones) {
      const o = { rough: m.mat.rough, spec: m.mat.spec, shin: m.mat.shin, unlit: m.mat.unlit, opacity: m.mat.opacity, double: m.mat.double };
      const key = m.mat.hex + JSON.stringify(o) + (m.castShadow ? 1 : 0);
      if (!groups.has(key)) groups.set(key, { hex: m.mat.hex, o, cast: m.castShadow, pos: [], nrm: [], idx: [] });
      const G = groups.get(key), base = G.pos.length / 3, w = n.world, N = M4.normalMat(w), geo = m.geo;
      for (let i = 0; i < geo.pos.length; i += 3) {
        const p = M4.apply(w, [geo.pos[i], geo.pos[i + 1], geo.pos[i + 2]]), x = geo.nrm[i], y = geo.nrm[i + 1], z = geo.nrm[i + 2];
        const q = [N[0] * x + N[3] * y + N[6] * z, N[1] * x + N[4] * y + N[7] * z, N[2] * x + N[5] * y + N[8] * z], l = Math.hypot(...q) || 1;
        G.pos.push(p[0], p[1], p[2]); G.nrm.push(q[0] / l, q[1] / l, q[2] / l);
      }
      for (const k of geo.idx) G.idx.push(base + k);
    } else if (m) { const k = new Node(m); k.matrix = new Float32Array(n.world); out.add(k); }
    for (const c of n.children) visit(c);
  };
  visit(node);
  for (const G of groups.values()) out.add(mesh(new Geometry(G.pos, G.nrm, null, G.idx), mat(G.hex, G.o), G.cast));
  return out;
}

// ======================================================================
// CATALOGO
// ======================================================================
export const CATS = {
  verdura: { label: 'Ortofrutta', need: 3, ask: 'Scegli 3 ingredienti' },
  base: { label: 'Riso', need: 1, ask: 'Scegli una base' },
  proteina: { label: 'Pescheria', need: 1, ask: 'Scegli una proteina' },
  salsa: { label: 'Salse', need: 1, ask: 'Scegli una salsa' },
};
export const ITEMS = {
  pomodori: { cat: 'verdura', name: 'Pomodori' }, carote: { cat: 'verdura', name: 'Carote' }, cetrioli: { cat: 'verdura', name: 'Cetrioli' },
  avocado: { cat: 'verdura', name: 'Avocado' }, mango: { cat: 'verdura', name: 'Mango' }, wakame: { cat: 'verdura', name: 'Alghe wakame' },
  edamame: { cat: 'verdura', name: 'Edamame' }, cavolo: { cat: 'verdura', name: 'Cavolo viola' }, ravanelli: { cat: 'verdura', name: 'Ravanelli' },
  insalata: { cat: 'verdura', name: 'Insalata' },
  bianco: { cat: 'base', name: 'Riso bianco' }, nero: { cat: 'base', name: 'Riso nero' }, integrale: { cat: 'base', name: 'Riso integrale' },
  basmati: { cat: 'base', name: 'Riso basmati' }, couscous: { cat: 'base', name: 'Cous cous' },
  salmone: { cat: 'proteina', name: 'Salmone' }, tonno: { cat: 'proteina', name: 'Tonno' }, gamberetti: { cat: 'proteina', name: 'Gamberetti' },
  polpo: { cat: 'proteina', name: 'Polpo' }, calamari: { cat: 'proteina', name: 'Calamari' },
  soia: { cat: 'salsa', name: 'Salsa di soia' }, teriyaki: { cat: 'salsa', name: 'Salsa teriyaki' }, yogurt: { cat: 'salsa', name: 'Salsa allo yogurt' },
};
// la poke di Giulia (il post da memorizzare)
export const GIULIA_POKE = { base: 'basmati', proteina: 'salmone', verdure: ['avocado', 'cetrioli', 'edamame'], salsa: 'soia' };
export const GIULIA_LIST = ['Riso basmati', 'Salmone', 'Avocado', 'Cetrioli', 'Edamame', 'Salsa di soia'];
// numero di ingredienti uguali a quelli di Giulia (0–6)
export function pokeScore(sel) {
  let n = 0;
  if (sel.base === GIULIA_POKE.base) n++;
  if (sel.proteina === GIULIA_POKE.proteina) n++;
  if (sel.salsa === GIULIA_POKE.salsa) n++;
  for (const v of sel.verdure || []) if (GIULIA_POKE.verdure.includes(v)) n++;
  return n;
}
// scala dei modelli nelle caselle del carrello (circa 1 unità = 100 px)
export const ICON = { pomodori: 9, carote: 5.2, cetrioli: 4.6, avocado: 8.5, mango: 8.5, wakame: 6.5, edamame: 9, cavolo: 7, ravanelli: 9, insalata: 7.5, bianco: 3.7, nero: 3.7, integrale: 3.7, basmati: 3.7, couscous: 3.9, salmone: 5.4, tonno: 6.5, gamberetti: 7.5, polpo: 7, calamari: 8, soia: 5, teriyaki: 5, yogurt: 5.4 };
export const isRight = (id) => [GIULIA_POKE.base, GIULIA_POKE.proteina, GIULIA_POKE.salsa, ...GIULIA_POKE.verdure].includes(id);

// ======================================================================
// PRODOTTI (un'unità: per lo scaffale, il riquadro, il carrello e il piano della cucina)
// ======================================================================
const RICE = {
  integrale: { bag: '#efcfa0', band: '#c99a68', ink: '#7a4e2e', grain: '#c99c62', label: 'INTEGRALE' },
  basmati: { bag: '#f7efe2', band: '#7d92bf', ink: '#6f84b4', grain: '#f4ecdd', label: 'BASMATI' },
  bianco: { bag: '#f8ecda', band: '#e7cfb0', ink: '#8b8fb5', grain: '#fbf8f1', label: 'BIANCO' },
  nero: { bag: '#423b45', band: '#2f2a33', ink: '#ffffff', grain: '#3b2a35', label: 'NERO' },
};
const riceTex = {};
function bagTexture(id) {
  if (riceTex[id]) return riceTex[id];
  const R = RICE[id];
  return (riceTex[id] = cv(200, 300, (g, w, h) => {
    g.fillStyle = R.bag; g.fillRect(0, 0, w, h);
    g.fillStyle = R.band; g.fillRect(0, 0, w, 26); if (id === 'basmati') g.fillRect(0, h - 40, w, 40);
    g.fillStyle = R.ink; g.textAlign = 'center'; g.font = '600 34px Lexend, sans-serif';
    g.fillText('RISO', w / 2, 84); g.font = '600 28px Lexend, sans-serif'; g.fillText(R.label, w / 2, 122);
    // ciotola azzurra con il riso
    g.fillStyle = R.grain; g.beginPath(); g.ellipse(w / 2, 196, 62, 30, 0, Math.PI, 0); g.fill();
    for (let i = 0; i < 40; i++) { g.fillStyle = id === 'nero' ? '#5a3f50' : '#ffffff'; g.globalAlpha = 0.55; g.beginPath(); g.ellipse(w / 2 + rr(-52, 52), 186 + rr(-12, 8), 4, 2, rr(0, 3), 0, 7); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = '#9bbad6'; g.beginPath(); g.moveTo(w / 2 - 70, 196); g.quadraticCurveTo(w / 2, 290, w / 2 + 70, 196); g.closePath(); g.fill();
  }));
}
let ccTex = null;
function couscousTexture() {
  return ccTex || (ccTex = cv(200, 280, (g, w, h) => {
    g.fillStyle = '#f3cd5e'; g.fillRect(0, 0, w, h); g.fillStyle = '#e0a93a'; g.fillRect(0, 0, w, 24);
    g.fillStyle = '#7a5418'; g.textAlign = 'center'; g.font = '600 32px Lexend, sans-serif'; g.fillText('COUS', w / 2, 80); g.fillText('COUS', w / 2, 116);
    g.fillStyle = '#f7e2a0'; g.beginPath(); g.ellipse(w / 2, 184, 60, 26, 0, Math.PI, 0); g.fill();
    for (let i = 0; i < 70; i++) { g.fillStyle = '#e8b947'; g.beginPath(); g.arc(w / 2 + rr(-50, 50), 176 + rr(-10, 6), 2.2, 0, 7); g.fill(); }
    g.fillStyle = '#9bbad6'; g.beginPath(); g.moveTo(w / 2 - 68, 184); g.quadraticCurveTo(w / 2, 272, w / 2 + 68, 184); g.closePath(); g.fill();
  }));
}
const sauceTex = {};
const SAUCE = {
  soia: { body: '#3a2216', cap: '#c8423a', label: '#f2e4cf', ink: '#3a2216', name: ['SALSA', 'DI SOIA'], drizzle: '#3b2216' },
  teriyaki: { body: '#5b2c12', cap: '#2b2622', label: '#e9a24a', ink: '#3b1d0c', name: ['SALSA', 'TERIYAKI'], drizzle: '#6a3313' },
  yogurt: { body: '#f6f3ec', cap: '#8fb4cf', label: '#cfe3ef', ink: '#466b88', name: ['SALSA', 'YOGURT'], drizzle: '#f7f4ec' },
};
function sauceLabel(id) {
  if (sauceTex[id]) return sauceTex[id];
  const s = SAUCE[id];
  return (sauceTex[id] = cv(480, 140, (g, w, h) => {   // avvolta intorno alla bottiglia: il testo occupa il terzo centrale
    g.fillStyle = s.label; g.fillRect(0, 0, w, h);
    g.fillStyle = s.ink; g.textAlign = 'center'; g.font = '600 30px Lexend, sans-serif'; g.fillText(s.name[0], w / 2, 58); g.font = '600 26px Lexend, sans-serif'; g.fillText(s.name[1], w / 2, 98);
  }));
}
let wkTex = null;
function wakameTexture() {
  return wkTex || (wkTex = cv(180, 260, (g, w, h) => {
    g.fillStyle = '#ece6d4'; g.fillRect(0, 0, w, h); g.fillStyle = '#8fa67a'; g.fillRect(0, 0, w, 64);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = '600 30px Lexend, sans-serif'; g.fillText('WAKAME', w / 2, 44);
    g.fillStyle = '#d9d6c4'; rrect(g, 26, 100, w - 52, 130, 20); g.fill();
    for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? '#2f4a2a' : '#46663a'; g.beginPath(); g.ellipse(w / 2 + rr(-55, 55), 165 + rr(-45, 45), rr(10, 22), rr(5, 9), rr(0, 3), 0, 7); g.fill(); }
  }));
}

// un'unità di ciascun prodotto (y = 0 in basso, dimensioni reali in metri)
export function product(id) {
  const g = new Node();
  switch (id) {
    case 'pomodori': for (const [x, z] of [[-0.03, 0], [0.03, 0.01], [0, -0.035]]) { g.add(S('#e0473b', x, 0.032, z, 0.034, 0.03, 0.034, { spec: 0.35, shin: 50 })); g.add(S('#4f8a3a', x, 0.061, z, 0.016, 0.005, 0.016)); } break;
    case 'carote': for (let i = 0; i < 3; i++) { const n = new Node().at(-0.03 + i * 0.03, 0.016, 0).rot(0, 0.1 * i, Math.PI / 2 - 0.08); n.add(mesh(lathe([[0, -0.08], [0.006, -0.07], [0.014, -0.02], [0.016, 0.06], [0.012, 0.075], [0, 0.077]], 12), M('#ec8a2f'))); for (let k = 0; k < 3; k++) n.add(mesh(tube([[0, 0.07, 0], [(k - 1) * 0.012, 0.1, 0], [(k - 1) * 0.022, 0.13, 0]], 0.003, 5, 6), M('#5f9a3c'), false)); g.add(n); } break;
    case 'cetrioli': for (let i = 0; i < 2; i++) { const n = new Node().at(-0.025 + i * 0.05, 0.022, 0).rot(0, 0.2 - i * 0.3, Math.PI / 2); n.add(mesh(lathe([[0, -0.1], [0.012, -0.095], [0.021, -0.07], [0.022, 0.07], [0.012, 0.096], [0, 0.1]], 14), M('#3f7d35', { spec: 0.2 }))); n.add(mesh(cylinder(0.004, 0.004, 0.012, 6), M('#6b8a3a')).at(0, 0.1, 0)); g.add(n); } break;
    case 'avocado': { const n = mesh(lathe([[0, 0], [0.028, 0.004], [0.04, 0.03], [0.036, 0.06], [0.024, 0.085], [0.012, 0.1], [0, 0.103]], 18), M('#3c6b33', { spec: 0.15 })); g.add(n); g.add(C('#5b4630', 0.003, 0.014, 0, 0.1, 0)); break; }
    case 'mango': { g.add(mesh(lathe([[0, 0], [0.03, 0.006], [0.045, 0.035], [0.042, 0.07], [0.028, 0.095], [0, 0.1]], 18, { zs: 0.82 }), M('#ec8b3a', { spec: 0.2 }))); g.add(S('#e05a3a', 0.012, 0.075, 0.01, 0.026, 0.022, 0.02)); g.add(mesh(SPH, M('#5f9a3c')).at(0.01, 0.1, 0).rot(0, 0, 0.5).sc(0.022, 0.005, 0.01)); break; }
    case 'wakame': { g.add(Bs('#ece6d4', 0.09, 0.13, 0.028, 0, 0.065, 0)); g.add(tq(wakameTexture(), 0.086, 0.124).at(0, 0.065, 0.0145)); break; }
    case 'edamame': for (let i = 0; i < 4; i++) { const n = new Node().at(-0.03 + i * 0.02, 0.008, (i % 2) * 0.02 - 0.01).rot(0, i * 0.7, 0); for (let k = 0; k < 3; k++) n.add(S('#8cbd4f', (k - 1) * 0.016, 0, 0, 0.011, 0.008, 0.009)); g.add(n); } break;
    case 'cavolo': { g.add(S('#7b4a8c', 0, 0.055, 0, 0.06, 0.055, 0.06, { spec: 0.2 })); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.add(mesh(SPH, M(i % 2 ? '#9a6aaa' : '#6b3c7b')).at(Math.cos(a) * 0.04, 0.045, Math.sin(a) * 0.04).rot(0, -a, 0.9).sc(0.045, 0.006, 0.04)); } break; }
    case 'ravanelli': for (const [x, z] of [[-0.025, 0], [0.025, 0.01], [0, -0.03]]) { g.add(S('#d84a5e', x, 0.022, z, 0.022, 0.021, 0.022, { spec: 0.3 })); g.add(mesh(cylinder(0.001, 0.004, 0.012, 6), M('#f3e6e6')).at(x, 0, z)); for (let k = 0; k < 2; k++) g.add(mesh(SPH, M('#5f9a3c')).at(x + (k - 0.5) * 0.012, 0.055, z).rot(0, 0, (k - 0.5) * 0.8).sc(0.006, 0.02, 0.012)); } break;
    case 'insalata': for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.03 + (i % 3) * 0.01 : 0; g.add(mesh(SPH, M(i % 3 ? '#8fbf55' : '#b8d97a')).at(Math.cos(a) * r, 0.03 + (i % 2) * 0.012, Math.sin(a) * r).rot(0.4 * (i % 2), a, 0.6).sc(0.04, 0.02, 0.035)); } break;
    case 'bianco': case 'basmati': case 'integrale': case 'nero': { const R = RICE[id]; g.add(Bs(R.bag, 0.17, 0.26, 0.08, 0, 0.13, 0)); g.add(B(R.band, 0.172, 0.02, 0.06, 0, 0.255, 0)); g.add(tq(bagTexture(id), 0.164, 0.25).at(0, 0.13, 0.0405)); break; }
    case 'couscous': { g.add(Bs('#f3cd5e', 0.17, 0.24, 0.07, 0, 0.12, 0)); g.add(tq(couscousTexture(), 0.166, 0.234).at(0, 0.12, 0.0355)); break; }
    case 'salmone': { g.add(Bs('#f07d4f', 0.16, 0.026, 0.08, 0, 0.013, 0, { spec: 0.25, shin: 40 })); for (let i = 0; i < 6; i++) g.add(Bs('#fbd3bd', 0.004, 0.027, 0.07, -0.065 + i * 0.026, 0.0135, 0)); break; }
    case 'tonno': for (const [x, z] of [[-0.035, 0], [0.035, 0]]) { g.add(mesh(cylinder(0.04, 0.04, 0.02, 24), M('#e27a6d', { spec: 0.2 })).at(x, 0, z)); g.add(mesh(disc(0.025, 20), M('#f2a596'), false).at(x, 0.0205, z)); g.add(Bs('#f6c3b7', 0.05, 0.002, 0.004, x, 0.021, z)); } break;
    case 'gamberetti': for (let i = 0; i < 3; i++) { const n = shrimp(1); n.position = [-0.034 + i * 0.034, 0, (i % 2) * 0.022 - 0.01]; n.rotation = [0, i * 1.3 + 0.4, 0]; g.add(n); } break;
    case 'polpo': { const pts = []; for (let k = 0; k <= 14; k++) { const a = k / 14 * Math.PI * 2.6, r = 0.055 * (1 - k / 17); pts.push([Math.cos(a) * r, 0.012, Math.sin(a) * r]); } g.add(mesh(tube(pts, (t) => 0.014 * (1 - t * 0.75) + 0.002, 10, 40), M('#cf5f5f', { spec: 0.15 }))); for (let k = 1; k < 13; k += 2) { const p = pts[k]; g.add(S('#f2b4a8', p[0], 0.026 - k * 0.0008, p[2], 0.005, 0.002, 0.005)); } break; }
    case 'calamari': for (let i = 0; i < 4; i++) g.add(mesh(torus(0.022, 0.006, 20, 8), M('#f6eedd')).at(-0.03 + (i % 2) * 0.05, 0.006 + Math.floor(i / 2) * 0.008, -0.015 + Math.floor(i / 2) * 0.03).rot(0.2 * i, 0, 0.1)); break;
    case 'soia': case 'teriyaki': case 'yogurt': { const s = SAUCE[id];
      const prof = id === 'yogurt' ? [[0, 0], [0.032, 0], [0.034, 0.01], [0.034, 0.12], [0.026, 0.14], [0.012, 0.15], [0, 0.152]] : [[0, 0], [0.03, 0], [0.032, 0.01], [0.032, 0.1], [0.024, 0.125], [0.011, 0.15], [0.011, 0.17], [0, 0.172]];
      g.add(mesh(lathe(prof, 22), M(s.body, { rough: 0.25, spec: 0.5, shin: 70 })));
      g.add(mesh(cylinder(0.013, 0.013, 0.025, 16), M(s.cap)).at(0, id === 'yogurt' ? 0.148 : 0.168, 0));
      if (id === 'yogurt') g.add(mesh(cylinder(0.002, 0.007, 0.02, 10), M(s.cap)).at(0, 0.172, 0));
      const lb = new Node().at(0, 0.06, 0).rot(0, Math.PI, 0); lb.add(mesh(cylinder(1, 1, 1, 24, false), mat('#ffffff', { map: sauceLabel(id), rough: 0.6 }), false).sc(id === 'yogurt' ? 0.0345 : 0.0325, 0.055, id === 'yogurt' ? 0.0345 : 0.0325)); g.add(lb);
      break; }
  }
  g.cat = ITEMS[id]?.cat;
  return g;
}

// ======================================================================
// CONDIMENTI NELLA CIOTOLA (gruppetti di pezzi, raggio ≈ 3,5 cm, centrati in 0)
// ======================================================================
// gamberetto cotto e sgusciato (revisione 9, più realistico): corpo liscio curvo a «C» che si assottiglia verso la coda,
// texture con il dorso arancio-rosato, la pancia chiara e le righe dei segmenti; testa arrotondata e coda a ventaglio rossa.
// Geometria e materiali condivisi (k = scala, 1 ≈ 6 cm). lo: versione leggera per il banco della pescheria.
let SHRIMP = null;
function shrimpParts() {
  if (SHRIMP) return SHRIMP;
  const tex = cv(64, 256, (g, w, h) => {
    for (let x = 0; x < w; x++) {                       // intorno al corpo: dorso (u≈0.25) più intenso, pancia (u≈0.75) chiara
      const k = (1 + Math.sin(x / w * Math.PI * 2)) / 2;
      const c0 = [251, 214, 196], c1 = [233, 108, 76], c = c0.map((v, i) => Math.round(v + (c1[i] - v) * Math.pow(k, 0.8)));
      g.fillStyle = `rgb(${c})`; g.fillRect(x, 0, 1, h);
    }
    for (let s = 1; s < 7; s++) {                       // righe dei segmenti: un bordo chiaro e un'ombra sottile
      const y = s / 7 * h;
      g.fillStyle = 'rgba(255,236,226,.85)'; g.fillRect(0, y - 3, w, 4);
      g.fillStyle = 'rgba(190,70,45,.35)'; g.fillRect(0, y + 1, w, 3);
    }
  });
  const R = 0.021, pts = [];
  for (let k = 0; k <= 10; k++) { const t = k / 10, a = 0.1 + t * Math.PI * 1.18; pts.push([Math.cos(a) * R * (1 - t * 0.18), 0, Math.sin(a) * R * (1 - t * 0.18)]); }
  const rad = (t) => 0.0098 * (1 - t * 0.68) * Math.min(1, Math.sin(Math.min(1, t * 9) * Math.PI / 2) * 1.0 + 0.25);
  const body = tube(pts, rad, 12, 40);
  const mBody = M('#ffffff', { map: tex, spec: 0.4, shin: 50 }), mHead = M('#ee8566', { spec: 0.35, shin: 40 }), mTail = M('#d9472f', { spec: 0.35, shin: 40 });
  const tailA = 0.1 + Math.PI * 1.18, tail = [Math.cos(tailA) * R * 0.82, 0, Math.sin(tailA) * R * 0.82];
  return (SHRIMP = { body, mBody, mHead, mTail, head: [Math.cos(0.1) * R, 0, Math.sin(0.1) * R], tail, tailA });
}
function shrimp(k = 1, lo = false) {
  const P = shrimpParts(), g = new Node(), inner = new Node(); inner.scale = [k, k, k]; inner.position = [0, 0.0085 * k, 0]; g.add(inner);
  inner.add(mesh(P.body, P.mBody));
  inner.add(mesh(lo ? SPH_LO : SPH, P.mHead).at(...P.head).rot(0, -0.1, 0).sc(0.0078, 0.0082, 0.009));
  for (const s of [-0.55, 0, 0.55]) inner.add(mesh(lo ? SPH_LO : SPH, P.mTail).at(P.tail[0] + Math.cos(P.tailA + 1.57 + s) * 0.006, -0.002, P.tail[2] + Math.sin(P.tailA + 1.57 + s) * 0.006).rot(0, -(P.tailA + 1.57 + s), 0).sc(0.0085, 0.0016, 0.0042));
  return g;
}
function scatter(n, R, fn) { seed = 31 + n; for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * R; fn(Math.cos(a) * r, Math.sin(a) * r, i); } }
export function topping(id) {
  const g = new Node();
  switch (id) {
    case 'salmone': scatter(9, 0.026, (x, z, i) => { g.add(Bs('#f07d4f', 0.017, 0.015, 0.017, x, 0.008 + (i % 3) * 0.004, z, { spec: 0.3, shin: 40 }).rot(0, i, 0)); g.add(Bs('#fbd3bd', 0.0025, 0.0155, 0.0172, x, 0.008 + (i % 3) * 0.004, z).rot(0, i, 0)); }); break;
    case 'tonno': scatter(9, 0.026, (x, z, i) => g.add(Bs('#c84a55', 0.017, 0.015, 0.017, x, 0.008 + (i % 3) * 0.004, z, { spec: 0.25 }).rot(0, i, 0))); break;
    case 'gamberetti': scatter(5, 0.022, (x, z, i) => { const n = shrimp(0.45); n.position = [x, 0.002 + (i % 2) * 0.004, z]; n.rotation = [0, i * 1.7, 0]; g.add(n); }); break;
    case 'polpo': scatter(8, 0.025, (x, z, i) => { g.add(mesh(torus(0.008, 0.005, 12, 6, Math.PI), M('#cf5f5f')).at(x, 0.008 + (i % 2) * 0.004, z).rot(0.3, i * 1.3, 0)); g.add(S('#f2b4a8', x, 0.014 + (i % 2) * 0.004, z, 0.003, 0.0015, 0.003)); }); break;
    case 'calamari': scatter(6, 0.024, (x, z, i) => g.add(mesh(torus(0.011, 0.0035, 16, 6), M('#f6eedd')).at(x, 0.007 + (i % 2) * 0.004, z).rot(0.25 * (i % 3), 0, 0.2))); break;
    case 'avocado': for (let i = 0; i < 5; i++) { const a = -0.5 + i * 0.25; const n = new Node().at(Math.sin(a) * 0.012, 0.008 + i * 0.0015, -Math.cos(a) * 0.012 + 0.012).rot(0, a, 0); n.add(mesh(SPH, M('#c1d87a', { spec: 0.15 })).sc(0.008, 0.006, 0.03)); n.add(mesh(SPH, M('#3c6b33')).at(0.006, 0, 0).sc(0.003, 0.0062, 0.03)); g.add(n); } break;
    case 'cetrioli': scatter(7, 0.024, (x, z, i) => { const n = new Node().at(x, 0.006 + (i % 3) * 0.003, z).rot(0.25 * (i % 2), 0, 0.2 * (i % 3)); n.add(mesh(cylinder(0.011, 0.011, 0.004, 18), M('#3f7d35'))); n.add(mesh(disc(0.0095, 18), M('#d7eaa6'), false).at(0, 0.0041, 0)); n.add(S('#eef6cf', 0, 0.0042, 0, 0.004, 0.0003, 0.004)); g.add(n); }); break;
    case 'edamame': scatter(16, 0.026, (x, z, i) => g.add(S(i % 3 ? '#8cc152' : '#a3d164', x, 0.007 + (i % 3) * 0.003, z, 0.0062, 0.005, 0.0055))); break;
    case 'pomodori': scatter(6, 0.024, (x, z, i) => { g.add(mesh(SPH, M('#e0473b', { spec: 0.35, shin: 50 })).at(x, 0.008, z).sc(0.011, 0.008, 0.011)); g.add(mesh(disc(0.0095, 16), M('#f08a6c'), false).at(x, 0.0161, z)); }); break;
    case 'carote': scatter(14, 0.024, (x, z, i) => g.add(Bs('#ec8a2f', 0.003, 0.003, 0.03, x, 0.008 + (i % 4) * 0.002, z).rot(0, i * 0.9, 0))); break;
    case 'mango': scatter(9, 0.025, (x, z, i) => g.add(Bs('#f2a13a', 0.014, 0.013, 0.014, x, 0.008 + (i % 3) * 0.004, z, { spec: 0.25 }).rot(0, i, 0))); break;
    case 'wakame': scatter(10, 0.024, (x, z, i) => { const a = i * 1.1, pts = [[x, 0.008, z], [x + Math.cos(a) * 0.01, 0.012, z + Math.sin(a) * 0.012], [x + Math.cos(a + 0.8) * 0.02, 0.01, z + Math.sin(a + 0.8) * 0.02]]; g.add(mesh(tube(pts, 0.0025, 6, 10), M('#3d6b2f', { spec: 0.4, shin: 50 }))); }); break;
    case 'cavolo': scatter(14, 0.025, (x, z, i) => g.add(Bs(i % 2 ? '#7b4a8c' : '#a77cb8', 0.003, 0.002, 0.026, x, 0.008 + (i % 4) * 0.002, z).rot(0, i * 0.8, 0))); break;
    case 'ravanelli': scatter(7, 0.024, (x, z, i) => { const n = new Node().at(x, 0.006 + (i % 3) * 0.003, z).rot(0.2 * (i % 2), 0, 0.15 * (i % 3)); n.add(mesh(cylinder(0.01, 0.01, 0.003, 18), M('#d84a5e'))); n.add(mesh(disc(0.0085, 18), M('#fbf1f1'), false).at(0, 0.0031, 0)); g.add(n); }); break;
    case 'insalata': scatter(6, 0.022, (x, z, i) => g.add(mesh(SPH, M(i % 2 ? '#8fbf55' : '#b8d97a')).at(x, 0.009 + (i % 2) * 0.004, z).rot(0.3, i, 0.4).sc(0.02, 0.004, 0.014))); break;
  }
  return g;
}

// ======================================================================
// LA CIOTOLA DELLA POKE: base di riso, condimenti, salsa
// ======================================================================
export const BOWL = { R: 0.124, IR: 0.098, Y: 0.05, H: 0.075 };
const BASE = { bianco: ['#fbf8f2', '#e9e3d8'], basmati: ['#f6efdf', '#e3d5b8'], integrale: ['#d6b386', '#b38a5c'], nero: ['#3e2b38', '#5c4253'], couscous: ['#f0d27a', '#d9b44f'] };
const baseTex = {};
function baseTexture(id) {
  if (baseTex[id]) return baseTex[id];
  const [a, b] = BASE[id];
  return (baseTex[id] = cv(256, 256, (g, w, h) => {
    g.fillStyle = a; g.fillRect(0, 0, w, h); seed = 77;
    const n = id === 'couscous' ? 2600 : 900;
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 3 ? b : a; g.globalAlpha = 0.9; g.beginPath();
      if (id === 'couscous') g.arc(rnd() * w, rnd() * h, 1.6, 0, 7);
      else g.ellipse(rnd() * w, rnd() * h, id === 'basmati' ? 7 : 5, 2.2, rnd() * 3.2, 0, 7);
      g.fill();
      if (id !== 'couscous' && i % 4 === 0) { g.fillStyle = id === 'nero' ? '#7a5c6e' : '#ffffff'; g.globalAlpha = 0.5; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 4, 1.4, rnd() * 3.2, 0, 7); g.fill(); }
    }
    g.globalAlpha = 1;
  }));
}
// calotta piatta con le coordinate di texture dall'alto
function domeGeo(R, h, nr = 8, ns = 44) {
  const pos = [0, h, 0], nrm = [0, 1, 0], uv = [0.5, 0.5], idx = [];
  for (let i = 1; i <= nr; i++) for (let j = 0; j < ns; j++) {
    const r = R * i / nr, a = j / ns * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, y = h * (1 - (r / R) ** 2);
    const s = 2 * h * r / (R * R); const l = Math.hypot(s, 1);
    pos.push(x, y, z); nrm.push(Math.cos(a) * s / l, 1 / l, Math.sin(a) * s / l); uv.push(0.5 + x / R / 2, 0.5 + z / R / 2);
  }
  const at = (i, j) => (i === 0 ? 0 : 1 + (i - 1) * ns + (j % ns));
  for (let j = 0; j < ns; j++) idx.push(0, at(1, j + 1), at(1, j));
  for (let i = 1; i < nr; i++) for (let j = 0; j < ns; j++) { const a = at(i, j), b = at(i, j + 1), c = at(i + 1, j), d = at(i + 1, j + 1); idx.push(a, b, c, b, d, c); }
  return new Geometry(pos, nrm, uv, idx);
}
const BOWL_GEO = lathe([[0, 0], [0.052, 0], [0.056, 0.008], [0.062, 0.012], [0.098, 0.04], [0.118, 0.068], [0.124, 0.075], [0.118, 0.076], [0.106, 0.06], [0.08, 0.03], [0.05, 0.02], [0, 0.019]], 48);
export function pokeBowl() {
  const g = new Node();
  g.add(mesh(BOWL_GEO, mat('#f1ebe2', { rough: 0.4, spec: 0.25, shin: 50 })));
  g.add(mesh(torus(0.121, 0.0035, 48, 6), M('#a9bfa0')).at(0, 0.0755, 0));    // filo color salvia sul bordo
  // fondo vuoto (si vede finché non c'è la base)
  const empty = mesh(disc(0.085, 40), M('#ebe3d8'), false).at(0, 0.0205, 0); g.add(empty);
  const tops = new Node(); g.add(tops);
  const api = {
    node: g, base: null, sauce: null, tops: [],
    setBase(id) {
      if (api.baseNode) g.remove(api.baseNode);
      api.base = id; empty.visible = !id;
      if (!id) { api.baseNode = null; return; }
      const n = new Node().at(0, 0.034, 0);
      n.add(mesh(domeGeo(0.094, 0.014), mat('#ffffff', { map: baseTexture(id), rough: 0.8 }), false));
      n.add(mesh(cylinder(0.094, 0.07, 0.014, 40, false), M(BASE[id][1]), false).at(0, -0.014, 0));
      g.add(n); api.baseNode = n;
    },
    addTop(id, x, z) {
      const n = topping(id); n.position = [x, 0.044, z]; tops.add(n);
      const t = { id, node: n, x, z }; api.tops.push(t); return t;
    },
    moveTop(t, x, z) { t.x = x; t.z = z; t.node.position = [x, 0.044, z]; },
    setSauce(id) {
      if (api.sauceNode) g.remove(api.sauceNode);
      api.sauce = id; if (!id) { api.sauceNode = null; return; }
      const n = new Node().at(0, 0.064, 0), col = SAUCE[id].drizzle;
      const m = M(col, { rough: 0.25, spec: 0.55, shin: 70 });
      // zig-zag di salsa sopra a tutto
      for (let k = 0; k < 4; k++) {
        const pts = []; const z0 = -0.06 + k * 0.04;
        for (let i = 0; i <= 10; i++) { const x = -0.075 + i * 0.015; const lim = Math.sqrt(Math.max(0, 0.085 ** 2 - x * x)); pts.push([x, 0.0 + Math.sin(i * 1.7 + k) * 0.002, Math.max(-lim, Math.min(lim, z0 + Math.sin(i * 1.3 + k) * 0.012))]); }
        n.add(mesh(tube(pts, 0.0022, 6, 40), m, false));
      }
      g.add(n); api.sauceNode = n;
    },
  };
  return api;
}
// la poke di Giulia già composta (per il post)
export function giuliaPoke() {
  const b = pokeBowl();
  b.setBase('basmati');
  b.addTop('salmone', 0.04, -0.035); b.addTop('avocado', -0.045, -0.03); b.addTop('cetrioli', -0.035, 0.045); b.addTop('edamame', 0.045, 0.04);
  b.setSauce('soia');
  return b;
}

// ======================================================================
// CARRELLO DELLA SPESA (segue la protagonista)
// ======================================================================
export function shoppingCart() {
  const g = new Node(), wire = M('#b9bfc5', { rough: 0.35, spec: 0.45, shin: 60 }), dark = M('#4e5358');
  const L = 0.62, W = 0.44, y0 = 0.42, y1 = 0.82;
  // cestello: fondo e pareti a griglia (barrette)
  g.add(Bs('#cfd4d8', W, 0.012, L, 0, y0, 0));
  const bar = (p, q) => g.add(mesh(tube([p, q], 0.0045, 6, 2), wire, false));
  for (let i = 0; i <= 8; i++) { const z = -L / 2 + i * L / 8; for (const x of [-W / 2, W / 2]) bar([x, y0, z], [x * 1.04, y1, z * 1.03]); }
  for (let i = 0; i <= 6; i++) { const x = -W / 2 + i * W / 6; bar([x, y0, L / 2], [x * 1.04, y1, L / 2 * 1.03]); bar([x, y0, -L / 2], [x * 1.04, y1, -L / 2 * 1.03]); }
  for (const y of [y0 + 0.13, y0 + 0.26, y1]) { const k = 1 + (y - y0) / (y1 - y0) * 0.04; bar([-W / 2 * k, y, -L / 2 * k], [W / 2 * k, y, -L / 2 * k]); bar([-W / 2 * k, y, L / 2 * k], [W / 2 * k, y, L / 2 * k]); bar([-W / 2 * k, y, -L / 2 * k], [-W / 2 * k, y, L / 2 * k]); bar([W / 2 * k, y, -L / 2 * k], [W / 2 * k, y, L / 2 * k]); }
  // telaio, ruote e maniglia verde salvia
  for (const x of [-W / 2 + 0.03, W / 2 - 0.03]) { bar([x, 0.08, L / 2 - 0.02], [x, y0, L / 2 - 0.04]); bar([x, 0.08, -L / 2 + 0.06], [x, y0, -L / 2 + 0.02]); bar([x, 0.08, -L / 2 + 0.06], [x, 0.08, L / 2 - 0.02]); bar([x, y1, -L / 2 * 1.03], [x, 0.98, -L / 2 - 0.1]); }
  for (const [x, z] of [[-W / 2 + 0.03, L / 2 - 0.02], [W / 2 - 0.03, L / 2 - 0.02], [-W / 2 + 0.03, -L / 2 + 0.06], [W / 2 - 0.03, -L / 2 + 0.06]]) g.add(mesh(CYL, dark).at(x - 0.012, 0.04, z).rot(0, 0, Math.PI / 2).sc(0.04, 0.024, 0.04));
  g.add(mesh(CYL, M('#8a9a7a')).at(-W / 2 - 0.02, 0.98, -L / 2 - 0.1).rot(0, 0, -Math.PI / 2).sc(0.016, W + 0.04, 0.016));
  const load = new Node().at(0, y0 + 0.01, 0); g.add(load);
  return { node: g, load, handle: [0, 0.98, -L / 2 - 0.1] };
}

// ======================================================================
// IL SUPERMERCATO
// ======================================================================
export const MK = { W: 4.4, D: 3.5, H: 3.1 };
const WOOD = '#d8a978', WOOD_D = '#b98a5f', WOOD_IN = '#8d5f3e', SAGE = '#8a9a7a', SAGE_L = '#b3c19f', PILL = '#3e3b3a';

function pillTex(text, { w = 300, h = 64, bg = PILL, fg = '#ffffff', size = 34 } = {}) {
  return cv(w, h, (g) => { g.fillStyle = bg; rrect(g, 2, 2, w - 4, h - 4, (h - 4) / 2); g.fill(); g.fillStyle = fg; g.font = `500 ${size}px Lexend, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2); });
}
function signTex(text, icon) {
  return cv(800, 200, (g, w, h) => {
    g.fillStyle = SAGE; rrect(g, 4, 4, w - 8, h - 8, 40); g.fill();
    g.fillStyle = '#ffffff'; g.font = '400 92px Lexend, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 6);
    const tw = g.measureText(text).width;
    g.fillStyle = SAGE_L; g.strokeStyle = SAGE_L; g.lineWidth = 8; g.lineCap = 'round';
    for (const s of [-1, 1]) {
      const cx = w / 2 + s * (tw / 2 + 70);
      if (icon === 'fish') { g.beginPath(); g.ellipse(cx, h / 2, 46, 24, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(cx + s * 40, h / 2); g.lineTo(cx + s * 70, h / 2 - 22); g.lineTo(cx + s * 70, h / 2 + 22); g.closePath(); g.fill(); }
      else if (icon === 'leaf') { g.beginPath(); g.ellipse(cx, h / 2, 34, 18, s * 0.6, 0, 7); g.fill(); }
      else if (icon === 'rays') { for (const a of [-0.5, 0, 0.5]) { g.beginPath(); g.moveTo(cx + Math.sin(a) * 20 * s, 40 + Math.abs(a) * 20); g.lineTo(cx + Math.sin(a) * 40 * s, 20 + Math.abs(a) * 20); g.stroke(); } }
      else if (icon === 'drop') { g.beginPath(); g.moveTo(cx, h / 2 - 36); g.quadraticCurveTo(cx + 28, h / 2 + 4, cx, h / 2 + 30); g.quadraticCurveTo(cx - 28, h / 2 + 4, cx, h / 2 - 36); g.fill(); }
    }
  });
}
function sign(text, icon, w = 1.7) { const n = new Node(); n.add(tq(signTex(text, icon), w, w / 4, { unlit: true })); n.add(Bs('#7c8b6c', w, w / 4, 0.03, 0, 0, -0.02)); return n; }
function lamp() {
  const n = new Node();
  n.add(C('#5a5a5a', 0.006, 0.6, 0, 0, 0));
  n.add(mesh(lathe([[0.02, 0.0], [0.03, -0.01], [0.06, -0.05], [0.16, -0.16], [0.17, -0.17], [0.16, -0.17], [0.05, -0.06], [0.02, -0.02]], 28), M(SAGE, { double: true })));
  n.add(mesh(disc(0.15, 28), M('#fbe7b4', { unlit: true }), false).at(0, -0.168, 0).rot(Math.PI, 0, 0));
  return n;
}
function label(text, w = 0.26, h = 0.055) { return tq(pillTex(text, { w: Math.round(w * 1200), h: Math.round(h * 1200), size: Math.round(h * 1200 * 0.52) }), w, h, { unlit: true }); }

// ---- ORTOFRUTTA (Fig. 1): bancone di legno con due file di 5 cassette inclinate ----
const ROW1 = ['insalata', 'cavolo', 'carote', 'ravanelli', 'mango'], ROW2 = ['wakame', 'edamame', 'pomodori', 'cetrioli', 'avocado'];
function fillCrate(id, cw, cd) {
  const g = new Node(); seed = id.length * 13;
  const unit = { pomodori: [3, 3], carote: [3, 2], cetrioli: [2, 3], avocado: [3, 3], mango: [3, 2], wakame: [3, 1], edamame: [3, 3], cavolo: [2, 2], ravanelli: [3, 3], insalata: [2, 2] }[id];
  const [nx, nz] = unit;
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    const p = product(id), x = -cw / 2 + (i + 0.5) * cw / nx + rr(-0.01, 0.01), z = -cd / 2 + (k + 0.5) * cd / nz + rr(-0.01, 0.01);
    p.position = [x, 0, z]; p.rotation = [0, rr(-0.4, 0.4) + (id === 'wakame' ? 0 : i), 0];
    if (id === 'wakame') { p.position = [x, 0, cd / 2 - 0.07 - k * 0.06]; p.rotation = [-0.25, 0, 0]; }
    const sc = { cavolo: 1.15, insalata: 1.3, mango: 1.05 }[id] || 1; p.scale = [sc, sc, sc];
    g.add(p);
  }
  return g;
}
function crate(id, cw = 0.46, cd = 0.38, ch = 0.12) {
  const g = new Node();
  g.add(Bs(WOOD_IN, cw, 0.02, cd, 0, 0.01, 0));
  g.add(Bs(WOOD, cw, ch, 0.02, 0, ch / 2, cd / 2)); g.add(Bs(WOOD, cw, ch * 0.8, 0.02, 0, ch * 0.4, -cd / 2));
  g.add(Bs(WOOD_D, 0.02, ch, cd, -cw / 2, ch / 2, 0)); g.add(Bs(WOOD_D, 0.02, ch, cd, cw / 2, ch / 2, 0));
  const f = fillCrate(id, cw - 0.04, cd - 0.04); f.position = [0, 0.02, 0]; g.add(f);
  return g;
}
function buildOrtofrutta() {
  const g = new Node(), items = [];
  g.add(Bs(WOOD_D, 2.62, 0.62, 1.1, 0, 0.31, 0));                         // base
  g.add(mesh(quadXY(2.5, 0.56), M(WOOD_D), false).at(0, 0.31, 0.552));      // facciata piatta (niente cucitura di luce al centro)
  g.add(mesh(quadXY(2.5, 0.26), M(WOOD_D), false).at(0, 0.78, -0.048));
  g.add(Bs(WOOD, 2.66, 0.05, 1.14, 0, 0.62, 0));
  g.add(Bs(WOOD_D, 2.62, 0.3, 0.5, 0, 0.78, -0.3));                        // gradino dietro
  g.add(Bs(WOOD, 2.66, 0.04, 0.54, 0, 0.94, -0.3));
  for (const x of [-1.3, 1.3]) g.add(Bs(WOOD_D, 0.06, 0.5, 1.14, x, 0.85, 0));   // fianchi
  const rows = [[ROW1, 0.98, -0.3, 0.38], [ROW2, 0.66, 0.2, 0.32]];
  for (const [row, y, z, tilt] of rows) row.forEach((id, i) => {
    const x = -1.0 + i * 0.5;
    const c = crate(id); c.position = [x, y, z]; c.rotation = [tilt, 0, 0]; g.add(c);
    items.push({ id, local: [x, y + 0.08, z + 0.02] });
  });
  // inquadratura spostata a sinistra: le cassette restano a destra del carrello e nessun nome viene coperto
  return { node: g, items, w: 2.7, d: 1.15, shot: { pos: [-0.42, 1.66, 3.1], target: [-0.42, 1.0, 0], fov: 41 }, signY: 1.72 };
}
// ---- RISO (Fig. 3): scaffale con quattro file di sacchetti (integrale, basmati, bianco, nero) e il cous cous in basso ----
function buildRiso() {
  const g = new Node(), items = [];
  const W = 1.95, H = 2.05, D = 0.42;
  g.add(Bs('#a67c5b', W, H, 0.03, 0, H / 2 + 0.1, -D / 2));                // schienale
  for (const x of [-W / 2, W / 2]) g.add(Bs(WOOD, 0.06, H, D, x, H / 2 + 0.1, 0));
  g.add(Bs(WOOD, W + 0.06, 0.06, D, 0, H + 0.12, 0));
  g.add(Bf(WOOD, W + 0.3, 0.2, D + 0.2, 0, 0.1, 0.05));                    // zoccolo
  const rows = [['integrale', 1.72], ['basmati', 1.33], ['bianco', 0.94], ['nero', 0.55], ['couscous', 0.2]];
  for (const [id, y] of rows) {
    g.add(Bs(WOOD, W, 0.035, D, 0, y - 0.018, 0));
    const n = 9;
    for (let i = 0; i < n; i++) { const p = product(id); p.position = [-W / 2 + 0.12 + i * (W - 0.24) / (n - 1), y, 0.02]; p.rotation = [0, rr(-0.05, 0.05), 0]; g.add(p); }
    items.push({ id, local: [0, y + 0.13, 0.06], span: W / 2 - 0.08 });
  }
  return { node: g, items, w: W + 0.3, d: D + 0.25, shot: { pos: [0, 1.32, 3.0], target: [0, 1.12, 0], fov: 44 }, signY: 2.62 };
}
// ---- PESCHERIA (Fig. 5): banco con il ghiaccio e cinque vaschette ----
const FISH = ['gamberetti', 'salmone', 'tonno', 'polpo', 'calamari'];
function iceTex() { return cv(256, 256, (g, w, h) => { g.fillStyle = '#eeeeec'; g.fillRect(0, 0, w, h); seed = 5; for (let i = 0; i < 220; i++) { g.fillStyle = rnd() > 0.5 ? '#ffffff' : '#dedfdc'; g.beginPath(); g.arc(rnd() * w, rnd() * h, 5 + rnd() * 12, 0, 7); g.fill(); } }); }
function buildPescheria() {
  const g = new Node(), items = [];
  const W = 2.7, D = 1.0;
  g.add(Bf('#c3a281', W, 0.72, D, 0, 0.36, 0));
  g.add(Bs('#a88765', W - 0.02, 0.08, D - 0.02, 0, 0.7, 0));
  // vasca inclinata in avanti con il bordo grigio
  const tray = new Node().at(0, 0.86, 0).rot(0.32, 0, 0); g.add(tray);
  tray.add(Bs('#b4a798', W, 0.26, D * 0.95, 0, -0.06, 0));
  tray.add(Bs('#a39686', W - 0.08, 0.04, D * 0.86, 0, 0.07, 0));
  const ice = tq(iceTex(), (W - 0.16) / 5 - 0.03, D * 0.8);
  FISH.forEach((id, i) => {
    const x = -W / 2 + 0.08 + (i + 0.5) * (W - 0.16) / 5;
    const q = new Node(ice.mesh); q.position = [x, 0.092, 0]; q.rotation = [-Math.PI / 2, 0, 0]; tray.add(q);
    if (i) tray.add(Bs('#9b8e7f', 0.03, 0.06, D * 0.86, x - (W - 0.16) / 10, 0.1, 0));
    seed = 40 + i;
    // revisione 9: vaschette ben piene (più pezzi e un secondo strato sfalsato)
    const sp = { gamberetti: [5, 7, 1.0], salmone: [2, 7, 0.95], tonno: [3, 4, 0.95], polpo: [3, 3, 0.95], calamari: [3, 5, 0.95] }[id];
    const cw = (W - 0.16) / 5 - 0.06, cd = D * 0.74;
    for (let layer = 0; layer < 2; layer++) for (let a = 0; a < sp[0] - layer; a++) for (let b = 0; b < sp[1] - layer; b++) {
      const p = id === 'gamberetti' ? shrimp(1.25, true) : product(id), off = layer * 0.5;
      p.position = [x - cw / 2 + (a + 0.5 + off) * cw / sp[0] + rr(-0.006, 0.006), 0.1 + layer * 0.022, -cd / 2 + (b + 0.5 + off) * cd / sp[1] + rr(-0.006, 0.006)];
      p.rotation = [layer ? rr(-0.15, 0.15) : 0, id === 'salmone' ? 0.05 + layer * 0.3 : rr(0, 6), 0]; p.scale = [sp[2], sp[2], sp[2]]; tray.add(p);
    }
    // posizione dell'alimento nel mondo del reparto (inclinazione della vasca)
    const c = Math.cos(0.32), s = Math.sin(0.32);
    items.push({ id, local: [x, 0.86 + 0.1 * c, 0.1 * s] });
  });
  return { node: g, items, w: W, d: D, shot: { pos: [-0.3, 1.75, 2.5], target: [-0.3, 0.8, 0], fov: 42 }, signY: 1.75 };
}
// ---- SALSE: scaffaletto con tre gruppi di bottiglie ----
const SAUCES = ['soia', 'teriyaki', 'yogurt'];
function buildSalse() {
  const g = new Node(), items = [];
  const W = 1.5, H = 1.45, D = 0.4;
  g.add(Bs('#a67c5b', W, H, 0.03, 0, H / 2 + 0.1, -D / 2));
  for (const x of [-W / 2, W / 2]) g.add(Bs(WOOD, 0.06, H, D, x, H / 2 + 0.1, 0));
  g.add(Bs(WOOD, W + 0.06, 0.06, D, 0, H + 0.12, 0));
  g.add(Bf(WOOD, W + 0.2, 0.2, D + 0.15, 0, 0.1, 0.03));
  for (const y of [0.62, 1.08]) g.add(Bs(WOOD, W, 0.035, D, 0, y - 0.018, 0));
  SAUCES.forEach((id, i) => {
    const x = -W / 2 + (i + 0.5) * W / 3;
    for (const y of [0.62, 1.08]) for (let k = 0; k < 4; k++) { const p = product(id); p.position = [x - 0.15 + k * 0.1, y, 0.02 + (k % 2) * 0.04]; p.scale = [1.3, 1.3, 1.3]; g.add(p); }
    items.push({ id, local: [x, 0.85, 0.05], span: W / 6 - 0.04 });
  });
  return { node: g, items, w: W + 0.2, d: D + 0.2, shot: { pos: [0, 1.3, 2.3], target: [0, 0.95, 0], fov: 42 }, signY: 2.0 };
}

// trasforma un punto del reparto (ruotato di yaw, centrato in c) nel mondo
const toWorld = (c, yaw, p) => [c[0] + p[0] * Math.cos(yaw) + p[2] * Math.sin(yaw), p[1], c[2] - p[0] * Math.sin(yaw) + p[2] * Math.cos(yaw)];

export function buildMarket() {
  const { W, D, H } = MK, root = new Node(), colliders = [], interactables = [];
  const solid = (x, z, w, d) => colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  const put = (n, x, y, z) => { n.at(x, y, z); root.add(n); return n; };
  const fix = new Node();   // parti fisse: unite alla fine
  // pavimento a grandi piastrelle beige, pareti crema (Fig. 1–6)
  fix.add(mesh(plane(W * 2, D * 2), M('#dcc6b0', { rough: 0.85 }), false));
  for (let i = -8; i <= 8; i++) fix.add(mesh(plane(W * 2, 0.012), M('#cfb79f'), false).at(0, 0.002, i * 0.45));
  for (let i = -10; i <= 10; i++) fix.add(mesh(plane(0.012, D * 2), M('#cfb79f'), false).at(i * 0.45, 0.002, 0));
  const wall = M('#f8e9d8', { double: true });
  fix.add(mesh(quadXY(W * 2, H), wall, false).at(0, H / 2, -D));
  fix.add(mesh(quadXY(W * 2, H), wall, false).at(0, H / 2, D).rot(0, Math.PI, 0));
  fix.add(mesh(quadXY(D * 2, H), wall, false).at(-W, H / 2, 0).rot(0, Math.PI / 2, 0));
  fix.add(mesh(quadXY(D * 2, H), wall, false).at(W, H / 2, 0).rot(0, -Math.PI / 2, 0));
  fix.add(mesh(quadXY(W * 2, D * 2), M('#fbf1e4', { unlit: true }), false).at(0, H, 0).rot(Math.PI / 2, 0, 0));
  // zoccolo
  fix.add(B('#e7cdb0', W * 2, 0.12, 0.03, 0, 0.06, -D + 0.015)); fix.add(B('#e7cdb0', W * 2, 0.12, 0.03, 0, 0.06, D - 0.015));
  fix.add(B('#e7cdb0', 0.03, 0.12, D * 2, -W + 0.015, 0.06, 0)); fix.add(B('#e7cdb0', 0.03, 0.12, D * 2, W - 0.015, 0.06, 0));

  const depts = {};
  const place = (key, build, c, yaw, signText, icon) => {
    const d = build(); d.node.position = c.slice(); d.node.rotation = [0, yaw, 0]; root.add(bake(d.node));
    const s = sign(signText, icon); s.position = toWorld(c, yaw, [0, d.signY, -d.d / 2 + 0.05]); s.rotation = [0, yaw, 0]; root.add(s);
    for (const dx of [-0.75, 0.75]) { const l = lamp(); l.position = toWorld(c, yaw, [dx, H - 0.6, 0.2]); fix.add(l); }
    // ingombro (i reparti sono allineati agli assi)
    const sw = Math.abs(Math.cos(yaw)) > 0.5 ? d.w : d.d, sd = Math.abs(Math.cos(yaw)) > 0.5 ? d.d : d.w; solid(c[0], c[2], sw + 0.1, sd + 0.1);
    const front = toWorld(c, yaw, [0, 1.0, d.d / 2 + 0.3]);
    interactables.push({ id: key, label: CATS[key].label, pos: front, r: 1.35 });
    const cam = (p) => toWorld(c, yaw, p);
    depts[key] = {
      key, center: c, yaw,
      items: d.items.map(it => ({ id: it.id, pos: cam(it.local), a: it.span ? cam([it.local[0] - it.span, it.local[1], it.local[2]]) : null, b: it.span ? cam([it.local[0] + it.span, it.local[1], it.local[2]]) : null })),
      shot: { pos: cam(d.shot.pos), target: cam(d.shot.target), fov: d.shot.fov },
      stand: toWorld(c, yaw, [0, 0, d.d / 2 + 0.85]), standYaw: yaw + Math.PI,
    };
  };
  place('verdura', buildOrtofrutta, [-1.85, 0, -D + 0.75], 0, 'ORTOFRUTTA', 'leaf');
  place('base', buildRiso, [1.85, 0, -D + 0.4], 0, 'RISO', 'rays');
  place('proteina', buildPescheria, [-W + 0.65, 0, 0.75], Math.PI / 2, 'PESCHERIA', 'fish');
  place('salsa', buildSalse, [W - 0.4, 0, 0.75], -Math.PI / 2, 'SALSE', 'drop');
  // piante in vaso agli angoli
  for (const [x, z] of [[-W + 0.4, -D + 0.4], [W - 0.4, -D + 0.4], [W - 0.45, D - 0.45]]) {
    const p = new Node().at(x, 0, z); p.add(mesh(lathe([[0, 0], [0.16, 0], [0.2, 0.36], [0.21, 0.38], [0, 0.38]], 24), M('#e9d6c0')));
    for (let i = 0; i < 9; i++) { const a = i * 2.4; p.add(mesh(SPH, M(i % 2 ? '#7f9a6a' : '#94ae7d')).at(Math.cos(a) * 0.12, 0.62 + (i % 3) * 0.12, Math.sin(a) * 0.12).rot(0.6, -a, 0.3).sc(0.06, 0.2, 0.025)); }
    fix.add(p); solid(x, z, 0.4, 0.4);
  }
  root.add(bake(fix));
  return {
    root, colliders, interactables, depts,
    bounds: { minX: -W + 0.3, maxX: W - 0.3, minZ: -D + 0.3, maxZ: D - 0.3 },
    camBounds: { minX: -W + 0.15, maxX: W - 0.15, minZ: -D + 0.15, maxZ: D - 0.15, maxY: H - 0.1 },
    spawn: [-1.85, 0, -0.9], spawnYaw: Math.PI,
    shadowBox: { center: [0, 1, 0], size: 9 },
    clear: '#f8e9d8',
    camDist: 2.5, pitchMax: 0.3, camY: 1.4,
  };
}
