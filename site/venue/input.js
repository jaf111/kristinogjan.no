// Mus, berøring og tastatur: velge og dra bord, snu og flytte utsnittet, gå rundt.
import * as THREE from 'three';
import { view, orbit, walk, keys, clampWalk, pan, zoom, focusTable } from './camera.js';
import { clamp, snap } from './config.js';
import { groundHeight } from './ground.js';
import { rotateSelected, deleteSelected } from './panel.js';
import { propGroups, selectedProp, selectProp, moveProp } from './props.js';
import { canvas, camera, tableMeshes } from './stage.js';
import { save, state, select, selected } from './store.js';
import { placeTable, clampToRoom, updateSelection } from './tables.js';

export const raycaster = new THREE.Raycaster();
export const pointerNdc = new THREE.Vector2();
export const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
export const hitPoint = new THREE.Vector3();
export const pointers = new Map();
export let gesture = null;

export function setRay(event) {
  const rect = canvas.getBoundingClientRect();
  pointerNdc.set(
    ((event.clientX - rect.left) / rect.width) * 2 - 1,
    -((event.clientY - rect.top) / rect.height) * 2 + 1,
  );
  raycaster.setFromCamera(pointerNdc, camera);
}

export function pickTable(event) {
  setRay(event);
  const hit = raycaster.intersectObjects(tableMeshes, true)[0];
  if (!hit) return null;
  let object = hit.object;
  while (object && object.userData.index === undefined) object = object.parent;
  return object ? object.userData.index : null;
}

// Møbelet under pekeren, av dem som kan flyttes.
export function pickProp(event) {
  setRay(event);
  const hit = raycaster.intersectObjects(propGroups, true)[0];
  if (!hit) return null;
  let object = hit.object;
  while (object && !object.userData.prop) object = object.parent;
  return object || null;
}

// Punktet på bakken under pekeren. Bakken har ulik høyde inne, på låvebrua og på tunet,
// så punktet finnes ved å prøve seg fram mot riktig høyde.
export function floorPoint(event) {
  setRay(event);
  let height = 0;
  let point = null;
  for (let i = 0; i < 4; i++) {
    floorPlane.constant = -height;
    if (!raycaster.ray.intersectPlane(floorPlane, hitPoint)) break;
    point = hitPoint.clone();
    const next = groundHeight(point.x, point.z);
    if (Math.abs(next - height) < 0.01) break;
    height = next;
  }
  floorPlane.constant = 0;
  return point;
}

canvas.addEventListener('contextmenu', (event) => event.preventDefault());

canvas.addEventListener('pointerdown', (event) => {
  canvas.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    gesture = { mode: 'pinch', distance: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
    return;
  }

  // Et møbel som er valgt med dobbeltklikk kan dras. Ellers gjelder klikket bord eller utsnittet.
  const prop = event.button === 0 && !event.shiftKey ? selectedProp() : null;
  const index = event.button === 0 && !event.shiftKey ? pickTable(event) : null;
  if (prop && pickProp(event) === prop) {
    const point = floorPoint(event);
    gesture = {
      mode: 'prop',
      prop,
      offsetX: point ? prop.position.x - point.x : 0,
      offsetZ: point ? prop.position.z - point.z : 0,
      moved: false,
    };
  } else if (index !== null && view !== 'table' && (view !== 'walk' || index === selected)) {
    // I «Gå rundt» må bordet være valgt med dobbeltklikk før det kan dras, så et vanlig drag bare ser rundt.
    select(index);
    updateSelection();
    const point = floorPoint(event);
    const table = state.tables[index];
    gesture = {
      mode: 'table',
      index,
      offsetX: point ? table.x - point.x : 0,
      offsetZ: point ? table.z - point.z : 0,
      moved: false,
    };
  } else {
    const wantsPan = event.button === 2 || event.shiftKey || view === 'top';
    gesture = { mode: wantsPan && view !== 'walk' ? 'pan' : 'look', moved: false };
  }
  canvas.classList.add('is-dragging');
});

canvas.addEventListener('pointermove', (event) => {
  const previous = pointers.get(event.pointerId);
  if (!previous || !gesture) return;
  const dx = event.clientX - previous.x;
  const dy = event.clientY - previous.y;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

  if (gesture.mode === 'pinch' && pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const distance = Math.hypot(a.x - b.x, a.y - b.y);
    const cx = (a.x + b.x) / 2;
    const cy = (a.y + b.y) / 2;
    if (view !== 'walk') {
      if (gesture.distance > 0 && distance > 0) zoom(gesture.distance / distance);
      pan(cx - gesture.cx, cy - gesture.cy);
    }
    Object.assign(gesture, { distance, cx, cy });
    return;
  }

  if (Math.abs(dx) + Math.abs(dy) > 0) gesture.moved = true;

  if (gesture.mode === 'table') {
    const point = floorPoint(event);
    if (!point) return;
    const table = state.tables[gesture.index];
    table.x = snap(point.x + gesture.offsetX);
    table.z = snap(point.z + gesture.offsetZ);
    clampToRoom(table);
    placeTable(gesture.index);
  } else if (gesture.mode === 'prop') {
    const point = floorPoint(event);
    if (!point) return;
    moveProp(gesture.prop, snap(point.x + gesture.offsetX), snap(point.z + gesture.offsetZ));
  } else if (gesture.mode === 'pan') {
    pan(dx, dy);
  } else if (view === 'walk') {
    walk.yaw -= dx * 0.004;
    walk.pitch = clamp(walk.pitch - dy * 0.004, -1.2, 1.2);
  } else {
    orbit.theta -= dx * 0.006;
    orbit.phi = clamp(orbit.phi - dy * 0.006, 0.15, 1.5);
  }
});

export function endPointer(event) {
  if (!pointers.has(event.pointerId)) return;
  pointers.delete(event.pointerId);
  if (!gesture) return;
  if (gesture.mode === 'table') {
    if (gesture.moved) save();
  } else if (gesture.mode === 'prop') {
    if (gesture.moved) { save(); updateSelection(); }
  } else if (gesture.mode !== 'pinch' && !gesture.moved && event.type === 'pointerup') {
    // I «Bord»-visningen flytter et klikk på et annet bord blikket dit. Ellers fjerner et klikk valget.
    const hit = view === 'table' ? pickTable(event) : null;
    selectProp(null);
    select(hit);
    if (hit !== null) focusTable(hit);
    updateSelection();
  }
  if (pointers.size === 0) {
    gesture = null;
    canvas.classList.remove('is-dragging');
  } else if (gesture.mode === 'pinch') {
    gesture = { mode: view === 'top' ? 'pan' : 'look', moved: true };
  }
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  if (view === 'walk') {
    const step = -Math.sign(event.deltaY) * 0.5;
    walk.x += -Math.sin(walk.yaw) * step;
    walk.z += -Math.cos(walk.yaw) * step;
    clampWalk();
  } else {
    zoom(Math.exp(event.deltaY * 0.0012));
  }
}, { passive: false });

canvas.addEventListener('dblclick', (event) => {
  // Dobbeltklikk på et møbel velger det. I «Gå rundt» velges også bord slik.
  const prop = pickProp(event);
  const index = view === 'walk' ? pickTable(event) : null;
  if (prop) {
    select(null);
    selectProp(prop.userData.prop.id);
    updateSelection();
  } else if (index !== null) {
    selectProp(null);
    select(index);
    updateSelection();
  }
});

window.addEventListener('keydown', (event) => {
  if (event.target instanceof HTMLInputElement) return;
  const key = event.key.toLowerCase();
  const chosen = selected !== null || selectedProp() !== null;
  if (key === 'r') rotateSelected();
  // Når noe er valgt, roterer piltastene det i stedet for å snu kameraet.
  else if (chosen && (key === 'arrowleft' || key === 'arrowright')) {
    rotateSelected(key === 'arrowleft' ? 15 : -15);
    event.preventDefault();
  }
  else if (key === 'delete' || key === 'backspace') deleteSelected();
  else if (key === 'escape') { select(null); selectProp(null); updateSelection(); }
  else if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
    keys.add(key);
    if (key.startsWith('arrow')) event.preventDefault();
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());

export function moveWalk(seconds) {
  if (view !== 'walk' || keys.size === 0) return;
  const forward = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
  const strafe = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
  const turn = (keys.has('arrowleft') ? 1 : 0) - (keys.has('arrowright') ? 1 : 0);
  walk.yaw += turn * 1.8 * seconds;
  const speed = 2.5 * seconds;
  walk.x += (-Math.sin(walk.yaw) * forward + Math.cos(walk.yaw) * strafe) * speed;
  walk.z += (-Math.cos(walk.yaw) * forward - Math.sin(walk.yaw) * strafe) * speed;
  clampWalk();
}
