// Bordplanlegger for låven på Lerflaten gård.
// Rommet og de faste tingene er tegnet etter gårdens oversiktskart (30 x 10 m).
// Utseendet (tømmervegger, skråtak med bjelker, lyslenker, hvite draperinger)
// er tegnet etter bildene deres. Oppsettet lagres i nettleseren og i lenken (etter #).
//
// Koden er delt slik:
//   config.js    faste mål, bordtyper og gårdens eksempeloppsett
//   store.js     oppsettet og lagringen av det
//   stage.js     scenen, lys, materialer og byggeklosser (textures.js tegner treverket)
//   room.js      låven inne og ute        ground.js   tunet og låvebrua
//   fixed.js     det som står fast i lokalet (models.js og assets.js henter møbler og bilder)
//   tables.js    bord, stoler og løse ting
//   looks/       én fil per stil          decor.js    pyntebitene stilene bruker
//   places.js    navngitte plasser stilene kan sette pynt på
//   added.js     lista over det som er lagt til
//   ui.js, panel.js, camera.js, input.js   panelet, visningene og styringen
// Denne fila starter det hele.
import { loadAssets } from './assets.js';
import { view, walk, setView, updateCamera } from './camera.js';
import { AREAS } from './config.js';
import { TABLE_PIECES, ROOM_PIECES, rebuildLook } from './decor.js';
import { buildFixed } from './fixed.js';
import { buildGround } from './ground.js';
import { moveWalk } from './input.js';
import { updateCount } from './panel.js';
import { PLACES } from './places.js';
import { buildRoom } from './room.js';
import { snapshot } from './snapshot.js';
import { renderer, scene, camera, tableMeshes } from './stage.js';
import { state } from './store.js';
import { rebuildTables, clampToRoom } from './tables.js';
import { ui } from './ui.js';
import { LOOKS } from './looks/index.js';
import { validateLooks } from './looks/validate.js';

// Starter modellen, tegner den, og holder den i gang.
function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / Math.max(1, height);
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

let last = performance.now();
function frame(now) {
  const seconds = Math.min(0.1, (now - last) / 1000);
  last = now;
  moveWalk(seconds);
  updateCamera();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// Feil i en stil (en pyntebit eller plass som ikke finnes) meldes i konsollen.
const problems = validateLooks(LOOKS, {
  tablePieces: Object.keys(TABLE_PIECES),
  roomPieces: Object.keys(ROOM_PIECES),
  places: Object.keys(PLACES),
  areas: AREAS.map((area) => area.id),
});
for (const problem of problems) console.error(problem);

state.tables.forEach(clampToRoom);
ui.height.value = state.height;
buildRoom();
buildFixed();
buildGround();
rebuildTables();
rebuildLook();
resize();
setView('orbit');
updateCount();
const ready = loadAssets();
requestAnimationFrame(frame);

// Gjør tilstanden tilgjengelig for feilsøking i konsollen, og for kontrollen som kjøres uten 3D.
window.venue = { get state() { return state; }, get view() { return view; }, camera, walk, tables: tableMeshes, scene, ready, snapshot, problems, frame };
