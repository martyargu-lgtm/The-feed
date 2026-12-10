// SCENA 6 – CENA
// Salotto, sera: la protagonista con il telefono → due messaggi della NONNA → scelta
//  A) «Va bene nonna, arrivo!» → Giulia «Lasagne? Girl, forse stasera ci voleva qualcosa di un po' più leggero!»
//     → cucina della nonna (Fig. 4): «Che bello averti qui! Iniziamo a preparare le lasagne!» → la protagonista raggiunge il tavolo
//     → minigioco COSTRUISCI LA TEGLIA: Fase 1 ricettario aperto per 5 secondi (Fig. 5–6), Fase 2 ingredienti nelle caselle (Fig. 7,
//       la mozzarella è l'intrusa, il ragù si usa due volte) → ASSEMBLAGGIO della lasagna vista dall'alto (Fig. 8: si clicca in ordine,
//       si trascina nella teglia, ragù/besciamella/parmigiano si stendono con il dito) → forno (Fig. 9: il tempo scorre, lasagna fumante)
//     → campanello, nonna «È arrivata tua cugina! Vai ad aprire tesoro» (Fig. 10) → la protagonista va alla porta → la porta si apre,
//       entra la cugina Matilde (Fig. 11) → nonna «Le lasagne sono pronte a tavola!» (Fig. 12) → cena a tavola con cuoricini (Fig. 13)
//     → polaroid «Nuova conoscenza!» di Matilde, Rapporti reali in aumento → l'esperta Laura → questionario (3 domande) → fine scena.
//  B) «No grazie nonna, stasera mangio il poke» → scene6poke.js (supermercato, poke, foto, Laura).
import { state, save, g, changeVar, setFlag } from '../state.js';
import { el, wait as rawWait, fadeToWhite, STAGE_W, STAGE_H } from '../stage.js';
import { setView, toStage } from '../engine.js';
import { RoomView } from '../views.js';
import { Avatar3D, homeLook } from '../avatar3d.js';
import { Node, mesh, mat, sphere, rbox, plane, hexLin, M4 } from '../m3d.js';
import { Stage3D } from '../overlay3d.js';
import { GiuliaTalk } from '../dialogue.js';
import { runChoiceQuiz } from './questionnaire.js';
import { runPoke, abortPoke } from './scene6poke.js';
import { bustImage } from '../bust.js';
import { handPhone } from '../scene2world.js';
import { tableZone } from '../world.js';
import { PhoneUI, WorldTalk, polaroid, slide, faceTo } from './scene2.js';
import { heartGeo } from '../homeBreakfast.js';
import { addSofa } from '../scene5world.js';
import { PRESETS } from '../presets.js';
import { buildLivingRoom } from '../scene3world.js';
import { NK, buildNonnaKitchen, INGREDIENTS, RECIPE, TEGLIA, teglia, lasagnaFill, lasagnaSlice, dinnerPlate, waterGlass, cutlery, recipeBook } from '../scene6world.js';
import { sfx } from '../audio.js';
import { oven as ovenSound, rubStart, rubMove, rubEnd } from '../audio.js';

const ui = () => document.getElementById('ui');
const glEl = () => document.getElementById('gl');
export const NONNA = { model: 'nonna', base: 'F', name: 'NONNA', color: '#d9895c' };        // modello 3D dell'utente (Nonna.glb)
export const MATILDE = { model: 'matilde', base: 'F', name: 'MATILDE', color: '#7fb3a6' };  // modello 3D dell'utente (Matilde.glb)
const LAURA = { model: 'laura', base: 'F' };
export const RAPPORTI_CENA = 25;   // nuova conoscenza (come Alice, Alberto, la commessa)
const me = () => ({ name: (state.name || 'TU').toUpperCase(), color: 'var(--pink)' });
let alive = { on: true };
const cleanups = new Set();
export function abortScene6() { abortPoke(); alive.on = false; cleanups.forEach(f => { try { f(); } catch (e) {} }); cleanups.clear(); }
const wait = (ms) => { const a = alive; return new Promise(r => rawWait(ms).then(() => a.on && r())); };
const ease = (t) => t * t * (3 - 2 * t);
const STEPS = ['telefono', 'cucina', 'ricetta', 'teglia', 'forno', 'porta', 'cena', 'laura'];

export async function runScene6({ hud, controls, bindRoom, onDone }) {
  alive = { on: true };
  const resumeQuiz = state.checkpoint === 'scene6q';
  if (!resumeQuiz) { state.checkpoint = 'scene6'; save(); }
  hud.show(true); controls.show(false); controls.setLabels?.(); ui().innerHTML = '';
  const dbg = (location.hash.match(/#s6:(\w+)/) || [])[1];   // prove: #s6:cucina, #s6:ricetta, #s6:teglia, #s6:forno, #s6:porta, #s6:cena, #s6:laura, #s6:quiz
  if (resumeQuiz || dbg === 'quiz') { await quizPart({ hud, onDone }); return; }
  // ESITO B (a casa: la poke virale): ripresa del salvataggio o prove (#s6p:…)
  if (['scene6p', 'scene6pq'].includes(state.checkpoint) || /#s6p:/.test(location.hash)) { await runPoke({ hud, controls, bindRoom, onDone }); return; }
  const from = Math.max(0, STEPS.indexOf(dbg)), run = (s) => STEPS.indexOf(s) >= from;
  if (run('telefono')) {
    const { choice, room } = await phonePart({ bindRoom });
    if (!alive.on) return;
    if (choice === 'poke') { await runPoke({ hud, controls, bindRoom, onDone, room }); return; }
    await giuliaLine(room);
  }
  if (!alive.on) return;
  const ctx = await openKitchen({ hud, controls, bindRoom });
  if (dbg) window.__s6 = ctx;
  if (run('cucina')) await welcome(ctx);
  if (run('ricetta')) { await recipePhase(ctx); await orderPhase(ctx); }
  if (run('teglia')) await assemble(ctx);
  if (run('forno')) await oven(ctx);
  if (run('porta')) { await doorbell(ctx); await openDoor(ctx); await readyAtTable(ctx); }
  if (run('cena')) await dinner(ctx);
  await lauraIntro(ctx);
  await quizPart({ hud, onDone });
}

// ===================== SALOTTO, SERA: i messaggi della nonna =====================
async function phonePart({ bindRoom }) {
  const room = new RoomView(homeLook(state.avatar), buildLivingRoom);
  addSofa(room.level);
  bindRoom?.(room); room.paused = true;
  room.clear = [...hexLin('#f2dfcb').map(v => Math.pow(v, 1 / 2.2)), 1];
  let phoneProp;
  await fadeToWhite(() => {
    ui().innerHTML = ''; glEl().classList.remove('blur'); setView(room);
    // Fig. 1: in piedi in salotto, il divano alle spalle, il telefono in mano
    room.place([0.85, 0, 0.25], Math.PI);
    room.shot = { pos: [0.55, 1.5, -1.75], target: [0.95, 1.05, 1.2], fov: 46, snap: true };
    room.avatar.setPose(null);
    phoneProp = room.avatar.holdProp(handPhone('19.00').at(0.012, -0.1, 0.0).rot(0, Math.PI / 2, 0));
  });
  await wait(1300);
  const buzz = { t: 0 };
  room.extraTick = (dt) => { buzz.t += dt; if (phoneProp && buzz.t < 0.6) phoneProp.children[0].rotation = [0, Math.PI / 2, Math.sin(buzz.t * 60) * 0.08]; };
  await wait(700);
  const ticks = new Set();
  room.extraTick = (dt) => ticks.forEach(f => f(dt));
  const phone = new PhoneUI(room, ticks);
  const icon = await bustImage(NONNA, 160, { dist: 0.8, y: 1.41, fov: 26 }).catch(() => '');
  phone.lock(icon, { time: '19.00', name: 'NONNA', count: 2 });   // [EVENTO] due messaggi dalla NONNA
  await phone.rise();
  await phone.waitRead();
  phone.chat(icon, { time: '19.01', name: 'NONNA' });
  const choice = await phone.ask(['Tesoro, stasera vieni a cena da me? Facciamo le lasagne!', 'Ci sarà anche tua cugina di secondo grado, che non hai mai conosciuto!'], [
    { id: 'poke', label: 'No grazie nonna, stasera mangio il poke' },
    { id: 'nonna', label: 'Va bene nonna, arrivo!' },
  ]);
  setFlag('scena6.scelta', choice);
  // REVISIONE 30/11: le altre opzioni spariscono e nella chat resta SOLO il messaggio scelto, in un fumetto
  await wait(1800);
  await phone.drop();
  ticks.clear(); room.extraTick = null;
  return { choice, room };
}
// ESITO A: entra Giulia nel salotto
async function giuliaLine(room) {
  glEl().classList.add('blur');
  const talk = new GiuliaTalk(ui());
  await talk.enter();
  await talk.say(`Lasagne? ${g('Girl', 'Boy', 'Bestie')}, forse stasera ci voleva qualcosa di un po' più leggero!`, 1);
  await fadeToWhite(() => { talk.remove(); });
}

// ===================== LA CUCINA DELLA NONNA =====================
async function openKitchen({ hud, controls, bindRoom }) {
  const room = new RoomView(state.avatar, buildNonnaKitchen);   // fuori casa: look completo
  bindRoom?.(room); room.controls = controls; room.paused = true;
  room.clear = [...hexLin(room.level.clear).map(v => Math.pow(v, 1 / 2.2)), 1];
  const L = room.level;
  const npcs = { nonna: new Avatar3D(NONNA), matilde: new Avatar3D(MATILDE) };
  for (const a of Object.values(npcs)) L.root.add(a.root);
  npcs.matilde.root.visible = false;
  const anims = new Set();
  room.extraTick = (dt) => { for (const a of Object.values(npcs)) a.update(dt); anims.forEach(f => f(dt)); };
  const tween = (ms, fn) => new Promise((res) => { let t = 0; const f = (dt) => { t = Math.min(1, t + dt * 1000 / ms); fn(ease(t), t); if (t >= 1) { anims.delete(f); res(); } }; anims.add(f); });
  const ctx = { room, hud, controls, npcs, anims, tween };
  const S = NK.spots;
  standAt(ctx, npcs.nonna, S.nonna, -Math.PI / 2 - 0.35);
  standAt(ctx, npcs.matilde, S.matildeOut, -Math.PI / 2);
  await fadeToWhite(() => {
    ui().innerHTML = ''; glEl().classList.remove('blur'); setView(room);
    room.avatar.root.visible = true; room.avatar.setPose(null);
    room.place(S.start, 0.35);
    room.shot = { ...FIG4, snap: true };
    hud.show(true);
  });
  await Promise.all([room.avatar.ready, ...Object.values(npcs).map(a => a.ready)]);
  return ctx;
}
const OVEN_SHOT = { pos: [NK.stove[0] + 0.28, 0.66, -NK.D + 0.31 + 1.55], target: [NK.stove[0] + 0.08, 0.42, -NK.D + 0.31], fov: 40 };   // Fig. 9: la cucina a gas con il forno
const FIG4 = { pos: [-0.55, 1.55, 1.85], target: [1.05, 1.12, -1.55], fov: 44 };
function standAt(ctx, a, p, yaw) {
  a.root.position = p.slice(); a.root.rotation = [0, yaw, 0]; a.setPose(null); a.walk = 0; a.sit = 0;
  const C = ctx.room.level.colliders, prev = a._col;
  if (prev && C.includes(prev)) C.splice(C.indexOf(prev), 1);
  a._col = { minX: p[0] - 0.2, maxX: p[0] + 0.2, minZ: p[2] - 0.2, maxZ: p[2] + 0.2 }; C.push(a._col);
}
function promptLoop(room, controls, prompt) {
  room.onTick = () => {
    const it = room.player.near; controls.setAct(!!it);
    if (it) { const p = toStage(it.pos, room.camera); prompt.textContent = it.label; prompt.style.left = p.x + 'px'; prompt.style.top = p.y + 'px'; prompt.classList.toggle('hidden', p.behind); }
    else prompt.classList.add('hidden');
  };
}
// esplorazione: la protagonista raggiunge il punto camminando (poi cambia l'inquadratura)
async function explore(ctx, { objective, label, pos, r = 1.15, near, camYaw = Math.PI, zone = null }) {
  const { room, controls, hud } = ctx, L = room.level, u = ui();
  u.innerHTML = '';
  u.appendChild(el(`<div class="objective pop">${objective}</div>`));
  const prompt = el('<div class="prompt hidden"></div>'); u.appendChild(prompt);
  L.interactables = [{ id: 'goal', label, pos, r, zone }];
  room.avatar.setPose(null);
  room.endShot();
  room.player.pos = room.avatar.root.position.slice(); room.player.facing = room.avatar.root.rotation[1];
  room.player.yaw = room.player.facing + camYaw; room.player.pitch = 0.28; room.player.snapCamera();
  hud.show(true); controls.show(true); room.paused = false;
  promptLoop(room, controls, prompt);
  if (window.__autoExplore && near) room.place(near, Math.atan2(pos[0] - near[0], pos[2] - near[2]));
  else await new Promise((res) => { controls.onAct = () => { if (room.player.near) { controls.onAct = null; res(); } }; });
  controls.onAct = null; room.onTick = null; controls.setAct(false); L.interactables = [];
  controls.show(false); room.paused = true; u.innerHTML = '';
}
// guarda verso p, girandosi in parte (k) verso la telecamera c
function turnHalf(a, p, c, k) {
  const r = a.root.position, y1 = Math.atan2(p[0] - r[0], p[2] - r[2]), y2 = Math.atan2(c[0] - r[0], c[2] - r[2]);
  a.root.rotation = [0, y1 + Math.atan2(Math.sin(y2 - y1), Math.cos(y2 - y1)) * k, 0];
}
// vignetta accanto alla testa di chi parla (il viso resta visibile)
function sideTalk(room) {
  const t = new WorldTalk(room);
  t.place = () => {
    const a = t.actor; if (!a) return;
    const p = toStage([a.root.position[0], a.root.position[1] + a.faceY() + 0.06, a.root.position[2]], room.camera), w = t.wb.offsetWidth, h = t.wb.offsetHeight;
    const left = p.x < STAGE_W / 2, x = left ? Math.max(40, p.x - w - 120) : Math.min(STAGE_W - 40 - w, p.x + 120), y = Math.max(300, Math.min(STAGE_H - 40 - h, p.y - h * 0.8));
    t.wb.style.left = x + 'px'; t.wb.style.top = y + 'px'; t.wb.style.setProperty('--tail', (left ? w - 70 : 70) + 'px');
  };
  return t;
}
function say(ctx, actor, who, text) {
  const t = new WorldTalk(ctx.room);
  return t.say(actor, who, text).then(() => t.close());
}

// ---------- Fig. 4: la nonna accoglie la protagonista ----------
async function welcome(ctx) {
  const { room, npcs } = ctx;
  faceTo(npcs.nonna, room.avatar.root.position);
  await wait(500);
  await say(ctx, npcs.nonna, NONNA, 'Che bello averti qui! Iniziamo a preparare le lasagne!');
  const T = NK.table;
  await explore(ctx, { objective: 'Raggiungi il tavolo per preparare le lasagne', label: 'Prepara le lasagne', pos: [T[0] + 0.5, 0.95, T[2] + 0.2], r: 1.2, zone: tableZone(ctx.room.level, T[0], T[2]), near: [T[0] + 0.9, 0, T[2] + 0.95], camYaw: 1.2 });   // telecamera di lato: si vede il tavolo, nessuna anta davanti
}

// ===================== MINIGIOCO: COSTRUISCI LA TEGLIA =====================
// piano di lavoro beige (interfaccia dedicata, Fig. 5–8) con gli oggetti 3D sopra
function workBoard(ctx) {
  const b = el('<div class="s6-board"></div>'); ui().appendChild(b);
  const st = new Stage3D(b, { className: 'stage3d s6-st' });
  const kill = () => { st.dispose(); b.remove(); };
  cleanups.add(kill);
  return { b, st, close: () => { cleanups.delete(kill); kill(); } };
}
const stagePt = (e) => { const r = document.getElementById('stage').getBoundingClientRect(), k = r.width / STAGE_W; return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; };
function stTween(st, ms, fn) { return new Promise((res) => { let t = 0; const f = (dt) => { t = Math.min(1, t + dt * 1000 / ms); fn(ease(t), t); if (t >= 1) { st.ticks.delete(f); res(); } }; st.ticks.add(f); }); }

// ---------- FASE 1: impara la ricetta (Fig. 5–6) ----------
async function recipePhase(ctx) {
  let W;
  await fadeToWhite(() => { ui().innerHTML = ''; W = workBoard(ctx); });
  const { b, st } = W;
  b.appendChild(el('<div class="objective pop">Memorizza la ricetta della nonna!</div>'));
  const book = recipeBook(), N = new Node(), S = 22;
  N.add(book.node); st.root.add(N);
  book.node.position = [-0.12, 0, 0];   // il centro del libro chiuso sull'asse
  N.position = st.at(960, 600); N.scale = [S, S, S]; N.rotation = [Math.PI / 2 - 0.32, 0, 0];
  // il ricettario compare sul tavolo, poi si apre (la copertina gira sul dorso)
  N.scale = [0.001, 0.001, 0.001];
  await stTween(st, 450, (e) => { const s = Math.max(0.001, S * e * (1 + 0.08 * Math.sin(e * Math.PI))); N.scale = [s, s, s]; });
  await wait(700);
  sfx('pagina');   // il ricettario si apre
  await stTween(st, 1100, (e) => { book.cover.rotation = [0, 0, Math.PI * e]; book.node.position = [-0.12 + 0.12 * e, 0, 0]; });
  // la ricetta resta visibile per 5 secondi, con un piccolo timer
  const timer = el('<div class="s6-timer"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="bg"/><circle cx="50" cy="50" r="42" class="fg"/></svg><b>5</b></div>'); b.appendChild(timer);
  const fg = timer.querySelector('.fg'), num = timer.querySelector('b');
  const secs = window.__s6fast ? 1 : 5;
  let t = 0;
  await new Promise((res) => {
    const f = (dt) => {
      t += dt; const left = Math.max(0, secs - t), n = Math.ceil(left);
      fg.style.strokeDashoffset = String(264 * (1 - left / secs)); num.textContent = n;
      if (book._n !== n) { book._n = n; book.drawLeft(n); }
      if (t >= secs) { st.ticks.delete(f); res(); }
    };
    st.ticks.add(f);
  });
  timer.remove();
  sfx('pagina');   // e si richiude
  await stTween(st, 800, (e) => { book.cover.rotation = [0, 0, Math.PI * (1 - e)]; book.node.position = [-0.12 * e, 0, 0]; });
  ctx.board = W;
}

// ---------- FASE 2: ricostruisci a memoria (Fig. 7) ----------
const COLS = [250, 610, 965, 1320, 1675];
const ROW = ['ragu', 'parmigiano', 'besciamella', 'mozzarella', 'sfoglia'];   // ordine come nella Fig. 7 (non è la ricetta)
async function orderPhase(ctx) {
  const prev = ctx.board; let W;
  await fadeToWhite(() => { prev?.close(); ctx.board = null; W = workBoard(ctx); });
  const { b, st } = W;
  b.appendChild(el('<div class="objective pop">Ora tocca a te! Rimetti gli ingredienti nell’ordine giusto.</div>'));
  const SY = 865, IY = 470, S = 10.5, TILT = 0.62;
  const slots = COLS.map((x, i) => { const s = el(`<div class="s6-slot" style="left:${x}px;top:${SY}px"><span>${i + 1}</span></div>`); b.appendChild(s); return { x, y: SY, el: s, id: null }; });
  const items = ROW.map((id, i) => {
    b.appendChild(el(`<div class="s6-name" style="left:${COLS[i]}px;top:300px">${INGREDIENTS[id].name}</div>`));
    const n = new Node(); n.add(INGREDIENTS[id].make()); n.position = st.at(COLS[i], IY); n.rotation = [TILT, 0, 0];
    n.scale = [0.001, 0.001, 0.001]; st.root.add(n);
    return { id, n, home: [COLS[i], IY], used: false };
  });
  await stTween(st, 420, (e) => items.forEach(it => { const s = Math.max(0.001, S * e); it.n.scale = [s, s, s]; }));
  let errors = 0, filled = 0;
  const done = new Promise((res) => {
    let drag = null;
    const down = (e) => {
      if (drag) return;
      const p = stagePt(e), it = items.find(it => !it.used && Math.hypot(it.home[0] - p.x, it.home[1] - p.y) < 130);
      if (!it) return;
      // il ragù si può usare due volte: trascinandolo ne resta una copia al suo posto
      let node = it.n;
      if (it.id === 'ragu') { node = new Node(); node.add(INGREDIENTS.ragu.make()); node.rotation = [TILT, 0, 0]; node.scale = [S, S, S]; st.root.add(node); }
      drag = { it, node, pid: e.pointerId }; b.setPointerCapture(e.pointerId); sfx('pick'); move(e);
    };
    const move = (e) => { if (!drag || e.pointerId !== drag.pid) return; const p = stagePt(e), q = st.at(p.x, p.y); drag.node.position = [q[0], q[1], 1.5]; };
    const up = async (e) => {
      if (!drag || e.pointerId !== drag.pid) return;
      const { it, node } = drag; drag = null;
      const p = stagePt(e), slot = slots.find(s => !s.id && Math.abs(p.x - s.x) < 150 && Math.abs(p.y - s.y) < 190);
      const k = slot ? slots.indexOf(slot) : -1;
      if (slot && RECIPE[k] === it.id) {
        slot.id = it.id; slot.el.classList.add('ok'); filled++; sfx('giusto');
        if (it.id !== 'ragu') it.used = true;
        const from = node.position.slice(), to = st.at(slot.x, slot.y + 25);
        await stTween(st, 260, (t) => { node.position = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, 1.5 * (1 - t)]; const s = S * (1 - 0.15 * t); node.scale = [s, s, s]; });
        if (filled === 5) res();
        return;
      }
      // [SE SBAGLIA] l'ingrediente (la vaschetta) torna al suo posto
      if (slot) { errors++; sfx('sbagliato'); slot.el.classList.remove('no'); void slot.el.offsetWidth; slot.el.classList.add('no'); }
      const from = node.position.slice(), to = st.at(...it.home);
      await stTween(st, 320, (t) => { node.position = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, 1.5 * (1 - t)]; });
      if (node !== it.n) st.root.remove(node);
    };
    b.addEventListener('pointerdown', down); b.addEventListener('pointermove', move);
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    if (window.__autoOrder) window.__s6order = () => { RECIPE.forEach((id, k) => { const it = items.find(x => x.id === id); const n = new Node(); n.add(INGREDIENTS[id].make()); n.rotation = [TILT, 0, 0]; n.scale = [S * 0.85, S * 0.85, S * 0.85]; n.position = st.at(slots[k].x, slots[k].y + 25); st.root.add(n); slots[k].id = id; slots[k].el.classList.add('ok'); if (id !== 'ragu') { it.used = true; st.root.remove(it.n); } }); res(); };
  });
  await done;
  setFlag('scena6.ricetta', { errori: errors });
  const ok = el('<div class="s6-ok pop">Perfetto!</div>'); b.appendChild(ok); sfx('perfetto');
  await wait(1300);
  ctx.board = W;
}

// ---------- ASSEMBLAGGIO LASAGNA (Fig. 8): vista dall'alto ----------
const PICK = [   // ingredienti numerati a destra della teglia (due colonne)
  { id: 'ragu', x: 1306, y: 445 }, { id: 'sfoglia', x: 1306, y: 700 }, { id: 'ragu', x: 1306, y: 950 },
  { id: 'besciamella', x: 1622, y: 445 }, { id: 'parmigiano', x: 1622, y: 700 },
];
const DISH = { x: 560, y: 560, S: 15.5 };
const VERB = { ragu: 'il ragù', besciamella: 'la besciamella', parmigiano: 'il parmigiano' };
async function assemble(ctx) {
  const prev = ctx.board; let W;
  await fadeToWhite(() => { prev?.close(); ctx.board = null; W = workBoard(ctx); });
  const { b, st } = W;
  const obj = el('<div class="objective pop"></div>'); b.appendChild(obj);
  const setObj = (t) => { obj.textContent = t; obj.classList.remove('pop'); void obj.offsetWidth; obj.classList.add('pop'); };
  // teglia vuota al centro, vista dall'alto
  const dish = new Node(); dish.add(teglia()); dish.position = st.at(DISH.x, DISH.y); dish.rotation = [Math.PI / 2, 0, 0]; dish.scale = [DISH.S, DISH.S, DISH.S];
  st.root.add(dish);
  const layers = new Node(); dish.add(layers);
  const items = PICK.map((p, i) => {
    const lab = el(`<div class="s6-pick" style="left:${p.x}px;top:${p.y - 215}px"><span>${i + 1}</span><b>${INGREDIENTS[p.id].name}</b></div>`); b.appendChild(lab);
    const n = new Node(); n.add(INGREDIENTS[p.id].make()); n.position = st.at(p.x, p.y); n.rotation = [0.75, 0, 0]; n.scale = [7.5, 7.5, 7.5]; st.root.add(n);
    return { ...p, n, lab };
  });
  const tip = el('<div class="s6-tip"></div>'); b.appendChild(tip);
  const bar = el('<div class="s6-bar hidden"><i></i></div>'); b.appendChild(bar);
  let level = 0;
  for (let k = 0; k < items.length; k++) {
    const it = items[k], name = INGREDIENTS[it.id].name;
    items.forEach((x, j) => x.lab.classList.toggle('next', j === k));
    setObj(`Clicca sul n. ${k + 1} (${name}) e trascinalo nella teglia`);
    // tocca e trascina l'ingrediente giusto nella teglia
    await new Promise((res) => {
      let drag = null;
      const down = (e) => {
        if (drag) return;
        const p = stagePt(e), hit = items.find((x, j) => j >= k && Math.hypot(x.x - p.x, x.y - p.y) < 120);
        if (!hit) return;
        if (hit !== it) { sfx('sbagliato'); hit.lab.classList.remove('shake'); void hit.lab.offsetWidth; hit.lab.classList.add('shake'); showTip(tip, 'Segui l’ordine dei numeri!'); return; }
        drag = { pid: e.pointerId }; b.setPointerCapture(e.pointerId); sfx('pick'); move(e);
      };
      const move = (e) => { if (!drag || e.pointerId !== drag.pid) return; const p = stagePt(e), q = st.at(p.x, p.y); it.n.position = [q[0], q[1], 1.5]; };
      const up = async (e) => {
        if (!drag || e.pointerId !== drag.pid) return; drag = null;
        const p = stagePt(e), inDish = Math.abs(p.x - DISH.x) < 270 && Math.abs(p.y - DISH.y) < 190;
        if (inDish) { sfx(it.id === 'sfoglia' ? 'sfoglia' : 'plop'); cleanup(); res(); return; }
        const from = it.n.position.slice(), to = st.at(it.x, it.y);
        await stTween(st, 300, (t) => { it.n.position = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, 1.5 * (1 - t)]; });
      };
      const cleanup = () => { b.removeEventListener('pointerdown', down); b.removeEventListener('pointermove', move); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up); };
      b.addEventListener('pointerdown', down); b.addEventListener('pointermove', move);
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
      if (window.__autoAssemble) window.__s6drop = () => { cleanup(); res(); };
    });
    // l'ingrediente usato sparisce dalla colonna
    st.root.remove(it.n); it.lab.classList.add('used'); it.lab.classList.remove('next');
    const y = 0.008 + level * 0.0075; level++;
    if (it.id === 'sfoglia') {
      await addSheets(st, layers, y);
    } else {
      setObj(`Stendi ${VERB[it.id]} con il dito su tutta la teglia`);
      await spreadLayer(st, b, dish, layers, it.id, y, bar);
    }
  }
  items.forEach(x => x.lab.remove());
  setFlag('scena6.teglia', true);
  setObj('La teglia è pronta! Ora va in forno.'); sfx('perfetto');
  await wait(1500);
  ctx.board = W;
}
function showTip(tip, t) { tip.textContent = t; tip.classList.remove('on'); void tip.offsetWidth; tip.classList.add('on'); }
// sfoglie: tre fogli di pasta che coprono la teglia
async function addSheets(st, layers, y) {
  const { IW, ID } = TEGLIA, g = new Node(); layers.add(g);
  for (let i = 0; i < 3; i++) g.add(mesh(rbox(IW / 3 + 0.012, 0.004, ID - 0.004, 0.3), mat(i % 2 ? '#f6d977' : '#f2cc5c', { rough: 0.6 })).at(-IW / 3 + i * IW / 3, 0, 0));
  g.position = [0, y + 0.03, 0];
  await stTween(st, 380, (e) => { g.position = [0, y + 0.03 * (1 - e), 0]; });
}
// strato da stendere con il dito: la superficie si "dipinge" dove passa il dito, finché la teglia è coperta
function layerPattern(id, W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), cols = INGREDIENTS[id].col;
  let s = 7; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  if (id === 'parmigiano') {
    for (let i = 0; i < 2600; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 2 + rnd() * 3, 1.2 + rnd() * 2, rnd() * 3, 0, 7); g.fill(); }
  } else {
    g.fillStyle = cols[0]; g.fillRect(0, 0, W, H);
    const n = id === 'ragu' ? 420 : 160;
    for (let i = 0; i < n; i++) { g.fillStyle = cols[1 + (i % (cols.length - 1))]; g.globalAlpha = id === 'ragu' ? 0.9 : 0.6; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 3 + rnd() * 7, 2 + rnd() * 5, rnd() * 3, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  }
  return c;
}
async function spreadLayer(st, b, dish, layers, id, y, bar) {
  const { IW, ID } = TEGLIA, CW = 300, CH = 200, GX = 30, GY = 20;
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; cv._ver = 1;
  const g2 = cv.getContext('2d'), pat = layerPattern(id, CW, CH);
  const m = mat('#ffffff', { map: cv, rough: 0.7, opacity: 0.999 });
  const L = mesh(plane(IW, ID), m, false); L.position = [0, y, 0]; layers.add(L); if (window.__autoAssemble) (window.__s6L = window.__s6L || []).push(L);
  // il mucchietto appena versato al centro
  const blob = new Node(); blob.position = [0, y + 0.004, 0]; layers.add(blob);
  const bm = mat(INGREDIENTS[id].col[0], { rough: 0.6 });
  for (let i = 0; i < 7; i++) blob.add(mesh(sphere(10, 8), bm, false).at(Math.cos(i) * 0.02 * (i ? 1 : 0), 0, Math.sin(i * 1.7) * 0.015 * (i ? 1 : 0)).sc(0.03, 0.012, 0.025));
  const cells = new Uint8Array(GX * GY); let covered = 0;
  const stamp = (u, v, r = 26) => {
    g2.save(); g2.beginPath(); g2.arc(u, v, r, 0, 7); g2.clip(); g2.drawImage(pat, 0, 0); g2.restore(); cv._ver = (cv._ver || 0) + 1;
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
      const cx = (i + 0.5) * CW / GX, cy = (j + 0.5) * CH / GY, k = j * GX + i;
      if (!cells[k] && Math.hypot(cx - u, cy - v) < r) { cells[k] = 1; covered++; }
    }
  };
  // punto del palcoscenico → coordinate sulla superficie dello strato (angoli proiettati con la telecamera del livello 3D)
  const toCanvas = (p) => {
    const w = L.world, P = (x, z) => { const q = M4.apply(w, [x, 0, z]); return toStage(q, st.cam); };
    const a = P(-IW / 2, -ID / 2), bU = P(IW / 2, -ID / 2), c = P(-IW / 2, ID / 2);
    const ux = bU.x - a.x, uy = bU.y - a.y, vx = c.x - a.x, vy = c.y - a.y, dx = p.x - a.x, dy = p.y - a.y, det = ux * vy - uy * vx;
    const s = (dx * vy - dy * vx) / det, t = (ux * dy - uy * dx) / det;
    return { u: s * CW, v: t * CH, inside: s > -0.05 && s < 1.05 && t > -0.05 && t < 1.05 };
  };
  bar.classList.remove('hidden'); const fill = bar.querySelector('i'); fill.style.width = '0%';
  await new Promise((res) => {
    let on = null, last = null;
    const paint = (e) => {
      const q = toCanvas(stagePt(e)); if (!q.inside) { last = null; return; }
      if (last) { const d = Math.hypot(q.u - last.u, q.v - last.v), n = Math.ceil(d / 8); for (let i = 1; i <= n; i++) stamp(last.u + (q.u - last.u) * i / n, last.v + (q.v - last.v) * i / n); }
      else stamp(q.u, q.v);
      last = q;
      const f = covered / cells.length; fill.style.width = Math.round(Math.min(1, f / 0.9) * 100) + '%';
      const s = Math.max(0.001, 1 - f * 1.4); blob.scale = [s, s, s];
      if (f >= 0.9) finish();
    };
    const mode = id === 'parmigiano' ? 'parmigiano' : 'sugo';   // ragù e besciamella cremosi, parmigiano granuloso
    const down = (e) => { on = e.pointerId; last = null; b.setPointerCapture(e.pointerId); rubStart(mode); paint(e); };
    const move = (e) => { if (on === e.pointerId) { const p = stagePt(e); rubMove(p.x, p.y); paint(e); } };
    const up = (e) => { if (on === e.pointerId) { on = null; last = null; rubEnd(); } };
    const finish = () => {
      b.removeEventListener('pointerdown', down); b.removeEventListener('pointermove', move); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up);
      rubEnd(); g2.drawImage(pat, 0, 0); cv._ver++; layers.remove(blob); fill.style.width = '100%';
      res();
    };
    b.addEventListener('pointerdown', down); b.addEventListener('pointermove', move);
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    if (window.__autoAssemble) window.__s6spread = finish;
  });
  await wait(450);
  bar.classList.add('hidden');
}

// ---------- Fig. 9: la teglia va in forno, il tempo scorre, la lasagna esce fumante ----------
async function oven(ctx) {
  const { room, npcs, tween } = ctx, L = room.level, prev = ctx.board;
  const st0 = L.stove, door = L.ovenDoor, sx = NK.stove[0], sz = -NK.D + 0.31;
  const tray = new Node(); tray.add(teglia()); const las = lasagnaFill(0); tray.add(las); tray.scale = [1, 1, 1];
  room.level.root.add(tray);
  await fadeToWhite(() => {
    prev?.close(); ctx.board = null; ui().innerHTML = '';
    // primo piano della cucina: le persone fuori dall'inquadratura (niente movimenti delle braccia)
    room.avatar.root.visible = false; npcs.nonna.root.visible = false;
    room.shot = { ...OVEN_SHOT, snap: true };
    tray.position = [sx + 0.72, 0.92, sz + 0.02];   // la teglia pronta sul piano accanto alla cucina
  });
  await wait(500);
  // lo sportello si apre, la teglia entra nel forno, lo sportello si chiude
  L.ovenLight.visible = true; st0.setLight(true);   // aprendo lo sportello si accende la luce interna: il vano è scuro e profondo
  sfx('fornoApre');
  await tween(650, (e) => { door.rotation = [1.45 * e, 0, 0]; });
  const a = tray.position.slice(), m = [sx, 0.62, sz + 0.62], b2 = [sx, st0.rackY + 0.004, sz + st0.cavityZ];   // sulla griglia, ben dentro al vano
  await tween(700, (e) => { tray.position = [a[0] + (m[0] - a[0]) * e, a[1] + (m[1] - a[1]) * e + Math.sin(e * Math.PI) * 0.06, a[2] + (m[2] - a[2]) * e]; });
  sfx('teglia');   // la teglia scivola sulla griglia
  await tween(800, (e) => { tray.position = [m[0], m[1] + (b2[1] - m[1]) * e, m[2] + (b2[2] - m[2]) * e]; });
  await wait(window.__s6fast ? 300 : 900);   // la lasagna appoggiata sulla griglia, ben visibile
  await tween(650, (e) => { door.rotation = [1.45 * (1 - e), 0, 0]; });
  sfx('fornoChiude');
  // [AZIONE] il tempo scorre: orologio che gira veloce, la lasagna si dora dietro al vetro
  const clock = el('<div class="s6-clock"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><line class="h" x1="50" y1="50" x2="50" y2="26"/><line class="m" x1="50" y1="50" x2="50" y2="14"/></svg><b>40 min</b></div>');
  ui().appendChild(clock);
  const mh = clock.querySelector('.m'), hh = clock.querySelector('.h');
  ovenSound((window.__s6fast ? 600 : 3200) / 1000);   // ronzio e timer del forno, poi il «ding»
  await tween(window.__s6fast ? 600 : 3200, (e, t) => { mh.setAttribute('transform', `rotate(${t * 720} 50 50)`); hh.setAttribute('transform', `rotate(${t * 60} 50 50)`); las.setCook(t); });
  clock.classList.add('out'); setTimeout(() => clock.remove(), 600);
  // la lasagna esce fumante e si appoggia sul piano della cucina
  sfx('fornoApre', 0.3);
  await tween(600, (e) => { door.rotation = [1.45 * e, 0, 0]; });
  await wait(window.__s6fast ? 200 : 600);
  const c = tray.position.slice(), d = [sx + 0.72, 0.92, sz + 0.02];
  sfx('teglia');
  await tween(800, (e) => { tray.position = [c[0], c[1] + (m[1] - c[1]) * e, c[2] + (m[2] - c[2]) * e]; });
  await tween(800, (e) => { tray.position = [m[0] + (d[0] - m[0]) * e, m[1] + (d[1] - m[1]) * e + Math.sin(e * Math.PI) * 0.06, m[2] + (d[2] - m[2]) * e]; });
  await tween(500, (e) => { door.rotation = [1.45 * (1 - e), 0, 0]; });
  sfx('fornoChiude'); sfx('sfrigolio', 0.2);   // la lasagna fumante sfrigola
  L.ovenLight.visible = false; st0.setLight(false);
  room.shot = { pos: [sx + 0.95, 1.3, sz + 0.95], target: [sx + 0.72, 0.98, sz + 0.02], fov: 40 };
  const steam = addSteam(ctx, tray, 1.0);
  await wait(window.__s6fast ? 500 : 2600);
  ctx.tray = tray; ctx.lasagna = las; ctx.steam = steam;
}
// vapore: sbuffi chiari che salgono dalla lasagna
function addSteam(ctx, parent, s = 1) {
  const puffs = [], m = mat('#ffffff', { rough: 1, opacity: 0.35, unlit: true });
  for (let i = 0; i < 9; i++) { const p = mesh(sphere(10, 8), m, false); parent.add(p); puffs.push({ p, ph: i / 9, x: ((i * 0.618) % 1 - 0.5) * 0.2, z: ((i * 0.37) % 1 - 0.5) * 0.12 }); }
  let t = 0;
  const f = (dt) => { t += dt; for (const v of puffs) { const k = (t * 0.45 + v.ph) % 1, r = (0.02 + k * 0.05) * s; v.p.position = [v.x + Math.sin(t + v.ph * 6) * 0.02, 0.06 + k * 0.32 * s, v.z]; v.p.scale = [r, r, r]; v.p.visible = k < 0.92; } };
  ctx.anims.add(f);
  return { stop: () => { ctx.anims.delete(f); puffs.forEach(v => parent.remove(v.p)); } };
}

// ---------- Fig. 10: suona il campanello ----------
async function doorbell(ctx) {
  const { room, npcs } = ctx, S = NK.spots;
  if (!ctx.tray) { const tray = new Node(); tray.add(teglia()); const las = lasagnaFill(1); tray.add(las); tray.position = [NK.stove[0] + 0.72, 0.92, -NK.D + 0.33]; room.level.root.add(tray); ctx.tray = tray; ctx.lasagna = las; ctx.steam = addSteam(ctx, tray, 1.0); }
  await fadeToWhite(() => {
    room.avatar.root.visible = true; npcs.nonna.root.visible = true;
    room.place(S.meStove, 0.2); room.avatar.setPose(null);
    standAt(ctx, npcs.nonna, [1.75, 0, -1.25], -Math.PI / 2 - 0.25);
    room.shot = { pos: [-0.35, 1.5, 1.9], target: [1.2, 1.15, -1.4], fov: 42, snap: true };
  });
  await wait(700);
  // [EVENTO] suona il campanello
  const bell = el(`<div class="s6-bell"><svg viewBox="0 0 64 64"><path d="M32 8c-9 0-15 7-15 16v11l-5 8h40l-5-8V24c0-9-6-16-15-16z" fill="#f2c14e"/><circle cx="32" cy="50" r="5" fill="#d99a2b"/></svg><b>Din don!</b></div>`);
  ui().appendChild(bell); sfx('campanello');
  await wait(1700); bell.classList.add('out'); setTimeout(() => bell.remove(), 500);
  faceTo(npcs.nonna, room.avatar.root.position);
  await say(ctx, npcs.nonna, NONNA, 'È arrivata tua cugina! Vai ad aprire tesoro');
}
// ---------- la protagonista raggiunge la porta; la porta si apre e compare la cugina Matilde (Fig. 11) ----------
async function openDoor(ctx) {
  const { room, npcs, tween } = ctx, S = NK.spots, dr = NK.door;
  await explore(ctx, { objective: 'Vai ad aprire la porta', label: 'Apri la porta', pos: [dr.x - 0.3, 1.15, dr.z], r: 1.0, near: [S.meDoor[0], 0, S.meDoor[2]] });
  const ma = npcs.matilde;
  await fadeToWhite(() => {
    // un'altra inquadratura: lei davanti alla porta, a mezzo busto (senza movimenti delle braccia)
    room.place(S.meDoor, Math.PI / 2); room.avatar.setPose(null);
    standAt(ctx, ma, S.matildeOut, -Math.PI / 2); ma.root.visible = true;
    room.shot = { pos: [1.3, 1.5, 0.4], target: [2.75, 1.3, 1.3], fov: 44, snap: true };   // dietro, di lato: lei davanti alla porta, la porta che si apre
  });
  await wait(500);
  sfx('porta');
  await tween(900, (e) => { room.level.doorLeaf.rotation = [0, 1.55 * e, 0]; });
  // REVISIONE (30/11 bis): Matilde entra CAMMINANDO verso la protagonista (passi veri, non scivola) e si presenta
  await walkIn(ma, S.matildeOut, S.matildeIn, ctx.anims, 0.75);
  standAt(ctx, ma, S.matildeIn, -Math.PI / 2);
  // si guardano, girate un po' verso l'inquadratura
  turnHalf(ma, room.avatar.root.position, room.camera.position, 0.4); turnHalf(room.avatar, ma.root.position, room.camera.position, 0.45);
  const t = sideTalk(room);
  await t.say(ma, MATILDE, 'Piacere, Matilde! Finalmente ci conosciamo!');
  await t.say(room.avatar, me(), `Piacere mio, ${state.name || ''}!`);
  t.close();
}
// camminata di un personaggio da un punto all'altro: si gira nella direzione del passo, rallenta e si ferma
function walkIn(a, from, to, anims, speed = 0.8) {
  a.root.visible = true; a.root.position = from.slice();
  return new Promise((res) => {
    const f = (dt) => {
      const p = a.root.position, dx = to[0] - p[0], dz = to[2] - p[2], d = Math.hypot(dx, dz);
      if (d < 0.02) { a.walk = Math.max(0, a.walk - dt * 6); if (a.walk <= 0) { anims.delete(f); res(); } return; }
      a.walk += (1 - a.walk) * Math.min(1, dt * 6);
      const s = Math.min(d, speed * dt * (0.4 + 0.6 * Math.min(1, d / 0.25)));
      a.root.position = [p[0] + dx / d * s, 0, p[2] + dz / d * s]; a.root.rotation = [0, Math.atan2(dx, dz), 0];
    };
    anims.add(f);
  });
}
// ---------- Fig. 12: la nonna chiama a tavola ----------
async function readyAtTable(ctx) {
  const { room, npcs } = ctx, S = NK.spots;
  await fadeToWhite(() => {
    room.level.doorLeaf.rotation = [0, 0, 0];
    room.place(S.meStove, -0.25); room.avatar.setPose(null);
    standAt(ctx, npcs.matilde, S.matildeStove, -0.35); npcs.matilde.root.visible = true;
    standAt(ctx, npcs.nonna, S.nonnaFrigo, 0.55);
    room.shot = { pos: [-0.75, 1.52, 1.95], target: [0.65, 1.15, -1.45], fov: 44, snap: true };
  });
  await wait(600);
  await say(ctx, npcs.nonna, NONNA, 'Le lasagne sono pronte a tavola!');
}

// ===================== CENA (Fig. 13) =====================
async function dinner(ctx) {
  const { room, npcs, tween } = ctx, S = NK.spots, T = NK.table, TH = NK.TH, L = room.level;
  const plates = [];
  if (!ctx.tray) { const tray = new Node(); tray.add(teglia()); const las = lasagnaFill(1); tray.add(las); room.level.root.add(tray); ctx.tray = tray; ctx.lasagna = las; }
  ctx.steam?.stop();
  await fadeToWhite(() => {
    // le tre si siedono: nonna, protagonista, cugina (dal busto in su)
    // sedute: le teste quasi alla stessa altezza (le proporzioni dei modelli sono diverse; sotto il tavolo non si vede)
    const sit = (a, p, top) => { const h = a.cfg.preset ? (PRESETS[a.cfg.preset]?.height || 1.66) : (a.cfg.model === 'nonna' ? 1.58 : 1.64); a.root.position = [p[0], top - h, p[2]]; a.root.rotation = [0, 0, 0]; a.sit = 1; a.walk = 0; };
    for (const a of [npcs.nonna, npcs.matilde]) { const C = L.colliders; if (a._col && C.includes(a._col)) C.splice(C.indexOf(a._col), 1); a._col = null; a.root.visible = true; }
    sit(npcs.nonna, S.seats[0], 1.4); sit(room.avatar, S.seats[1], 1.46); sit(npcs.matilde, S.seats[2], 1.42);
    npcs.nonna.setPose(null); npcs.matilde.setPose(null); room.avatar.setPose('sideDown');
    room.avatar.root.visible = true;
    // tavola apparecchiata: piatti, bicchieri d'acqua, posate e tovaglioli; la teglia al centro
    for (const p of S.seats) {
      const pl = dinnerPlate(); pl.position = [p[0], TH + 0.002, 0.03]; L.root.add(pl); plates.push(pl);
      const cu = cutlery(); cu.position = [p[0], TH + 0.002, 0.03]; L.root.add(cu);
      const gl = waterGlass(); gl.position = [p[0] - 0.17, TH + 0.002, 0.17]; L.root.add(gl);
    }
    ctx.tray.position = [T[0], TH + 0.002, 0.42]; ctx.tray.rotation = [0, 0, 0];
    const fy = NK.SEAT + 0.75;
    room.shot = { pos: [T[0], fy + 0.05, 1.55], target: [T[0], fy - 0.17, -0.33], fov: 42, snap: true };
  });
  await wait(700);
  // la nonna serve le lasagne nei piatti (le porzioni passano dalla teglia ai piatti)
  const slices = [];
  for (const pl of plates) {
    const sl = lasagnaSlice(); L.root.add(sl);
    const from = [ctx.tray.position[0], TH + 0.06, ctx.tray.position[2]], to = [pl.position[0], TH + 0.012, pl.position[2]];
    await tween(650, (e) => { sl.position = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e + Math.sin(e * Math.PI) * 0.12, from[2] + (to[2] - from[2]) * e]; });
    slices.push(sl);
  }
  // mangiano insieme chiacchierando (braccia ferme, teste ferme), con pochi cuoricini di approvazione
  const hearts = fewHearts(ui(), 7);
  cleanups.add(() => hearts.dispose());
  // REVISIONE: a tavola tutte insieme la scena è solo visiva (niente fumetti né puntini di chiacchiera)
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < 3; i++) {
      const sl = slices[i]; await tween(380, (e) => { const s = 1 - (k * 0.35 + 0.35 * e); sl.scale = [s, 1, s]; });
      await wait(window.__s6fast ? 100 : 550);
    }
  }
  await wait(window.__s6fast ? 300 : 1200);
  // [EFFETTO VISIVO – SBLOCCO] flash, polaroid «Nuova conoscenza!» della cugina Matilde → collezione
  await polaroid(ctx.hud, MATILDE, 'matilde', { dist: 1.0, y: 1.5, fov: 25 });
  hearts.dispose();
  // [EFFETTO VISIVO] la barra delle relazioni reali aumenta
  changeVar('rapporti', RAPPORTI_CENA);
  setFlag('scena6.amica', 'matilde');
  await wait(1800);
}
// pochi cuori 3D che salgono lentamente intorno alla tavola
function fewHearts(parent, count) {
  const st = new Stage3D(parent, { className: 'stage3d hearts' });
  const hg = heartGeo(0.25), list = [], cols = ['#ef85a0', '#e8506b', '#f6b8c6'];
  for (let i = 0; i < count; i++) { const h = mesh(hg, mat(cols[i % 3], { rough: 0.4, spec: 0.3, shin: 40, double: true }), false); st.root.add(h); list.push({ h, x: ((i * 0.618) % 1) * 15 - 7.5, ph: (i * 0.377) % 1, sp: 0.1 + ((i * 0.53) % 1) * 0.06 }); }
  let t = 0; st.ticks.add((dt) => { t += dt; for (const v of list) { const k = (t * v.sp + v.ph) % 1, s = 0.3 + 0.12 * Math.sin(v.ph * 29); v.h.position = [v.x + Math.sin(t + v.ph * 7) * 0.4, -1 + k * 7, -1]; v.h.rotation = [0, Math.sin(t * 2 + v.ph * 6) * 0.6, Math.sin(t + v.ph * 3) * 0.3]; v.h.scale = [s, s, s]; } });
  return st;
}

// ===================== L'ESPERTA LAURA E IL QUESTIONARIO =====================
async function lauraIntro(ctx) {
  state.checkpoint = 'scene6q'; save();
  glEl().classList.add('blur');
  // [EFFETTO VISIVO] finita la cena compare da destra l'esperta
  const talk = new GiuliaTalk(ui(), { who: 'LAURA', cfg: LAURA, theme: 'laura' });
  await talk.enter();
  await talk.say('Vorrei farti qualche domanda sulle tue abitudini.', 1, 'INIZIA');
  ctx.talk = talk;
}
// Focus: abitudini alimentari e convivialità. REVISIONE: una sola domanda per schermata (CONTINUA dopo ognuna).
const QUIZ = [
  { key: 'chiPrepara', title: 'Quanto spesso prepari personalmente i pasti che mangi?', opts: ['Sempre', 'Spesso', 'Raramente', 'Mai'] },
  { key: 'cenaFamiglia', title: 'Con quale frequenza ceni insieme ai tuoi familiari?', opts: ['Tutti i giorni', '3-4 volte alla settimana', '1-2 volte alla settimana', 'Raramente'] },
];
async function quizPart({ hud, onDone }) {
  let q;
  await fadeToWhite(() => {
    ui().innerHTML = ''; hud.show(false); setView(null); glEl().classList.remove('blur');
    q = runChoiceQuiz(ui(), QUIZ);
  });
  const answers = await q;
  setFlag('scena6.questionario', answers);
  // FINE QUESTIONARIO: fine della scena (la conclusione arriverà con il prossimo script)
  await fadeToWhite(() => { ui().innerHTML = ''; state.checkpoint = 'scene7'; save(); onDone?.(); });
}

// ===================== dopo la Scena 6: la conclusione arriverà con il prossimo script =====================
export function showScene7({ hud, controls }) {
  setView(null);
  hud.show(true); controls.show(false);
  ui().innerHTML = '';
  ui().appendChild(el(`<div class="screen next-scene"><h1 class="title">Fine della cena</h1><p>La conclusione arriverà con il prossimo script.</p></div>`));
}
