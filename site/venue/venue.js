// Bordplanlegger for lokalet. Alt lagres i nettleseren og i lenken (etter #).
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const STORAGE_KEY = 'venue-layout-v1';
const EYE_HEIGHT = 1.65;
const SNAP = 0.1;

// Bordtyper. Mål i meter.
const TYPES = {
  round: { code: 0, label: 'Rundt bord', seats: 8, radius: 0.75, reach: 1.25 },
  long: { code: 1, label: 'Langbord', seats: 8, width: 2.4, depth: 0.8, reach: 1.3 },
};
const TYPE_BY_CODE = ['round', 'long'];

// Foreløpige mål. Byttes ut når de riktige målene er kjent.
function defaultState() {
  return {
    room: { length: 18, width: 9, height: 3.5 },
    tables: [
      { type: 'long', x: 0, z: -3.2, rot: 0 },
      { type: 'round', x: -5.5, z: -0.3, rot: 0 },
      { type: 'round', x: -1.8, z: 0.2, rot: 0 },
      { type: 'round', x: 1.8, z: 0.2, rot: 0 },
      { type: 'round', x: 5.5, z: -0.3, rot: 0 },
      { type: 'round', x: -3.6, z: 2.9, rot: 0 },
      { type: 'round', x: 3.6, z: 2.9, rot: 0 },
    ],
  };
}

// ---------- Lagring ----------

function encode(state) {
  const compact = {
    r: [state.room.length, state.room.width, state.room.height],
    t: state.tables.map((t) => [TYPES[t.type].code, round2(t.x), round2(t.z), Math.round(t.rot)]),
  };
  return btoa(JSON.stringify(compact)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decode(text) {
  try {
    const json = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
    const c = JSON.parse(json);
    const [length, width, height] = c.r.map(Number);
    const tables = c.t.map(([code, x, z, rot]) => ({
      type: TYPE_BY_CODE[code] || 'round',
      x: Number(x) || 0,
      z: Number(z) || 0,
      rot: Number(rot) || 0,
    }));
    if (![length, width, height].every(Number.isFinite)) return null;
    return {
      room: {
        length: clamp(length, 4, 60),
        width: clamp(width, 3, 40),
        height: clamp(height, 2, 12),
      },
      tables: tables.slice(0, 200),
    };
  } catch {
    return null;
  }
}

function loadState() {
  const fromHash = location.hash.startsWith('#l=') ? decode(location.hash.slice(3)) : null;
  if (fromHash) return fromHash;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const fromStorage = stored ? decode(stored) : null;
    if (fromStorage) return fromStorage;
  } catch { /* lagring kan være slått av */ }
  return defaultState();
}

function save() {
  const text = encode(state);
  try { localStorage.setItem(STORAGE_KEY, text); } catch { /* ignorer */ }
  history.replaceState(null, '', '#l=' + text);
  updateCount();
}

function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }
function round2(v) { return Math.round(v * 100) / 100; }
function snap(v) { return Math.round(v / SNAP) * SNAP; }

// ---------- Scene ----------

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe9e4d8);

const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 300);

scene.add(new THREE.HemisphereLight(0xffffff, 0xb9ad98, 1.0));
const sun = new THREE.DirectionalLight(0xfff3df, 1.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun, sun.target);

const materials = {
  floor: new THREE.MeshStandardMaterial({ color: 0xb48a5e, roughness: 0.85 }),
  wall: new THREE.MeshStandardMaterial({ color: 0xf2ede3, roughness: 1, side: THREE.BackSide }),
  cloth: new THREE.MeshStandardMaterial({ color: 0xfbf9f4, roughness: 0.9 }),
  leg: new THREE.MeshStandardMaterial({ color: 0x5b4a3a, roughness: 0.7 }),
  chair: new THREE.MeshStandardMaterial({ color: 0xa98f6e, roughness: 0.8 }),
  ring: new THREE.MeshBasicMaterial({ color: 0x7c8468, transparent: true, opacity: 0.85 }),
};

const geometries = {
  roundTop: new THREE.CylinderGeometry(TYPES.round.radius, TYPES.round.radius, 0.05, 48),
  roundLeg: new THREE.CylinderGeometry(0.07, 0.3, 0.72, 16),
  longTop: new THREE.BoxGeometry(TYPES.long.width, 0.05, TYPES.long.depth),
  longLeg: new THREE.BoxGeometry(0.06, 0.72, TYPES.long.depth - 0.2),
  seat: new THREE.BoxGeometry(0.42, 0.05, 0.42),
  back: new THREE.BoxGeometry(0.42, 0.45, 0.04),
  chairLeg: new THREE.BoxGeometry(0.3, 0.44, 0.3),
};

const roomGroup = new THREE.Group();
const tableGroup = new THREE.Group();
scene.add(roomGroup, tableGroup);

const selectionRing = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.38, 64), materials.ring);
selectionRing.rotation.x = -Math.PI / 2;
selectionRing.position.y = 0.012;
selectionRing.visible = false;
scene.add(selectionRing);

let state = loadState();
let selected = null; // indeks i state.tables
const tableMeshes = []; // samme rekkefølge som state.tables

function buildRoom() {
  for (const child of [...roomGroup.children]) {
    roomGroup.remove(child);
    child.geometry?.dispose();
  }
  const { length, width, height } = state.room;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(length, width), materials.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.name = 'floor';
  roomGroup.add(floor);

  // Vegger og tak tegnes bare fra innsiden, så man ser inn i rommet utenfra.
  const shell = new THREE.Mesh(new THREE.BoxGeometry(length, height, width), materials.wall);
  shell.position.y = height / 2 + 0.001;
  roomGroup.add(shell);

  // Rutenett med én meter mellom linjene, som hjelp til å vurdere avstander.
  const points = [];
  for (let x = -Math.floor(length / 2); x <= length / 2; x++) points.push(x, 0, -width / 2, x, 0, width / 2);
  for (let z = -Math.floor(width / 2); z <= width / 2; z++) points.push(-length / 2, 0, z, length / 2, 0, z);
  const gridGeometry = new THREE.BufferGeometry();
  gridGeometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const lines = new THREE.LineSegments(
    gridGeometry,
    new THREE.LineBasicMaterial({ color: 0x5b4a3a, transparent: true, opacity: 0.18 }),
  );
  lines.position.y = 0.005;
  roomGroup.add(lines);

  sun.position.set(length * 0.15, height + 8, width * 0.25);
  sun.target.position.set(0, 0, 0);
  const reach = Math.max(length, width) / 2 + 2;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: height + 20 });
  sun.shadow.camera.updateProjectionMatrix();
}

function makeChair() {
  const chair = new THREE.Group();
  const seat = new THREE.Mesh(geometries.seat, materials.chair);
  seat.position.y = 0.46;
  const back = new THREE.Mesh(geometries.back, materials.chair);
  back.position.set(0, 0.7, 0.2);
  const base = new THREE.Mesh(geometries.chairLeg, materials.chair);
  base.position.y = 0.22;
  base.scale.set(1, 1, 1);
  for (const part of [seat, back, base]) { part.castShadow = true; chair.add(part); }
  return chair;
}

function makeTable(type) {
  const group = new THREE.Group();
  if (type === 'round') {
    const top = new THREE.Mesh(geometries.roundTop, materials.cloth);
    top.position.y = 0.745;
    const leg = new THREE.Mesh(geometries.roundLeg, materials.leg);
    leg.position.y = 0.36;
    group.add(top, leg);
    const distance = TYPES.round.radius + 0.3;
    for (let i = 0; i < TYPES.round.seats; i++) {
      const angle = (i / TYPES.round.seats) * Math.PI * 2;
      const chair = makeChair();
      chair.position.set(Math.sin(angle) * distance, 0, Math.cos(angle) * distance);
      chair.rotation.y = angle;
      group.add(chair);
    }
  } else {
    const top = new THREE.Mesh(geometries.longTop, materials.cloth);
    top.position.y = 0.745;
    group.add(top);
    for (const x of [-0.95, 0.95]) {
      const leg = new THREE.Mesh(geometries.longLeg, materials.leg);
      leg.position.set(x, 0.36, 0);
      group.add(leg);
    }
    const perSide = TYPES.long.seats / 2;
    const spacing = TYPES.long.width / perSide;
    for (let i = 0; i < perSide; i++) {
      const x = -TYPES.long.width / 2 + spacing * (i + 0.5);
      for (const side of [1, -1]) {
        const chair = makeChair();
        chair.position.set(x, 0, side * (TYPES.long.depth / 2 + 0.3));
        chair.rotation.y = side === 1 ? 0 : Math.PI;
        group.add(chair);
      }
    }
  }
  group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return group;
}

function rebuildTables() {
  for (const mesh of tableMeshes) tableGroup.remove(mesh);
  tableMeshes.length = 0;
  state.tables.forEach((table, index) => {
    const mesh = makeTable(table.type);
    mesh.userData.index = index;
    tableGroup.add(mesh);
    tableMeshes.push(mesh);
    placeTable(index);
  });
  updateSelection();
}

function placeTable(index) {
  const table = state.tables[index];
  const mesh = tableMeshes[index];
  mesh.position.set(table.x, 0, table.z);
  mesh.rotation.y = THREE.MathUtils.degToRad(table.rot);
  if (index === selected) selectionRing.position.set(table.x, 0.012, table.z);
}

function clampToRoom(table) {
  const margin = 0.6;
  const halfL = Math.max(0, state.room.length / 2 - margin);
  const halfW = Math.max(0, state.room.width / 2 - margin);
  table.x = clamp(table.x, -halfL, halfL);
  table.z = clamp(table.z, -halfW, halfW);
}

// ---------- Panelet ----------

const ui = {
  viewButtons: [...document.querySelectorAll('[data-view]')],
  addButtons: [...document.querySelectorAll('[data-add]')],
  rotate: document.querySelector('[data-action="rotate"]'),
  duplicate: document.querySelector('[data-action="duplicate"]'),
  remove: document.querySelector('[data-action="delete"]'),
  share: document.querySelector('[data-action="share"]'),
  reset: document.querySelector('[data-action="reset"]'),
  hint: document.getElementById('selection-hint'),
  count: document.getElementById('count'),
  status: document.getElementById('status'),
  help: document.getElementById('help'),
  length: document.getElementById('room-length'),
  width: document.getElementById('room-width'),
  height: document.getElementById('room-height'),
};

const HELP = {
  orbit: 'Dra for å snu modellen. Rull for å zoome. Høyreklikk og dra, eller hold Shift, for å flytte utsnittet. Dra et bord for å flytte det.',
  top: 'Dra for å flytte utsnittet. Rull for å zoome. Dra et bord for å flytte det.',
  walk: 'Gå med piltastene eller W, A, S og D. Dra for å se deg rundt. Dobbeltklikk på gulvet for å gå dit.',
};

function updateCount() {
  const seats = state.tables.reduce((sum, t) => sum + TYPES[t.type].seats, 0);
  ui.count.textContent = `${state.tables.length} bord, ${seats} plasser`;
}

function updateSelection() {
  const has = selected !== null && state.tables[selected];
  if (!has) selected = null;
  selectionRing.visible = Boolean(has);
  for (const button of [ui.rotate, ui.duplicate, ui.remove]) button.disabled = !has;
  if (has) {
    const table = state.tables[selected];
    selectionRing.position.set(table.x, 0.012, table.z);
    ui.hint.textContent = `${TYPES[table.type].label}, ${TYPES[table.type].seats} plasser. Dra for å flytte, trykk R for å rotere.`;
  } else {
    ui.hint.textContent = 'Klikk på et bord for å velge det.';
  }
}

function syncRoomInputs() {
  ui.length.value = state.room.length;
  ui.width.value = state.room.width;
  ui.height.value = state.room.height;
}

function setStatus(text) {
  ui.status.textContent = text;
  clearTimeout(setStatus.timer);
  setStatus.timer = setTimeout(() => { ui.status.textContent = ''; }, 4000);
}

function addTable(type) {
  // Nye bord settes midt i rommet, litt forskjøvet hvis plassen er opptatt.
  const table = { type, x: 0, z: 0, rot: 0 };
  let tries = 0;
  while (tries < 40 && state.tables.some((t) => Math.hypot(t.x - table.x, t.z - table.z) < 2.4)) {
    const angle = tries * 0.9;
    const distance = 1.2 + tries * 0.35;
    table.x = snap(Math.cos(angle) * distance);
    table.z = snap(Math.sin(angle) * distance);
    clampToRoom(table);
    tries++;
  }
  state.tables.push(table);
  selected = state.tables.length - 1;
  rebuildTables();
  save();
}

function rotateSelected() {
  if (selected === null) return;
  const table = state.tables[selected];
  table.rot = (table.rot + 15) % 360;
  placeTable(selected);
  save();
}

function duplicateSelected() {
  if (selected === null) return;
  const source = state.tables[selected];
  const copy = { ...source, x: source.x + 1.5, z: source.z + 1.5 };
  clampToRoom(copy);
  state.tables.push(copy);
  selected = state.tables.length - 1;
  rebuildTables();
  save();
}

function deleteSelected() {
  if (selected === null) return;
  state.tables.splice(selected, 1);
  selected = null;
  rebuildTables();
  save();
}

function onRoomInput() {
  const length = Number(ui.length.value);
  const width = Number(ui.width.value);
  const height = Number(ui.height.value);
  if (![length, width, height].every((v) => Number.isFinite(v) && v > 0)) return;
  state.room = {
    length: clamp(length, 4, 60),
    width: clamp(width, 3, 40),
    height: clamp(height, 2, 12),
  };
  state.tables.forEach(clampToRoom);
  buildRoom();
  rebuildTables();
  clampWalk();
  save();
}

for (const button of ui.viewButtons) button.addEventListener('click', () => setView(button.dataset.view));
for (const button of ui.addButtons) button.addEventListener('click', () => addTable(button.dataset.add));
ui.rotate.addEventListener('click', rotateSelected);
ui.duplicate.addEventListener('click', duplicateSelected);
ui.remove.addEventListener('click', deleteSelected);
for (const input of [ui.length, ui.width, ui.height]) input.addEventListener('change', onRoomInput);

ui.share.addEventListener('click', async () => {
  save();
  try {
    await navigator.clipboard.writeText(location.href);
    setStatus('Lenken er kopiert. Den inneholder hele oppsettet.');
  } catch {
    setStatus('Kopier adressen fra adressefeltet. Den inneholder hele oppsettet.');
  }
});

ui.reset.addEventListener('click', () => {
  if (!window.confirm('Vil du nullstille rommet og alle bordene?')) return;
  state = defaultState();
  selected = null;
  syncRoomInputs();
  buildRoom();
  rebuildTables();
  frameRoom();
  save();
});

// ---------- Kamera og navigasjon ----------

let view = 'orbit';
const orbit = { target: new THREE.Vector3(0, 0.6, 0), radius: 20, theta: 0.5, phi: 0.95 };
const walk = { x: 0, z: 0, yaw: 0, pitch: -0.05 };
const keys = new Set();

function frameRoom() {
  orbit.target.set(0, 0.6, 0);
  orbit.radius = Math.max(state.room.length, state.room.width) * 1.05;
  walk.x = -state.room.length / 2 + 1.2;
  walk.z = state.room.width / 2 - 1.2;
  walk.yaw = Math.atan2(walk.x, walk.z);
  walk.pitch = -0.05;
}

function clampWalk() {
  walk.x = clamp(walk.x, -state.room.length / 2 + 0.4, state.room.length / 2 - 0.4);
  walk.z = clamp(walk.z, -state.room.width / 2 + 0.4, state.room.width / 2 - 0.4);
}

function setView(next) {
  view = next;
  for (const button of ui.viewButtons) button.setAttribute('aria-pressed', String(button.dataset.view === view));
  ui.help.textContent = HELP[view];
  if (view === 'top') {
    orbit.theta = 0;
    orbit.radius = Math.max(state.room.width / 1.04, state.room.length / (1.04 * camera.aspect)) * 1.3;
    orbit.target.set(0, 0, 0);
  } else if (view === 'orbit' && orbit.phi < 0.3) {
    orbit.phi = 0.95;
    orbit.theta = 0.5;
  }
}

function updateCamera() {
  if (view === 'walk') {
    camera.position.set(walk.x, EYE_HEIGHT, walk.z);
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

function pan(dx, dy) {
  const scale = orbit.radius * 0.0016;
  const { theta } = orbit;
  orbit.target.x += (-Math.cos(theta) * dx - Math.sin(theta) * dy) * scale;
  orbit.target.z += (Math.sin(theta) * dx - Math.cos(theta) * dy) * scale;
  const limit = Math.max(state.room.length, state.room.width);
  orbit.target.x = clamp(orbit.target.x, -limit, limit);
  orbit.target.z = clamp(orbit.target.z, -limit, limit);
}

function zoom(factor) {
  orbit.radius = clamp(orbit.radius * factor, 2, 120);
}

// ---------- Pekerhåndtering ----------

const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hitPoint = new THREE.Vector3();
const pointers = new Map();
let gesture = null; // { mode, ... }

function setRay(event) {
  const rect = canvas.getBoundingClientRect();
  pointerNdc.set(
    ((event.clientX - rect.left) / rect.width) * 2 - 1,
    -((event.clientY - rect.top) / rect.height) * 2 + 1,
  );
  raycaster.setFromCamera(pointerNdc, camera);
}

function pickTable(event) {
  setRay(event);
  const hit = raycaster.intersectObjects(tableMeshes, true)[0];
  if (!hit) return null;
  let object = hit.object;
  while (object && object.userData.index === undefined) object = object.parent;
  return object ? object.userData.index : null;
}

function floorPoint(event) {
  setRay(event);
  return raycaster.ray.intersectPlane(floorPlane, hitPoint) ? hitPoint.clone() : null;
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

  const index = event.button === 0 && !event.shiftKey ? pickTable(event) : null;
  if (index !== null) {
    selected = index;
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

function endPointer(event) {
  if (!pointers.has(event.pointerId)) return;
  pointers.delete(event.pointerId);
  if (!gesture) return;
  if (gesture.mode === 'table') {
    if (gesture.moved) save();
  } else if (gesture.mode !== 'pinch' && !gesture.moved && event.type === 'pointerup') {
    selected = null;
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
  if (view !== 'walk') return;
  const point = floorPoint(event);
  if (!point) return;
  walk.x = point.x;
  walk.z = point.z;
  clampWalk();
});

window.addEventListener('keydown', (event) => {
  if (event.target instanceof HTMLInputElement) return;
  const key = event.key.toLowerCase();
  if (key === 'r') rotateSelected();
  else if (key === 'delete' || key === 'backspace') deleteSelected();
  else if (key === 'escape') { selected = null; updateSelection(); }
  else if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
    keys.add(key);
    if (key.startsWith('arrow')) event.preventDefault();
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());

function moveWalk(seconds) {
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

// ---------- Oppstart ----------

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

state.tables.forEach(clampToRoom);
syncRoomInputs();
buildRoom();
rebuildTables();
frameRoom();
setView('orbit');
updateCount();
resize();
requestAnimationFrame(frame);

// Gjør tilstanden tilgjengelig for feilsøking i konsollen.
window.venue = { get state() { return state; }, get view() { return view; }, camera, tables: tableMeshes };
