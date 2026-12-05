// HOMEPAGE «Le tue giornate» (progettata con l'utente, senza logo in alto, pulsanti rosa).
// • showDays()             → Giornata 1 «In corso» con GIOCA; le giornate successive sono bloccate.
// • showDays({ end:true })  → a fine gioco: animazione di passaggio dalla Giornata 1 (completata) alla Giornata 2,
//                             che resta bloccata con la scritta «La Giornata 2 sarà presto disponibile».
// • showDays({ done:true }) → come sopra ma già nello stato finale (senza animazione), p. es. dal pulsante casa.
// Le giornate stanno su una striscia che si scorre verso destra (dito, mouse o rotellina): non ci si ferma alla 3.
import { el, wait } from '../stage.js';
import { state } from '../state.js';
import { Bust } from '../bust.js';
import { homeLook } from '../avatar3d.js';
import { Stage3D } from '../overlay3d.js';
import { mesh, mat } from '../m3d.js';
import { heartGeo } from '../homeBreakfast.js';

const ui = () => document.getElementById('ui');
const LOCK = '<svg role="img" aria-label="Bloccata" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.2" fill="currentColor"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const ARROW = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';

export const TOTAL_DAYS = 7;                 // numero di giornate mostrate sulla homepage
const GAP = 360, X0 = 230;                   // distanza tra le giornate (schede) e posizione della prima nella striscia
const DAYS = Array.from({ length: TOTAL_DAYS }, (_, i) => ({
  n: i + 1, x: X0 + i * GAP,
  hint: i ? `Completa la giornata ${i} per sbloccarla` : '',
}));
const TRACK_W = DAYS[DAYS.length - 1].x + X0;

function build(mode) {
  // revisione 05/12: cucina sfocata sullo sfondo, la protagonista (l'avatar scelto) a mezzo busto a sinistra,
  // titolo e istruzione come pulsanti (stile HUD e prompt di gioco), giornate come schede bianche, cuori 3D
  const s = el(`<div class="screen days ${mode}">
    <h1 class="dy-title">LE TUE GIORNATE</h1>
    <p class="dy-sub">Ogni giornata si sblocca quando completi quella precedente</p>
    <div class="dy-scroll"><div class="dy-track" style="width:${TRACK_W}px">
      <div class="dy-line" style="left:${X0}px;width:${TRACK_W - 2 * X0}px"><i class="dy-prog"></i></div>
      ${DAYS.map(d => `<div class="dy-day ${d.n === 1 ? 'open' : 'locked'}" data-n="${d.n}" style="left:${d.x}px">
        ${d.n === 1 ? '<div class="dy-halo"></div>' : ''}
        <div class="dy-dot"><span class="num">${d.n}</span><span class="lock">${LOCK}</span><span class="chk">${CHECK}</span></div>
        <h2>GIORNATA ${d.n}</h2>
        <p class="st">${d.n === 1 ? '<i></i>In corso' : 'Bloccata'}</p>
        ${d.hint ? `<p class="hint">${d.hint}</p>` : ''}
      </div>`).join('')}
      <div class="dy-here" style="left:${DAYS[0].x}px"><span>SEI QUI</span><svg viewBox="0 0 28 16"><path d="M2 2 L14 14 L26 2"/></svg></div>
      <button class="btn dy-play pop" style="left:${DAYS[0].x}px">GIOCA</button>
    </div></div>
    <button class="dy-nav prev" aria-label="Giornate precedenti">${ARROW}</button>
    <button class="dy-nav next" aria-label="Altre giornate">${ARROW}</button>
  </div>`);
  scroller(s);
  return s;
}

// la protagonista a mezzo busto (si adatta all'avatar scelto) e qualche cuore 3D che ondeggia
function decorate(s) {
  if (state.avatar) {
    const cv = el('<canvas class="dy-me"></canvas>'); s.insertBefore(cv, s.firstChild);
    try { new Bust(cv, homeLook(state.avatar), { w: 860, h: 860, dist: 1.6, y: 1.33, fov: 30 }); } catch (e) { cv.remove(); }
  }
  try {
    const st = new Stage3D(s, { className: 'stage3d dy-hearts' }); s.insertBefore(st.canvas, s.querySelector('.dy-scroll'));
    const hg = heartGeo(0.25), cols = ['#ef85a0', '#f6b8c6', '#e8506b'];
    const H = [[1765, 155, 0.5], [1090, 860, 0.42], [1830, 880, 0.5]].map(([x, y, k], i) => {
      const h = mesh(hg, mat(cols[i % 3], { rough: 0.4, spec: 0.3, shin: 40, double: true }), false);
      h.position = st.at(x, y); h.scale = [k, k, k]; st.root.add(h); return { h, y: h.position[1], ph: i * 1.7 };
    });
    let t = 0; st.ticks.add((dt) => { t += dt; for (const v of H) { v.h.position[1] = v.y + Math.sin(t * 1.2 + v.ph) * 0.08; v.h.rotation = [0, Math.sin(t * 0.9 + v.ph) * 0.5, Math.sin(t * 0.7 + v.ph) * 0.15]; } });
  } catch (e) { /* senza 3D: la homepage resta usabile */ }
}

// scorrimento orizzontale: dito (nativo), trascinamento con il mouse, rotellina e frecce ai lati
function scroller(s) {
  const sc = s.querySelector('.dy-scroll');
  const prev = s.querySelector('.dy-nav.prev'), next = s.querySelector('.dy-nav.next');
  const upd = () => {
    const max = sc.scrollWidth - sc.clientWidth;
    prev.classList.toggle('off', sc.scrollLeft <= 4);
    next.classList.toggle('off', sc.scrollLeft >= max - 4);
  };
  sc.addEventListener('scroll', upd, { passive: true });
  requestAnimationFrame(upd);
  const step = (dir) => sc.scrollBy({ left: dir * GAP * 2, behavior: 'smooth' });
  prev.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  sc.addEventListener('wheel', (e) => {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (d) { sc.scrollLeft += d; e.preventDefault(); }
  }, { passive: false });
  // trascinamento con il mouse (sul telefono basta lo scorrimento nativo del dito)
  let drag = null;
  sc.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.target.closest('button')) return;
    const k = sc.getBoundingClientRect().width / sc.offsetWidth || 1;   // il palcoscenico è scalato
    drag = { x: e.clientX, left: sc.scrollLeft, k, moved: false };
    sc.setPointerCapture(e.pointerId);
  });
  sc.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = (e.clientX - drag.x) / drag.k;
    if (Math.abs(dx) > 4) { drag.moved = true; sc.classList.add('grab'); }
    sc.scrollLeft = drag.left - dx;
  });
  const end = () => { drag = null; sc.classList.remove('grab'); };
  sc.addEventListener('pointerup', end); sc.addEventListener('pointercancel', end);
}

export function showDays({ end = false, done = false } = {}) {
  const u = ui(); u.innerHTML = '';
  const s = build(end || done ? 'end' : ''); u.appendChild(s); decorate(s);
  if (done) { finalState(s); return Promise.resolve(); }
  if (!end) return new Promise((resolve) => { s.querySelector('.dy-play').addEventListener('click', () => resolve(), { once: true }); });
  return animateEnd(s);
}

// stato dopo la giornata 1: completata, linea fino alla 2, «SEI QUI» sulla 2 (presto disponibile)
function finalState(s) {
  const d1 = s.querySelector('.dy-day[data-n="1"]'), d2 = s.querySelector('.dy-day[data-n="2"]');
  s.querySelector('.dy-play').remove();
  d1.classList.add('done'); d1.querySelector('.st').innerHTML = '<i></i>Completata';
  const prog = s.querySelector('.dy-prog'); prog.style.transition = 'none'; prog.classList.add('to2');
  const here = s.querySelector('.dy-here'); here.style.transition = 'none'; here.style.left = DAYS[1].x + 'px';
  d2.classList.add('next'); d2.querySelector('.st').textContent = 'Presto disponibile'; d2.querySelector('.hint')?.remove();
  s.appendChild(el('<div class="dy-soon">La <b>Giornata 2</b> sarà presto disponibile!</div>'));
}

// fine della giornata 1: la giornata 1 si completa, la linea si riempie fino alla 2, «SEI QUI» si sposta
async function animateEnd(s) {
  const d1 = s.querySelector('.dy-day[data-n="1"]'), d2 = s.querySelector('.dy-day[data-n="2"]');
  const here = s.querySelector('.dy-here'), play = s.querySelector('.dy-play');
  play.remove();
  await wait(1500);
  d1.classList.add('done'); d1.querySelector('.st').innerHTML = '<i></i>Completata';
  await wait(900);
  s.querySelector('.dy-prog').classList.add('to2');
  await wait(1300);
  here.style.left = DAYS[1].x + 'px';
  d2.classList.add('next');
  d2.querySelector('.st').textContent = 'Presto disponibile';
  d2.querySelector('.hint')?.remove();
  await wait(900);
  s.appendChild(el('<div class="dy-soon pop">La <b>Giornata 2</b> sarà presto disponibile!</div>'));
}
