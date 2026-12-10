// SCENA 5 – SHOPPING
// Cucina, pomeriggio: notifica sul telefono, messaggio di Giorgia → scelta
//  A) shopping con Giorgia: negozio Clean Girl (Fig. 1–2) esplorabile → la protagonista raggiunge uno stender e interagisce
//     → entra Giulia «Bene girlie! È ora di comporre un outfit da vera Clean Girl…» (CONTINUA)
//     → composizione dell'outfit (Fig. 3–6: cappelli, borse, magliette e top, pantaloni e gonne, scarpe; SALVA)
//     → Giulia «Dai girl, non dimenticare di condividere il tuo look sui social!…» → anteprima sul telefono (Fig. 7)
//     → PUBBLICA / NON PUBBLICARE → like secondo la coerenza con lo stile Clean Girl (Approvazione online)
//     → cassa: la commessa «Hai preso praticamente i miei pezzi preferiti…» → polaroid «Nuova conoscenza!»
//     → Rapporti reali in aumento → fade to white verso la cena.
//  B) shopping online (Telefono 1–17): salotto, sul divano con il telefono → Giulia «Niente giri per negozi oggi?…» (CONTINUA)
//     → negozio online sul telefono: menu (Magliette, Pantaloni, Scarpe, Cappelli, Accessori), un tocco = modello successivo,
//     doppio tocco = spunta e carrello (un capo per categoria), ACQUISTA dopo almeno una maglietta e un pantalone
//     → Giulia giudica l'acquisto (prevalenza Clean Girl / non Clean Girl / pari). Nessuna variabile cambia.
import { state, save, g, changeVar, setFlag, getFlag } from '../state.js';
import { el, wait as rawWait, fadeToWhite, STAGE_W, STAGE_H, CHEVRON_L, CHEVRON_R } from '../stage.js';
import { setView, toStage } from '../engine.js';
import { RoomView } from '../views.js';
import { Avatar3D, homeLook } from '../avatar3d.js';
import { Node, mesh, mat, rbox, hexLin, Renderer, Camera } from '../m3d.js';
import { Stage3D } from '../overlay3d.js';
import { GiuliaTalk } from '../dialogue.js';
import { bustImage } from '../bust.js';
import { buildKitchen, handPhone, roundedFrame } from '../scene2world.js';
import { NPC, PhoneUI, WorldTalk, polaroid, slide, faceTo } from './scene2.js';
import { heartGeo } from '../homeBreakfast.js';
import { postComments } from '../postComments.js';
import { buildShop, SHOP, shopBag, addSofa, SOFA } from '../scene5world.js';
import { buildLivingRoom } from '../scene3world.js';
import { OUTFIT, ITEM, fitted } from '../shopItems.js';
import { sfx } from '../audio.js';

const ui = () => document.getElementById('ui');
const glEl = () => document.getElementById('gl');
const stageEl = () => document.getElementById('stage');
const nick = () => g('girlie', 'boy', 'bestie');
const me = () => ({ name: (state.name || 'TU').toUpperCase(), color: 'var(--pink)' });
export const COMMESSA = { model: 'commessa', base: 'F', name: 'COMMESSA', color: '#8fb3a6' };   // modello 3D dell'utente (Commessa.glb)
export const RAPPORTI_SHOP = 25;   // stesso aumento delle altre nuove conoscenze (Alice, Alberto)
let alive = { on: true };
const cleanups = new Set();
export function abortScene5() { alive.on = false; cleanups.forEach(f => { try { f(); } catch (e) {} }); cleanups.clear(); }
const wait = (ms) => { const a = alive; return new Promise(r => rawWait(ms).then(() => a.on && r())); };
const ease = (t) => t * t * (3 - 2 * t);

// valutazione dell'outfit: capi Clean Girl (colori neutri) su 5 → fascia
// 4–5 prevalenza Clean Girl (molti like e commenti positivi) · 3 risultato intermedio · 0–2 prevalenza non Clean Girl (pochi like)
export function outfitBand(n) { return n >= 4 ? 'alta' : n === 3 ? 'media' : 'bassa'; }
const LIKES = { alta: 50, media: 20, bassa: 5 };
const APPROVAL = { alta: 3, media: 2, bassa: 1 };
const HEARTS = { alta: 30, media: 12, bassa: 3 };

export async function runScene5({ hud, controls, bindRoom, onDone }) {
  alive = { on: true };
  state.checkpoint = 'scene5'; save();
  hud.show(true); controls.show(false); controls.setLabels?.(); ui().innerHTML = '';
  const dbg = (location.hash.match(/#s5:(\w+)/) || [])[1];   // prove: #s5:negozio, #s5:outfit, #s5:post, #s5:cassa, #s5:online
  let choice = 'negozio';
  if (!dbg) choice = await phonePart({ bindRoom });
  if (dbg === 'online') choice = 'online';
  if (!alive.on) return;
  if (choice === 'online' || dbg === 'online') {
    await onlineShopping({ hud, controls, bindRoom });
    await fadeToWhite(() => { ui().innerHTML = ''; glEl().classList.remove('blur'); state.checkpoint = 'scene6'; save(); onDone?.(); });
    return;
  }
  const ctx = await openShop({ hud, controls, bindRoom });
  if (dbg) window.__s5 = ctx;
  if (!dbg || dbg === 'negozio') { await walkToRack(ctx); await giuliaOutfit(ctx); }
  if (!dbg || dbg === 'negozio' || dbg === 'outfit') await composeOutfit(ctx);
  else ctx.outfit = window.__s5outfit || { cappello: 'fedora', borsa: 'borsaBeige', top: 'camicia', sotto: 'pantalone', scarpe: 'maryJane' };
  if (dbg !== 'cassa') await sharePart(ctx);
  await checkout(ctx);
  await fadeToWhite(() => { ui().innerHTML = ''; glEl().classList.remove('blur'); state.checkpoint = 'scene6'; save(); onDone?.(); });
}

// ===================== CUCINA, POMERIGGIO: il messaggio di Giorgia =====================
async function phonePart({ bindRoom }) {
  const room = new RoomView(homeLook(state.avatar), buildKitchen);
  bindRoom?.(room); room.paused = true;
  setView(room);
  const spot = room.level.spots.phone;
  let phoneProp;
  await fadeToWhite(() => {
    ui().innerHTML = ''; glEl().classList.remove('blur');
    room.place(spot, 0);
    room.shot = { pos: [-0.35, 1.5, 1.75], target: [0.2, 1.12, -1.1], fov: 44, snap: true };
    room.avatar.setPose(null);
    phoneProp = room.avatar.holdProp(handPhone('14.30').at(0.012, -0.1, 0.0).rot(0, Math.PI / 2, 0));
  });
  // dopo pranzo, un momento di relax: poi la notifica fa vibrare il telefono
  await wait(1300);
  const buzz = { t: 0 };
  room.extraTick = (dt) => { buzz.t += dt; if (phoneProp && buzz.t < 0.6) phoneProp.children[0].rotation = [0, Math.PI / 2, Math.sin(buzz.t * 60) * 0.08]; };
  await wait(700);
  const ticks = new Set();
  room.extraTick = (dt) => ticks.forEach(f => f(dt));
  const phone = new PhoneUI(room, ticks);
  const icon = await bustImage(NPC.giorgia, 160, { dist: 0.85, y: 1.45, fov: 26 }).catch(() => '');
  phone.lock(icon, { time: '14.30' });
  await phone.rise();
  await phone.waitRead();
  phone.chat(icon, { time: '14.31' });
  const choice = await phone.ask("Ehi! Oggi pomeriggio pensavo di andare a fare un giro per negozi. Ti va di venire con me? Potremmo dare un'occhiata ai nuovi arrivi!", [
    { id: 'online', label: 'Faccio shopping online' },
    { id: 'negozio', label: 'Sì, vengo con te!' },
  ]);
  setFlag('scena5.scelta', choice);
  // REVISIONE (30/11 bis): niente schermata con l'avatar in piedi dopo il messaggio: il telefono resta davanti
  // e si passa subito alla scena successiva (la dissolvenza in bianco toglie il telefono)
  await wait(700);
  return choice;
}

// ===================== ESITO B – SHOPPING ONLINE (Telefono 1–17) =====================
const ONLINE_CATS = [   // nomi del menu come nelle schermate; gli stessi capi del negozio
  { key: 'top', name: 'Magliette' }, { key: 'sotto', name: 'Pantaloni' }, { key: 'scarpe', name: 'Scarpe' },
  { key: 'cappello', name: 'Cappelli' }, { key: 'borsa', name: 'Accessori' },
];
const LIVING_BACK = { pos: [-2.2, 1.6, 2.6], target: [1.4, 0.9, -0.6], fov: 55 };   // il salotto sfocato dietro al telefono
// commento di Giulia sull'outfit: stessi criteri e stesse frasi nello shopping online e in negozio con Giorgia
export function verdictLine(v) {
  const G = g('Girl', 'Boy', 'Bestie'), gl = g('girl', 'boy', 'bestie');
  return v.giudizio === 'clean' ? `${G}, adoro! Questo look è perfettamente in linea con lo stile Clean Girl!`
    : v.giudizio === 'non clean' ? `Mmh, ${gl}... che gusti tremendi che hai!`
    : `Potevi fare meglio ${G}, ma comunque non male!`;
}
export function onlineVerdict(sel) {
  const ids = Object.values(sel), cg = ids.filter(id => ITEM[id].cg).length, non = ids.length - cg;
  return { cg, non, giudizio: cg > non ? 'clean' : cg < non ? 'non clean' : 'pari' };
}
async function onlineShopping({ hud, controls, bindRoom }) {
  const room = new RoomView(homeLook(state.avatar), buildLivingRoom);
  addSofa(room.level);
  bindRoom?.(room); room.paused = true;
  room.clear = [...hexLin(room.level.clear).map(v => Math.pow(v, 1 / 2.2)), 1];
  const a = room.avatar;
  // [AMBIENTE] salotto: la protagonista si accomoda sul divano con il telefono (inquadratura dal busto in su)
  await fadeToWhite(async () => {
    ui().innerHTML = ''; glEl().classList.remove('blur'); setView(room);
    a.root.visible = true; room.place(SOFA.me, Math.PI);
    await a.ready;
    a.root.position = [SOFA.me[0], SOFA.seat + 0.06 - a.legs[0].hip.rest[1], SOFA.me[2]]; a.root.rotation = [0, Math.PI, 0]; a.sit = 1; a.setPose('phoneLow');
    // revisione 30/11: braccio abbassato e rilassato, il telefono è rivolto verso di lei (il giocatore ne vede il retro)
    { const hp = new Node().at(0.0, -0.08, 0.0).rot(-2.0, 0, 0); hp.add(handPhone('14.31')); a.holdProp(hp); }
    const fy = a.root.position[1] + a.faceY();
    room.shot = { pos: [SOFA.me[0] + 0.05, fy - 0.16, SOFA.me[2] - 1.7], target: [SOFA.me[0], fy - 0.3, SOFA.me[2]], fov: 36, snap: true };   // dal busto in su
  });
  await wait(1800);
  // [ENTRA PERSONAGGIO – GIULIA]
  let talk;
  await fadeToWhite(() => { a.root.visible = false; a.dropProps(); glEl().classList.add('blur'); room.shot = { ...LIVING_BACK, snap: true }; talk = new GiuliaTalk(ui()); });
  await talk.enter();
  await talk.say(`Niente giri per negozi oggi? Nessun problema ${g('girl', 'boy', 'bestie')}! Possiamo trovare tantissimi capi anche online. Preparati a creare il tuo prossimo outfit Clean Girl!`, 1, 'CONTINUA');
  await fadeToWhite(() => { talk.remove(); });
  // [TRANSIZIONE] l'inquadratura è tutta sul telefono: il negozio online
  const sel = await onlineStore();
  const v = onlineVerdict(sel);
  setFlag('scena5.online', { ...sel, cleanGirl: v.cg, totale: Object.keys(sel).length, giudizio: v.giudizio });   // in questo percorso le barre non cambiano
  // [COMPARE GIULIA – VALUTAZIONE OUTFIT]
  const line = verdictLine(v);
  const t2 = new GiuliaTalk(ui());
  await t2.enter();
  await t2.say(line, 1);
  t2.node.classList.add('s4-out'); await wait(350); t2.remove();
}
// miniature 3D dei capi nel carrello (un solo contesto 3D, liberato subito dopo)
const thumbCache = {};
async function itemThumbs(ids) {
  const todo = ids.filter(id => !thumbCache[id]);
  if (todo.length) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 220;
    const r = new Renderer(cv, { alpha: true, clear: '#ffffff', shadowSize: 256 }); r.shadows = false; r.setSize(220, 220, 1);
    const cam = new Camera(30); cam.position = [0, 0.15, 4.4]; cam.target = [0, 0, 0];
    for (const id of todo) {
      const root = new Node(), n = fitted(ITEM[id].make(), 2.0, 2.0); n.rotation = [0.12, 0.45, 0]; root.add(n);
      r.render(root, cam); thumbCache[id] = cv.toDataURL('image/png');
    }
    r.dispose();
  }
  return Object.fromEntries(ids.map(id => [id, thumbCache[id]]));
}
// telefono 3D a tutto schermo con il negozio online: menu, capo nella scheda rosa, frecce, doppio tocco = nel carrello, ACQUISTA
function phoneFrame(st) {
  const phone = new Node(), ink = mat('#161515', { rough: 0.35, spec: 0.35, shin: 60 });
  phone.add(mesh(roundedFrame(5.0, 10.0, 0.78, 0.26, 0.3), ink));
  phone.add(mesh(roundedFrame(4.92, 9.92, 0.74, 0.1, 0.05), mat('#0b0b0c', { rough: 0.25, spec: 0.3, shin: 70 }), false).at(0, 0, 0.02));
  phone.add(mesh(rbox(1.3, 0.3, 0.06, 0.5), ink).at(0, 4.6, 0.05));
  for (const [y, h] of [[2.2, 0.9], [0.8, 0.6], [0.0, 0.6]]) phone.add(mesh(rbox(0.08, h, 0.12, 0.3), ink).at(-2.53, y, 0));
  phone.add(mesh(rbox(0.08, 1.2, 0.12, 0.3), ink).at(2.53, 1.5, 0));
  phone.position = st.at(960, 540); st.root.add(phone);
  return phone;
}
const CART_SVG = '<svg viewBox="0 0 32 32" fill="none" stroke="#1d1d1b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5h4l3.2 15h15.6L28 9H8.2"/><path d="M11 9.5l1.4 9M15 9.5l.6 9M19 9.5l-.2 9M23 9.5l-1 9M8.8 12.5h18M9.6 16h16.4"/><circle cx="12" cy="25" r="2"/><circle cx="22.5" cy="25" r="2"/></svg>';
const MENU_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="#1d1d1b" stroke-width="1.6" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
const CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="#ef85a0" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12.5l4.2 4.2L19 7"/></svg>';
async function onlineStore() {
  const view = el(`<div class="s5-share s5o"><div class="s5-scr s5o-scr">
      <div class="s5o-head"><button class="s5o-cat" aria-label="Apri il menu delle categorie">${MENU_SVG}<span></span></button>
        <button class="s5o-cart" aria-label="Apri il carrello">${CART_SVG}<b class="hidden">0</b></button></div>
      <div class="s5o-cartview hidden"><div class="cv-head"><button class="cv-back" aria-label="Torna allo shopping">${CHEVRON_L}</button><b>Il tuo carrello</b></div>
        <div class="cv-list"></div><button class="btn small cv-cont">CONTINUA LO SHOPPING</button></div>
      <div class="s5o-card hidden"><button class="s5-arr l" aria-label="Capo precedente">${CHEVRON_L}</button><button class="s5-arr r" aria-label="Capo successivo">${CHEVRON_R}</button><div class="s5o-tap"></div><i class="s5o-check">${CHECK_SVG}</i></div>
      <div class="s5o-menu"><div class="s5o-mh">${MENU_SVG}</div>${ONLINE_CATS.map(c => `<button data-k="${c.key}">${c.name}</button>`).join('')}</div>
      <button class="btn small s5o-buy off">ACQUISTA</button></div>
      <div class="s5o-hint">Tocca il capo per scorrere i modelli,<br>tocca due volte per aggiungerlo al carrello</div></div>`);
  ui().appendChild(view);
  const st = new Stage3D(view, { className: 'stage3d s5-phone3d' }); cleanups.add(() => st.dispose());
  phoneFrame(st);
  const holder = new Node(); holder.position = st.at(964, 600); holder.position[2] = 0.4; st.root.add(holder);
  let t = 0, cur = null, idx = 0, sc = 1;
  st.ticks.add((dt) => { t += dt; holder.rotation = [0.05, Math.sin(t * 0.9) * 0.45, 0]; holder.scale = [sc, sc, sc]; });
  const sel = {};
  const card = view.querySelector('.s5o-card'), menu = view.querySelector('.s5o-menu'), catName = view.querySelector('.s5o-cat span');
  const badge = view.querySelector('.s5o-cart b'), buy = view.querySelector('.s5o-buy'), check = view.querySelector('.s5o-check');
  const items = () => OUTFIT.find(c => c.key === cur).items;
  const FITS = { top: [2.4, 2.7], sotto: [2.4, 4.0], scarpe: [2.3, 2.2], cappello: [2.3, 1.7], borsa: [2.1, 2.3] };
  const show = async (animate = true) => {
    const it = items()[idx];
    if (animate) for (let k = 0; k <= 5; k++) { sc = 1 - k / 5; await rawWait(16); }
    holder.clear(); holder.add(fitted(it.make(), ...FITS[cur]));
    check.classList.toggle('on', sel[cur] === it.id);
    if (animate) for (let k = 0; k <= 8; k++) { const e = k / 8; sc = e * (1 + 0.1 * Math.sin(e * Math.PI)); await rawWait(16); }
    sc = 1;
  };
  const refresh = () => {
    const n = Object.keys(sel).length;
    badge.textContent = n; badge.classList.toggle('hidden', !n);
    badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump');
    buy.classList.toggle('off', !(sel.top && sel.sotto));   // ACQUISTA: almeno una maglietta e un pantalone
  };
  const openMenu = (on) => { menu.classList.toggle('on', on); holder.visible = !on && !!cur; };
  view.querySelector('.s5o-cat').addEventListener('click', () => openMenu(!menu.classList.contains('on')));
  menu.querySelectorAll('button[data-k]').forEach(b => b.addEventListener('click', () => {
    cur = b.dataset.k; catName.textContent = ONLINE_CATS.find(c => c.key === cur).name;
    const s0 = items().findIndex(i => i.id === sel[cur]); idx = s0 >= 0 ? s0 : 0;
    card.classList.remove('hidden'); openMenu(false); show(false);
  }));
  menu.querySelector('.s5o-mh').addEventListener('click', () => { if (cur) openMenu(false); });
  openMenu(true);   // Telefono 1: il menu delle categorie è aperto
  // REVISIONE 30/11: il carrello è cliccabile e mostra i capi aggiunti fino a quel momento (modelli 3D); si torna allo shopping
  const cartView = view.querySelector('.s5o-cartview'), cartList = cartView.querySelector('.cv-list');
  let cartOpen = false, menuWas = false;
  const openCart = async (on) => {
    cartOpen = on;
    if (on) { menuWas = menu.classList.contains('on'); menu.classList.remove('on'); }
    cartView.classList.toggle('hidden', !on); holder.visible = !on && !!cur && !menu.classList.contains('on');
    view.querySelector('.s5o-hint').classList.toggle('hidden', on);
    if (!on) { if (menuWas || !cur) openMenu(true); return; }
    const ids = ONLINE_CATS.map(c => sel[c.key]).filter(Boolean);
    if (!ids.length) { cartList.innerHTML = '<p class="cv-empty">Il carrello è vuoto.<br>Tocca due volte un capo per aggiungerlo.</p>'; return; }
    cartList.innerHTML = ids.map(id => `<div class="cv-row" data-id="${id}"><div class="cv-pic"></div><div class="cv-txt"><b>${ITEM[id].name}</b><span>${ONLINE_CATS.find(c => c.key === ITEM[id].cat).name}</span></div></div>`).join('');
    const urls = await itemThumbs(ids);
    for (const id of ids) { const pic = cartList.querySelector(`.cv-row[data-id="${id}"] .cv-pic`); if (pic && urls[id]) pic.innerHTML = `<img src="${urls[id]}" alt="">`; }
  };
  view.querySelector('.s5o-cart').addEventListener('click', () => openCart(!cartOpen));
  cartView.querySelector('.cv-back').addEventListener('click', () => openCart(false));
  cartView.querySelector('.cv-cont').addEventListener('click', () => openCart(false));
  const step = (d) => { idx = (idx + d + 4) % 4; show(); };
  card.querySelector('.l').addEventListener('click', () => step(-1));
  card.querySelector('.r').addEventListener('click', () => step(1));
  // un tocco sul capo: modello successivo · doppio tocco: selezionato (spunta) e nel carrello; di nuovo doppio tocco: tolto
  let tapT = null;
  const toggle = () => {
    const it = items()[idx];
    if (sel[cur] === it.id) delete sel[cur]; else sel[cur] = it.id;   // un solo capo per categoria
    check.classList.toggle('on', sel[cur] === it.id); check.classList.remove('pop'); void check.offsetWidth; check.classList.add('pop');
    refresh();
  };
  card.querySelector('.s5o-tap').addEventListener('click', () => {
    if (tapT) { clearTimeout(tapT); tapT = null; toggle(); return; }
    tapT = setTimeout(() => { tapT = null; step(1); }, 280);
  });
  window.__s5o = { pick: (k, i) => { cur = k; idx = i; sel[k] = items()[i].id; refresh(); }, sel };
  if (window.__s5online) for (const [k, i] of Object.entries(window.__s5online)) window.__s5o.pick(k, i);
  await new Promise(r => buy.addEventListener('click', () => { if (!buy.classList.contains('off')) r(); }));
  buy.classList.add('pressed'); sfx('acquisto');   // notifica di acquisto
  await wait(300);
  await fadeToWhite(() => { st.dispose(); cleanups.delete(st.dispose); view.remove(); });
  return { ...sel };
}

// ===================== IL NEGOZIO =====================
async function openShop({ hud, controls, bindRoom }) {
  const room = new RoomView(state.avatar, buildShop);   // fuori casa: look completo (borsa e occhiali)
  bindRoom?.(room); room.controls = controls; room.paused = true;
  room.clear = [...hexLin(room.level.clear).map(v => Math.pow(v, 1 / 2.2)), 1];
  const L = room.level, S = SHOP.spots;
  const npcs = { giorgia: new Avatar3D(NPC.giorgia), commessa: new Avatar3D(COMMESSA) };
  for (const a of Object.values(npcs)) L.root.add(a.root);
  const anims = new Set();
  room.extraTick = (dt) => { for (const a of Object.values(npcs)) a.update(dt); anims.forEach(f => f(dt)); };
  const tween = (ms, fn) => new Promise((res) => { let t = 0; const f = (dt) => { t = Math.min(1, t + dt * 1000 / ms); fn(ease(t), t); if (t >= 1) { anims.delete(f); res(); } }; anims.add(f); });
  const ctx = { room, hud, controls, npcs, anims, tween };
  // posizioni iniziali (Fig. 2): Giorgia guarda lo stender di destra, la commessa davanti allo specchio
  standAt(ctx, npcs.giorgia, S.giorgia, Math.PI);
  standAt(ctx, npcs.commessa, S.commessa, 0);
  await fadeToWhite(() => {
    ui().innerHTML = ''; glEl().classList.remove('blur');
    setView(room);
    room.avatar.root.visible = true;
    room.place(S.spawn, Math.PI);
    room.player.yaw = Math.PI + Math.PI; room.player.pitch = 0.3; room.player.snapCamera();
  });
  await Promise.all([room.avatar.ready, ...Object.values(npcs).map(a => a.ready)]);
  return ctx;
}
// personaggio fermo in un punto, con un piccolo ingombro (la protagonista non ci passa attraverso)
function standAt(ctx, a, p, yaw) {
  a.root.position = p.slice(); a.root.rotation = [0, yaw, 0]; a.setPose(null); a.walk = 0;
  const C = ctx.room.level.colliders, prev = a._col;
  if (prev) C.splice(C.indexOf(prev), 1);
  a._col = { minX: p[0] - 0.2, maxX: p[0] + 0.2, minZ: p[2] - 0.2, maxZ: p[2] + 0.2 }; C.push(a._col);
}
function promptLoop(room, controls, prompt) {
  room.onTick = () => {
    const it = room.player.near; controls.setAct(!!it);
    if (it) { const p = toStage(it.pos, room.camera); prompt.textContent = it.label; prompt.style.left = p.x + 'px'; prompt.style.top = p.y + 'px'; prompt.classList.toggle('hidden', p.behind); }
    else prompt.classList.add('hidden');
  };
}

// ---------- la protagonista raggiunge uno degli stender e interagisce: entra Giulia, poi la composizione dell'outfit ----------
async function walkToRack(ctx) {
  const { room, controls, hud } = ctx, L = room.level;
  const u = ui(); u.innerHTML = '';
  u.appendChild(el('<div class="objective pop">Raggiungi lo stender per scegliere i tuoi capi</div>'));
  const prompt = el('<div class="prompt hidden"></div>'); u.appendChild(prompt);
  L.interactables = [
    { id: 'rackL', label: 'Scegli i capi', pos: [SHOP.rackL[0], 1.3, SHOP.rackL[2] + 0.3], r: 1.2 },
    { id: 'rackR', label: 'Scegli i capi', pos: [SHOP.rackR[0], 1.3, SHOP.rackR[2] + 0.3], r: 1.2 },
  ];
  hud.show(true); controls.show(true); room.paused = false;
  promptLoop(room, controls, prompt);
  let id = 'rackL';
  if (!window.__autoExplore) await new Promise((res) => { controls.onAct = () => { const it = room.player.near; if (it) { id = it.id; controls.onAct = null; res(); } }; });
  controls.onAct = null; room.onTick = null; controls.setAct(false); L.interactables = [];
  setFlag('scena5.stender', id);
}

// ---------- entra Giulia ----------
const BACKDROP = { pos: [0, 1.6, 2.7], target: [0, 1.25, -2.2], fov: 50 };   // il negozio come nella Fig. 1
function hideCast(ctx, hide) { ctx.room.avatar.root.visible = !hide; for (const a of Object.values(ctx.npcs)) a.root.visible = !hide; }
async function giuliaOutfit(ctx) {
  const { room, controls } = ctx;
  let talk;
  await fadeToWhite(() => {
    controls.show(false); room.paused = true; ui().innerHTML = '';
    hideCast(ctx, true); glEl().classList.add('blur');
    room.shot = { ...BACKDROP, snap: true };
    talk = new GiuliaTalk(ui());
  });
  await talk.enter();
  await talk.say(`Bene ${nick()}! È ora di comporre un outfit da vera Clean Girl. Vediamo se hai imparato a riconoscere lo stile!`, 1, 'CONTINUA');
  talk.node.classList.add('s4-out'); await wait(350); talk.remove();   // la composizione parte subito, sul negozio sfocato
}
// ===================== COMPOSIZIONE DELL'OUTFIT (Fig. 3–6) =====================
const CARD_X = [185, 572, 960, 1348, 1736], CARD_Y = 560;
const FIT = { cappello: [2.3, 1.8], borsa: [2.1, 2.4], top: [2.5, 2.7], sotto: [2.5, 3.9], scarpe: [2.4, 2.2] };
async function composeOutfit(ctx) {
  const { room } = ctx;
  await fadeToWhite(() => {
    ui().innerHTML = ''; hideCast(ctx, true); glEl().classList.add('blur');
    room.shot = { ...BACKDROP, snap: true };
  });
  const view = el(`<div class="s5-outfit">${OUTFIT.map((c, i) => `<div class="s5-card" style="left:${CARD_X[i]}px" data-i="${i}">
      <button class="s5-arr l" aria-label="Precedente">${CHEVRON_L}</button><button class="s5-arr r" aria-label="Successivo">${CHEVRON_R}</button></div>`).join('')}
    <button class="btn s5-save">SALVA</button></div>`);
  ui().appendChild(view);
  const st = new Stage3D(view, { className: 'stage3d s5-items' }); cleanups.add(() => st.dispose());
  const sel = OUTFIT.map(() => 0), holders = [];
  const make = (ci) => { const c = OUTFIT[ci], it = c.items[sel[ci]]; const [w, h] = FIT[c.key]; return fitted(it.make(), w, h); };
  OUTFIT.forEach((c, ci) => { const h = new Node(); h.position = st.at(CARD_X[ci], CARD_Y); st.root.add(h); const n = make(ci); h.add(n); holders.push({ h, n, s: 1 }); });
  let t = 0;
  st.ticks.add((dt) => { t += dt; holders.forEach((o, i) => { o.h.rotation = [0.06, Math.sin(t * 0.9 + i * 1.1) * 0.5, 0]; o.h.scale = [o.s, o.s, o.s]; }); });
  const busy = new Set();
  const change = async (ci, dir) => {
    if (busy.has(ci)) return; busy.add(ci);
    const o = holders[ci];
    for (let k = 0; k <= 6; k++) { o.s = 1 - k / 6; await rawWait(16); }
    sel[ci] = (sel[ci] + dir + 4) % 4;
    o.h.remove(o.n); o.n = make(ci); o.h.add(o.n);
    for (let k = 0; k <= 9; k++) { const e = k / 9; o.s = e * (1 + 0.12 * Math.sin(e * Math.PI)); await rawWait(16); }
    o.s = 1; busy.delete(ci);
  };
  view.querySelectorAll('.s5-card').forEach(card => {
    const ci = +card.dataset.i;
    card.querySelector('.l').addEventListener('click', () => change(ci, -1));
    card.querySelector('.r').addEventListener('click', () => change(ci, 1));
  });
  if (window.__s5pick) window.__s5pick.forEach((v, i) => { sel[i] = v; const o = holders[i]; o.h.remove(o.n); o.n = make(i); o.h.add(o.n); });
  window.__s5change = change;
  await new Promise(r => view.querySelector('.s5-save').addEventListener('click', r, { once: true }));
  const outfit = Object.fromEntries(OUTFIT.map((c, i) => [c.key, c.items[sel[i]].id]));
  const cg = Object.values(outfit).filter(id => ITEM[id].cg).length;
  ctx.outfit = outfit;
  setFlag('scena5.outfit', { ...outfit, cleanGirl: cg });
  view.querySelector('.s5-save').classList.add('pressed');
  await wait(250);
  await fadeToWhite(() => { st.dispose(); cleanups.delete(st.dispose); view.remove(); });
}

// ===================== CONDIVISIONE SUI SOCIAL (Fig. 7) =====================
async function sharePart(ctx) {
  const { room, hud } = ctx;
  hideCast(ctx, true); glEl().classList.add('blur'); room.shot = { ...BACKDROP, snap: true };
  const outfit = ctx.outfit, cg = Object.values(outfit).filter(id => ITEM[id].cg).length, band = outfitBand(cg);
  // REVISIONE (30/11 bis): prima Giulia valuta l'outfit (stessa logica dello shopping online), poi suggerisce di condividerlo
  const talk = new GiuliaTalk(ui());
  await talk.enter();
  const v = onlineVerdict(outfit);
  setFlag('scena5.giudizio', v.giudizio);
  await talk.say(verdictLine(v), v.giudizio === 'clean' ? 3 : 1);
  await talk.say(`Dai ${g('girl', 'boy', 'bestie')}, non dimenticare di condividere il tuo look sui social! È importante mostrare ${g('alle altre', 'agli altri', 'agli altri')} il tuo stile e vedere cosa ne pensano.`, 1);
  talk.node.classList.add('s4-out'); await wait(350); talk.remove();
  // anteprima del look sul telefono: i capi scelti in un flat lay 3D, PUBBLICA / NON PUBBLICARE
  const view = el(`<div class="s5-share"><div class="s5-scr"><div class="s5-lay"></div>
      <div class="s5-btns"><button class="btn small" data-a="pub">PUBBLICA</button><button class="btn white small" data-a="no">NON PUBBLICARE</button></div></div></div>`);
  ui().appendChild(view);
  const st = new Stage3D(view, { className: 'stage3d s5-phone3d' }); cleanups.add(() => st.dispose());
  const phone = new Node(), ink = mat('#161515', { rough: 0.35, spec: 0.35, shin: 60 });
  phone.add(mesh(roundedFrame(5.0, 10.0, 0.78, 0.26, 0.3), ink));
  phone.add(mesh(roundedFrame(4.92, 9.92, 0.74, 0.1, 0.05), mat('#0b0b0c', { rough: 0.25, spec: 0.3, shin: 70 }), false).at(0, 0, 0.02));
  phone.add(mesh(rbox(1.3, 0.3, 0.06, 0.5), ink).at(0, 4.6, 0.05));
  for (const [y, h] of [[2.2, 0.9], [0.8, 0.6], [0.0, 0.6]]) phone.add(mesh(rbox(0.08, h, 0.12, 0.3), ink).at(-2.53, y, 0));
  phone.add(mesh(rbox(0.08, 1.2, 0.12, 0.3), ink).at(2.53, 1.5, 0));
  phone.position = st.at(960, 540); st.root.add(phone);
  // flat lay come nella Fig. 7: top in alto a sinistra, borsa in alto a destra, pantaloni o gonna al centro, cappello e scarpe in basso
  const LAY = { top: [850, 300, 1.95, 2.1, 0.7], borsa: [1078, 262, 1.25, 1.25, 0.5], sotto: [968, 505, 1.7, 3.1, 0.4], cappello: [826, 590, 1.25, 1.0, 0.6], scarpe: [1072, 618, 1.35, 1.35, 0.8] };
  const lay = [];
  for (const [k, [x, y, w, h, z]] of Object.entries(LAY)) { const n = fitted(ITEM[outfit[k]].make(), w, h); const p = st.at(x, y); n.position = [p[0], p[1], z]; n.scale = [0.001, 0.001, 0.001]; st.root.add(n); lay.push(n); }
  let t = 0;
  st.ticks.add((dt) => { t += dt; lay.forEach((n, i) => { const s = Math.min(1, Math.max(0.001, (t - i * 0.12) * 3)); n.scale = [s, s, s]; n.rotation = [0, Math.sin(t * 0.8 + i) * 0.22, 0]; }); });
  const pub = await new Promise(r => view.querySelectorAll('.s5-btns .btn').forEach(b => b.addEventListener('click', () => r(b.dataset.a === 'pub'), { once: true })));
  const likes = pub ? LIKES[band] : 0;
  setFlag('scena5.post', { pubblicato: pub, like: likes, cleanGirl: cg, fascia: band });
  if (!pub) { await fadeToWhite(() => { st.dispose(); cleanups.delete(st.dispose); ui().innerHTML = ''; }); return; }
  // post pubblicato: i like compaiono progressivamente, con i cuori 3D (e i commenti positivi se il look è Clean Girl)
  let hs;
  await fadeToWhite(() => {
    st.dispose(); cleanups.delete(st.dispose); ui().innerHTML = '';
    const p = el(`<div class="posted"><div class="pf"><h3>POST PUBBLICATO!</h3><p>Il tuo outfit è online</p><div class="heart"><svg viewBox="0 0 200 180"><path d="M100 172 C38 128 6 96 6 58 C6 28 28 8 56 8 C76 8 92 20 100 36 C108 20 124 8 144 8 C172 8 194 28 194 58 C194 96 162 128 100 172Z" fill="#ef85a0"/></svg><b>0</b></div><p class="lk">Mi piace ricevuti</p></div></div>`);
    ui().appendChild(p);
    hs = flyingHearts(ui(), HEARTS[band]); cleanups.add(() => hs.dispose());
  });
  const num = ui().querySelector('.posted .heart b');
  const steps = Math.min(25, likes);
  for (let i = 1; i <= steps; i++) { num.textContent = Math.round(likes * i / steps); notifyLike(i); await wait(likes > 10 ? 60 : 220); }
  await postComments(ui(), 'outfit', band);
  changeVar('approvazione', [2, 5, 8, 12, 16, 20][cg]);   // punti 0–100 secondo i capi Clean Girl (0–5)
  await wait(2600);
  await fadeToWhite(() => { hs.dispose(); cleanups.clear(); ui().innerHTML = ''; });
}
// piccola notifica "♥ +1" che sale accanto alla card
function notifyLike(i) {
  const n = el(`<div class="s5-like" style="left:${1430 + (i * 37) % 90}px;top:${640 - (i * 53) % 160}px">+1</div>`);
  ui().appendChild(n); setTimeout(() => n.remove(), 1100);
}
function flyingHearts(parent, count) {
  const st = new Stage3D(parent, { className: 'stage3d hearts' });
  const hg = heartGeo(0.25), hearts = [], cols = ['#ef85a0', '#e8506b', '#f6b8c6'];
  for (let i = 0; i < count; i++) { const h = mesh(hg, mat(cols[i % 3], { rough: 0.4, spec: 0.3, shin: 40, double: true }), false); st.root.add(h); hearts.push({ h, x: ((i * 0.618) % 1) * 17 - 8.5, ph: (i * 0.377) % 1, sp: 0.15 + ((i * 0.53) % 1) * 0.1 }); }
  let t = 0; st.ticks.add((dt) => { t += dt; for (const v of hearts) { const k = (t * v.sp + v.ph) % 1, s = 0.35 + 0.2 * Math.sin(v.ph * 29); v.h.position = [v.x + Math.sin(t + v.ph * 7) * 0.4, -6.5 + k * 13, -1]; v.h.rotation = [0, Math.sin(t * 2 + v.ph * 6) * 0.6, Math.sin(t + v.ph * 3) * 0.3]; v.h.scale = [s, s, s]; } });
  return st;
}

// ===================== CASSA =====================
function walkTo(a, pts, anims, speed = 1.1) {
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
function turnTo(a, yaw, anims, ms = 400) {
  const y0 = a.root.rotation[1], d = Math.atan2(Math.sin(yaw - y0), Math.cos(yaw - y0));
  return new Promise((res) => { let t = 0; const f = (dt) => { t = Math.min(1, t + dt * 1000 / ms); a.root.rotation = [0, y0 + d * ease(t), 0]; if (t >= 1) { anims.delete(f); res(); } }; anims.add(f); });
}
async function checkout(ctx) {
  const { room, npcs, anims, hud } = ctx, S = SHOP.spots, C = SHOP.counter;
  const me = room.avatar, gi = npcs.giorgia, co = npcs.commessa;
  await fadeToWhite(() => {
    ui().innerHTML = ''; glEl().classList.remove('blur'); hideCast(ctx, false);
    // la commessa è già dietro al banco; le due amiche partono dagli stender
    standAt(ctx, co, S.commessaCassa, -Math.PI / 2);
    me.root.position = [0.9, 0, -0.35]; me.root.rotation = [0, Math.PI / 2, 0]; me.setPose(null); room.player.pos = me.root.position.slice();
    gi.root.position = [0.75, 0, 0.35]; gi.root.rotation = [0, Math.PI / 2, 0];
    room.shot = { pos: [0.15, 1.72, 3.0], target: [2.9, 1.15, 0.95], fov: 44, snap: true };
  });
  // [ANIMAZIONE FINALE – CASSA] si dirigono verso la cassa
  me.scripted = true;
  await Promise.all([walkTo(me, [S.meCassa], anims), walkTo(gi, [S.giorgiaCassa], anims)]);
  await Promise.all([turnTo(me, Math.PI / 2 + 0.25, anims), turnTo(gi, Math.PI / 2 - 0.25, anims)]);
  me.scripted = false; room.player.pos = me.root.position.slice();
  room.shot = { pos: [0.55, 1.48, 1.2], target: [3.4, 1.6, 1.2], fov: 40 };   // la commessa dietro al banco, tra le due amiche
  await wait(500);
  // il sacchetto con gli acquisti compare sul banco
  const bag = shopBag(); bag.position = [C[0] - 0.14, 1.03, S.meCassa[2] + 0.22]; bag.rotation = [0, Math.PI / 2, 0]; bag.scale = [0.001, 0.001, 0.001]; room.level.root.add(bag);   // sacchetto con gli acquisti
  sfx('acquisto');   // notifica di acquisto alla cassa
  await ctx.tween(380, (e) => { const s = Math.max(0.001, 0.8 * e * (1 + 0.15 * Math.sin(e * Math.PI))); bag.scale = [s, s, s]; });
  // [DIALOGO COMMESSA – CHIUSURA]
  const talk = new WorldTalk(room);
  talk.place = () => {   // vignetta accanto alla testa della commessa (il viso resta visibile)
    const p = toStage([co.root.position[0], co.root.position[1] + co.faceY() + 0.05, co.root.position[2]], room.camera), w = talk.wb.offsetWidth, h = talk.wb.offsetHeight;
    const x = Math.max(40, Math.min(STAGE_W - 40 - w, p.x - w - 110)), y = Math.max(240, Math.min(STAGE_H - 40 - h, p.y - h * 0.75));
    talk.wb.style.left = x + 'px'; talk.wb.style.top = y + 'px'; talk.wb.style.setProperty('--tail', (w - 70) + 'px');
  };
  await talk.say(co, COMMESSA, 'Hai preso praticamente i miei pezzi preferiti di tutta la collezione, abbiamo gli stessi identici gusti! Fatti rivedere presto, così mi dici come li hai abbinati.');
  talk.close();
  setFlag('scena5.acquisti', ctx.outfit);
  // [EFFETTO VISIVO – NUOVA CONOSCENZA] flash, polaroid della commessa, stelline → collezione del Caso B
  await polaroid(hud, COMMESSA, 'commessa', { dist: 1.0, y: 1.47, fov: 25 });
  // [EFFETTO VISIVO – RELAZIONI REALI] la barra aumenta (Giorgia e la nuova conoscenza)
  changeVar('rapporti', RAPPORTI_SHOP);
  setFlag('scena5.amica', 'commessa');
  await wait(2000);
}
