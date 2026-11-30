// SCENA 0 – Scegli il tuo mondo + creazione del personaggio + entrata di Giulia.
import { state, save, g, fill } from '../state.js';
import { el, wait, fadeToWhite, CHEVRON_L, CHEVRON_R } from '../stage.js';
import { setView } from '../engine.js';
import { EditorView } from '../views.js';
import { SKIN, EYES, skinGradient, eyeGradient, Avatar3D, releasePresets } from '../avatar3d.js';
import { Stage3D } from '../overlay3d.js';
import { GiuliaTalk } from '../dialogue.js';
import { PRESETS, PRESET_IDS } from '../presets.js';
import { setPreTrend } from './intro.js';
import { showDays } from './days.js';

const ui = () => document.getElementById('ui');
function mount(node) { const u = ui(); u.innerHTML = ''; u.appendChild(node); return node; }

// ---------------- Moodboard ----------------
const MOODS = [
  [{ id: 'messy', name: 'Messy girl' }, { id: 'y2k', name: 'Y2K' }, { id: 'soft', name: 'Soft boy' }],
  [{ id: 'gym', name: 'Gym bro' }, { id: 'clean', name: 'Clean girl', open: true }, { id: 'trad', name: 'Trad wife' }],
  [{ id: 'gorp', name: 'Gorpcore' }],
];

function chooseWorld() {
  return new Promise((done) => {
    const s = mount(el(`<div class="screen mood">
      <h1 class="title">Quale di questi mondi ti appartiene? Esplora le<br>moodboard e scegli quella che senti più tua.</h1>
      <div class="mood-strip">
        <button class="arrow l" aria-label="Indietro">${CHEVRON_L}</button>
        <div class="mood-viewport"><div class="mood-track"></div></div>
        <button class="arrow r" aria-label="Avanti">${CHEVRON_R}</button>
      </div>
      <div class="dots"></div>
      <button class="btn ghost">CONTINUA</button>
    </div>`));
    const track = s.querySelector('.mood-track'), dots = s.querySelector('.dots'), btn = s.querySelector('.btn');
    MOODS.forEach((page) => {
      const p = el('<div class="mood-page"></div>');
      page.forEach((m) => {
        const bg = `background-image:url(assets/mb_${m.id}.jpg)`;
        const c = el(`<div class="mood-card" data-id="${m.id}"><p class="lbl">${m.name}</p>
          <div class="img" style="${bg}">${m.open ? '' : '<div class="lock"><span>Presto disponibile</span></div>'}</div></div>`);
        c.addEventListener('click', () => {
          if (!m.open) { c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); toast(s, `${m.name}: presto disponibile`); return; }
          s.querySelectorAll('.mood-card').forEach(x => x.classList.remove('sel'));
          c.classList.add('sel'); state.world = m.id;   // resta viola: il rosa arriva dopo CONTINUA, con la transizione
          btn.classList.remove('ghost'); btn.classList.add('pop');
        });
        p.appendChild(c);
      });
      track.appendChild(p);
      dots.appendChild(el('<i></i>'));
    });
    let page = 0;
    const go = (n) => {
      page = Math.max(0, Math.min(MOODS.length - 1, n));
      track.style.transform = `translateX(${-page * 100}%)`;
      s.querySelector('.arrow.l').classList.toggle('off', page === 0);
      s.querySelector('.arrow.r').classList.toggle('off', page === MOODS.length - 1);
      [...dots.children].forEach((d, i) => d.classList.toggle('on', i === page));
    };
    s.querySelector('.arrow.l').onclick = () => go(page - 1);
    s.querySelector('.arrow.r').onclick = () => go(page + 1);
    // scorrimento anche con il dito
    let sx = null;
    track.addEventListener('pointerdown', e => { sx = e.clientX; });
    track.addEventListener('pointerup', e => { if (sx === null) return; const d = e.clientX - sx; if (Math.abs(d) > 40) go(page + (d < 0 ? 1 : -1)); sx = null; });
    go(0);
    btn.onclick = () => done();
  });
}
function toast(s, text) {
  s.querySelector('.toast')?.remove();
  const t = el(`<div class="toast">${text}</div>`); s.appendChild(t);
  setTimeout(() => t.remove(), 1800);
}

// ---------------- Domande ----------------
function askName() {
  return new Promise((done) => {
    const s = mount(el(`<div class="screen form">
      <h1 class="title intro">Prima di entrare nel mondo clean<br>girl, creiamo il tuo personaggio!</h1>
      <p class="q">Come ti chiami?</p>
      <input class="field" maxlength="16" placeholder="Inserisci il tuo nome" autocomplete="off" enterkeyhint="done">
      <button class="btn ghost">CONTINUA</button></div>`));
    const inp = s.querySelector('input'), btn = s.querySelector('.btn');
    inp.value = state.name || '';
    const check = () => btn.classList.toggle('ghost', !inp.value.trim());
    inp.addEventListener('input', check); check();
    const ok = () => { if (!inp.value.trim()) return; state.name = inp.value.trim(); inp.blur(); done(); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
    btn.onclick = ok;
  });
}

function askGender() {
  return new Promise((done) => {
    const opts = [['F', 'Femmina'], ['M', 'Maschio'], ['NB', 'Non binario'], ['NS', 'Preferisco non specificare']];
    const s = mount(el(`<div class="screen form"><p class="q">Come ti identifichi?</p>
      <div class="opts">${opts.map(([k, v]) => `<button class="opt" data-k="${k}">${v}</button>`).join('')}</div>
      <button class="btn ghost">CONTINUA</button></div>`));
    const btn = s.querySelector('.btn');
    s.querySelectorAll('.opt').forEach(o => o.onclick = () => {
      s.querySelectorAll('.opt').forEach(x => x.classList.remove('sel'));
      o.classList.add('sel'); state.gender = o.dataset.k; btn.classList.remove('ghost');
    });
    btn.onclick = () => state.gender && done();
  });
}

function askAge() {
  return new Promise((done) => {
    const s = mount(el(`<div class="screen form"><p class="q">Quanti anni hai?</p>
      <input class="field" type="number" inputmode="numeric" min="1" max="120" placeholder="Inserisci la tua età" enterkeyhint="done" style="width:520px">
      <button class="btn ghost">CONTINUA</button></div>`));
    const inp = s.querySelector('input'), btn = s.querySelector('.btn');
    const valid = () => { const n = parseInt(inp.value, 10); return n >= 1 && n <= 120; };
    inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 3); btn.classList.toggle('ghost', !valid()); if (valid()) btn.classList.add('pop'); });
    const ok = () => { if (!valid()) return; state.age = parseInt(inp.value, 10); inp.blur(); done(); };
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
    btn.onclick = ok;
  });
}

// ---------------- Scelta tra i 6 avatar già impostati ----------------
function choosePreset() {
  return new Promise((done) => {
    const s = mount(el(`<div class="screen white choose six"><h1 class="title">Scegli il tuo personaggio!</h1>
      <div class="bases">${PRESET_IDS.map(id => `<div class="base" data-k="${id}"></div>`).join('')}</div>
      <p class="load-hint">Caricamento dei personaggi…</p></div>`));
    // i personaggi sono modelli 3D a figura intera dentro le card
    const st = new Stage3D(s, { className: 'stage3d bases3d', fov: 12 });
    const avs = {};
    const sr = document.getElementById('stage').getBoundingClientRect(), sc = sr.width / 1920;
    let clip = '';
    s.querySelectorAll('.base').forEach(b => {
      const r = b.getBoundingClientRect(), x = (r.left - sr.left) / sc, y = (r.top - sr.top) / sc, w = r.width / sc, h = r.height / sc, R = 50;
      clip += `M${x + R} ${y}H${x + w - R}A${R} ${R} 0 0 1 ${x + w} ${y + R}V${y + h - R}A${R} ${R} 0 0 1 ${x + w - R} ${y + h}H${x + R}A${R} ${R} 0 0 1 ${x} ${y + h - R}V${y + R}A${R} ${R} 0 0 1 ${x + R} ${y}Z`;
      const id = b.dataset.k, P = PRESETS[id], a = new Avatar3D(presetConfig(id), { faceRes: 256 });
      const K = (h * 0.86 / 100) / P.height, c = st.at(x + w / 2, y + h * 0.95);
      a.root.position = [c[0], c[1], 0]; a.root.scale = [K, K, K]; a.root.visible = false;
      a.ready.then(() => { a.root.visible = true; });
      st.root.add(a.root); avs[id] = a;
    });
    Promise.all(Object.values(avs).map(a => a.ready)).then(() => s.querySelector('.load-hint')?.remove());
    st.canvas.style.clipPath = `path('${clip}')`;
    let t = 0;
    st.ticks.add((dt) => { t += dt; for (const a of Object.values(avs)) { a.walk = 0; a.update(dt); } });
    let chosen = null;
    s.querySelectorAll('.base').forEach(b => b.onclick = async () => {
      if (chosen) return;
      chosen = b.dataset.k; b.classList.add('sel');
      const P = PRESETS[chosen];
      state.base = P.base;
      state.avatar = state.avatar?.preset === chosen ? state.avatar : presetConfig(chosen);
      await wait(600); st.dispose(); releasePresets(chosen); done();
    });
  });
}
function presetConfig(id) { return { preset: id, base: PRESETS[id].base, skin: null, skinShade: 0.5, eyes: null, eyesShade: 0.5, bag: null, glasses: null }; }

// ---------------- Colore della pelle (gli occhi restano quelli originali del personaggio) ----------------
function avatarEditor() {
  return new Promise((done) => {
    const cfg = { ...state.avatar, eyes: null };
    const view = new EditorView(cfg);
    setView(view);
    const s = mount(el(`<div class="screen editor">
      <div class="ed-panel"><div class="tabs">
        <div class="tab on" data-t="pelle">Pelle</div></div>
        <div class="ed-body"></div></div>
      <button class="btn small done pop">FATTO</button>
      <div class="rot-hint">Trascina per ruotare</div>
    </div>`));
    const body = s.querySelector('.ed-body'), doneBtn = s.querySelector('.done');
    let tab = 'pelle';
    const apply = () => view.setConfig(cfg);
    const orig = { pelle: PRESETS[cfg.preset].skinRef, occhi: '#1d1b1b' };
    // il primo cerchio è il colore originale del personaggio
    const swatches = (list, key) => `<div class="sw-grid"><div class="sw orig ${cfg[key] == null ? 'sel' : ''}" data-i="-1" style="background:${orig[tab]}" title="Originale"></div>${list.map((c, i) => `<div class="sw ${cfg[key] === i ? 'sel' : ''}" data-i="${i}" style="background:${c}"></div>`).join('')}</div>`;
    const slider = (grad, val) => `<div class="slider" style="background:linear-gradient(90deg,${grad.join(',')})"><div class="knob" style="left:${val * 100}%;background:${grad[1]}"></div></div>`;
    const render = () => {
      s.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t.dataset.t === tab));
      view.setFocus('face');
      if (tab === 'pelle') { body.innerHTML = swatches(SKIN, 'skin') + (cfg.skin != null ? slider(skinGradient(cfg.skin), cfg.skinShade) : ''); bindSw('skin', 'skinShade'); }
      else { body.innerHTML = swatches(EYES, 'eyes') + (cfg.eyes != null ? slider(eyeGradient(cfg.eyes), cfg.eyesShade) : ''); bindSw('eyes', 'eyesShade'); }
      body.insertAdjacentHTML('beforeend', '<p class="ed-hint" style="margin-top:34px">Il primo colore è quello originale del personaggio</p>');
    };
    const bindSw = (key, shadeKey) => {
      body.querySelectorAll('.sw').forEach(sw => sw.onclick = () => { const i = +sw.dataset.i; cfg[key] = i < 0 ? null : i; apply(); render(); });
      const sl = body.querySelector('.slider'); if (!sl) return;
      const knob = sl.querySelector('.knob');
      const setV = (e) => {
        const r = sl.getBoundingClientRect();
        cfg[shadeKey] = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        knob.style.left = cfg[shadeKey] * 100 + '%'; apply();
      };
      sl.addEventListener('pointerdown', (e) => { sl.setPointerCapture(e.pointerId); setV(e); });
      sl.addEventListener('pointermove', (e) => { if (sl.hasPointerCapture(e.pointerId)) setV(e); });
    };
    s.querySelectorAll('.tab').forEach(t => t.onclick = () => { tab = t.dataset.t; body.scrollTop = 0; render(); });
    doneBtn.onclick = () => { state.avatar = { ...cfg }; save(); done(); };
    render();
  });
}

// ---------------- Sfida + Giulia ----------------
function challenge() {
  return new Promise((done) => {
    const text = g('Tutto pronto! Scopri quanto sei disposta a cambiare per diventare una Clean Girl.',
      'Tutto pronto! Scopri quanto sei disposto a cambiare per diventare una Clean Girl.',
      'Tutto pronto! Scopri fin dove arriveresti per diventare una Clean Girl.');
    const s = mount(el(`<div class="screen pink challenge"><h1 class="title">${text}</h1>
      <button class="btn white">ACCETTO LA SFIDA</button></div>`));
    s.querySelector('.btn').onclick = () => done();
  });
}

// esegue fn a schermo bianco e attende la sua conclusione
function trans(fn) { let p; return fadeToWhite(() => { p = fn(); }).then(() => p); }

export async function runScene0({ enterRoom, roomBackdrop }) {
  state.checkpoint = 'start';
  await chooseWorld();
  await trans(() => { setPreTrend(false); return askName(); });   // ingresso nel mondo Clean Girl: da qui il rosa
  await askGender();
  await askAge();
  await choosePreset();
  await trans(avatarEditor);
  await trans(() => { setView(null); return challenge(); });
  // transizione a bianco → entra Giulia, con la stanza sfocata dietro
  let talk;
  await fadeToWhite(() => {
    roomBackdrop();
    ui().innerHTML = '';
    talk = new GiuliaTalk(ui());
  });
  await talk.enter();
  await talk.say(fill('Hey {nome}, sono Giulia, ho 22 anni e sono una Clean Girl: routine, ordine e tanto benessere.'), 1);
  await talk.say('Condivido sui social i miei rituali preferiti e tutto ciò che mi fa sentire al meglio.', 2);
  await talk.say('È ora di iniziare la tua prima giornata da Clean Girl!', 3, 'ANDIAMO!');   // INIZIA è già nella premessa
  // homepage «Le tue giornate» (dopo la presentazione di Giulia): GIOCA → prima giornata
  let home;
  await fadeToWhite(() => { talk.remove(); setView(null); home = showDays(); });
  await home;
  await fadeToWhite(() => { ui().innerHTML = ''; enterRoom(); });
}
