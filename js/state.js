// Stato di gioco: profilo, avatar, variabili, flag delle scelte. Salvato nel browser.
const KEY = 'cleangirl_save_v1';

export const VAR_MAX = 100;           // scala delle barre (revisione 9: 0–100, incrementi proporzionali ai risultati)
export const VARS = {
  rapporti: { label: 'Rapporti reali', cls: 'rr' },
  approvazione: { label: 'Approvazione online', cls: 'ao' },
};

function fresh() {
  return {
    world: null,          // moodboard scelta
    name: '',
    gender: null,         // 'F' | 'M' | 'NB' | 'NS'
    age: null,
    base: null,           // 'F' (personaggio sinistro) | 'M' (personaggio destro)
    avatar: null,         // configurazione dell'avatar (vedi avatar.js)
    vars: { rapporti: 0, approvazione: 0 },
    scale: 100,           // salvataggi senza 'scale' erano in decimi (0–10): vengono convertiti in restore()
    varsActive: false,    // le barre compaiono solo dalla Scena 1
    day: 1,
    collezione: [],       // conoscenze della partita (polaroid): si azzerano a ogni nuova partita
    polBg: {},            // sfondo di ogni polaroid: la scena in cui è stata scattata (JPEG piccolo)
    flags: {},            // conseguenze permanenti delle scelte: flags['scena1.colazione'] = 'smoothie'
    checkpoint: 'start',  // ultimo punto di ripresa
  };
}

export const state = fresh();
const listeners = new Set();
export function onVarChange(fn) { listeners.add(fn); }

export function resetState() { Object.assign(state, fresh()); }

export function changeVar(key, delta) {
  if (!(key in state.vars) || !delta) return;
  const before = state.vars[key];
  state.vars[key] = Math.max(0, Math.min(VAR_MAX, before + delta));
  listeners.forEach(fn => fn(key, delta, state.vars[key]));
  save();
}

export function setFlag(k, v) { state.flags[k] = v; save(); }
export function getFlag(k) { return state.flags[k]; }

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage non disponibile */ }
}
export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && s.avatar && s.checkpoint && s.checkpoint !== 'start') return s;
  } catch (e) {}
  return null;
}
export function restore(s) {
  Object.assign(state, fresh(), s);
  if (s.scale !== 100) { for (const k of Object.keys(state.vars)) state.vars[k] = Math.min(VAR_MAX, (state.vars[k] || 0) * 10); state.scale = 100; }
}
// punti di Approvazione online per una pubblicazione: da 2 a 20 in base alla qualità q (0–1)
export const approvalPts = (q) => Math.max(2, Math.min(20, Math.round(20 * q)));
// nuova conoscenza (Alice, Alberto, commessa, Matilde): +25 ciascuna, quattro conoscenze = barra piena
export const RAPPORTI_CONOSCENZA = 25;
export function clearSave() { try { localStorage.removeItem(KEY); } catch (e) {} }

// Pronomi: g('disposta','disposto','neutra') -> sceglie in base all'identità indicata.
// Non binario e "Preferisco non specificare" usano formulazioni neutre.
export function g(f, m, n) {
  if (state.gender === 'F') return f;
  if (state.gender === 'M') return m;
  return n;
}
export function fill(text) {
  return text.replace(/\{nome\}/g, state.name || '');
}
