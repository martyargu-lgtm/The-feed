import { SKIN_TABLE } from './skinTable.js';
// Prodotti skincare della Scena 1: testi dello script, zone del viso, effetto visivo e illustrazione (stile Fig. 6).

// ordine corretto della routine (scaletta base dello script)
export const CORRECT_ORDER = ['detergente', 'scrub', 'esfoliante', 'tonico', 'contorno', 'olio', 'crema', 'spf'];

export const PRODUCTS = {
  esfoliante: { name: 'Esfoliante', info: 'Favorisce il rinnovamento della pelle.', fx: 'melt', tint: '#f3dcc6', sheen: 0.5, thick: 0.5, zones: ['fronte', 'guanciaS', 'guanciaD', 'mento'] },
  detergente: { name: 'Detergente', info: 'Rimuove impurità, sebo e residui accumulati sulla pelle.', fx: 'foam', zones: ['fronte', 'guanciaS', 'guanciaD', 'naso', 'mento'] },
  crema: { name: 'Crema idratante', info: 'Aiuta a mantenere la pelle idratata.', fx: 'melt', tint: '#fffaf6', sheen: 0.55, thick: 0.85, zones: ['fronte', 'guanciaS', 'guanciaD', 'naso', 'mento'] },
  spf: { name: 'Protezione SPF', info: 'Protegge la pelle dai raggi UV.', fx: 'melt', tint: '#fff6e6', sheen: 0.4, thick: 0.8, zones: ['fronte', 'guanciaS', 'guanciaD', 'naso', 'mento'] },
  tonico: { name: 'Tonico', info: 'Aiuta a riequilibrare e preparare la pelle ai passaggi successivi.', fx: 'melt', tint: '#e3f3e6', sheen: 0.75, thick: 0.45, zones: ['fronte', 'guanciaS', 'guanciaD', 'mento'] },
  contorno: { name: 'Contorno occhi', info: 'Idrata e protegge la delicata zona perioculare.', fx: 'melt', tint: '#f4eefc', sheen: 0.6, thick: 0.8, zones: ['occhioS', 'occhioD'] },
  olio: { name: 'Olio viso', info: 'Nutre la pelle e aiuta a mantenerla morbida e luminosa.', fx: 'melt', tint: '#f8d9a6', sheen: 1, thick: 0.55, zones: ['fronte', 'guanciaS', 'guanciaD'] },
  scrub: { name: 'Scrub viso', info: "Rimuove le cellule morte attraverso un'esfoliazione meccanica.", fx: 'scrub', zones: ['fronte', 'guanciaS', 'guanciaD', 'naso', 'mento'] },
};
// disposizione della griglia come nella Fig. 6
export const GRID = ['esfoliante', 'detergente', 'crema', 'spf', 'tonico', 'contorno', 'olio', 'scrub'];

// ---- esiti (logica concordata) ----
const CORE = ['detergente', 'crema', 'spf', 'esfoliante', 'scrub', 'olio'];
const coreKey = (sel) => CORE.filter(id => sel.includes(id)).join('+');
// solo tonico e/o contorno occhi (nessun prodotto principale)
const ONLY_EXTRA = {
  tonico: ['secca', "Mm {Girl}, il tonico rinfresca ma da solo non basta. La routine è ancora incompleta!"],
  contorno: ['secca', "{Girl}, bello prenderti cura dello sguardo, ma la routine è ancora incompleta!"],
  'tonico+contorno': ['secca', "Mm {Girl}, tonico e contorno occhi sono un buon inizio, ma la routine è ancora incompleta!"],
};
// frasi aggiunte in coda quando ci sono anche tonico e/o contorno occhi
const EXTRA_TAIL = {
  equilibrata: { tonico: 'Il tonico ha dato un tocco di freschezza in più!', contorno: 'E il contorno occhi ti regala uno sguardo riposato!', 'tonico+contorno': 'Con tonico e contorno occhi la routine è davvero da applausi!' },
  secca: { tonico: 'Il tonico rinfresca, ma non basta a idratare.', contorno: 'Il contorno occhi aiuta, ma la pelle chiede ancora più cura.', 'tonico+contorno': 'Tonico e contorno occhi fanno bene, ma alla pelle manca ancora qualcosa.' },
  oleosa: { tonico: 'Il tonico aiuta a riequilibrare, ma i prodotti sono ancora troppi.', contorno: 'Il contorno occhi è una bella idea, ma la pelle resta lucida.', 'tonico+contorno': 'Tonico e contorno occhi sono ottimi, ma la pelle resta un po\' lucida.' },
  irritazione: { tonico: 'Il tonico non basta a calmare le irritazioni.', contorno: 'Il contorno occhi è delicato, ma il resto del viso è irritato.', 'tonico+contorno': 'Tonico e contorno occhi non bastano a calmare i rossori.' },
};
const extraKey = (sel) => ['tonico', 'contorno'].filter(id => sel.includes(id)).join('+');
// esito della pelle: dipende solo da quali prodotti sono stati scelti (schema dell'utente)
export function skinOutcome(sel) {
  const k = coreKey(sel);
  if (k) return SKIN_TABLE[k][0];
  return (ONLY_EXTRA[extraKey(sel)] || ['secca'])[0];
}
// commento di Giulia; g(f, m, n) sceglie le forme in base all'identità
export function skinComment(sel, g) {
  const k = coreKey(sel), x = extraKey(sel);
  let out, text;
  if (k) { [out, text] = SKIN_TABLE[k]; if (x) text += ' ' + EXTRA_TAIL[out][x]; }
  else [out, text] = ONLY_EXTRA[x] || ['secca', ''];
  return text.replace(/\{Girl\}/g, g('Girl', 'Boy', 'Bestie')).replace(/\{Brava\}/g, g('Brava', 'Bravo', 'Brav*')).replace(/\{brava\}/g, g('brava', 'bravo', 'brav*'))
    .replace(/\{lucida\}/g, g('lucida', 'lucido', 'lucid*')).replace(/\{reso\}/g, 'reso');
}
export const OUTCOME_LABEL = { equilibrata: 'Pelle luminosa e idratata', secca: 'Pelle spenta e secca', oleosa: 'Pelle oleosa e lucida', irritazione: 'Rossori e irritazioni', detersione: 'Pelle idratata ma non detersa' };
export const OUTCOME_APPROVAL = { equilibrata: 3, secca: 2, oleosa: 1, irritazione: 1, detersione: 2 };

// passaggi nell'ordine corretto = sequenza più lunga che rispetta la scaletta
export function stepsInOrder(seq) {
  const r = seq.map(id => CORRECT_ORDER.indexOf(id)), best = r.map(() => 1);
  for (let i = 0; i < r.length; i++) for (let j = 0; j < i; j++) if (r[j] < r[i]) best[i] = Math.max(best[i], best[j] + 1);
  return r.length ? Math.max(...best) : 0;
}
// like: con pelle equilibrata dipendono dai passaggi nell'ordine corretto; con pelle oleosa, irritata o secca sono pochi (massimo 5)
export function likesFor(seq, outcome) {
  const k = stepsInOrder(seq);
  if (outcome !== 'equilibrata') return Math.max(1, Math.min(5, k));
  return 20 + k * 18 - (seq.length - k) * 6;
}

// ---- illustrazioni piatte (SVG) ----
const LEAF = (x, y, c) => `<path d="M${x} ${y + 9}c-6-4-6-12 0-17 6 5 6 13 0 17z" fill="${c}"/><path d="M${x} ${y + 9}v-14" stroke="#fff" stroke-width="1.2" opacity=".7"/>`;
const DROP = (x, y, c) => `<path d="M${x} ${y - 7}c4 6 6 8 6 11a6 6 0 0 1-12 0c0-3 2-5 6-11z" fill="${c}"/>`;
const EYE = (x, y, c) => `<path d="M${x - 9} ${y}q9-8 18 0q-9 8-18 0z" fill="none" stroke="${c}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="3" fill="${c}"/>`;
const SUN = (x, y, c) => `<circle cx="${x}" cy="${y}" r="5" fill="${c}"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4; return `<path d="M${x + Math.cos(a) * 7.5} ${y + Math.sin(a) * 7.5}L${x + Math.cos(a) * 10.5} ${y + Math.sin(a) * 10.5}" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`; }).join('')}`;
const LBL = (txt, x, y, s = 6) => `<text x="${x}" y="${y}" font-family="Lexend,sans-serif" font-size="${s}" font-weight="600" fill="#9c8a86" text-anchor="middle" letter-spacing=".3">${txt}</text>`;

export function productSVG(id) {
  const v = (body) => `<svg viewBox="0 0 100 160" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  switch (id) {
    case 'detergente': return v(`<rect x="44" y="14" width="12" height="20" fill="#4f7ea6"/><path d="M38 14h32v-7H34z" fill="#4f7ea6"/><rect x="30" y="34" width="40" height="8" rx="2" fill="#4f7ea6"/>
      <rect x="22" y="40" width="56" height="108" rx="10" fill="#b9d5f0"/><rect x="30" y="64" width="40" height="58" rx="3" fill="#fff"/>${LBL('DETERGENTE', 50, 76, 5.4)}${DROP(50, 100, '#86b4dc')}`);
    case 'tonico': return v(`<rect x="38" y="16" width="24" height="22" rx="3" fill="#5f9c6e"/><rect x="26" y="36" width="48" height="112" rx="10" fill="#a9d6b2"/>
      <rect x="32" y="66" width="36" height="54" rx="3" fill="#fff"/>${LBL('TONICO', 50, 77)}${LEAF(50, 98, '#7cb98a')}`);
    case 'esfoliante': return v(`<rect x="38" y="16" width="24" height="22" rx="3" fill="#8c5650"/><rect x="26" y="36" width="48" height="112" rx="10" fill="#b5807a"/>
      <rect x="32" y="66" width="36" height="54" rx="3" fill="#fff"/>${LBL('ESFOLIANTE', 50, 77, 5)}${LEAF(50, 98, '#b5807a')}`);
    case 'crema': return v(`<rect x="12" y="88" width="76" height="16" rx="5" fill="#86a8d8"/><rect x="14" y="102" width="72" height="44" rx="10" fill="#e9eef6"/>
      <rect x="30" y="112" width="40" height="24" rx="3" fill="#fff"/>${LBL('CREMA', 50, 121, 5)}${DROP(50, 132, '#86a8d8')}`);
    case 'scrub': return v(`<rect x="12" y="88" width="76" height="16" rx="5" fill="#b37cc0"/><rect x="14" y="102" width="72" height="44" rx="10" fill="#e3b4e2"/>
      <rect x="30" y="112" width="40" height="24" rx="3" fill="#fff"/>${LBL('SCRUB', 50, 121, 5)}<circle cx="44" cy="129" r="2" fill="#c49ab0"/><circle cx="50" cy="131" r="2" fill="#b37cc0"/><circle cx="56" cy="128" r="2" fill="#c49ab0"/>`);
    case 'spf': return v(`<path d="M28 18h44l-4 116H32z" fill="#f6cf73"/><rect x="30" y="132" width="40" height="16" rx="3" fill="#f0bf55"/>
      ${LBL('SPF', 50, 48, 9)}${LBL('50', 50, 60, 9)}${SUN(50, 86, '#f0a53a')}`);
    case 'contorno': return v(`<path d="M30 18h40l-5 112H35z" fill="#bba8e0"/><rect x="34" y="128" width="32" height="20" rx="3" fill="#8f7bc2"/>
      <rect x="36" y="44" width="28" height="46" rx="3" fill="#fff"/>${LBL('CONTORNO', 50, 54, 4.6)}${LBL('OCCHI', 50, 61, 4.6)}${EYE(50, 76, '#8f7bc2')}`);
    case 'olio': return v(`<ellipse cx="50" cy="20" rx="9" ry="12" fill="#f6e7d8"/><rect x="40" y="28" width="20" height="18" rx="3" fill="#f6e7d8"/>
      <rect x="24" y="44" width="52" height="104" rx="12" fill="#f3b77e"/><rect x="32" y="74" width="36" height="46" rx="3" fill="#fff"/>${LBL('OLIO VISO', 50, 85, 5)}${DROP(50, 106, '#f3b77e')}`);
  }
  return v('');
}
