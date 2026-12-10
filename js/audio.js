// AUDIO: colonna sonora «Caffè delle 8» (bossa nova) ed effetti sonori, tutto generato con la Web Audio API
// (nessun file audio, nessun diritto d'autore). La musica parte al primo tocco ed è tenuta bassa sotto gli effetti.
// Uso: import { sfx, shower, rubStart, rubMove, rubEnd } from './audio.js';
//      sfx('notifica' | 'like' | 'scatto' | 'barra' | 'interagisci' | 'panno' | 'tappo' | 'crema' | 'pelle', ritardoSecondi?)

const MUSIC_LEVEL = 0.26;   // volume della musica (gli effetti stanno a 1): bassa, non copre gli effetti
const SFX_LEVEL = 1;
const MUTE_KEY = 'thefeed-muted';

const AC = window.AudioContext || window.webkitAudioContext;
let ctx = null, comp, master, musicOut, sfxBus, musicBus, noiseBuf, imp;
let muted = false;
try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (e) { }
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

function init() {
  if (ctx || !AC) return !!ctx;
  ctx = new AC();
  comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
  master = ctx.createGain(); master.gain.value = muted ? 0 : 1;
  comp.connect(master); master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const len = Math.floor(ctx.sampleRate * 2.6); imp = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const x = imp.getChannelData(c); for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4); }
  musicOut = ctx.createGain(); musicOut.gain.value = MUSIC_LEVEL; musicOut.connect(comp);
  const sfxOut = ctx.createGain(); sfxOut.gain.value = SFX_LEVEL; sfxOut.connect(comp);
  musicBus = makeBus(musicOut, 14000, 0.3);
  sfxBus = makeBus(sfxOut, 20000, 0.08);
  return true;
}
function makeBus(dest, tone, reverb) {
  const out = ctx.createGain(); out.connect(dest);
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = tone; f.Q.value = 0.3; f.connect(out);
  const wet = ctx.createGain(), dry = ctx.createGain(); wet.connect(f); dry.connect(f);
  const rs = ctx.createGain(); rs.gain.value = reverb; const cv = ctx.createConvolver(); cv.buffer = imp;
  wet.connect(rs); rs.connect(cv); cv.connect(out);
  return { out, wet, dry };
}
function env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function osc(type, f, t, end, dest, det = 0) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(dest); o.start(t); o.stop(end); return o; }
function gain(dest, v) { const g = ctx.createGain(); if (v !== undefined) g.gain.value = v; g.connect(dest); return g; }
function noise(t, dur, dest) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.connect(dest); s.start(t, Math.random() * 0.5); s.stop(t + dur); return s; }
function loopNoise(dest) { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.connect(dest); s.start(); return s; }
function filt(type, fr, q, dest) { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = fr; f.Q.value = q; f.connect(dest); return f; }

// ---------------- strumenti ----------------
const I = {
  bass(b, t, m, dur, v = 1) { const g = gain(b.dry); const pk = 0.26 * v;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pk, t + 0.006); g.gain.exponentialRampToValueAtTime(pk * 0.45, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
    const f = filt('lowpass', 900, 1, g); osc('triangle', mtof(m), t, t + dur + 0.1, f); osc('sine', mtof(m), t, t + dur + 0.1, f); },
  kick(b, t, v = 1) { const g = gain(b.dry); env(g, t, 0.002, 0.85 * v, 0.36); const o = osc('sine', 150, t, t + 0.4, g);
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.13); },
  pad(b, t, notes, dur, det, cut, v = 1) { const g = gain(b.wet); const pk = 0.03 * v;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk, t + 0.5); g.gain.setValueAtTime(pk, t + dur); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.7);
    const f = filt('lowpass', cut, 0.5, g); notes.forEach(n => { osc('sawtooth', mtof(n), t, t + dur + 0.8, f, -det); osc('sawtooth', mtof(n), t, t + dur + 0.8, f, det); }); },
  guitar(b, t, m, v = 1) { const g = gain(b.wet); env(g, t, 0.003, 0.07 * v, 0.9); const f = filt('lowpass', 3200, 1, g);
    f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(700, t + 0.3);
    osc('sawtooth', mtof(m), t, t + 1, f); osc('triangle', mtof(m), t, t + 1, f, 4); },
  flute(b, t, m, dur, v = 1) { const f = mtof(m), g = gain(b.wet), pk = 0.07 * v;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk, t + 0.06); g.gain.setValueAtTime(pk, t + dur * 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.15);
    const o = osc('sine', f, t, t + dur + 0.2, g); const g2 = gain(g); g2.gain.value = 0.25; osc('triangle', f, t, t + dur + 0.2, g2);
    const l = ctx.createOscillator(); l.frequency.value = 5; const lg = ctx.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(12, t + 0.3); l.connect(lg); lg.connect(o.detune); l.start(t); l.stop(t + dur + 0.2);
    const gb = gain(b.wet); env(gb, t, 0.02, 0.012 * v, 0.12); noise(t, 0.2, filt('bandpass', f * 2, 2, gb)); },
  shaker(b, t, v = 1) { const g = gain(b.dry); env(g, t, 0.004, 0.06 * v, 0.05); noise(t, 0.08, filt('bandpass', 6500, 1, g)); },
  rim(b, t, v = 1) { let g = gain(b.wet); env(g, t, 0.001, 0.2 * v, 0.03); noise(t, 0.05, filt('bandpass', 1700, 5, g));
    g = gain(b.dry); env(g, t, 0.001, 0.1 * v, 0.02); osc('sine', 820, t, t + 0.04, g); },
  ping(b, t, m = 88, v = 1) { [0, 0.09].forEach((dt, i) => { const f = mtof(m + i * 5); const g = gain(b.wet); env(g, t + dt, 0.003, 0.1 * v, 0.3); osc('sine', f, t + dt, t + dt + 0.35, g); }); },
  kalimba(b, t, m, v = 1) { const f = mtof(m);
    let g = gain(b.wet); env(g, t, 0.004, 0.2 * v, 1.4); osc('sine', f, t, t + 1.5, g);
    g = gain(b.wet); env(g, t, 0.002, 0.05 * v, 0.16); osc('sine', f * 5.4, t, t + 0.22, g);
    g = gain(b.wet); env(g, t, 0.003, 0.05 * v, 0.5); osc('triangle', f * 2, t, t + 0.6, g); },
  glock(b, t, m, v = 1, p = 0) { const f = mtof(m), o = ctx.createStereoPanner(); o.pan.value = p; o.connect(b.wet);
    [[1, 0.07, 1.3], [2.76, 0.025, 0.4], [5.4, 0.012, 0.15]].forEach(([k, a, d]) => { const g = gain(o); env(g, t, 0.001, a * v, d); osc('sine', f * k, t, t + d + 0.05, g); }); },
};

// ---------------- «Caffè delle 8»: bossa nova, 16 battute (parte A ×2, parte B) ----------------
const SONG = {
  bpm: 100, spb: 16,
  ch: [[55, 59, 60, 64], [55, 57, 60, 64], [53, 57, 60, 62], [53, 55, 59, 62], [55, 59, 60, 64], [55, 57, 60, 64], [53, 57, 60, 62], [53, 55, 59, 62], [53, 57, 60, 64], [53, 56, 60, 62], [52, 55, 59, 62], [52, 55, 57, 61], [53, 57, 60, 62], [53, 55, 59, 62], [55, 59, 60, 64], [53, 55, 59, 62]],
  ro: [36, 45, 38, 43, 36, 45, 38, 43, 41, 41, 40, 45, 38, 43, 36, 43],
  mel: [[[0, 76, 6], [6, 74, 2], [8, 72, 4], [12, 71, 4]], [[0, 72, 8], [8, 76, 4], [12, 79, 4]], [[0, 77, 6], [6, 76, 2], [8, 74, 4], [12, 72, 4]], [[0, 71, 8], [8, 74, 4], [12, 77, 4]],
    [[0, 76, 6], [6, 74, 2], [8, 72, 4], [12, 71, 4]], [[0, 72, 8], [8, 76, 4], [12, 79, 4]], [[0, 77, 6], [6, 76, 2], [8, 74, 4], [12, 72, 4]], [[0, 79, 8], [8, 77, 4], [12, 74, 4]],
    [[0, 76, 6], [6, 77, 2], [8, 81, 8]], [[0, 80, 6], [6, 77, 2], [8, 74, 8]], [[0, 79, 6], [6, 76, 2], [8, 74, 4], [12, 71, 4]], [[0, 73, 8], [8, 76, 8]],
    [[0, 77, 6], [6, 76, 2], [8, 74, 4], [12, 72, 4]], [[0, 71, 6], [6, 74, 2], [8, 77, 8]], [[0, 76, 16]], [[0, 74, 4], [4, 71, 4], [8, 67, 8]]],
  step(b, bar, s, t, sd) {
    const r = this.ro[bar], c = this.ch[bar];
    if (s === 0) I.bass(b, t, r, sd * 5, 0.8); if (s === 6) I.bass(b, t, r + 7, sd * 2, 0.7); if (s === 8) I.bass(b, t, r + 7, sd * 5, 0.8); if (s === 14) I.bass(b, t, r, sd * 2, 0.7);
    if ([0, 6, 8, 14].includes(s)) I.kick(b, t, 0.3);
    if ([0, 3, 6, 10, 12].includes(s)) c.forEach((m, k) => I.guitar(b, t + k * 0.008, m, 0.55));
    if (s % 2 === 0) I.shaker(b, t, s % 4 === 0 ? 0.5 : 0.9);
    if ((bar % 2 === 0 && (s === 3 || s === 10)) || (bar % 2 === 1 && (s === 6 || s === 12))) I.rim(b, t, 0.4);
    if (bar >= 8 && s === 0) I.pad(b, t, c, sd * 16, 4, 1000, 0.5);
    this.mel[bar].filter(n => n[0] === s).forEach(n => I.flute(b, t, n[1], sd * n[2] * 0.95));
  },
};
let seq = null;
function startMusic() {
  if (seq || !ctx) return;
  const t0 = ctx.currentTime;
  musicBus.out.gain.setValueAtTime(0.0001, t0); musicBus.out.gain.exponentialRampToValueAtTime(1, t0 + 2.5);   // entra in dissolvenza
  seq = { step: 0, next: t0 + 0.1 };
  seq.timer = setInterval(schedule, 25); schedule();
}
function schedule() {
  if (!seq || ctx.state !== 'running') return;
  if (seq.next < ctx.currentTime - 0.5) seq.next = ctx.currentTime + 0.05;   // dopo una pausa della scheda non recupera le note perse
  const nb = SONG.ro.length, sd = 60 / SONG.bpm / 4;
  while (seq.next < ctx.currentTime + 0.15) {
    const s = seq.step % SONG.spb, bar = Math.floor(seq.step / SONG.spb) % nb;
    SONG.step(musicBus, bar, s, seq.next, sd);
    seq.next += sd; seq.step = (seq.step + 1) % (SONG.spb * nb);
  }
}

// ---------------- effetti sonori ----------------
function click(b, t, amp, res, q, low) {
  const g = ctx.createGain(); g.gain.setValueAtTime(amp, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.0025);
  const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.connect(g); src.start(t, Math.random() * 0.5); src.stop(t + 0.01);
  g.connect(filt('highpass', 1500, 0.7, gain(b.dry, 0.5)));
  res.forEach(f => { const bp = filt('bandpass', f * (0.97 + Math.random() * 0.06), q, gain(b.dry, q * 0.18)); g.connect(bp); });
  if (low) { const lg = gain(b.dry); env(lg, t, 0.001, low * amp, 0.03); osc('sine', 140, t, t + 0.05, lg); }
}
function rattle(b, t, n, amp, res, q) { for (let k = 0; k < n; k++) click(b, t + 0.004 + k * 0.006 + Math.random() * 0.002, amp * Math.pow(0.55, k + 1), res, q); }
function bubble(b, t, f0, v, rise = 2.2, dur = 0.045) { const g = gain(b.wet); env(g, t, 0.002, v, dur); const o = osc('sine', f0, t, t + dur + 0.02, g); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * rise, t + dur); }

const SFX = {
  notifica: (b, t) => I.ping(b, t, 88, 1),
  like: (b, t) => [84, 88, 91, 96].forEach((m, i) => I.kalimba(b, t + i * 0.06, m, 0.8)),
  // reflex a pellicola: tendina che si apre e si chiude, nessuna coda
  scatto: (b, t) => { const r1 = [1500, 2450, 3900, 6200], r2 = [1300, 2200, 3600, 5800];
    click(b, t, 1, r1, 45, 0.7); rattle(b, t, 5, 1, r1, 35);
    const t2 = t + 0.11; click(b, t2, 0.9, r2, 45, 0.5); rattle(b, t2, 3, 0.9, r2, 35); },
  barra: (b, t) => { const g = gain(b.wet); env(g, t, 0.02, 0.12, 0.4); const o = osc('sine', 523, t, t + 0.45, g); o.frequency.setValueAtTime(523, t); o.frequency.exponentialRampToValueAtTime(1046, t + 0.35); I.kalimba(b, t + 0.35, 96, 0.7); },
  interagisci: (b, t) => { const g = gain(b.dry); env(g, t, 0.003, 0.15, 0.09); const o = osc('sine', 600, t, t + 0.12, g); o.frequency.setValueAtTime(600, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.06); },
  // skincare
  panno: (b, t) => { const g = gain(b.wet); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12, t + 0.16); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    const f = filt('bandpass', 700, 0.7, filt('lowpass', 2500, 0.5, g)); f.frequency.setValueAtTime(600, t); f.frequency.linearRampToValueAtTime(1300, t + 0.2); f.frequency.linearRampToValueAtTime(800, t + 0.55); noise(t, 0.6, f); },
  tappo: (b, t) => { const g = gain(b.wet); env(g, t, 0.001, 0.3, 0.05); const o = osc('sine', 950, t, t + 0.08, g); o.frequency.setValueAtTime(950, t); o.frequency.exponentialRampToValueAtTime(320, t + 0.04);
    const c = gain(b.dry); env(c, t, 0.0005, 0.2, 0.006); noise(t, 0.01, filt('bandpass', 3000, 1, c)); },
  crema: (b, t) => { const g = gain(b.wet); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.3, t + 0.12); g.gain.linearRampToValueAtTime(0.0001, t + 0.45);
    const f = filt('bandpass', 400, 4, g); f.frequency.setValueAtTime(380, t); f.frequency.exponentialRampToValueAtTime(950, t + 0.4); noise(t, 0.5, f);
    for (let k = 0; k < 4; k++) bubble(b, t + 0.1 + k * 0.07 + Math.random() * 0.03, 250 + Math.random() * 250, 0.08, 1.6, 0.05); },
  pelle: (b, t) => { [96, 100, 103, 108, 103, 108].forEach((m, i) => I.glock(b, t + i * 0.07, m - 12, 0.8 - i * 0.08, i % 2 ? 0.4 : -0.4));
    const g = gain(b.wet); env(g, t, 0.05, 0.03, 0.6); noise(t, 0.7, filt('highpass', 9000, 0.7, g)); },
};
export function sfx(name, delay = 0) {
  if (window.__sfxLog) window.__sfxLog.push(name);   // solo per le prove
  if (!ctx || ctx.state !== 'running' || muted || !SFX[name]) return;
  try { SFX[name](sfxBus, ctx.currentTime + 0.02 + delay); } catch (e) { }
}

// doccino della skincare: getto d'acqua continuo finché è acceso
let water = null;
export function shower(on) {
  if (!ctx) return;
  if (!on) { if (!water) return; const w = water; water = null; w.g.gain.setTargetAtTime(0, ctx.currentTime, 0.12); clearInterval(w.iv); setTimeout(() => { try { w.src.stop(); } catch (e) { } w.g.disconnect(); }, 900); return; }
  if (water) return;
  const g = gain(sfxBus.dry, 0); g.gain.setTargetAtTime(0.1, ctx.currentTime, 0.12);
  const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 2600; pk.Q.value = 0.8; pk.gain.value = 5; pk.connect(g);
  const src = loopNoise(filt('highpass', 350, 0.6, filt('lowpass', 7500, 0.5, pk)));
  const iv = setInterval(() => { if (ctx.state !== 'running') return; const T0 = ctx.currentTime + 0.04; for (let k = 0; k < 10; k++) { const T = T0 + Math.random() * 0.025, c = gain(g); env(c, T, 0.0004, 0.25 + Math.random() * 0.35, 0.003); noise(T, 0.008, filt('bandpass', 2000 + Math.random() * 5000, 2, c)); } }, 25);
  water = { g, src, iv };
}

// strofinio sul viso: il volume segue la velocità del dito ('schiuma' per il detergente, 'scrub' per lo scrub)
let rub = null;
export function rubStart(mode) {
  if (!ctx || rub) return;
  const g = gain(sfxBus.dry, 0);
  const f = mode === 'scrub' ? filt('bandpass', 4200, 0.9, g) : filt('bandpass', 2600, 0.8, filt('lowpass', 5000, 0.7, g));
  rub = { mode, g, src: loopNoise(f), speed: 0, last: null, acc: 0 };
  rub.iv = setInterval(() => { if (rub && rub.last && performance.now() - rub.last.t > 80) { rub.speed *= 0.5; rub.g.gain.setTargetAtTime(Math.min(1, rub.speed / 1.2) * 0.1, ctx.currentTime, 0.04); } }, 60);
}
export function rubMove(x, y) {
  if (!rub) return; const r = rub, now = performance.now();
  if (r.last) { const dt = Math.max(1, now - r.last.t), sp = Math.hypot(x - r.last.x, y - r.last.y) / dt; r.speed = r.speed * 0.7 + Math.min(sp, 3) * 0.3; }
  r.last = { x, y, t: now }; const s = r.speed, t = ctx.currentTime;
  r.g.gain.setTargetAtTime(Math.min(1, s / 1.2) * (r.mode === 'scrub' ? 0.09 : 0.12), t, 0.03);
  r.acc += s;
  if (r.mode !== 'scrub' && r.acc > 0.6) { r.acc = 0; const n = 1 + Math.random() * 3 | 0; for (let k = 0; k < n; k++) bubble(sfxBus, t + Math.random() * 0.04, 2200 + Math.random() * 3500, 0.03 + Math.random() * 0.03, 1.8, 0.02); }
  if (r.mode === 'scrub' && r.acc > 0.35) { r.acc = 0; const n = 2 + Math.random() * 3 | 0; for (let k = 0; k < n; k++) { const T = t + Math.random() * 0.03, c = gain(sfxBus.dry); env(c, T, 0.0005, 0.1 + Math.random() * 0.1, 0.004); noise(T, 0.01, filt('bandpass', 3000 + Math.random() * 4000, 4, c)); } }
}
export function rubEnd() {
  if (!rub) return; const r = rub; rub = null; clearInterval(r.iv);
  r.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); setTimeout(() => { try { r.src.stop(); } catch (e) { } r.g.disconnect(); }, 500);
}

// ---------------- audio acceso / spento ----------------
export function isMuted() { return muted; }
export function setMuted(on) {
  muted = !!on;
  try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) { }
  if (ctx) master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.08);
  if (muted) { shower(false); rubEnd(); }
}

// I browser permettono l'audio solo dopo un gesto: al primo tocco (INIZIA, CONTINUA…) parte la musica.
function unlock() {
  if (!init()) return;
  if (ctx.state !== 'running') ctx.resume().catch(() => { });
  startMusic();
}
['pointerdown', 'touchend', 'click', 'keydown'].forEach(ev => addEventListener(ev, unlock, { capture: true, passive: true }));
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => { }); else ctx.resume().catch(() => { }); });

// effetti legati a ciò che compare sullo schermo: il flash di ogni foto e le schermate «POST PUBBLICATO!»
function watchStage() {
  const stage = document.getElementById('stage');
  if (!stage) { addEventListener('DOMContentLoaded', watchStage, { once: true }); return; }
  new MutationObserver((list) => {
    for (const m of list) for (const n of m.addedNodes) {
      if (n.nodeType !== 1) continue;
      if (n.classList.contains('flash-white')) sfx('scatto');
      else if (n.classList.contains('posted') || n.classList.contains('likes')) sfx('like', 0.35);
    }
  }).observe(stage, { childList: true, subtree: true });
}
watchStage();
window.__audioState = () => ({ ctx: ctx && ctx.state, music: !!seq, muted, shower: !!water, rub: !!rub });   // solo per le prove
