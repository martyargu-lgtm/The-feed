// Strumenti per gli oggetti 3D delle interfacce dedicate (scelta del personaggio, scelta dei prodotti, minigiochi):
// - Stage3D: un livello 3D trasparente sopra l'interfaccia, in cui 1 unità = 100 px del palcoscenico (z = 0)
// - funzioni per posizionare oggetti 3D della stanza "sotto il dito" (davanti alla telecamera)
import { Renderer, Camera, Node, norm, cross, sub, LOW_MEM } from './m3d.js';
import { STAGE_W, STAGE_H, stageScale, onResize } from './stage.js';

export class Stage3D {
  constructor(parent, { className = 'stage3d', fov = 30 } = {}) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = className;
    parent.appendChild(this.canvas);
    this.r = new Renderer(this.canvas, { alpha: true, shadowSize: 512 });
    this.r.shadows = false;
    this.root = new Node();
    this.cam = new Camera(fov, 1, 100);
    const d = (STAGE_H / 200) / Math.tan(fov * Math.PI / 360);   // distanza per avere 100 px per unità
    this.cam.position = [0, 0, d]; this.cam.target = [0, 0, 0];
    this.resize = () => this.r.setSize(STAGE_W, STAGE_H, Math.max(0.5, Math.min(LOW_MEM ? 0.8 : 1.5, (window.devicePixelRatio || 1) * stageScale())));
    this.resize(); onResize(this.resize);
    this.ticks = new Set(); this.alive = true;
    let last = performance.now();
    let seen = false;
    const loop = (now) => {
      if (!this.alive) return;
      if (this.canvas.isConnected) seen = true; else if (seen) { this.dispose(); return; }   // livello tolto dallo schermo (es. ui().innerHTML = ''): si libera da solo
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      this.ticks.forEach(f => f(dt));
      this.r.render(this.root, this.cam);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  // coordinate del palcoscenico (px) → mondo del livello 3D
  at(x, y) { return [(x - STAGE_W / 2) / 100, (STAGE_H / 2 - y) / 100, 0]; }
  dispose() { this.alive = false; this.r.dispose(); this.canvas.remove(); }
}

// ---- oggetti della stanza davanti alla telecamera ----
export function camBasis(cam) {
  const f = norm(sub(cam.target, cam.position)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f);
  return { f, r, u };
}
// punto del mondo sotto un punto del palcoscenico, alla distanza dist lungo lo sguardo
export function screenPoint(cam, sx, sy, dist) {
  const { f, r, u } = camBasis(cam), t = Math.tan(cam.fov * Math.PI / 360), a = STAGE_W / STAGE_H;
  const x = (sx / STAGE_W * 2 - 1) * t * a, y = (1 - sy / STAGE_H * 2) * t;
  return [0, 1, 2].map(i => cam.position[i] + (f[i] + r[i] * x + u[i] * y) * dist);
}
// matrice: oggetto orientato verso la telecamera, inclinato di tilt (radianti) nel piano dello schermo, scala s
export function facingMatrix(cam, pos, tilt = 0, s = 1, yaw = 0) {
  const { f, r, u } = camBasis(cam), c = Math.cos(tilt), n = Math.sin(tilt);
  let X = [0, 1, 2].map(i => r[i] * c + u[i] * n), Y = [0, 1, 2].map(i => -r[i] * n + u[i] * c), Z = f.map(v => -v);
  if (yaw) { const cy = Math.cos(yaw), sy = Math.sin(yaw); const X2 = [0, 1, 2].map(i => X[i] * cy - Z[i] * sy), Z2 = [0, 1, 2].map(i => X[i] * sy + Z[i] * cy); X = X2; Z = Z2; }
  const m = new Float32Array(16);
  for (let i = 0; i < 3; i++) { m[i] = X[i] * s; m[4 + i] = Y[i] * s; m[8 + i] = Z[i] * s; m[12 + i] = pos[i]; }
  m[15] = 1; return m;
}
