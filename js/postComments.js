// Commenti che compaiono accanto a un post pubblicato (come nello shopping): il tono segue il risultato del post.
import { el, wait } from './stage.js';
import { g } from './state.js';

const USERS = ['giorgia', 'marta_style', 'sofi.cln', 'bea_daily', 'luca.fit', 'ale.green', 'vale.glow'];
// level: 'alta' | 'media' | 'bassa'
export const COMMENTS = {
  skincare: {
    alta: ['Pelle glow, adoro!', 'Mi passi la tua routine?', 'Che luminosità!'],
    media: ['Carina la routine', 'Io aggiungerei una crema idratante'],
    bassa: ["Mmh, la pelle sembra un po' stressata…"],
  },
  bowl: {
    alta: ['Identica a quella di Giulia!', 'Troppo aesthetic questa bowl', 'Ricetta please!'],
    media: ['Carina, ma manca qualcosa…', 'Quasi uguale a quella virale!'],
    bassa: ['Non sembra proprio la bowl virale…'],
  },
  pilates: {
    alta: ['Che forma!', () => `Pose perfette, ${g('brava', 'bravo', 'brav*')}!`, 'Domani mi alleno con te?'],
    media: ['Dai che migliori!', 'Bella sessione'],
    bassa: ['La postura non è proprio perfetta…'],
  },
  pranzo: {
    alta: ['Super aesthetic!', 'Che colori!', 'Voglio la ricetta'],
    media: ['Carino questo toast', 'Un po’ meno aesthetic del solito'],
    bassa: ['Mmh… non proprio instagrammabile'],
  },
  poke: {
    alta: ['Identica a quella di Giulia!', 'La poke virale perfetta', 'Ricetta please!'],
    media: ['Carina, ma non è proprio quella di Giulia…', 'Quasi uguale a quella virale!'],
    bassa: ['Mmh… non sembra la poke virale'],
  },
  outfit: {
    alta: ['Look super clean, adoro!', 'Colori neutri perfetti', 'Dove hai preso la borsa?'],
    media: ['Carino, ma non proprio clean girl', 'Mi piace la borsa'],
    bassa: ['Mmh, questo look è un po’ troppo colorato…'],
  },
};
export const levelOf = (k) => (k >= 0.75 ? 'alta' : k >= 0.4 ? 'media' : 'bassa');

// mostra i commenti uno dopo l'altro sul lato destro del post
export async function postComments(parent, kind, level, { left = 1420, top = 330, gap = 450 } = {}) {
  const list = COMMENTS[kind]?.[level] || [];
  const off = { skincare: 0, bowl: 1, pilates: 3, pranzo: 2, outfit: 0, poke: 4 }[kind] || 0;
  for (const [i, c] of list.entries()) {
    const text = typeof c === 'function' ? c() : c, who = USERS[(i + off) % USERS.length];
    parent.appendChild(el(`<div class="post-comment pop" style="left:${left}px;top:${top + i * 118}px"><b>@${who}</b> ${text}</div>`));
    await wait(gap);
  }
}
