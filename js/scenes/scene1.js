// SCENA 1 – LA ROUTINE DEL MATTINO (bagno, skincare registrata e pubblicata).
// Fig. 1–3 Giulia · Fig. 4 bagno esplorabile · Fig. 5 REGISTRA · Fig. 6 scelta prodotti · Fig. 7–9 applicazione e risciacquo
// Fig. 10 reazione della pelle · Fig. 11 PUBBLICA · Fig. 12 like · Fig. 13–14 commento di Giulia e colazione.
import { state, save, g, changeVar, setFlag, approvalPts } from '../state.js';
import { el, wait as rawWait, fadeToWhite, STAGE_W } from '../stage.js';
import { setView, toStage } from '../engine.js';
import { RoomView } from '../views.js';
import { homeLook } from '../avatar3d.js';
import { heartGeo } from '../homeBreakfast.js';
import { buildBathroom, productModel, PRODUCT_3D, PRODUCT_TOP } from '../world.js';
import { Node, mesh, mat, rbox, torus, cylinder, sphere, lathe, Geometry } from '../m3d.js';
import { roundedFrame } from '../scene2world.js';
import { Stage3D, screenPoint, facingMatrix, camBasis } from '../overlay3d.js';
import { postComments } from '../postComments.js';
import { GiuliaTalk, typewriter } from '../dialogue.js';
import { FaceFX } from '../faceFX.js';
import { PRODUCTS, GRID, skinOutcome, skinComment, OUTCOME_LABEL, OUTCOME_APPROVAL, stepsInOrder, likesFor } from '../products.js';
import { sfx, shower, rubStart, rubMove, rubEnd } from '../audio.js';

const ui = () => document.getElementById('ui');
const glEl = () => document.getElementById('gl');
const stageEl = () => document.getElementById('stage');
function stagePt(e) { const r = stageEl().getBoundingClientRect(), s = r.width / STAGE_W; return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s }; }

// soprannomi e accordi in base all'identità scelta nella Scena 0 (non binario / non specificato: forme neutre con l'asterisco)
const nick = () => g('girlie', 'boy', 'bestie');
let alive = { on: true };
export function abortScene1() { alive.on = false; }
// attesa che si "congela" se la giocatrice torna alla schermata iniziale
const wait = (ms) => { const a = alive; return new Promise(r => rawWait(ms).then(() => a.on && r())); };

export async function runScene1({ hud, controls, onDone, bindRoom }) {
  alive = { on: true };
  state.varsActive = true; state.checkpoint = 'scene1'; save();
  const room = new RoomView(homeLook(state.avatar), buildBathroom);
  room.avatar.eyesOpen = true;   // REQUISITO: nella skincare gli occhi restano sempre completamente aperti (niente battiti di ciglia)
  bindRoom?.(room);
  room.controls = controls; room.paused = true;
  setView(room);
  glEl().classList.add('blur');
  hud.show(true); controls.show(false);
  const ringLight = room.level.root.children.find(n => n.isRingLight);
  if (location.hash === '#debug') window.__room = room;
  // durante i dialoghi: il bagno sfocato inquadra lo specchio, senza la protagonista davanti
  room.avatar.root.visible = false;
  room.player.yaw = -0.25; room.player.pitch = 0.12; room.player.snapCamera();

  // scorciatoia di prova (#dbg:detergente,crema,spf): salta direttamente alla routine
  const dbg = location.hash.startsWith('#dbg:') ? location.hash.slice(5).split('&')[0].split(',').filter(Boolean) : null;
  if (dbg) window.__room = room;
  if (location.hash.includes('debug') || dbg) window.__dbg = { room };
  let talk, seq;
  if (location.hash === '#s1:prodotti') { glEl().classList.remove('blur'); hud.show(false); await chooseProducts(); return; }   // prova della scelta dei prodotti
  const ticks = new Set();   // oggetti 3D animati dei minigiochi (prodotti, doccino, panno, telefono…)
  room.onTick = null;
  if (!dbg) {
  // ---------- Fig. 1–3: entra Giulia ----------
  ui().innerHTML = '';
  await wait(900);
  talk = new GiuliaTalk(ui());
  await talk.enter();
  await talk.say('Good morning! Le giornate migliori iniziano presto.', 3);
  await talk.say('Ora dovrai registrare la tua skincare routine, scegli bene i prodotti!', 3, 'INIZIA LA SKINCARE!');

  // ---------- Fig. 4: bagno esplorabile → prima si scelgono i prodotti sul lavandino ----------
  await fadeToWhite(() => { talk.remove(); talk = null; glEl().classList.remove('blur'); room.avatar.root.visible = true; room.player.yaw = room.player.facing + Math.PI; room.player.pitch = 0.3; room.player.snapCamera(); controls.show(true); room.paused = false; });
  await explore(room, controls, { objective: 'Scegli i prodotti sul lavandino', label: 'Scegli i prodotti', pos: room.level.spots.products });

  // ---------- Fig. 6: scelta dei prodotti ----------
  await fadeToWhite(() => { controls.show(false); hud.show(false); room.paused = true; ui().innerHTML = ''; });
  seq = await chooseProducts();
  await fadeToWhite(() => { ui().innerHTML = ''; hud.show(true); controls.show(true); room.paused = false; });

  // ---------- poi la ring light: si avvia la registrazione ----------
  await explore(room, controls, { objective: 'Raggiungi la ring light e avvia la registrazione', label: 'Avvia la registrazione', pos: [room.level.spots.phone[0] - 0.35, 1.75, room.level.spots.phone[2] + 0.35] });

  // ---------- Fig. 5: davanti al telefono, REGISTRA ----------
  const spot = room.level.spots.routine, ph = room.level.spots.phone;
  await fadeToWhite(() => {
    controls.show(false); room.paused = true; ui().innerHTML = '';
    if (ringLight) ringLight.visible = false;   // la telecamera è il telefono stesso
    room.place(spot, Math.atan2(ph[0] - spot[0], ph[2] - spot[2]));
    room.faceShot({ dist: 1.05, fov: 40, snap: true });
  });
  room.onTick = (dt) => ticks.forEach(f => f(dt));
  await phoneScreen(room, ticks, 'REGISTRA');
  room.onTick = null;
  } else {
    glEl().classList.remove('blur'); room.avatar.root.visible = true;
    const sp = room.level.spots.routine, pp = room.level.spots.phone;
    if (ringLight) ringLight.visible = false;
    room.place(sp, Math.atan2(pp[0] - sp[0], pp[2] - sp[2])); seq = dbg;
  }
  const rec = startRec();

  // ---------- Fig. 7–9: la routine sul volto ----------
  const fx = new FaceFX(room.avatar); if (window.__dbg) window.__dbg.fx = fx;
  room.avatar.idleBob = 0.005;   // [ANIMAZIONE PERSONAGGIO – IDLE] durante la skincare la protagonista «respira»
  await fadeToWhite(async () => { ui().innerHTML = ''; hud.show(true); room.faceShot({ dist: 1.0, fov: 30, snap: true }); await fx.ready; });
  const zsvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); zsvg.setAttribute('class', 'fx-zones'); zsvg.setAttribute('viewBox', '0 0 1920 1080'); zsvg.style.setProperty('pointer-events', 'none', 'important');
  ui().appendChild(zsvg);
  room.onTick = (dt) => { fx.update(dt); ticks.forEach(f => f(dt)); if (zsvg.isConnected) fx.screenZones(zsvg, room.camera); };
  await routine(room, fx, seq, ticks);

  // ---------- Fig. 10: la reazione della pelle allo specchio ----------
  const outcome = (location.hash.match(/esito=(\w+)/) || [])[1] || skinOutcome(seq);
  await reaction(room, fx, outcome, ticks);

  // ---------- Fig. 11–12: PUBBLICA e like ----------
  room.faceShot({ dist: 1.05, fov: 40 });
  await wait(500);
  await phoneScreen(room, ticks, 'PUBBLICA');
  rec.stop();
  const likes = likesFor(seq, outcome);
  setFlag('scena1.skincare', { prodotti: seq, esito: outcome, like: likes, passiNellOrdine: stepsInOrder(seq) });
  // Approvazione online (0–100): pelle equilibrata 12–20 secondo i passaggi nell'ordine giusto, gli altri esiti meno
  const q = outcome === 'equilibrata' ? 0.6 + 0.4 * stepsInOrder(seq) / Math.max(1, seq.length) : { secca: 0.5, detersione: 0.5, oleosa: 0.35, irritazione: 0.3 }[outcome] ?? 0.3;
  await likesScreen(room, likes, OUTCOME_APPROVAL[outcome], approvalPts(q));

  // ---------- Fig. 13–14: il commento di Giulia ----------
  // commento di Giulia dallo schema esiti/frasi (dipende dai prodotti scelti, anche tonico e contorno occhi)

  await fadeToWhite(() => { ui().innerHTML = ''; glEl().classList.add('blur'); talk = new GiuliaTalk(ui()); });
  await talk.enter();
  await talk.say(skinComment(seq, g), 3);
  // la battuta sulla colazione e il pulsante "INIZIA LA COLAZIONE!" sono all'inizio della Scena 2, con la cucina sullo sfondo

  // per tutti: gli effetti sulla pelle scompaiono
  fx.clearAll(); room.avatar.idleBob = 0;
  room.onTick = null; ticks.clear();
  await fadeToWhite(() => {
    talk.remove(); room.endShot(); if (ringLight) ringLight.visible = true;
    state.checkpoint = 'scene2'; save();
    onDone?.();
  });
}

// ---------------- esplorazione del bagno ----------------
function explore(room, controls, { objective, label, pos }) {
  return new Promise((done) => {
    const ui0 = ui(); ui0.innerHTML = '';
    const obj = el(`<div class="objective pop">${objective}</div>`);
    const prompt = el('<div class="prompt hidden"></div>');
    ui0.appendChild(obj); ui0.appendChild(prompt);
    room.level.interactables = [{ id: 'goal', label, pos, r: 1.05, run: () => true }];
    room.onTick = () => {
      const it = room.player.near;
      controls.setAct(!!it);
      if (it) {
        const p = toStage(it.pos, room.camera);
        prompt.textContent = it.label; prompt.style.left = p.x + 'px'; prompt.style.top = p.y + 'px';
        prompt.classList.toggle('hidden', p.behind);
      } else prompt.classList.add('hidden');
    };
    controls.onAct = () => {
      if (!room.player.near) return;
      controls.onAct = null; room.onTick = null; controls.setAct(false);
      room.level.interactables = [];
      done();
    };
  });
}

// ---------------- Fig. 5 / Fig. 11: il telefono sulla ring light, in 3D davanti alla telecamera ----------------
// cornice del telefono, anello luminoso e supporto sono modelli 3D; attraverso lo schermo si vede il volto della protagonista
export function phoneRig() {
  const g = new Node(), PX = 0.000236;            // metri per pixel alla distanza di 0,35 m (fov 40°)
  const ink = mat('#141313', { rough: 0.4, spec: 0.3, shin: 50 });
  const W = 540 * PX, H = 960 * PX, T = 30 * PX;
  // cornice del telefono piena (niente trasparenze agli angoli) e tasto laterale
  g.add(mesh(roundedFrame(W + T * 2, H + T * 2, 70 * PX, T * 1.15, T), ink));
  g.add(mesh(rbox(T * 0.4, 110 * PX, T * 0.8, 0.3), ink).at(-W / 2 - T * 1.1, H * 0.25, 0));
  // ring light (Fig. 11): anello luminoso con un alone morbido e un fascio di luce che va verso il viso
  const R = 560 * PX, r0 = 400 * PX;
  const glow = document.createElement('canvas'); glow.width = glow.height = 512;
  { const c = glow.getContext('2d'), gr = c.createRadialGradient(256, 256, 0, 256, 256, 256);
    const k = r0 / (R * 1.35);
    gr.addColorStop(0, 'rgba(255,250,190,0)'); gr.addColorStop(k * 0.85, 'rgba(255,250,190,0)'); gr.addColorStop(k, 'rgba(255,248,170,.55)');
    gr.addColorStop((k + 1 / 1.35) / 2, 'rgba(255,252,215,1)'); gr.addColorStop(1 / 1.35, 'rgba(255,246,160,.6)'); gr.addColorStop(1, 'rgba(255,246,160,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 512, 512); glow._ver = 1; }
  const S = R * 1.35 * 2;
  g.add(mesh(new Geometry([-S / 2, -S / 2, 0, S / 2, -S / 2, 0, -S / 2, S / 2, 0, S / 2, S / 2, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 0, 1, 0, 0, 1, 1, 1], [0, 1, 2, 2, 1, 3]),
    mat('#ffffff', { map: glow, unlit: true, double: true, opacity: 0.999 }), false).at(0, 0, -0.004));
  // fascio: cono di luce dall'anello verso il viso (si allarga e sfuma)
  const beam = document.createElement('canvas'); beam.width = 8; beam.height = 256;
  { const c = beam.getContext('2d'), gr = c.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,248,180,0)'); gr.addColorStop(0.25, 'rgba(255,248,180,.10)'); gr.addColorStop(1, 'rgba(255,250,200,.30)'); c.fillStyle = gr; c.fillRect(0, 0, 8, 256); beam._ver = 1; }
  const cone = mesh(lathe([[R * 2.6, -0.62], [R * 0.95, -0.004]], 48), mat('#ffffff', { map: beam, unlit: true, double: true, opacity: 0.999 }), false);
  cone.rotation = [Math.PI / 2, 0, 0]; g.add(cone);
  // supporto nero ad arco (come nell'illustrazione)
  g.add(mesh(torus(640 * PX, 13 * PX, 96, 8, Math.PI * 1.75), ink).at(0, 0, -0.006).rot(Math.PI / 2, Math.PI * 1.375, 0));
  for (const sx of [-1, 1]) g.add(mesh(rbox(80 * PX, 22 * PX, 10 * PX, 0.3), ink).at(sx * 600 * PX, 120 * PX, -0.006));
  return g;
}
export function phoneScreen(room, ticks, label) {
  return new Promise((done) => {
    const rig = phoneRig(), holder = new Node(); holder.matrix = new Float32Array(16); holder.add(rig);
    room.level.root.add(holder);
    let k = 0, out = false;
    const tick = (dt) => {
      k = Math.min(1, k + dt * (out ? -3 : 3)); if (out && k <= 0) { k = 0; }
      const cam = room.camera, d = 0.35 + (1 - k) * 0.12;
      holder.matrix = facingMatrix(cam, screenPoint(cam, 960, 550, d), 0, 1);
      holder.visible = k > 0.02;
    };
    ticks.add(tick); tick(0);
    const n = el(`<div class="phone-screen"><button class="rec-btn pop">${label}</button></div>`);
    ui().appendChild(n);
    n.querySelector('.rec-btn').addEventListener('click', async (e) => {
      e.currentTarget.classList.add('pressed');
      await wait(450);
      out = true; n.classList.add('out'); await wait(450);
      ticks.delete(tick); room.level.root.remove(holder); n.remove(); done();
    }, { once: true });
  });
}
function startRec() {
  const r = el('<div class="rec"><i></i>REC <span>00:00</span></div>');
  stageEl().appendChild(r);
  const t0 = performance.now();
  const id = setInterval(() => { const s = Math.floor((performance.now() - t0) / 1000); r.querySelector('span').textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }, 500);
  return { stop() { clearInterval(id); r.remove(); } };
}

// ---------------- Fig. 6: scelta dei prodotti (modelli 3D, con ordine) ----------------
function chooseProducts() {
  return new Promise((done) => {
    const s = el(`<div class="screen sel-screen">
      <h1 class="title as-prompt">Scegli i prodotti che vuoi utilizzare nella tua routine!</h1>
      <div class="sel-how"><span>Un tocco: scopri il prodotto</span><span>Due tocchi: selezionalo</span></div>
      <div class="sel-grid">${GRID.map(id => `<div class="pcard" data-id="${id}"></div>`).join('')}</div>
      <button class="btn ghost">CONFERMA</button></div>`);
    ui().appendChild(s);
    const st = new Stage3D(s, { className: 'stage3d' });
    const top = el('<div class="sel-top"></div>'); s.appendChild(top);   // numeri e diciture sopra ai modelli 3D
    const sr = stageEl().getBoundingClientRect(), sc = sr.width / STAGE_W;
    const items = {};
    s.querySelectorAll('.pcard').forEach((c) => {
      const id = c.dataset.id, r = c.getBoundingClientRect();
      const x = (r.left - sr.left) / sc, y = (r.top - sr.top) / sc, w = r.width / sc, h = r.height / sc;
      const P3 = PRODUCT_3D[id], hgt = PRODUCT_TOP[P3.kind], target = P3.kind === 'jar' ? 1.15 : P3.kind === 'bottle' ? 1.9 : 2.2;   // flaconi un po' più bassi: l'esfoliante restava fuori dal riquadro
      const node = productModel(P3, target / hgt), p = st.at(x + w / 2, y + h * 0.93);
      node.position = p; st.root.add(node);
      const badge = el(`<b class="num" style="left:${x + w - 40}px;top:${y - 16}px"></b>`);
      const info = el(`<div class="pinfo" style="left:${x + w / 2}px;top:${y + h - 70}px"><b>${PRODUCTS[id].name.toUpperCase()}</b><span>${PRODUCTS[id].info}</span></div>`);
      top.appendChild(badge); top.appendChild(info);
      items[id] = { node, badge, info, card: c, ph: Math.random() * 6, bump: 0 };
    });
    st.ticks.add((dt) => {   // i prodotti ruotano piano; quello appena scelto fa un piccolo salto
      for (const it of Object.values(items)) {
        it.ph += dt; it.bump = Math.max(0, it.bump - dt * 3);
        if (!it.s0) it.s0 = it.node.scale[0];
        const b = 1 + Math.sin(it.bump * Math.PI) * 0.12;
        it.node.rotation = [0.08, Math.sin(it.ph * 0.9) * 0.45, 0];
        it.node.scale = [it.s0 * b, it.s0 * b, it.s0 * b];
      }
    });
    const seq = [], btn = s.querySelector('.btn');
    const refresh = () => {
      for (const [id, it] of Object.entries(items)) { const i = seq.indexOf(id); it.card.classList.toggle('sel', i >= 0); it.badge.classList.toggle('on', i >= 0); it.badge.textContent = i >= 0 ? i + 1 : ''; }
      if (seq.length && btn.classList.contains('ghost')) btn.classList.add('pop');
      btn.classList.toggle('ghost', !seq.length);
    };
    // un tocco: compare la dicitura del prodotto (come nel PDF); due tocchi: si seleziona
    const showInfo = (id) => { for (const [k, it] of Object.entries(items)) it.info.classList.toggle('on', k === id); };
    s.querySelectorAll('.pcard').forEach(c => {
      let last = 0, toggledAt = 0;
      const toggle = () => {
        const id = c.dataset.id, now = performance.now();
        if (now - toggledAt < 600) return; toggledAt = now;
        const i = seq.indexOf(id); if (i >= 0) seq.splice(i, 1); else seq.push(id);
        items[id].bump = 1; refresh();
      };
      c.addEventListener('pointerup', () => {
        const now = performance.now();
        showInfo(c.dataset.id);
        if (now - last < 380) { last = 0; toggle(); } else last = now;
      });
      c.addEventListener('dblclick', toggle);
    });
    btn.onclick = () => { if (!seq.length) return; st.dispose(); s.remove(); done(seq.slice()); };
    refresh();
  });
}

// ---------------- Fig. 7–9: applicazione dei prodotti ----------------
async function routine(room, fx, seq, ticks) {
  const layer = el(`<div class="face-layer">
    <div class="steps">${seq.map((id, i) => `<div class="st" data-id="${id}"><b>${i + 1}</b>${PRODUCTS[id].name}</div>`).join('')}</div>
    <div class="instr"></div>
  </div>`);
  ui().appendChild(layer);
  const instr = layer.querySelector('.instr');
  const say = (t) => { instr.textContent = t; instr.classList.remove('pop'); void instr.offsetWidth; instr.classList.add('pop'); };
  for (let i = 0; i < seq.length; i++) {
    const id = seq[i], P = PRODUCTS[id];
    layer.querySelectorAll('.st').forEach((n, k) => { n.classList.toggle('on', k === i); n.classList.toggle('ok', k < i); });
    // con la frangia (trecce, caschetto) la fronte è coperta dai capelli: si lavora sulle zone visibili
    const fringe = ['hf2', 'hf5'].includes(state.avatar.hairStyle);
    fx.setZones(P.zones.filter(z => !(fringe && z === 'fronte')));
    if (P.fx === 'melt') {
      say(`Trascina ${artOf(id)} sulle zone tratteggiate`);
      await dragProduct(room, fx, layer, ticks, id, (x, y) => { const z = fx.zoneAt(x, y); if (z) { if (!z.done) sfx('crema'); z.done = true; fx.melt(z.id, P); } return fx.zones.every(z => z.done); });
      await wait(1300);
    } else {
      const scrub = P.fx === 'scrub';
      say(`Trascina ${artOf(id)} sulle zone tratteggiate`);
      await dragProduct(room, fx, layer, ticks, id, (x, y) => { const z = fx.zoneAt(x, y); if (z && !z.hit) { z.hit = true; sfx('crema'); fx.dollop(fx.zoneModel(z.id).x, fx.zoneModel(z.id).y, scrub); } return fx.zones.every(z => z.hit); });
      say('Strofina con movimenti circolari sulle zone tratteggiate');
      await rubFace(room, fx, layer, scrub);
      say('Muovi il doccino a destra e a sinistra per risciacquare');
      await rinseFace(room, fx, layer, ticks);
      say('Il panno asciuga il viso…'); sfx('panno', 0.45);
      await towel(room, fx, ticks);
    }
    fx.setZones([]);
  }
  layer.querySelectorAll('.st').forEach(n => { n.classList.remove('on'); n.classList.add('ok'); });
  say(seq.length === 1 ? 'Skincare completata!' : 'Routine completata!'); sfx('pelle');
  await wait(1100);
  layer.remove();
}
const ART = { esfoliante: "l'esfoliante", detergente: 'il detergente', crema: 'la crema idratante', spf: 'la protezione SPF', tonico: 'il tonico', contorno: 'il contorno occhi', olio: "l'olio viso", scrub: 'lo scrub viso' };
const artOf = (id) => ART[id];

// il prodotto 3D: appoggiato in basso a destra finché non lo si prende, poi la sua punta (l'erogatore) segue il dito
function dragProduct(room, fx, layer, ticks, id, onFace) {
  return new Promise((done) => {
    const P3 = PRODUCT_3D[id], holder = new Node(); holder.matrix = new Float32Array(16);
    const inner = productModel(P3, 1);
    if (P3.kind === 'tube') inner.rot(0, 0, Math.PI); else inner.at(0, -PRODUCT_TOP[P3.kind], 0);
    holder.add(inner); room.level.root.add(holder);
    const REST = { x: 1560, y: 600 }, S = 0.42, DIST = 0.6;
    const hit = el(`<div class="tray"><div class="hit"></div><p>Trascinami!</p></div>`);
    layer.appendChild(hit);
    let drag = null, finished = false, t = 0, ptr = { ...REST }, cur = { ...REST }, tilt = 0, gone = 0;
    const tick = (dt) => {
      t += dt; const cam = room.camera;
      const goal = drag ? ptr : REST, k = drag ? 1 : Math.min(1, dt * 8);
      cur.x += (goal.x - cur.x) * k; cur.y += (goal.y - cur.y) * k;
      tilt += ((drag ? 0.62 : 0) - tilt) * Math.min(1, dt * 10);
      if (finished) gone = Math.min(1, gone + dt * 4);
      const bob = drag ? 0 : Math.sin(t * 2.2) * 8;
      holder.matrix = facingMatrix(cam, screenPoint(cam, cur.x, cur.y + bob, DIST), tilt, S * (1 - gone), drag ? 0 : Math.sin(t * 0.9) * 0.4);
    };
    ticks.add(tick); tick(0);
    const move = (e) => {
      if (!drag || e.pointerId !== drag) return;
      ptr = stagePt(e);
      const f = fx.screenHit(ptr.x, ptr.y) || fx.fromScreen(ptr.x, ptr.y, room.camera);
      if (f && !finished && onFace(f.x, f.y)) { finished = true; end(e); }
    };
    const end = (e) => {
      if (drag === null || e.pointerId !== drag) return;
      drag = null; hit.classList.remove('drag');
      removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
      if (finished) { hit.remove(); setTimeout(() => { ticks.delete(tick); room.level.root.remove(holder); done(); }, 300); }
    };
    hit.querySelector('.hit').addEventListener('pointerdown', (e) => {
      e.preventDefault(); drag = e.pointerId; ptr = stagePt(e); cur = { ...ptr }; hit.classList.add('drag'); sfx('tappo');
      addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
    });
  });
}

// strofinamento con il dito: la schiuma cresce dove si strofina
function rubFace(room, fx, layer, scrub) {
  return new Promise((done) => {
    const pad = el('<div class="rubpad"><div class="finger"></div><div class="meter"><i></i></div></div>');
    layer.appendChild(pad);
    const finger = pad.querySelector('.finger'), bar = pad.querySelector('.meter i');
    let last = null, id = null;
    const prog = () => fx.zones.reduce((a, z) => a + z.prog, 0) / fx.zones.length;
    pad.addEventListener('pointerdown', (e) => { id = e.pointerId; last = stagePt(e); pad.setPointerCapture(id); finger.classList.add('on'); rubStart(scrub ? 'scrub' : 'schiuma'); rubMove(last.x, last.y); });
    pad.addEventListener('pointermove', (e) => {
      const p = stagePt(e);
      finger.style.left = p.x + 'px'; finger.style.top = p.y + 'px';
      if (e.pointerId !== id || !last) return;
      const d = Math.hypot(p.x - last.x, p.y - last.y); last = p; rubMove(p.x, p.y);
      if (d < 0.5) return;
      const f = fx.fromScreen(p.x, p.y, room.camera);
      if (f) fx.rub(f.x, f.y, d, scrub);
      bar.style.width = Math.round(prog() * 100) + '%';
      if (prog() >= 0.9 || fx.zones.every(z => z.done)) { fx.zones.forEach(z => { z.done = true; z.prog = 1; }); bar.style.width = '100%'; pad.remove(); rubEnd(); done(); }
    });
    const up = (e) => { if (e.pointerId === id) { id = null; last = null; finger.classList.remove('on'); rubEnd(); } };
    pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
  });
}

// risciacquo interattivo con il doccino 3D (Fig. 9): getto d'acqua, goccioline che rimbalzano
function showerModel() {
  const g = new Node(), metal = mat('#9b9896', { rough: 0.3, spec: 0.5, shin: 70 }), dark = mat('#7f7c7a', { rough: 0.35, spec: 0.4, shin: 60 });
  g.add(mesh(cylinder(0.012, 0.012, 0.5, 12), metal).at(0, 0.03, 0));
  g.add(mesh(cylinder(0.035, 0.085, 0.05, 32), metal).at(0, -0.01, 0));
  g.add(mesh(cylinder(0.088, 0.088, 0.012, 32), dark).at(0, -0.018, 0));
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, r = i ? 0.05 : 0; g.add(mesh(cylinder(0.004, 0.004, 0.004, 8), mat('#cfd8dc')).at(Math.cos(a) * r, -0.022, Math.sin(a) * r)); }
  const water = mat('#8fcbe6', { opacity: 0.75, unlit: true }), drops = [];
  for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) {
    const n = mesh(cylinder(0.0022, 0.0022, 0.045, 6), water, false); g.add(n);
    drops.push({ n, x: -0.06 + i * 0.015, z: ((i * 7) % 3 - 1) * 0.02, ph: j / 6 + (i % 3) * 0.05 });
  }
  g.drops = drops; return g;
}
function rinseFace(room, fx, layer, ticks) {
  return new Promise((done) => {
    const cam = room.camera, c = fx.toScreen(0, fx.eye.y, cam);
    const holder = new Node(); holder.matrix = new Float32Array(16);
    const sh = showerModel(); holder.add(sh); room.level.root.add(holder);
    const sprays = [], wet = mat('#bfe4f2', { opacity: 0.85, unlit: true });
    for (let i = 0; i < 26; i++) { const n = mesh(sphere(8, 6), wet, false); n.visible = false; room.level.root.add(n); sprays.push({ n, life: 0, p: [0, 0, 0], v: [0, 0, 0] }); }
    fx.startRinse(); shower(true);
    let x = c.x, vx = 0, id = null, lx = 0, lastCheck = 0, run = alive, fall = 0, enter = 0, leaving = false;
    const onDown = (e) => { id = e.pointerId; lx = stagePt(e).x; };
    const onMove = (e) => { if (e.pointerId !== id) return; const p = stagePt(e); vx = p.x - lx; x = Math.max(c.x - 300, Math.min(c.x + 300, x + vx)); lx = p.x; };
    const onUp = (e) => { if (e.pointerId === id) id = null; };
    addEventListener('pointerdown', onDown); addEventListener('pointermove', onMove); addEventListener('pointerup', onUp);
    const tick = (dt) => {
      if (!run.on) { cleanup(); return; }
      enter = Math.min(1, enter + dt * (leaving ? -2.5 : 2.5));
      fall = (fall + dt * 2.6) % 1;
      const L = 0.42;
      for (const d of sh.drops) { const q = (fall + d.ph) % 1; d.n.position = [d.x, -0.03 - q * L, d.z]; d.n.visible = enter > 0.6; }
      const tilt = Math.max(-0.2, Math.min(0.2, -vx * 0.01)); vx *= 0.85;
      const top = screenPoint(cam, x, c.y - 300 - (1 - enter) * 260, 0.82);
      holder.matrix = facingMatrix(cam, top, tilt, 1, 0);
      const { r, u } = camBasis(cam);
      for (const p of sprays) {
        if (p.life > 0) { p.life -= dt; p.v[0] -= u[0] * dt * 1.6; p.v[1] -= u[1] * dt * 1.6; p.v[2] -= u[2] * dt * 1.6; p.p = p.p.map((v, i) => v + p.v[i] * dt); p.n.position = p.p; p.n.scale = [0.004 * Math.max(0.2, p.life / 0.6), 0.005 * Math.max(0.2, p.life / 0.6), 0.004]; p.n.visible = true; }
        else p.n.visible = false;
      }
      if (enter > 0.6 && !leaving) {
        const f = fx.fromScreen(x, c.y + 40, cam) || fx.fromScreen(x, c.y + 140, cam);
        if (f) {
          fx.rinse(f.x, 0.016);
          const p = sprays.find(q => q.life <= 0);
          if (p && Math.random() < 0.7) {   // goccioline che rimbalzano via dai contorni del viso
            const side = Math.random() < 0.5 ? -1 : 1;
            p.p = screenPoint(cam, x + side * (30 + Math.random() * 60), c.y + Math.random() * 260, 0.97);
            p.v = [0, 1, 2].map(i => r[i] * side * (0.25 + Math.random() * 0.35) + u[i] * (0.25 + Math.random() * 0.3));
            p.life = 0.6;
          }
        }
        const now = performance.now();
        if (now - lastCheck > 300) { lastCheck = now; if (fx.foamLeft() < 0.05) { leaving = true; setTimeout(cleanup, 450); } }
      }
    };
    ticks.add(tick);
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return; cleaned = true; shower(false);
      removeEventListener('pointerdown', onDown); removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp);
      ticks.delete(tick); room.level.root.remove(holder); sprays.forEach(p => room.level.root.remove(p.n));
      if (run.on) done();
    };
  });
}
// il panno 3D passa davanti al viso e lo asciuga
function towel(room, fx, ticks) {
  return new Promise((resolve) => {
    const holder = new Node(); holder.matrix = new Float32Array(16);
    const g = new Node(); holder.add(g);
    g.add(mesh(rbox(0.34, 0.24, 0.025, 0.35), mat('#f2b8c3', { rough: 0.95 })));
    for (const y of [-0.08, 0.085]) g.add(mesh(rbox(0.342, 0.018, 0.027, 0.3), mat('#f7d4da', { rough: 0.95 })).at(0, y, 0));
    room.level.root.add(holder);
    const c = fx.toScreen(0, fx.eye.y - 0.03, room.camera);
    let t = 0, last = 0;
    const tick = (dt) => {
      t += dt / 1.4; const k = Math.min(1, t), e = k * k * (3 - 2 * k);
      const sx = 2250 - e * 2900;
      holder.matrix = facingMatrix(room.camera, screenPoint(room.camera, sx, c.y + Math.sin(e * 6.283) * 30, 0.7), -0.12 + e * 0.24, 1, 0.15);
      if (t - last > 0.07) { last = t; fx.clearFoam(0.2); }
      if (k >= 1) { fx.clearFoam(1); ticks.delete(tick); room.level.root.remove(holder); resolve(); }
    };
    ticks.add(tick);
  });
}

// ---------------- Fig. 10: risultato e reazione ----------------
// cuoricini 3D intorno al volto (al posto delle stelline, richiesta dell'utente)
function starModel(col) {
  const g = new Node();
  g.add(mesh(heartGeo(0.3), mat(col, { rough: 0.4, spec: 0.3, shin: 40, double: true }), false).sc(0.018, 0.018, 0.018));
  return g;
}
async function reaction(room, fx, outcome, ticks) {
  room.faceShot({ dist: 1.0, fov: 34 });
  fx.setOutcome(outcome);
  const label = el(`<div class="skin-label">${OUTCOME_LABEL[outcome]}</div>`);
  ui().appendChild(label);
  await wait(1200);
  label.classList.add('pop');
  const av = room.avatar;
  const stars = [];
  let tick = null;
  if (outcome === 'equilibrata') {   // espressione felice e stelline 3D intorno al volto
    for (let i = 0; i < 12; i++) { const h = new Node(); h.matrix = new Float32Array(16); h.add(starModel(['#ef85a0', '#e8506b', '#f6b8c6'][i % 3])); room.level.root.add(h); stars.push({ h, a: i / 12 * 6.283, r: 330 + (i % 3) * 50, ph: i * 0.7 }); }
    let t = 0;
    tick = (dt) => { t += dt; for (const s of stars) { const k = 0.6 + 0.5 * Math.max(0, Math.sin(t * 4 + s.ph)); s.h.matrix = facingMatrix(room.camera, screenPoint(room.camera, 960 + Math.cos(s.a + t * 0.2) * s.r * 0.8, 520 + Math.sin(s.a + t * 0.2) * s.r * 0.85, 0.9), t + s.ph, k); } };
    ticks.add(tick);
    av.headAnim = null;   // testa ferma durante l'animazione dei cuori
  } else if (outcome === 'detersione') {   // pelle idratata ma non detersa: espressione perplessa, testa leggermente inclinata
    av.headAnim = (t) => [0.03, Math.sin(t * 1.4) * 0.08, 0.1];
  } else {                          // espressione triste: inclina la testa e la oscilla a destra e a sinistra
    av.headAnim = (t) => [0.08, Math.sin(t * 2.4) * 0.22, 0.15];
  }
  await wait(3600);
  av.headAnim = null;
  if (tick) ticks.delete(tick);
  stars.forEach(s => room.level.root.remove(s.h));
  label.remove();
}

// ---------------- Fig. 12: like ricevuti + approvazione online ----------------
async function likesScreen(room, likes, approval, pts) {
  room.endShot();
  room.place([0.1, 0, 0.8], Math.PI); room.player.yaw = 0.15; room.player.pitch = 0.18; room.player.snapCamera();
  room.avatar.root.visible = false;
  glEl().classList.add('blur');
  const n = el(`<div class="likes">
    <div class="phone-card pop"><p class="t1">POST PUBBLICATO!</p><p class="t2">La tua routine è online</p>
      <div class="heart"><svg viewBox="0 0 120 110" width="200" height="184"><path d="M60 104C24 78 4 58 4 34 4 16 18 4 34 4c11 0 20 6 26 15C66 10 75 4 86 4c16 0 30 12 30 30 0 24-20 44-56 70z" fill="#ef6f96"/></svg><span>0</span></div>
      <p class="t3">Mi piace ricevuti</p></div></div>`);
  ui().appendChild(n);
  const num = n.querySelector('.heart span');
  for (let i = 0; i < 9; i++) setTimeout(() => { const h = el('<i class="fheart">❤</i>'); h.style.left = (560 + Math.random() * 800) + 'px'; h.style.top = (300 + Math.random() * 500) + 'px'; h.style.animationDelay = (Math.random() * 0.4) + 's'; n.appendChild(h); }, 300 + i * 260);
  await wait(500);
  const t0 = performance.now(), dur = 1400;
  await new Promise((res) => { const step = (now) => { const k = Math.min(1, (now - t0) / dur); num.textContent = Math.round(likes * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
  await wait(400);
  await postComments(n, 'skincare', approval >= 3 ? 'alta' : approval === 2 ? 'media' : 'bassa');
  changeVar('approvazione', pts ?? approval);   // la barra "approvazione online" si riempie (punti 0–100)
  await wait(2600);
}
