// SCENA 2 – ESITO B (colazione a casa): modelli 3D del matcha (Fig. c7–c9) e della yogurt bowl (Fig. c13–c16).
// Misure reali in metri; i colori vengono dalle illustrazioni.
import { Node, mesh, mat, rbox, cylinder, sphere, disc, torus, tube, lathe, Geometry } from './m3d.js';
import { prism } from './scene2world.js';

const M = (c, o = {}) => mat(c, { rough: 0.6, ...o });
const glaze = (c) => mat(c, { rough: 0.35, spec: 0.25, shin: 50 });

// ciotolina per il matcha (chawan): esterno beige, interno chiaro; level() regola il contenuto
export function chawan() {
  const g = new Node();
  g.add(mesh(lathe([[0, 0], [0.035, 0], [0.04, 0.006], [0.062, 0.03], [0.072, 0.065], [0.074, 0.07]], 32), glaze('#e8d8b9')));
  g.add(mesh(lathe([[0.0, 0.012], [0.03, 0.012], [0.055, 0.03], [0.068, 0.068]], 32), glaze('#f2e9d8')));
  g.add(mesh(torus(0.0715, 0.0035, 40, 8), glaze('#c9b48f')).at(0, 0.07, 0));
  // contenuto: polvere, poi tè con grumi, poi schiuma
  const powder = mesh(sphere(16, 10), M('#86b448', { rough: 0.95 })); powder.position = [0, 0.016, 0]; powder.scale = [0, 0, 0]; g.add(powder);
  const liquid = mesh(disc(1, 40), M('#5f8f2c', { rough: 0.4, spec: 0.2 }), false); liquid.visible = false; g.add(liquid);
  const foam = mesh(disc(1, 40), M('#a9cf62', { rough: 0.8 }), false); foam.visible = false; g.add(foam);
  const lumps = [];
  for (let i = 0; i < 16; i++) { const l = mesh(sphere(8, 6), M('#3f6a1e', { rough: 0.9 }), false); l.visible = false; g.add(l); lumps.push({ n: l, a: i * 2.39, r: 0.012 + (i % 5) * 0.008 }); }
  g.powder = powder; g.liquid = liquid; g.foam = foam; g.lumps = lumps;
  // livello del liquido (0..1) → altezza e raggio del disco nella ciotola
  g.setLevel = (k) => {
    const y = 0.014 + k * 0.034, r = 0.03 + (y - 0.012) / 0.056 * 0.035;
    liquid.visible = k > 0.01; liquid.position = [0, y, 0]; liquid.scale = [r, 1, r];
    foam.position = [0, y + 0.001, 0]; foam.scale = [r * 0.96, 1, r * 0.96];
    lumps.forEach((L) => { L.n.position = [Math.cos(L.a) * L.r * (r / 0.06), y + 0.002, Math.sin(L.a) * L.r * (r / 0.06)]; });
    g.level = k;
  };
  g.level = 0;
  return g;
}
// barattolo del matcha in polvere (verde) con coperchio in legno
export function matchaTin() {
  const g = new Node();
  g.add(mesh(cylinder(0.034, 0.034, 0.075, 28), M('#6f9a45', { rough: 0.5, spec: 0.15 })));
  g.add(mesh(disc(0.03, 28), M('#86b448', { rough: 0.95 }), false).at(0, 0.074, 0));
  const lid = new Node().at(0.045, 0.0, 0.03); g.add(lid); lid.rotation = [0, 0, 0];
  lid.add(mesh(cylinder(0.036, 0.036, 0.02, 28), M('#c9a06a')));
  g.lid = lid;
  return g;
}
// cucchiaino di bambù (chashaku)
export function chashaku() {
  const g = new Node();
  g.add(mesh(rbox(0.012, 0.004, 0.16, 0.4), M('#d6b585')).at(0, 0, 0));
  g.add(mesh(sphere(14, 8), M('#d6b585')).at(0, 0.002, -0.08).sc(0.011, 0.004, 0.014));
  const scoop = mesh(sphere(10, 8), M('#86b448', { rough: 0.95 }), false).at(0, 0.006, -0.08).sc(0.009, 0.004, 0.011); scoop.visible = false; g.add(scoop);
  g.scoop = scoop;
  return g;
}
// frustino di bambù (chasen): manico + rebbi a corona
export function chasen() {
  const g = new Node(), bam = M('#d9bc8c', { rough: 0.7 }), dark = M('#b89463');
  g.add(mesh(cylinder(0.014, 0.016, 0.07, 18), bam).at(0, 0.055, 0));
  g.add(mesh(torus(0.0155, 0.0022, 18, 6), dark).at(0, 0.075, 0));
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * Math.PI * 2, r0 = 0.012, r1 = 0.03;
    g.add(mesh(tube([[Math.cos(a) * r0, 0.058, Math.sin(a) * r0], [Math.cos(a) * r1, 0.03, Math.sin(a) * r1], [Math.cos(a) * r1 * 0.85, 0.0, Math.sin(a) * r1 * 0.85]], 0.0012, 4, 6), i % 2 ? bam : dark, false));
  }
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; g.add(mesh(tube([[0, 0.06, 0], [Math.cos(a) * 0.006, 0.02, Math.sin(a) * 0.006]], 0.001, 4, 3), dark, false)); }
  return g;
}
// bollitore di vetro con l'acqua calda, su un vassoio di legno
export function kettle() {
  const g = new Node();
  const glass = mat('#d4e9f2', { opacity: 0.45, rough: 0.1, spec: 0.5, shin: 90, double: true });
  g.add(mesh(lathe([[0, 0], [0.05, 0], [0.056, 0.05], [0.05, 0.11], [0.045, 0.12]], 28), glass));
  const water = mesh(cylinder(0.05, 0.047, 0.08, 24), mat('#bfe0ee', { opacity: 0.55 })); g.add(water); g.water = water;
  g.add(mesh(torus(0.035, 0.006, 16, 8, Math.PI), glass).at(-0.055, 0.06, 0).rot(Math.PI / 2, 0, Math.PI / 2));
  g.add(mesh(tube([[0.045, 0.1, 0], [0.065, 0.11, 0], [0.075, 0.115, 0]], 0.007, 8, 6), glass));   // beccuccio verso +x
  g.add(mesh(cylinder(0.04, 0.04, 0.008, 24), M('#cfd6da', { spec: 0.4, shin: 60 })).at(0, 0.12, 0));
  return g;
}
export function tray(w = 0.3, d = 0.2) { return mesh(rbox(w, 0.018, d, 0.2), M('#c9a06a')); }
// tazza con il latte; mix() porta il colore da latte bianco + matcha a bevanda uniforme
export function milkCup() {
  const g = new Node();
  g.add(mesh(lathe([[0, 0], [0.036, 0], [0.042, 0.01], [0.046, 0.085], [0.047, 0.09]], 28), glaze('#efe7dc')));
  // revisione 30/11 bis: tazza senza manico (il manico storto è stato tolto)
  const milk = mesh(disc(0.043, 28), M('#fbf8f2', { rough: 0.5 }), false).at(0, 0.06, 0); g.add(milk);
  const green = mesh(disc(0.03, 28), M('#7da63c', { rough: 0.6 }), false).at(0, 0.0605, 0); green.scale = [0, 1, 0]; g.add(green);
  // decoro latte art (foglia) che appare alla fine
  const art = new Node().at(0, 0.0612, 0); art.visible = false; g.add(art);
  for (let i = 0; i < 5; i++) art.add(mesh(sphere(10, 6), M('#f3eedf'), false).at(0, 0, -0.018 + i * 0.008).sc(0.006 + (2 - Math.abs(i - 2)) * 0.003, 0.001, 0.0035));
  art.add(mesh(rbox(0.003, 0.001, 0.04, 0.4), M('#f3eedf'), false));
  g.milk = milk; g.green = green; g.art = art; g.level = 0.06;
  g.setTop = (y) => { milk.position[1] = y; green.position[1] = y + 0.0005; art.position[1] = y + 0.001; g.level = y; };
  return g;
}
// lattiera e panno di lino (decorazione come nella Fig. c8)
export function milkJug() {
  const g = new Node();
  // revisione 05/12: lattiera in ceramica azzurro polvere (bianca si confondeva con il piano), con il latte dentro
  g.add(mesh(lathe([[0, 0], [0.03, 0], [0.034, 0.04], [0.026, 0.06], [0.03, 0.07]], 24), glaze('#7f9fbf')));
  g.add(mesh(lathe([[0.024, 0.012], [0.0255, 0.06], [0.0285, 0.069]], 24), glaze('#e9eef3'), false));
  g.add(mesh(disc(0.025, 24), M('#fbf8f2', { rough: 0.5 }), false).at(0, 0.058, 0));
  g.add(mesh(torus(0.017, 0.005, 12, 6, Math.PI), glaze('#7f9fbf')).at(-0.032, 0.04, 0).rot(Math.PI / 2, 0, Math.PI / 2));
  return g;
}
export function linen() { const g = new Node(); g.add(mesh(rbox(0.2, 0.01, 0.26, 0.3), M('#e8dfd2', { rough: 0.95 }))); g.add(mesh(rbox(0.19, 0.008, 0.12, 0.3), M('#efe8dc', { rough: 0.95 })).at(0.01, 0.009, -0.05).rot(0, 0.15, 0)); return g; }
export function spoon() {
  const g = new Node(), steel = mat('#a7b0b8', { rough: 0.3, spec: 0.5, shin: 70 });
  g.add(mesh(sphere(16, 10), steel).at(0, 0.006, -0.06).sc(0.02, 0.006, 0.028));
  g.add(mesh(rbox(0.012, 0.005, 0.12, 0.5), steel).at(0, 0.004, 0.03));
  return g;
}

// ---------- YOGURT BOWL ----------
// ingredienti trascinabili: ognuno forma una "fila" verticale nella bowl (come nella foto di Giulia).
// x = posizione della fila nella bowl, da −1 (sinistra) a +1 (destra)
export const BOWL_INGREDIENTS = [
  { id: 'fragole', name: 'Fragole', x: -0.68 },
  { id: 'mirtilli', name: 'Mirtilli', x: -0.3 },
  { id: 'chia', name: 'Semi di chia', x: 0.0 },
  { id: 'mandorle', name: 'Mandorle', x: 0.3 },
  { id: 'banana', name: 'Banana', x: 0.68 },
];
export const GIULIA_BOWL = Object.fromEntries(BOWL_INGREDIENTS.map(i => [i.id, i.x]));
// somiglianza: per ogni ingrediente, quanto la sua fila è vicina a quella della foto (0..1); un ingrediente mancante vale 0
export function bowlSimilarity(placed) {
  let s = 0;
  for (const it of BOWL_INGREDIENTS) { if (placed[it.id] == null) continue; s += Math.max(0, 1 - Math.abs(placed[it.id] - it.x) / 0.45); }
  return s / BOWL_INGREDIENTS.length;
}
const RED = '#d8453d', BLUE = '#46548f';
// un singolo pezzo di ingrediente (unità: bowl di raggio 1, y verso l'alto)
export function piece(id, k = 0) {
  const g = new Node(); { const K = id === 'chia' ? 2.0 : 1.75; g.scale = [K, K, K]; }
  const rnd = (i) => { const x = Math.sin((k + 1) * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x); };
  if (id === 'fragole') {   // mezza fragola: sagoma a cuore/goccia, polpa chiara con il cuore bianco, bordo rosso, semini, foglioline
    const tear = (sx, sz) => (p, d) => { const t = (d[2] + 1) / 2; return [d[0] * sx * (1 - 0.42 * t * t) * (1 + 0.08 * Math.cos(d[0] * 3)), d[1], d[2] * sz]; };
    g.add(mesh(sphere(24, 14, tear(0.075, 0.1)), M('#c9302c', { rough: 0.4, spec: 0.35, shin: 40 })).sc(1, 0.035, 1));
    g.add(mesh(sphere(22, 10, tear(0.062, 0.088)), M('#f0848a', { rough: 0.5 }), false).at(0, 0.024, 0.002).sc(1, 0.014, 1));
    g.add(mesh(sphere(20, 8, tear(0.045, 0.07)), M('#f7c3c0', { rough: 0.5 }), false).at(0, 0.03, 0.004).sc(1, 0.01, 1));
    g.add(mesh(sphere(16, 8, tear(0.018, 0.055)), M('#fff1ec', { rough: 0.5 }), false).at(0, 0.034, -0.004).sc(1, 0.008, 1));
    for (let i = 0; i < 9; i++) { const t = -0.8 + i * 0.2, side = i % 2 ? 1 : -1, w = 0.066 * (1 - 0.42 * ((t + 1) / 2) ** 2); g.add(mesh(sphere(6, 4), M('#e9c45a'), false).at(side * w * 0.93, 0.03, t * 0.093).sc(0.005, 0.003, 0.007)); }
    for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; g.add(mesh(sphere(8, 6), M('#4f8a3c', { rough: 0.6 }), false).at(Math.sin(a) * 0.03, 0.026, -0.1 - Math.cos(a) * 0.012).rot(0, a, 0).sc(0.012, 0.006, 0.03)); }
  } else if (id === 'mirtilli') {   // mirtillo: blu polveroso con la "pruina" chiara e la coroncina in cima
    const c = ['#3f4d86', '#4a5893', '#38457a'][k % 3];
    g.add(mesh(sphere(18, 12), M(c, { rough: 0.55, spec: 0.15 })).sc(0.052, 0.046, 0.052));
    g.add(mesh(sphere(16, 8), M('#8c97c2', { rough: 0.8, opacity: 0.35 }), false).at(-0.012, 0.012, 0.01).sc(0.035, 0.03, 0.035));
    g.add(mesh(disc(0.016, 10), M('#232a4d'), false).at(0, 0.047, 0));
    for (let i = 0; i < 5; i++) { const a = i * 1.257; g.add(mesh(sphere(5, 4), M('#2c3560'), false).at(Math.cos(a) * 0.012, 0.048, Math.sin(a) * 0.012).sc(0.006, 0.004, 0.006)); }
  } else if (id === 'banana') {   // fetta di banana: bordo più scuro, polpa crema, centro chiaro con i semini scuri
    const wob = (p, d) => [d[0] * (1 + 0.04 * Math.sin(Math.atan2(d[2], d[0]) * 3 + k)), d[1], d[2] * (1 + 0.04 * Math.sin(Math.atan2(d[2], d[0]) * 3 + k))];
    g.add(mesh(cylinder(0.075, 0.075, 0.026, 28), M('#ead48c', { rough: 0.55 })));
    g.add(mesh(sphere(28, 6, wob), M('#f6e7b4', { rough: 0.6 }), false).at(0, 0.0265, 0).sc(0.066, 0.002, 0.066));
    g.add(mesh(sphere(20, 6), M('#fbf1d2', { rough: 0.6 }), false).at(0, 0.029, 0).sc(0.03, 0.002, 0.03));
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + k; g.add(mesh(sphere(10, 4), M('#efe0b0'), false).at(Math.cos(a) * 0.014, 0.0305, Math.sin(a) * 0.014).rot(0, -a, 0).sc(0.014, 0.001, 0.006)); }
    for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.4 + k; g.add(mesh(sphere(6, 4), M('#5b4630'), false).at(Math.cos(a) * 0.017, 0.031, Math.sin(a) * 0.017).sc(0.0035, 0.0015, 0.0035)); }
  } else if (id === 'mandorle') {   // mandorla: goccia appiattita con la punta, buccia marrone rugosa
    const al = (p, d) => { const t = (d[2] + 1) / 2; return [d[0] * (1 - 0.55 * t * t), d[1] * (1 - 0.35 * t), d[2]]; };
    const n = new Node(); n.rotation = [0, (k % 3 - 1) * 0.5, 0]; g.add(n);
    n.add(mesh(sphere(20, 12, al), M(['#8e5430', '#9a5f36', '#83492a'][k % 3], { rough: 0.85 })).sc(0.038, 0.022, 0.066));
    for (let i = 0; i < 4; i++) n.add(mesh(sphere(8, 4), M('#6a3a1e', { rough: 0.9 }), false).at(-0.018 + i * 0.012, 0.019 - Math.abs(i - 1.5) * 0.003, -0.006).sc(0.0025, 0.002, 0.045));
  } else if (id === 'chia') {   // semi di chia: ovali, grigi, neri e marroncini
    const cols = ['#2b2622', '#4a4640', '#615a52', '#1d1b19', '#7a6e62'];
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + k, r = 0.05 * Math.sqrt(rnd(i)); g.add(mesh(sphere(8, 6), M(cols[(i + k) % 5], { rough: 0.45, spec: 0.3 }), false).at(Math.cos(a) * r, 0, Math.sin(a) * r).rot(0, a, 0).sc(0.009, 0.005, 0.0135)); }
  }
  return g;
}
// fila di pezzi lungo la corda verticale della bowl alla posizione x
export function stripe(id, x) {
  const g = new Node(), half = Math.sqrt(Math.max(0, 1 - x * x)) * 0.86;
  const step = { fragole: 0.32, mirtilli: 0.2, banana: 0.29, mandorle: 0.22, chia: 0.19 }[id];
  const n = Math.max(2, Math.floor(half * 2 / step));
  for (let i = 0; i < n; i++) {
    const z = -half + (i + 0.5) * (half * 2 / n);
    const p = piece(id, i); p.position = [x + Math.sin(i * 1.7) * 0.03, 0.02, z];
    if (id === 'fragole') p.rotation = [0, (x < 0 ? 0.6 : -0.6) + Math.sin(i) * 0.2, 0];
    if (id === 'banana') p.rotation = [0.15 * Math.sin(i), 0, 0.15 * Math.cos(i)];
    g.add(p);
  }
  return g;
}
// la bowl: ciotola grigio-azzurra con lo yogurt; placed = { ingrediente: x }
export function yogurtBowl(placed = {}) {
  const g = new Node();
  g.add(mesh(lathe([[0, -0.38], [0.6, -0.38], [0.9, -0.2], [1.08, 0.04], [1.12, 0.08]], 40), glaze('#8f9ba7')));
  g.add(mesh(torus(1.1, 0.04, 48, 8), glaze('#a8b2bc')).at(0, 0.07, 0));
  g.add(mesh(disc(1.04, 48), M('#f8f5ef', { rough: 0.7 }), false).at(0, 0.0, 0));
  for (let i = 0; i < 7; i++) g.add(mesh(sphere(14, 8), M('#f3efe8', { rough: 0.8 }), false).at(Math.cos(i * 0.9) * 0.5, -0.02, Math.sin(i * 0.9) * 0.45).sc(0.35, 0.05, 0.25));
  const content = new Node(); g.add(content); g.content = content;
  g.setPlaced = (pl) => { content.clear(); for (const [id, x] of Object.entries(pl)) if (x != null) content.add(stripe(id, x)); };
  g.setPlaced(placed);
  return g;
}
// mucchietto di un ingrediente (per trascinarlo)
export function pile(id) {
  const g = new Node(), n = { fragole: 7, mirtilli: 11, banana: 6, mandorle: 9, chia: 6 }[id];
  for (let i = 0; i < n; i++) { const a = i * 2.39, r = 0.14 * Math.sqrt(i); const p = piece(id, i); p.position = [Math.cos(a) * r, (i % 3) * 0.02, Math.sin(a) * r]; p.rotation = [0, a, 0]; g.add(p); }
  if (id === 'chia') g.add(mesh(lathe([[0, 0], [0.22, 0], [0.26, 0.05]], 24), glaze('#ffffff')).at(0, -0.03, 0));
  return g;
}
// cuore 3D (like)
export function heartGeo(h = 0.2) {
  const pts = []; for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 2; pts.push([16 * Math.sin(t) ** 3 / 17, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17]); }
  const g = prism(pts, h);
  for (let i = 0; i < g.pos.length; i += 3) { const y = g.pos[i + 1], z = g.pos[i + 2]; g.pos[i + 1] = -z; g.pos[i + 2] = y - h / 2; const ny = g.nrm[i + 1], nz = g.nrm[i + 2]; g.nrm[i + 1] = -nz; g.nrm[i + 2] = ny; }
  return g;
}
