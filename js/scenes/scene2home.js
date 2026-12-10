// SCENA 2 – ESITO B: "Resto a casa, grazie" → colazione healthy e aesthetic in cucina.
// Fig. c5–c6 Giulia · raggiungere il tavolo · Fig. c7–c9 matcha (polvere, acqua, chasen) → nella tazza col latte → chasen nella tazza
// Fig. c11–c12 Giulia · Fig. c13–c14 yogurt bowl da copiare + somiglianza · Fig. c15–c17 foto, PUBBLICA / NON PUBBLICARE, like
// Giulia commenta · la protagonista gusta la colazione (stelline) · Laura si presenta · questionario · Scena 3.
import { state, save, g, changeVar, setFlag, approvalPts } from '../state.js';
import { el, wait as rawWait, fadeToWhite, STAGE_W, STAGE_H } from '../stage.js';
import { setView, toStage } from '../engine.js';
import { RoomView } from '../views.js';
import { homeLook } from '../avatar3d.js';
import { Node, mesh, mat, cylinder, sphere, norm, sub } from '../m3d.js';
import { Stage3D, screenPoint, facingMatrix } from '../overlay3d.js';
import { postComments, levelOf } from '../postComments.js';
import { GiuliaTalk } from '../dialogue.js';
import { tableZone } from '../world.js';
import { buildKitchen, roundedFrame, starGeo } from '../scene2world.js';
import { chawan, matchaTin, chashaku, chasen, kettle, tray, milkCup, milkJug, linen, spoon, yogurtBowl, pile, BOWL_INGREDIENTS, bowlSimilarity, heartGeo } from '../homeBreakfast.js';
import { runChoiceQuiz } from './questionnaire.js';
import { sfx, pour, rubStart, rubMove, rubEnd } from '../audio.js';

const ui = () => document.getElementById('ui');
const glEl = () => document.getElementById('gl');
const stageEl = () => document.getElementById('stage');
const nick = () => g('girlie', 'boy', 'bestie');
const LAURA = { model: 'laura', base: 'F' };
let alive = { on: true };
export function abortHome() { alive.on = false; }
const wait = (ms) => { const a = alive; return new Promise(r => rawWait(ms).then(() => a.on && r())); };
function stagePt(e) { const r = stageEl().getBoundingClientRect(), s = r.width / STAGE_W; return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s }; }
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);
const ease = (t) => t * t * (3 - 2 * t);

export async function runHome({ hud, controls, bindRoom, onDone }) {
  alive = { on: true };
  const resumeQuiz = state.checkpoint === 'scene2bq';
  if (!resumeQuiz) { state.checkpoint = 'scene2b'; save(); }
  const room = new RoomView(homeLook(state.avatar), buildKitchen);
  bindRoom?.(room); room.controls = controls; room.paused = true;
  setView(room);
  hud.show(true); controls.show(false); ui().innerHTML = '';
  const anims = new Set();
  room.extraTick = (dt) => anims.forEach(f => f(dt));
  const tween = (ms, fn) => new Promise((res) => { let t = 0; const f = (dt) => { t = Math.min(1, t + dt * 1000 / ms); fn(ease(t), t); if (t >= 1) { anims.delete(f); res(); } }; anims.add(f); });
  const ctx = { room, hud, controls, anims, tween };
  if (location.search.includes('lowres')) window.__homeRoom = room;   // solo per le prove automatiche
  const dbg = (location.hash.match(/#s2b:(\w+)/) || [])[1];   // prove: #s2b:matcha, #s2b:bowl, #s2b:foto, #s2b:quiz

  if (!resumeQuiz) {
    let set = null;
    if (!dbg) {
      await giuliaIntro(room);
      set = await walkToTable(ctx);
    }
    if (!dbg || dbg === 'matcha') { set = set || setupMatcha(ctx); ctx.set = set; await matchaGame(ctx, set); }
    let placed = { fragole: -0.68, mirtilli: -0.3, chia: 0, mandorle: 0.3, banana: 0.68 };
    if (!dbg || dbg === 'matcha' || dbg === 'bowl') placed = await bowlPart(ctx);
    const sim = bowlSimilarity(placed);
    if (dbg !== 'quiz') { await photoPart(ctx, placed, sim); await enjoy(ctx, placed); }
  }
  await lauraAndQuiz(ctx, onDone);
}

// ---------- Fig. c5–c6: Giulia ----------
async function giuliaIntro(room) {
  glEl().classList.add('blur');
  room.avatar.root.visible = false;
  room.shot = { pos: [-0.2, 1.55, 2.2], target: [0.15, 1.15, -1.0], fov: 50, snap: true };
  let talk;
  await fadeToWhite(() => { ui().innerHTML = ''; talk = new GiuliaTalk(ui()); });
  await talk.enter();
  await talk.say(`Pront${g('a', 'o', '*')}? È il momento di preparare una colazione healthy e super aesthetic!`, 1);
  await talk.say('Iniziamo con la preparazione del matcha: healthy e super in trend al momento!', 1, 'PREPARA IL MATCHA');
  await fadeToWhite(() => { talk.remove(); });
}

// ---------- la protagonista raggiunge il tavolo della cucina, poi la vista dall'alto ----------
const ISL = [0.15, 0.93, -0.35];   // centro del piano dell'isola (tavolo della cucina)
async function walkToTable(ctx) {
  const { room, controls } = ctx;
  const set = setupMatcha(ctx);
  glEl().classList.remove('blur');
  room.avatar.root.visible = true;
  room.shot = null; room.endShot();
  room.place([1.6, 0, 1.6], Math.PI + 0.6);
  room.player.yaw = room.player.facing + Math.PI; room.player.pitch = 0.35; room.player.snapCamera();
  controls.show(true); room.paused = false;
  await new Promise((done) => {
    const u = ui(); u.innerHTML = '';
    u.appendChild(el('<div class="objective pop">Raggiungi il tavolo della cucina</div>'));
    const prompt = el('<div class="prompt hidden"></div>'); u.appendChild(prompt);
    room.level.interactables = [{ id: 'tavolo', label: 'Prepara il matcha', pos: [ISL[0], 1.05, ISL[2] + 0.75], r: 1.15, zone: tableZone(room.level, ISL[0], ISL[2]) }];
    room.onTick = () => {
      const it = room.player.near; controls.setAct(!!it);
      if (it) { const p = toStage(it.pos, room.camera); prompt.textContent = it.label; prompt.style.left = p.x + 'px'; prompt.style.top = p.y + 'px'; prompt.classList.toggle('hidden', p.behind); }
      else prompt.classList.add('hidden');
    };
    controls.onAct = () => { if (!room.player.near) return; controls.onAct = null; room.onTick = null; controls.setAct(false); room.level.interactables = []; done(); };
  });
  await fadeToWhite(() => { controls.show(false); room.paused = true; ui().innerHTML = ''; topView(room, set); });
  return set;
}
// vista dall'alto del tavolo (come nella Fig. c8): la protagonista resta fuori campo
function topView(room, set, off = [0, 0], h = 0.6) {
  room.avatar.root.visible = false;
  const c = [ISL[0] + off[0] - (h < 0.8 ? 0.04 : 0), ISL[1], ISL[2] + off[1] - (h < 0.8 ? 0.06 : 0)];   // vista ravvicinata un po' spostata: gli oggetti restano sotto all'HUD
  room.shot = { pos: [c[0], c[1] + h, c[2] + h * 0.07], target: c, fov: 52, snap: true };
}
// oggetti del matcha sul tavolo (posizioni relative al centro dell'isola, in metri)
function setupMatcha(ctx) {
  const { room } = ctx, root = room.level.root;
  const at = (n, dx, dz, ry = 0) => { n.position = [ISL[0] + dx, ISL[1], ISL[2] + dz]; n.rotation = [0, ry, 0]; root.add(n); n.home = n.position.slice(); return n; };
  const set = {};
  set.tray = at(tray(0.36, 0.2), -0.3, -0.15, 0.25);
  set.kettle = at(kettle(), -0.37, -0.15); set.kettle.position[1] += 0.018; set.kettle.home[1] += 0.018;
  set.cup = at(milkCup(), -0.22, -0.17); set.cup.position[1] += 0.018; set.cup.home[1] += 0.018;
  // revisione 04/12: oggetti piccoli più grandi e più raccolti, meno spazio vuoto sul tavolo
  const big = (n, k) => { n.scale = [k, k, k]; n.k = k; return n; };
  set.chasen = big(at(chasen(), 0.1, -0.15), 1.6);
  set.bowl = big(at(chawan(), -0.02, 0.04), 1.4);
  set.spoon = big(at(chashaku(), 0.14, 0.06, 0.15), 1.5); set.spoon.position[1] += 0.004;
  set.jug = big(at(milkJug(), 0.28, -0.12), 1.6);
  set.tin = big(at(matchaTin(), 0.27, 0.1), 1.4);
  set.linen = at(linen(), -0.36, 0.2, 0.4);
  return set;
}

// ---------- Fig. c7–c9: minigioco del matcha ----------
async function matchaGame(ctx, set) {
  const { room, tween, anims } = ctx;
  glEl().classList.remove('blur');
  topView(room, set);
  const u = ui(); u.innerHTML = '';
  const obj = el('<div class="objective pop">Prepara il matcha seguendo la procedura corretta</div>'); u.appendChild(obj);
  const picks = [['tin', set.tin, 0.07], ['kettle', set.kettle, 0.07], ['chasen', set.chasen, 0.08], ['cup', set.cup, 0.05], ['bowl', set.bowl, 0.055], ['spoon', set.spoon, 0.015], ['jug', set.jug, 0.06]];
  // tocco su un oggetto del tavolo: solo quello giusto parte, gli altri tremano (shake) e non succede nulla
  if (location.search.includes('lowres')) window.__homeTap = (id) => { const n = picks.find(p => p[0] === id); const s = toStage([n[1].position[0], n[1].position[1] + n[2], n[1].position[2]], room.camera), r = stageEl().getBoundingClientRect(), k = r.width / STAGE_W; return { x: r.left + s.x * k, y: r.top + s.y * k }; };
  const pick = (want) => new Promise((res) => {
    const layer = el('<div class="tap-layer"></div>'); u.appendChild(layer);
    layer.addEventListener('pointerdown', (e) => {
      const p = stagePt(e); let best = null, bd = 1e9;
      for (const [id, n, h] of picks) { const s = toStage([n.position[0], n.position[1] + h, n.position[2]], room.camera); const d = Math.hypot(s.x - p.x, s.y - p.y); if (d < 120 && d < bd) { bd = d; best = [id, n]; } }
      if (!best) return;
      if (best[0] === want) { layer.remove(); res(); return; }
      shake(best[1]);
    });
  });
  const shake = (n) => { const r0 = n.rotation.slice(); let t = 0; const f = (dt) => { t += dt; n.rotation = [r0[0], r0[1] + Math.sin(t * 40) * 0.25 * (1 - t / 0.45), r0[2]]; if (t >= 0.45) { n.rotation = r0; anims.delete(f); } }; anims.add(f); };
  const B = set.bowl.position;
  // FASE 1 – matcha in polvere: il cucchiaino lo versa nella ciotolina
  await pick('tin');
  sfx('latta');   // il coperchio della latta si apre
  await tween(400, (e) => { set.tin.lid.position = [0.045 + e * 0.07, 0, 0.03 + e * 0.04]; });
  for (let k = 0; k < 2; k++) {
    const sp = set.spoon, T = set.tin.position, home = sp.home;
    await tween(450, (e) => { sp.position = lerp3(home, [T[0], T[1] + 0.14, T[2] + 0.1], e); sp.rotation = [0, lerp(0.15, 0, e), 0]; });
    await tween(250, (e) => { sp.position[1] = T[1] + 0.14 - e * 0.03; });
    sp.scoop.visible = true;
    await tween(500, (e) => { sp.position = lerp3([T[0], T[1] + 0.11, T[2] + 0.1], [B[0], B[1] + 0.14, B[2] + 0.1], e); });
    sfx('polvere', 0.1);   // la polvere scende nella ciotolina
    await tween(300, (e) => { sp.rotation = [0, 0, e * 1.2]; });
    sp.scoop.visible = false;
    const s0 = set.bowl.powder.scale[0];
    await tween(300, (e) => { const s = lerp(s0, 0.016 + k * 0.006, e); set.bowl.powder.scale = [s, s * 0.45, s]; });
    await tween(250, (e) => { sp.rotation = [0, 0, 1.2 * (1 - e)]; });
    if (k === 1) await tween(450, (e) => { sp.position = lerp3([B[0], B[1] + 0.14, B[2] + 0.1], home, e); sp.rotation = [0, 0.15 * e, 0]; });
  }
  sfx('latta', 0.25);   // il coperchio si richiude
  await tween(300, (e) => { set.tin.lid.position = [0.115 - e * 0.07, 0, 0.07 - e * 0.04]; });
  // FASE 2 – acqua calda versata sulla polvere
  await pick('kettle');
  const K = set.kettle, kh = K.home.slice(), over = [B[0] - 0.13, B[1] + 0.16, B[2]];
  await tween(600, (e) => { K.position = lerp3(kh, over, e); });
  const stream = mesh(cylinder(0.004, 0.004, 1, 8), mat('#cfe7f1', { opacity: 0.7 }), false); stream.visible = false; room.level.root.add(stream);
  await tween(350, (e) => { K.rotation = [0, 0, -0.75 * e]; });
  stream.visible = true;
  set.bowl.lumps.forEach(L => { L.n.visible = true; L.n.scale = [0.006, 0.004, 0.006]; });
  pour(1.4, 'acqua');   // acqua calda dal bollitore
  await tween(1400, (e) => {
    const sx = over[0] + 0.1, top = over[1] + 0.05, bot = B[1] + 0.02 + e * 0.03;
    stream.position = [sx, bot, B[2]]; stream.scale = [1, top - bot, 1];
    set.bowl.setLevel(0.75 * e); const s = 0.022 * (1 - e); set.bowl.powder.scale = [s, s * 0.45, s];
    K.water.scale = [1, 1 - 0.3 * e, 1];
  });
  stream.visible = false;
  await tween(300, (e) => { K.rotation = [0, 0, -0.75 * (1 - e)]; });
  await tween(600, (e) => { K.position = lerp3(over, kh, e); });
  // FASE 3 – il chasen segue il dito: sfregando avanti e indietro i grumi spariscono
  await pick('chasen');
  await whisk(ctx, set.chasen, set.bowl.position, set.bowl.level * set.bowl.k, (p) => {
    set.bowl.lumps.forEach((L, i) => { L.n.visible = i / set.bowl.lumps.length >= p; });
    set.bowl.liquid.mesh.mat = mat(mixHex('#5f8f2c', '#86b83c', Math.round(p * 8) / 8), { rough: 0.4, spec: 0.2 });
    set.bowl.foam.visible = p > 0.1; const r = set.bowl.liquid.scale[0] * (0.3 + 0.66 * p); set.bowl.foam.scale = [r, 1, r];
  }, 1.5, 'nella ciotolina', 0.06);
  // FASE 4 – la ciotola si solleva e versa il matcha nella tazza con il latte
  const C = set.cup.position, bh = set.bowl.home.slice(), bOver = [C[0] + 0.15, C[1] + 0.17, C[2]];
  await tween(700, (e) => { set.bowl.position = lerp3(bh, bOver, e); });
  stream.mesh.mat = mat('#86b83c', { opacity: 0.9 }); stream.visible = false;
  await tween(400, (e) => { set.bowl.rotation = [0, 0, 1.0 * e]; });
  stream.visible = true;
  pour(1.4, 'matcha');   // il matcha scende nella tazza con il latte
  await tween(1400, (e) => {
    const top = bOver[1] + 0.03, bot = C[1] + set.cup.level;
    stream.position = [bOver[0] - 0.1, bot, C[2]]; stream.scale = [1.4, top - bot, 1.4];
    set.bowl.setLevel(0.75 * (1 - e)); set.bowl.foam.visible = e < 0.8;
    const s = Math.min(1, e * 1.2); set.cup.green.scale = [s, 1, s];
    set.cup.setTop(0.06 + 0.012 * e);
  });
  stream.visible = false; room.level.root.remove(stream);
  await tween(400, (e) => { set.bowl.rotation = [0, 0, 1.0 * (1 - e)]; });
  const bAside = [ISL[0] - 0.16, ISL[1], ISL[2] + 0.12];   // la ciotolina si appoggia di lato, così la tazza va al centro
  await tween(700, (e) => { set.bowl.position = lerp3(bOver, bAside, e); });
  sfx('tazza');
  // FASE 5 – la tazza si sposta al centro e si mescola con il cucchiaino di legno: matcha e latte si amalgamano
  const cHome = set.cup.position.slice(), cMid = [ISL[0] + 0.02, ISL[1], ISL[2] - 0.03];
  await tween(800, (e) => { set.cup.position = lerp3(cHome, cMid, e); });
  sfx('tazza');
  set.spoon.homeRot = [0, 0.15, 0];
  await whisk(ctx, set.spoon, set.cup.position, 0, (p) => {
    set.cup.milk.mesh.mat = mat(mixHex('#fbf8f2', '#b9d47f', Math.round(p * 8) / 8), { rough: 0.5 });
    const s = 1 - p; set.cup.green.scale = [s, 1, s];
    set.cup.art.visible = p > 0.95;
  }, 1.1, 'nella tazza', 0.022, set.cup.position[1] + set.cup.level + 0.05, [-1.2, 0, 0]);
  set.cup.art.visible = true;
  obj.remove();
  // COMPLETAMENTO – la tazza al centro con una leggera animazione di vapore
  const c0 = set.cup.position.slice(), cTo = [ISL[0], ISL[1] + 0.18, ISL[2] + 0.03];
  await tween(900, (e) => { set.cup.position = lerp3(c0, cTo, e); set.cup.rotation = [0, -0.6 * e, 0]; });
  const steam = [];
  for (let i = 0; i < 9; i++) { const s = mesh(sphere(12, 8), mat('#ffffff', { opacity: 0.35, unlit: true }), false); room.level.root.add(s); steam.push({ s, ph: i / 9 }); }
  const st = (dt) => { for (const v of steam) { v.ph = (v.ph + dt * 0.35) % 1; const k = v.ph; v.s.position = [cTo[0] + Math.sin(k * 9 + v.ph * 20) * 0.012, cTo[1] + 0.08 + k * 0.16, cTo[2] + Math.cos(k * 7) * 0.01]; const r = 0.008 + k * 0.022; v.s.scale = [r, r, r]; v.s.visible = k < 0.92; } };
  anims.add(st);
  await wait(2600);
  setFlag('scena2.matcha', true);
  // ---------- Fig. c11–c12: Giulia ----------
  let talk;
  await fadeToWhite(() => { glEl().classList.add('blur'); talk = new GiuliaTalk(ui()); });
  await talk.enter();
  await talk.say(`${g('Girl', 'Boy', 'Bestie')}, questo matcha è semplicemente perfetto!`, 1);
  await talk.say('Prima di gustarlo, dovrai ricreare la mia yogurt bowl diventata virale!', 1, 'PREPARA LA BOWL');
  anims.delete(st); steam.forEach(v => room.level.root.remove(v.s));
  ctx.matchaCup = set.cup; ctx.set = set;
  await fadeToWhite(() => { talk.remove(); });
}
function mixHex(a, b, t) { const A = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), B = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16)); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
// punto del piano orizzontale y = h sotto il dito
function groundPoint(cam, p, h) {
  const a = cam.position, b = screenPoint(cam, p.x, p.y, 1), d = norm(sub(b, a));
  const t = (h - a[1]) / (d[1] || -1e-6); return [a[0] + d[0] * t, h, a[2] + d[2] * t];
}
// il frustino segue il dito; il progresso cresce con i movimenti rapidi avanti e indietro
function whisk(ctx, tool, center, level, onProgress, need, where, rad = 0.045, yTool = null, rot0 = [0, 0, 0]) {
  const { room, tween, anims } = ctx;
  return new Promise(async (done) => {
    const home = tool.home.slice(), h = yTool ?? (center[1] + 0.004 + level * 0.034);
    const from0 = tool.position.slice();
    const r0 = tool.rotation.slice();
    await tween(600, (e) => { tool.position = lerp3(from0, [center[0], h + 0.004, center[2]], e); tool.rotation = lerp3(r0, rot0, e); });
    const hint = el(`<div class="whisk-hint"><div class="lbl">Sfrega il dito avanti e indietro per mescolare ${where}</div></div>`);
    ui().appendChild(hint);
    hint.style.left = '960px'; hint.style.top = '700px';
    const fill = { style: {} };
    let prog = 0, last = null, id = null, dir = 0, flips = 0, wob = 0;
    const layer = el('<div class="tap-layer"></div>'); ui().appendChild(layer);
    const move = (e) => {
      if (e.pointerId !== id) return;
      const q = groundPoint(room.camera, stagePt(e), h);
      let dx = q[0] - center[0], dz = q[2] - center[2]; const l = Math.hypot(dx, dz); if (l > rad) { dx *= rad / l; dz *= rad / l; }
      const np = [center[0] + dx, h + 0.004, center[2] + dz];
      if (last) {
        const d = Math.hypot(np[0] - last[0], np[2] - last[2]), sx = Math.sign(np[0] - last[0]);
        if (sx && sx !== dir) { flips++; dir = sx; }
        prog = Math.min(1, prog + d / need * (flips > 2 ? 1 : 0.5));
      }
      last = np; tool.position = np; wob += 0.3; tool.rotation = [rot0[0] + Math.sin(wob) * 0.15, rot0[1], rot0[2] + Math.cos(wob) * 0.15];
      fill.style.width = (prog * 100) + '%'; onProgress(prog);
      if (flips > 2 && prog > 0.04) hint.classList.add('fade');   // movimento giusto (avanti e indietro): la scritta si dissolve
      if (prog >= 1) finish();
    };
    const mode = where === 'nella tazza' ? 'cucchiaio' : 'chasen';   // chasen nella ciotolina, cucchiaino nella tazza
    layer.addEventListener('pointerdown', (e) => { id = e.pointerId; last = null; layer.setPointerCapture(id); rubStart(mode); move(e); });
    layer.addEventListener('pointermove', (e) => { if (e.pointerId === id) { const p = stagePt(e); rubMove(p.x, p.y); } move(e); });
    layer.addEventListener('pointerup', () => { id = null; rubEnd(); });
    let fin = false;
    const finish = async () => { if (fin) return; fin = true; rubEnd(); layer.remove(); hint.classList.add('fade'); onProgress(1); await wait(500); setTimeout(() => hint.remove(), 900); const from = tool.position.slice(), rf = tool.rotation.slice(), rh = tool.homeRot || [0, 0, 0]; await tween(600, (e) => { tool.position = lerp3(from, home, e); tool.rotation = lerp3(rf, rh, e); }); done(); };
    if (window.__autoWhisk) { let t = 0; const f = (dt) => { t += dt; prog = Math.min(1, t / 1.2); onProgress(prog); fill.style.width = prog * 100 + '%'; if (prog > 0.06) hint.classList.add('fade'); tool.position = [center[0] + Math.sin(t * 20) * rad * 0.7, h + 0.004, center[2]]; if (prog >= 1) { anims.delete(f); finish(); } }; anims.add(f); }
  });
}

// ---------- Fig. c13–c14: la yogurt bowl da ricreare ----------
async function bowlPart(ctx) {
  const { hud } = ctx;
  let s;
  await fadeToWhite(() => { glEl().classList.remove('blur'); ui().innerHTML = ''; s = el(`<div class="screen bowlgame">
      <div class="ref-card"><div class="tag">BOWL DI GIULIA</div></div>
      <div class="my-tag">COMPONI LA TUA BOWL</div>
      <div class="bg-hint top">Osserva la foto e trascina gli ingredienti nella bowl</div>
      <div class="ing-labels"></div>
      <button class="btn ghost bg-ok">CONFERMA</button></div>`); ui().appendChild(s); });
  const st = new Stage3D(s, { className: 'stage3d bowl3d' });
  const top = (n) => { n.rotation = [Math.PI / 2 - 0.22, 0, 0]; return n; };   // ciotole viste dall'alto (leggermente inclinate)
  // foto di riferimento: la bowl di Giulia
  const ref = top(yogurtBowl(Object.fromEntries(BOWL_INGREDIENTS.map(i => [i.id, i.x]))));
  ref.position = st.at(370, 470); ref.scale = [1.85, 1.85, 1.85]; st.root.add(ref);
  // la bowl della giocatrice (solo yogurt)
  const BC = { x: 1155, y: 470 }, BR = 220;
  const mine = top(yogurtBowl({})); mine.position = st.at(BC.x, BC.y); mine.scale = [BR / 100, BR / 100, BR / 100]; st.root.add(mine);
  // mucchietti degli ingredienti
  const PILES = { fragole: [770, 330], mirtilli: [770, 600], chia: [770, 850], mandorle: [1560, 330], banana: [1560, 600] };
  const labels = s.querySelector('.ing-labels');
  const piles = {};
  for (const it of BOWL_INGREDIENTS) {
    const [x, y] = PILES[it.id], n = top(pile(it.id)); n.position = st.at(x, y); n.scale = [1.9, 1.9, 1.9]; st.root.add(n); piles[it.id] = n;
    labels.appendChild(el(`<span style="left:${x}px;top:${y + 115}px">${it.name}</span>`));
  }
  const placed = {};
  const ok = s.querySelector('.bg-ok');
  let drag = null;
  s.addEventListener('pointerdown', (e) => {
    const p = stagePt(e);
    let id = Object.keys(PILES).find(k => Math.hypot(PILES[k][0] - p.x, PILES[k][1] - p.y) < 110);
    // si può anche spostare una fila già messa nella bowl
    if (!id && Math.hypot(p.x - BC.x, p.y - BC.y) < BR) { let bd = 1e9; for (const [k, x] of Object.entries(placed)) { const d = Math.abs(BC.x + x * BR - p.x); if (d < 45 && d < bd) { bd = d; id = k; } } }
    if (!id) return;
    const ghost = top(pile(id)); ghost.scale = [1.4, 1.4, 1.4]; ghost.position = st.at(p.x, p.y); st.root.add(ghost);
    drag = { id, ghost, pid: e.pointerId }; s.setPointerCapture(e.pointerId); sfx('pick');
  });
  s.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.pid) return; const p = stagePt(e); drag.ghost.position = st.at(p.x, p.y); drag.ghost.position[2] = 1; });
  const drop = (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    const p = stagePt(e), { id, ghost } = drag; drag = null; st.root.remove(ghost);
    if (Math.hypot(p.x - BC.x, p.y - BC.y) < BR * 1.05) sfx('topping');
    if (Math.hypot(p.x - BC.x, p.y - BC.y) < BR * 1.05) placed[id] = Math.max(-0.82, Math.min(0.82, (p.x - BC.x) / BR));
    else delete placed[id];
    mine.setPlaced(placed);
    const all = BOWL_INGREDIENTS.every(i => placed[i.id] != null);
    if (all && ok.classList.contains('ghost')) ok.classList.add('pop');
    ok.classList.toggle('ghost', !all);
  };
  s.addEventListener('pointerup', drop); s.addEventListener('pointercancel', drop);
  let t = 0; st.ticks.add((dt) => { t += dt; for (const n of Object.values(piles)) n.rotation = [Math.PI / 2 - 0.22, 0, Math.sin(t + n.position[0]) * 0.05]; });
  if (window.__autoBowl) { Object.assign(placed, window.__autoBowl); mine.setPlaced(placed); ok.classList.remove('ghost'); }
  await new Promise(r => ok.addEventListener('click', r, { once: true }));
  // percentuale di somiglianza (Fig. c14)
  const sim = bowlSimilarity(placed), pct = Math.round(sim * 100);
  setFlag('scena2.bowl', { somiglianza: pct, posizioni: { ...placed } });
  await fadeToWhite(() => {
    st.root.clear(); s.innerHTML = `<div class="sim"><b>0%</b><span>somiglianza</span></div>`;
    const b = top(yogurtBowl(placed)); b.position = st.at(960, 600); b.scale = [2.6, 2.6, 2.6]; st.root.add(b);
    const sp = spoon(); sp.rotation = [Math.PI / 2 - 0.22, 0, 0]; sp.position = st.at(1390, 600); sp.scale = [11, 11, 11]; st.root.add(sp);
    s.appendChild(st.canvas);
  });
  const num = s.querySelector('.sim b');
  for (let k = 0; k <= 30; k++) { num.textContent = Math.round(pct * k / 30) + '%'; await wait(30); }
  await wait(2400);
  await fadeToWhite(() => { st.dispose(); s.remove(); });
  return placed;
}

// ---------- Fig. c15–c17: foto con il telefono, pubblicazione e like ----------
async function photoPart(ctx, placed, sim) {
  const { room, hud, tween, anims } = ctx;
  const root = room.level.root;
  // sul tavolo restano la bowl, il matcha e il cucchiaio (come nella Fig. c15)
  const set = ctx.set || {};
  for (const k of ['kettle', 'chasen', 'bowl', 'spoon', 'jug', 'tin', 'tray', 'linen']) if (set[k]) set[k].visible = false;
  const cup = ctx.matchaCup || milkCup(); if (!ctx.matchaCup) { cup.setTop(0.072); cup.milk.mesh.mat = mat('#b9d47f'); cup.green.scale = [0, 1, 0]; cup.art.visible = true; root.add(cup); }
  cup.position = [ISL[0] - 0.24, ISL[1], ISL[2] - 0.05]; cup.rotation = [0, -0.6, 0];
  const bowl = yogurtBowl(placed); bowl.scale = [0.085, 0.085, 0.085]; bowl.position = [ISL[0], ISL[1] + 0.034, ISL[2]]; root.add(bowl);
  const sp = spoon(); sp.position = [ISL[0] + 0.19, ISL[1] + 0.004, ISL[2]]; sp.rotation = [0, 0.1, 0]; root.add(sp);
  ctx.breakfast = { bowl, cup, sp };
  const off = [0.2, 0.1];
  glEl().classList.remove('blur');
  topView(room, null, off, 0.85); room.shot.fov = 40;
  // telefono orizzontale: cornice 3D, schermo trasparente (si vede il tavolo), fuori dallo schermo tutto attenuato
  const SW = 1040, SH = 560, cx = 960, cy = 560;
  const view = el(`<div class="cam-ui"><div class="cam-dim" style="left:${cx - SW / 2 - 36}px;top:${cy - SH / 2 - 36}px;width:${SW + 72}px;height:${SH + 72}px"></div>
    <div class="cam-scr" style="left:${cx - SW / 2}px;top:${cy - SH / 2}px;width:${SW}px;height:${SH}px"><div class="cam-grid"></div><button class="shoot">SCATTA</button></div>
    <div class="cam-hint top">Trascina il dito per inquadrare la tua colazione</div></div>`);
  ui().appendChild(view);
  const scr = view.querySelector('.cam-scr');
  // trascinare il dito sposta il telefono (l'inquadratura)
  let drag = null; const cam0 = { pos: room.shot.pos.slice(), target: room.shot.target.slice() }, pan = [off[0], off[1]];
  scr.addEventListener('pointerdown', (e) => { if (e.target.closest('.shoot')) return; drag = { id: e.pointerId, p: stagePt(e) }; scr.setPointerCapture(e.pointerId); });
  scr.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = stagePt(e), mpp = 2 * 0.85 * Math.tan(room.shot.fov * Math.PI / 360) / STAGE_H;
    pan[0] = Math.max(-0.45, Math.min(0.45, pan[0] - (p.x - drag.p.x) * mpp)); pan[1] = Math.max(-0.3, Math.min(0.3, pan[1] - (p.y - drag.p.y) * mpp)); drag.p = p;
    const c = [ISL[0] + pan[0], ISL[1], ISL[2] + pan[1]];
    room.shot.pos = [c[0], c[1] + 0.85, c[2] + 0.06]; room.shot.target = c;
  });
  scr.addEventListener('pointerup', () => { drag = null; });
  if (window.__autoPhoto) { pan[0] = pan[1] = 0; const c = [ISL[0], ISL[1], ISL[2]]; room.shot.pos = [c[0], c[1] + 0.85, c[2] + 0.06]; room.shot.target = c; }
  await new Promise(r => view.querySelector('.shoot').addEventListener('click', r, { once: true }));
  // scatto: flash e anteprima
  await wait(250);
  const gl = glEl(), k = gl.width / STAGE_W, shot = document.createElement('canvas'); shot.width = Math.round(SW * k); shot.height = Math.round(SH * k);
  shot.getContext('2d').drawImage(gl, (cx - SW / 2) * k, (cy - SH / 2) * k, SW * k, SH * k, 0, 0, shot.width, shot.height);
  const url = shot.toDataURL('image/jpeg', 0.85);
  const fl = el('<div class="flash-white"></div>'); stageEl().appendChild(fl); setTimeout(() => fl.remove(), 900);
  scr.innerHTML = `<img class="cam-shot" src="${url}" alt="">`;
  view.querySelector('.cam-hint').remove();
  const choice = el(`<div class="cam-choice"><button class="btn" data-a="pub">PUBBLICA</button><button class="btn" data-a="no">NON PUBBLICARE</button></div>`);
  view.appendChild(choice);
  const pub = await new Promise(r => choice.querySelectorAll('.btn').forEach(b => b.addEventListener('click', () => r(b.dataset.a === 'pub'), { once: true })));
  const likes = pub ? Math.round(250 * sim) : 0, approval = pub ? approvalPts(sim) : 0;
  setFlag('scena2.post', { pubblicato: pub, like: likes, somiglianza: Math.round(sim * 100) });
  if (pub) {
    // Fig. c17: post pubblicato, cuore con i like e cuori che volano
    let st;
    await fadeToWhite(() => {
      view.remove(); gl.classList.add('blur');
      const p = el(`<div class="posted"><div class="pf"><h3>POST PUBBLICATO!</h3><p>La tua colazione è online</p><div class="heart"><svg viewBox="0 0 200 180"><path d="M100 172 C38 128 6 96 6 58 C6 28 28 8 56 8 C76 8 92 20 100 36 C108 20 124 8 144 8 C172 8 194 28 194 58 C194 96 162 128 100 172Z" fill="#ef85a0"/></svg><b>0</b></div><p class="lk">Mi piace ricevuti</p></div></div>`);
      ui().appendChild(p);
      st = new Stage3D(ui(), { className: 'stage3d hearts' });
      const hg = heartGeo(0.25), hearts = [];
      for (let i = 0; i < 14; i++) { const h = mesh(hg, mat('#ef85a0', { rough: 0.4, spec: 0.3, shin: 40, double: true }), false); st.root.add(h); hearts.push({ h, x: (i % 7) / 6 * 16 - 8 + (i > 6 ? 0.8 : 0), ph: i * 0.37 }); }
      let t = 0; st.ticks.add((dt) => { t += dt; for (const v of hearts) { const k = (t * 0.18 + v.ph) % 1, s = 0.35 + 0.2 * Math.sin(v.ph * 9); v.h.position = [v.x + Math.sin(t + v.ph * 7) * 0.4, -6 + k * 12, -1]; v.h.rotation = [0, Math.sin(t * 2 + v.ph) * 0.6, Math.sin(t + v.ph) * 0.3]; v.h.scale = [s, s, s]; } });
    });
    const num = ui().querySelector('.posted .heart b');
    for (let i = 0; i <= 25; i++) { num.textContent = Math.round(likes * i / 25); await wait(40); }
    await postComments(ui(), 'bowl', levelOf(sim));
    changeVar('approvazione', approval);
    await wait(2600);
    await fadeToWhite(() => { st.dispose(); ui().innerHTML = ''; });
  } else {
    await fadeToWhite(() => { view.remove(); ui().innerHTML = ''; gl.classList.add('blur'); });
  }
  // feedback di Giulia
  const talk = new GiuliaTalk(ui());
  await talk.enter();
  await talk.say(pub ? `OMG ${nick()}! È venuta benissimo! La community adorerà la tua breakfast bowl!` : `Non la pubblichi? Peccato ${nick()}! Era davvero carina…`, 1);
  ctx.talk = talk;
}

// ---------- la protagonista gusta la colazione: inquadratura dalla vita in su, testa felice e stelline (nessun movimento delle braccia) ----------
async function enjoy(ctx, placed) {
  const { room, anims } = ctx, root = room.level.root, b = ctx.breakfast;
  const P = [0.35, 0, -1.25];
  await fadeToWhite(() => {
    ctx.talk?.remove(); ctx.talk = null; glEl().classList.remove('blur'); ui().innerHTML = '';
    room.avatar.root.visible = true; room.avatar.setPose(null); room.avatar.dropProps?.();
    room.place(P, 0);
    b.bowl.position = [P[0] + 0.05, ISL[1] + 0.034, ISL[2] - 0.2]; b.cup.position = [P[0] - 0.2, ISL[1], ISL[2] - 0.18]; b.sp.position = [P[0] + 0.25, ISL[1] + 0.004, ISL[2] - 0.2];
    room.shot = { pos: [P[0] - 0.1, 1.5, 0.75], target: [P[0], 1.17, -1.2], fov: 40, snap: true };
  });
  const sg = heartGeo(0.3), stars = [];   // cuori intorno al viso, testa ferma
  for (let i = 0; i < 9; i++) { const s = mesh(sg, mat(['#ef85a0', '#e8506b', '#f6b8c6'][i % 3], { rough: 0.4, spec: 0.3, shin: 40, double: true }), false); s.scale = [0, 0, 0]; root.add(s); stars.push({ s, ph: i / 9 * Math.PI * 2, h: 1.35 + (i % 3) * 0.14 }); }
  let t = 0; const f = (dt) => { t += dt; for (const v of stars) { const a = v.ph + t * 0.9, k = Math.min(1, t * 1.5) * (0.8 + 0.2 * Math.sin(t * 4 + v.ph)), sc = 0.05 * k; v.s.position = [P[0] + Math.cos(a) * 0.32, v.h + Math.sin(t * 2 + v.ph) * 0.04, P[2] + Math.sin(a) * 0.32 * 0.6]; v.s.rotation = [0, t * 2 + v.ph, 0]; v.s.scale = [sc, sc, sc]; } };
  anims.add(f);
  await wait(4500);
  anims.delete(f); stars.forEach(v => root.remove(v.s));
}

// ---------- l'esperta Laura e il questionario ----------
async function lauraAndQuiz(ctx, onDone) {
  const { room, hud } = ctx;
  state.checkpoint = 'scene2bq'; save();
  let talk;
  await fadeToWhite(() => { ui().innerHTML = ''; glEl().classList.add('blur'); room.avatar.root.visible = false; room.shot = { pos: [-0.2, 1.55, 2.2], target: [0.15, 1.15, -1.0], fov: 50, snap: true }; talk = new GiuliaTalk(ui(), { who: 'LAURA', cfg: LAURA, theme: 'laura' }); });
  await talk.enter();
  await talk.say('Ciao, sono Laura! Vorrei farti qualche domanda sulle tue abitudini alimentari. Non ci sono risposte giuste o sbagliate.', 1, 'INIZIA');
  let q;
  await fadeToWhite(() => { talk.remove(); hud.show(false); setView(null); glEl().classList.remove('blur'); ui().innerHTML = ''; q = runChoiceQuiz(ui(), QUIZ_B); });
  const answers = await q;
  setFlag('scena2.questionarioCasa', answers);
  await fadeToWhite(() => { ui().innerHTML = ''; state.checkpoint = 'scene3'; save(); onDone?.(); });
}
const QUIZ_B = [
  { key: 'contenutiSocial', title: 'Quanto spesso ti capita di guardare contenuti sui social dedicati a colazioni e ricette?', opts: ['Ogni giorno', 'Più volte alla settimana', 'Occasionalmente', 'Mai'] },
  { key: 'ricetteSalvate', title: 'Ti è mai capitato di salvare una ricetta per provarla dopo averla vista sui social?', opts: ['Spesso', 'Qualche volta', 'Raramente', 'Mai'] },
  { key: 'fedeltaRicetta', title: 'Quando prepari una colazione seguendo una ricetta online, quanto rispetti quella originale?', opts: ['Cerco di replicarla il più fedelmente possibile', 'Seguo la ricetta, ma cambio qualcosa', 'Prendo solo qualche spunto', 'La modifico completamente'] },
];
