// SCENA 6 – ESITO B: A CASA. «La bowl virale»
// «Grazie nonna, stasera resto a casa. Ci vediamo presto!» → Giulia (salotto sfocato) → post di Giulia a tutto schermo con
// MEMORIZZA! e 5 secondi → SUPERMERCATO 3D (Fig. 1–6): la protagonista con il carrello raggiunge i reparti (ortofrutta: 3,
// riso: 1, pescheria: 1, salse: 1), ogni scelta compare nel riquadro bianco e va nel carrello → TERMINA LA SPESA (senza dire
// cosa è giusto) → CUCINA: si trascinano gli ingredienti nella ciotola (posizione libera) → SCATTA UNA FOTO: fotocamera,
// avanti e indietro, scatto → CONFRONTO: gli ingredienti diversi da quelli di Giulia in rosso, Giulia commenta → PUBBLICA /
// NON PUBBLICARE → like, follower e barra «Approvazione online» in base agli ingredienti giusti → l'esperta Laura → 3 domande.
import { state, save, g, changeVar, setFlag, getFlag } from '../state.js';
import { el, wait as rawWait, fadeToWhite, STAGE_W, STAGE_H } from '../stage.js';
import { setView, toStage } from '../engine.js';
import { RoomView } from '../views.js';
import { homeLook, GIULIA } from '../avatar3d.js';
import { Node, Camera, mesh, mat, hexLin, norm, sub } from '../m3d.js';
import { Stage3D, screenPoint } from '../overlay3d.js';
import { GiuliaTalk } from '../dialogue.js';
import { bustImage } from '../bust.js';
import { heartGeo } from '../homeBreakfast.js';
import { postComments } from '../postComments.js';
import { buildKitchen } from '../scene2world.js';
import { DINING } from '../scene4world.js';
import { buildLivingRoom } from '../scene3world.js';
import { addSofa } from '../scene5world.js';
import { runChoiceQuiz } from './questionnaire.js';
import { fitted } from '../shopItems.js';
import { buildMarket, CATS, ITEMS, ICON, product, pokeBowl, giuliaPoke, shoppingCart, pokeScore, isRight, GIULIA_LIST, BOWL } from '../pokeWorld.js';

const ui = () => document.getElementById('ui');
const glEl = () => document.getElementById('gl');
const stageEl = () => document.getElementById('stage');
const LAURA = { model: 'laura', base: 'F' };
const girl = () => g('Girl', 'Boy', 'Bestie');
let alive = { on: true };
const cleanups = new Set();
export function abortPoke() { alive.on = false; cleanups.forEach(f => { try { f(); } catch (e) {} }); cleanups.clear(); }
const wait = (ms) => { const a = alive; return new Promise(r => rawWait(ms).then(() => a.on && r())); };
const ease = (t) => t * t * (3 - 2 * t);
const lerp3 = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function stagePt(e) { const r = stageEl().getBoundingClientRect(), k = r.width / STAGE_W; return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; }
function stTween(st, ms, fn) { return new Promise((res) => { let t = 0; const f = (dt) => { t = Math.min(1, t + dt * 1000 / ms); fn(ease(t), t); if (t >= 1) { st.ticks.delete(f); res(); } }; st.ticks.add(f); }); }
const prompt = (t, cls = '') => el(`<div class="objective pop ${cls}">${t}</div>`);
function tip(parent, text) { parent.querySelector('.pk-tip')?.remove(); const t = el(`<div class="s6-tip pk-tip on">${text}</div>`); parent.appendChild(t); setTimeout(() => t.remove(), 1900); }

// like, approvazione e follower per numero di ingredienti giusti (0–6)
const LIKES = [10, 10, 40, 90, 170, 220, 250];
const APPROVAL = [0, 0, 3, 7, 12, 16, 20];   // punti 0–100 per ingredienti giusti 0–6
const FOLLOWERS = [0, 0, 2, 6, 15, 22, 30];
const HEARTS = [2, 2, 5, 9, 16, 22, 30];
const GIULIA_SAYS = (n) => n >= 6 ? `OMG ${girl().toUpperCase()}!! Hai ricordato tutto! È identico al mio!`
  : n === 5 ? `${g('Bravissima', 'Bravissimo', 'Bravissim*')} ${girl().toLowerCase()}! Hai sbagliato solo un ingrediente!`
  : n === 4 ? `${g('Brava', 'Bravo', 'Brav*')} ${girl().toLowerCase()}! Hai indovinato quasi tutti gli ingredienti!`
  : n === 3 ? `Mmm ${girl().toLowerCase()}, qualcosa ti è sfuggito!`
  : n === 2 ? `Oh ${girl().toLowerCase()}, questo poke è un po' diverso dal mio!`
  : `${girl()}, mi sa che non hai prestato molta attenzione!`;

// ======================================================================
// entrata della scena (dopo la scelta nel telefono, oppure alla ripresa del salvataggio)
// ======================================================================
const STEPS = ['giulia', 'post', 'market', 'cucina', 'foto', 'quiz'];
export async function runPoke({ hud, controls, bindRoom, onDone, room = null }) {
  alive = { on: true };
  const dbg = (location.hash.match(/#s6p:(\w+)/) || [])[1];   // prove: #s6p:giulia, post, market, cucina, foto, quiz
  if (state.checkpoint === 'scene6pq' || dbg === 'quiz') { await quiz({ hud, onDone }); return; }
  state.checkpoint = 'scene6p'; save();
  let from = Math.max(0, STEPS.indexOf(dbg));
  // alla ripresa: se la spesa è già fatta si riparte dalla cucina
  const saved = getFlag('scena6.pokeSpesa');
  if (!dbg && !room && saved) from = STEPS.indexOf('cucina');
  const run = (s) => STEPS.indexOf(s) >= from;
  const ctx = { hud, controls, bindRoom };
  if (run('giulia')) await giuliaIntro(ctx, room);
  if (!alive.on) return;
  if (run('post')) await memorize(ctx);
  if (!alive.on) return;
  if (run('market')) ctx.sel = await market(ctx);
  else ctx.sel = saved || { base: 'basmati', proteina: 'tonno', verdure: ['avocado', 'mango', 'edamame'], salsa: 'soia' };
  if (!alive.on) return;
  if (run('cucina') || run('foto')) await kitchen(ctx, !run('cucina'));
  if (!alive.on) return;
  await photo(ctx);
  if (!alive.on) return;
  await laura(ctx);
  await quiz({ hud, onDone });
}

// ---------- Giulia nel salotto sfocato ----------
async function giuliaIntro(ctx, room) {
  if (!room) {
    await fadeToWhite(() => {
      ui().innerHTML = '';
      const r = new RoomView(homeLook(state.avatar), buildLivingRoom); addSofa(r.level); ctx.bindRoom?.(r); r.paused = true;
      r.clear = [...hexLin('#f2dfcb').map(v => Math.pow(v, 1 / 2.2)), 1];
      r.place([0.85, 0, 0.25], Math.PI); r.shot = { pos: [0.55, 1.5, -1.75], target: [0.95, 1.05, 1.2], fov: 46, snap: true };
      setView(r); ctx.hud.show(true);
    });
  }
  glEl().classList.add('blur');
  const talk = new GiuliaTalk(ui()); cleanups.add(() => talk.remove());
  await talk.enter();
  await talk.say(`${girl()}, è arrivata l'ora di cena! Stasera voglio farti provare la mia poke preferita. È diventata virale: la devi provare!`, 1);
  await talk.say('Ora memorizza bene tutti gli ingredienti della mia poke! Tra poco toccherà a te ricrearla!', 1);
  ctx.talk = talk;
}

// ---------- il post di Giulia a tutto schermo: MEMORIZZA! e 5 secondi ----------
async function memorize(ctx) {
  let s, st;
  const icon = await bustImage(GIULIA, 140, { dist: 0.8, y: 1.43, fov: 26 }).catch(() => '');
  await fadeToWhite(() => {
    ctx.talk?.remove(); ctx.talk = null;
    setView(null); glEl().classList.remove('blur'); ui().innerHTML = '';
    s = el(`<div class="screen pk-post">
      <div class="pk-card">
        <div class="pk-photo"></div>
        <div class="pk-side">
          <div class="pk-head"><img src="${icon}" alt=""><div><b>giulia.clean</b><span>Post</span></div></div>
          <h2>La mia poke</h2>
          <p class="pk-cap">La devi provare!</p>
          <p class="pk-ing">Ingredienti:</p>
          <ul>${GIULIA_LIST.map(t => `<li>${t}</li>`).join('')}</ul>
          <div class="pk-likes"><svg viewBox="0 0 200 180"><path d="M100 172 C38 128 6 96 6 58 C6 28 28 8 56 8 C76 8 92 20 100 36 C108 20 124 8 144 8 C172 8 194 28 194 58 C194 96 162 128 100 172Z" fill="#ef85a0"/></svg><b>12,4k</b><span>· virale</span></div>
        </div>
      </div>
      <div class="pk-memo hidden"><div class="objective">MEMORIZZA!</div><div class="s6-timer"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" class="bg"/><circle cx="50" cy="50" r="42" class="fg"/></svg><b>5</b></div></div>
    </div>`);
    ui().appendChild(s);
    // la foto del post: la poke di Giulia in 3D, vista dall'alto, che gira piano
    st = new Stage3D(s, { className: 'stage3d pk-st', fov: 26 }); cleanups.add(() => st.dispose());
    const bowl = giuliaPoke(), n = new Node(); n.add(bowl.node); n.position = st.at(590, 580); n.scale = [19, 19, 19]; n.rotation = [1.0, 0, 0];
    st.root.add(n); let t = 0; st.ticks.add((dt) => { t += dt; bowl.node.rotation = [0, t * 0.25, 0]; });
  });
  ctx.hud.show(false);
  await wait(500);
  // [EFFETTO VISIVO] MEMORIZZA! e il conto alla rovescia: la foto e gli ingredienti restano visibili
  const memo = s.querySelector('.pk-memo'); memo.classList.remove('hidden');
  const fg = memo.querySelector('.fg'), num = memo.querySelector('b');
  const secs = window.__pkFast ? 1 : 5;
  let t = 0;
  await new Promise((res) => { const f = (dt) => { t += dt; const left = Math.max(0, secs - t); fg.style.strokeDashoffset = String(264 * (1 - left / secs)); num.textContent = Math.max(1, Math.ceil(left)); if (t >= secs) { st.ticks.delete(f); res(); } }; st.ticks.add(f); });
  ctx.postScreen = { s, st };
}

// ======================================================================
// SUPERMERCATO
// ======================================================================
async function market(ctx) {
  const { hud, controls, bindRoom } = ctx;
  const room = new RoomView(state.avatar, buildMarket);   // fuori casa: look completo
  bindRoom?.(room); room.controls = controls; room.paused = true;
  room.clear = [...hexLin(room.level.clear).map(v => Math.pow(v, 1 / 2.2)), 1];
  room.player.radius = 0.42;   // il carrello davanti alla protagonista
  const L = room.level, D = L.depts;
  // il carrello della spesa: lo spinge con le braccia in avanti
  const cart = shoppingCart(); cart.node.position = [0, 0, 0.62];
  const sel = { verdura: [], base: [], proteina: [], salsa: [] }, order = [];   // order: ingredienti nell'ordine del carrello
  const total = () => order.length;
  // livello dell'interfaccia: sotto (DOM), 3D (riquadro e carrello), sopra (scritte e pulsanti)
  let lay;
  await fadeToWhite(() => {
    ctx.postScreen?.st.dispose(); ctx.postScreen?.s.remove(); ctx.postScreen = null;
    ui().innerHTML = ''; glEl().classList.remove('blur'); setView(room); hud.show(true);
    room.avatar.root.visible = true; room.place(L.spawn, L.spawnYaw); room.avatar.setPose('tray');
    room.player.yaw = room.player.facing + Math.PI; room.player.pitch = 0.3; room.player.snapCamera();
    lay = el(`<div class="pk-market"><div class="pk-under"><div class="pk-cart hidden">${[0, 1, 2, 3, 4, 5].map(i => `<div class="slot" data-i="${i}"><b class="rm" aria-label="Togli dal carrello">×</b></div>`).join('')}</div><div class="pk-pop hidden"><div class="pk-name"></div></div></div><div class="pk-over"></div></div>`);
    ui().appendChild(lay);
  });
  const st = new Stage3D(lay, { className: 'stage3d pk-mst' }); lay.insertBefore(st.canvas, lay.querySelector('.pk-over'));
  cleanups.add(() => st.dispose());
  await room.avatar.ready;
  room.avatar.root.add(cart.node);
  room.extraTick = () => { if (!room.avatar.root.children.includes(cart.node)) room.avatar.root.add(cart.node); };
  const over = lay.querySelector('.pk-over'), cartEl = lay.querySelector('.pk-cart'), pop = lay.querySelector('.pk-pop');
  // centri delle 6 caselle chiare del carrello (2 colonne × 3 righe, vedi .pk-cart): revisione 8, gli alimenti restano dentro le caselle
  const slotXY = (i) => [150 + (i % 2) * 159, 654 + Math.floor(i / 2) * 146];
  const icons = [];   // modelli 3D nelle caselle del carrello (visibili solo davanti allo scaffale, con il carrello aperto)
  const U3 = { shelf: false, show(on) { U3.shelf = on; icons.forEach(n => { n.visible = on; }); } };
  const refreshCart = () => {
    icons.forEach(n => st.root.remove(n)); icons.length = 0;
    cart.load.clear();
    order.forEach((id, i) => {
      const h = new Node(), pr = product(id); pr.rotation = [0.45, 0.4, 0]; h.add(pr);
      const n = fitted(h, 1.02, 0.94); n.visible = U3.shelf;   // centrato e ridotto per stare nella casella (141×128 px)
      const [x, y] = slotXY(i); n.position = st.at(x, y); st.root.add(n); icons.push(n);
      const c = product(id); c.position = [-0.12 + (i % 3) * 0.12, 0, -0.14 + Math.floor(i / 3) * 0.24]; c.rotation = [ITEMS[id].cat === 'base' || ITEMS[id].cat === 'salsa' ? -1.3 : 0, i, 0]; c.scale = [0.85, 0.85, 0.85]; cart.load.add(c);
    });
    lay.querySelectorAll('.slot').forEach((s, i) => s.classList.toggle('full', i < order.length));   // le caselle piene mostrano la × per togliere l'alimento
    chip.querySelector('b').textContent = `${total()}/6`;
    finish.classList.toggle('ghost', total() < 6); if (total() === 6) finish.classList.add('pop');
  };
  const chip = el('<div class="pk-chip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.2L20 8H6.2"/><circle cx="9" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/></svg><b>0/6</b></div>');
  const finish = el('<button class="btn ghost pk-finish">TERMINA LA SPESA</button>');
  lay.appendChild(chip); lay.appendChild(finish);
  // togliere un ingrediente dal carrello: si tocca la sua casella
  const removeAt = (i) => {
    if (i < 0 || i >= order.length) return;
    const id = order[i]; order.splice(i, 1); const c = sel[ITEMS[id].cat]; c.splice(c.indexOf(id), 1);
    refreshCart(); tip(over, `${ITEMS[id].name}: tolto dal carrello`);
  };
  cartEl.addEventListener('pointerdown', (e) => { const s = e.target.closest('.slot'); if (s) removeAt(+s.dataset.i); });
  // revisione 9: davanti agli scaffali il livello dei tocchi copre il carrello, quindi la casella toccata si riconosce dalla posizione
  const cartSlotAt = (p) => { for (let i = 0; i < 6; i++) { const [x, y] = slotXY(i); if (Math.abs(p.x - x) < 76 && Math.abs(p.y - y) < 70) return i; } return -1; };
  refreshCart();
  let finished = false;
  const done = new Promise((res) => finish.addEventListener('click', () => { if (total() === 6) { finished = true; res(); } }));
  if (window.__pkAutoShop) { for (const [c, ids] of Object.entries(window.__pkAutoShop)) for (const id of ids) { sel[c].push(id); order.push(id); } refreshCart(); }
  // esplorazione ↔ scaffale finché la giocatrice non preme TERMINA LA SPESA
  while (!finished && alive.on) {
    const key = await Promise.race([explore(ctx, room, over), done.then(() => null)]);
    if (!key || finished) break;
    await shelf(ctx, room, D[key], { st, over, cartEl, pop, sel, order, refreshCart, slotXY, U3, done, cartSlotAt, removeAt });
  }
  controls.onAct = null; room.onTick = null; controls.show(false); controls.setAct(false); room.paused = true;
  const result = { verdure: sel.verdura.slice(), base: sel.base[0], proteina: sel.proteina[0], salsa: sel.salsa[0] };
  // [AZIONE] la spesa è confermata e salvata, senza dire cosa è giusto o sbagliato
  setFlag('scena6.pokeSpesa', result);
  return result;
}
// esplorazione del supermercato: raggiungere un reparto e premere Interagisci
function explore(ctx, room, over) {
  const { controls } = ctx, L = room.level;
  over.querySelectorAll('.objective, .prompt').forEach(n => n.remove());
  over.appendChild(prompt('Ora seleziona gli ingredienti che ti ricordi!'));   // [PROMPT] dello script
  const pr = el('<div class="prompt hidden"></div>'); over.appendChild(pr);
  over.parentNode.querySelector('.pk-cart').classList.add('hidden'); over.parentNode.querySelector('.pk-chip').classList.remove('hidden');
  room.avatar.root.visible = true; room.avatar.setPose('tray');
  room.endShot(); room.player.snapCamera();
  controls.show(true); room.paused = false;
  room.onTick = () => {
    const it = room.player.near; controls.setAct(!!it);
    pr.classList.add('hidden');   // revisione 8: nessuna etichetta con il nome del reparto (c'è già il cartello): si illumina solo Interagisci
  };
  return new Promise((res) => {
    controls.onAct = () => { const it = room.player.near; if (!it) return; controls.onAct = null; room.onTick = null; controls.setAct(false); pr.remove(); res(it.id); };
    if (window.__pkAutoDept) { const k = window.__pkAutoDept.shift(); if (k) setTimeout(() => { controls.onAct = null; room.onTick = null; pr.remove(); res(k); }, 300); }
  });
}
// davanti allo scaffale (inquadratura frontale come nelle figure): si toccano gli alimenti
async function shelf(ctx, room, dept, U) {
  const { controls } = ctx, { st, over, pop, sel, order, refreshCart, slotXY, U3, cartSlotAt, removeAt } = U;
  const cat = dept.key, C = CATS[cat];
  controls.show(false); room.paused = true;
  const back = el('<button class="btn small white pk-back">TORNA AL NEGOZIO</button>');
  await fadeToWhite(() => {
    over.innerHTML = '';
    room.avatar.root.visible = false;
    room.shot = { ...dept.shot, snap: true };
    over.parentNode.querySelector('.pk-cart').classList.remove('hidden'); over.parentNode.querySelector('.pk-chip').classList.add('hidden');
    over.appendChild(back); U3.show(true);
  });
  const obj = prompt(''); over.appendChild(obj);
  // revisione 8: senza il nome del reparto (è già scritto in grande sul cartello dello sfondo)
  const setObj = () => { const n = sel[cat].length; obj.textContent = n >= C.need ? 'Fatto! Torna al negozio per gli altri reparti' : `${C.ask} (${n}/${C.need})`; };
  setObj();
  const layer = el('<div class="tap-layer pk-tap"></div>'); over.insertBefore(layer, over.firstChild);
  // revisione 9: i nomi degli alimenti ben leggibili (box rosa, scritta bianca) sotto ogni cassetta/vaschetta/bottiglia;
  // il riso ha già il nome stampato sui sacchetti
  if (cat !== 'base') {
    await wait(60);
    for (const it of dept.items) {
      const s = toStage(it.pos, room.camera), dy = { verdura: 62, proteina: 118, salsa: 212 }[cat] || 60;
      const lb = el(`<div class="s4-label pk-shelf-name">${ITEMS[it.id].name}</div>`); lb.style.left = s.x + 'px'; lb.style.top = (s.y + dy) + 'px';
      over.appendChild(lb);
    }
  }
  let busy = false;
  const hit = (p) => {
    let best = null, bd = 1e9;
    for (const it of dept.items) {
      let d;
      if (it.a) { const a = toStage(it.a, room.camera), b = toStage(it.b, room.camera), vx = b.x - a.x, vy = b.y - a.y, t = clamp(((p.x - a.x) * vx + (p.y - a.y) * vy) / (vx * vx + vy * vy), 0, 1); d = Math.hypot(a.x + vx * t - p.x, a.y + vy * t - p.y) * 1.3; }
      else { const s = toStage(it.pos, room.camera); d = Math.hypot(s.x - p.x, s.y - p.y); }
      if (d < bd) { bd = d; best = it; }
    }
    return bd < 105 ? best : null;
  };
  const pick = async (id) => {
    if (busy) return; busy = true;
    if (sel[cat].includes(id)) { tip(over, 'È già nel carrello!'); busy = false; return; }
    if (sel[cat].length >= C.need) { tip(over, C.need > 1 ? `Hai già ${C.need} ingredienti di questo reparto: tocca il carrello per toglierne uno` : 'Hai già scelto in questo reparto: tocca il carrello per cambiarlo'); busy = false; return; }
    if (order.length >= 6) { tip(over, 'Il carrello è pieno'); busy = false; return; }
    // [Fig. 2, 4, 6] riquadro bianco con il nome (rosa) e l'alimento 3D, poi l'alimento va nel carrello
    pop.querySelector('.pk-name').textContent = ITEMS[id].name.toUpperCase();
    const names = over.querySelectorAll('.pk-shelf-name'); names.forEach(l => { l.style.visibility = 'hidden'; });   // i nomi non coprono il riquadro
    pop.classList.remove('hidden', 'out'); void pop.offsetWidth; pop.classList.add('pop');
    const n = new Node(); n.add(product(id)); st.root.add(n);
    // al centro del riquadro: i prodotti alti (sacchetto, bottiglia) dritti, gli altri inclinati verso chi guarda
    const tall = cat === 'base' || cat === 'salsa', big = ICON[id] * 3.3, c0 = st.at(960, tall ? 715 : 610), tilt = tall ? 0.12 : 0.85;
    n.position = [c0[0], c0[1], 1]; n.rotation = [tilt, 0, 0];
    let spin = 0; const sp = (dt) => { spin += dt; n.rotation = [tilt, Math.sin(spin * 1.5) * 0.35, 0]; }; st.ticks.add(sp);
    await stTween(st, 380, (e) => { const s = Math.max(0.001, big * e); n.scale = [s, s, s]; });
    await wait(window.__pkFast ? 200 : 1000);
    st.ticks.delete(sp);
    sel[cat].push(id); order.push(id);
    const [x, y] = slotXY(order.length - 1), to = st.at(x, y), from = n.position.slice(), k0 = n.scale[0], k1 = ICON[id];
    pop.classList.add('out');
    await stTween(st, 520, (e) => { n.position = lerp3(from, [to[0], to[1], 0.5], e); const s = k0 + (k1 - k0) * e; n.scale = [s, s, s]; });
    st.root.remove(n); pop.classList.add('hidden'); names.forEach(l => { l.style.visibility = ''; }); refreshCart(); setObj();
    busy = false;
    if (sel[cat].length >= C.need) { await wait(window.__pkFast ? 200 : 900); leave(); }
  };
  let leave;
  await new Promise((res) => {
    leave = res;
    layer.addEventListener('pointerdown', (e) => { const p = stagePt(e), si = cartSlotAt(p); if (si >= 0) { if (!busy) { removeAt(si); setObj(); } return; } const it = hit(p); if (it) pick(it.id); });
    back.addEventListener('click', () => res(), { once: true });
    U.done.then(() => res());
    if (window.__pkAutoPick) window.__pkPick = (id) => pick(id);
  });
  await fadeToWhite(() => { over.innerHTML = ''; pop.classList.add('hidden'); U3.show(false); room.shot = null; room.place(dept.stand, dept.standYaw); room.player.yaw = dept.standYaw + Math.PI; room.player.pitch = 0.3; });
}

// ======================================================================
// CUCINA: componi il tuo poke
// ======================================================================
function groundPoint(cam, p, h) { const a = cam.position, b = screenPoint(cam, p.x, p.y, 1), d = norm(sub(b, a)); const t = (h - a[1]) / (d[1] || -1e-6); return [a[0] + d[0] * t, h, a[2] + d[2] * t]; }
const TOP_H = 0.66;
async function kitchen(ctx, skipCompose) {
  const { hud, bindRoom, controls } = ctx;
  const room = new RoomView(homeLook(state.avatar), buildKitchen);
  bindRoom?.(room); room.controls = controls; room.paused = true; ctx.room = room;
  const T = DINING.T, Y = T[1] + 0.0002, root = room.level.root;
  const C = [T[0], Y, T[2]];
  const vc = new Camera(52); vc.position = [C[0], C[1] + TOP_H, C[2] + TOP_H * 0.07]; vc.target = C.slice();
  const sp = (x, y) => groundPoint(vc, { x, y }, Y);
  const bowl = pokeBowl(); bowl.node.position = sp(960, 590); root.add(bowl.node);
  ctx.bowl = bowl; ctx.Y = Y;
  // gli ingredienti acquistati sul piano di lavoro, intorno alla ciotola
  const sel = ctx.sel, list = [['base', sel.base], ['proteina', sel.proteina], ['salsa', sel.salsa], ...sel.verdure.map(v => ['verdura', v])].filter(x => x[1]);
  const SPOTS = [[430, 360], [430, 640], [430, 900], [1500, 380], [1500, 640], [1500, 900]];
  const LAY = { base: [-Math.PI / 2, 0.44, [0, 0.04, 0.13]], salsa: [-Math.PI / 2, 0.7, [0, 0.035, 0.085]], proteina: [0, 0.85], verdura: [0, 0.9] };
  const goods = list.map(([cat, id], i) => {
    const n = new Node(), p = product(id), [rx, k, off] = LAY[cat];
    p.rotation = [rx, 0, 0]; if (off) p.position = off.slice(); n.add(p); n.scale = [k, k, k];   // sacchetto e bottiglia distesi: l'etichetta guarda in alto
    n.position = sp(...SPOTS[i]); root.add(n);
    return { cat, id, n, at: SPOTS[i], used: false };
  });
  await fadeToWhite(() => {
    setView(room); ui().innerHTML = ''; glEl().classList.remove('blur'); hud.show(true);
    room.avatar.root.visible = false;
    room.shot = { pos: vc.position.slice(), target: C.slice(), fov: 52, snap: true }; room.camTarget = C.slice();
  });
  if (skipCompose) {   // prova: poke già composta
    bowl.setBase(sel.base); bowl.setSauce(sel.salsa);
    [sel.proteina, ...sel.verdure].forEach((id, i) => { const a = i / 4 * Math.PI * 2; bowl.addTop(id, Math.cos(a) * 0.045, Math.sin(a) * 0.045); });
    goods.forEach(gd => root.remove(gd.n));
    return;
  }
  const u = ui();
  u.appendChild(prompt('Ora componi e posta il tuo poke!'));
  const layer = el('<div class="tap-layer"></div>'); u.appendChild(layer);
  goods.forEach(gd => { const p = toStage([gd.n.position[0], Y, gd.n.position[2] + 0.085], vc); gd.label = el(`<div class="s4-label" style="left:${p.x}px;top:${p.y}px">${ITEMS[gd.id].name}</div>`); u.appendChild(gd.label); });
  const btn = el('<button class="btn ghost pk-snap">SCATTA UNA FOTO</button>'); u.appendChild(btn);
  const bowlS = () => toStage(bowl.node.position, vc), bowlR = () => Math.abs(toStage([bowl.node.position[0] + 0.09, Y, bowl.node.position[2]], vc).x - bowlS().x);
  const local = (q) => { const x = q[0] - bowl.node.position[0], z = q[2] - bowl.node.position[2], r = Math.hypot(x, z), m = 0.06; return r > m ? [x / r * m, z / r * m] : [x, z]; };
  const check = () => { const all = goods.every(gd => gd.used); btn.classList.toggle('ghost', !all); if (all) btn.classList.add('pop'); };
  let drag = null;
  layer.addEventListener('pointerdown', (e) => {
    if (drag) return;
    const p = stagePt(e);
    // un condimento già nella ciotola si può spostare liberamente
    let best = null, bd = 60;
    for (const t of bowl.tops) { const s = toStage([bowl.node.position[0] + t.x, Y + 0.05, bowl.node.position[2] + t.z], vc), d = Math.hypot(s.x - p.x, s.y - p.y); if (d < bd) { bd = d; best = t; } }
    if (best) { drag = { top: best, pid: e.pointerId }; layer.setPointerCapture(e.pointerId); return; }
    const gd = goods.find(gd => !gd.used && Math.hypot(gd.at[0] - p.x, gd.at[1] - p.y) < 130);
    if (!gd) return;
    const ghost = new Node(); ghost.add(product(gd.id)); const k = gd.n.scale[0]; ghost.scale = [k, k, k]; ghost.children[0].rotation = gd.n.children[0].rotation.slice(); ghost.children[0].position = gd.n.children[0].position.slice();
    root.add(ghost); gd.n.visible = false; gd.label.style.opacity = 0.35;
    drag = { gd, ghost, pid: e.pointerId }; layer.setPointerCapture(e.pointerId);
    const q = sp(p.x, p.y); ghost.position = [q[0], Y + 0.06, q[2]];
  });
  layer.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    const p = stagePt(e), q = sp(p.x, p.y);
    if (drag.top) { const [x, z] = local(q); bowl.moveTop(drag.top, x, z); return; }
    drag.ghost.position = [q[0], Y + 0.06, q[2]];
  });
  const up = (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    const d = drag; drag = null;
    if (d.top) return;
    const p = stagePt(e), s = bowlS(), inBowl = Math.hypot(p.x - s.x, p.y - s.y) < bowlR() * 1.25;
    root.remove(d.ghost);
    if (!inBowl) { d.gd.n.visible = true; d.gd.label.style.opacity = 1; return; }
    place(d.gd, sp(p.x, p.y));
  };
  const place = (gd, q) => {
    gd.used = true; gd.label.remove(); root.remove(gd.n);
    if (gd.cat === 'base') bowl.setBase(gd.id);
    else if (gd.cat === 'salsa') bowl.setSauce(gd.id);
    else { const [x, z] = local(q); bowl.addTop(gd.id, x, z); }
    check();
  };
  layer.addEventListener('pointerup', up); layer.addEventListener('pointercancel', up);
  if (window.__pkAutoCompose) goods.forEach((gd, i) => { const a = i / 6 * Math.PI * 2; place(gd, [bowl.node.position[0] + Math.cos(a) * 0.05, Y, bowl.node.position[2] + Math.sin(a) * 0.05]); });
  await new Promise(r => btn.addEventListener('click', r, { once: true }));
  setFlag('scena6.pokeCiotola', { base: bowl.base, salsa: bowl.sauce, condimenti: bowl.tops.map(t => ({ id: t.id, x: +t.x.toFixed(3), z: +t.z.toFixed(3) })) });
  layer.remove(); u.querySelectorAll('.objective, .s4-label, .pk-snap').forEach(n => n.remove());
}

// ======================================================================
// FOTO, CONFRONTO, GIULIA, PUBBLICAZIONE
// ======================================================================
async function photo(ctx) {
  const { room, hud, bowl } = ctx;
  const u = ui(); u.innerHTML = '';
  // [TRANSIZIONE] modalità fotocamera
  const b0 = prompt('Trova l’inquadratura perfetta!', 's4-center'); u.appendChild(b0);
  await wait(window.__pkFast ? 300 : 1700); b0.remove();
  const SW = 1040, SH = 560, cx = 960, cy = 560;
  const view = el(`<div class="cam-ui"><div class="cam-dim" style="left:${cx - SW / 2 - 36}px;top:${cy - SH / 2 - 36}px;width:${SW + 72}px;height:${SH + 72}px"></div>
    <div class="cam-scr" style="left:${cx - SW / 2}px;top:${cy - SH / 2}px;width:${SW}px;height:${SH}px"><div class="cam-grid"></div>
      <div class="s4-zoom"><button class="zin" aria-label="Avvicina">+</button><div class="trk"><i></i></div><button class="zout" aria-label="Allontana">−</button></div>
      <button class="shoot pk-shutter" aria-label="Scatta"></button></div>
    <div class="cam-hint">Usa + e − per avvicinare o allontanare la fotocamera, trascina per inquadrare</div></div>`);
  u.appendChild(view);
  const scr = view.querySelector('.cam-scr'), knob = view.querySelector('.s4-zoom i');
  const P = bowl.node.position, Y = ctx.Y, cam = { x: P[0] + 0.07, z: P[2] + 0.04, h: 0.8 };   // un po' lontana e decentrata: l'inquadratura la trova la giocatrice
  const H_MIN = 0.3, H_MAX = 0.9;
  const apply = (snap = false) => {
    cam.h = clamp(cam.h, H_MIN, H_MAX); cam.x = clamp(cam.x, P[0] - 0.25, P[0] + 0.25); cam.z = clamp(cam.z, P[2] - 0.18, P[2] + 0.18);
    const c = [cam.x, Y, cam.z], pos = [c[0], c[1] + cam.h, c[2] + cam.h * 0.12];
    room.shot = { pos, target: c, fov: 40, snap };
    if (snap) { room.camTarget = c.slice(); room.camera.position = pos.slice(); room.camera.target = c.slice(); room.camera.fov = 40; }
    knob.style.top = ((cam.h - H_MIN) / (H_MAX - H_MIN) * 100) + '%';
  };
  apply();
  // [AZIONE 1] avanti e indietro (+ / −), e il dito per spostare l'inquadratura
  let drag = null;
  scr.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = { id: e.pointerId, p: stagePt(e) }; scr.setPointerCapture(e.pointerId); });
  scr.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; const p = stagePt(e), mpp = 2 * cam.h * Math.tan(20 * Math.PI / 180) / STAGE_H; cam.x -= (p.x - drag.p.x) * mpp; cam.z -= (p.y - drag.p.y) * mpp; drag.p = p; apply(); });
  scr.addEventListener('pointerup', () => { drag = null; });
  scr.addEventListener('wheel', (e) => { e.preventDefault(); cam.h += Math.sign(e.deltaY) * 0.04; apply(); }, { passive: false });
  const hold = (btn, d) => { let t = null; const step = () => { cam.h += d; apply(); }; btn.addEventListener('pointerdown', (e) => { e.stopPropagation(); step(); t = setInterval(step, 90); }); for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(ev, () => clearInterval(t)); };
  hold(view.querySelector('.zin'), -0.03); hold(view.querySelector('.zout'), 0.03);
  if (window.__pkAutoPhoto) { cam.x = P[0]; cam.z = P[2]; cam.h = 0.42; apply(true); }
  // [AZIONE 2] scatto con il pulsante centrale
  await new Promise(r => view.querySelector('.shoot').addEventListener('click', r, { once: true }));
  await wait(220);
  const gl = glEl(), k = gl.width / STAGE_W, raw = document.createElement('canvas'); raw.width = Math.round(SW * k); raw.height = Math.round(SH * k);
  raw.getContext('2d').drawImage(gl, (cx - SW / 2) * k, (cy - SH / 2) * k, SW * k, SH * k, 0, 0, raw.width, raw.height);
  const url = raw.toDataURL('image/jpeg', 0.9);
  // dove sono gli ingredienti nella foto (per evidenziare quelli diversi da Giulia)
  const BP = bowl.node.position, inPhoto = (p) => { const s = toStage(p, room.camera); return { x: (s.x - (cx - SW / 2)) / SW * 100, y: (s.y - (cy - SH / 2)) / SH * 100 }; };
  const rad = (r) => Math.abs(toStage([BP[0] + r, Y, BP[2]], room.camera).x - toStage(BP, room.camera).x) / SW * 100;
  const marks = [];
  if (bowl.base && !isRight(bowl.base)) marks.push({ ...inPhoto([BP[0] - 0.072, Y + 0.05, BP[2] + 0.03]), r: rad(0.024), name: ITEMS[bowl.base].name });
  for (const t of bowl.tops) if (!isRight(t.id)) marks.push({ ...inPhoto([BP[0] + t.x, Y + 0.055, BP[2] + t.z]), r: rad(0.034), name: ITEMS[t.id].name });
  if (bowl.sauce && !isRight(bowl.sauce)) marks.push({ ...inPhoto([BP[0] + 0.0, Y + 0.068, BP[2] - 0.02]), r: rad(0.02), name: ITEMS[bowl.sauce].name });
  const fl = el('<div class="flash-white"></div>'); stageEl().appendChild(fl); setTimeout(() => fl.remove(), 900);
  const score = pokeScore(ctx.sel);
  setFlag('scena6.pokeFoto', { altezza: +cam.h.toFixed(2), centro: [+cam.x.toFixed(3), +cam.z.toFixed(3)] });
  // [EFFETTO VISIVO] lo smartphone scompare, resta la foto
  const ph = el(`<div class="pk-photo-out"><div class="pic"><img src="${url}" alt="La foto del tuo poke"><div class="marks"></div></div></div>`);
  await fadeToWhite(() => { view.remove(); glEl().classList.add('blur'); u.appendChild(ph); });
  await wait(window.__pkFast ? 300 : 900);
  // CONFRONTO: per alcuni istanti gli ingredienti diversi da quelli di Giulia sono evidenziati in rosso
  const mk = ph.querySelector('.marks');
  for (const m of marks) mk.appendChild(el(`<div class="pk-mark" style="left:${m.x}%;top:${m.y}%;width:${m.r * 2}%;padding-top:${m.r * 2}%"><span>${m.name}</span></div>`));
  ph.classList.add('cmp');
  await wait(window.__pkFast ? 500 : 2600);
  // Giulia compare accanto al poke e commenta (in base agli ingredienti giusti)
  ph.classList.add('side');
  const talk = new GiuliaTalk(u); talk.node.classList.add('pk-side-talk'); cleanups.add(() => talk.remove());
  await talk.enter();
  await talk.say(GIULIA_SAYS(score), 1);
  talk.node.classList.add('s4-out'); await wait(350); talk.remove();
  ph.classList.remove('side');
  // [AZIONE 3] Giulia sparisce e compare PUBBLICA (sempre anche NON PUBBLICARE)
  const choice = el(`<div class="cam-choice"><button class="btn" data-a="pub">PUBBLICA</button><button class="btn" data-a="no">NON PUBBLICARE</button></div>`);
  u.appendChild(choice);
  const pub = await new Promise(r => choice.querySelectorAll('.btn').forEach(b => b.addEventListener('click', () => r(b.dataset.a === 'pub'), { once: true })));
  const likes = pub ? LIKES[score] : 0, approval = pub ? APPROVAL[score] : 0, followers = pub ? FOLLOWERS[score] : 0;
  setFlag('scena6.pokePost', { pubblicato: pub, like: likes, follower: followers, corretti: score });
  if (!pub) { await fadeToWhite(() => { u.innerHTML = ''; }); return; }
  // SCENA 4 dello script: la foto pubblicata, i like (cuore + cuori 3D) e i nuovi follower; poi la barra si riempie
  let st;
  await fadeToWhite(() => {
    u.innerHTML = '';
    // revisione 8: stessa schermata della skincare (telefono verticale, cuore con i like), più i nuovi follower
    const post = el(`<div class="posted"><div class="pf"><h3>POST PUBBLICATO!</h3><p>La tua poke è online</p><div class="heart"><svg viewBox="0 0 200 180"><path d="M100 172 C38 128 6 96 6 58 C6 28 28 8 56 8 C76 8 92 20 100 36 C108 20 124 8 144 8 C172 8 194 28 194 58 C194 96 162 128 100 172Z" fill="#ef85a0"/></svg><b>0</b></div><p class="lk">Mi piace ricevuti</p><p class="fw"><b>+0</b> nuovi follower</p></div></div>`);
    u.appendChild(post);
    st = flyingHearts(u, HEARTS[score]); cleanups.add(() => st.dispose());
  });
  const nl = u.querySelector('.posted .heart b'), nf = u.querySelector('.posted .fw b');
  for (let i = 0; i <= 30; i++) { nl.textContent = Math.round(likes * i / 30); nf.textContent = '+' + Math.round(followers * i / 30); await wait(45); }
  await postComments(u, 'poke', score >= 5 ? 'alta' : score >= 3 ? 'media' : 'bassa');
  changeVar('approvazione', approval);
  await wait(window.__pkFast ? 600 : 3000);
  await fadeToWhite(() => { st.dispose(); u.innerHTML = ''; });
}
function flyingHearts(parent, count) {
  const st = new Stage3D(parent, { className: 'stage3d hearts' });
  const hg = heartGeo(0.25), hearts = [], cols = ['#ef85a0', '#e8506b', '#f6b8c6'];
  for (let i = 0; i < count; i++) { const h = mesh(hg, mat(cols[i % 3], { rough: 0.4, spec: 0.3, shin: 40, double: true }), false); st.root.add(h); hearts.push({ h, x: ((i * 0.618) % 1) * 17 - 8.5, ph: (i * 0.377) % 1, sp: 0.15 + ((i * 0.53) % 1) * 0.1 }); }
  let t = 0; st.ticks.add((dt) => { t += dt; for (const v of hearts) { const k = (t * v.sp + v.ph) % 1, s = 0.35 + 0.2 * Math.sin(v.ph * 29); v.h.position = [v.x + Math.sin(t + v.ph * 7) * 0.4, -6.5 + k * 13, -1]; v.h.rotation = [0, Math.sin(t * 2 + v.ph * 6) * 0.6, Math.sin(t + v.ph * 3) * 0.3]; v.h.scale = [s, s, s]; } });
  return st;
}

// ======================================================================
// L'ESPERTA LAURA E IL QUESTIONARIO (una domanda per schermata)
// ======================================================================
async function laura(ctx) {
  state.checkpoint = 'scene6pq'; save();
  glEl().classList.add('blur'); ctx.hud.show(true);
  if (ctx.room) { ctx.room.shot = { pos: [-0.2, 1.55, 2.2], target: [0.15, 1.15, -1.0], fov: 50, snap: true }; }
  // [EFFETTO VISIVO] compare da destra l'esperta
  const talk = new GiuliaTalk(ui(), { who: 'L’ESPERTA LAURA', cfg: LAURA, theme: 'laura' }); cleanups.add(() => talk.remove());
  await talk.enter();
  await talk.say('Vorrei farti qualche domanda sulle tue abitudini alimentari.', 1, 'INIZIA');
  ctx.talk = talk;
}
const QUIZ = [
  { key: 'pastiCasa', title: 'Quanto spesso mangi pasti preparati in casa?', opts: ['Quasi tutti i giorni', '4-5 volte alla settimana', '1-3 volte alla settimana', 'Raramente'] },
  { key: 'priorita', title: 'Quando scegli cosa mangiare, qual è la tua priorità principale?', opts: ['Il gusto', 'La praticità', 'Mangiare sano ed equilibrato', 'Usare gli ingredienti che ho già a disposizione'] },
  { key: 'influenzaSocial', title: 'Quanto i contenuti che vedi sui social influenzano le tue scelte alimentari?', opts: ['Molto', 'Abbastanza', 'Poco', 'Per niente'] },
];
async function quiz({ hud, onDone }) {
  let q;
  // [TRANSIZIONE] fade to white → passaggio al questionario
  await fadeToWhite(() => {
    document.querySelectorAll('.dlg').forEach(n => n.remove()); cleanups.forEach(f => { try { f(); } catch (e) {} }); cleanups.clear();
    ui().innerHTML = ''; hud.show(false); setView(null); glEl().classList.remove('blur');
    q = runChoiceQuiz(ui(), QUIZ);
  });
  const answers = await q;
  setFlag('scena6.pokeQuestionario', answers);
  // [TRANSIZIONE – SCENA 7 CONCLUSIONE] fade to white
  await fadeToWhite(() => { ui().innerHTML = ''; state.checkpoint = 'scene7'; save(); onDone?.(); });
}
