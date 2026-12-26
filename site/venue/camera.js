// Kamera og visninger: oversikt, ovenfra, gå rundt og utsiden.
import * as THREE from 'three';
import { EYE_HEIGHT, ROOM, GROUND, clamp } from './config.js';
import { groundHeight } from './ground.js';
import { drapeGroup } from './room.js';
import { renderer, scene, camera, skyLight, sun, windowLight, roofGroup, guideGroup, exteriorGroup } from './stage.js';
import { state, selected } from './store.js';
import { TYPES } from './config.js';
import { ui, HELP } from './ui.js';

export let view = 'orbit';
// To kamerastillinger: én for rommet (uten yttervegger) og én for utsiden.
export const cameras = {
  orbit: { target: new THREE.Vector3(-3, 0.6, 0), radius: 29, theta: 0.3, phi: 0.9 }, // Litt til venstre, siden panelet dekker venstre kant
  outside: { target: new THREE.Vector3(15, 0.3, 0), radius: 27, theta: 1.3, phi: 1.22 }, // Fra tunet mot låvedøra
  table: { target: new THREE.Vector3(0, 0.85, 0), radius: 2.6, theta: 0.6, phi: 1.05 }, // Tett på ett bord
};
export let orbit = cameras.orbit;
export const walk = { x: ROOM.length / 2 - 1.5, z: 0.1, yaw: Math.PI / 2, pitch: 0.02, ground: 0 }; // Innenfor låvedøra, vendt inn i rommet
export const keys = new Set();

// Man kan gå fritt, også gjennom veggene og ut på tunet.
export function clampWalk() {
  walk.x = clamp(walk.x, GROUND.minX, GROUND.maxX);
  walk.z = clamp(walk.z, GROUND.minZ, GROUND.maxZ);
}

// Ytterveggene vises utenfra og når man går. Tak og pynt skjules ovenfra,
// og rutenett og tekst vises bare i oversikten og ovenfra.
export function updateVisibility() {
  const outside = view === 'walk' || view === 'outside';
  const close = view === 'table';
  exteriorGroup.visible = outside;
  roofGroup.visible = ui.roof.checked && view !== 'top';
  guideGroup.visible = !outside && !close;
  if (drapeGroup) drapeGroup.visible = view === 'walk' || close;
  scene.background.set(outside ? 0xcfe3f2 : 0xe9e4d8);
  // Inne i rommet skal lyset komme fra lamper og vinduer, ikke fra en sol rett ovenfra.
  const inside = view === 'walk' || close;
  // Dempet og varmt som i gårdens video, der lyslenkene gir det meste av lyset.
  skyLight.intensity = inside ? 0.2 : 1.0;
  sun.intensity = inside ? 0.06 : 0.9;
  windowLight.intensity = inside ? 12 : 60;
  renderer.toneMappingExposure = close ? 1.15 : inside ? 0.9 : 1.0; // litt lysere tett på, så dekketøyet synes
}

export function setView(next) {
  view = next;
  for (const button of ui.viewButtons) button.setAttribute('aria-pressed', String(button.dataset.view === view));
  ui.help.textContent = HELP[view];
  camera.fov = view === 'walk' ? 68 : view === 'table' ? 42 : 55;
  camera.updateProjectionMatrix();
  if (view !== 'walk') orbit = view === 'outside' ? cameras.outside : view === 'table' ? cameras.table : cameras.orbit;
  if (view === 'table') focusTable(selected);
  if (view === 'top') {
    orbit.theta = 0;
    orbit.radius = Math.max(ROOM.width / 1.04, ROOM.length / (1.04 * camera.aspect)) * 1.45;
    orbit.target.set(-3, 0, 0);
  }
  updateVisibility();
}

// Sikter «Bord»-visningen mot ett bord: det valgte, ellers et rundt bord, ellers det første som har plasser.
export function focusTable(index) {
  let table = index === null ? null : state.tables[index];
  if (!table || TYPES[table.type].outdoor) table = state.tables.find((t) => t.type === 'round') || state.tables.find((t) => t.seats > 0) || state.tables[0];
  if (!table) return;
  cameras.table.target.set(table.x, 0.85, table.z);
  cameras.table.radius = table.type === 'round' ? 2.6 : 3.4;
}

export function updateCamera() {
  if (view === 'walk') {
    walk.ground += (groundHeight(walk.x, walk.z) - walk.ground) * 0.2; // myk overgang på låvebrua
    camera.position.set(walk.x, EYE_HEIGHT + walk.ground, walk.z);
    camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
    return;
  }
  const phi = view === 'top' ? 0.001 : orbit.phi;
  const { target, radius, theta } = orbit;
  camera.position.set(
    target.x + radius * Math.sin(phi) * Math.sin(theta),
    target.y + radius * Math.cos(phi),
    target.z + radius * Math.sin(phi) * Math.cos(theta),
  );
  camera.up.set(0, 1, 0);
  camera.lookAt(target);
}

export function pan(dx, dy) {
  const scale = orbit.radius * 0.0016;
  const { theta } = orbit;
  orbit.target.x = clamp(orbit.target.x + (-Math.cos(theta) * dx - Math.sin(theta) * dy) * scale, GROUND.minX, GROUND.maxX);
  orbit.target.z = clamp(orbit.target.z + (Math.sin(theta) * dx - Math.cos(theta) * dy) * scale, GROUND.minX, GROUND.maxX);
}

export function zoom(factor) {
  orbit.radius = clamp(orbit.radius * factor, view === 'table' ? 0.5 : 2, view === 'table' ? 8 : 120);
}
