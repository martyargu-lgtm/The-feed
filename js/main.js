// Avvio del gioco e collegamento delle scene.
import { fitStage, el, goFullscreen, fadeToWhite } from './stage.js';
import { shower, rubEnd } from './audio.js';   // colonna sonora ed effetti sonori
import { start, setView } from './engine.js';
import { state, load, restore, resetState, clearSave } from './state.js';
import { HUD } from './hud.js';
import { Controls } from './input.js';
import { RoomView } from './views.js';
import { homeLook } from './avatar3d.js';
import { runScene0 } from './scenes/scene0.js';
import { runScene1, abortScene1 } from './scenes/scene1.js';
import { runScene2, abortScene2 } from './scenes/scene2.js';
import { runScene3, abortScene3 } from './scenes/scene3.js';
import { runScene4, abortScene4 } from './scenes/scene4.js';
import { runScene5, abortScene5 } from './scenes/scene5.js';
import { runScene6, abortScene6 } from './scenes/scene6.js';
import { runScene7, abortScene7, showEnd } from './scenes/scene7.js';
import { prewarm } from './geoclient.js';
import { runIntro, setPreTrend } from './scenes/intro.js';
import { showDays } from './scenes/days.js';

window.__booted = true;
prewarm('F');   // Giulia e personaggio femminile: preparati in sottofondo
fitStage();
start();

const hud = new HUD(document.getElementById('hud'));
const controls = new Controls(document.getElementById('controls'));
const worldEl = document.getElementById('gl');
let room = null;

function roomBackdrop() {
  room = new RoomView(homeLook(state.avatar));
  setView(room);
  worldEl.classList.add('blur');            // la stanza resta sfocata dietro a Giulia
}
// Scena 1 (bagno): parte subito, mentre lo schermo è ancora bianco
function enterRoom() {
  worldEl.classList.remove('blur');
  const bindRoom = (r) => { room = r; };
  const toEnd = () => { room = null; showEnd({ hud, controls }); };
  const toScene7 = () => { room = null; runScene7({ hud, controls, bindRoom, onDone: toEnd }); };
  const toScene6 = () => { room = null; runScene6({ hud, controls, bindRoom, onDone: toScene7 }); };
  const toScene5 = () => { room = null; runScene5({ hud, controls, bindRoom, onDone: toScene6 }); };
  const toScene4 = () => { room = null; runScene4({ hud, controls, bindRoom, onDone: toScene5 }); };
  const toScene3 = () => { room = null; runScene3({ hud, controls, bindRoom, onDone: toScene4 }); };
  const toScene2 = () => { room = null; runScene2({ hud, controls, bindRoom, onDone: toScene3 }); };
  if (state.checkpoint === 'fine') { toEnd(); return; }
  if (state.checkpoint === 'scene7') { toScene7(); return; }
  if (['scene6', 'scene6q', 'scene6p', 'scene6pq'].includes(state.checkpoint)) { toScene6(); return; }
  if (state.checkpoint === 'scene5') { toScene5(); return; }
  if (['scene4', 'scene4q'].includes(state.checkpoint)) { toScene4(); return; }
  if (state.checkpoint === 'scene3') { toScene3(); return; }
  if (['scene2', 'scene2q', 'scene2b', 'scene2bq'].includes(state.checkpoint)) { toScene2(); return; }
  runScene1({ hud, controls, bindRoom, onDone: toScene2 });
}

// pulsante casa: dalla stanza si torna alla homepage «Le tue giornate» (dopo la conferma)
hud.onPause = (on) => { if (room) room.paused = on || !room.controls; };
hud.onHome = () => fadeToWhite(() => {
  abortScene1(); abortScene2(); abortScene3(); abortScene4(); abortScene5(); abortScene6(); abortScene7();
  controls.setLabels(); controls.onAct = null;
  hud.show(false); controls.show(false);
  document.querySelector('.rec')?.remove();
  if (room) { room.paused = true; room.onTick = null; room.extraTick = null; }
  room = null; setView(null); worldEl.classList.remove('blur');
  goHome();
});

// homepage «Le tue giornate» dal pulsante casa: GIOCA riprende la partita dall'ultimo salvataggio
function goHome() {
  shower(false); rubEnd();   // si spengono i suoni della skincare rimasti accesi
  const saved = load();
  if (!saved) { splash(true); return; }          // nessuna partita salvata: si torna alla premessa
  restore(saved);
  setPreTrend(false);
  if (state.checkpoint === 'fine') { showDays({ done: true }); return; }
  showDays().then(() => fadeToWhite(() => { document.getElementById('ui').innerHTML = ''; enterRoom(); }));
}

// logo → caricamento → premessa (INIZIA / CONTINUA PARTITA). Dal pulsante "casa" si torna subito alla premessa.
async function splash(short = false) {
  const saved = load();
  const a = await runIntro(saved, { short });
  goFullscreen();
  if (a === 'cont') {
    restore(saved);
    setPreTrend(false);
    if (state.checkpoint === 'fine') { await fadeToWhite(() => enterRoom()); return; }
    // si riparte dalla homepage «Le tue giornate»
    let home;
    await fadeToWhite(() => { home = showDays(); });
    await home;
    await fadeToWhite(() => { document.getElementById('ui').innerHTML = ''; enterRoom(); });
  } else {
    clearSave(); resetState();
    fadeToWhite(() => { runScene0({ enterRoom, roomBackdrop }); });
  }
}
splash();
