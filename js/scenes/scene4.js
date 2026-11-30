// SCENA 4 – PRANZO: composizione del pasto
// Cucina → Giulia «Okay girlie, è il momento di preparare un pranzo super aesthetic!…» → la protagonista raggiunge la penisola
// → vista dall'alto (Fig. 1–8): 4 scelte (pane, secondo, terzo, quarto alimento) trascinando l'alimento sul piatto
// → Fig. 9–10: «Rendi la tavola più aesthetic» (bicchiere, tovagliolo, posate, vasetto di fiori) → Fig. 11 «Trova l'inquadratura perfetta!»
// → Fig. 12: fotocamera del telefono (spostare e avvicinare/allontanare), SCATTA → Fig. 13–16: filtri (Naturale, Toni caldi, Drammatico) con lo swipe verticale
// → resta solo la foto, Giulia commenta in base agli alimenti non aesthetic → PUBBLICA / NON PUBBLICARE → like e Approvazione online
// → la protagonista mangia il toast (nessun dialogo) → Laura «Vorrei farti qualche altra domanda sulle tue abitudini.» → questionario → Scena 5.
import { state, save, g, changeVar, setFlag } from '../state.js';
import { el, wait as rawWait, fadeToWhite, STAGE_W, STAGE_H } from '../stage.js';
import { setView, toStage } from '../engine.js';
import { RoomView } from '../views.js';
import { homeLook } from '../avatar3d.js';
import { Node, Camera, mesh, mat, norm, sub } from '../m3d.js';
import { Stage3D, screenPoint } from '../overlay3d.js';
import { GiuliaTalk } from '../dialogue.js';
import { buildKitchen } from '../scene2world.js';
import { tableZone } from '../world.js';
import { heartGeo } from '../homeBreakfast.js';
import { postComments } from '../postComments.js';
import { runChoiceQuiz } from './questionnaire.js';
import { WorldTalk } from './scene2.js';
import { DINING, addDiningTable, lunchPlate, PLATE_R, FOOD, NOT_AESTHETIC, choiceTile, waterGlass, napkin, fork, flowerVase } from '../scene4world.js';

const ui = () => document.getElementById('ui');
const glEl = () => document.getElementById('gl');
const stageEl = () => document.getElementById('stage');
const nick = () => g('girlie', 'boy', 'bestie');
const LAURA = { model: 'laura', base: 'F' };
const me = () => ({ name: (state.name || 'TU').toUpperCase(), color: 'var(--pink)' });
let alive = { on: true };
const cleanups = new Set();
export function abortScene4() { alive.on = false; cleanups.forEach(f => { try { f(); } catch (e) {} }); cleanups.clear(); }
const wait = (ms) => { const a = alive; return new Promise(r => rawWait(ms).then(() => a.on && r())); };
function stagePt(e) { const r = stageEl().getBoundingClientRect(), s = r.width / STAGE_W; return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s }; }
const lerp = (a, b, t) => a + (b - a) * t;
const lerp3 = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);
const ease = (t) => t * t * (3 - 2 * t);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// le quattro scelte (Fig. 1–8): etichette come nelle figure
export const CHOICES = [
  { key: 'pane', prompt: 'Scegli il pane per il tuo pranzo.', opts: [{ id: 'normale', name: 'Pane normale' }, { id: 'integrale', name: 'Pane integrale' }] },
  { key: 'secondo', prompt: 'Scegli quale alimento aggiungere al tuo piatto.', opts: [{ id: 'avocado', name: 'Avocado' }, { id: 'bacon', name: 'Bacon' }] },
  { key: 'terzo', prompt: 'Scegli quale alimento aggiungere al tuo piatto.', opts: [{ id: 'uovo', name: 'Uovo' }, { id: 'salmone', name: 'Salmone' }] },
  { key: 'quarto', prompt: 'Scegli quale alimento aggiungere al tuo piatto.', opts: [{ id: 'cheddar', name: 'Cheddar' }, { id: 'feta', name: 'Feta' }] },
];
// nomi con l'articolo per le frasi di Giulia
const WITH_ART = { normale: 'il pane normale', bacon: 'il bacon', uovo: "l'uovo", cheddar: 'il cheddar' };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const list = (a) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
// fasce: 0–1, 2, 3, 4 alimenti non aesthetic → like, Approvazione online e quantità di cuori
const LIKES = [250, 230, 170, 90, 30];
const APPROVAL = [20, 17, 12, 7, 4];   // punti 0–100 per 0, 1, 2, 3, 4 alimenti non aesthetic
const HEARTS = [30, 30, 16, 8, 3];
export function giuliaFeedback(bad, filtro = null) {
  const n = bad.length, names = bad.map(id => WITH_ART[id]);
  // con il filtro BIANCO E NERO non si parla di colori
  if (n <= 1) return filtro === 'biancoenero' ? `Omg ${nick()}! È super aesthetic! Hai scelto proprio gli ingredienti giusti, il bianco e nero lo rende ancora più elegante!` : `Omg ${nick()}! È super aesthetic! Hai scelto proprio gli ingredienti giusti, i colori stanno benissimo insieme!`;
  if (n === 2) return `Not bad ${nick()}! Il piatto è davvero carino, anche se ${list(names)} lo rendono un pochino meno aesthetic!`;
  if (n === 3) return `Oh ${nick()}! ${cap(list(names))} insieme non sono proprio il massimo per un piatto aesthetic… Però ci hai provato!`;
  return `Oh ${nick()}… forse hai esagerato un po' con gli ingredienti! ${cap(list(names))} non rendono proprio il piatto instagrammabile!`;
}

// filtri della foto (Fig. 14–16): filtro CSS + velatura colorata (uguale sull'anteprima e sulla foto salvata)
const FILTERS = [
  { id: 'naturale', name: 'NATURALE', css: 'none', tint: null },
  { id: 'caldi', name: 'TONI CALDI', css: 'sepia(.25) saturate(1.25) brightness(1.04)', tint: 'rgba(255,214,120,.38)' },
  { id: 'drammatico', name: 'DRAMMATICO', css: 'contrast(1.25) saturate(.55) brightness(.86)', tint: 'rgba(70,98,128,.42)' },
  { id: 'biancoenero', name: 'BIANCO E NERO', css: 'grayscale(1)', tint: null },   // revisione 30/11: foto interamente in scala di grigi
];

export async function runScene4({ hud, controls, bindRoom, onDone }) {
  alive = { on: true };
  const resumeQuiz = state.checkpoint === 'scene4q';
  if (!resumeQuiz) { state.checkpoint = 'scene4'; save(); }
  const room = new RoomView(homeLook(state.avatar), buildKitchen);
  const table = addDiningTable(room.level);
  bindRoom?.(room); room.controls = controls; room.paused = true;
  setView(room);
  hud.show(true); controls.show(false); controls.setLabels?.(); ui().innerHTML = '';
  const anims = new Set();
  room.extraTick = (dt) => anims.forEach(f => f(dt));
  const tween = (ms, fn) => new Promise((res) => { let t = 0; const f = (dt) => { t = Math.min(1, t + dt * 1000 / ms); fn(ease(t), t); if (t >= 1) { anims.delete(f); res(); } }; anims.add(f); });
  const ctx = { room, hud, controls, anims, tween, table };
  const dbg = (location.hash.match(/#s4:(\w+)/) || [])[1];   // prove: #s4:scelte, #s4:tavola, #s4:foto, #s4:cuori, #s4:quiz
  if (location.search.includes('lowres') || dbg) { window.__s4 = ctx; window.__toStage = toStage; }   // solo per le prove automatiche

  if (!resumeQuiz && dbg !== 'quiz') {
    if (!dbg) { await giuliaIntro(room); await walkToTable(ctx); }
    else room.avatar.root.visible = false;
    setupTop(ctx);
    if (!dbg || dbg === 'scelte') await chooseFood(ctx);
    else autoLunch(ctx, (window.__s4lunch || 'integrale,avocado,salmone,feta').split(','));
    setFlag('scena4.pranzo', { ...ctx.choice, nonAesthetic: ctx.bad.slice() });
    setupDecor(ctx);
    if (!dbg || dbg === 'scelte' || dbg === 'tavola') await arrangeTable(ctx);
    else ctx.decor.forEach(d => { d.node.position = d.neat.slice(); d.node.rotation = [0, 0, 0]; });
    if (dbg !== 'cuori') await photoPart(ctx);
    await enjoyLunch(ctx);
  }
  await lauraAndQuiz(ctx, onDone);
}

// ---------- Giulia ----------
const BACKDROP = { pos: [-0.2, 1.55, 2.2], target: [0.15, 1.15, -1.0], fov: 50 };
async function giuliaIntro(room) {
  glEl().classList.add('blur');
  room.avatar.root.visible = false;
  room.shot = { ...BACKDROP, snap: true };
  let talk;
  await fadeToWhite(() => { ui().innerHTML = ''; talk = new GiuliaTalk(ui()); });
  await talk.enter();
  await talk.say(`Okay ${nick()}, è il momento di preparare un pranzo super aesthetic! Ricordati che anche l'occhio vuole la sua parte!`, 1, 'PREPARA IL PRANZO');
  await fadeToWhite(() => { talk.remove(); });
}

// ---------- la protagonista raggiunge la penisola, poi la vista dall'alto ----------
async function walkToTable(ctx) {
  const { room, controls } = ctx, T = DINING.T;
  glEl().classList.remove('blur');
  room.avatar.root.visible = true;
  room.shot = null; room.endShot();
  room.place([-0.9, 0, 1.2], Math.PI / 2 + 0.3);
  room.player.yaw = room.player.facing + Math.PI; room.player.pitch = 0.35; room.player.snapCamera();
  controls.show(true); room.paused = false;
  await new Promise((done) => {
    const u = ui(); u.innerHTML = '';
    u.appendChild(el('<div class="objective pop">Raggiungi la penisola per preparare il pranzo</div>'));
    const prompt = el('<div class="prompt hidden"></div>'); u.appendChild(prompt);
    room.level.interactables = [{ id: 'tavolo', label: 'Prepara il pranzo', pos: [T[0], 0.95, T[2]], r: 1.15, zone: tableZone(room.level, T[0], T[2]) }];
    room.onTick = () => {
      const it = room.player.near; controls.setAct(!!it);
      if (it) { const p = toStage(it.pos, room.camera); prompt.textContent = it.label; prompt.style.left = p.x + 'px'; prompt.style.top = p.y + 'px'; prompt.classList.toggle('hidden', p.behind); }
      else prompt.classList.add('hidden');
    };
    controls.onAct = () => { if (!room.player.near) return; controls.onAct = null; room.onTick = null; controls.setAct(false); room.level.interactables = []; done(); };
    if (window.__autoWalk) controls.onAct = null, room.onTick = null, done();
  });
  await fadeToWhite(() => { controls.show(false); room.paused = true; ui().innerHTML = ''; room.avatar.root.visible = false; });
}

// vista dall'alto del tavolo: centro c (sul piano) e altezza h; vc = copia della telecamera per i calcoli immediati
const TOP_H = 0.62;   // più vicino: schede, alimenti e piatto più grandi
function topShot(ctx, c, h = TOP_H, snap = true) {
  const { room } = ctx;
  const pos = [c[0], c[1] + h, c[2] + h * 0.07];
  room.shot = { pos, target: c.slice(), fov: 52, snap };
  if (snap) { room.camTarget = c.slice(); room.camera.position = pos.slice(); room.camera.target = c.slice(); room.camera.fov = 52; }
  const vc = new Camera(52); vc.position = pos.slice(); vc.target = c.slice();
  ctx.vc = vc;
}
// punto del piano del tavolo (y = h) sotto un punto del palcoscenico
function groundPoint(cam, p, h) {
  const a = cam.position, b = screenPoint(cam, p.x, p.y, 1), d = norm(sub(b, a));
  const t = (h - a[1]) / (d[1] || -1e-6); return [a[0] + d[0] * t, h, a[2] + d[2] * t];
}
function setupTop(ctx) {
  const { room } = ctx, T = DINING.T, Y = T[1] + 0.0002;
  ctx.Y = Y; ctx.C = [T[0], Y, T[2]];
  room.avatar.root.visible = false;
  glEl().classList.remove('blur');
  topShot(ctx, ctx.C);
  ctx.sp = (x, y) => groundPoint(ctx.vc, { x, y }, Y);
  // piatto vuoto al centro (Fig. 1)
  const plate = lunchPlate(); plate.position = ctx.sp(1090, 600); room.level.root.add(plate);
  const lunch = new Node(); lunch.position = [0, plate.top, 0.004]; plate.add(lunch);
  ctx.plate = plate; ctx.lunch = lunch; ctx.parts = {}; ctx.stack = 0; ctx.choice = {}; ctx.bad = [];
  // revisione 8: la forchetta non c'è mentre si compone il piatto; compare a piatto completato con gli altri oggetti della tavola (setupDecor)
}
// aggiunge un alimento sul piatto (sul pane gli altri, a strati)
function placeOnPlate(ctx, id, node) {
  if (id === 'normale' || id === 'integrale') { node.position = [0, 0, 0]; ctx.bread = node; ctx.stack = node.top; }
  else { node.position = [0, ctx.stack - 0.002, 0]; ctx.stack += (node.h || 0.01) * 0.55; }
  node.rotation = [0, 0, 0]; node.scale = [1, 1, 1];
  ctx.lunch.add(node); ctx.parts[id] = node;
}
function autoLunch(ctx, ids) {
  CHOICES.forEach((c, i) => { const id = ids[i]; ctx.choice[c.key] = id; if (NOT_AESTHETIC.includes(id)) ctx.bad.push(id); placeOnPlate(ctx, id, FOOD[id]()); });
}

// ---------- Fig. 1–8: le quattro scelte, trascinando l'alimento sul piatto ----------
async function chooseFood(ctx) {
  const { room, tween, anims } = ctx, root = room.level.root;
  const u = ui(); u.innerHTML = '';
  const layer = el('<div class="tap-layer"></div>'); u.appendChild(layer);
  const plateS = () => toStage(ctx.plate.position, ctx.vc), plateR = () => { const a = toStage(ctx.plate.position, ctx.vc), b = toStage([ctx.plate.position[0] + PLATE_R, ctx.Y, ctx.plate.position[2]], ctx.vc); return Math.abs(b.x - a.x); };
  const SLOTS = [[575, 385], [575, 830]];
  for (const cat of CHOICES) {
    const obj = el(`<div class="objective pop">${cat.prompt}</div>`); u.appendChild(obj);
    // le due alternative compaiono vicino al piatto (Fig. 1, 3, 5, 7)
    const cards = cat.opts.map((o, i) => {
      const n = new Node(); n.position = ctx.sp(...SLOTS[i]); root.add(n);
      const f = FOOD[o.id](); f.position = [0, 0.002, 0.03]; f.scale = [0.85, 0.85, 0.85]; n.add(f);   // l'alimento appoggiato sulla penisola, senza scheda
      n.scale = [0.001, 0.001, 0.001];
      const lab = toStage([n.position[0], ctx.Y, n.position[2] - 0.07], ctx.vc);
      const label = el(`<div class="s4-label" style="left:${lab.x}px;top:${lab.y}px">${o.name}</div>`); u.appendChild(label);
      return { ...o, n, f, label };
    });
    await tween(380, (e) => cards.forEach(c => { const s = Math.max(0.001, e * (1 + 0.08 * Math.sin(e * Math.PI))); c.n.scale = [s, s, s]; }));
    if (window.__autoPick) window.__s4pick = (i) => cards[i];
    // trascinamento
    const picked = await new Promise((res) => {
      let drag = null;
      const down = (e) => {
        if (drag) return;
        const p = stagePt(e);
        const c = cards.find(c => { const s = toStage(c.n.position, ctx.vc); return Math.hypot(s.x - p.x, s.y - p.y) < 170; });
        if (!c) return;
        const ghost = FOOD[c.id](); root.add(ghost); c.f.visible = false;
        drag = { c, ghost, id: e.pointerId }; layer.setPointerCapture(e.pointerId); move(e);
      };
      const move = (e) => { if (!drag || e.pointerId !== drag.id) return; const q = ctx.sp(stagePt(e).x, stagePt(e).y); drag.ghost.position = [q[0], ctx.Y + 0.05, q[2]]; };
      const up = async (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const { c, ghost } = drag; drag = null;
        const p = stagePt(e), ps = plateS();
        if (Math.hypot(p.x - ps.x, p.y - ps.y) < plateR() * 1.1) { layer.removeEventListener('pointerdown', down); res({ c, ghost }); return; }
        // fuori dal piatto: l'alimento torna sulla sua scheda
        const from = ghost.position.slice(), to = [c.n.position[0], ctx.Y + 0.004, c.n.position[2] + 0.03];
        await tween(260, (k) => { ghost.position = lerp3(from, to, k); ghost.scale = [1 - 0.38 * k, 1 - 0.38 * k, 1 - 0.38 * k]; });
        root.remove(ghost); c.f.visible = true;
      };
      layer.addEventListener('pointerdown', down); layer.addEventListener('pointermove', move);
      layer.addEventListener('pointerup', up); layer.addEventListener('pointercancel', up);
      if (window.__autoPick) window.__s4drop = (i) => { const c = cards[i], ghost = FOOD[c.id](); root.add(ghost); ghost.position = [ctx.plate.position[0], ctx.Y + 0.05, ctx.plate.position[2]]; c.f.visible = false; layer.removeEventListener('pointerdown', down); res({ c, ghost }); };
    });
    // l'alimento scelto si appoggia sul piatto, le schede spariscono
    const { c, ghost } = picked;
    ctx.choice[cat.key] = c.id; if (NOT_AESTHETIC.includes(c.id)) ctx.bad.push(c.id);
    const from = ghost.position.slice(), P = ctx.plate.position, L = ctx.lunch.position;
    const isBread = cat.key === 'pane', to = [P[0] + L[0], P[1] + L[1] + (isBread ? 0 : ctx.stack - 0.002), P[2] + L[2]];
    obj.remove(); cards.forEach(k => k.label.remove());
    await Promise.all([
      tween(420, (k) => { ghost.position = [lerp(from[0], to[0], k), lerp(from[1], to[1], k) + Math.sin(k * Math.PI) * 0.02, lerp(from[2], to[2], k)]; }),
      tween(420, (k) => cards.forEach(x => { const s = Math.max(0.001, 1 - k); x.n.scale = [s, s, s]; })),
    ]);
    root.remove(ghost); placeOnPlate(ctx, c.id, ghost);
    cards.forEach(x => root.remove(x.n));
    await wait(350);
  }
  layer.remove();
  // Fig. 9: il piatto completo
  await wait(900);
}

// ---------- Fig. 9–10: «Rendi la tavola più aesthetic» ----------
function setupDecor(ctx) {
  const { room } = ctx, root = room.level.root, sp = ctx.sp;
  const mk = (id, node, at, rot, neatAt, r) => { node.position = sp(...at); node.rotation = [0, rot, 0]; if (node.parent !== root) root.add(node); return { id, node, r, neat: sp(...neatAt), home: node.position.slice() }; };
  // posizioni iniziali in disordine (Fig. 9) e posizioni ordinate (Fig. 10, usate solo nelle prove)
  ctx.decor = [
    mk('fiori', flowerVase(), [330, 380], 0, [520, 330], 0.08),
    mk('forchetta', ctx.fork || fork(), [190, 640], 0.12, [640, 620], 0.07),
    mk('bicchiere', waterGlass(), [1330, 380], 0, [1310, 330], 0.05),
    mk('tovagliolo', napkin(), [1450, 730], 0.5, [1330, 640], 0.08),
  ];
}
async function arrangeTable(ctx) {
  const { room, tween } = ctx;
  const u = ui(); u.innerHTML = '';
  u.appendChild(el('<div class="objective pop">Rendi la tavola più aesthetic</div>'));
  const layer = el('<div class="tap-layer"></div>'); u.appendChild(layer);
  const ok = el('<button class="btn ghost s4-ok">CONFERMA</button>'); u.appendChild(ok);
  const P = ctx.plate.position;
  let drag = null, moved = 0;
  const lift = (d) => d.id === 'bicchiere' || d.id === 'fiori' ? 0.0 : 0.012;
  layer.addEventListener('pointerdown', (e) => {
    if (drag) return;
    const p = stagePt(e); let best = null, bd = 1e9;
    for (const d of ctx.decor) { const s = toStage(d.node.position, ctx.vc), dist = Math.hypot(s.x - p.x, s.y - p.y); if (dist < 125 && dist < bd) { bd = dist; best = d; } }
    if (!best) return;
    const q = ctx.sp(p.x, p.y);
    drag = { d: best, id: e.pointerId, off: [best.node.position[0] - q[0], best.node.position[2] - q[2]] };
    layer.setPointerCapture(e.pointerId);
    best.node.position[1] = ctx.Y + 0.02 + lift(best);
  });
  layer.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = stagePt(e), x = clamp(p.x, 200, 1720), y = clamp(p.y, 250, 1010), q = ctx.sp(x, y);
    drag.d.node.position = [q[0] + drag.off[0], ctx.Y + 0.02 + lift(drag.d), q[2] + drag.off[1]];
  });
  const up = async (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag.d; drag = null;
    // niente oggetti sopra al piatto: si spostano appena fuori dal bordo
    let pos = d.node.position.slice(); pos[1] = ctx.Y;
    const dx = pos[0] - P[0], dz = pos[2] - P[2], dist = Math.hypot(dx, dz), min = PLATE_R + d.r;
    if (dist < min) { const k = min / (dist || 1e-3); pos = [P[0] + (dist ? dx : 1) * k, ctx.Y, P[2] + dz * k]; }
    // appoggiato: l'oggetto si raddrizza (tovagliolo e posate dritti, come nella Fig. 10)
    const from = d.node.position.slice(), r0 = d.node.rotation[1];
    await tween(300, (k) => { d.node.position = lerp3(from, pos, k); d.node.rotation = [0, lerp(r0, 0, k), 0]; });
    moved++;
    if (ok.classList.contains('ghost')) { ok.classList.remove('ghost'); ok.classList.add('pop'); }
  };
  layer.addEventListener('pointerup', up); layer.addEventListener('pointercancel', up);
  if (window.__autoArrange) { ctx.decor.forEach(d => { d.node.position = d.neat.slice(); d.node.rotation = [0, 0, 0]; }); ok.classList.remove('ghost'); moved = 4; }
  await new Promise(r => ok.addEventListener('click', r, { once: true }));
  setFlag('scena4.tavola', Object.fromEntries(ctx.decor.map(d => [d.id, d.node.position.map(v => +v.toFixed(3))])));
  u.innerHTML = '';
  // Fig. 11
  const b = el('<div class="objective s4-center pop">Trova l’inquadratura perfetta!</div>'); u.appendChild(b);
  await wait(1900);
  b.remove();
}

// ---------- Fig. 12–16: fotocamera, scatto, filtri; poi Giulia, PUBBLICA / NON PUBBLICARE e like ----------
async function photoPart(ctx) {
  const { room, hud } = ctx;
  const SW = 1040, SH = 560, cx = 960, cy = 560;
  const view = el(`<div class="cam-ui"><div class="cam-dim" style="left:${cx - SW / 2 - 36}px;top:${cy - SH / 2 - 36}px;width:${SW + 72}px;height:${SH + 72}px"></div>
    <div class="cam-scr" style="left:${cx - SW / 2}px;top:${cy - SH / 2}px;width:${SW}px;height:${SH}px"><div class="cam-grid"></div>
      <div class="s4-zoom"><button class="zin" aria-label="Avvicina">+</button><div class="trk"><i></i></div><button class="zout" aria-label="Allontana">−</button></div>
      <button class="shoot">SCATTA</button></div>
    <div class="cam-hint">Trascina il dito per inquadrare il piatto, usa + e − per avvicinare o allontanare la fotocamera</div></div>`);
  ui().innerHTML = ''; ui().appendChild(view);
  const scr = view.querySelector('.cam-scr'), knob = view.querySelector('.s4-zoom i');
  // la fotocamera parte un po' più lontana e decentrata: tocca alla giocatrice trovare l'inquadratura
  const P = ctx.plate.position, cam = { x: P[0] + 0.12, z: P[2] - 0.06, h: 0.8 };
  const H_MIN = 0.36, H_MAX = 0.86;
  const apply = (snap = false) => {
    const lim = Math.max(0, 0.7 - cam.h * 0.62);
    cam.x = clamp(cam.x, DINING.T[0] - lim - 0.05, DINING.T[0] + lim + 0.05); cam.z = clamp(cam.z, DINING.T[2] - 0.25, DINING.T[2] + 0.25);
    cam.h = clamp(cam.h, H_MIN, H_MAX);
    const c = [cam.x, ctx.Y, cam.z], pos = [c[0], c[1] + cam.h, c[2] + cam.h * 0.07];
    room.shot = { pos, target: c, fov: 40, snap };
    if (snap) { room.camTarget = c.slice(); room.camera.position = pos.slice(); room.camera.target = c.slice(); room.camera.fov = 40; }
    knob.style.top = ((cam.h - H_MIN) / (H_MAX - H_MIN) * 100) + '%';
  };
  apply();
  let drag = null;
  scr.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = { id: e.pointerId, p: stagePt(e) }; scr.setPointerCapture(e.pointerId); });
  scr.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = stagePt(e), mpp = 2 * cam.h * Math.tan(40 * Math.PI / 360) / STAGE_H;
    cam.x -= (p.x - drag.p.x) * mpp; cam.z -= (p.y - drag.p.y) * mpp; drag.p = p; apply();
  });
  scr.addEventListener('pointerup', () => { drag = null; });
  scr.addEventListener('wheel', (e) => { e.preventDefault(); cam.h += Math.sign(e.deltaY) * 0.04; apply(); }, { passive: false });
  // avanti e indietro: + avvicina, − allontana (tenendo premuto continua)
  const hold = (btn, d) => { let t = null; const step = () => { cam.h += d; apply(); }; btn.addEventListener('pointerdown', (e) => { e.stopPropagation(); step(); t = setInterval(step, 90); }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(ev, () => clearInterval(t)); };
  hold(view.querySelector('.zin'), -0.03); hold(view.querySelector('.zout'), 0.03);
  if (window.__autoPhoto) { cam.x = P[0]; cam.z = P[2] + 0.02; cam.h = 0.55; apply(true); }
  const shoot = view.querySelector('.shoot');
  await new Promise(r => shoot.addEventListener('click', r, { once: true }));
  // scatto: flash, la foto resta sullo schermo del telefono
  await wait(200);
  const gl = glEl(), k = gl.width / STAGE_W, raw = document.createElement('canvas'); raw.width = Math.round(SW * k); raw.height = Math.round(SH * k);
  raw.getContext('2d').drawImage(gl, (cx - SW / 2) * k, (cy - SH / 2) * k, SW * k, SH * k, 0, 0, raw.width, raw.height);
  const rawUrl = raw.toDataURL('image/jpeg', 0.9);
  const fl = el('<div class="flash-white"></div>'); stageEl().appendChild(fl); setTimeout(() => fl.remove(), 900);
  setFlag('scena4.foto', { zoom: +cam.h.toFixed(2), centro: [+cam.x.toFixed(3), +cam.z.toFixed(3)] });
  view.querySelector('.cam-hint').remove(); view.querySelector('.s4-zoom').remove(); view.querySelector('.cam-grid').remove();
  scr.style.cursor = 'default';
  scr.insertAdjacentHTML('afterbegin', `<img class="cam-shot" src="${rawUrl}" alt=""><div class="s4-tint"></div><div class="s4-flabel"></div>`);
  // revisione 8: l'indicazione per il filtro sta in alto sullo schermo, fuori dal telefono (che resta visibile)
  const fhintEl = el('<div class="objective pop s4-fhint-top">Scorri in alto o in basso per mettere il filtro</div>'); ui().appendChild(fhintEl);
  shoot.textContent = ''; shoot.setAttribute('aria-label', 'Conferma il filtro');
  shoot.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  shoot.classList.add('s4-ok-shot');
  // Fig. 13–16: lo swipe verticale cambia il filtro (in giù il successivo, in su il precedente); il nome compare e poi svanisce
  const img = scr.querySelector('.cam-shot'), tint = scr.querySelector('.s4-tint'), lab = scr.querySelector('.s4-flabel');
  let fi = 0, labT = null;
  const show = (announce = true) => {
    const f = FILTERS[fi]; img.style.filter = f.css; tint.style.background = f.tint || 'transparent';
    if (!announce) return;
    lab.textContent = f.name; lab.classList.remove('off'); lab.classList.add('on');
    clearTimeout(labT); labT = setTimeout(() => { lab.classList.remove('on'); lab.classList.add('off'); }, 1600);
  };
  show(false);
  const swipe = (dir) => { fi = (fi + dir + FILTERS.length) % FILTERS.length; show(); };
  let sw = null;
  scr.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; sw = { id: e.pointerId, y: stagePt(e).y, done: false }; });
  scr.addEventListener('pointermove', (e) => { if (!sw || sw.id !== e.pointerId || sw.done) return; const dy = stagePt(e).y - sw.y; if (Math.abs(dy) > 70) { sw.done = true; swipe(dy > 0 ? 1 : -1); } });
  scr.addEventListener('pointerup', () => { sw = null; });
  scr.addEventListener('wheel', (e) => { e.preventDefault(); if (Math.abs(e.deltaY) > 20) swipe(e.deltaY > 0 ? 1 : -1); }, { passive: false });
  if (window.__autoFilter != null) { fi = window.__autoFilter; show(); }
  window.__s4swipe = swipe;
  await new Promise(r => shoot.addEventListener('click', r, { once: true }));
  fhintEl.remove();
  const filt = FILTERS[fi];
  // foto definitiva con il filtro applicato
  const fin = document.createElement('canvas'); fin.width = raw.width; fin.height = raw.height;
  const c2 = fin.getContext('2d'); c2.filter = filt.css; c2.drawImage(raw, 0, 0); c2.filter = 'none';
  if (filt.id === 'biancoenero') {   // scala di grigi anche dove il filtro del canvas non è supportato (Safari)
    const d = c2.getImageData(0, 0, fin.width, fin.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) { const y = a[i] * 0.299 + a[i + 1] * 0.587 + a[i + 2] * 0.114; a[i] = a[i + 1] = a[i + 2] = y; }
    c2.putImageData(d, 0, 0);
  }
  if (filt.tint) { c2.globalCompositeOperation = 'multiply'; c2.fillStyle = filt.tint; c2.fillRect(0, 0, fin.width, fin.height); c2.globalCompositeOperation = 'source-over'; }
  const url = fin.toDataURL('image/jpeg', 0.88);
  setFlag('scena4.foto', { ...(state.flags['scena4.foto'] || {}), filtro: filt.id });
  // il telefono scompare e resta solo la foto scattata
  const photo = el(`<div class="s4-photo"><img src="${url}" alt="La foto del tuo pranzo"></div>`);
  await fadeToWhite(() => { view.remove(); glEl().classList.add('blur'); ui().appendChild(photo); });
  await wait(900);
  // Giulia commenta le scelte (dopo il filtro)
  const talk = new GiuliaTalk(ui());
  await talk.enter();
  await talk.say(giuliaFeedback(ctx.bad, filt.id), 1);
  talk.node.classList.add('s4-out'); await wait(350); talk.remove();
  // PUBBLICA / NON PUBBLICARE
  const choice = el(`<div class="cam-choice"><button class="btn" data-a="pub">PUBBLICA</button><button class="btn" data-a="no">NON PUBBLICARE</button></div>`);
  ui().appendChild(choice);
  const pub = await new Promise(r => choice.querySelectorAll('.btn').forEach(b => b.addEventListener('click', () => r(b.dataset.a === 'pub'), { once: true })));
  const n = ctx.bad.length, likes = pub ? LIKES[n] : 0, approval = pub ? APPROVAL[n] : 0;
  setFlag('scena4.post', { pubblicato: pub, like: likes, nonAesthetic: n, filtro: filt.id });
  if (!pub) { await fadeToWhite(() => { ui().innerHTML = ''; }); return; }
  // post pubblicato: like e cuori (più alimenti aesthetic → più like: lo schermo viene sommerso)
  let st;
  await fadeToWhite(() => {
    ui().innerHTML = '';
    const p = el(`<div class="posted"><div class="pf"><h3>POST PUBBLICATO!</h3><p>Il tuo pranzo è online</p><div class="heart"><svg viewBox="0 0 200 180"><path d="M100 172 C38 128 6 96 6 58 C6 28 28 8 56 8 C76 8 92 20 100 36 C108 20 124 8 144 8 C172 8 194 28 194 58 C194 96 162 128 100 172Z" fill="#ef85a0"/></svg><b>0</b></div><p class="lk">Mi piace ricevuti</p></div></div>`);
    ui().appendChild(p);
    st = flyingHearts(ui(), HEARTS[n]); cleanups.add(() => st.dispose());
  });
  const num = ui().querySelector('.posted .heart b');
  for (let i = 0; i <= 25; i++) { num.textContent = Math.round(likes * i / 25); await wait(40); }
  await postComments(ui(), 'pranzo', n <= 1 ? 'alta' : n === 2 ? 'media' : 'bassa');
  changeVar('approvazione', approval);
  await wait(2600);
  await fadeToWhite(() => { st.dispose(); cleanups.clear(); ui().innerHTML = ''; });
}
// cuori 3D che salgono: tanti con un pranzo aesthetic, pochissimi con uno poco aesthetic
function flyingHearts(parent, count) {
  const st = new Stage3D(parent, { className: 'stage3d hearts' });
  const hg = heartGeo(0.25), hearts = [], cols = ['#ef85a0', '#e8506b', '#f6b8c6'];
  for (let i = 0; i < count; i++) { const h = mesh(hg, mat(cols[i % 3], { rough: 0.4, spec: 0.3, shin: 40, double: true }), false); st.root.add(h); hearts.push({ h, x: ((i * 0.618) % 1) * 17 - 8.5, ph: (i * 0.377) % 1, sp: 0.15 + ((i * 0.53) % 1) * 0.1 }); }
  let t = 0; st.ticks.add((dt) => { t += dt; for (const v of hearts) { const k = (t * v.sp + v.ph) % 1, s = 0.35 + 0.2 * Math.sin(v.ph * 29); v.h.position = [v.x + Math.sin(t + v.ph * 7) * 0.4, -6.5 + k * 13, -1]; v.h.rotation = [0, Math.sin(t * 2 + v.ph * 6) * 0.6, Math.sin(t + v.ph * 3) * 0.3]; v.h.scale = [s, s, s]; } });
  return st;
}

// ---------- REVISIONE 30/11: niente più la scena statica davanti al piatto. Il panino è pronto: la protagonista,
// in piedi in cucina dietro la penisola, ha davanti il piatto appena preparato e intorno alla testa compaiono
// i cuori animati (lo stesso effetto della colazione a casa dopo la bowl) ----------
async function enjoyLunch(ctx) {
  const { room, anims } = ctx, a = room.avatar, C = DINING.chair, root = room.level.root;
  await a.ready;
  const P = ctx.plate.position, toP = [C[0], P[1], DINING.front - PLATE_R - 0.04];   // il piatto davanti alla protagonista, sul bordo della penisola
  const me = [C[0], 0, C[2] + 0.12];
  await fadeToWhite(() => {
    ui().innerHTML = ''; glEl().classList.remove('blur');
    const dz = [toP[0] - P[0], toP[2] - P[2]];   // piatto e oggetti della tavola si avvicinano insieme
    ctx.plate.position = toP;
    for (const d of ctx.decor || []) { d.node.position = [d.node.position[0] + dz[0], d.node.position[1], Math.min(DINING.front - 0.05, d.node.position[2] + dz[1])]; }
    if (ctx.table?.chairs) ctx.table.chairs.forEach(c => { c.visible = false; });
    a.root.visible = true; a.sit = 0; a.walk = 0; a.setPose(null); a.dropProps?.();
    a.root.position = me.slice(); a.root.rotation = [0, Math.PI, 0];
    room.player.pos = me.slice();
    const fy = a.faceY();
    room.shot = { pos: [C[0] + 0.05, fy - 0.12, C[2] - 1.45], target: [C[0], fy - 0.3, C[2]], fov: 40, snap: true };   // dal busto in su, con il panino davanti
  });
  const fy = a.faceY(), sg = heartGeo(0.3), hearts = [];   // cuori intorno alla testa
  for (let i = 0; i < 9; i++) { const h = mesh(sg, mat(['#ef85a0', '#e8506b', '#f6b8c6'][i % 3], { rough: 0.4, spec: 0.3, shin: 40, double: true }), false); h.scale = [0, 0, 0]; root.add(h); hearts.push({ h, ph: i / 9 * Math.PI * 2, y: fy - 0.12 + (i % 3) * 0.14 }); }
  let t = 0;
  const f = (dt) => { t += dt; for (const v of hearts) { const an = v.ph + t * 0.9, k = Math.min(1, t * 1.5) * (0.8 + 0.2 * Math.sin(t * 4 + v.ph)), sc = 0.07 * k; v.h.position = [me[0] + Math.cos(an) * 0.34, v.y + Math.sin(t * 2 + v.ph) * 0.04, me[2] + Math.sin(an) * 0.32 * 0.6]; v.h.rotation = [0, Math.PI + Math.sin(t * 2 + v.ph) * 0.4, Math.sin(t * 1.5 + v.ph) * 0.2]; v.h.scale = [sc, sc, sc]; } };
  anims.add(f);
  await wait(4500);
  anims.delete(f); hearts.forEach(v => root.remove(v.h));
  if (ctx.table?.chairs) ctx.table.chairs.forEach(c => { c.visible = true; });
}

// ---------- l'esperta Laura e il questionario ----------
async function lauraAndQuiz(ctx, onDone) {
  const { room, hud } = ctx;
  state.checkpoint = 'scene4q'; save();
  let talk;
  await fadeToWhite(() => { ui().innerHTML = ''; glEl().classList.add('blur'); room.avatar.root.visible = false; room.shot = { ...BACKDROP, snap: true }; talk = new GiuliaTalk(ui(), { who: 'LAURA', cfg: LAURA, theme: 'laura' }); });
  await talk.enter();
  await talk.say('Vorrei farti qualche altra domanda sulle tue abitudini.', 1, 'INIZIA');
  let q;
  await fadeToWhite(() => { talk.remove(); hud.show(false); setView(null); glEl().classList.remove('blur'); ui().innerHTML = ''; q = runChoiceQuiz(ui(), QUIZ); });
  const answers = await q;
  setFlag('scena4.questionario', answers);
  await fadeToWhite(() => { ui().innerHTML = ''; state.checkpoint = 'scene5'; save(); onDone?.(); });
}
const QUIZ = [
  { key: 'piattoBello', title: 'Quanto è importante per te che un piatto sia bello da vedere?', opts: ['Molto', 'Abbastanza', 'Poco', 'Per niente'] },
  { key: 'fotoCibo', title: 'Ti capita di fotografare il cibo prima di mangiarlo?', opts: ['Spesso', 'Qualche volta', 'Raramente', 'Mai'] },
  { key: 'vogliaProvare', title: 'Quanto spesso ti viene voglia di provare un piatto perché lo hai visto sui social e ti ha colpito per il suo aspetto?', opts: ['Molto spesso', 'Qualche volta', 'Raramente', 'Mai'] },
];
