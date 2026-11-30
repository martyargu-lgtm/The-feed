// HOMEPAGE «Le tue giornate» (progettata con l'utente, senza logo in alto, pulsanti rosa).
// • showDays()            → dopo la presentazione di Giulia: Giornata 1 «In corso» con GIOCA, Giornate 2 e 3 bloccate.
// • showDays({ end:true }) → a fine gioco: animazione di passaggio dalla Giornata 1 (completata) alla Giornata 2,
//                            che resta bloccata con la scritta «La Giornata 2 sarà presto disponibile».
import { el, wait } from '../stage.js';

const ui = () => document.getElementById('ui');
const LOCK = '<svg role="img" aria-label="Bloccata" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.2" fill="currentColor"/></svg>';
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const DAYS = [
  { n: 1, x: 480 },
  { n: 2, x: 960, hint: 'Completa la giornata 1 per sbloccarla' },
  { n: 3, x: 1440, hint: 'Completa la giornata 2 per sbloccarla' },
];

function build(end) {
  return el(`<div class="screen white days ${end ? 'end' : ''}">
    <h1 class="dy-title">Le tue giornate</h1>
    <p class="dy-sub">Ogni giornata si sblocca quando completi quella precedente.</p>
    <div class="dy-line"><i class="dy-prog"></i></div>
    ${DAYS.map(d => `<div class="dy-day ${d.n === 1 ? 'open' : 'locked'}" data-n="${d.n}" style="left:${d.x}px">
      ${d.n === 1 ? '<div class="dy-halo"></div>' : ''}
      <div class="dy-dot"><span class="num">${d.n}</span><span class="lock">${LOCK}</span><span class="chk">${CHECK}</span></div>
      <h2>GIORNATA ${d.n}</h2>
      <p class="st">${d.n === 1 ? '<i></i>In corso' : 'Bloccata'}</p>
      ${d.hint ? `<p class="hint">${d.hint}</p>` : ''}
    </div>`).join('')}
    <div class="dy-here" style="left:${DAYS[0].x}px"><span>SEI QUI</span><svg viewBox="0 0 28 16"><path d="M2 2 L14 14 L26 2"/></svg></div>
    <button class="btn dy-play pop">GIOCA</button>
  </div>`);
}

export function showDays({ end = false } = {}) {
  const u = ui(); u.innerHTML = '';
  const s = build(end); u.appendChild(s);
  if (!end) return new Promise((done) => { s.querySelector('.dy-play').addEventListener('click', () => done(), { once: true }); });
  return animateEnd(s);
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
