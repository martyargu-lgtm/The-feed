// SCENA 2 – LA COLAZIONE
// Fig. 1–2 Giulia in cucina · Fig. 3 notifica sul telefono · Fig. 4 schermata di blocco · Fig. 5 chat con Giorgia e scelta
// Esito A: Giulia leggermente arrabbiata → bar del quartiere (Fig. 6): presentazioni, ordinazione libera, colazione
// → Fig. 7 polaroid "Nuova conoscenza!" (collezione del Caso B) → Rapporti reali in aumento → l'esperta Laura → questionario.
// Esito B (resto a casa): in attesa del suo script.
import { state, save, g, changeVar, setFlag, getFlag } from '../state.js';
import { el, wait as rawWait, fadeToWhite, STAGE_W, STAGE_H, CHEVRON_R, CHEVRON_L } from '../stage.js';
import { setView, toStage } from '../engine.js';
import { RoomView } from '../views.js';
import { Avatar3D, homeLook } from '../avatar3d.js';
import { Node, mesh, mat, rbox, cylinder, sphere, hexLin } from '../m3d.js';
import { Stage3D, screenPoint, facingMatrix } from '../overlay3d.js';
import { GiuliaTalk, typewriter } from '../dialogue.js';
import { SelfieBust, Bust, bustImage, sceneBackdrop } from '../bust.js';
import { tableZone } from '../world.js';
import { buildKitchen, buildBar, handPhone, roundedFrame, starGeo, foodModel, parseOrder, MENU, MENU_NAME, isDrink } from '../scene2world.js';
import { runQuestionnaire } from './questionnaire.js';
import { runHome, abortHome } from './scene2home.js';
import { heartGeo } from '../homeBreakfast.js';
import { sfx } from '../audio.js';

const ui = () => document.getElementById('ui');
const glEl = () => document.getElementById('gl');
const stageEl = () => document.getElementById('stage');
let alive = { on: true };
export function abortScene2() { alive.on = false; abortHome(); }
const wait = (ms) => { const a = alive; return new Promise(r => rawWait(ms).then(() => a.on && r())); };

export const NPC = {
  giorgia: { model: 'giorgia', base: 'F', name: 'GIORGIA', color: '#e9a23b' },
  alice: { model: 'alice', base: 'F', name: 'ALICE', color: '#d9739a' },
  cameriera: { model: 'cameriera', base: 'F', name: 'CAMERIERA', color: '#7aa36d' },
  laura: { model: 'laura', base: 'F', name: 'LAURA', color: '#7cb9d6' },
};
// colazioni delle due amiche (la giocatrice sceglie la sua scrivendola)
const FRIENDS_ORDER = { giorgia: ['cappuccino', 'briocheCioccolato'], alice: ['te', 'biscotti'] };
export const RAPPORTI_BAR = 25;
// percorso della cameriera tra la porta del bar e il tavolino: passa dietro ad Alice, lontano dalla telecamera
const WAY = [[-1.0, 0, -1.85], [1.45, 0, -1.85]];   // aumento della barra "Rapporti reali" dopo la colazione con le amiche

export async function runScene2({ hud, controls, bindRoom, onDone }) {
  alive = { on: true };
  state.varsActive = true;
  if (state.checkpoint === 'scene2b' || state.checkpoint === 'scene2bq' || location.hash.startsWith('#s2b')) return runHome({ hud, controls, bindRoom, onDone });
  const resumeQuiz = state.checkpoint === 'scene2q';
  if (!resumeQuiz) { state.checkpoint = 'scene2'; save(); }
  hud.show(true); controls.show(false);
  ui().innerHTML = '';
  const dbg = (location.hash.match(/#s2:(\w+)/) || [])[1];   // prove: #s2:bar, #s2:ordine, #s2:laura, #s2:quiz

  if (!resumeQuiz && !dbg) {
    const choice = await kitchen({ hud, controls, bindRoom });
    if (!alive.on) return;
    if (choice === 'casa') { await fadeToWhite(() => { ui().innerHTML = ''; }); return runHome({ hud, controls, bindRoom, onDone }); }
  }
  if (dbg === 'quiz') { await questionnairePart({ hud, onDone }); return; }
  if (dbg === 'eat') window.__s2dbg = true;
  const bar = await barScene({ hud, controls, bindRoom, skipToLaura: resumeQuiz || dbg === 'laura', dbg });
  if (!alive.on) return;
  await lauraIntro(bar);
  await questionnairePart({ hud, onDone, bar });
}

// ===================== CUCINA =====================
async function kitchen({ hud, controls, bindRoom }) {
  const room = new RoomView(homeLook(state.avatar), buildKitchen);
  bindRoom?.(room); room.controls = controls; room.paused = true;
  setView(room);
  glEl().classList.add('blur');
  // Fig. 1: la cucina sfocata dietro a Giulia, senza la protagonista
  room.avatar.root.visible = false;
  room.shot = { pos: [-0.2, 1.55, 2.2], target: [0.15, 1.15, -1.0], fov: 50, snap: true };

  // ---------- Fig. 2: entra Giulia ----------
  await wait(800);
  const talk = new GiuliaTalk(ui());
  await talk.enter();
  await talk.say('Ora però passiamo a un altro momento importante della tua routine: la colazione!', 3, 'INIZIA LA COLAZIONE!');

  // ---------- Fig. 3: la protagonista in cucina con il telefono in mano ----------
  const spot = room.level.spots.phone;
  let phoneProp;
  await fadeToWhite(() => {
    talk.remove(); glEl().classList.remove('blur');
    room.avatar.root.visible = true;
    room.place(spot, 0);
    room.shot = { pos: [-0.35, 1.5, 1.75], target: [0.2, 1.12, -1.1], fov: 44, snap: true };
    room.avatar.setPose(null);   // braccio steso lungo il corpo, telefono in mano
    phoneProp = room.avatar.holdProp(handPhone().at(0.012, -0.1, 0.0).rot(0, Math.PI / 2, 0));
  });
  await wait(1100);
  // vibrazione della notifica: il telefono in mano trema un attimo
  const buzz = { t: 0 };
  room.extraTick = (dt) => { buzz.t += dt; if (phoneProp && buzz.t < 0.6) phoneProp.children[0].rotation = [0, Math.PI / 2, Math.sin(buzz.t * 60) * 0.08]; };
  await wait(700);

  // ---------- Fig. 4: lo schermo del telefono sale dal basso ----------
  const ticks = new Set();
  room.extraTick = (dt) => ticks.forEach(f => f(dt));
  const phone = new PhoneUI(room, ticks);
  const giorgiaIcon = await bustImage(NPC.giorgia, 160, { dist: 0.85, y: 1.45, fov: 26 }).catch(() => '');
  phone.lock(giorgiaIcon);
  await phone.rise();
  await phone.waitRead();

  // ---------- Fig. 5: il messaggio di Giorgia e la scelta ----------
  phone.chat(giorgiaIcon);
  const choice = await phone.ask('Eii!!  Andiamo a fare colazione insieme?', [
    { id: 'casa', label: `Resto a casa, preparo una colazione ${g('da vera Clean Girl', 'da vero Clean Boy', 'in perfetto stile Clean Girl')}!` },
    { id: 'bar', label: 'Certo! Arrivo subito' },
  ]);
  setFlag('scena2.scelta', choice);
  await wait(900);
  await phone.drop();
  ticks.clear(); room.extraTick = null;

  if (choice === 'bar') {
    // ---------- Esito A: Giulia leggermente arrabbiata, prima del bar ----------
    let t2;
    await fadeToWhite(() => { room.avatar.dropProps(); room.avatar.setPose(null); room.avatar.root.visible = false; glEl().classList.add('blur'); room.shot = { pos: [-0.2, 1.55, 2.2], target: [0.15, 1.15, -1.0], fov: 50, snap: true }; t2 = new GiuliaTalk(ui()); });
    await t2.enter();
    await t2.say(`Colazione fuori? Oh ${g('girl', 'boy', 'bestie')}... Non era proprio nei piani di una giornata healthy.`, 1);
    await fadeToWhite(() => { t2.remove(); ui().innerHTML = ''; glEl().classList.remove('blur'); });
  }
  return choice;
}

// ---------- il telefono grande davanti alla telecamera: cornice 3D, schermo dell'interfaccia (Fig. 4–5) ----------
export class PhoneUI {
  constructor(room, ticks) {
    this.room = room; this.ticks = ticks;
    this.W = 500; this.H = 1000; this.cy = 545; this.k = 0; this.dir = 0;
    const dist = 0.5, cam = room.camera, mpp = 2 * dist * Math.tan(cam.fov * Math.PI / 360) / STAGE_H;   // metri per pixel
    this.dist = dist;
    const g = new Node(), ink = mat('#161515', { rough: 0.35, spec: 0.35, shin: 60 });
    g.add(mesh(roundedFrame(this.W * mpp, this.H * mpp, 78 * mpp, 22 * mpp, 18 * mpp), ink));
    // vetro nero pieno tra la cornice e lo schermo (come un telefono vero)
    g.add(mesh(roundedFrame((this.W - 10) * mpp, (this.H - 10) * mpp, 74 * mpp, (this.W / 2 - 6) * mpp, 4 * mpp), mat('#0b0b0c', { rough: 0.25, spec: 0.3, shin: 70 }), false).at(0, 0, 2 * mpp));
    for (const [y, h] of [[0.22, 90], [0.08, 60], [0.0, 60]]) g.add(mesh(rbox(8 * mpp, h * mpp, 10 * mpp, 0.3), ink).at(-(this.W / 2 + 3) * mpp, y * this.H * mpp, 0));
    g.add(mesh(rbox(8 * mpp, 120 * mpp, 10 * mpp, 0.3), ink).at((this.W / 2 + 3) * mpp, 0.15 * this.H * mpp, 0));
    this.holder = new Node(); this.holder.matrix = new Float32Array(16); this.holder.add(g); this.holder.visible = false;
    room.level.root.add(this.holder);
    this.el = el(`<div class="phone-ui"><div class="ph-scr"></div><div class="ph-island"></div></div>`);
    this.scr = this.el.querySelector('.ph-scr');
    ui().appendChild(this.el);
    this.tick = (dt) => {
      if (this.dir) this.k = Math.max(0, Math.min(1, this.k + dt * 1.8 * this.dir));
      const e = 1 - Math.pow(1 - this.k, 3), y = this.cy + (1 - e) * 1150;
      this.holder.matrix = facingMatrix(this.room.camera, screenPoint(this.room.camera, STAGE_W / 2, y, this.dist), 0, 1);
      this.holder.visible = this.k > 0.001;
      this.el.style.transform = `translate(-50%,-50%) translateY(${y - this.cy}px)`;
    };
    ticks.add(this.tick); this.tick(0);
  }
  rise() { this.dir = 1; if (this.scr.classList.contains('lock')) sfx('notifica', 0.3); return wait(700); }   // la notifica suona quando compare il telefono
  async drop() { this.dir = -1; await wait(750); this.ticks.delete(this.tick); this.room.level.root.remove(this.holder); this.el.remove(); }
  lock(icon, { time = '7.00', name = 'GIORGIA', count = 1 } = {}) {
    this.scr.className = 'ph-scr lock';
    this.scr.innerHTML = `<svg class="wave" viewBox="0 0 470 970" preserveAspectRatio="none"><path d="M0 640 C120 560 230 760 470 600 L470 970 L0 970Z" fill="#f2e6d6"/><path d="M0 760 C150 690 260 880 470 760 L470 970 L0 970Z" fill="#a9c0e2" opacity=".9"/></svg>
      <div class="clock">${time}</div>
      <div class="notif"><span class="ring"></span><img src="${icon}" alt=""><div><b>${name}</b><span>${count} ${count === 1 ? 'messaggio' : 'messaggi'}</span></div></div>
      <button class="ph-btn read">Leggi</button>`;
  }
  waitRead() { return new Promise(r => this.scr.querySelector('.read').addEventListener('click', (e) => { e.currentTarget.classList.add('pressed'); r(); }, { once: true })); }
  chat(icon, { time = '7.01', name = 'GIORGIA' } = {}) {
    this.scr.className = 'ph-scr chat';
    this.scr.innerHTML = `<div class="ch-head"><span class="time">${time}</span><i class="back">${CHEVRON_L}</i><img src="${icon}" alt=""><div><b>${name}</b><span>online</span></div>
      <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="7" width="12" height="10" rx="2"/><path d="M15 11l5-3v8l-5-3"/></svg>
      <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 3h3l2 5-2 1a11 11 0 0 0 5 5l1-2 5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z"/></svg></div>
      <div class="ch-body"><div class="typing"><i></i><i></i><i></i></div></div><div class="ch-opts"></div>`;
  }
  // text: un messaggio o più messaggi in arrivo, uno dopo l'altro (con i puntini di scrittura in mezzo)
  async ask(text, opts) {
    const body = this.scr.querySelector('.ch-body'), list = Array.isArray(text) ? text : [text];
    await wait(1100);
    body.innerHTML = `<div class="msg in pop">${list[0]}</div>`;
    for (const t of list.slice(1)) {
      await wait(500);
      const ty = el('<div class="typing"><i></i><i></i><i></i></div>'); body.appendChild(ty);
      await wait(1000); ty.remove();
      body.appendChild(el(`<div class="msg in pop">${t}</div>`));
    }
    await wait(600);
    const box = this.scr.querySelector('.ch-opts');
    opts.forEach(o => box.appendChild(el(`<button class="ph-btn ph-opt pop" data-id="${o.id}">${o.label}</button>`)));
    return new Promise(r => box.querySelectorAll('.ph-opt').forEach(b => b.addEventListener('click', () => {
      box.innerHTML = '';
      body.appendChild(el(`<div class="msg out pop">${b.textContent}</div>`)); sfx('inviato');
      r(b.dataset.id);
    }, { once: true })));
  }
}

// ===================== BAR (Fig. 6–7) =====================
async function barScene({ hud, controls, bindRoom, skipToLaura, dbg }) {
  const room = new RoomView({ ...state.avatar, bag: null }, buildBar);   // al bar seduta: niente borsa
  bindRoom?.(room); room.controls = controls; room.paused = true;
  room.clear = [...hexLin(room.level.clear).map(v => Math.pow(v, 1 / 2.2)), 1];
  const L = room.level, T = L.table, seats = L.seats;
  // personaggi secondari
  const npcs = {};
  for (const k of ['giorgia', 'alice', 'cameriera']) { const a = new Avatar3D(NPC[k]); npcs[k] = a; L.root.add(a.root); }
  const seat = (a, s) => { a.root.position = s.pos.slice(); a.root.position[1] += 0.8 - a.legs[0].hip.rest[1]; a.root.rotation = [0, s.yaw, 0]; a.sit = 1; a.setPose('sideDown'); };   // il bacino sul sedile (avatar con proporzioni diverse)
  seat(npcs.giorgia, seats.giorgia); seat(npcs.alice, seats.alice);
  // la cameriera entra "scivolando" dal lato destro dell'inquadratura (senza camminata) e se ne va allo stesso modo
  const cam = npcs.cameriera, SPOT = [T[0] + 1.05, 0, T[2] + 0.25], OFF = [T[0] + 2.7, 0, T[2] + 0.45];
  cam.root.position = OFF.slice(); cam.root.visible = false; faceTo(cam, T);
  const anims = new Set();
  room.extraTick = (dt) => { for (const a of Object.values(npcs)) a.update(dt); anims.forEach(f => f(dt)); };
  const bar = { room, npcs, anims, hud };
  // inquadratura alta, dalla vita in su: le gambe restano fuori campo
  const frontShot = (snap = false) => { room.shot = { pos: [T[0] + 0.1, 1.95, T[2] + 1.85], target: [T[0] + 0.12, 1.5, T[2] - 0.2], fov: 36, snap }; };   // solo dal busto in su: niente gambe né sgabelli
  // revisione 8: la protagonista seduta alla stessa altezza delle amiche (gli avatar giocabili hanno il bacino più basso:
  // si allinea il volto a quello di Alice seduta, così in inquadratura le tre teste sono alla stessa altezza)
  const sitPlayer = () => {
    const a = room.avatar; seat(a, seats.player);
    const ref = npcs.alice.root.position[1] + npcs.alice.faceY();
    a.root.position[1] = ref - a.faceY();
    room.player.pos = seats.player.pos.slice(); frontShot(true);
  };

  if (skipToLaura || dbg === 'eat') {
    setView(room);
    await Promise.all([room.avatar.ready, ...Object.values(npcs).map(a => a.ready)]);
    sitPlayer();
    if (dbg === 'eat') {   // prova: dalla consegna delle ordinazioni alla polaroid
      cam.root.position = [T[0] + 1.05, 0, T[2] + 0.25]; cam.root.visible = true; faceTo(cam, T);
      await serveAndEat(room, npcs, ['te', 'toast'], anims, true);
      await polaroid(hud); changeVar('rapporti', RAPPORTI_BAR); await wait(2000);
    }
    return bar;
  }
  setView(room);
  room.place(L.spawn, L.spawnYaw);
  room.player.yaw = L.spawnYaw + Math.PI; room.player.pitch = 0.32; room.player.snapCamera();
  await Promise.all(Object.values(npcs).map(a => a.ready));

  // ---------- la giocatrice raggiunge il tavolino ----------
  if (dbg) window.__s2 = { room, npcs };
  if (dbg !== 'ordine') {
    hud.show(true); controls.show(true); room.paused = false;
    await explore(room, controls, { objective: 'Raggiungi Giorgia al tavolino del bar', label: 'Siediti al tavolino', pos: [seats.player.chairPos[0], 1.0, seats.player.chairPos[2]], r: 1.0, zone: tableZone(L, T[0], T[2]) });
  }
  await fadeToWhite(() => { controls.show(false); room.paused = true; ui().innerHTML = ''; sitPlayer(); });
  if (dbg !== 'ordine') {
    // Giorgia e Alice sono già sedute: la giocatrice si siede e si presenta
    const talk = new WorldTalk(room);
    await talk.say(npcs.giorgia, NPC.giorgia, 'Eii, come stai? Ti presento la mia amica Alice');
    await talk.say(room.avatar, { name: (state.name || 'TU').toUpperCase(), color: 'var(--pink)' }, 'Eii, tutto bene! Piacere di conoscerti, Alice!');
    await talk.say(npcs.alice, NPC.alice, 'Piacere mio.');
    talk.close();
  }
  // ---------- la cameriera si avvicina per prendere l'ordinazione ----------
  await slide(cam, OFF, SPOT, T, anims);
  cam.setPose(null);   // braccia stese lungo il corpo
  const order = await takeOrder(room, npcs);
  // ---------- le amiche commentano mentre la cameriera prepara ----------
  const talk = new WorldTalk(room), me = { name: (state.name || 'TU').toUpperCase(), color: 'var(--pink)' };
  const away = slide(cam, SPOT, OFF, T, anims);
  // nell'attesa le tre amiche chiacchierano
  await talk.say(npcs.giorgia, NPC.giorgia, 'Alice, raccontale del corso di fotografia che hai iniziato!');
  await talk.say(npcs.alice, NPC.alice, 'Sì! Ogni sabato giriamo per il quartiere a scattare foto. Mi sta piacendo un sacco!');
  await talk.say(room.avatar, me, 'Che bello! Mi piacerebbe provare, prima o poi.');
  await talk.say(npcs.alice, NPC.alice, 'Allora la prossima volta vieni con noi!');
  talk.close();
  await away;
  // ---------- la cameriera porta le ordinazioni ----------
  await serveAndEat(room, npcs, order, anims, false);   // REVISIONE: mentre mangiano tutte insieme la scena è solo visiva (nessun dialogo)
  // ---------- Fig. 7: polaroid "Nuova conoscenza!" ----------
  await polaroid(hud);
  // ---------- la barra "Rapporti reali" aumenta ----------
  changeVar('rapporti', RAPPORTI_BAR);
  setFlag('scena2.amica', 'alice');
  await wait(2000);
  return bar;
}

// in esplorazione: raggiungere un punto e premere Interagisci
function explore(room, controls, { objective, label, pos, r = 1.05, zone = null }) {
  return new Promise((done) => {
    const u = ui(); u.innerHTML = '';
    const obj = el(`<div class="objective pop">${objective}</div>`), prompt = el('<div class="prompt hidden"></div>');
    u.appendChild(obj); u.appendChild(prompt);
    room.level.interactables = [{ id: 'goal', label, pos, r, zone }];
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

// cammina lungo i punti indicati (animazione di camminata dei personaggi secondari)
function walkTo(a, pts, anims, speed = 1.15) {
  return new Promise((res) => {
    let i = 0;
    const f = (dt) => {
      const p = a.root.position, q = pts[i], dx = q[0] - p[0], dz = q[2] - p[2], d = Math.hypot(dx, dz);
      a.walk += (1 - a.walk) * Math.min(1, dt * 8);
      if (d < 0.04) { i++; if (i >= pts.length) { anims.delete(f); a.walk = 0; res(); } return; }
      const s = Math.min(d, speed * dt);
      a.root.position = [p[0] + dx / d * s, 0, p[2] + dz / d * s];
      let yaw = a.root.rotation[1], want = Math.atan2(dx, dz), dy = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
      a.root.rotation = [0, yaw + dy * Math.min(1, dt * 10), 0];
    };
    anims.add(f);
  });
}
// la cameriera "scivola" da un punto all'altro, sempre rivolta al tavolino e senza animazione di camminata
export function slide(a, from, to, look, anims, ms = 1100) {
  a.root.visible = true; a.walk = 0;
  return new Promise((res) => {
    let t = 0;
    const f = (dt) => {
      t = Math.min(1, t + dt * 1000 / ms); const e = t * t * (3 - 2 * t);
      a.root.position = [from[0] + (to[0] - from[0]) * e, 0, from[2] + (to[2] - from[2]) * e]; faceTo(a, look);
      if (t >= 1) { anims.delete(f); res(); }
    };
    anims.add(f);
  });
}
export function faceTo(a, p) { const r = a.root.position; a.root.rotation = [0, Math.atan2(p[0] - r[0], p[2] - r[2]), 0]; }

// ---------- vignette di dialogo sopra la testa dei personaggi nel mondo 3D ----------
export class WorldTalk {
  constructor(room) {
    this.room = room;
    this.node = el(`<div class="wtalk"><div class="wb"><div class="who"></div><div class="txt"></div><div class="extra"></div>
      <button class="next" aria-label="Avanti">${CHEVRON_R.replace('currentColor', '#fff')}</button></div></div>`);
    ui().appendChild(this.node);
    this.wb = this.node.querySelector('.wb'); this.who = this.node.querySelector('.who'); this.txt = this.node.querySelector('.txt');
    this.extra = this.node.querySelector('.extra'); this.next = this.node.querySelector('.next');
    this.actor = null;
    this.prev = room.onTick;
    room.onTick = (dt) => { this.prev?.(dt); this.place(); };
  }
  place() {
    const a = this.actor; if (!a) return;
    const top = a.root.position, sit = a.sit ? 0.5 : 0;
    const p = toStage([top[0], top[1] + 1.82 - sit * 0.0, top[2]], this.room.camera);
    const w = this.wb.offsetWidth, h = this.wb.offsetHeight;
    const x = Math.max(30 + w / 2, Math.min(STAGE_W - 30 - w / 2, p.x)), y = Math.max(250 + h, Math.min(STAGE_H - 40, p.y));
    this.wb.style.left = (x - w / 2) + 'px'; this.wb.style.top = (y - h) + 'px';
    this.wb.style.setProperty('--tail', Math.max(60, Math.min(w - 60, p.x - (x - w / 2))) + 'px');
  }
  // actor: Avatar3D che parla; who: { name, color }; opts.html: contenuto aggiuntivo (es. il menù); opts.onNext: chiamata dentro al tocco
  say(actor, who, text, { html = '', onNext = null, wait: noNext = false } = {}) {
    if (this.actor) this.actor.talk = false;
    this.actor = actor; actor.talk = true;
    this.who.textContent = who.name; this.who.style.background = who.color;
    this.extra.innerHTML = html; this.extra.classList.toggle('on', !!html);
    this.wb.classList.remove('in'); void this.wb.offsetWidth; this.wb.classList.add('in');
    this.next.classList.remove('on');
    this.place();
    const tw = typewriter(this.txt, text);
    const skip = () => tw.finish();
    this.wb.addEventListener('pointerdown', skip);
    return new Promise(async (res) => {
      await tw.promise; this.wb.removeEventListener('pointerdown', skip);
      setTimeout(() => { if (this.actor === actor) actor.talk = false; }, 200);
      if (noNext) { res(); return; }
      this.next.classList.add('on');
      this.next.addEventListener('click', (e) => { e.stopPropagation(); onNext?.(); res(); }, { once: true });
    });
  }
  close() { if (this.actor) this.actor.talk = false; this.room.onTick = this.prev; this.node.remove(); }
}

// ---------- ordinazione: la cameriera elenca prima le bevande e poi il cibo, la giocatrice scrive il proprio ordine ----------
async function takeOrder(room, npcs) {
  const talk = new WorldTalk(room), cam = npcs.cameriera, who = NPC.cameriera;
  const list = (items) => `<ul class="menu-list">${items.map(i => `<li>${i.name}</li>`).join('')}</ul>`;
  await talk.say(cam, who, 'Buongiorno! Cosa vi porto per colazione?');
  await talk.say(cam, who, 'Da bere abbiamo:', { html: list(MENU.bevande) });
  // il campo di testo si prepara prima, così la tastiera si apre subito al tocco
  const panel = el(`<div class="order-panel hidden">
      <div class="menu-card"><div><b>BEVANDE</b>${list(MENU.bevande)}</div><div><b>DA MANGIARE</b>${list(MENU.cibi)}</div></div>
      <div class="order-box"><label>Scrivi la tua ordinazione</label>
      <input class="field order-in" type="text" maxlength="120" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send" placeholder="Es. un cappuccino e una brioche">
      <button class="btn ord">ORDINA</button></div></div>`);
  ui().appendChild(panel);
  const input = panel.querySelector('input'), btn = panel.querySelector('.ord');
  const open = () => { talk.node.classList.add('hidden'); panel.classList.remove('hidden'); input.value = ''; input.focus({ preventScroll: true }); };
  await talk.say(cam, who, 'Da mangiare invece:', { html: list(MENU.cibi), onNext: open });
  for (;;) {
    const text = await new Promise((r) => {
      const go = () => { const v = input.value.trim(); if (!v) { panel.querySelector('.order-box').classList.remove('shake'); void panel.offsetWidth; panel.querySelector('.order-box').classList.add('shake'); input.focus(); return; } btn.onclick = null; input.onkeydown = null; r(v); };
      btn.onclick = go; input.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    });
    input.blur();
    const items = parseOrder(text);
    panel.classList.add('hidden'); talk.node.classList.remove('hidden');
    await talk.say(room.avatar, { name: (state.name || 'TU').toUpperCase(), color: 'var(--pink)' }, text);
    if (items.length) {
      setFlag('scena2.ordine', { testo: text, voci: items });
      talk.close(); panel.remove();
      return items;
    }
    await talk.say(cam, who, 'Mi dispiace, questo non ce l’abbiamo! Scegli qualcosa dal menù.', { onNext: open });
  }
}

// ---------- la cameriera porta tutto su un vassoio; le tre amiche mangiano sorridenti con le stelline ----------
async function serveAndEat(room, npcs, order, anims, here = false, afterServe = null) {
  const L = room.level, T = L.table, cam = npcs.cameriera;
  const diners = { player: room.avatar, giorgia: npcs.giorgia, alice: npcs.alice };
  const orders = { player: order, ...FRIENDS_ORDER };
  // vassoio con tutte le ordinazioni, tenuto davanti alla cameriera
  const tray = new Node(); tray.add(mesh(cylinder(0.24, 0.24, 0.015, 32), mat('#c9a77d', { rough: 0.5 })));
  tray.add(mesh(cylinder(0.25, 0.25, 0.03, 32, false), mat('#b58f62', { double: true })));
  const plates = [];
  Object.entries(orders).forEach(([who, items], wi) => items.forEach((id, k) => {
    const f = foodModel(id); const n = plates.length;
    const a = n * 2.4, rr = n ? 0.15 : 0; f.node.position = [Math.cos(a) * rr * 0.9, 0.012, Math.sin(a) * rr * 0.9]; f.node.scale = [0.75, 0.75, 0.75];
    tray.add(f.node); plates.push({ who, id, f, k });
  }));
  L.root.add(tray);
  const followTray = (dt) => { const p = cam.root.position, y = cam.root.rotation[1]; tray.position = [p[0] + Math.sin(y) * 0.44, 1.08, p[2] + Math.cos(y) * 0.44]; tray.rotation = [0, y, 0]; };   // vassoio lontano dal grembiule
  cam.setPose('tray'); anims.add(followTray); followTray(0);
  const SPOT = [T[0] + 1.05, 0, T[2] + 0.25], OFF = [T[0] + 2.7, 0, T[2] + 0.45];
  if (!here) await slide(cam, OFF, SPOT, T, anims);
  faceTo(cam, T); followTray(0);
  await wait(300);
  // ogni piatto vola sul tavolino davanti alla persona giusta
  const place = (who, k, id) => {
    const s = L.seats[who], dx = s.pos[0] - T[0], dz = s.pos[2] - T[2], d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d;
    const side = (isDrink(id) ? 1 : -1) * 0.1;
    return [T[0] + ux * 0.24 - uz * side, L.tableH, T[2] + uz * 0.24 + ux * side];
  };
  // REVISIONE (30/11 bis): i piattini non si sovrappongono — si calcolano prima tutte le posizioni e si separano
  const RAD = (id) => isDrink(id) ? (id === 'succo' ? 0.045 : 0.075) : (id === 'biscotti' ? 0.088 : 0.095);
  const byWho = {}; plates.forEach(p => (byWho[p.who] = byWho[p.who] || []).push(p));
  for (const list of Object.values(byWho)) {
    // per ogni persona: le bevande a destra, i cibi a sinistra, distribuiti lungo il bordo davanti a lei
    const sorted = [...list].sort((a, b) => (isDrink(b.id) ? 1 : 0) - (isDrink(a.id) ? 1 : 0));
    sorted.forEach((p, j) => { p.lat = (j - (sorted.length - 1) / 2) * 0.2; });
  }
  for (const p of plates) {
    const s = L.seats[p.who], dx = s.pos[0] - T[0], dz = s.pos[2] - T[2], d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d;
    p.to = [T[0] + ux * 0.25 - uz * p.lat, L.tableH, T[2] + uz * 0.25 + ux * p.lat];
  }
  for (let it = 0; it < 80; it++) {   // separazione: distanza minima = somma dei raggi + 1,5 cm; tutto dentro il piano (r 0,42)
    for (let i = 0; i < plates.length; i++) for (let j = i + 1; j < plates.length; j++) {
      const A = plates[i], B = plates[j], ex = B.to[0] - A.to[0], ez = B.to[2] - A.to[2], dd = Math.hypot(ex, ez) || 1e-4, need = RAD(A.id) + RAD(B.id) + 0.015;
      if (dd < need) { const k = (need - dd) / 2 / dd; A.to[0] -= ex * k; A.to[2] -= ez * k; B.to[0] += ex * k; B.to[2] += ez * k; }
    }
    for (const p of plates) { const ex = p.to[0] - T[0], ez = p.to[2] - T[2], dd = Math.hypot(ex, ez), lim = 0.41 - RAD(p.id); if (dd > lim) { p.to[0] = T[0] + ex / dd * lim; p.to[2] = T[2] + ez / dd * lim; } }
  }
  anims.delete(followTray);
  for (const p of plates) {
    const from = [0, 1, 2].map(i => tray.position[i] + p.f.node.position[i] * (i === 1 ? 1 : 1));
    tray.remove(p.f.node); L.root.add(p.f.node);
    const to = p.to; let t = 0;
    p.f.node.scale = [1, 1, 1];
    await new Promise((res) => { const f = (dt) => { t = Math.min(1, t + dt * 2.6); const e = t * t * (3 - 2 * t); p.f.node.position = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e + Math.sin(Math.PI * e) * 0.12, from[2] + (to[2] - from[2]) * e]; if (t >= 1) { anims.delete(f); res(); } }; anims.add(f); });
    await wait(80);
  }
  L.root.remove(tray); cam.setPose(null);
  setFlag('scena2.colazioneBar', order);
  // la cameriera torna al bancone
  slide(cam, SPOT, OFF, T, anims);
  if (afterServe) await afterServe();
  // mangiano sorridenti, con le stelline intorno (felicità); le braccia restano ferme sul tavolino
  const starG = heartGeo(0.3), HEARTS = ['#ef85a0', '#e8506b', '#f6b8c6'].map(c => mat(c, { rough: 0.4, spec: 0.3, shin: 40, double: true })), stars = [];   // cuori (non stelline)
  for (const [who, a] of Object.entries(diners)) {
    for (let i = 0; i < 4; i++) { const s = mesh(starG, HEARTS[i % 3], false); s.scale = [0, 0, 0]; L.root.add(s); stars.push({ s, a, ph: i * Math.PI / 2 + (who.length), r: 0.2 + (i % 2) * 0.05, h: 1.62 + (i % 3) * 0.1 }); }
  }
  let T0 = 0;
  const eatTick = (dt) => {
    T0 += dt;
    for (const a of Object.values(diners)) { a.setPose('sideDown'); a.happy = false; }   // teste ferme
    for (const p of plates) { const k = Math.max(0.3, 1 - T0 / 9); p.f.edible.forEach(e => { if (!e._s) e._s = e.scale.slice(); e.scale = isDrink(p.id) ? [e._s[0], e._s[1] * k, e._s[2]] : e._s.map(v => v * k); }); }
    for (const st of stars) {
      const p = st.a.root.position, k = Math.min(1, T0 * 1.5) * (0.75 + 0.25 * Math.sin(T0 * 4 + st.ph)), sc = 0.06 * k;
      const ang = T0 * 1.2 + st.ph;
      st.s.position = [p[0] + Math.cos(ang) * st.r, p[1] + st.h + Math.sin(T0 * 2 + st.ph) * 0.05, p[2] + Math.sin(ang) * st.r];
      st.s.rotation = [0, T0 * 2 + st.ph, 0]; st.s.scale = [sc, sc, sc];
    }
  };
  anims.add(eatTick);
  await wait(8000);
  anims.delete(eatTick);
  for (const st of stars) L.root.remove(st.s);
  for (const a of Object.values(diners)) { a.setPose('sideDown'); a.happy = false; }
}

// ---------- Fig. 7: flash, polaroid con il ritratto 3D di Alice, stelline, poi vola nella collezione ----------
export async function polaroid(hud, cfg = NPC.alice, id = 'alice', bustOpts = { dist: 1.0, y: 1.43, fov: 25 }) {
  // REVISIONE (30/11 bis): sfondo della foto = la scena in cui è stata scattata; dietro la polaroid la scena è sfocata
  const bgUrl = sceneBackdrop(400);
  if (bgUrl) { state.polBg = { ...(state.polBg || {}), [id]: bgUrl }; save(); }
  const wasBlur = glEl().classList.contains('blur');
  glEl().classList.add('blur');
  const flash = el('<div class="flash-white"></div>');
  stageEl().appendChild(flash); setTimeout(() => flash.remove(), 900);
  await rawWait(160);
  const card = el(`<div class="polaroid"><canvas class="pic"></canvas><div class="cap">Nuova conoscenza!</div></div>`);
  const layer = el('<div class="pol-layer"></div>'); layer.appendChild(card); ui().appendChild(layer);
  // REVISIONE: la polaroid è un selfie della protagonista con il personaggio appena conosciuto (non la foto del solo amico)
  const pic = card.querySelector('.pic');
  if (bgUrl) pic.style.background = `#f6dfe1 center / cover url(${bgUrl})`;
  const bust = new SelfieBust(pic, state.avatar, cfg, { w: 460, h: 460, bg: bgUrl ? null : '#f6dfe1' });
  // stelline 3D che fluttuano intorno alla foto
  const st = new Stage3D(layer, { className: 'stage3d petals' });
  const petals = [], pink = ['#f6b8c6', '#f2a7b8', '#fbd3dc', '#ffffff'];
  const sg = heartGeo(0.3);
  for (let i = 0; i < 26; i++) {
    const star = true;   // solo stelline (niente petali)
    const m = mesh(sg, mat(['#ef85a0', '#e8506b', '#f6b8c6', '#ffffff'][i % 4], { rough: 0.4, spec: 0.3, shin: 40, double: true }), false);
    const a = i / 26 * Math.PI * 2, R = 3.4 + (i % 4) * 0.5;
    petals.push({ m, a, R, y0: (i % 5 - 2) * 0.9, sp: 0.15 + (i % 3) * 0.08, star });
    st.root.add(m);
  }
  let t = 0;
  st.ticks.add((dt) => {
    t += dt;
    for (const p of petals) {
      const a = p.a + t * p.sp, s = Math.min(1, t * 2);
      p.m.position = [Math.cos(a) * p.R, p.y0 + Math.sin(t * 1.3 + p.a) * 0.4 - t * 0.25, Math.sin(a) * 0.5];
      p.m.rotation = [t + p.a, t * 1.5, p.a];
      const k = (p.star ? 0.32 : 0.26) * s; p.m.scale = p.star ? [k, k, k] : [k * 1.4, k * 0.5, k];
    }
  });
  await bust.ready;
  await rawWait(window.__polHold || 3200);   // revisione 30/11 bis: un po' più di tempo per leggere «Nuova conoscenza!»   // __polHold: solo per le prove automatiche
  // la card si rimpicciolisce e vola verso l'angolo (collezione del Caso B)
  state.collezione = Array.from(new Set([...(state.collezione || []), id])); save();
  const target = hud.collectionPoint();
  card.style.setProperty('--tx', (target.x - STAGE_W / 2) + 'px'); card.style.setProperty('--ty', (target.y - STAGE_H / 2) + 'px');
  card.classList.add('fly'); st.canvas.classList.add('out');
  await rawWait(900);
  hud.refresh(); hud.bumpCollection();
  bust.dispose(); st.dispose(); layer.remove();
  if (!wasBlur) glEl().classList.remove('blur');
}

// ===================== L'ESPERTA LAURA =====================
async function lauraIntro(bar) {
  state.checkpoint = 'scene2q'; save();
  let talk;
  await fadeToWhite(() => { ui().innerHTML = ''; glEl().classList.add('blur'); talk = new GiuliaTalk(ui(), { who: 'LAURA', cfg: NPC.laura, theme: 'laura' }); });
  await talk.enter();
  await talk.say('Ciao, sono Laura! Vorrei farti qualche domanda sulle tue abitudini alimentari. Non ci sono risposte giuste o sbagliate.', 1, 'INIZIA');
  bar.talk = talk;
}

async function questionnairePart({ hud, onDone, bar }) {
  const order = getFlag('scena2.ordine')?.voci || getFlag('scena2.colazioneBar') || [];
  let q;
  await fadeToWhite(() => { bar?.talk?.remove(); hud.show(false); setView(null); glEl().classList.remove('blur'); ui().innerHTML = ''; q = runQuestionnaire(ui(), { order }); });
  const answers = await q;
  setFlag('scena2.questionario', answers);
  await fadeToWhite(() => { ui().innerHTML = ''; state.checkpoint = 'scene3'; save(); onDone?.(); });
}
