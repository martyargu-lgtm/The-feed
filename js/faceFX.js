// Effetti dipinti sul volto 3D della protagonista durante la skincare (Scena 1):
// zone tratteggiate, schiuma del detergente, scrub granuloso, creme che si "sciolgono", risciacquo e reazioni della pelle.
// Si disegna sulla texture del viso dell'avatar (proiezione frontale), quindi gli effetti seguono la forma 3D del volto.
import { M4 } from './m3d.js';
import { loadMesh } from './meshAsset.js';
import { toStage } from './engine.js';

// zone del viso in unità "distanza dell'occhio dal centro" (u a destra della protagonista, v verso l'alto, 0 = altezza occhi)
export const ZONES = {
  fronte: { u: 0, v: 1.3, rx: 1.45, ry: 0.5 },
  guanciaS: { u: -1.3, v: -0.85, rx: 0.55, ry: 0.5 },
  guanciaD: { u: 1.3, v: -0.85, rx: 0.55, ry: 0.5 },
  naso: { u: 0, v: -0.55, rx: 0.3, ry: 0.42 },
  mento: { u: 0, v: -2.08, rx: 0.62, ry: 0.32 },
  occhioS: { u: -1.0, v: -0.6, rx: 0.56, ry: 0.24 },   // sotto gli occhi (occhiaie), un po' più in basso e più grandi (revisione 9)
  occhioD: { u: 1.0, v: -0.6, rx: 0.56, ry: 0.24 },
};

// REVISIONE (30/11): zone centrate su fronte, guance e mento di ciascuno dei 6 avatar (calibrate a vista sui volti 3D)
const FIT = {
  p1: { f: 1.15, cu: 1.35, cv: -0.95, m: -2.08 },
  p2: { f: 1.2, cu: 1.4, cv: -1.0, m: -2.25 },
  p3: { f: 1.15, cu: 1.3, cv: -1.0, m: -2.5 },
  p4: { f: 1.05, cu: 1.35, cv: -0.95, m: -2.35, fry: 0.27 },
  p5: { f: 1.2, cu: 1.05, cv: -0.85, m: -1.86, mry: 0.24 },
  p6: { f: 1.15, cu: 1.35, cv: -0.95, m: -2.38 },
};
export function fittedZones(preset) {
  const F = FIT[preset] || FIT.p1;
  return { ...ZONES,
    fronte: { u: 0, v: F.f, rx: 1.1, ry: F.fry ?? 0.32 },
    guanciaS: { u: -F.cu, v: F.cv, rx: 0.42, ry: 0.36 },
    guanciaD: { u: F.cu, v: F.cv, rx: 0.42, ry: 0.36 },
    mento: { u: 0, v: F.m, rx: 0.55, ry: F.mry ?? 0.3 } };
}

export class FaceFX {
  constructor(avatar) {
    this.avatar = avatar;
    this.Z = fittedZones(avatar.cfg?.preset);
    const info = avatar.faceInfo();
    this.info = info; this.cv = info.cv; this.ctx = this.cv.getContext('2d');
    this.W = this.cv.width; this.H = this.cv.height;
    this.R = info.region; this.off = info.off; this.eye = info.eye;
    this.S = this.W / (this.R.x1 - this.R.x0);                 // pixel per metro
    this.base = document.createElement('canvas'); this.base.width = this.W; this.base.height = this.H;
    this.base.getContext('2d').drawImage(this.cv, 0, 0);       // volto "pulito" di partenza
    this.foam = document.createElement('canvas'); this.foam.width = this.W; this.foam.height = this.H;
    this.fctx = this.foam.getContext('2d');
    this.layers = []; this.grains = []; this.zones = []; this.outcome = null; this.outT = 0;
    this.t = 0; this.dirty = true; this.dash = 0;
    this.baseSpec = { spec: info.mat.spec, shin: info.mat.shin };
    this.ready = this.heightMap();
  }
  // altezza (z) del viso in una griglia, per proiettare correttamente dallo schermo alla texture
  async heightMap() {
    const m = await loadMesh('assets/models/' + this.info.file);
    const N = this.N = 40, R = this.R, hz = new Float32Array(N * N).fill(-1);
    for (let i = 0; i < m.nv; i++) {
      const x = m.pos[i * 3], y = m.pos[i * 3 + 1], z = m.pos[i * 3 + 2];
      if (x < R.x0 || x > R.x1 || y < R.y0 || y > R.y1) continue;
      const gx = Math.min(N - 1, Math.floor((x - R.x0) / (R.x1 - R.x0) * N)), gy = Math.min(N - 1, Math.floor((y - R.y0) / (R.y1 - R.y0) * N));
      if (z > hz[gy * N + gx]) hz[gy * N + gx] = z;
    }
    for (let pass = 0; pass < 4; pass++) for (let k = 0; k < N * N; k++) if (hz[k] < -0.5) {   // buchi: media dei vicini
      const gx = k % N, gy = (k / N) | 0; let s = 0, c = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = (gy + dy) * N + gx + dx; if (gx + dx >= 0 && gx + dx < N && gy + dy >= 0 && gy + dy < N && hz[q] > -0.5) { s += hz[q]; c++; } }
      if (c) hz[k] = s / c;
    }
    this.hz = hz;
  }
  // ---- conversioni ----
  px(x, y) { return [(x - this.R.x0) * this.S, (1 - (y - this.R.y0) / (this.R.y1 - this.R.y0)) * this.H]; }
  zoneModel(z) { const Z = this.Z[z], e = this.eye; return { x: Z.u * e.x, y: e.y + Z.v * e.x, rx: Z.rx * e.x, ry: Z.ry * e.x }; }
  zonePx(z) { const m = this.zoneModel(z), [cx, cy] = this.px(m.x, m.y); return { cx, cy, rx: m.rx * this.S, ry: m.ry * this.S }; }
  inZone(z, x, y, grow = 1) { const m = this.zoneModel(z); return ((x - m.x) / (m.rx * grow)) ** 2 + ((y - m.y) / (m.ry * grow)) ** 2 <= 1; }
  // punto del viso (coordinate del modello) → palcoscenico
  toScreen(x, y, camera, vp = null, zFix = null) {
    const N = this.N, R = this.R;
    let z = 0.05;
    if (zFix != null) z = zFix;
    else if (this.hz) { const gx = Math.max(0, Math.min(N - 1, Math.floor((x - R.x0) / (R.x1 - R.x0) * N))), gy = Math.max(0, Math.min(N - 1, Math.floor((y - R.y0) / (R.y1 - R.y0) * N))); z = this.hz[gy * N + gx]; }
    const p = M4.apply(this.avatar.root.world, [x + this.off[0], y + this.off[1] + (this.avatar.body?.position?.[1] || 0), z + this.off[2]]);   // segue anche il respiro (idle)
    if (!vp) return toStage(p, camera);
    const X = vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12], Y = vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13], W = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
    return { x: (X / W + 1) / 2 * 1920, y: (1 - Y / W) / 2 * 1080 };
  }
  // palcoscenico → punto del viso (ricerca sulla griglia proiettata), null se fuori dal viso
  fromScreen(sx, sy, camera) {
    if (!this.hz) return null;
    const N = this.N, R = this.R; let best = null, bd = Infinity;
    const vp = camera.matrices(1920 / 1080).vp;
    for (let gy = 0; gy < N; gy++) for (let gx = 0; gx < N; gx++) {
      const x = R.x0 + (gx + 0.5) / N * (R.x1 - R.x0), y = R.y0 + (gy + 0.5) / N * (R.y1 - R.y0);
      if (Math.abs(x) > 0.11) continue;
      const p = this.toScreen(x, y, camera, vp), d = (p.x - sx) ** 2 + (p.y - sy) ** 2;
      if (d < bd) { bd = d; best = { x, y, sx: p.x, sy: p.y }; }
    }
    if (!best || bd > 60 * 60) return null;
    // affina: interpolazione locale con i vicini sullo schermo
    const h = (R.x1 - R.x0) / N, a = this.toScreen(best.x + h, best.y, camera, vp), b = this.toScreen(best.x, best.y + h, camera, vp);
    const ax = a.x - best.sx, ay = a.y - best.sy, bx = b.x - best.sx, by = b.y - best.sy, det = ax * by - ay * bx || 1e-6;
    const dx = sx - best.sx, dy = sy - best.sy, s = (dx * by - dy * bx) / det, t = (ax * dy - ay * dx) / det;
    return { x: best.x + s * h, y: best.y + t * h };
  }

  // ---- zone tratteggiate ----
  setZones(ids) { this.zones = ids.map(id => ({ id, prog: 0, done: false, hit: false })); this.dirty = true; }
  // zona degli occhi toccata sullo schermo (il tratteggio disegnato sopra il volto), con un po' di margine
  screenHit(sx, sy) { const e = (this.scrEll || []).find(q => !this.zones.find(z => z.id === q.id)?.done && ((sx - q.c.x) / (q.rx * 1.3 + 10)) ** 2 + ((sy - q.c.y) / (q.ry * 1.5 + 10)) ** 2 <= 1); return e ? this.zoneModel(e.id) : null; }
  // revisione 9: le zone sotto gli occhi cadono su una parte della texture che non segue la proiezione del viso
  // (e restano dietro gli occhiali): il loro tratteggio si disegna anche sullo schermo, sopra il volto
  eyeZones(camera) {
    let pos = null, rad = null;
    // avatar giocabili: le zone si appoggiano sotto le iridi vere (centri salvati dalle palpebre del preset)
    const L = (this.avatar.closedLids || []).filter(l => l.irisC);
    if (L.length === 2) {
      pos = {}; rad = {};
      const ws = L.map(l => { const [cx, cy, cz] = l.irisC, r = l.irisR, w = l.world;
        return { x: cx, c: toStage(M4.apply(w, [cx, cy - r * 1.8, cz]), camera), a: toStage(M4.apply(w, [cx + r * 1.75, cy - r * 1.8, cz]), camera), b: toStage(M4.apply(w, [cx, cy - r * 1.8 + r * 0.7, cz]), camera) }; });
      // lato: occhioS = x negativo nel modello del viso
      // le palpebre del preset stanno su un nodo della testa un po' più largo del volto dipinto: i centri vanno avvicinati (calibrato a vista)
      const mx = (ws[0].c.x + ws[1].c.x) / 2, my = (ws[0].c.y + ws[1].c.y) / 2;
      for (const q of ws) { const id = q.x < 0 ? 'occhioS' : 'occhioD'; pos[id] = { x: mx + (q.c.x - mx) * 0.75, y: my + (q.c.y - my) * 0.75 }; rad[id] = [Math.hypot(q.a.x - q.c.x, q.a.y - q.c.y) * 0.85, Math.hypot(q.b.x - q.c.x, q.b.y - q.c.y)]; }
    }
    if (!pos) {   // altri avatar: proiezione della zona del viso, simmetrica
      const m0 = this.zoneModel('occhioS'), mid = this.toScreen(0, m0.y, camera);
      const meas = ['occhioS', 'occhioD'].map(id => { const m = this.zoneModel(id), c = this.toScreen(m.x, m.y, camera), a = this.toScreen(m.x - Math.sign(m.x) * m.rx, m.y, camera), b = this.toScreen(m.x, m.y + m.ry, camera); return { id, c, r: [Math.hypot(a.x - c.x, a.y - c.y), Math.hypot(b.x - c.x, b.y - c.y)], d: Math.abs(c.x - mid.x) }; });
      const ref = meas[0].d >= meas[1].d ? meas[0] : meas[1], other = ref.id === 'occhioS' ? 'occhioD' : 'occhioS';
      pos = { [ref.id]: ref.c, [other]: { x: 2 * mid.x - ref.c.x, y: ref.c.y } }; rad = { [ref.id]: ref.r, [other]: ref.r };
    }
    return { pos, rad };
  }
  // REVISIONE (30/11): TUTTE le zone tratteggiate si disegnano sullo schermo, sopra il volto: ovali completi,
  // senza riempimento, mai tagliati dai capelli, dalle sopracciglia o dagli occhi. Fronte, guance e mento sono
  // proiettati dal viso 3D (stessa proiezione usata per riconoscere il tocco), gli occhi seguono le iridi.
  screenZones(svg, camera) {
    const list = this.zones.filter(z => !z.done);
    if (!list.length || !this.hz) { if (svg.innerHTML) svg.innerHTML = ''; this.scrEll = []; return; }
    const pulse = 1;   // REVISIONE (30/11 bis): ovali fermi, nessuna animazione
    const eyes = list.some(z => z.id === 'occhioS' || z.id === 'occhioD') ? this.eyeZones(camera) : null;
    const vp = camera.matrices(1920 / 1080).vp;
    this.scrEll = list.map(z => {
      if (eyes && eyes.pos[z.id]) return { id: z.id, c: eyes.pos[z.id], rx: eyes.rad[z.id][0], ry: eyes.rad[z.id][1] };
      const m = this.zoneModel(z.id), zc = this.zAt(m.x, m.y);
      const c = this.toScreen(m.x, m.y, camera, vp, zc), a = this.toScreen(m.x + m.rx, m.y, camera, vp, zc), b = this.toScreen(m.x, m.y + m.ry, camera, vp, zc);
      return { id: z.id, c, rx: Math.hypot(a.x - c.x, a.y - c.y), ry: Math.hypot(b.x - c.x, b.y - c.y) };
    });
    let grid = '';
    if (window.__zoneGrid) for (let v = 2; v >= -3.01; v -= 0.25) { const e = this.eye, y = e.y + v * e.x, l = this.toScreen(-2.2 * e.x, y, camera, vp, 0.1), r = this.toScreen(2.2 * e.x, y, camera, vp, 0.1); grid += `<line x1="${l.x}" y1="${l.y}" x2="${r.x}" y2="${r.y}" stroke="${Number.isInteger(v) ? '#00f' : '#0a0'}" stroke-width="1"/><text x="${r.x + 4}" y="${r.y + 4}" font-size="12" fill="#00f">${v}</text>`; }
    if (window.__zoneGrid) for (let u = -2; u <= 2.01; u += 0.5) { const e = this.eye, a = this.toScreen(u * e.x, e.y + 2 * e.x, camera, vp, 0.1), b = this.toScreen(u * e.x, e.y - 3 * e.x, camera, vp, 0.1); grid += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#f0f" stroke-width="1"/>`; }
    svg.innerHTML = grid + this.scrEll.map(q => {
      const rx = q.rx * pulse, ry = q.ry * pulse;
      return `<ellipse cx="${q.c.x}" cy="${q.c.y}" rx="${rx}" ry="${ry}" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="6"/>` +
        `<ellipse cx="${q.c.x}" cy="${q.c.y}" rx="${rx}" ry="${ry}" fill="none" stroke="#c4c4c4" stroke-width="3.5" stroke-dasharray="11 8"/>`;
    }).join('');
  }
  // profondità del viso in un punto (dalla griglia delle altezze)
  zAt(x, y) {
    const N = this.N, R = this.R;
    const gx = Math.max(0, Math.min(N - 1, Math.floor((x - R.x0) / (R.x1 - R.x0) * N))), gy = Math.max(0, Math.min(N - 1, Math.floor((y - R.y0) / (R.y1 - R.y0) * N)));
    return this.hz[gy * N + gx];
  }
  zoneAt(x, y, grow = 1.15) { return this.zones.find(z => !z.done && this.inZone(z.id, x, y, grow)) || null; }

  // ---- creme che si sciolgono ----
  melt(zoneId, product) { this.layers.push({ zone: zoneId, col: product.tint, sheen: product.sheen ?? 0.5, thick: product.thick ?? 0.7, t: 0 }); this.dirty = true; }

  // ---- schiuma / scrub ----
  dollop(x, y, scrub) {   // deposito iniziale del prodotto
    const [px, py] = this.px(x, y);
    this.bubbles(px, py, scrub ? 14 : 14, scrub ? 0.45 : 0.9, scrub ? 8 : 10);   // all'inizio poca schiuma: cresce strofinando
    if (scrub) this.addGrains(px, py, 10, 12);
    this.dirty = true;
  }
  bubbles(px, py, r, a, n, size = 1) {
    const g = this.fctx;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * 6.283, d = Math.random() * r, bx = px + Math.cos(ang) * d, by = py + Math.sin(ang) * d, br = ((a > 0.6 ? 4 : 3) + Math.random() * (a > 0.6 ? 8 : 6)) * size;
      const gr = g.createRadialGradient(bx - br * 0.3, by - br * 0.3, 0, bx, by, br);
      gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.75, `rgba(250,250,255,${a * 0.85})`); gr.addColorStop(1, `rgba(225,232,240,${a * 0.5})`);
      g.fillStyle = gr; g.beginPath(); g.arc(bx, by, br, 0, 6.283); g.fill();
    }
  }
  addGrains(px, py, r, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = Math.random() * r; this.grains.push({ x: px + Math.cos(a) * d, y: py + Math.sin(a) * d, c: Math.random() < 0.5 ? '#b9837a' : '#d9a7a0', s: 1.6 + Math.random() * 1.4 }); } }
  // strofinamento: più si strofina, più schiuma; restituisce la zona colpita
  rub(x, y, dist, scrub) {
    const z = this.zoneAt(x, y, 1.5);
    if (!z) return null;
    const [px, py] = this.px(x, y);
    if (scrub) this.bubbles(px, py, 12, 0.4, 2);
    else {
      // REVISIONE (30/11 bis): più si strofina, più schiuma — cresce in quantità, ampiezza e dimensione delle bolle
      const k = z.prog, Zp = this.zonePx(z.id);
      this.bubbles(px, py, 14 + 26 * k, 0.9, Math.round(5 + 16 * k), 1 + 0.9 * k);
      const extra = Math.round(1 + 9 * k);   // la schiuma si allarga su tutta la zona tratteggiata
      for (let i = 0; i < extra; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * (0.55 + 0.6 * k); this.bubbles(Zp.cx + Math.cos(a) * Zp.rx * d, Zp.cy + Math.sin(a) * Zp.ry * d, 8 + 14 * k, 0.88, 2, 1 + k); }
    }
    if (scrub) {
      for (const gq of this.grains) { const d = Math.hypot(gq.x - px, gq.y - py); if (d < 18) { const a = Math.random() * 6.283; gq.x += Math.cos(a) * 3; gq.y += Math.sin(a) * 3; } }
      if (Math.random() < 0.3) this.addGrains(px, py, 10, 2);
    }
    z.prog = Math.min(1, z.prog + dist / 520);
    if (z.prog >= 1) z.done = true;
    this.dirty = true;
    return z;
  }
  // risciacquo: il getto (colonna in coordinata x del viso) cancella schiuma e granuli
  rinse(x, width) {
    const px = (x - this.R.x0) * this.S, w = width * this.S, g = this.fctx;
    g.save(); g.globalCompositeOperation = 'destination-out';
    const gr = g.createLinearGradient(px - w, 0, px + w, 0);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(px - w, 0, w * 2, this.H); g.restore();
    this.grains = this.grains.filter(q => Math.abs(q.x - px) > w * 0.6 || Math.random() < 0.6);
    this.dirty = true;
  }
  foamLeft() {   // frazione di schiuma rimasta sul viso
    const s = 64, c = document.createElement('canvas'); c.width = c.height = s;
    const g = c.getContext('2d'); g.drawImage(this.foam, 0, 0, s, s);
    const d = g.getImageData(0, 0, s, s).data; let a = 0; for (let i = 3; i < d.length; i += 4) a += d[i];
    if (this.foamRef === undefined || a > this.foamRef) this.foamRef = Math.max(a, 1);
    return a / this.foamRef;
  }
  startRinse() { this.foamRef = undefined; this.foamLeft(); }
  clearFoam(k = 1) {   // panno: asciuga tutto (k = quanto, 0..1)
    const g = this.fctx; g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = `rgba(0,0,0,${k})`; g.fillRect(0, 0, this.W, this.H); g.restore();
    if (k >= 1) this.grains = []; else this.grains = this.grains.filter(() => Math.random() > k);
    this.dirty = true;
  }

  // ---- reazione della pelle (esiti A–D) ----
  setOutcome(o) { this.outcome = o; this.outT = 0; this.dirty = true;
    const m = this.info.mat;
    if (o === 'oleosa') { m.spec = 0.55; m.shin = 55; } else if (o === 'equilibrata') { m.spec = 0.16; m.shin = 40; } else { m.spec = this.baseSpec.spec; m.shin = this.baseSpec.shin; }
  }
  clearAll() { this.layers = []; this.grains = []; this.zones = []; this.clearFoam(1); this.setOutcome(null); this.render(); }

  update(dt) {
    this.t += dt; this.dash += dt * 18;
    let anim = this.zones.some(z => !z.done) || this.layers.some(l => l.t < 3.2);
    for (const l of this.layers) l.t += dt;
    if (this.outcome && this.outT < 1) { this.outT = Math.min(1, this.outT + dt / 1.6); anim = true; }
    if (anim || this.dirty) this.render();
  }
  render() {
    const g = this.ctx, W = this.W, H = this.H;
    g.clearRect(0, 0, W, H); g.drawImage(this.base, 0, 0);
    const blob = (cx, cy, rx, ry, col, a) => {
      g.save(); g.translate(cx, cy); g.scale(1, ry / rx); g.globalAlpha = a;
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, col); gr.addColorStop(0.65, col); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 6.283); g.fill(); g.restore();
    };
    // reazione della pelle (sotto ai prodotti)
    if (this.outcome) this.drawOutcome(blob, this.outT);
    // creme: la goccia si appoggia, si allarga "sciogliendosi" e lascia la pelle lucida/morbida
    for (const l of this.layers) {
      const Z = this.zonePx(l.zone), t = l.t;
      const spread = Math.min(1, 0.25 + t / 0.9), e = 1 - Math.pow(1 - spread, 3);
      const wob = 1 + 0.06 * Math.sin(t * 9) * Math.max(0, 1 - t);
      // REVISIONE (30/11 bis): i prodotti si assorbono DEL TUTTO (solo scrub e detergente si risciacquano)
      const a = t < 1.1 ? 0.85 * l.thick : Math.max(0, 0.85 * l.thick * (1 - (t - 1.1) / 1.9));
      if (a <= 0 && t > 3) continue;
      blob(Z.cx, Z.cy, Z.rx * e * wob, Z.ry * e / wob, l.col, a);
      if (t < 2.4) blob(Z.cx - Z.rx * 0.25, Z.cy - Z.ry * 0.3, Z.rx * 0.35 * e, Z.ry * 0.22 * e, '#ffffff', l.sheen * Math.max(0.15, 1 - t / 2.4));   // riflesso lucido
      else if (t < 3) blob(Z.cx - Z.rx * 0.2, Z.cy - Z.ry * 0.25, Z.rx * 0.3, Z.ry * 0.18, '#ffffff', 0.12 * l.sheen * (3 - t) / 0.6);
    }
    g.drawImage(this.foam, 0, 0);
    for (const q of this.grains) { g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y, q.s, 0, 6.283); g.fill(); }
    // zone tratteggiate (bianche, animate)
    g.save(); g.setLineDash([9, 7]); g.lineDashOffset = -this.dash; g.lineWidth = 2.6;
    for (const z of this.zones) {
      if (z.done || !window.__texZones) continue;   // revisione 30/11: le zone si disegnano tutte sullo schermo (screenZones)
      const Z = this.zonePx(z.id), pulse = 1 + 0.03 * Math.sin(this.t * 4);
      // revisione 9: tratteggio ben visibile su ogni carnagione (bordo bianco sotto, trattini rosa sopra)
      g.setLineDash([]); g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 5.2; g.beginPath(); g.ellipse(Z.cx, Z.cy, Z.rx * pulse, Z.ry * pulse, 0, 0, 6.283); g.stroke();
      g.setLineDash([9, 7]); g.strokeStyle = 'rgba(226,74,116,0.95)'; g.lineWidth = 3; g.beginPath(); g.ellipse(Z.cx, Z.cy, Z.rx * pulse, Z.ry * pulse, 0, 0, 6.283); g.stroke();
    }
    g.restore();
    this.cv._ver = (this.cv._ver || 0) + 1; this.dirty = false;
  }
  drawOutcome(blob, k) {
    const g = this.ctx, Z = (id) => this.zonePx(id), o = this.outcome;
    // REVISIONE (30/11 bis): reazioni della pelle morbide e sfumate (gradienti gaussiani + sfocatura), niente segni netti
    const rgb = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
    const soft = (cx, cy, rx, ry, col, a) => {
      if (a <= 0 || rx <= 0 || ry <= 0) return;
      g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
      const c = rgb(col), gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
      [[0, 1], [0.25, 0.86], [0.5, 0.52], [0.72, 0.22], [0.88, 0.07], [1, 0]].forEach(([p, v]) => gr.addColorStop(p, `rgba(${c},${(a * v).toFixed(3)})`));
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 6.283); g.fill(); g.restore();
    };
    const blur = Math.max(2, Math.round(this.W / 160));
    g.save(); g.filter = `blur(${blur}px)`;
    if (o === 'irritazione') {   // rossori diffusi (come Fig. 10), sfumati nella pelle
      const red = '#e3786d', deep = '#d4605a';
      const f = Z('fronte'); soft(f.cx - f.rx * 0.3, f.cy - f.ry * 0.05, f.rx * 0.6, f.ry * 0.95, red, 0.58 * k); soft(f.cx + f.rx * 0.35, f.cy + f.ry * 0.1, f.rx * 0.4, f.ry * 0.7, red, 0.36 * k);
      for (const id of ['guanciaS', 'guanciaD']) { const c = Z(id); soft(c.cx, c.cy, c.rx * 1.35, c.ry * 1.15, red, 0.7 * k); soft(c.cx + c.rx * 0.15, c.cy + c.ry * 0.15, c.rx * 0.75, c.ry * 0.7, deep, 0.34 * k); }
      const m = Z('mento'); soft(m.cx, m.cy, m.rx * 1.25, m.ry * 1.3, red, 0.62 * k);
      const n = Z('naso'); soft(n.cx, n.cy + n.ry * 0.75, n.rx * 0.85, n.ry * 0.6, red, 0.38 * k);   // solo la punta del naso
      // piccoli puntini di irritazione, appena accennati e sfumati
      for (let i = 0; i < 18; i++) { const c = Z(i % 2 ? 'guanciaS' : 'guanciaD'), a = i * 2.4, d = 0.15 + (i % 5) / 6; soft(c.cx + Math.cos(a) * c.rx * d, c.cy + Math.sin(a) * c.ry * d, Math.max(3, c.rx * 0.09), Math.max(3, c.rx * 0.09), deep, 0.45 * k); }
    } else if (o === 'secca') {   // pelle spenta e secca
      g.save(); g.globalAlpha = 0.16 * k; g.fillStyle = '#c9b6aa'; g.fillRect(0, 0, this.W, this.H); g.restore();
      for (const id of ['fronte', 'guanciaS', 'guanciaD', 'mento']) { const c = Z(id); soft(c.cx, c.cy, c.rx * 1.2, c.ry * 1.2, '#eadcd2', 0.5 * k); }
      // pellicine: tratti chiari, sottili e sfumati
      g.globalAlpha = 0.4 * k; g.strokeStyle = '#fff6ef'; g.lineWidth = 1.6; g.lineCap = 'round';
      for (const id of ['fronte', 'guanciaS', 'guanciaD', 'mento', 'naso']) { const c = Z(id); for (let i = 0; i < 9; i++) { const a = i * 2.1 + c.cx, x = c.cx + Math.cos(a) * c.rx * 0.7 * ((i % 3 + 1) / 3), y = c.cy + Math.sin(a) * c.ry * 0.7 * ((i % 3 + 1) / 3); g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + 2, y - 1.5); g.stroke(); } }
      g.globalAlpha = 1;
    } else if (o === 'oleosa') {  // lucida: riflessi sulla zona T e sulle guance
      for (const id of ['fronte', 'naso', 'mento', 'guanciaS', 'guanciaD']) { const c = Z(id); soft(c.cx, c.cy, c.rx * 0.95, c.ry * 0.9, '#f3d9b4', 0.35 * k); soft(c.cx - c.rx * 0.2, c.cy - c.ry * 0.25, c.rx * 0.5, c.ry * 0.3, '#ffffff', 0.7 * k); }
    } else if (o === 'equilibrata') {  // luminosa e idratata
      g.save(); g.globalAlpha = 0.12 * k; g.fillStyle = '#fff1e8'; g.fillRect(0, 0, this.W, this.H); g.restore();
      for (const id of ['fronte', 'guanciaS', 'guanciaD', 'naso']) { const c = Z(id); soft(c.cx - c.rx * 0.15, c.cy - c.ry * 0.3, c.rx * 0.55, c.ry * 0.3, '#ffffff', 0.38 * k); }
      for (const id of ['guanciaS', 'guanciaD']) { const c = Z(id); soft(c.cx, c.cy + c.ry * 0.2, c.rx * 0.8, c.ry * 0.7, '#f4a3a0', 0.2 * k); }
    }
    g.restore();
  }
}
