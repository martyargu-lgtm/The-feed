// QUESTIONARIO dell'esperta Laura (Scena 2): interfaccia dedicata a schermo intero, una domanda alla volta.
// Fig. 2–5 questionario. Sotto la prima domanda si vede, in 3D, la colazione appena ordinata.
import { el, wait } from '../stage.js';
import { Stage3D } from '../overlay3d.js';
import { foodModel } from '../scene2world.js';
import { mesh, mat, lathe } from '../m3d.js';

const FREQ = ['Ogni giorno', 'Qualche volta a settimana', 'Raramente', 'Mai'];
const IDEAL = ['Veloce e pratica', 'Buona e golosa', 'Sana e nutriente', 'Estetica e curata'];

export async function runQuestionnaire(root, { order = [] } = {}) {
  const scr = el('<div class="screen quiz"></div>');
  root.appendChild(scr);
  const answers = {};
  const page = (html) => { scr.innerHTML = `<div class="qz pop">${html}</div>`; return scr.querySelector('.qz'); };
  const choose = (title, opts, { show3d = false } = {}) => new Promise((res) => {
    const p = page(`<h1 class="qz-title">${title}</h1>
      <div class="qz-opts">${opts.map((o, i) => `<button class="qz-opt" data-i="${i}">${o}</button>`).join('')}</div>
      <button class="btn qz-go ghost">CONTINUA</button>`);
    let st = null;
    if (show3d && order.length) st = food3d(scr, p.querySelector('.qz-opts'), order);
    let sel = null; const go = p.querySelector('.qz-go');
    p.querySelectorAll('.qz-opt').forEach(b => b.onclick = () => {
      sel = +b.dataset.i; p.querySelectorAll('.qz-opt').forEach(x => x.classList.toggle('sel', x === b));
      if (go.classList.contains('ghost')) go.classList.add('pop'); go.classList.remove('ghost');
    });
    go.onclick = () => { if (sel === null) return; st?.dispose(); res(opts[sel]); };
  });
  const write = (title, placeholder) => new Promise((res) => {
    const p = page(`<h1 class="qz-title">${title}</h1>
      <input class="field qz-in" type="text" maxlength="140" autocomplete="off" enterkeyhint="done" placeholder="${placeholder}">
      <button class="btn qz-go ghost">CONTINUA</button>`);
    const inp = p.querySelector('input'), go = p.querySelector('.qz-go');
    setTimeout(() => inp.focus({ preventScroll: true }), 60);
    inp.oninput = () => { const ok = !!inp.value.trim(); if (ok && go.classList.contains('ghost')) go.classList.add('pop'); go.classList.toggle('ghost', !ok); };
    const done = () => { const v = inp.value.trim(); if (!v) return; inp.blur(); res(v); };
    go.onclick = done; inp.onkeydown = (e) => { if (e.key === 'Enter') done(); };
  });

  // DOMANDA 1
  answers.abituale = await choose('Questa colazione è abituale per te?', ['Sì', 'No'], { show3d: true });
  // DOMANDA 2 (dipende dalla risposta)
  if (answers.abituale === 'Sì') answers.frequenza = await choose('Con quale frequenza consumi questa colazione?', FREQ);
  else answers.colazioneAbituale = await write('Qual è, invece, la tua colazione abituale?', 'Inserisci la tua colazione abituale');
  // DOMANDA 3 (per tutti)
  answers.ideale = await choose('Quale di queste caratteristiche descrive meglio la tua colazione ideale?', IDEAL);
  // fine del questionario
  scr.innerHTML = '';
  await wait(200);
  return answers;
}

// la colazione ordinata, in 3D, ai lati delle risposte (solo nello spazio azzurro: mai sopra alla domanda o ai pulsanti)
function food3d(screen, opts, order) {
  const st = new Stage3D(screen, { className: 'stage3d qz-food' });
  const sr = document.getElementById('stage').getBoundingClientRect(), k = sr.width / 1920, r = opts.getBoundingClientRect();
  const cy = (r.top + r.height / 2 - sr.top) / k, left = (r.left - sr.left) / k, right = (r.right - sr.left) / k;
  const items = [], n = order.length;
  order.forEach((id, i) => {
    const f = foodModel(id);
    // piatto grigio sotto ogni alimento: sul fondo azzurro i piatti bianchi non si vedevano
    f.node.add(mesh(lathe([[0, -0.006], [0.1, -0.006], [0.112, 0.004], [0.118, 0.012], [0.112, 0.014], [0.1, 0.004], [0, 0.002]], 40), mat('#9b9696', { rough: 0.45, spec: 0.25, shin: 40 })).at(0, -0.004, 0));
    const sideL = i % 2 === 0, row = Math.floor(i / 2), rows = Math.ceil(n / 2);
    const px = sideL ? left - 230 : right + 230, py = cy + (row - (rows - 1) / 2) * 190 + 40;
    f.node.position = st.at(px, py); f.node.scale = [15, 15, 15];
    st.root.add(f.node); items.push(f.node);
  });
  let t = 0;
  st.ticks.add((dt) => { t += dt; items.forEach((it, i) => { it.rotation = [0.38, t * 0.6 + i, 0]; }); });
  return st;
}

// questionario a scelta singola con una lista di domande { key, title, opts } (es. esito B della Scena 2)
export async function runChoiceQuiz(root, questions) {
  const scr = el('<div class="screen quiz"></div>');
  root.appendChild(scr);
  const answers = {};
  for (const q of questions) {
    answers[q.key] = await new Promise((res) => {
      scr.innerHTML = `<div class="qz pop"><h1 class="qz-title">${q.title}</h1>
        <div class="qz-opts">${q.opts.map((o, i) => `<button class="qz-opt" data-i="${i}">${o}</button>`).join('')}</div>
        <button class="btn qz-go ghost">CONTINUA</button></div>`;
      const p = scr.querySelector('.qz'), go = p.querySelector('.qz-go'); let sel = null;
      p.querySelectorAll('.qz-opt').forEach(b => b.onclick = () => {
        sel = +b.dataset.i; p.querySelectorAll('.qz-opt').forEach(x => x.classList.toggle('sel', x === b));
        if (go.classList.contains('ghost')) go.classList.add('pop'); go.classList.remove('ghost');
      });
      go.onclick = () => { if (sel !== null) res(q.opts[sel]); };
    });
  }
  scr.innerHTML = '';
  await wait(200);
  return answers;
}
