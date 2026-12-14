// SCENA 3 – SPORT
// Soggiorno (Fig. 1) · Giulia: "Se vuoi essere la versione migliore di te…" · scelta: pilates / corsa / rimandare
// A – Pilates (Fig. 2): raggiungere il tappetino → 3 pose da ricreare con i manipolatori (spalle, gomiti, bacino, ginocchia, caviglie),
//     la figura compare sulla TV, foto frontale automatica con flash, % di accuratezza (3 pose; alla fine si vede solo l'ultima foto, like sulla media)
//     → Giulia commenta in base alla % → galleria → PUBBLICA / NON PUBBLICARE → like (250 × accuratezza) e Approvazione online
// B – Corsa (Fig. 3–4): Giulia sminuisce → parco, 3 vite a forma di stella, ritmo (joystick sinistro), direzione (destro), SALTA,
//     fatica dopo 4 s di scatto massimo → mezzo busto sudato → panchina (se arriva) o Alberto entra da destra (se perde le vite)
//     → nome libero → "Piacere, …! Io sono Alberto." → cuori → polaroid "Nuova conoscenza!" → Rapporti reali +2
// C – Rimandare: Giulia "Tutte le altre stanno lavorando su sé stesse. Tu invece?"
// Fine per tutti: fade to white → Scena 4 (Pranzo).
import { state, save, g, changeVar, setFlag, approvalPts } from '../state.js';
import { el, wait as rawWait, fadeToWhite, STAGE_W, STAGE_H, CHEVRON_R, CHEVRON_L } from '../stage.js';
import { setView, toStage, renderer } from '../engine.js';
import { RoomView } from '../views.js';
import { Avatar3D, homeLook } from '../avatar3d.js';
import { Node, Camera, mesh, mat, sphere, norm, sub, hexLin } from '../m3d.js';
import { Stage3D, screenPoint } from '../overlay3d.js';
import { postComments, levelOf } from '../postComments.js';
import { GiuliaTalk } from '../dialogue.js';
import { Bust } from '../bust.js';
import { buildLivingRoom, LIVING, buildPark, PARK, benchModel, logModel, branchModel, rootsModel, curbModel, puddleModel, starGeo } from '../scene3world.js';
import { heartGeo } from '../homeBreakfast.js';
import { ICON_JUMP } from '../input.js';
import { PRESETS } from '../presets.js';
import { WorldTalk, slide, faceTo, polaroid } from './scene2.js';
import { fittedZones } from '../faceFX.js';
import { runstep } from '../audio.js';

const ui = () => document.getElementById('ui');
const glEl = () => document.getElementById('gl');
const stageEl = () => document.getElementById('stage');
let alive = { on: true };
const cleanups = new Set();   // livelli 3D da chiudere se si torna alla schermata iniziale
export function abortScene3() { alive.on = false; cleanups.forEach(f => { try { f(); } catch (e) {} }); cleanups.clear(); }
const wait = (ms) => { const a = alive; return new Promise(r => rawWait(ms).then(() => a.on && r())); };
const frames = (n = 2) => new Promise(r => { const f = () => (--n <= 0 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });
function stagePt(e) { const r = stageEl().getBoundingClientRect(), s = r.width / STAGE_W; return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const clearOf = (hex) => [...hexLin(hex).map(v => Math.pow(v, 1 / 2.2)), 1];
const nick = () => g('girl', 'boy', 'bestie');

// Alberto: nuova conoscenza della corsa
export const ALBERTO = { model: 'alberto', base: 'F' };   // modello 3D dell'utente (assets/models/alberto_rig + alberto_tex)
const ALBERTO_WHO = { name: 'ALBERTO', color: '#6f9fd8' };
export const RAPPORTI_ALBERTO = 25;
const me = () => ({ name: (state.name || 'TU').toUpperCase(), color: 'var(--pink)' });
const BACKDROP = { pos: [0.3, 1.55, 2.5], target: [0.3, 1.2, -2.5], fov: 50 };   // soggiorno dietro a Giulia (sfocato)

export async function runScene3({ hud, controls, bindRoom, onDone }) {
  alive = { on: true };
  state.checkpoint = 'scene3'; save();
  hud.show(true); controls.show(false); controls.setLabels(); ui().innerHTML = '';
  const dbg = (location.hash.match(/#s3:(\w+)/) || [])[1];   // prove: #s3:pilates, #s3:galleria, #s3:corsa, #s3:panchina, #s3:ko, #s3:rimanda
  const room = new RoomView(homeLook(state.avatar), buildLivingRoom);
  bindRoom?.(room); room.controls = controls; room.paused = true;
  room.clear = clearOf(room.level.clear);
  setView(room);
  const anims = new Set();
  room.extraTick = (dt) => anims.forEach(f => f(dt));
  const ctx = { room, hud, controls, anims, bindRoom, dbg };
  if (location.search.includes('lowres') || dbg) window.__s3 = ctx;   // solo per le prove automatiche

  let choice = { pilates: 'pilates', galleria: 'pilates', corsa: 'corsa', panchina: 'corsa', ko: 'corsa', rimanda: 'rimanda' }[dbg] || null;
  let talk = null;
  if (!choice || choice === 'rimanda') {
    talk = await giulia(room, "Se vuoi essere la versione migliore di te, l'attività fisica non è un'opzione.");
    talk.remove(); talk = null;
    if (!choice) choice = await pick('Scegli una di queste opzioni', [
      { id: 'pilates', label: 'Fare pilates' }, { id: 'corsa', label: 'Andare a correre' }, { id: 'rimanda', label: 'Rimandare la sessione di sport per oggi' }]);
  }
  setFlag('scena3.scelta', choice);
  if (choice === 'pilates') await pilates(ctx);
  else if (choice === 'corsa') {
    if (!dbg) { const t = await giulia(room, "Non era in programma... ma immagino che una corsa all'aria aperta possa essere utile.", false); await fadeToWhite(() => t.remove()); }
    await corsa(ctx);
  } else {
    const t = await giulia(room, `${g('Tutte le altre stanno', 'Tutti gli altri stanno', 'Tutte le altre persone stanno')} lavorando su sé stesse. Tu invece?`, false);
    await fadeToWhite(() => t.remove());
  }
  if (!alive.on) return;
  // ---------- FINE – per tutti: fade to white verso la Scena 4 (Pranzo) ----------
  await fadeToWhite(() => {
    ui().innerHTML = ''; glEl().classList.remove('blur'); controls.show(false); controls.setLabels();
    state.checkpoint = 'scene4'; save(); onDone?.();
  });
}

// Giulia a mezzo busto sul soggiorno sfocato (la protagonista non si vede)
async function giulia(room, text, fresh = true) {
  if (fresh || !glEl().classList.contains('blur')) {
    glEl().classList.add('blur'); room.avatar.root.visible = false;
    room.shot = { ...BACKDROP, snap: true };
  }
  const talk = new GiuliaTalk(ui());
  await talk.enter();
  await talk.say(text, 1);
  return talk;
}

// scelta tra più opzioni (testo semplice + pulsanti)
function pick(title, opts) {
  const p = el(`<div class="s3-pick"><div class="card pop"><h2>${title}</h2><div class="opts">${opts.map(o => `<button class="opt" data-id="${o.id}">${o.label}</button>`).join('')}</div></div></div>`);
  ui().appendChild(p);
  return new Promise(r => p.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => { b.classList.add('sel'); setTimeout(() => { p.remove(); r(b.dataset.id); }, 260); }, { once: true })));
}

// in esplorazione: raggiungere un punto e premere Interagisci
function explore(room, controls, { objective, label, pos, r = 1.0 }) {
  return new Promise((done) => {
    const u = ui(); u.innerHTML = '';
    const prompt = el('<div class="prompt hidden"></div>');
    u.appendChild(el(`<div class="objective pop">${objective}</div>`)); u.appendChild(prompt);
    room.level.interactables = [{ id: 'goal', label, pos, r }];
    room.onTick = () => {
      const it = room.player.near; controls.setAct(!!it);
      if (it) { const p = toStage(it.pos, room.camera); prompt.textContent = it.label; prompt.style.left = p.x + 'px'; prompt.style.top = p.y + 'px'; prompt.classList.toggle('hidden', p.behind); }
      else prompt.classList.add('hidden');
    };
    controls.onAct = () => {
      if (!room.player.near) return;
      controls.onAct = null; room.onTick = null; controls.setAct(false); room.level.interactables = [];
      done();
    };
  });
}

// ===================================================================================
// A – PILATES
// ===================================================================================
// pose da ricreare, dal punto di vista della protagonista (vista da dietro): arms/legs[0] = lato destro, che sullo schermo è a destra.
// La figura sulla TV (rivolta verso di noi) mostra la posa a specchio, come un video di allenamento.
export const PILATES_POSES = [
  { name: 'Braccio in alto', arms: [{ sz: -2.5 }, {}], legs: [{}, {}] },                                         // Fig. 2
  { name: 'Braccia aperte e gamba laterale', arms: [{ sz: -1.57 }, { sz: 1.57 }], legs: [{}, { hz: 0.55 }] },
  { name: 'Inclinazione laterale', lean: -0.32, arms: [{ sz: 0.2 }, { sz: 3.0, ez: 0.6 }], legs: [{}, {}] },
  { name: 'Albero', arms: [{ sz: -2.95 }, { sz: 2.95 }], legs: [{ hz: -0.8, kz: 2.0 }, {}] },
  { name: 'Stella', arms: [{ sz: -2.3 }, { sz: 2.3 }], legs: [{ hz: -0.35 }, { hz: 0.35 }] },
];
const REST = () => ({ lean: 0, arms: [{ sz: 0, ez: 0 }, { sz: 0, ez: 0 }], legs: [{ hz: 0, kz: 0 }, { hz: 0, kz: 0 }] });
const full = (P) => { const R = REST(); R.lean = P.lean || 0; [0, 1].forEach(i => { Object.assign(R.arms[i], P.arms?.[i] || {}); Object.assign(R.legs[i], P.legs?.[i] || {}); }); return R; };
const neg = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, -v]));
const mirror = (P) => ({ lean: -(P.lean || 0), arms: [neg(P.arms[1]), neg(P.arms[0])], legs: [neg(P.legs[1]), neg(P.legs[0])] });
const mixPose = (A, B, t) => ({ lean: lerp(A.lean, B.lean, t), arms: [0, 1].map(i => ({ sz: lerp(A.arms[i].sz, B.arms[i].sz, t), ez: lerp(A.arms[i].ez, B.arms[i].ez, t) })), legs: [0, 1].map(i => ({ hz: lerp(A.legs[i].hz, B.legs[i].hz, t), kz: lerp(A.legs[i].kz, B.legs[i].kz, t) })) });
// limiti dei movimenti (lato destro x < 0: verso l'esterno = angolo negativo)
const LIM = { sz: [[-3.05, 0.5], [-0.5, 3.05]], ez: [[-2.4, 2.4], [-2.4, 2.4]], hz: [[-1.1, 0.3], [-0.3, 1.1]], kz: [[-0.3, 2.4], [-2.4, 0.3]], lean: [-0.45, 0.45] };
// accuratezza: distanza media dei giunti (gomiti, polsi, ginocchia, caviglie, collo) nel piano frontale
const ACC_KEYS = ['el0', 'el1', 'wr0', 'wr1', 'kn0', 'kn1', 'an0', 'an1', 'neck'];
export function poseAccuracy(av, target) {
  const a = av.jointsFor(av.manual), b = av.jointsFor(target);
  let d = 0; for (const k of ACC_KEYS) d += Math.hypot(a[k][0] - b[k][0], a[k][1] - b[k][1]);
  return clamp(1 - (d / ACC_KEYS.length) / 0.3, 0, 1);
}

const BACK_SHOT = (P) => ({ pos: [P[0] - 0.05, 1.32, P[2] + 3.3], target: [P[0] + 0.28, 1.0, P[2] - 1.0], fov: 42 });   // da dietro, la TV in alto a destra (Fig. 2)

const TVS = 0.47;   // la figura sulla TV
async function pilates(ctx) {
  const { room, controls, anims, hud, dbg } = ctx;
  const MAT = [LIVING.mat[0], 0, LIVING.mat[2]];
  // ---------- la protagonista raggiunge il tappetino ----------
  if (dbg !== 'pilates' && dbg !== 'galleria') {
    await fadeToWhite(() => {
      ui().innerHTML = ''; glEl().classList.remove('blur'); room.avatar.root.visible = true;
      room.shot = null; room.endShot(); room.place(room.level.spawn, room.level.spawnYaw);
      room.player.yaw = room.level.spawnYaw + Math.PI; room.player.pitch = 0.3; room.player.snapCamera();
    });
    controls.show(true); room.paused = false;
    await explore(room, controls, { objective: 'Raggiungi il tappetino', label: 'Inizia il pilates', pos: [MAT[0], 0.9, MAT[2]], r: 1.05 });
  }
  // ---------- inquadratura da dietro (Fig. 2): la protagonista sul tappetino, la TV in alto a destra ----------
  const av = room.avatar;
  // sulla TV: una sagoma rosa piatta (corpo senza vestiti né dettagli, tutto dello stesso rosa)
  const tvFig = new Avatar3D({ base: state.avatar.base, skin: 1, skinShade: 0.5, eyes: 0, eyesShade: 0.5, hairStyle: null, hairColor: 0, top: null, bottom: null, dress: null, shoes: null, bag: null, glasses: null }, { faceRes: 256 });
  const pink = mat('#ef85a0', { unlit: true, double: true }), toPink = (n) => { if (n.mesh && n.mesh.mat !== pink) { n.mesh.mat = pink; n.mesh.castShadow = false; } n.children.forEach(toPink); };
  await fadeToWhite(() => {
    controls.show(false); room.paused = true; ui().innerHTML = ''; glEl().classList.remove('blur');
    av.root.visible = true; room.place(MAT, Math.PI); av.still = true; av.walk = 0; av.manual = REST();
    room.shot = { ...BACK_SHOT(MAT), snap: true };
    tvFig.still = true; tvFig.manual = REST(); tvFig.root.visible = false; tvFig.root.scale = [0, 0, 0];
    tvFig.root.position = [LIVING.tv[0], LIVING.tv[1] - LIVING.tvH / 2 + 0.05, LIVING.tv[2] + 0.08];
    room.level.root.add(tvFig.root);
  });
  anims.add((dt) => { tvFig.update(dt); toPink(tvFig.root); });   // le parti del corpo arrivano un po' alla volta: tutte rosa
  const photos = new Photos();
  const results = [];
  const N0 = 3;   // tre pose (niente domanda finale né pose aggiuntive)
  if (dbg === 'galleria') { for (let i = 0; i < 3; i++) { av.manual = full(PILATES_POSES[i]); await frames(2); const r = await shootPose(ctx, photos, 0.6 + i * 0.1, true); results.push(r); } av.manual = REST(); }
  else for (let i = 0; i < N0; i++) results.push(await doPose(ctx, photos, tvFig, i, N0));
  const avg = results.reduce((a, r) => a + r.acc, 0) / results.length, pct = Math.round(avg * 100);
  setFlag('scena3.pilates', { pose: results.length, accuratezze: results.map(r => Math.round(r.acc * 100)), media: pct });
  // ---------- Giulia commenta in base alla percentuale ----------
  photos.hide();
  let talk;
  await fadeToWhite(() => { ui().innerHTML = ''; glEl().classList.add('blur'); talk = new GiuliaTalk(ui()); });
  await talk.enter();
  await talk.say(pct >= 80 ? 'Prestazione eccellente, continua così.' : "Potevi impegnarti un po' di più, ma il risultato non è male.", 1);
  await fadeToWhite(() => { talk.remove(); glEl().classList.remove('blur'); av.manual = REST(); });
  // ---------- galleria e pubblicazione ----------
  const pub = await galleryAndPublish(ctx, photos, avg);
  setFlag('scena3.post', { pubblicato: pub, like: pub ? Math.round(250 * avg) : 0, accuratezza: pct });
}

// una posa: la figura compare sulla TV, la giocatrice muove i manipolatori, CONFERMA → foto con flash e accuratezza
async function doPose(ctx, photos, tvFig, i, total) {
  const { room, anims } = ctx, av = room.avatar, target = full(PILATES_POSES[i]);
  // la figura compare sulla TV (a specchio)
  tvFig.manual = mirror(target); tvFig.root.visible = true;
  let t = 0; const pop = (dt) => { t = Math.min(1, t + dt * 3); const s = TVS * (1 + 0.15 * Math.sin(t * Math.PI)) * ease(t); tvFig.root.scale = [s, s, s * 0.05]; if (t >= 1) anims.delete(pop); };
  anims.add(pop);
  const u = ui();
  const top = el(`<div class="objective pop">Ricrea la posa mostrata sulla TV</div>`);
  const count = el(`<div class="s3-count">POSA ${i + 1}/${total}</div>`);
  const ok = el('<button class="btn s3-ok pop">CONFERMA</button>');
  u.appendChild(top); u.appendChild(count); u.appendChild(ok); photos.show();
  const handles = new Handles(room);
  if (i === 0) handles.hint();
  if (window.__autoPose) av.manual = full(window.__autoPose === 'perfect' ? PILATES_POSES[i] : window.__autoPose);
  await new Promise(r => ok.addEventListener('click', r, { once: true }));
  handles.remove(); top.remove(); count.remove(); ok.remove();
  const res = await shootPose(ctx, photos, null, false, target);
  // la figura sparisce, la protagonista torna in piedi
  const from = JSON.parse(JSON.stringify(av.manual));
  let k = 0; await new Promise(r => { const f = (dt) => { k = Math.min(1, k + dt * 2.2); av.manual = mixPose(from, REST(), ease(k)); const s = TVS * (1 - ease(k)); tvFig.root.scale = [s, s, s * 0.05]; if (k >= 1) { anims.delete(f); tvFig.root.visible = false; r(); } }; anims.add(f); });
  return res;
}

// foto frontale automatica (flash come uno smartphone) e percentuale di accuratezza
async function shootPose(ctx, photos, forcedAcc = null, quiet = false, target = null) {
  const { room } = ctx, av = room.avatar;
  const acc = forcedAcc ?? poseAccuracy(av, target);
  const url = await snapPhoto(room);
  photos.add(url);
  if (!quiet) {
    const pct = Math.round(acc * 100), box = el(`<div class="s3-acc"><b>0%</b><span>accuratezza</span></div>`);
    ui().appendChild(box);
    const num = box.querySelector('b');
    for (let k = 0; k <= 24; k++) { num.textContent = Math.round(pct * k / 24) + '%'; await wait(28); }
    await wait(1300);
    box.classList.add('out'); await wait(300); box.remove();
  }
  return { acc, url };
}
async function snapPhoto(room) {
  const fl = el('<div class="flash-white"></div>'); stageEl().appendChild(fl); setTimeout(() => fl.remove(), 900);
  await rawWait(70);
  const prev = room.shot, P = room.avatar.root.position;
  room.shot = { pos: [P[0], 1.12, P[2] - 2.25], target: [P[0], 1.08, P[2]], fov: 50, snap: true }; room.camTarget = null;
  // solo per la foto: niente ombre (né portate né sul personaggio) e luce piatta e diffusa
  const L = renderer.lights, keep = { sky: L.sky, ground: L.ground, keyCol: L.keyCol, fillCol: L.fillCol, wrap: L.wrap }, shadowsOn = renderer.shadows;
  renderer.shadows = false;
  Object.assign(L, { sky: L.sky.map(v => v * 1.45), ground: L.ground.map(v => v * 1.7), keyCol: L.keyCol.map(v => v * 0.45), fillCol: [0.06, 0.06, 0.06], wrap: 1 });
  await frames(3);
  const gl = glEl(), k = gl.width / STAGE_W, H = 1000, W = 780, cv = document.createElement('canvas');
  cv.width = Math.round(W * k * 0.75); cv.height = Math.round(H * k * 0.75);
  cv.getContext('2d').drawImage(gl, (STAGE_W - W) / 2 * k, (STAGE_H - H) / 2 * k, W * k, H * k, 0, 0, cv.width, cv.height);
  const url = cv.toDataURL('image/jpeg', 0.82);
  Object.assign(L, keep); renderer.shadows = shadowsOn;
  room.shot = { ...prev, snap: true }; room.camTarget = null;
  return url;
}

// ---------- manipolatori articolari (Fig. 2): cerchi grigi con le frecce sulle articolazioni ----------
const ARROWS = '<svg viewBox="0 0 40 40" fill="none" stroke="#3a3433" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6v28M6 20h28M20 6l-4 4M20 6l4 4M20 34l-4-4M20 34l4-4M6 20l4-4M6 20l4 4M34 20l-4-4M34 20l-4 4"/></svg>';
class Handles {
  constructor(room) {
    this.room = room; this.av = room.avatar;
    this.layer = el('<div class="s3-handles"></div>'); ui().appendChild(this.layer);
    // spalle e gomiti: ruotano braccio e avambraccio; bacino: inclina il busto; ginocchia e caviglie: si trascinano dove si vuole
    this.list = [
      ['sh0', 'upper', 0], ['sh1', 'upper', 1], ['el0', 'fore', 0], ['el1', 'fore', 1], ['waist', 'lean', 0],
      ['kn0', 'thigh', 0], ['kn1', 'thigh', 1], ['an0', 'shin', 0], ['an1', 'shin', 1],
    ].map(([joint, kind, i]) => { const n = el(`<div class="s3-h">${ARROWS}</div>`); this.layer.appendChild(n); return { joint, kind, i, n }; });
    this.rest = this.av.restDirs();
    this.drag = null;
    this.layer.addEventListener('pointerdown', (e) => {
      const h = this.list.find(h => h.n === e.target.closest('.s3-h')); if (!h) return;
      this.drag = { h, id: e.pointerId }; h.n.classList.add('on'); this.layer.setPointerCapture(e.pointerId); e.preventDefault();
    });
    this.layer.addEventListener('pointermove', (e) => { if (this.drag && e.pointerId === this.drag.id) this.move(this.drag.h, this.local(stagePt(e))); });
    const end = (e) => { if (this.drag && e.pointerId === this.drag.id) { this.drag.h.n.classList.remove('on'); this.drag = null; } };
    this.layer.addEventListener('pointerup', end); this.layer.addEventListener('pointercancel', end);
    this.tick = () => this.place(); room.onTick = this.tick;
    this.place();
  }
  // punto del palcoscenico → coordinate del personaggio (piano verticale del corpo)
  local(p) {
    const cam = this.room.camera, a = cam.position, d = norm(sub(screenPoint(cam, p.x, p.y, 1), a));
    const P = this.av.root.position, yaw = this.av.root.rotation[1], n = [Math.sin(yaw), 0, Math.cos(yaw)];
    const t = ((P[0] - a[0]) * n[0] + (P[2] - a[2]) * n[2]) / ((d[0] * n[0] + d[2] * n[2]) || 1e-6);
    const w = [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t], dx = w[0] - P[0], dz = w[2] - P[2], c = Math.cos(yaw), s = Math.sin(yaw);
    return [c * dx - s * dz, w[1] - P[1]];
  }
  world(j) { const P = this.av.root.position, yaw = this.av.root.rotation[1], c = Math.cos(yaw), s = Math.sin(yaw); return [P[0] + c * j[0] + s * j[2], P[1] + j[1], P[2] - s * j[0] + c * j[2]]; }
  place() {
    const J = this.av.jointPositions();
    for (const h of this.list) { const p = toStage(this.world(J[h.joint]), this.room.camera); h.n.style.left = p.x + 'px'; h.n.style.top = p.y + 'px'; }
  }
  move(h, tgt) {
    const av = this.av, M = av.manual, J = av.jointsFor(M), R = this.rest;
    const ang = (from, v) => Math.atan2(v[0] - from[0], -(v[1] - from[1]));   // angolo dalla verticale verso il basso, positivo verso +x
    const restAng = (v) => Math.atan2(v[0], -v[1]);
    const i = h.i, lean = M.lean;
    if (h.kind === 'upper') M.arms[i].sz = clamp(ang(J['sh' + i], tgt) - restAng(R.upper[i]) - lean, ...LIM.sz[i]);
    if (h.kind === 'fore') M.arms[i].ez = clamp(ang(J['el' + i], tgt) - restAng(R.fore[i]) - lean - M.arms[i].sz, ...LIM.ez[i]);
    if (h.kind === 'lean') { const p = av.pivot(); M.lean = clamp(Math.atan2(-(tgt[0] - p[0]), Math.max(0.05, tgt[1] - p[1])), ...LIM.lean); }
    if (h.kind === 'thigh') M.legs[i].hz = clamp(ang(J['hip' + i], tgt) - restAng(R.thigh[i]), ...LIM.hz[i]);
    if (h.kind === 'shin') M.legs[i].kz = clamp(ang(J['kn' + i], tgt) - restAng(R.shin[i]) - M.legs[i].hz, ...LIM.kz[i]);
    av.update(0);
  }
  hint() { const n = el('<div class="s3-hint">Trascina i cerchi per muovere braccia, busto e gambe</div>'); ui().appendChild(n); setTimeout(() => n.classList.add('out'), 4200); setTimeout(() => n.remove(), 4800); }
  remove() { if (this.room.onTick === this.tick) this.room.onTick = null; this.layer.remove(); }
}

// ---------- icona delle foto (in alto) e piccola galleria ----------
const CAM_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M4 8h3l1.6-2.4h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/></svg>';
class Photos {
  constructor() {
    this.list = [];
    this.btn = el(`<button class="s3-photos hidden" aria-label="Foto del tuo allenamento">${CAM_SVG}<b>0</b></button>`);
    this.btn.addEventListener('click', () => (this.onTap ? this.onTap() : this.grid()));
  }
  show() { if (!this.btn.isConnected) ui().appendChild(this.btn); this.btn.classList.remove('hidden'); }
  hide() { this.btn.classList.add('hidden'); }
  add(url) { this.list.push(url); this.btn.querySelector('b').textContent = this.list.length; this.btn.classList.remove('pop'); void this.btn.offsetWidth; this.btn.classList.add('pop'); }
  grid() {
    if (document.querySelector('.s3-grid')) return;
    const m = el(`<div class="s3-grid"><div class="card pop"><h3>Le tue foto</h3><div class="thumbs">${this.list.map(u => `<img src="${u}" alt="">`).join('') || '<p>Nessuna foto per ora</p>'}</div>
      <button class="btn small s3-close">CHIUDI</button></div></div>`);
    stageEl().appendChild(m);
    m.querySelector('.s3-close').onclick = () => m.remove();
    m.addEventListener('pointerdown', (e) => { if (e.target === m) m.remove(); });
  }
}

// domanda con due risposte (scheda al centro)
function ask(text, opts) {
  const p = el(`<div class="s3-ask"><div class="card pop"><p>${text}</p><div class="row">${opts.map(o => `<button class="opt" data-id="${o.id}">${o.label}</button>`).join('')}</div></div></div>`);
  ui().appendChild(p);
  return new Promise(r => p.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => { b.classList.add('sel'); setTimeout(() => { p.remove(); r(b.dataset.id); }, 260); }, { once: true })));
}

// ---------- fine sessione: la galleria (solo l'ultima foto), poi PUBBLICA / NON PUBBLICARE e like (media delle tre pose) ----------
async function galleryAndPublish(ctx, photos, avg) {
  const { room } = ctx;
  if (photos.list.length > 1) photos.list = photos.list.slice(-1);
  photos.show(); photos.btn.classList.add('call');
  const hint = el('<div class="s3-hint">Tocca l’icona per vedere la foto del tuo allenamento</div>'); ui().appendChild(hint);
  await new Promise(r => { photos.onTap = r; if (window.__autoGallery) r(); });
  photos.onTap = null; photos.btn.classList.remove('call'); hint.remove(); photos.hide();
  let idx = 0;
  const g2 = el(`<div class="s3-gal one"><div class="ttl">La foto del tuo allenamento</div>
      <div class="big"><img alt=""><button class="nav l" aria-label="Foto precedente">${CHEVRON_L}</button><button class="nav r" aria-label="Foto successiva">${CHEVRON_R}</button></div>
      <div class="dots">${photos.list.map(() => '<i></i>').join('')}</div>
      <div class="cam-choice"><button class="btn" data-a="pub">PUBBLICA</button><button class="btn" data-a="no">NON PUBBLICARE</button></div></div>`);
  ui().appendChild(g2); glEl().classList.add('blur');
  const img = g2.querySelector('.big img'), dots = [...g2.querySelectorAll('.dots i')];
  const show = () => { img.src = photos.list[idx]; dots.forEach((d, k) => d.classList.toggle('on', k === idx)); g2.querySelector('.nav.l').classList.toggle('off', idx === 0); g2.querySelector('.nav.r').classList.toggle('off', idx === photos.list.length - 1); };
  g2.querySelector('.nav.l').onclick = () => { idx = Math.max(0, idx - 1); show(); };
  g2.querySelector('.nav.r').onclick = () => { idx = Math.min(photos.list.length - 1, idx + 1); show(); };
  show();
  const pub = await new Promise(r => g2.querySelectorAll('.cam-choice .btn').forEach(b => b.addEventListener('click', () => r(b.dataset.a === 'pub'), { once: true })));
  if (!pub) { await fadeToWhite(() => { g2.remove(); glEl().classList.remove('blur'); }); return false; }
  // like proporzionali all'accuratezza complessiva (250 al 100%) e Approvazione online
  const likes = Math.round(250 * avg), approval = approvalPts(avg);
  let st;
  await fadeToWhite(() => {
    g2.remove();
    const p = el(`<div class="posted"><div class="pf"><h3>POST PUBBLICATO!</h3><p>Il tuo allenamento è online</p><div class="heart"><svg viewBox="0 0 200 180"><path d="M100 172 C38 128 6 96 6 58 C6 28 28 8 56 8 C76 8 92 20 100 36 C108 20 124 8 144 8 C172 8 194 28 194 58 C194 96 162 128 100 172Z" fill="#ef85a0"/></svg><b>0</b></div><p class="lk">Mi piace ricevuti</p></div></div>`);
    ui().appendChild(p);
    st = flyingHearts(ui());
  });
  const num = ui().querySelector('.posted .heart b');
  for (let i = 0; i <= 25; i++) { num.textContent = Math.round(likes * i / 25); await wait(40); }
  await postComments(ui(), 'pilates', levelOf(avg));
  changeVar('approvazione', approval);
  await wait(2600);
  await fadeToWhite(() => { st.dispose(); ui().innerHTML = ''; glEl().classList.remove('blur'); });
  return true;
}
// cuori 3D che salgono (like)
function flyingHearts(parent) {
  const st = new Stage3D(parent, { className: 'stage3d hearts' });
  const hg = heartGeo(0.25), hearts = [];
  for (let i = 0; i < 14; i++) { const h = mesh(hg, mat('#ef85a0', { rough: 0.4, spec: 0.3, shin: 40, double: true }), false); st.root.add(h); hearts.push({ h, x: (i % 7) / 6 * 16 - 8 + (i > 6 ? 0.8 : 0), ph: i * 0.37 }); }
  let t = 0; st.ticks.add((dt) => { t += dt; for (const v of hearts) { const k = (t * 0.18 + v.ph) % 1, s = 0.35 + 0.2 * Math.sin(v.ph * 9); v.h.position = [v.x + Math.sin(t + v.ph * 7) * 0.4, -6 + k * 12, -1]; v.h.rotation = [0, Math.sin(t * 2 + v.ph) * 0.6, Math.sin(t + v.ph) * 0.3]; v.h.scale = [s, s, s]; } });
  return st;
}

// ===================================================================================
// B – CORSA NEL PARCO
// ===================================================================================
// vista del parco: telecamera che segue la protagonista, ombre che la seguono
class ParkView {
  constructor(level, avatar) {
    this.level = level; this.root = level.root; this.avatar = avatar; this.root.add(avatar.root);
    this.camera = new Camera(55, 0.1, 170); this.clear = clearOf(level.clear);
    this.shadowBox = { center: [0, 1, 0], size: 7 };
    this.onTick = null; this.extraTick = null; this.shot = null;
  }
  // passi sul sentiero: uno a ogni appoggio del piede (corsa e camminata verso la panchina), mai in aria durante il salto
  steps() {
    const a = this.avatar, n = Math.floor(a.phase / Math.PI), ground = a.root.position[1] < 0.02;
    if (n !== this._stepN && ground && a.walk > 0.25 && a.root.visible && !a.sit) runstep(0.55 + 0.45 * a.walk);
    this._stepN = n;
  }
  update(dt) {
    this.extraTick?.(dt);
    if (this.shot) {
      const s = this.shot, k = s.snap ? 1 : Math.min(1, dt * 3); s.snap = false;
      this.camera.position = this.camera.position.map((v, i) => v + (s.pos[i] - v) * k);
      this.camT = (this.camT || s.target).map((v, i) => v + (s.target[i] - v) * k);
      this.camera.target = this.camT.slice(); this.camera.fov = s.fov ?? this.camera.fov;
    }
    const p = this.avatar.root.position; this.shadowBox.center = [p[0], 1, p[2]];
    this.steps();
    this.onTick?.(dt);
  }
}

const RUNNERS = [   // altri corridori lungo il sentiero (ostacoli da schivare)
  { base: 'F', skin: 6, skinShade: 0.5, eyes: 3, eyesShade: 0.5, hairStyle: 'hf3', hairColor: 1, top: 'top3', bottom: 'bot2', dress: null, shoes: 'sho2', bag: null, glasses: null },
  { base: 'F', skin: 9, skinShade: 0.5, eyes: 9, eyesShade: 0.5, hairStyle: 'hf5', hairColor: 4, top: 'top2', bottom: 'bot3', dress: null, shoes: 'sho2', bag: null, glasses: null },
  { base: 'F', skin: 1, skinShade: 0.5, eyes: 0, eyesShade: 0.5, hairStyle: 'hf1', hairColor: 0, top: 'top1', bottom: 'bot1', dress: null, shoes: 'sho2', bag: null, glasses: null },
];
// sequenza degli ostacoli lungo il percorso: da schivare (spostamento laterale) o da saltare
const OBST = ['puddle', 'roots', 'bench', 'runner', 'branch', 'puddle', 'curb', 'bench', 'runner', 'log', 'puddle', 'roots', 'runner', 'branch'];

async function corsa(ctx) {
  const { hud, controls, dbg } = ctx;
  const cfg = { ...state.avatar, bag: null };   // fuori casa (occhiali sì), ma niente borsa per correre
  const park = buildPark(), avatar = new Avatar3D(cfg), view = new ParkView(park, avatar);
  const anims = new Set(); view.extraTick = (dt) => anims.forEach(f => f(dt));
  const c2 = { ...ctx, park, view, avatar, anims };
  if (location.search.includes('lowres') || dbg) window.__s3park = c2;
  await fadeToWhite(() => {
    ui().innerHTML = ''; glEl().classList.remove('blur');
    ctx.room.paused = true; setView(view);
    const p = park.path.at(0.8); avatar.root.position = [p.x, 0, p.z]; avatar.root.rotation = [0, Math.atan2(p.tx, p.tz), 0];
    view.shot = chase(avatar, Math.atan2(p.tx, p.tz)); view.shot.snap = true;
  });
  await avatar.ready;
  let res;
  if (dbg === 'panchina') { const q = park.path.at(park.path.L - 0.6); avatar.root.position = [q.x, 0, q.z]; avatar.root.rotation = [0, Math.atan2(q.tx, q.tz), 0]; res = { win: true, lives: 3, s: park.path.L }; }
  else if (dbg === 'ko') { const q = park.path.at(46); avatar.root.position = [q.x, 0, q.z]; avatar.root.rotation = [0, Math.atan2(q.tx, q.tz), 0]; res = { win: false, lives: 0, s: 46 }; }
  else res = await runGame(c2);
  if (!alive.on) return;
  setFlag('scena3.corsa', { esito: res.win ? 'panchina' : 'vite esaurite', vite: res.lives });
  controls.show(false); controls.setLabels(); controls.onAct = null; controls.setAct(false);
  // ---------- la camera stringe a mezzo busto: sudore lucido, guance arrossate, sana stanchezza ----------
  const fx = new Sweat(avatar); await fx.ready; fx.on(1); anims.add((dt) => fx.update(dt));
  avatar.walk = 0; avatar.manual = null; avatar.root.rotation = [0, avatar.root.rotation[1], 0];
  const yaw = avatar.root.rotation[1], P = avatar.root.position.slice(), F = [Math.sin(yaw), 0, Math.cos(yaw)];
  const headY = avatar.faceY() - 0.07;
  anims.add((dt) => avatar.update(dt));
  avatar.still = true;
  await fadeToWhite(() => { ui().innerHTML = ''; view.shot = { pos: [P[0] + F[0] * 1.25, headY + 0.03, P[2] + F[2] * 1.25], target: [P[0], headY - 0.07, P[2]], fov: 30, snap: true }; });
  await wait(2800);
  avatar.still = false;
  if (res.win) await benchMeeting(c2, fx);
  else await standingMeeting(c2, fx);
}
// telecamera alle spalle di chi corre
function chase(avatar, camYaw) {
  const p = avatar.root.position, f = [Math.sin(camYaw), Math.cos(camYaw)];
  return { pos: [p[0] - f[0] * 4.4, 2.55, p[2] - f[1] * 4.4], target: [p[0] + f[0] * 2.6, 0.95, p[2] + f[1] * 2.6], fov: 55 };
}

async function runGame(c2) {
  const { park, view, avatar, anims, controls } = c2, path = park.path, W = PARK.width, root = park.root;
  path.reset();
  // ---------- ostacoli ----------
  const obs = [];
  const yawAcross = (q) => Math.atan2(-q.nz, q.nx), yawAlong = (q) => Math.atan2(-q.tz, q.tx);
  let ri = 0, k = 0;
  for (let s = 13; s < path.L - 9; s += 7.2, k++) {
    const type = OBST[k % OBST.length], q = path.at(s), side = k % 2 ? 1 : -1;
    if (type === 'runner') {
      const a = new Avatar3D(RUNNERS[ri++ % RUNNERS.length], { faceRes: 512 }); root.add(a.root); a.root.visible = false;
      obs.push({ type, jump: false, s: s + 14, d: side * 0.45, a, active: false }); continue;
    }
    let n, o = { type, s, jump: true, d: 0 };
    if (type === 'puddle') { n = puddleModel(0.62, 0.44, k); o.jump = false; o.d = side * 0.5; o.rs = 0.62; o.rd = 0.44; n.position = [q.x + q.nx * o.d, 0.016, q.z + q.nz * o.d]; n.rotation = [0, yawAlong(q), 0]; }
    else if (type === 'bench') {
      n = benchModel(); o.jump = false; o.d = side * (W / 2 - 0.12); o.rs = 0.82; o.rd = 0.3;
      n.position = [q.x + q.nx * (o.d + side * 0.05), 0, q.z + q.nz * (o.d + side * 0.05)]; n.rotation = [0, yawAlong(q) + (side > 0 ? Math.PI : 0), 0];
    }
    else { n = { roots: rootsModel, branch: branchModel, curb: curbModel, log: logModel }[type](W + 0.5); n.position = [q.x, 0, q.z]; n.rotation = [0, yawAcross(q), 0]; o.h = { roots: 0.14, branch: 0.16, curb: 0.18, log: 0.32 }[type]; }
    root.add(n); o.n = n; obs.push(o);
  }
  await Promise.all(obs.filter(o => o.a).map(o => o.a.ready));
  // ---------- vite: 3 stelle 3D in alto ----------
  const lives = new Lives(ui()); cleanups.add(() => lives.dispose());
  // ---------- istruzioni ----------
  const u = ui();
  const obj = el('<div class="objective pop">Raggiungi la panchina alla fine del sentiero</div>');
  u.appendChild(obj);
  if (!window.__autoRun) {
    const help = el(`<div class="s3-ask"><div class="card pop help"><p>Come si corre</p>
      <ul><li><b>Joystick sinistro</b> · regola il ritmo: spingi in alto per accelerare, lascia per rallentare</li>
      <li><b>Joystick destro</b> · scegli la direzione</li><li><b>SALTA</b> · supera radici, rami, tronchi e bordi delle aiuole</li>
      <li>Schiva pozzanghere, altri corridori e panchine sporgenti. Attenzione: più di 4 secondi di scatto al massimo ti affaticano!</li></ul>
      <button class="btn">VIA!</button></div></div>`);
    u.appendChild(help);
    await new Promise(r => help.querySelector('.btn').addEventListener('click', r, { once: true }));
    help.remove();
  }
  controls.setLabels('Ritmo', 'Direzione', 'SALTA', ICON_JUMP); controls.show(true); controls.setAct(true);
  // ---------- ritratto della fatica (in alto a sinistra): il viso arrossato e sudato ----------
  // ritratto statico (un'immagine): si prepara una volta sola, senza tenere aperto un altro contesto 3D
  const face = el('<div class="s3-face hidden"><img alt=""></div>'); u.appendChild(face);
  (async () => {
    const cv = document.createElement('canvas'), bust = new Bust(cv, { ...avatar.cfg }, { w: 300, h: 300, live: false, dist: avatar.cfg.preset ? 1.15 : 0.95, y: avatar.faceY() - 0.05, fov: 25, bg: '#fbe6e4' });
    await bust.ready; const fx = new Sweat(bust.avatar); await fx.ready; fx.on(1); fx.update(0.6); bust.draw(0);
    face.querySelector('img').src = cv.toDataURL('image/png'); bust.dispose();
  })();
  const bustFx = { on() {} };
  // ---------- stato della corsa ----------
  let heading = avatar.root.rotation[1], camYaw = heading, speed = 0, y = 0, vy = 0, sprintT = 0, tired = 0, inv = 0, stumble = 0, t = 0, over = null, lastS = 0, lastD = 0;
  const auto = window.__autoRun;   // prove automatiche
  controls.onAct = () => { if (y <= 0.001 && !over) vy = 3.75; };
  const hit = () => {
    if (inv > 0 || over) return;
    inv = 1.7; stumble = 1.0; speed *= 0.35;
    lives.lose();
    if (lives.n <= 0) over = 'ko';
  };
  return new Promise((done) => {
    const tick = (dt) => {
      if (document.querySelector('.modal') || !alive.on) return;   // in pausa mentre si conferma il ritorno alla schermata iniziale
      for (let k = 0, n = window.__timeScale || 1; k < n && !done.called; k++) step(dt);   // __timeScale: solo per le prove automatiche
    };
    const step = (dt) => {
      t += dt;
      const inp = controls.read(), m = auto ? auto(t, { s: lastS, d: lastD, heading, camYaw, path, obs, y, jump: () => controls.onAct?.() }) : inp;
      // ritmo: joystick sinistro verso l'alto = più veloce; al massimo = scatto
      const inten = clamp(-(m.move.y), 0, 1), sprinting = inten > 0.9 && tired <= 0;
      let want = inten < 0.08 ? 0 : 1.4 + inten * 3.4;
      if (sprinting) { want = 6.2; sprintT += dt; } else sprintT = 0;
      if (sprintT > 4) { tired = 2.6; sprintT = 0; bustFx.on(1); face.classList.remove('hidden'); }   // affaticamento: rallenta per riprendere fiato
      if (tired > 0) { tired -= dt; want = Math.min(want, 1.3); if (tired <= 0) { face.classList.add('hidden'); } }
      if (stumble > 0) { stumble -= dt; want *= 0.3; }
      speed += (want - speed) * Math.min(1, dt * (want > speed ? 2.2 : 4));
      // direzione: joystick destro rispetto alla telecamera
      const lx = m.look.x, ly = m.look.y;
      if (Math.hypot(lx, ly) > 0.2) {
        const f = [Math.sin(camYaw), Math.cos(camYaw)], rr = [-Math.cos(camYaw), Math.sin(camYaw)];
        const vx = f[0] * -ly + rr[0] * lx, vz = f[1] * -ly + rr[1] * lx, want2 = Math.atan2(vx, vz);
        let dh = Math.atan2(Math.sin(want2 - heading), Math.cos(want2 - heading));
        heading += clamp(dh, -dt * 3.2, dt * 3.2);
      }
      // movimento e limiti del sentiero
      const P = avatar.root.position;
      let x = P[0] + Math.sin(heading) * speed * dt, z = P[2] + Math.cos(heading) * speed * dt;
      let pr = path.project(x, z);
      const lim = W / 2 - 0.25;
      if (Math.abs(pr.d) > lim || pr.s < 0.4) { const q = path.at(Math.max(0.4, pr.s)), dd = clamp(pr.d, -lim, lim); x = q.x + q.nx * dd; z = q.z + q.nz * dd; pr = { s: Math.max(0.4, pr.s), d: dd }; }
      lastS = pr.s; lastD = pr.d;
      // salto
      if (vy || y > 0) { y += vy * dt; vy -= 11 * dt; if (y <= 0) { y = 0; vy = 0; runstep(1, true); } }   // atterraggio: tonfo
      avatar.root.position = [x, y, z];
      const pitch = 0.1 * Math.min(1, speed / 4) + (stumble > 0 ? Math.sin(stumble * Math.PI) * 0.35 : 0);
      avatar.root.rotation = [pitch, heading, 0];
      avatar.walk = clamp(speed / 3, 0, 1);
      avatar.update(dt * Math.max(1, speed / 3));
      if (inv > 0) { inv -= dt; avatar.root.visible = inv <= 0 || Math.floor(inv * 10) % 2 === 0; } else avatar.root.visible = true;
      // telecamera
      camYaw += Math.atan2(Math.sin(heading - camYaw), Math.cos(heading - camYaw)) * Math.min(1, dt * 2.2);
      view.shot = chase(avatar, camYaw);
      // altri corridori: vengono incontro quando ci si avvicina
      for (const o of obs) if (o.a) {
        if (!o.active && o.s - pr.s < 24) { o.active = true; o.a.root.visible = true; }
        if (o.active) {
          o.s -= 2.4 * dt; const q = path.at(o.s); o.a.root.position = [q.x + q.nx * o.d, 0, q.z + q.nz * o.d]; o.a.root.rotation = [0.08, Math.atan2(-q.tx, -q.tz), 0];
          o.a.walk = 1; o.a.update(dt * 1.3);
          if (o.s < -2 || pr.s - o.s > 30) { o.a.root.visible = false; }
          if (o.a.root.visible && Math.abs(o.s - pr.s) < 0.5 && Math.abs(o.d - pr.d) < 0.5) hit();
        }
      }
      // ostacoli fissi
      for (const o of obs) if (!o.a) {
        const ds = pr.s - o.s, dd = pr.d - o.d;
        if (o.jump) { if (Math.abs(ds) < 0.28 && y < o.h * 0.9) hit(); }
        else if (o.type === 'puddle') { if (y < 0.06 && (ds / (o.rs + 0.12)) ** 2 + (dd / (o.rd + 0.12)) ** 2 < 1) hit(); }
        else if (Math.abs(ds) < o.rs && Math.abs(dd) < o.rd + 0.2) hit();
      }
      if (pr.s >= path.L - 0.6) over = 'win';
      if (over && !done.called) {
        done.called = true; anims.delete(tick);
        controls.setAct(false); controls.onAct = null;
        avatar.root.visible = true; avatar.root.position = [x, 0, z];
        setTimeout(() => { lives.dispose(); face.remove(); obj.remove(); for (const o of obs) if (o.a) o.a.root.visible = false; }, over === 'win' ? 300 : 900);
        done({ win: over === 'win', lives: lives.n, s: pr.s });
      }
    };
    anims.add(tick);
  });
}

// vite a forma di stella (3D) in alto al centro
class Lives {
  constructor(parent) {
    this.n = 3; this.st = new Stage3D(parent, { className: 'stage3d s3-lives' });
    this.label = el('<div class="s3-vite">Vite</div>'); parent.appendChild(this.label);
    const geo = starGeo(1, 0.46, 0.32);
    this.stars = [0, 1, 2].map(i => { const m = mesh(geo, mat('#ffd84d', { rough: 0.4, spec: 0.3, shin: 50 }), false); m.position = this.st.at(900 + i * 115, 190); m.scale = [0.46, 0.46, 0.46]; this.st.root.add(m); return { m, lost: 0 }; });
    let t = 0;
    this.st.ticks.add((dt) => { t += dt; this.stars.forEach((s, i) => { s.m.rotation = [0, Math.sin(t * 1.6 + i) * 0.35, 0]; if (s.lost) { s.lost = Math.min(1, s.lost + dt * 2.5); const k = 0.46 * (1 - 0.55 * ease(s.lost)) * (1 + 0.4 * Math.sin(s.lost * Math.PI)); s.m.scale = [k, k, k]; } }); });
  }
  lose() {
    if (this.n <= 0) return; this.n--;
    const s = this.stars[this.n]; s.lost = 0.001; s.m.mesh.mat = mat('#d8cfcd', { rough: 0.6, opacity: 0.7 });
  }
  dispose() { if (this.st.alive) this.st.dispose(); this.label.remove(); }
}

// maschera morbida della parte dipingibile del viso: 1 all'interno, 0 vicino al bordo (sfumata)
function coverMask(info, W, H) {
  const c = info.cover; if (!c) return null;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.fillStyle = '#fff';
  for (let t = 0; t < c.idx.length; t += 3) {
    g.beginPath();
    for (let k = 0; k < 3; k++) { const v = c.idx[t + k], x = c.uv[v * 2] * W, y = (1 - c.uv[v * 2 + 1]) * H; k ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.closePath(); g.fill(); g.lineWidth = 1; g.strokeStyle = '#fff'; g.stroke();
  }
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  const o = out.getContext('2d'); o.filter = `blur(${Math.round(W / 40)}px)`; o.drawImage(cv, 0, 0); o.filter = 'none';
  const d = o.getImageData(0, 0, W, H), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const v = Math.max(0, Math.min(1, (a[i + 3] / 255 - 0.55) / 0.4)); a[i] = a[i + 1] = a[i + 2] = 255; a[i + 3] = v * v * (3 - 2 * v) * 255; }
  o.putImageData(d, 0, 0);
  return out;
}
// applica la maschera solo agli effetti (non al volto di partenza)
function fadeToCover(g2, info, self) {
  const W = info.cv.width, H = info.cv.height;
  if (self.mask === undefined) self.mask = coverMask(info, W, H);
  if (!self.mask) return;
  const fx = document.createElement('canvas'); fx.width = W; fx.height = H;
  const f = fx.getContext('2d'); f.drawImage(info.cv, 0, 0);
  f.globalCompositeOperation = 'destination-in'; f.drawImage(self.mask, 0, 0);
  g2.clearRect(0, 0, W, H); g2.drawImage(self.base, 0, 0);
  g2.save(); g2.globalCompositeOperation = 'destination-out'; g2.drawImage(self.mask, 0, 0); g2.restore();
  g2.drawImage(fx, 0, 0);
}
// ---------- sudore e rossore sul volto (texture del viso + gocce 3D sulla fronte) ----------
class Sweat {
  constructor(av) {
    this.av = av; this.k = 0; this.t = 0; this.drops = [];
    this.ready = av.ready.then(() => this.build());
  }
  build() {
    const av = this.av, info = av.faceInfo(); this.info = info; if (!info) return;
    this.base = document.createElement('canvas'); this.base.width = info.cv.width; this.base.height = info.cv.height;
    this.base.getContext('2d').drawImage(info.cv, 0, 0);
    this.spec = { spec: info.mat.spec, shin: info.mat.shin };
    const F = !!av.headAttach, parent = F ? av.headAttach : av.body, e = info.eye, off = info.off;
    const geo = sphere(12, 10, (p, d) => [p[0] * (1 - 0.6 * Math.max(0, d[1])), p[1] * (d[1] > 0 ? 1.7 : 1), p[2] * (1 - 0.6 * Math.max(0, d[1]))]);
    const m = mat('#d6f1fb', { rough: 0.08, spec: 0.9, shin: 110, opacity: 0.9 });
    const pre = av.cfg.preset && PRESETS[av.cfg.preset];
    if (pre) pre.sweat.forEach(([x, y, z], k) => { const n = mesh(geo, m, false); n.visible = false; parent.add(n); this.drops.push({ n, x, y, z, ph: k * 0.27 }); });   // avatar giocabili: tempie misurate sul modello
    // tempie e lati delle guance (la frangia può coprire la fronte); profondità misurata sui modelli del volto
    else [[-1.6, 1.0, 0.069, 0.092, 0], [1.6, 1.4, 0.0685, 0.091, 0.4], [-1.75, 1.9, 0.059, 0.0725, 0.75], [1.75, 2.2, 0.0567, 0.0676, 0.55]].forEach(([u, v, zf, zm, ph]) => {
      const n = mesh(geo, m, false); n.visible = false; parent.add(n);
      this.drops.push({ n, x: off[0] + u * e.x, y: off[1] + e.y + v * e.x * 0.55, z: off[2] + (F ? zf : zm) + 0.004, ph });
    });
    this.update(0); if (this.k) this.paint();
  }
  on(k) { this.k = k; this.paint(); }
  paint() {
    const info = this.info; if (!info) return;
    const g2 = info.cv.getContext('2d'), R = info.region, W = info.cv.width, H = info.cv.height, e = info.eye;
    const X = (x) => (x - R.x0) / (R.x1 - R.x0) * W, Y = (y) => (1 - (y - R.y0) / (R.y1 - R.y0)) * H, S = W / (R.x1 - R.x0);
    g2.drawImage(this.base, 0, 0);
    if (this.k > 0) {
      // guance arrossate (revisione 30/11): rossore delicato e sfumato, senza bordi netti, che si fonde con la pelle
      const Zf = fittedZones(this.av.cfg?.preset);
      const soft = (cx, cy, r, sy, a) => {
        g2.save(); g2.translate(cx, cy); g2.scale(1, sy);
        const gr = g2.createRadialGradient(0, 0, 0, 0, 0, r);
        gr.addColorStop(0, `rgba(236,104,110,${a})`); gr.addColorStop(0.35, `rgba(236,108,112,${a * 0.75})`);
        gr.addColorStop(0.7, `rgba(240,124,124,${a * 0.28})`); gr.addColorStop(1, 'rgba(240,130,130,0)');
        g2.fillStyle = gr; g2.beginPath(); g2.arc(0, 0, r, 0, Math.PI * 2); g2.fill(); g2.restore();
      };
      for (const id of ['guanciaS', 'guanciaD']) {
        // dentro la zona dipinta del viso (oltre il bordo il rossore verrebbe tagliato)
        const Z = Zf[id], cx = X(Z.u * 0.85 * e.x), cy = Y(e.y + Z.v * e.x);
        soft(cx, cy, 0.62 * e.x * S, 0.8, 0.36 * this.k);    // alone leggero che sfuma nella pelle
        soft(cx, cy, 0.36 * e.x * S, 0.85, 0.2 * this.k);    // centro appena più intenso
      }
      soft(X(0), Y(e.y - 0.6 * e.x), 0.35 * e.x * S, 0.8, 0.12 * this.k);   // un velo sul naso
      const fx = X(0), fy = Y(e.y + 1.35 * e.x), r = 1.2 * e.x * S;   // fronte lucida
      g2.save(); g2.translate(fx, fy); g2.scale(1, 0.45);
      const gr = g2.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(255,255,255,${0.4 * this.k})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g2.fillStyle = gr; g2.beginPath(); g2.arc(0, 0, r, 0, Math.PI * 2); g2.fill(); g2.restore();
      fadeToCover(g2, info, this);   // rossore e lucido svaniscono dolcemente prima del bordo della zona dipinta (niente bordi netti)
    }
    info.cv._ver = (info.cv._ver || 0) + 1;
    info.mat.spec = this.k > 0 ? 0.32 : this.spec.spec; info.mat.shin = this.k > 0 ? 70 : this.spec.shin;
    for (const d of this.drops) d.n.visible = this.k > 0;
  }
  update(dt) {
    this.t += dt;
    for (const d of this.drops) { const q = (this.t * 0.28 + d.ph) % 1, s = 0.0055 * (0.6 + 0.4 * Math.min(1, q * 4)); d.n.position = [d.x, d.y - q * 0.05, d.z + q * 0.004]; d.n.scale = [s, s, s]; }
  }
}

// ---------- Fig. 3: la protagonista si riposa sulla panchina, arriva Alberto ----------
async function benchMeeting(c2, fx) {
  const { park, view, avatar, anims, hud } = c2, BZ = park.benchZ;
  // [PROMPT] Riposati un attimo sulla panchina
  const cta = el('<button class="btn s3-cta pop">Riposati un attimo sulla panchina</button>'); ui().appendChild(cta);
  await new Promise(r => { cta.addEventListener('click', r, { once: true }); if (window.__autoTalk) r(); });
  cta.remove();
  // la protagonista si dirige verso una panchina (inquadratura larga, come nella Fig. 3)
  const SEAT = [-2.3, 0, BZ], FRONT = [-2.3, 0, BZ + 0.75];
  view.shot = { pos: [-0.6, 1.75, BZ + 6.2], target: [-0.6, 0.85, BZ - 0.4], fov: 46 };
  await walkTo(avatar, [FRONT], anims);
  await turnTo(avatar, 0, anims);
  await sitDown(avatar, SEAT, anims);
  // INQUADRATURA: PRIMO PIANO (dal busto in su) — entra Alberto da destra, scivolando
  const alb = new Avatar3D(ALBERTO, { faceRes: 1024 }); park.root.add(alb.root); await alb.ready;
  const STAND = [-1.15, 0, BZ + 0.38], OFF = [2.2, 0, BZ + 0.6];
  alb.root.position = OFF.slice(); alb.root.visible = false;
  anims.add((dt) => alb.update(dt));
  view.shot = { pos: [-1.75, 1.5, BZ + 2.5], target: [-1.75, 1.38, BZ], fov: 34 };   // primo piano: dal busto in su
  await wait(700);
  await slide(alb, OFF, STAND, avatar.root.position, anims, 1300);
  const talk = new WorldTalk(view);
  alb.setPose('point');   // indica la panchina
  await talk.say(alb, ALBERTO_WHO, 'Ehi, è libero questo posto?');
  await talk.say(avatar, me(), 'Certo');
  alb.setPose(null);
  // Alberto si siede accanto
  await sitDown(alb, [-1.5, 0, BZ], anims, STAND);
  view.shot = { pos: [-1.9, 1.44, BZ + 2.3], target: [-1.9, 1.39, BZ], fov: 29 };   // seduti: solo dal busto in su
  await wait(500);
  await meetAlberto(c2, talk, alb, 'Grazie. Come ti chiami?');
}
// se le vite finiscono: niente panchina, Alberto entra in scena da destra
async function standingMeeting(c2, fx) {
  const { view, avatar, anims } = c2;
  const P = avatar.root.position.slice(), yaw = avatar.root.rotation[1], F = [Math.sin(yaw), 0, Math.cos(yaw)], R = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const alb = new Avatar3D(ALBERTO, { faceRes: 1024 }); c2.park.root.add(alb.root); await alb.ready;
  const at = (r, f) => [P[0] + R[0] * r + F[0] * f, 0, P[2] + R[2] * r + F[2] * f];
  const STAND = at(0.85, 0.2), OFF = at(3.4, 0.4), C = at(0.42, 0);
  alb.root.position = OFF.slice(); alb.root.visible = false;
  anims.add((dt) => alb.update(dt));
  view.shot = { pos: [C[0] + F[0] * 2.55, 1.45, C[2] + F[2] * 2.55], target: [C[0], 1.3, C[2]], fov: 38 };
  await wait(800);
  await slide(alb, OFF, STAND, P, anims, 1300);
  const talk = new WorldTalk(view);
  await talk.say(alb, ALBERTO_WHO, 'Ehi, tutto bene?');
  await talk.say(avatar, me(), `Certo, sono solo un po’ ${g('affaticata', 'affaticato', 'affaticat*')}!`);
  await meetAlberto(c2, talk, alb, 'Come ti chiami?');
}
// la domanda sul nome (campo di testo libero), la risposta di Alberto, i cuori e la polaroid
async function meetAlberto(c2, talk, alb, question) {
  const { avatar, anims, hud } = c2;
  await talk.say(alb, ALBERTO_WHO, question.replace(/\s{2,}/g, ' '), { wait: true });
  const answer = await nameField(talk);
  await talk.say(avatar, me(), answer);
  const nome = nameFrom(answer);
  setFlag('scena3.nomeDetto', answer);
  await talk.say(alb, ALBERTO_WHO, `Piacere, ${nome}! Io sono Alberto.`);
  talk.close();
  // continuano a chiacchierare guardandosi, con piccoli cuori che salgono
  const y0 = avatar.root.rotation[1], y1 = alb.root.rotation[1];
  const look = (a, b) => Math.atan2(b.root.position[0] - a.root.position[0], b.root.position[2] - a.root.position[2]);
  const ya = look(avatar, alb), yb = look(alb, avatar);
  const turnA = Math.atan2(Math.sin(ya - y0), Math.cos(ya - y0)) * 0.45, turnB = Math.atan2(Math.sin(yb - y1), Math.cos(yb - y1)) * 0.45;
  const hearts = [], hg = heartGeo(0.3), cols = ['#ef85a0', '#e8506b', '#f6b8c6'].map(c => mat(c, { rough: 0.4, spec: 0.3, shin: 40, double: true }));
  const mid = [(avatar.root.position[0] + alb.root.position[0]) / 2, 0, (avatar.root.position[2] + alb.root.position[2]) / 2];
  const baseY = Math.max(avatar.root.position[1], alb.root.position[1]) + (avatar.sit ? 1.3 : 1.55);
  for (let i = 0; i < 12; i++) { const h = mesh(hg, cols[i % 3], false); h.scale = [0, 0, 0]; c2.park.root.add(h); hearts.push({ h, ph: i / 12, x: (i % 4 - 1.5) * 0.22, z: ((i * 7) % 5 - 2) * 0.05 }); }
  let t = 0;
  const f = (dt) => {
    t += dt; const k = Math.min(1, t * 2);
    avatar.root.rotation = [0, y0 + turnA * ease(k), 0]; alb.root.rotation = [0, y1 + turnB * ease(k), 0];
    avatar.talk = Math.floor(t / 1.1) % 2 === 0; alb.talk = !avatar.talk;
    for (const v of hearts) { const q = (t * 0.22 + v.ph) % 1, s = 0.055 * Math.sin(Math.PI * q) * k; v.h.position = [mid[0] + v.x + Math.sin(t * 2 + v.ph * 9) * 0.04, baseY + q * 0.75, mid[2] + v.z]; v.h.rotation = [0, t * 1.5 + v.ph * 6, 0]; v.h.scale = [s, s, s]; }
  };
  anims.add(f);
  await wait(window.__autoTalk ? 600 : 4200);
  // [EFFETTO VISIVO – SBLOCCO] flash, polaroid di Alberto "Nuova conoscenza!", poi vola nella collezione
  await polaroid(hud, ALBERTO, 'alberto', { dist: 1.3, y: 1.55, fov: 25 });
  anims.delete(f); hearts.forEach(v => c2.park.root.remove(v.h)); avatar.talk = alb.talk = false;
  setFlag('scena3.amico', 'alberto');
  // [VARIABILI] la barra dei Rapporti reali aumenta
  changeVar('rapporti', RAPPORTI_ALBERTO);
  await wait(2000);
}
// campo di testo vuoto con la tastiera del dispositivo
function nameField(talk) {
  const panel = el(`<div class="s3-name"><div class="box pop"><input class="field" type="text" maxlength="60" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="Scrivi qui la tua risposta"><button class="btn">INVIA</button></div></div>`);
  ui().appendChild(panel);
  const input = panel.querySelector('input'), btn = panel.querySelector('.btn'), box = panel.querySelector('.box');
  setTimeout(() => input.focus({ preventScroll: true }), 60);
  if (window.__autoName) input.value = window.__autoName;
  return new Promise((r) => {
    const go = () => {
      const v = input.value.trim();
      if (!v) { box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); input.focus(); return; }
      input.blur(); panel.remove(); r(v);
    };
    btn.onclick = go; input.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    if (window.__autoName) setTimeout(go, 300);
  });
}
// dal testo libero ricava il nome ("Mi chiamo Sara" → Sara)
export function nameFrom(t) {
  const clean = (w) => (w || '').replace(/[^A-Za-zÀ-ÖØ-öø-ÿ'’-]/g, '');
  const m = t.match(/(?:mi chiamo|chiamami|io sono|sono)\s+([^\s,.!?]+)/i);
  let n = m ? clean(m[1]) : '';
  if (!n) n = t.trim().split(/\s+/).map(clean).find(w => w && !/^(ciao|ehi|hey|eii|piacere|salve|io|il|mio|nome|è|e)$/i.test(w)) || '';
  if (!n) n = state.name || '';
  return n ? n[0].toUpperCase() + n.slice(1) : n;
}

// ---------- piccoli movimenti dei personaggi nel parco ----------
function walkTo(a, pts, anims, speed = 1.2) {
  return new Promise((res) => {
    let i = 0;
    const f = (dt) => {
      const p = a.root.position, q = pts[i], dx = q[0] - p[0], dz = q[2] - p[2], d = Math.hypot(dx, dz);
      a.walk += (1 - a.walk) * Math.min(1, dt * 8);
      if (d < 0.04) { i++; if (i >= pts.length) { anims.delete(f); a.walk = 0; res(); } return; }
      const s = Math.min(d, speed * dt);
      a.root.position = [p[0] + dx / d * s, 0, p[2] + dz / d * s];
      const yaw = a.root.rotation[1], want = Math.atan2(dx, dz), dy = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
      a.root.rotation = [0, yaw + dy * Math.min(1, dt * 10), 0];
    };
    anims.add(f);
  });
}
function turnTo(a, yaw, anims) {
  return new Promise((res) => { const y0 = a.root.rotation[1], d = Math.atan2(Math.sin(yaw - y0), Math.cos(yaw - y0)); let t = 0; const f = (dt) => { t = Math.min(1, t + dt * 2.5); a.root.rotation = [0, y0 + d * ease(t), 0]; if (t >= 1) { anims.delete(f); res(); } }; anims.add(f); });
}
// si siede sulla panchina: scende sul sedile (altezza 0,47 m) piegando le gambe
function sitDown(a, seat, anims, from = null) {
  const p0 = (from || a.root.position).slice(), Y = 0.49 - a.legs[0].hip.rest[1];   // il bacino arriva all'altezza del sedile
  a.walk = 0;
  return new Promise((res) => { let t = 0; const f = (dt) => { t = Math.min(1, t + dt * 1.6); const e = ease(t); a.sit = e; a.root.position = [lerp(p0[0], seat[0], e), Y * e, lerp(p0[2], seat[2], e)]; const y0 = a.root.rotation[1]; a.root.rotation = [0, y0 + Math.atan2(Math.sin(0 - y0), Math.cos(0 - y0)) * Math.min(1, dt * 8), 0]; if (t >= 1) { anims.delete(f); res(); } }; anims.add(f); });
}
