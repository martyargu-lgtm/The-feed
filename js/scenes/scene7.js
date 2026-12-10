// SCENA 7 – CONCLUSIONE DELL'ULTIMO LIVELLO (script dell'utente + Post 1–5).
// [VARIABILE DI GIOCO] si controlla la collezione delle conoscenze (Alice, Alberto, commessa, Matilde):
//  • CASO A – nessuna conoscenza: la stanza di sera → compare il telefono → Instagram con TUTTI i momenti persi
//    (10 secondi di scorrimento libero) → Giulia entra da destra: «Non basta ancora…» → Giulia diventa più pressante.
//  • CASO B – almeno una conoscenza: sulla parete le Polaroid (i selfie con i personaggi conosciuti, come nel Post 5);
//    la giocatrice si avvicina, tocca una foto per vederla da vicino e scorre tra i ricordi (cuori e particelle luminose);
//    poi prende il telefono dal comodino e vede su Instagram solo i momenti a cui ha rinunciato (10 secondi).
//  • Fine: «Fine della giornata 1».
import { state, save, g, setFlag, VAR_MAX } from '../state.js';
import { el, wait as rawWait, fadeToWhite, STAGE_W, STAGE_H, CHEVRON_L, CHEVRON_R } from '../stage.js';
import { setView, toStage, renderer } from '../engine.js';
import { RoomView } from '../views.js';
import { homeLook } from '../avatar3d.js';
import { Node, mesh, mat, sphere } from '../m3d.js';
import { GiuliaTalk } from '../dialogue.js';
import { bustImage } from '../bust.js';
import { heartGeo } from '../homeBreakfast.js';
import { PhoneUI } from './scene2.js';
import { BR, buildNightRoom, wallPolaroid, wallLayout } from '../scene7world.js';
import { MOMENTS, selfieCanvas } from '../scene7posts.js';
import { showDays } from './days.js';
import { sfx } from '../audio.js';

const ui = () => document.getElementById('ui');
const glEl = () => document.getElementById('gl');
let alive = { on: false };
const cleanups = new Set();
const wait = (ms) => rawWait(ms).then(() => { if (!alive.on) throw new Error('scene7-abort'); });
const stagePt = (e) => { const r = document.getElementById('stage').getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * STAGE_W, y: (e.clientY - r.top) / r.height * STAGE_H }; };
const SCROLL_SECS = 10;

// luce della sera: ambiente più basso e caldo, la luce soffusa arriva dalle lampade sul comodino
let keepLights = null;
function eveningLights(on) {
  const L = renderer.lights;
  if (on && !keepLights) {
    keepLights = { sky: L.sky, ground: L.ground, key: L.key, keyCol: L.keyCol, fill: L.fill, fillCol: L.fillCol, wrap: L.wrap };
    Object.assign(L, { sky: [0.36, 0.3, 0.27], ground: [0.33, 0.25, 0.2], key: [-0.2, 0.75, 0.62].map((v, i, a) => v / Math.hypot(...a)), keyCol: [0.6, 0.46, 0.32], fill: [0.6, 0.35, 0.7].map((v, i, a) => v / Math.hypot(...a)), fillCol: [0.12, 0.09, 0.07], wrap: 0.5 });
  } else if (!on && keepLights) { Object.assign(L, keepLights); keepLights = null; }
}

export function abortScene7() {
  alive.on = false;
  cleanups.forEach(f => { try { f(); } catch (e) {} }); cleanups.clear();
  eveningLights(false);
}

export async function runScene7({ hud, controls, bindRoom, onDone }) {
  alive = { on: true };
  state.checkpoint = 'scene7'; save();
  try { await play({ hud, controls, bindRoom }); }
  catch (e) { if (e.message !== 'scene7-abort') throw e; return; }
  eveningLights(false);
  onDone?.();
}

async function play({ hud, controls, bindRoom }) {
  // [VARIABILE DI GIOCO] personaggi conosciuti e momenti persi
  const coll = state.collezione || [];
  const met = MOMENTS.filter(m => coll.includes(m.id)), missed = MOMENTS.filter(m => !coll.includes(m.id));
  const caso = met.length ? 'B' : 'A';
  setFlag('scena7.caso', caso);
  setFlag('scena7.ricordi', met.map(m => m.id));
  setFlag('scena7.momentiPersi', missed.map(m => m.id));
  if (location.hash.includes('#s7:')) window.__s7 = { met, missed, caso };

  // [AMBIENTAZIONE] la stanza, luce soffusa dalla lampada sul comodino
  const room = new RoomView(homeLook(state.avatar), buildNightRoom);
  bindRoom?.(room); room.controls = controls; room.paused = true;
  room.clear = [0.62, 0.53, 0.48, 1];
  const anims = new Set();
  room.extraTick = (dt) => anims.forEach(f => f(dt));
  const ctx = { room, hud, controls, anims, met, missed };

  // nel frattempo si preparano i post 3D dei momenti persi e i selfie delle polaroid
  const postsReady = preparePosts(missed);
  const selfiesReady = Promise.all(met.map(m => selfieCanvas(state.avatar, m.friend, 360, state.polBg?.[m.id]).catch(() => null)));

  await fadeToWhite(() => {
    ui().innerHTML = ''; glEl().classList.remove('blur');
    eveningLights(true);
    setView(room); hud.show(true); controls.show(false);
    room.place(BR.spawn, Math.PI);
    room.player.yaw = Math.PI + Math.PI; room.player.pitch = 0.22; room.player.snapCamera();
  });
  await room.avatar.ready;

  // [RIEPILOGO] prima delle immagini: le due variabili al centro dello schermo e il commento di Giulia
  roomShot(room);
  await wait(900);
  const scopri = `Scopri su Instagram i momenti della giornata che ti sei ${g('persa', 'perso', 'pers*')}.`;
  // Caso A: dopo il commento sul riepilogo Giulia invita subito ad aprire Instagram (stessa vignetta)
  await recap(ctx, caso === 'A' ? [scopri] : []);

  if (caso === 'A') {
    await instagram(ctx, await postsReady);
    await giuliaEnd(ctx);
  } else {
    const selfies = await selfiesReady;
    await memoryWall(ctx, selfies);
    if (missed.length) {
      await explore(ctx, { objective: 'Prendi il telefono sul comodino', label: 'Prendi il telefono', pos: [BR.nsR[0] + 0.1, 0.6, BR.nsR[2] + 0.1], r: 1.05 });
      roomShot(room, true);
      await giuliaSays(ctx, scopri);
      await instagram(ctx, await postsReady);
      roomShot(room, true);
      await giuliaSays(ctx, `${G()}, nella vita bisogna fare delle scelte. L'importante è sapere cosa viene prima.`);
    } else {
      // tutte e quattro le conoscenze: la parete è l'ultimo momento, Giulia chiude
      roomShot(room);
      await giuliaSays(ctx, `Quattro nuove persone in un giorno… ${G()}, e il tuo feed chi lo aggiorna?`);
    }
  }
  // fine della giornata
  await fadeToWhite(() => {
    cleanups.forEach(f => { try { f(); } catch (e) {} }); cleanups.clear();
    controls.show(false); controls.onAct = null; room.onTick = null; room.extraTick = null; room.paused = true;
    eveningLights(false);
    state.checkpoint = 'fine'; save();
    showEnd({ hud, controls });
  });
}

// inquadratura della protagonista in piedi nella stanza (il letto e le lampade dietro di lei)
function roomShot(room, atPhone = false) {
  const a = room.avatar;
  // rivolta verso la telecamera, con il letto e le lampade accese alle spalle
  if (atPhone) room.place([BR.nsR[0] + 0.35, 0, BR.nsR[2] + 0.95], -0.25);
  else room.place([0.35, 0, 0.25], 0);
  const p = a.root.position, yaw = a.root.rotation[1], f = [Math.sin(yaw), 0, Math.cos(yaw)];
  const fy = a.faceY();
  room.shot = { pos: [p[0] + f[0] * 1.75 + 0.25, fy - 0.12, p[2] + f[2] * 1.75], target: [p[0] - 0.1, fy - 0.38, p[2]], fov: 42, snap: true };
  a.setPose(null); a.walk = 0;
}

// in esplorazione: raggiungere un punto e premere Interagisci
function explore(ctx, { objective, label, pos, r = 1.0 }) {
  const { room, controls } = ctx;
  return new Promise((done) => {
    ui().querySelectorAll('.objective, .prompt').forEach(n => n.remove());
    const obj = el(`<div class="objective pop">${objective}</div>`), prompt = el('<div class="prompt hidden"></div>');
    ui().appendChild(obj); ui().appendChild(prompt);
    room.endShot(); room.avatar.root.visible = true; room.avatar.setPose(null);
    room.level.interactables = [{ id: 'goal', label, pos, r }];
    controls.show(true); room.paused = false;
    room.onTick = () => {
      const it = room.player.near; controls.setAct(!!it);
      if (it) { const p = toStage(it.pos, room.camera); prompt.textContent = it.label; prompt.style.left = p.x + 'px'; prompt.style.top = p.y + 'px'; prompt.classList.toggle('hidden', p.behind); }
      else prompt.classList.add('hidden');
    };
    const finish = () => {
      controls.onAct = null; room.onTick = null; controls.setAct(false); controls.show(false);
      room.level.interactables = []; room.paused = true; obj.remove(); prompt.remove(); done();
    };
    controls.onAct = () => { if (room.player.near) finish(); };
    if (window.__s7auto) setTimeout(finish, 300);
    cleanups.add(() => { controls.onAct = null; });
  });
}

// ======================================================================
// INSTAGRAM: i momenti non vissuti (10 secondi di scorrimento libero)
// ======================================================================
async function preparePosts(list) {
  const out = [];
  for (const m of list) {
    const [img, icon, likerIcon] = await Promise.all([
      m.render().catch(() => ''),
      bustImage(m.icon, 120, m.iconOpts || { dist: 0.85, y: 1.45, fov: 26 }).catch(() => ''),
      m.likerIcon ? bustImage(m.likerIcon, 80, { dist: 0.85, y: 1.45, fov: 26 }).catch(() => '') : Promise.resolve(''),
    ]);
    out.push({ ...m, img, iconUrl: icon, likerUrl: likerIcon });
  }
  return out;
}
const IC = {
  heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M12 20.5C6 16.4 3 13.3 3 9.6 3 7 5 5 7.5 5c1.8 0 3.4 1 4.5 2.6C13.1 6 14.7 5 16.5 5 19 5 21 7 21 9.6c0 3.7-3 6.8-9 10.9z"/></svg>',
  comment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M20.5 11.8a8.5 8.5 0 0 1-12.6 7.4L3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 20.5 11.8z"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M21 3 3 10.5l7 2.6L21 3zm0 0-7.6 18-3.4-7.9"/></svg>',
  save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M6 3.5h12v17l-6-4.3-6 4.3z"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><path d="M3.5 10.5 12 3.5l8.5 7V20h-5.5v-5.5h-6V20H3.5z"/></svg>',
  reels: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="M10 9l5 3-5 3z"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>',
};
function postHTML(p) {
  const av = (u, cls) => u ? `<img class="${cls}" src="${u}" alt="">` : `<span class="${cls} blank"></span>`;
  return `<article class="ig-post" data-id="${p.id}">
    <header>${av(p.iconUrl, 'ig-av')}<div><b>${p.user}</b><span>${p.place}</span></div><i class="dots">•••</i></header>
    <div class="ig-img">${p.img ? `<img src="${p.img}" alt="">` : ''}<i class="ig-big">${IC.heart}</i></div>
    <div class="ig-act"><button class="ig-like" aria-label="Mi piace">${IC.heart}</button>${IC.comment}${IC.send}<span class="sp"></span>${IC.save}</div>
    <p class="ig-likes">${av(p.likerUrl, 'ig-lav')}Piace a <b class="ig-me">te, </b><b>${p.liker}</b> e altri</p>
    <p class="ig-cap"><b>${p.user}</b> ${p.caption}</p>
  </article>`;
}
async function instagram(ctx, posts) {
  const { room, anims } = ctx;
  if (!posts.length) return;
  const ticks = new Set(); const tick = (dt) => ticks.forEach(f => f(dt)); anims.add(tick);
  const phone = new PhoneUI(room, ticks);
  cleanups.add(() => { try { phone.el.remove(); } catch (e) {} });
  const myIcon = await bustImage(state.avatar, 80, { dist: 0.85, fov: 26 }).catch(() => '');
  phone.scr.className = 'ph-scr ig';
  phone.scr.innerHTML = `<div class="ig-status"><b>21:30</b><span class="ig-sig"><i></i><i></i><i></i><i></i></span><span class="ig-bat"></span></div>
    <div class="ig-feed"><div class="ig-track">${posts.map(postHTML).join('')}<div class="ig-end">Sei in pari</div></div></div>
    <nav class="ig-nav">${IC.home}${IC.reels}${IC.send}${IC.search}${myIcon ? `<img src="${myIcon}" alt="">` : '<span class="blank"></span>'}</nav>`;
  await phone.rise();
  // [NOTA DI GAMEPLAY] 10 secondi per scorrere liberamente con il dito
  const hint = el('<div class="objective pop s7-side">Scorri il feed con il dito</div>'); ui().appendChild(hint);
  // REVISIONE 30/11: i 10 secondi restano, ma il tempo che scorre non si vede più (il timer non viene mostrato)
  const timer = el(`<div class="s6-timer s7-timer"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="bg"/><circle cx="50" cy="50" r="42" class="fg"/></svg><b>${SCROLL_SECS}</b></div>`);
  // REVISIONE 30/11: si può mettere «mi piace» ai post (cuore sotto la foto, oppure doppio tocco sulla foto)
  const liked = new Set();
  const like = (post, on = !liked.has(post.dataset.id)) => {
    const id = post.dataset.id; if (on && !liked.has(id)) sfx('like'); if (on) liked.add(id); else liked.delete(id);
    post.classList.toggle('liked', on);
    const b = post.querySelector('.ig-like'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    if (on) { const big = post.querySelector('.ig-big'); big.classList.remove('show'); void big.offsetWidth; big.classList.add('show'); }
  };
  phone.scr.querySelectorAll('.ig-post').forEach(post => {
    post.querySelector('.ig-like').addEventListener('click', (e) => { e.stopPropagation(); like(post); });
    let lastTap = 0;
    post.querySelector('.ig-img').addEventListener('click', () => { const n = performance.now(); if (n - lastTap < 350) { like(post, true); lastTap = 0; } else lastTap = n; });
  });
  const feed = phone.scr.querySelector('.ig-feed'), track = phone.scr.querySelector('.ig-track');
  let y = 0, v = 0, drag = null;
  const maxY = () => Math.max(0, track.scrollHeight - feed.clientHeight);
  const apply = () => { track.style.transform = `translateY(${-y}px)`; };
  const k = () => { const r = feed.getBoundingClientRect(); return feed.clientHeight / (r.height || 1); };   // px dello schermo → px del telefono
  // la cattura del puntatore parte solo quando il dito si muove davvero: così i tocchi sul cuore e sulla foto restano clic
  feed.addEventListener('pointerdown', (e) => { drag = { id: e.pointerId, y: e.clientY, y0: e.clientY, t: performance.now(), cap: false }; v = 0; });
  feed.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.cap) { if (Math.abs(e.clientY - drag.y0) < 6) return; drag.cap = true; feed.setPointerCapture?.(e.pointerId); }
    const dy = (e.clientY - drag.y) * k(), now = performance.now();
    y = Math.max(-60, Math.min(maxY() + 60, y - dy)); v = -dy / Math.max(1, now - drag.t) * 1000; drag.y = e.clientY; drag.t = now; apply();
  });
  const up = () => { drag = null; };
  feed.addEventListener('pointerup', up); feed.addEventListener('pointercancel', up);
  feed.addEventListener('wheel', (e) => { e.preventDefault(); y = Math.max(0, Math.min(maxY(), y + e.deltaY)); apply(); }, { passive: false });
  window.__s7scroll = (d) => { y = Math.max(0, Math.min(maxY(), y + d)); apply(); };
  const fg = timer.querySelector('.fg'), num = timer.querySelector('b');
  let t = 0;
  const secs = window.__s7fast ? 2.5 : SCROLL_SECS;
  await new Promise((res) => {
    const f = (dt) => {
      t += dt;
      if (!drag) { y += v * dt; v *= Math.pow(0.04, dt); const m = maxY(); if (y < 0) { y += (0 - y) * Math.min(1, dt * 10); v = 0; } else if (y > m) { y += (m - y) * Math.min(1, dt * 10); v = 0; } apply(); }
      const left = Math.max(0, secs - t); fg.style.strokeDashoffset = String(264 * (1 - left / secs)); num.textContent = Math.max(1, Math.ceil(left));
      if (t >= secs) { anims.delete(f); res(); }
    };
    anims.add(f);
  });
  // [TRANSIZIONE] Instagram scompare, si torna nella stanza
  hint.remove(); timer.remove();
  await phone.drop();
  anims.delete(tick);
  setFlag('scena7.instagram', { post: posts.map(p => p.id), secondi: SCROLL_SECS, like: [...liked] });
}

const G = () => g('Girl', 'Boy', 'Bestie'), gl = () => g('girl', 'boy', 'bestie');

// Giulia entra da destra, dice la sua battuta ed esce (side: vignetta in basso, per lasciare libera la scena)
async function giuliaSays(ctx, text, { side = false } = {}) {
  const talk = new GiuliaTalk(ui()); cleanups.add(() => talk.remove());
  if (side) talk.node.classList.add('pk-side-talk');
  await talk.enter();
  for (const t of [].concat(text)) await talk.say(t, 1);
  talk.node.classList.add('s4-out'); await wait(350); talk.remove();
}

// ======================================================================
// RIEPILOGO DELLA GIORNATA: le due variabili al centro e il commento di Giulia
// ======================================================================
export function recapProfile(r, a) {   // r, a su 0–100
  if (a - r >= 30) return 'online';
  if (r - a >= 30) return 'offline';
  if (r >= 40 && a >= 40) return 'entrambe';
  return 'basse';
}
async function recap(ctx, more = []) {
  const r = state.vars.rapporti || 0, a = state.vars.approvazione || 0, prof = recapProfile(r, a);
  setFlag('scena7.riepilogo', { rapporti: r, approvazione: a, profilo: prof });
  // frasi di Giulia scelte dall'utente (26/11)
  const LINES = {
    online: `${G()}, guarda quanti like! Tutti apprezzano il tuo stile di vita.`,
    offline: `Oggi ti sei ${g('fatta', 'fatto', 'fatt*')} sentire poco, ${gl()}. La costanza è tutto sui social!`,
    entrambe: `Non hai seguito la routine alla perfezione, ${gl()}. Mi aspettavo qualcosa in più da te!`,
    basse: `${G()}, oggi sei ${g('stata', 'stato', 'stat*')} davvero poco ${g('attiva', 'attivo', 'attiv*')}. Non lasciamo che diventi un'abitudine!`,
  };
  glEl().classList.add('blur');
  // 1ª schermata: solo le variabili, al centro, senza numeri
  const card = el(`<div class="s7-recap">
    <h2>La tua giornata</h2>
    <div class="s7-rbar rr"><label>Rapporti reali</label><div class="track"><i></i></div></div>
    <div class="s7-rbar ao"><label>Approvazione online</label><div class="track"><i></i></div></div>
    <button class="btn s7-recap-go hidden">CONTINUA</button>
  </div>`);
  ui().appendChild(card); cleanups.add(() => card.remove());
  await wait(60); card.classList.add('in');
  await wait(700);
  card.querySelector('.rr i').style.width = (r / VAR_MAX * 100) + '%'; await wait(1100);
  card.querySelector('.ao i').style.width = (a / VAR_MAX * 100) + '%'; await wait(1300);
  const go = card.querySelector('.s7-recap-go'); go.classList.remove('hidden');
  await Promise.race([new Promise(res => go.addEventListener('click', res, { once: true })), window.__s7fast ? wait(1500) : new Promise(() => {})]);
  card.classList.remove('in'); await wait(500); card.remove();
  // 2ª schermata: il commento di Giulia
  await wait(250);
  await giuliaSays(ctx, [LINES[prof], ...more]);
  glEl().classList.remove('blur');
}

// ======================================================================
// CASO A: Giulia entra da destra
// ======================================================================
async function giuliaEnd(ctx) {
  const { room } = ctx;
  roomShot(room);
  await wait(700);
  const talk = new GiuliaTalk(ui()); cleanups.add(() => talk.remove());
  await talk.enter();
  await talk.say(`Non basta ancora. Devi fare di più, postare di più, essere impeccabile. Non puoi permetterti errori se vuoi essere ${g('una Clean Girl', 'un Clean Boy', 'parte del mondo Clean Girl')}.`, 1);
  await talk.say(`${G()}, nella vita bisogna fare delle scelte. L'importante è sapere cosa viene prima.`, 1);
  talk.node.classList.add('s4-out'); await wait(350); talk.remove();
  // [EFFETTO] da qui Giulia sarà più ossessiva e pressante
  setFlag('scena7.giulia', 'ossessiva');
  await wait(400);
}

// ======================================================================
// CASO B: la parete dei ricordi
// ======================================================================
async function memoryWall(ctx, selfies) {
  const { room, met, anims } = ctx;
  // [NOTA DI DESIGN DINAMICO] solo le polaroid dei personaggi sbloccati, disposte in modo armonico
  const lay = wallLayout(met.length);
  const pols = met.map((m, i) => {
    const n = wallPolaroid(selfies[i]); n.position = lay[i].pos; n.rotation = [0, 0, lay[i].rz]; room.level.root.add(n);
    return { m, n, pos: lay[i].pos };
  });
  cleanups.add(() => pols.forEach(p => room.level.root.remove(p.n)));
  if (window.__s7) window.__s7.pols = pols;
  // la giocatrice si avvicina alla parete
  await explore(ctx, { objective: 'Guarda i ricordi sulla parete', label: 'Guarda i ricordi', pos: [BR.wall.x - 0.25, 1.0, -BR.D + 0.75], r: 1.15 });
  room.avatar.root.visible = false;
  const W = BR.wall, wallShot = { pos: [W.x, W.y + 0.02, W.z + 1.3], target: [W.x, W.y + 0.03, W.z], fov: 42 };
  room.shot = { ...wallShot }; room.camTarget = null;
  // [EFFETTO VISIVO DI CHIUSURA] cuori e particelle luminose intorno alle polaroid
  const fx = sparkle(room, pols.map(p => p.pos)); anims.add(fx.tick); cleanups.add(() => fx.dispose());
  await wait(1200);
  const u = ui();
  const box = el(`<div class="s7-wall">
    <div class="objective pop">Tocca una foto per guardarla da vicino</div>
    <div class="s7-tap"></div>
    <div class="s7-cap hidden"><b></b><span></span></div>
    <button class="s7-nav l hidden" aria-label="Foto precedente">${CHEVRON_L}</button><button class="s7-nav r hidden" aria-label="Foto successiva">${CHEVRON_R}</button>
    <button class="btn small white s7-back hidden">TORNA ALLA PARETE</button>
    <button class="btn s7-done">CONTINUA</button></div>`);
  u.appendChild(box); cleanups.add(() => box.remove());
  const cap = box.querySelector('.s7-cap'), back = box.querySelector('.s7-back'), done = box.querySelector('.s7-done'), obj = box.querySelector('.objective');
  const navL = box.querySelector('.s7-nav.l'), navR = box.querySelector('.s7-nav.r');
  let cur = -1;
  const viewed = new Set();
  // [INTERAZIONE CON LA PARETE] la foto in primo piano: la telecamera si avvicina alla polaroid
  const focus = (i) => {
    cur = i; const p = pols[i]; viewed.add(p.m.id);
    room.shot = { pos: [p.pos[0], p.pos[1] + 0.02, p.pos[2] + 0.58], target: [p.pos[0], p.pos[1] + 0.02, p.pos[2]], fov: 38 };
    cap.querySelector('b').textContent = p.m.who; cap.querySelector('span').textContent = p.m.memory;
    cap.classList.remove('hidden'); cap.classList.remove('pop'); void cap.offsetWidth; cap.classList.add('pop');
    back.classList.remove('hidden'); done.classList.add('hidden'); obj.classList.add('hidden');
    navL.classList.toggle('hidden', pols.length < 2); navR.classList.toggle('hidden', pols.length < 2);
    fx.burst(p.pos);
  };
  const overview = () => {
    cur = -1; room.shot = { ...wallShot };
    cap.classList.add('hidden'); back.classList.add('hidden'); navL.classList.add('hidden'); navR.classList.add('hidden');
    done.classList.remove('hidden'); obj.classList.remove('hidden');
  };
  box.querySelector('.s7-tap').addEventListener('pointerdown', (e) => {
    const s = stagePt(e);
    if (cur >= 0) return;
    let best = -1, bd = 1e9;
    pols.forEach((p, i) => { const q = toStage(p.pos, room.camera), d = Math.hypot(q.x - s.x, q.y - s.y); if (d < bd) { bd = d; best = i; } });
    if (best >= 0 && bd < 170) focus(best);
  });
  navL.addEventListener('click', () => focus((cur - 1 + pols.length) % pols.length));
  navR.addEventListener('click', () => focus((cur + 1) % pols.length));
  back.addEventListener('click', overview);
  window.__s7focus = focus; window.__s7overview = overview;
  await new Promise(r => done.addEventListener('click', r, { once: true }));
  setFlag('scena7.ricordiGuardati', [...viewed]);
  box.remove();
  await fadeToWhite(() => {
    room.shot = null; room.avatar.root.visible = true;
    room.place([BR.wall.x - 0.25, 0, -BR.D + 1.05], 0); room.player.yaw = Math.PI; room.player.pitch = 0.25; room.player.snapCamera();
  });
}

// cuori 3D e particelle luminose che fluttuano intorno alle polaroid
function sparkle(room, centers) {
  const root = new Node(); room.level.root.add(root);
  const hg = heartGeo(0.25), cols = ['#ef85a0', '#e8506b', '#f6b8c6', '#ffffff'];
  const items = [];
  const add = (c, i, burst = false) => {
    const isHeart = i % 3 !== 2;
    const m = isHeart ? mesh(hg, mat(cols[i % 4], { rough: 0.4, spec: 0.3, shin: 40, double: true }), false)
      : mesh(sphere(10, 8), mat(['#fff6d8', '#ffe2a8', '#ffffff'][i % 3], { unlit: true }), false);
    m.mesh.castShadow = false; root.add(m);
    const a = Math.random() * Math.PI * 2;
    items.push({ m, c, a, R: 0.2 + Math.random() * 0.12, sp: (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.5), y0: -0.15 + Math.random() * 0.3, ph: Math.random() * 6, heart: isHeart, life: burst ? 1.6 : Infinity, t: 0, k: isHeart ? 0.022 + Math.random() * 0.016 : 0.008 + Math.random() * 0.007 });
  };
  centers.forEach((c, j) => { for (let i = 0; i < 9; i++) add(c, i + j); });
  const tick = (dt) => {
    for (let i = items.length - 1; i >= 0; i--) {
      const p = items[i]; p.t += dt;
      if (p.t > p.life) { root.remove(p.m); items.splice(i, 1); continue; }
      const a = p.a + p.t * p.sp, fade = p.life === Infinity ? Math.min(1, p.t * 1.5) : Math.max(0, 1 - p.t / p.life);
      const tw = p.heart ? 1 : 0.6 + 0.4 * Math.sin(p.t * 6 + p.ph);
      p.m.position = [p.c[0] + Math.cos(a) * p.R, p.c[1] + p.y0 + Math.sin(p.t * 1.2 + p.ph) * 0.05 + (p.life === Infinity ? 0 : p.t * 0.12), p.c[2] + 0.05 + Math.abs(Math.sin(a)) * 0.06];
      p.m.rotation = p.heart ? [0, Math.sin(p.t + p.ph) * 0.5, Math.sin(p.t * 0.8 + p.ph) * 0.25] : [0, 0, 0];
      const s = p.k * fade * tw; p.m.scale = [s, s, s];
    }
  };
  return { tick, burst: (c) => { for (let i = 0; i < 8; i++) add(c, i, true); }, dispose: () => room.level.root.remove(root) };
}

// ======================================================================
// FINE DELLA GIORNATA
// ======================================================================
export function showEnd({ hud, controls }) {
  setView(null); glEl().classList.remove('blur');
  hud.show(true); controls.show(false);
  ui().innerHTML = '';
  ui().appendChild(el(`<div class="screen white s7-end"><h1 class="title pop">Fine della giornata 1</h1></div>`));
  // poi la homepage: passaggio dalla Giornata 1 alla Giornata 2 («sarà presto disponibile»)
  setTimeout(() => {
    if (!document.querySelector('.s7-end')) return;
    fadeToWhite(() => { hud.show(false); showDays({ end: true }); });
  }, 2600);
}
