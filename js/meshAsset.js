// Carica i modelli 3D di riferimento (convertiti dagli OBJ in un formato binario compatto)
import { Geometry } from './m3d.js';
const cache = new Map();
export function loadMesh(url) {
  if (!cache.has(url)) cache.set(url, fetch(url.replace(/\.bin$/, '.json')).then(r => r.json()).then(([b64]) => {   // binario in base64 (formato servibile)
    const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return parseMesh(u.buffer);
  }));
  return cache.get(url);
}
export function parseMesh(buf) {
  const h = new Int32Array(buf, 0, 3), nv = h[0], nf = h[1], fl = h[2];
  if (fl & 4) return parseQuant(buf, nv, nf);
  let o = 12;
  const pos = new Float32Array(buf, o, nv * 3); o += nv * 12;
  const nrm = new Float32Array(buf, o, nv * 3); o += nv * 12;
  let uv = null; if (fl & 1) { uv = new Float32Array(buf, o, nv * 2); o += nv * 8; }
  let joints = null, weights = null;
  if (fl & 2) { joints = new Float32Array(new Uint8Array(buf, o, nv * 4)); o += nv * 4; weights = new Float32Array(buf.slice(o, o + nv * 16)); o += nv * 16; }
  const idx = new Uint32Array(buf.slice(o, o + nf * 12));
  return { pos, nrm, uv, idx, nv, nf, joints, weights };
}
export function toGeometry(m) { const g = new Geometry(m.pos, m.nrm, m.uv, m.idx); if (m.joints) { g.joints = m.joints; g.weights = m.weights; } return g; }
export function loadImage(url) {
  return new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; });
}
// formato compatto (avatar giocabili): posizioni int16, normali int8, uv uint16, pesi uint8, indici uint16
function parseQuant(buf, nv, nf) {
  let o = 12; const q = new Float32Array(buf.slice(o, o + 24)); o += 24;
  const al = (n) => (n + 3) & ~3;
  const P = new Int16Array(buf.slice(o, o + nv * 6)); o += al(nv * 6);
  const Nn = new Int8Array(buf, o, nv * 4); o += nv * 4;
  const U = new Uint16Array(buf.slice(o, o + nv * 4)); o += nv * 4;
  const Jb = new Uint8Array(buf, o, nv * 4); o += nv * 4;
  const Wb = new Uint8Array(buf, o, nv * 4); o += nv * 4;
  const I16 = new Uint16Array(buf.slice(o, o + nf * 6));
  const pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), weights = new Float32Array(nv * 4);
  for (let i = 0; i < nv; i++) {
    for (let k = 0; k < 3; k++) { pos[i * 3 + k] = q[k] + (P[i * 3 + k] + 32768) / 65535 * q[3 + k]; nrm[i * 3 + k] = Nn[i * 4 + k] / 127; }
    uv[i * 2] = U[i * 2] / 65535; uv[i * 2 + 1] = U[i * 2 + 1] / 65535;
    let sw = 0; for (let k = 0; k < 4; k++) sw += Wb[i * 4 + k]; for (let k = 0; k < 4; k++) weights[i * 4 + k] = Wb[i * 4 + k] / (sw || 1);
  }
  return { pos, nrm, uv, idx: new Uint32Array(I16), nv, nf, joints: new Float32Array(Jb), weights };
}
