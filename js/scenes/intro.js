// INTRO: logo iniziale → caricamento (scarica davvero i modelli principali) → premessa con INIZIA.
// La premessa sostituisce la vecchia schermata iniziale: qui si sceglie anche CONTINUA PARTITA se c'è un salvataggio.
import { el, wait } from '../stage.js';

const ui = () => document.getElementById('ui');
function mount(node) { const u = ui(); u.innerHTML = ''; u.appendChild(node); return node; }

// i file più pesanti delle prime scene: scaricati durante il caricamento, poi il browser li ha già pronti
const PRELOAD = [
  'assets/models/giulia_rig.json', 'assets/models/giulia_tex.jpg',
  ...['p1', 'p2', 'p3', 'p4', 'p5', 'p6'].flatMap(p => [`assets/models/${p}_rig.json`, `assets/models/${p}_tex.jpg`, `assets/models/${p}_mask.png`, `assets/models/${p}_face.json`]),
  ...['messy', 'y2k', 'soft', 'gym', 'clean', 'trad', 'gorp'].map(m => `assets/mb_${m}.jpg`),
];
let preloaded = null;

// ---------- 1. logo ----------
async function logo() {
  const s = mount(el(`<div class="screen white intro-logo"><img class="tf-logo" src="assets/logo_the_feed.png" alt="The Feed"></div>`));
  const img = s.querySelector('img');
  await Promise.race([img.decode?.().catch(() => {}), wait(1500)]);
  s.classList.add('in');
  await wait(window.__fastIntro ? 300 : 2200);
  s.classList.add('out');
  await wait(600);
}

// ---------- 2. caricamento ----------
async function loading() {
  const s = mount(el(`<div class="screen white intro-load intro-logo">
    <img class="tf-logo small" src="assets/logo_the_feed.png" alt="The Feed">
    <div class="ld-bar"><i></i></div><p class="ld-txt">Caricamento… <b>0%</b></p></div>`));
  const bar = s.querySelector('.ld-bar i'), num = s.querySelector('.ld-txt b');
  const img = s.querySelector('img');
  await Promise.race([img.decode?.().catch(() => {}), wait(1500)]);
  s.classList.add('in');
  let shown = 0, target = 0;
  const t0 = performance.now(), MIN = window.__fastIntro ? 200 : 2800;
  const anim = setInterval(() => {
    // la barra non corre più del tempo minimo, così si vede riempirsi
    const cap = Math.min(1, (performance.now() - t0) / MIN);
    shown += (Math.min(target, cap) - shown) * 0.25;
    bar.style.width = (shown * 100).toFixed(1) + '%'; num.textContent = Math.round(shown * 100) + '%';
  }, 40);
  if (!preloaded) {
    let done = 0;
    preloaded = Promise.all(PRELOAD.map(u => fetch(u).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null).finally(() => { done++; target = done / PRELOAD.length; })));
  } else target = 1;
  await preloaded; target = 1;
  while (shown < 0.995) await wait(60);
  clearInterval(anim); bar.style.width = '100%'; num.textContent = '100%';
  await wait(450);
  s.classList.add('out'); await wait(500);
}

// ---------- 3. premessa (revisione 8: senza logo e senza la domanda finale, testo compatto) ----------
function premise(saved) {
  return new Promise((done) => {
    const s = mount(el(`<div class="screen white intro-premise">
      <h1 class="title">Ti diamo il benvenuto in The Feed.</h1>
      <div class="pm-text">
        <p>Ogni giorno siamo immersi in contenuti che influenzano il nostro modo di vedere il mondo e di vivere la quotidianità.</p>
        <p>I trend possono essere un'occasione per sperimentare, ispirarsi e scoprire nuovi modi di esprimersi.</p>
        <p>In questo gioco vivrai delle giornate all'interno di un trend, prendendo decisioni che influenzeranno il tuo percorso e il modo in cui vivrai le diverse situazioni. Ogni scelta contribuirà a costruire un'esperienza diversa, con conseguenze che si rifletteranno nel corso del gioco.</p>
      </div>
      <div class="row">${saved ? '<button class="btn white" data-a="cont">CONTINUA PARTITA</button>' : ''}<button class="btn" data-a="new">INIZIA</button></div>
      <p class="pm-care">Il gioco parla di cibo, corpo e social. Se senti che questi temi ti pesano, parlane con qualcuno di cui ti fidi. Puoi chiamare anche il numero verde gratuito e anonimo <b>SOS Disturbi Alimentari 800 180 969</b>.</p>
    </div>`));
    s.querySelectorAll('.btn').forEach(b => b.onclick = () => done(b.dataset.a));
  });
}

// prima apertura: logo, caricamento, premessa. Dal pulsante "casa" si torna direttamente alla premessa.
// Prima della scelta della moodboard l'interfaccia è VIOLA (classe pre-trend): il rosa arriva con l'ingresso nel mondo Clean Girl.
export function setPreTrend(on) { document.documentElement.classList.toggle('pre-trend', !!on); }
export async function runIntro(saved, { short = false } = {}) {
  setPreTrend(true);
  if (!short) await loading();   // revisione 8: solo il logo con il caricamento, poi la premessa
  return premise(saved);
}
