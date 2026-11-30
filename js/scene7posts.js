// SCENA 7 – I post dei «momenti non vissuti» (Post 1–4 dell'utente), ricreati in 3D:
// ogni foto è una vera inquadratura 3D degli ambienti del gioco con i personaggi, renderizzata una volta in un canvas proprio.
import { Renderer, Camera, Node } from './m3d.js';
import { Avatar3D } from './avatar3d.js';
import { SelfieBust } from './bust.js';
import { buildBar, foodModel, isDrink } from './scene2world.js';
import { buildPark } from './scene3world.js';
import { buildShop } from './scene5world.js';
import { NK, buildNonnaKitchen, teglia, lasagnaFill, lasagnaSlice, dinnerPlate, waterGlass, cutlery } from './scene6world.js';
import { NPC } from './scenes/scene2.js';
import { ALBERTO } from './scenes/scene3.js';
import { COMMESSA } from './scenes/scene5.js';
import { NONNA, MATILDE } from './scenes/scene6.js';

// i quattro momenti (ordine del feed come nei Post 1–4); id = personaggio che si sblocca vivendo quel momento
export const MOMENTS = [
  { id: 'alice', user: 'zgio_', icon: NPC.giorgia, place: 'Bar del centro', liker: 'alice_07', likerIcon: NPC.alice, caption: '', render: barPost,
    who: 'Alice', memory: 'Colazione al bar', friend: NPC.alice },
  { id: 'alberto', user: 'albi49_', icon: ALBERTO, iconOpts: { dist: 1.3, y: 1.55, fov: 25 }, place: 'Parco della cittadella', liker: 'zgio_', likerIcon: NPC.giorgia, caption: 'Corsetta al parco', render: parkPost,
    who: 'Alberto', memory: 'Corsa al parco', friend: ALBERTO },
  { id: 'commessa', user: 'zgio_', icon: NPC.giorgia, place: 'Atelier Blanche', liker: 'chiastyle_', likerIcon: COMMESSA, caption: 'Shopping time!', render: shopPost,
    who: 'La commessa', memory: 'Shopping in negozio', friend: COMMESSA },
  { id: 'matilde', user: 'matileiorii', icon: MATILDE, iconOpts: { dist: 1.0, y: 1.5, fov: 25 }, place: 'Casa della nonna', liker: 'franci__', likerIcon: null, caption: 'Lasagne con la nonna', render: nonnaPost,
    who: 'Matilde', memory: 'Cena in famiglia', friend: MATILDE },
];

// rende una scena 3D (livello + personaggi) in un'immagine quadrata
async function shoot({ level, actors, cam, size = 640, lights = null }) {
  const cv = document.createElement('canvas');
  const r = new Renderer(cv, { clear: level.clear || '#faedea', shadowSize: 1024 });
  r.setSize(size, size, 1);
  if (level.shadowBox) r.shadowBox = level.shadowBox;
  if (lights) Object.assign(r.lights, lights(r.lights));
  const root = new Node(); root.add(level.root);
  const avs = actors.map(({ cfg }) => { const a = new Avatar3D(cfg, { faceRes: 1024 }); root.add(a.root); return a; });
  await Promise.all(avs.map(a => a.ready));
  actors.forEach((p, i) => p.place(avs[i]));
  for (let k = 0; k < 4; k++) avs.forEach(a => a.update(k ? 0.3 : 0));
  const c = new Camera(cam.fov); c.position = cam.pos; c.target = cam.target;
  r.render(root, c);
  const url = cv.toDataURL('image/jpeg', 0.88);
  r.dispose();
  return url;
}
const stand = (pos, yaw, pose = null) => (a) => { a.root.position = pos.slice(); a.root.rotation = [0, yaw, 0]; a.setPose(pose); a.walk = 0; };

// Post 1 – Giorgia e Alice fanno colazione al bar (sedute al tavolino del dehors)
function barPost() {
  const L = buildBar(), S = L.seats, T = L.table;
  const seat = (s) => (a) => { a.root.position = s.pos.slice(); a.root.position[1] += 0.8 - a.legs[0].hip.rest[1]; a.root.rotation = [0, s.yaw, 0]; a.sit = 1; a.setPose('sideDown'); };
  // sul tavolino le loro colazioni (come al bar della Scena 2)
  for (const [who, ids] of [['giorgia', ['cappuccino', 'briocheCioccolato']], ['alice', ['te', 'biscotti']]]) for (const id of ids) {
    const s = S[who], dx = s.pos[0] - T[0], dz = s.pos[2] - T[2], d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d, side = (isDrink(id) ? 1 : -1) * 0.1;
    const f = foodModel(id); f.node.position = [T[0] + ux * 0.24 - uz * side, L.tableH, T[2] + uz * 0.24 + ux * side]; L.root.add(f.node);
  }
  const cx = (S.giorgia.pos[0] + S.alice.pos[0]) / 2;
  return shoot({ level: L, actors: [{ cfg: NPC.giorgia, place: seat(S.giorgia) }, { cfg: NPC.alice, place: seat(S.alice) }],
    cam: { pos: [cx + 0.3, 1.66, T[2] + 0.95], target: [cx + 0.02, 1.4, T[2] - 0.55], fov: 44 } });
}
// Post 2 – Alberto al parco dopo la corsa (in piedi davanti alla panchina, il laghetto dietro)
function parkPost() {
  const L = buildPark(), BZ = L.benchZ, bx = 1.95;
  return shoot({ level: L, actors: [{ cfg: ALBERTO, place: stand([bx - 0.45, 0, BZ + 0.75], 0.1) }],
    cam: { pos: [bx - 0.3, 1.2, BZ + 3.3], target: [bx - 0.3, 0.98, BZ + 0.2], fov: 42 } });
}
// Post 3 – Giorgia è andata comunque a fare shopping (con la commessa, davanti allo specchio dell'Atelier)
function shopPost() {
  const L = buildShop();
  return shoot({ level: L, actors: [{ cfg: COMMESSA, place: stand([-0.4, 0, -1.95], 0.12) }, { cfg: NPC.giorgia, place: stand([0.42, 0, -1.72], -0.55) }],
    cam: { pos: [0.02, 1.38, 0.75], target: [0.02, 1.12, -1.9], fov: 44 } });
}
// Post 4 – la nonna e la cugina Matilde a tavola con le lasagne
function nonnaPost() {
  const L = buildNonnaKitchen(), T = NK.table, TH = NK.TH;
  const seats = [[T[0] - 0.3, 0, -0.33], [T[0] + 0.3, 0, -0.33]];
  for (const p of seats) {
    const pl = dinnerPlate(); pl.position = [p[0], TH + 0.002, 0.03]; L.root.add(pl);
    const sl = lasagnaSlice(); sl.position = [p[0], TH + 0.012, 0.03]; L.root.add(sl);
    const cu = cutlery(); cu.position = [p[0], TH + 0.002, 0.03]; L.root.add(cu);
    const gl = waterGlass(); gl.position = [p[0] - 0.17, TH + 0.002, 0.17]; L.root.add(gl);
  }
  const tray = new Node(); tray.add(teglia()); tray.add(lasagnaFill(1)); tray.position = [T[0], TH + 0.002, 0.45]; L.root.add(tray);
  const sit = (p, top, h) => (a) => { a.root.position = [p[0], top - h, p[2]]; a.root.rotation = [0, 0, 0]; a.sit = 1; a.walk = 0; a.setPose(null); };
  const fy = NK.SEAT + 0.75;
  return shoot({ level: L, actors: [{ cfg: NONNA, place: sit(seats[0], 1.4, 1.58) }, { cfg: MATILDE, place: sit(seats[1], 1.42, 1.64) }],
    cam: { pos: [T[0], fy + 0.08, 1.38], target: [T[0], fy - 0.1, -0.33], fov: 40 } });
}

// selfie della protagonista con un personaggio conosciuto (la stessa polaroid «Nuova conoscenza!» del gioco)
export async function selfieCanvas(meCfg, friendCfg, size = 360, bgUrl = null) {
  const cv = document.createElement('canvas');
  // REVISIONE (30/11 bis): con lo sfondo della scena in cui è stata scattata, i due personaggi si disegnano su fondo trasparente
  const bgImg = bgUrl ? await new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = bgUrl; }) : null;
  const b = new SelfieBust(cv, meCfg, friendCfg, { w: size, h: size, bg: bgImg ? null : '#f6dfe1', live: false });
  await b.ready; b.draw(0);
  const out = document.createElement('canvas'); out.width = size; out.height = size;
  if (bgImg) out.getContext('2d').drawImage(bgImg, 0, 0, size, size);
  out.getContext('2d').drawImage(cv, 0, 0);
  b.dispose();
  return out;
}
