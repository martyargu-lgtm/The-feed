// HUD: "GIORNATA : n" e le due barre sovrapposte (Fig. 13).
import { state, VARS, VAR_MAX, onVarChange, changeVar } from './state.js';
import { sfx, isMuted, setMuted } from './audio.js';

const SND_ON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
const SND_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';

export class HUD {
  constructor(root) {
    this.root = root;
    root.innerHTML = `<button class="home" aria-label="Torna alla homepage"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h4.5v-5.5h4v5.5h4.5V10"/></svg></button><button class="snd" aria-label="Audio"></button><div class="day"></div><div class="coll hidden" role="button" aria-label="Le tue polaroid" title="Le tue polaroid"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="3" width="13" height="16" rx="1.5" transform="rotate(-8 10 11)"/><rect x="7" y="5" width="13" height="16" rx="1.5" fill="#fff"/><rect x="9" y="7" width="9" height="8" rx="1"/></svg><b></b></div><div class="bars">${Object.entries(VARS).map(([k, v]) =>
      `<div class="bar ${v.cls}" data-k="${k}"><label>${v.label}</label><div class="track"><div class="fill"></div></div></div>`).join('')}</div>`;
    onVarChange((k, d) => this.bump(k, d));
    this.onHome = null;
    root.querySelector('.home').addEventListener('click', () => this.confirmHome());
    root.querySelector('.coll').addEventListener('click', () => this.showPolaroids());
    // audio acceso / spento (la scelta resta salvata nel browser)
    const snd = root.querySelector('.snd');
    const paint = () => { snd.innerHTML = isMuted() ? SND_OFF : SND_ON; snd.classList.toggle('off', isMuted()); snd.setAttribute('aria-label', isMuted() ? 'Attiva l\'audio' : 'Disattiva l\'audio'); };
    snd.addEventListener('click', () => { setMuted(!isMuted()); paint(); }); paint();
    this.polCache = new Map();
    if (location.hash === '#debug') this.debug();
  }
  // finestra di conferma prima di tornare alla schermata iniziale
  confirmHome() {
    if (document.querySelector('.modal')) return;
    const m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = `<div class="card pop"><p>Sei sicuro di voler tornare alla homepage?</p>
      <div class="row"><button class="btn white small" data-a="no">ANNULLA</button><button class="btn small" data-a="yes">SÌ, TORNA</button></div></div>`;
    document.getElementById('stage').appendChild(m);
    const close = () => m.remove();
    m.querySelector('[data-a=no]').onclick = close;
    m.querySelector('[data-a=yes]').onclick = () => { close(); this.onHome?.(); };
    m.addEventListener('pointerdown', (e) => { if (e.target === m) close(); });
    this.onPause?.(true);
    const obs = new MutationObserver(() => { if (!m.isConnected) { obs.disconnect(); this.onPause?.(false); } });
    obs.observe(document.getElementById('stage'), { childList: true });
  }
  // le polaroid scattate fino a questo momento (selfie con le nuove conoscenze), visibili in qualsiasi momento
  async showPolaroids() {
    if (document.querySelector('.modal')) return;
    const ids = (state.collezione || []).slice();
    if (!ids.length) return;
    const m = document.createElement('div');
    m.className = 'modal pol-gallery';
    m.innerHTML = `<div class="pg-box pop"><button class="pg-x" aria-label="Chiudi">×</button><h2>Le tue polaroid</h2>
      <div class="pg-row">${ids.map((id, i) => `<div class="pg-pol" data-id="${id}" style="--r:${[-4, 3, -2, 4][i % 4]}deg"><div class="pic"><span class="pg-wait"></span></div><div class="cap"></div></div>`).join('')}</div></div>`;
    document.getElementById('stage').appendChild(m);
    this.onPause?.(true);
    const close = () => { m.remove(); this.onPause?.(false); };
    m.querySelector('.pg-x').onclick = close;
    m.addEventListener('pointerdown', (e) => { if (e.target === m) close(); });
    const { MOMENTS, selfieCanvas } = await import('./scene7posts.js');
    for (const id of ids) {
      const mo = MOMENTS.find(x => x.id === id), card = m.querySelector(`.pg-pol[data-id="${id}"]`);
      if (!mo || !card) continue;
      card.querySelector('.cap').textContent = mo.who;
      let url = this.polCache.get(id);
      if (!url) {
        try { const cv = await selfieCanvas(state.avatar, mo.friend, 360, state.polBg?.[id]); url = cv.toDataURL('image/png'); this.polCache.set(id, url); } catch (e) { continue; }
      }
      if (!m.isConnected) return;
      card.querySelector('.pic').innerHTML = `<img src="${url}" alt="Selfie con ${mo.who}">`;
    }
  }
  show(on) { this.root.classList.toggle('hidden', !on); if (on) this.refresh(); }
  refresh() {
    this.root.querySelector('.day').textContent = `GIORNATA : ${state.day}`;
    const n = (state.collezione || []).length, c = this.root.querySelector('.coll');
    c.classList.toggle('hidden', !n); c.querySelector('b').textContent = n;
    for (const k of Object.keys(VARS)) {
      const v = state.vars[k];
      this.root.querySelector(`.bar[data-k="${k}"] .fill`).style.width = (v / VAR_MAX * 100) + '%';
    }
  }
  // collezione del Caso B: punto in cui volano le card (palcoscenico) e piccolo saltello quando ne arriva una
  collectionPoint() { return { x: 400 + 50, y: 124 + 36 }; }
  bumpCollection() { const c = this.root.querySelector('.coll'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
  bump(k, d) {
    this.refresh();
    const bar = this.root.querySelector(`.bar[data-k="${k}"]`);
    bar.classList.remove('flash'); void bar.offsetWidth; bar.classList.add('flash');
    if (d > 0) sfx('barra', 0.15);   // suono della barra che sale
    // nessun numero (+1, +5…): la variazione si vede solo dal riempimento della barra
  }
  debug() {
    const d = document.createElement('div');
    d.className = 'debug';
    d.innerHTML = Object.entries(VARS).map(([k, v]) => `<div>${v.label}<button data-k="${k}" data-d="-5">−</button><button data-k="${k}" data-d="5">+</button></div>`).join('');
    d.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) changeVar(b.dataset.k, +b.dataset.d); });
    this.root.appendChild(d);
  }
}
