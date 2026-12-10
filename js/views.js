// Viste 3D: anteprima dell'avatar (editor) e stanza esplorabile.
import { Node, Camera, mesh, mat, disc, hexLin } from './m3d.js';
import { Avatar3D } from './avatar3d.js';
import { buildBedroom, ThirdPerson } from './world.js';
import { M4 } from './m3d.js';
import { canvas } from './engine.js';
import { footstep } from './audio.js';

const FRAMES = { face: { y: 1.5, dist: 1.3, ty: 1.5 }, body: { y: 0.98, dist: 4.1, ty: 0.86 } };

export class EditorView {
  constructor(cfg) {
    this.root = new Node();
    this.clear = [1, 1, 1, 1];
    this.avatar = new Avatar3D(cfg);
    this.root.add(this.avatar.root);
    this.root.add(mesh(disc(0.6, 48), mat('#f3ecea'), false));
    this.camera = new Camera(30);
    this.camera.shiftX = -0.5;            // soggetto al centro della metà destra
    this.shadowBox = { center: [0, 0.9, 0], size: 1.2 };
    const fy = this.avatar.faceY(), P = cfg.preset;   // avatar giocabili: inquadrature sul loro volto e su tutta la figura
    this.frames = P ? { face: { y: fy + 0.02, dist: 1.25, ty: fy + 0.02 }, body: { y: 0.9, dist: 4.3, ty: 0.85 } } : FRAMES;
    this.f = { ...this.frames.face }; this.goal = this.frames.face;
    this.rotY = 0; this.rotGoal = 0;
    let id = null, lx = 0;
    // trascina sulla metà destra (anteprima) per girare il personaggio a 360°
    this._down = (e) => {
      if (e.target.closest && e.target.closest('.ed-panel, .done, button')) return;
      const r = canvas.getBoundingClientRect();
      if (e.clientX < r.left + r.width * 0.5) return;
      id = e.pointerId; lx = e.clientX;
    };
    this._move = (e) => { if (e.pointerId !== id) return; this.rotGoal += (e.clientX - lx) * 0.014; lx = e.clientX; };
    this._up = (e) => { if (e.pointerId === id) id = null; };
  }
  setFocus(which) { this.goal = this.frames[which === 'body' ? 'body' : 'face']; }
  setConfig(cfg) { this.avatar.set(cfg); }
  enter() { addEventListener('pointerdown', this._down); addEventListener('pointermove', this._move); addEventListener('pointerup', this._up); addEventListener('pointercancel', this._up); }
  leave() { removeEventListener('pointerdown', this._down); removeEventListener('pointermove', this._move); removeEventListener('pointerup', this._up); removeEventListener('pointercancel', this._up); }
  update(dt) {
    const k = Math.min(1, dt * 6), f = this.f, g = this.goal;
    for (const key of ['y', 'dist', 'ty']) f[key] += (g[key] - f[key]) * k;
    this.rotY += (this.rotGoal - this.rotY) * Math.min(1, dt * 10);
    this.avatar.root.rotation = [0, this.rotY, 0];
    this.avatar.walk = 0; this.avatar.update(dt);
    this.camera.position = [0, f.y + 0.06, f.dist]; this.camera.target = [0, f.ty, 0];
  }
}

export class RoomView {
  constructor(cfg, build = buildBedroom) {
    this.level = build();
    this.root = this.level.root;
    this.avatar = new Avatar3D(cfg);
    this.root.add(this.avatar.root);
    this.camera = new Camera(52);
    this.shadowBox = this.level.shadowBox;
    this.clear = [...hexLin('#faedea').map(v => Math.pow(v, 1 / 2.2)), 1];
    this.player = new ThirdPerson(this.camera, this.avatar, this.level);
    this.controls = null; this.paused = true; this.onTick = null;
  }
  update(dt) {
    if (this.shot) {   // inquadratura fissa (minigiochi): la protagonista resta ferma, la telecamera va dove serve
      const s = this.shot, k = s.snap ? 1 : Math.min(1, dt * 4);
      s.snap = false;
      this.camera.position = this.camera.position.map((v, i) => v + (s.pos[i] - v) * k);
      this.camera.target = this.camTarget = (this.camTarget || s.target).map((v, i) => v + (s.target[i] - v) * k);
      this.camera.fov = s.fov ?? this.camera.fov;
      if (!this.avatar.scripted) this.avatar.walk = 0;   // scripted: camminata guidata dalla scena (es. verso la cassa)
      this.avatar.update(dt);
      this.steps();
      this.extraTick?.(dt);
      this.onTick?.(dt);
      return;
    }
    const inp = (!this.paused && this.controls) ? this.controls.read() : { move: { x: 0, y: 0 }, look: { x: 0, y: 0 } };
    this.player.update(dt, inp.move, inp.look);
    this.steps();
    this.extraTick?.(dt);   // personaggi secondari e oggetti animati della scena
    this.onTick?.(dt);
  }
  // rumore dei passi: uno a ogni appoggio del piede nel ciclo della camminata
  steps() {
    const a = this.avatar, n = Math.floor(a.phase / Math.PI);
    if (n !== this._stepN && a.walk > 0.25 && a.root.visible && !a.sit) footstep(0.6 + 0.4 * a.walk);
    this._stepN = n;
  }
  // posiziona la protagonista (radice) e ne restituisce la matrice
  place(pos, yaw) {
    this.player.pos = pos.slice(); this.player.facing = yaw;
    this.avatar.root.position = pos.slice(); this.avatar.root.rotation = [0, yaw, 0];
  }
  // primo piano frontale del volto della protagonista: dist dal viso, altezza del centro dell'inquadratura
  faceShot({ dist = 0.95, y = null, fov = 26, snap = false, dx = 0 } = {}) {
    const a = this.avatar, p = a.root.position, yaw = a.root.rotation[1];
    const fy = y ?? a.faceY();
    const f = [Math.sin(yaw), 0, Math.cos(yaw)], r = [Math.cos(yaw), 0, -Math.sin(yaw)];
    const tgt = [p[0] + r[0] * dx, fy, p[2] + r[2] * dx];
    this.shot = { pos: [tgt[0] + f[0] * dist, fy + 0.02, tgt[2] + f[2] * dist], target: tgt, fov, snap };
    if (snap) { this.camTarget = tgt; this.camera.position = this.shot.pos.slice(); }
    a.still = true;
  }
  endShot() {
    this.shot = null; this.camTarget = null; this.camera.fov = 52;
    this.avatar.still = false; this.avatar.headAnim = null;
    this.player.snapCamera();
  }
}
