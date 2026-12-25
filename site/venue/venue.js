// Bordplanlegger for låven på Lerflaten gård.
// Rommet og de faste tingene er tegnet etter gårdens oversiktskart (30 x 10 m).
// Oppsettet lagres i nettleseren og i lenken (etter #).
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const STORAGE_KEY = 'venue-layout-v2';
const HASH_PREFIX = '#l2=';
const EYE_HEIGHT = 1.65;
const SNAP = 0.1;

// Fra oversiktskartet: låven er 30 m lang (x) og 10 m bred (z).
// Vest (x = -15) er salongen, øst (x = +15) er inngangen, sør (z = +5) er scene og bar.
const ROOM = { length: 30, width: 10 };
const DEFAULT_HEIGHT = 5; // Anslag. Gården oppgir bare «høyt under taket».
const CURTAIN_X = 7; // Gardinen kan trekkes for ca. 8 m inn fra låvedøra.

// Bordtyper. Mål i meter, fra gårdens eksempeloppsett.
const TYPES = {
  round: { code: 0, label: 'Rundt bord', seats: 8, minSeats: 6, maxSeats: 10, radius: 0.8 },
  long3: { code: 1, label: 'Langbord 5,4 m', seats: 8, width: 5.4, depth: 0.6 },
  long4: { code: 2, label: 'Langbord 7,2 m', seats: 10, width: 7.2, depth: 0.6 },
};
const TYPE_BY_CODE = ['round', 'long3', 'long4'];

// Gårdens eksempeloppsett, lest av fra tegningene deres.
const PRESETS = {
  70: [
    ['long3', -2.3, -3.7, 8],
    ['round', -7.2, -1.5, 8], ['round', -3.8, -1.5, 8], ['round', -0.3, -1.5, 8], ['round', 3.2, -1.5, 8],
    ['round', -9.0, 0.9, 8], ['round', -5.3, 0.9, 8], ['round', 1.1, 0.9, 8], ['round', 4.3, 0.9, 8],
  ],
  // Vårt eget utgangspunkt: gårdens oppsett for 100, med ett bord færre.
  85: [
    ['long3', -2.3, -3.7, 8],
    ['round', -9.5, -1.5, 8], ['round', -6.8, -1.5, 8], ['round', -4.0, -1.5, 8],
    ['round', -0.2, -1.5, 8], ['round', 2.6, -1.5, 8],
    ['round', -10.0, 1.4, 7], ['round', -7.3, 1.4, 7], ['round', -4.6, 1.4, 7],
    ['round', -0.9, 1.4, 8], ['round', 2.0, 1.4, 8],
  ],
  100: [
    ['long4', -2.2, -3.8, 10],
    ['round', -9.5, -1.5, 8], ['round', -6.8, -1.5, 8], ['round', -4.0, -1.5, 8],
    ['round', -0.2, -1.5, 8], ['round', 2.6, -1.5, 8], ['round', 5.4, -1.5, 8],
    ['round', -10.0, 1.4, 8], ['round', -7.3, 1.4, 8], ['round', -4.6, 1.4, 8],
    ['round', -0.9, 1.4, 8], ['round', 2.0, 1.4, 8],
  ],
  150: [
    ['long4', -2.1, -3.6, 10],
    ['round', -9.5, -2.2, 9], ['round', -7.1, -1.5, 9], ['round', -4.3, -1.5, 10], ['round', -0.5, -1.5, 10],
    ['round', 2.4, -1.5, 9], ['round', 5.0, -1.5, 9], ['round', 7.6, -2.7, 9], ['round', 8.2, -0.1, 9],
    ['round', -9.9, 0.2, 9], ['round', -7.4, 1.4, 10], ['round', -4.7, 1.3, 10], ['round', -0.3, 1.3, 10],
    ['round', 2.8, 1.3, 9], ['round', 5.7, 1.3, 9], ['round', -10.1, 2.75, 9],
  ],
};

function presetState(name) {
  return {
    height: DEFAULT_HEIGHT,
    tables: PRESETS[name].map(([type, x, z, seats]) => ({ type, x, z, rot: 0, seats })),
  };
}

// ---------- Lagring ----------

function encode(state) {
  const compact = {
    h: state.height,
    t: state.tables.map((t) => [TYPES[t.type].code, round2(t.x), round2(t.z), Math.round(t.rot), t.seats]),
  };
  return btoa(JSON.stringify(compact)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decode(text) {
  try {
    const c = JSON.parse(atob(text.replace(/-/g, '+').replace(/_/g, '/')));
    const height = Number(c.h);
    if (!Number.isFinite(height) || !Array.isArray(c.t)) return null;
    const tables = c.t.slice(0, 100).map(([code, x, z, rot, seats]) => {
      const type = TYPE_BY_CODE[code] || 'round';
      return {
        type,
        x: Number(x) || 0,
        z: Number(z) || 0,
        rot: Number(rot) || 0,
        seats: seatsFor(type, Number(seats)),
      };
    });
    return { height: clamp(height, 2.5, 12), tables };
  } catch {
    return null;
  }
}

function seatsFor(type, wanted) {
  const spec = TYPES[type];
  if (type !== 'round' || !Number.isFinite(wanted)) return spec.seats;
  return clamp(Math.round(wanted), spec.minSeats, spec.maxSeats);
}

function loadState() {
  const fromHash = location.hash.startsWith(HASH_PREFIX) ? decode(location.hash.slice(HASH_PREFIX.length)) : null;
  if (fromHash) return fromHash;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const fromStorage = stored ? decode(stored) : null;
    if (fromStorage) return fromStorage;
  } catch { /* lagring kan være slått av */ }
  return presetState(85);
}

function save() {
  const text = encode(state);
  try { localStorage.setItem(STORAGE_KEY, text); } catch { /* ignorer */ }
  history.replaceState(null, '', HASH_PREFIX + text);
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

function standard(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
}

const materials = {
  floor: standard(0xb08a62),
  wall: standard(0xe7dccb, { roughness: 1, side: THREE.BackSide }),
  cloth: standard(0xfbf9f4),
  leg: standard(0x4a3d31),
  chair: standard(0x2b2b2b), // Gården har svarte stoler
  stage: standard(0x6f5539),
  bar: standard(0x5b4632),
  barZone: standard(0x9fa58c, { transparent: true, opacity: 0.45 }),
  sofa: standard(0x8d9086),
  lowTable: standard(0x7a6248),
  wardrobe: standard(0x9a968c),
  door: standard(0x7d5f3f),
  curtain: standard(0xffffff, { transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
  curtainLine: new THREE.LineDashedMaterial({ color: 0x5b4a3a, dashSize: 0.3, gapSize: 0.2, transparent: true, opacity: 0.6 }),
  ring: new THREE.MeshBasicMaterial({ color: 0x7c8468, transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
};

const geometries = {
  roundTop: new THREE.CylinderGeometry(TYPES.round.radius, TYPES.round.radius, 0.05, 48),
  roundLeg: new THREE.CylinderGeometry(0.07, 0.3, 0.72, 16),
  seat: new THREE.BoxGeometry(0.42, 0.05, 0.42),
  back: new THREE.BoxGeometry(0.42, 0.45, 0.04),
  chairBase: new THREE.BoxGeometry(0.3, 0.44, 0.3),
  ring: new THREE.RingGeometry(0.94, 1, 64),
};

const roomGroup = new THREE.Group();
const fixedGroup = new THREE.Group();
const tableGroup = new THREE.Group();
scene.add(roomGroup, fixedGroup, tableGroup);

const selectionRing = new THREE.Mesh(geometries.ring, materials.ring);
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
  const { length, width } = ROOM;
  const height = state.height;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(length, width), materials.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  roomGroup.add(floor);

  // Vegger og tak tegnes bare fra innsiden, så man ser inn i rommet utenfra.
  const shell = new THREE.Mesh(new THREE.BoxGeometry(length, height, width), materials.wall);
  shell.position.y = height / 2 + 0.001;
  roomGroup.add(shell);

  // Rutenett med én meter mellom linjene.
  const points = [];
  for (let x = -length / 2; x <= length / 2; x++) points.push(x, 0, -width / 2, x, 0, width / 2);
  for (let z = -width / 2; z <= width / 2; z++) points.push(-length / 2, 0, z, length / 2, 0, z);
  const gridGeometry = new THREE.BufferGeometry();
  gridGeometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const lines = new THREE.LineSegments(
    gridGeometry,
    new THREE.LineBasicMaterial({ color: 0x4a3d31, transparent: true, opacity: 0.16 }),
  );
  lines.position.y = 0.005;
  roomGroup.add(lines);

  sun.position.set(4, height + 10, -3);
  sun.target.position.set(0, 0, 0);
  const reach = length / 2 + 2;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: height + 25 });
  sun.shadow.camera.updateProjectionMatrix();
}

// En boks gitt ved hjørnene på gulvet: x0..x1 og z0..z1.
function box(x0, x1, z0, z1, height, material, y = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, height, z1 - z0), material);
  mesh.position.set((x0 + x1) / 2, y + height / 2, (z0 + z1) / 2);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Tekst som ligger flatt, lesbar ovenfra.
function label(text, x, z, y, size = 0.55) {
  const fontSize = 64;
  const measure = document.createElement('canvas').getContext('2d');
  measure.font = `500 ${fontSize}px sans-serif`;
  const textWidth = Math.ceil(measure.measureText(text).width) + 24;
  const textCanvas = document.createElement('canvas');
  textCanvas.width = textWidth;
  textCanvas.height = fontSize + 24;
  const context = textCanvas.getContext('2d');
  context.font = `500 ${fontSize}px sans-serif`;
  context.fillStyle = '#2f2a24';
  context.textBaseline = 'middle';
  context.fillText(text, 12, textCanvas.height / 2);
  const texture = new THREE.CanvasTexture(textCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const worldHeight = size;
  const worldWidth = (textCanvas.width / textCanvas.height) * worldHeight;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(worldWidth, worldHeight),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  return mesh;
}

let curtain = null;

function buildFixed() {
  const add = (...objects) => fixedGroup.add(...objects);
  const south = ROOM.width / 2;
  const east = ROOM.length / 2;

  // Scene og bar langs sørveggen.
  add(box(-3.8, -0.5, 2.8, south, 0.3, materials.stage), label('Scene', -2.15, 3.9, 0.32));
  add(box(1.6, 5.9, 2.8, south, 0.02, materials.barZone));
  add(box(1.6, 5.9, 2.8, 3.35, 1.1, materials.bar), label('Bar', 3.75, 4.2, 0.04));

  // Gavebord og garderobe.
  add(box(6.6, 9.9, 4.5, 4.9, 0.74, materials.cloth), label('Gavebord', 8.25, 4.1, 0.02, 0.35));
  add(box(6.0, 6.5, 3.4, 4.9, 0.74, materials.cloth));
  add(box(11.3, 14.9, 3.8, 4.5, 1.6, materials.wardrobe), label('Garderobe', 13.1, 3.3, 0.02, 0.4));

  // Salongen i vest: sofagrupper, småbord og puffer.
  const sofas = [
    [-14.8, -11.3, -4.8, -3.9], [-14.8, -14.0, -3.8, -1.3], [-14.8, -14.0, -1.1, 1.3],
    [-14.8, -14.0, 1.6, 4.0], [-9.7, -8.1, -4.9, -4.3],
  ];
  for (const [x0, x1, z0, z1] of sofas) add(box(x0, x1, z0, z1, 0.75, materials.sofa));
  const lowTables = [
    [-13.6, -13.0, -3.4, -1.6], [-13.6, -13.0, -0.2, 1.0], [-13.6, -13.0, 1.7, 2.6],
    [-13.6, -13.0, 3.1, 4.0], [-9.3, -8.3, -4.1, -3.7],
  ];
  for (const [x0, x1, z0, z1] of lowTables) add(box(x0, x1, z0, z1, 0.45, materials.lowTable));
  const poufGeometry = new THREE.CylinderGeometry(0.3, 0.3, 0.42, 20);
  const poufs = [
    ...[-3.2, -2.3, -1.5, -0.6, 0.3, 1.1, 2.0, 2.9, 3.8].map((z) => [-12.1, z]),
    [-9.9, -3.9], [-8.0, -3.9],
  ];
  for (const [x, z] of poufs) {
    const pouf = new THREE.Mesh(poufGeometry, materials.sofa);
    pouf.position.set(x, 0.21, z);
    pouf.castShadow = true;
    add(pouf);
  }
  add(box(-11.2, -10.3, -4.7, -4.3, 1.8, materials.lowTable)); // skap
  add(box(-12.8, -11.7, 4.6, 4.95, 0.9, materials.lowTable)); // kommode
  add(label('Salong', -11.2, -2.2, 0.02, 0.5));

  // Dører: låvedøra i øst, og døra til WC og kjøkken i sør.
  add(box(east - 0.06, east - 0.01, -1.5, 1.7, 3, materials.door), label('Inngang', east - 1.6, 0.1, 0.02, 0.45));
  add(box(-8.9, -7.1, south - 0.06, south - 0.01, 2.1, materials.door), label('WC og kjøkken', -8.0, 4.4, 0.02, 0.35));

  // Gardinen som kan trekkes for ved inngangen.
  const linePoints = [new THREE.Vector3(CURTAIN_X, 0.01, -ROOM.width / 2), new THREE.Vector3(CURTAIN_X, 0.01, ROOM.width / 2)];
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePoints), materials.curtainLine);
  line.computeLineDistances();
  add(line);
  curtain = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.width, 1), materials.curtain);
  curtain.rotation.y = Math.PI / 2;
  curtain.visible = false;
  add(curtain);
  sizeCurtain();
}

function sizeCurtain() {
  const height = Math.min(state.height, 4);
  curtain.scale.y = height;
  curtain.position.set(CURTAIN_X, height / 2, 0);
}

function makeChair() {
  const chair = new THREE.Group();
  const seat = new THREE.Mesh(geometries.seat, materials.chair);
  seat.position.y = 0.46;
  const back = new THREE.Mesh(geometries.back, materials.chair);
  back.position.set(0, 0.7, 0.2);
  const base = new THREE.Mesh(geometries.chairBase, materials.chair);
  base.position.y = 0.22;
  chair.add(seat, back, base);
  return chair;
}

function makeTable(table) {
  const spec = TYPES[table.type];
  const group = new THREE.Group();
  if (table.type === 'round') {
    const top = new THREE.Mesh(geometries.roundTop, materials.cloth);
    top.position.y = 0.745;
    const leg = new THREE.Mesh(geometries.roundLeg, materials.leg);
    leg.position.y = 0.36;
    group.add(top, leg);
    const distance = spec.radius + 0.3;
    for (let i = 0; i < table.seats; i++) {
      const angle = (i / table.seats) * Math.PI * 2;
      const chair = makeChair();
      chair.position.set(Math.sin(angle) * distance, 0, Math.cos(angle) * distance);
      chair.rotation.y = angle;
      group.add(chair);
    }
  } else {
    // Langbord av plater på 180 x 60 cm, med alle stolene på den ene langsiden.
    const top = new THREE.Mesh(new THREE.BoxGeometry(spec.width, 0.05, spec.depth), materials.cloth);
    top.position.y = 0.745;
    group.add(top);
    for (let x = -spec.width / 2 + 0.3; x <= spec.width / 2 - 0.29; x += 1.8) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, spec.depth - 0.15), materials.leg);
      leg.position.set(clamp(x, -spec.width / 2 + 0.3, spec.width / 2 - 0.3), 0.36, 0);
      group.add(leg);
    }
    const spacing = spec.width / spec.seats;
    for (let i = 0; i < spec.seats; i++) {
      const chair = makeChair();
      chair.position.set(-spec.width / 2 + spacing * (i + 0.5), 0, -(spec.depth / 2 + 0.3));
      chair.rotation.y = Math.PI;
      group.add(chair);
    }
  }
  group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return group;
}

function rebuildTables() {
  for (const mesh of tableMeshes) {
    tableGroup.remove(mesh);
    mesh.traverse((o) => { if (o.isMesh && !Object.values(geometries).includes(o.geometry)) o.geometry.dispose(); });
  }
  tableMeshes.length = 0;
  state.tables.forEach((table, index) => {
    const mesh = makeTable(table);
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
  if (index === selected) placeRing(table);
}

function placeRing(table) {
  const spec = TYPES[table.type];
  const halfX = table.type === 'round' ? spec.radius + 0.75 : spec.width / 2 + 0.4;
  const halfZ = table.type === 'round' ? spec.radius + 0.75 : spec.depth / 2 + 0.95;
  selectionRing.scale.set(halfX, halfZ, 1);
  selectionRing.rotation.set(-Math.PI / 2, 0, THREE.MathUtils.degToRad(table.rot));
  selectionRing.position.set(table.x, 0.012, table.z);
}

function clampToRoom(table) {
  const margin = 0.6;
  table.x = clamp(table.x, -ROOM.length / 2 + margin, ROOM.length / 2 - margin);
  table.z = clamp(table.z, -ROOM.width / 2 + margin, ROOM.width / 2 - margin);
}

// ---------- Panelet ----------

const ui = {
  viewButtons: [...document.querySelectorAll('[data-view]')],
  addButtons: [...document.querySelectorAll('[data-add]')],
  presetButtons: [...document.querySelectorAll('[data-preset]')],
  rotate: document.querySelector('[data-action="rotate"]'),
  duplicate: document.querySelector('[data-action="duplicate"]'),
  remove: document.querySelector('[data-action="delete"]'),
  fewer: document.querySelector('[data-action="fewer"]'),
  more: document.querySelector('[data-action="more"]'),
  share: document.querySelector('[data-action="share"]'),
  hint: document.getElementById('selection-hint'),
  count: document.getElementById('count'),
  status: document.getElementById('status'),
  help: document.getElementById('help'),
  height: document.getElementById('room-height'),
  curtain: document.getElementById('show-curtain'),
};

const HELP = {
  orbit: 'Dra for å snu modellen. Rull for å zoome. Høyreklikk og dra, eller hold Shift, for å flytte utsnittet. Dra et bord for å flytte det.',
  top: 'Dra for å flytte utsnittet. Rull for å zoome. Dra et bord for å flytte det.',
  walk: 'Gå med piltastene eller W, A, S og D. Dra for å se deg rundt. Dobbeltklikk på gulvet for å gå dit.',
};

function updateCount() {
  const seats = state.tables.reduce((sum, t) => sum + t.seats, 0);
  ui.count.textContent = `${state.tables.length} bord, ${seats} plasser`;
}

function updateSelection() {
  const table = selected !== null ? state.tables[selected] : null;
  if (!table) selected = null;
  selectionRing.visible = Boolean(table);
  for (const button of [ui.rotate, ui.duplicate, ui.remove]) button.disabled = !table;
  const isRound = table && table.type === 'round';
  ui.fewer.disabled = !isRound || table.seats <= TYPES.round.minSeats;
  ui.more.disabled = !isRound || table.seats >= TYPES.round.maxSeats;
  if (table) {
    placeRing(table);
    ui.hint.textContent = `${TYPES[table.type].label}, ${table.seats} plasser. Dra for å flytte, trykk R for å rotere.`;
  } else {
    ui.hint.textContent = 'Klikk på et bord for å velge det.';
  }
}

function setStatus(text) {
  ui.status.textContent = text;
  clearTimeout(setStatus.timer);
  setStatus.timer = setTimeout(() => { ui.status.textContent = ''; }, 4000);
}

function addTable(type) {
  // Nye bord settes midt i rommet, litt forskjøvet hvis plassen er opptatt.
  const table = { type, x: 0, z: 0, rot: 0, seats: TYPES[type].seats };
  let tries = 0;
  while (tries < 60 && state.tables.some((t) => Math.hypot(t.x - table.x, t.z - table.z) < 2.6)) {
    const angle = tries * 0.9;
    const distance = 1.2 + tries * 0.3;
    table.x = snap(Math.cos(angle) * distance);
    table.z = snap(Math.sin(angle) * distance * 0.5);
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

function changeSeats(delta) {
  if (selected === null) return;
  const table = state.tables[selected];
  if (table.type !== 'round') return;
  table.seats = seatsFor('round', table.seats + delta);
  rebuildTables();
  save();
}

function applyPreset(name) {
  if (state.tables.length && !window.confirm(`Vil du bytte ut bordene med oppsettet for ${name} gjester?`)) return;
  state = { ...presetState(name), height: state.height };
  selected = null;
  rebuildTables();
  save();
}

for (const button of ui.viewButtons) button.addEventListener('click', () => setView(button.dataset.view));
for (const button of ui.addButtons) button.addEventListener('click', () => addTable(button.dataset.add));
for (const button of ui.presetButtons) button.addEventListener('click', () => applyPreset(button.dataset.preset));
ui.rotate.addEventListener('click', rotateSelected);
ui.duplicate.addEventListener('click', duplicateSelected);
ui.remove.addEventListener('click', deleteSelected);
ui.fewer.addEventListener('click', () => changeSeats(-1));
ui.more.addEventListener('click', () => changeSeats(1));

ui.height.addEventListener('change', () => {
  const height = Number(ui.height.value);
  if (!Number.isFinite(height) || height <= 0) return;
  state.height = clamp(height, 2.5, 12);
  ui.height.value = state.height;
  buildRoom();
  sizeCurtain();
  save();
});

ui.curtain.addEventListener('change', () => { curtain.visible = ui.curtain.checked; });

ui.share.addEventListener('click', async () => {
  save();
  try {
    await navigator.clipboard.writeText(location.href);
    setStatus('Lenken er kopiert. Den inneholder hele oppsettet.');
  } catch {
    setStatus('Kopier adressen fra adressefeltet. Den inneholder hele oppsettet.');
  }
});

// ---------- Kamera og navigasjon ----------

let view = 'orbit';
const orbit = { target: new THREE.Vector3(-3, 0.6, 0), radius: 29, theta: 0.3, phi: 0.9 }; // Litt til venstre, siden panelet dekker venstre kant
const walk = { x: ROOM.length / 2 - 1.5, z: 0.1, yaw: Math.PI / 2, pitch: -0.05 }; // Innenfor låvedøra, vendt inn i rommet
const keys = new Set();

function clampWalk() {
  walk.x = clamp(walk.x, -ROOM.length / 2 + 0.4, ROOM.length / 2 - 0.4);
  walk.z = clamp(walk.z, -ROOM.width / 2 + 0.4, ROOM.width / 2 - 0.4);
}

function setView(next) {
  view = next;
  for (const button of ui.viewButtons) button.setAttribute('aria-pressed', String(button.dataset.view === view));
  ui.help.textContent = HELP[view];
  if (view === 'top') {
    orbit.theta = 0;
    orbit.radius = Math.max(ROOM.width / 1.04, ROOM.length / (1.04 * camera.aspect)) * 1.45;
    orbit.target.set(-3, 0, 0);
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
  orbit.target.x = clamp(orbit.target.x + (-Math.cos(theta) * dx - Math.sin(theta) * dy) * scale, -ROOM.length, ROOM.length);
  orbit.target.z = clamp(orbit.target.z + (Math.sin(theta) * dx - Math.cos(theta) * dy) * scale, -ROOM.length, ROOM.length);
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
let gesture = null;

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
ui.height.value = state.height;
buildRoom();
buildFixed();
rebuildTables();
resize();
setView('orbit');
updateCount();
requestAnimationFrame(frame);

// Gjør tilstanden tilgjengelig for feilsøking i konsollen.
window.venue = { get state() { return state; }, get view() { return view; }, camera, tables: tableMeshes };
