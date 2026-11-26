// Ritratto 3D a mezzo busto di un personaggio, in un canvas proprio (icona della chat, polaroid).
import { Renderer, Camera, Node } from './m3d.js';
import { Avatar3D } from './avatar3d.js';

export class Bust {
  constructor(canvas, cfg, { w = 400, h = 400, live = true, dist = 1.15, y = 1.42, fov = 24, bg = null } = {}) {
    this.canvas = canvas; canvas.width = w; canvas.height = h;
    this.r = new Renderer(canvas, { alpha: !bg, clear: bg || '#ffffff', shadowSize: 512 });
    this.r.shadows = false;
    this.r.setSize(w, h, 1);
    this.root = new Node(); this.avatar = new Avatar3D(cfg); this.root.add(this.avatar.root);
    this.avatar.root.rotation = [0, -0.12, 0];
    this.cam = new Camera(fov); this.cam.position = [-0.05, y + 0.04, dist]; this.cam.target = [0, y, 0];
    this.alive = true;
    this.ready = this.avatar.ready.then(() => { this.draw(0); });
    if (live) {
      let last = performance.now();
      let seen = false;
      const loop = (now) => { if (!this.alive) return; if (canvas.isConnected) seen = true; else if (seen) { this.dispose(); return; } this.draw(Math.min(0.05, (now - last) / 1000)); last = now; requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
  }
  draw(dt) { this.avatar.update(dt); this.r.render(this.root, this.cam); }
  dispose() { this.alive = false; this.r.dispose(); }
}

// immagine statica del busto (per le icone): renderizza una volta e libera il contesto WebGL
export async function bustImage(cfg, size = 256, opts = {}) {
  const cv = document.createElement('canvas');
  const b = new Bust(cv, cfg, { w: size, h: size, live: false, ...opts });
  await b.ready; b.draw(0);
  const url = cv.toDataURL('image/png');
  b.dispose();
  return url;
}

// Polaroid "Nuova conoscenza!": SELFIE della protagonista insieme al personaggio appena conosciuto (revisione).
// Due modelli 3D affiancati, leggermente girati l'uno verso l'altro; inquadratura dall'alto come un selfie a braccio teso.
export class SelfieBust {
  constructor(canvas, meCfg, friendCfg, { w = 460, h = 460, bg = '#f6dfe1', live = true } = {}) {
    this.canvas = canvas; canvas.width = w; canvas.height = h;
    this.r = new Renderer(canvas, { alpha: !bg, clear: bg || '#ffffff', shadowSize: 512 });
    this.r.shadows = false; this.r.setSize(w, h, 1);
    this.root = new Node();
    this.me = new Avatar3D(meCfg); this.friend = new Avatar3D(friendCfg);
    this.root.add(this.me.root, this.friend.root);
    this.me.root.position = [-0.17, 0, 0.02]; this.me.root.rotation = [0, 0.2, 0];
    this.friend.root.position = [0.17, 0, -0.02]; this.friend.root.rotation = [0, -0.2, 0];
    this.cam = new Camera(30);
    this.alive = true;
    this.ready = Promise.all([this.me.ready, this.friend.ready]).then(() => {
      // le teste alla stessa altezza nell'inquadratura: il viso più alto si abbassa un poco (sotto la cornice non si vede)
      const fm = this.me.faceY(), ff = this.friend.faceY(), y = (fm + ff) / 2;
      this.me.root.position[1] = (y - fm) * 0.6; this.friend.root.position[1] = (y - ff) * 0.6;
      this.cam.position = [-0.06, y + 0.12, 0.98]; this.cam.target = [0, y - 0.05, 0];
      this.draw(0);
    });
    if (live) {
      let last = performance.now();
      let seen = false;
      const loop = (now) => { if (!this.alive) return; if (canvas.isConnected) seen = true; else if (seen) { this.dispose(); return; } this.draw(Math.min(0.05, (now - last) / 1000)); last = now; requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
  }
  draw(dt) { this.me.update(dt); this.friend.update(dt); this.r.render(this.root, this.cam); }
  dispose() { this.alive = false; this.r.dispose(); }
}
