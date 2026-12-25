// Bordplanlegger for låven på Lerflaten gård.
// Rommet og de faste tingene er tegnet etter gårdens oversiktskart (30 x 10 m).
// Utseendet (tømmervegger, skråtak med bjelker, lyslenker, hvite draperinger)
// er tegnet etter bildene deres. Oppsettet lagres i nettleseren og i lenken (etter #).
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const STORAGE_KEY = 'venue-layout-v2';
const HASH_PREFIX = '#l2=';
const EYE_HEIGHT = 1.65;
const SNAP = 0.1;

// Fra oversiktskartet: låven er 30 m lang (x) og 10 m bred (z).
// Vest (x = -15) er salongen, øst (x = +15) er inngangen, sør (z = +5) er scene og bar.
const ROOM = { length: 30, width: 10 };
const EAVE = 2.8; // Vegghøyde opp til takfoten. Anslag fra bildene.
const DEFAULT_HEIGHT = 6.5; // Høyde til mønet. Anslag fra bildene.
const CURTAIN_X = 7; // Gardinen kan trekkes for ca. 8 m inn fra låvedøra.
const TILE = 2; // Én teksturflis dekker 2 x 2 meter.

// Bordtyper. Mål i meter, fra gårdens eksempeloppsett.
const TYPES = {
  round: { code: 0, label: 'Rundt bord', seats: 8, maxSeats: 10, radius: 0.8 },
  long3: { code: 1, label: 'Langbord 5,4 m', seats: 8, maxSeats: 18, width: 5.4, depth: 0.6 },
  long4: { code: 2, label: 'Langbord 7,2 m', seats: 10, maxSeats: 24, width: 7.2, depth: 0.6 },
};
const TYPE_BY_CODE = ['round', 'long3', 'long4'];

const PRESETS = {
  // Gårdens eksempeloppsett, lest av fra tegningene deres.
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
    return { height: clamp(height, 4, 12), tables };
  } catch {
    return null;
  }
}

function seatsFor(type, wanted) {
  const spec = TYPES[type];
  if (!Number.isFinite(wanted)) return spec.seats;
  return clamp(Math.round(wanted), 1, spec.maxSeats);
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

// ---------- Teksturer ----------

// Fast tilfeldighet, så treverket ser likt ut hver gang.
function randomSource(seed) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

// Bordkledning tegnet på et lerret. 512 px tilsvarer TILE meter.
function woodTexture({ base, boardPx, vertical, seed }) {
  const size = 512;
  const random = randomSource(seed);
  const textureCanvas = document.createElement('canvas');
  textureCanvas.width = size;
  textureCanvas.height = size;
  const context = textureCanvas.getContext('2d');
  for (let offset = 0; offset < size; offset += boardPx) {
    const shade = 0.82 + random() * 0.3;
    const [r, g, b] = base.map((channel) => Math.min(255, Math.round(channel * shade)));
    context.fillStyle = `rgb(${r}, ${g}, ${b})`;
    if (vertical) context.fillRect(offset, 0, boardPx, size); else context.fillRect(0, offset, size, boardPx);
    // Årer i treet
    for (let i = 0; i < 5; i++) {
      context.fillStyle = `rgba(60, 35, 15, ${0.05 + random() * 0.08})`;
      const across = offset + random() * boardPx;
      if (vertical) context.fillRect(across, 0, 1 + random() * 2, size); else context.fillRect(0, across, size, 1 + random() * 2);
    }
    // Sprekken mellom bordene
    context.fillStyle = 'rgba(35, 20, 10, 0.55)';
    if (vertical) context.fillRect(offset, 0, 2, size); else context.fillRect(0, offset, size, 2);
  }
  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

// Låvedøra sett fra innsiden: to dørblad med kryssbånd.
function doorTexture() {
  const textureCanvas = document.createElement('canvas');
  textureCanvas.width = 512;
  textureCanvas.height = 512;
  const context = textureCanvas.getContext('2d');
  const random = randomSource(7);
  for (let x = 0; x < 512; x += 24) {
    const shade = 0.8 + random() * 0.25;
    context.fillStyle = `rgb(${Math.round(150 * shade)}, ${Math.round(98 * shade)}, ${Math.round(56 * shade)})`;
    context.fillRect(x, 0, 24, 512);
    context.fillStyle = 'rgba(35, 20, 10, 0.5)';
    context.fillRect(x, 0, 2, 512);
  }
  context.strokeStyle = '#6a4424';
  context.lineWidth = 22;
  for (const left of [8, 264]) {
    context.strokeRect(left + 6, 14, 228, 484);
    context.beginPath();
    context.moveTo(left + 6, 14); context.lineTo(left + 234, 498);
    context.moveTo(left + 234, 14); context.lineTo(left + 6, 498);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Gjør om UV fra 0..1 til meter, slik at alle flater får like brede bord.
function tileUV(geometry, width, height) {
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * width) / TILE, (uv.getY(i) * height) / TILE);
  return geometry;
}

// ---------- Scene ----------

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe9e4d8);

const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 300);

scene.add(new THREE.HemisphereLight(0xfff0d8, 0x9a7650, 1.9));
const sun = new THREE.DirectionalLight(0xffe6c2, 1.0);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun, sun.target);

function standard(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
}

const materials = {
  floor: standard(0xffffff, { map: woodTexture({ base: [146, 104, 66], boardPx: 36, vertical: false, seed: 11 }), roughness: 0.75 }),
  wall: standard(0xffffff, { map: woodTexture({ base: [176, 122, 70], boardPx: 32, vertical: true, seed: 23 }), roughness: 0.95 }),
  ceiling: standard(0xffffff, { map: woodTexture({ base: [196, 146, 88], boardPx: 40, vertical: false, seed: 37 }), roughness: 0.95 }),
  beam: standard(0x8a5a30, { roughness: 0.9 }),
  cloth: standard(0xfbf9f4, { roughness: 0.95 }),
  chair: standard(0x1e1e1e, { roughness: 0.6 }),
  vase: standard(0xdfe9e6, { roughness: 0.2, transparent: true, opacity: 0.7 }),
  leaves: standard(0x5e8a4a),
  flower: standard(0xe58a8f),
  stage: standard(0xffffff, { map: woodTexture({ base: [120, 84, 52], boardPx: 36, vertical: false, seed: 51 }) }),
  bar: standard(0x5a3d25),
  barTop: standard(0x8a6540, { roughness: 0.5 }),
  barZone: standard(0x9fa58c, { transparent: true, opacity: 0.4 }),
  sofa: standard(0x6f6a60),
  lowTable: standard(0x6b4a2e),
  wardrobe: standard(0x55504a),
  door: standard(0xffffff, { map: doorTexture() }),
  sideDoor: standard(0x8a5f38),
  windowFrame: standard(0xf6f3ec),
  windowPane: new THREE.MeshBasicMaterial({ color: 0xcfe2f0 }),
  drape: new THREE.MeshBasicMaterial({ color: 0xf4efe6, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
  curtain: standard(0xffffff, { transparent: true, opacity: 0.6, side: THREE.DoubleSide }),
  curtainLine: new THREE.LineDashedMaterial({ color: 0x3a2a1a, dashSize: 0.3, gapSize: 0.2, transparent: true, opacity: 0.7 }),
  bulb: new THREE.MeshBasicMaterial({ color: 0xffe2a0 }),
  ring: new THREE.MeshBasicMaterial({ color: 0xd9e4b8, transparent: true, opacity: 0.95, side: THREE.DoubleSide }),
};

// Slår flere bokser sammen til én geometri, så hver stol blir ett objekt.
function mergeBoxes(boxes) {
  const positions = [];
  const normals = [];
  for (const [w, h, d, x, y, z] of boxes) {
    const part = new THREE.BoxGeometry(w, h, d).translate(x, y, z).toNonIndexed();
    positions.push(...part.attributes.position.array);
    normals.push(...part.attributes.normal.array);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  return geometry;
}

const geometries = {
  roundTop: new THREE.CylinderGeometry(TYPES.round.radius, TYPES.round.radius, 0.03, 48),
  roundSkirt: new THREE.CylinderGeometry(TYPES.round.radius, TYPES.round.radius + 0.05, 0.73, 48, 1, true),
  chair: mergeBoxes([
    [0.42, 0.04, 0.42, 0, 0.46, 0], // sete
    [0.42, 0.4, 0.03, 0, 0.74, 0.2], // rygg
    [0.03, 0.3, 0.03, -0.19, 0.6, 0.2], [0.03, 0.3, 0.03, 0.19, 0.6, 0.2],
    [0.03, 0.44, 0.03, -0.19, 0.22, -0.19], [0.03, 0.44, 0.03, 0.19, 0.22, -0.19],
    [0.03, 0.44, 0.03, -0.19, 0.22, 0.19], [0.03, 0.44, 0.03, 0.19, 0.22, 0.19],
  ]),
  vase: new THREE.CylinderGeometry(0.035, 0.05, 0.16, 12),
  leaves: new THREE.SphereGeometry(0.1, 12, 8),
  flower: new THREE.SphereGeometry(0.05, 10, 8),
  ring: new THREE.RingGeometry(0.94, 1, 64),
  bulb: new THREE.SphereGeometry(0.045, 8, 6),
};
const sharedGeometries = new Set(Object.values(geometries));

const roomGroup = new THREE.Group(); // gulv, vegger og tak
const roofGroup = new THREE.Group(); // bjelker, lyslenker og draperinger
const fixedGroup = new THREE.Group(); // scene, bar, salong og dører
const guideGroup = new THREE.Group(); // rutenett og tekst, skjules når man går rundt
const tableGroup = new THREE.Group();
scene.add(roomGroup, roofGroup, fixedGroup, guideGroup, tableGroup);

const selectionRing = new THREE.Mesh(geometries.ring, materials.ring);
selectionRing.visible = false;
scene.add(selectionRing);

let state = loadState();
let selected = null; // indeks i state.tables
const tableMeshes = []; // samme rekkefølge som state.tables

function emptyGroup(group) {
  for (const child of [...group.children]) {
    group.remove(child);
    child.traverse?.((o) => { if (o.geometry && !sharedGeometries.has(o.geometry)) o.geometry.dispose(); });
  }
}

// En flate med fire hjørner. Forsiden er den siden hjørnene går mot klokka sett fra.
function quad(a, b, c, d, material, uWidth, vHeight) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
  const u = uWidth / TILE;
  const v = vHeight / TILE;
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, u, 0, u, v, 0, 0, u, v, 0, v], 2));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

// En bjelke mellom to punkter.
function beam(from, to, thickness = 0.14, depth = 0.18) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const length = start.distanceTo(end);
  const vertical = Math.abs(start.x - end.x) + Math.abs(start.z - end.z) < 1e-6;
  const geometry = vertical
    ? new THREE.BoxGeometry(thickness, length, depth)
    : new THREE.BoxGeometry(thickness, depth, length);
  const mesh = new THREE.Mesh(geometry, materials.beam);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  if (!vertical) mesh.lookAt(end);
  return mesh;
}

// Et hvitt stoffbånd som henger i en bue mellom to punkter.
function drape(from, to, sag, width = 0.7) {
  const start = new THREE.Vector3(...from);
  const end = new THREE.Vector3(...to);
  const control = start.clone().add(end).multiplyScalar(0.5);
  control.y -= sag;
  const curve = new THREE.QuadraticBezierCurve3(start, control, end);
  const steps = 18;
  const positions = [];
  const indices = [];
  for (let i = 0; i <= steps; i++) {
    const point = curve.getPoint(i / steps);
    positions.push(point.x - width / 2, point.y, point.z, point.x + width / 2, point.y, point.z);
    if (i < steps) {
      const n = i * 2;
      indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, materials.drape);
}

function buildRoom() {
  emptyGroup(roomGroup);
  emptyGroup(roofGroup);
  const halfL = ROOM.length / 2;
  const halfW = ROOM.width / 2;
  const ridge = state.height;
  drapeGroup = new THREE.Group();
  roofGroup.add(drapeGroup);

  const floor = new THREE.Mesh(tileUV(new THREE.PlaneGeometry(ROOM.length, ROOM.width), ROOM.length, ROOM.width), materials.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  roomGroup.add(floor);

  // Vegger og tak har bare en innside, så man ser inn i låven utenfra og ovenfra.
  const north = new THREE.Mesh(tileUV(new THREE.PlaneGeometry(ROOM.length, EAVE), ROOM.length, EAVE), materials.wall);
  north.position.set(0, EAVE / 2, -halfW);
  const south = north.clone();
  south.position.z = halfW;
  south.rotation.y = Math.PI;

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-halfW, 0);
  gableShape.lineTo(halfW, 0);
  gableShape.lineTo(halfW, EAVE);
  gableShape.lineTo(0, ridge);
  gableShape.lineTo(-halfW, EAVE);
  gableShape.closePath();
  const gableGeometry = new THREE.ShapeGeometry(gableShape);
  const gableUV = gableGeometry.attributes.uv;
  for (let i = 0; i < gableUV.count; i++) gableUV.setXY(i, gableUV.getX(i) / TILE, gableUV.getY(i) / TILE);
  const west = new THREE.Mesh(gableGeometry, materials.wall);
  west.position.x = -halfL;
  west.rotation.y = Math.PI / 2;
  const east = new THREE.Mesh(gableGeometry, materials.wall);
  east.position.x = halfL;
  east.rotation.y = -Math.PI / 2;

  const slope = Math.hypot(halfW, ridge - EAVE);
  const roofNorth = quad([-halfL, EAVE, -halfW], [halfL, EAVE, -halfW], [halfL, ridge, 0], [-halfL, ridge, 0], materials.ceiling, ROOM.length, slope);
  const roofSouth = quad([halfL, EAVE, halfW], [-halfL, EAVE, halfW], [-halfL, ridge, 0], [halfL, ridge, 0], materials.ceiling, ROOM.length, slope);
  for (const part of [north, south, west, east]) part.receiveShadow = true;
  roomGroup.add(north, south, west, east, roofNorth, roofSouth);

  // Takstoler med jevne mellomrom, slik bildene viser.
  const bulbs = [];
  const mid = (EAVE + ridge) / 2;
  const trussCount = 7;
  for (let k = 1; k <= trussCount; k++) {
    const x = -halfL + (ROOM.length / (trussCount + 1)) * k;
    roofGroup.add(
      beam([x, 0, -halfW + 0.1], [x, EAVE, -halfW + 0.1], 0.18, 0.18),
      beam([x, 0, halfW - 0.1], [x, EAVE, halfW - 0.1], 0.18, 0.18),
      beam([x, EAVE, -halfW], [x, EAVE, halfW], 0.16, 0.2),
      beam([x, EAVE, -halfW], [x, ridge - 0.1, 0]),
      beam([x, EAVE, halfW], [x, ridge - 0.1, 0]),
      beam([x, EAVE, 0], [x, ridge - 0.15, 0], 0.14, 0.14),
      beam([x, EAVE, -0.2], [x, mid, -halfW / 2], 0.1, 0.12),
      beam([x, EAVE, 0.2], [x, mid, halfW / 2], 0.1, 0.12),
      beam([x, 1.6, -halfW + 0.1], [x, EAVE, -halfW + 1.3], 0.1, 0.12),
      beam([x, 1.6, halfW - 0.1], [x, EAVE, halfW - 1.3], 0.1, 0.12),
    );
    // Lyslenker langs sperrene
    for (const side of [-1, 1]) {
      for (let i = 1; i <= 11; i++) {
        const t = i / 12;
        bulbs.push([x + 0.1, EAVE + (ridge - EAVE) * t - 0.22, side * halfW * (1 - t)]);
      }
    }
    // Hvite draperinger fra mønet og ut mot veggene
    drapeGroup.add(
      drape([x, ridge - 0.45, 0], [x + 1.6, EAVE + 0.15, -halfW + 0.3], 0.9),
      drape([x, ridge - 0.45, 0], [x + 1.6, EAVE + 0.15, halfW - 0.3], 0.9),
    );
  }
  roofGroup.add(
    beam([-halfL, ridge - 0.12, 0], [halfL, ridge - 0.12, 0], 0.16, 0.2),
    beam([-halfL, mid - 0.1, -halfW / 2], [halfL, mid - 0.1, -halfW / 2], 0.12, 0.16),
    beam([-halfL, mid - 0.1, halfW / 2], [halfL, mid - 0.1, halfW / 2], 0.12, 0.16),
    beam([-halfL, EAVE, -halfW + 0.1], [halfL, EAVE, -halfW + 0.1], 0.14, 0.18),
    beam([-halfL, EAVE, halfW - 0.1], [halfL, EAVE, halfW - 0.1], 0.14, 0.18),
  );
  // Lyslenker langs langveggene
  for (let x = -halfL + 0.4; x < halfL; x += 0.6) {
    bulbs.push([x, EAVE - 0.3, -halfW + 0.22], [x, EAVE - 0.3, halfW - 0.22]);
  }
  const lights = new THREE.InstancedMesh(geometries.bulb, materials.bulb, bulbs.length);
  const matrix = new THREE.Matrix4();
  bulbs.forEach(([x, y, z], index) => lights.setMatrixAt(index, matrix.makeTranslation(x, y, z)));
  roofGroup.add(lights);

  sun.position.set(4, ridge + 10, -3);
  sun.target.position.set(0, 0, 0);
  const reach = halfL + 2;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: ridge + 25 });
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
  const textCanvas = document.createElement('canvas');
  textCanvas.width = Math.ceil(measure.measureText(text).width) + 24;
  textCanvas.height = fontSize + 24;
  const context = textCanvas.getContext('2d');
  context.font = `500 ${fontSize}px sans-serif`;
  context.fillStyle = '#fffaf0';
  context.textBaseline = 'middle';
  context.fillText(text, 12, textCanvas.height / 2);
  const texture = new THREE.CanvasTexture(textCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry((textCanvas.width / textCanvas.height) * size, size),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  return mesh;
}

let curtain = null;
let drapeGroup = null; // draperingene vises bare når man går rundt, så de ikke dekker bordene

function buildFixed() {
  const add = (...objects) => fixedGroup.add(...objects);
  const guide = (...objects) => guideGroup.add(...objects);
  const south = ROOM.width / 2;
  const east = ROOM.length / 2;
  const west = -east;

  // Rutenett med én meter mellom linjene.
  const points = [];
  for (let x = west; x <= east; x++) points.push(x, 0, -south, x, 0, south);
  for (let z = -south; z <= south; z++) points.push(west, 0, z, east, 0, z);
  const gridGeometry = new THREE.BufferGeometry();
  gridGeometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const grid = new THREE.LineSegments(gridGeometry, new THREE.LineBasicMaterial({ color: 0x2a1a0c, transparent: true, opacity: 0.22 }));
  grid.position.y = 0.005;
  guide(grid);

  // Scene med trappetrinn, og bar med hylle bak, langs sørveggen.
  add(box(-3.8, -0.5, 2.8, south, 0.3, materials.stage), box(-3.6, -2.2, 2.45, 2.8, 0.15, materials.stage));
  guide(label('Scene', -2.15, 3.9, 0.32));
  add(
    box(1.6, 5.9, 2.8, 3.35, 1.08, materials.bar),
    box(1.55, 5.95, 2.72, 3.4, 0.05, materials.barTop, 1.08),
    box(1.6, 5.9, 4.6, south - 0.02, 2.0, materials.bar),
  );
  guide(box(1.6, 5.9, 3.4, 4.6, 0.02, materials.barZone), label('Bar', 3.75, 4.0, 0.04));

  // Gavebord og garderobe.
  add(box(6.6, 9.9, 4.5, 4.9, 0.74, materials.cloth), box(6.0, 6.5, 3.4, 4.9, 0.74, materials.cloth));
  guide(label('Gavebord', 8.25, 4.1, 0.02, 0.35));
  add(box(11.3, 14.9, 3.8, 4.5, 1.6, materials.wardrobe));
  guide(label('Garderobe', 13.1, 3.3, 0.02, 0.4));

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
  guide(label('Salong', -11.2, -2.2, 0.02, 0.5));

  // Tre vinduer med hvite gardiner i vestveggen, som på bildene.
  for (const z of [-3, 0, 3]) {
    add(
      box(west + 0.01, west + 0.05, z - 0.55, z + 0.55, 1.1, materials.windowFrame, 1.25),
      box(west + 0.05, west + 0.07, z - 0.45, z + 0.45, 0.9, materials.windowPane, 1.35),
      box(west + 0.07, west + 0.11, z - 0.85, z - 0.5, 1.6, materials.cloth, 0.95),
      box(west + 0.07, west + 0.11, z + 0.5, z + 0.85, 1.6, materials.cloth, 0.95),
    );
  }

  // Dører: låvedøra i øst, og døra til WC og kjøkken i sør.
  const barnDoor = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.6), materials.door);
  barnDoor.position.set(east - 0.02, 1.3, 0.1);
  barnDoor.rotation.y = -Math.PI / 2;
  add(barnDoor, box(-8.9, -7.1, south - 0.06, south - 0.01, 2.1, materials.sideDoor));
  guide(label('Inngang', east - 1.8, 0.1, 0.02, 0.45), label('WC og kjøkken', -8.0, 4.4, 0.02, 0.35));

  // Gardinen som kan trekkes for ved inngangen.
  const linePoints = [new THREE.Vector3(CURTAIN_X, 0.01, -south), new THREE.Vector3(CURTAIN_X, 0.01, south)];
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePoints), materials.curtainLine);
  line.computeLineDistances();
  guide(line);
  curtain = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.width, EAVE), materials.curtain);
  curtain.rotation.y = Math.PI / 2;
  curtain.position.set(CURTAIN_X, EAVE / 2, 0);
  curtain.visible = false;
  add(curtain);
}

function makeChair() {
  return new THREE.Mesh(geometries.chair, materials.chair);
}

function makeTable(table) {
  const spec = TYPES[table.type];
  const group = new THREE.Group();
  if (table.type === 'round') {
    const top = new THREE.Mesh(geometries.roundTop, materials.cloth);
    top.position.y = 0.745;
    const skirt = new THREE.Mesh(geometries.roundSkirt, materials.cloth);
    skirt.position.y = 0.365;
    const vase = new THREE.Mesh(geometries.vase, materials.vase);
    vase.position.y = 0.84;
    const leaves = new THREE.Mesh(geometries.leaves, materials.leaves);
    leaves.position.y = 0.98;
    const flower = new THREE.Mesh(geometries.flower, materials.flower);
    flower.position.set(0.03, 1.07, 0.02);
    group.add(top, skirt, vase, leaves, flower);
    const distance = spec.radius + 0.32;
    for (let i = 0; i < table.seats; i++) {
      const angle = (i / table.seats) * Math.PI * 2;
      const chair = makeChair();
      chair.position.set(Math.sin(angle) * distance, 0, Math.cos(angle) * distance);
      chair.rotation.y = angle;
      group.add(chair);
    }
  } else {
    // Langbord av plater på 180 x 60 cm med duk ned til gulvet.
    const top = new THREE.Mesh(new THREE.BoxGeometry(spec.width, 0.03, spec.depth), materials.cloth);
    top.position.y = 0.745;
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(spec.width + 0.02, 0.73, spec.depth + 0.02), materials.cloth);
    skirt.position.y = 0.365;
    group.add(top, skirt);
    // Stolene står på den ene langsiden til den er full, deretter fordeles de på begge.
    const perSide = spec.maxSeats / 2;
    const first = table.seats <= perSide ? table.seats : Math.ceil(table.seats / 2);
    const sides = [[first, -1], [table.seats - first, 1]];
    for (const [count, side] of sides) {
      const spacing = spec.width / Math.max(1, count);
      for (let i = 0; i < count; i++) {
        const chair = makeChair();
        chair.position.set(-spec.width / 2 + spacing * (i + 0.5), 0, side * (spec.depth / 2 + 0.32));
        chair.rotation.y = side === 1 ? 0 : Math.PI;
        group.add(chair);
      }
    }
  }
  group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return group;
}

function rebuildTables() {
  emptyGroup(tableGroup);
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
  seats: document.getElementById('seat-count'),
  share: document.querySelector('[data-action="share"]'),
  hint: document.getElementById('selection-hint'),
  count: document.getElementById('count'),
  status: document.getElementById('status'),
  help: document.getElementById('help'),
  height: document.getElementById('room-height'),
  curtain: document.getElementById('show-curtain'),
  roof: document.getElementById('show-roof'),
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
  for (const control of [ui.rotate, ui.duplicate, ui.remove, ui.seats]) control.disabled = !table;
  if (table) {
    placeRing(table);
    ui.seats.max = TYPES[table.type].maxSeats;
    ui.seats.value = table.seats;
    ui.hint.textContent = `${TYPES[table.type].label}. Plass til opptil ${TYPES[table.type].maxSeats}. Dra for å flytte, trykk R for å rotere.`;
  } else {
    ui.seats.value = '';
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

function setSeats(wanted) {
  if (selected === null || !Number.isFinite(wanted)) return;
  const table = state.tables[selected];
  table.seats = seatsFor(table.type, wanted);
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
ui.seats.addEventListener('change', () => setSeats(Number(ui.seats.value)));

ui.height.addEventListener('change', () => {
  const height = Number(ui.height.value);
  if (!Number.isFinite(height) || height <= 0) return;
  state.height = clamp(height, 4, 12);
  ui.height.value = state.height;
  buildRoom();
  updateVisibility();
  save();
});

ui.curtain.addEventListener('change', () => { curtain.visible = ui.curtain.checked; });
ui.roof.addEventListener('change', updateVisibility);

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
const walk = { x: ROOM.length / 2 - 1.5, z: 0.1, yaw: Math.PI / 2, pitch: 0.02 }; // Innenfor låvedøra, vendt inn i rommet
const keys = new Set();

function clampWalk() {
  walk.x = clamp(walk.x, -ROOM.length / 2 + 0.4, ROOM.length / 2 - 0.4);
  walk.z = clamp(walk.z, -ROOM.width / 2 + 0.4, ROOM.width / 2 - 0.4);
}

// Tak og pynt skjules ovenfra, og rutenett og tekst skjules når man går rundt.
function updateVisibility() {
  roofGroup.visible = ui.roof.checked && view !== 'top';
  guideGroup.visible = view !== 'walk';
  if (drapeGroup) drapeGroup.visible = view === 'walk';
}

function setView(next) {
  view = next;
  for (const button of ui.viewButtons) button.setAttribute('aria-pressed', String(button.dataset.view === view));
  ui.help.textContent = HELP[view];
  camera.fov = view === 'walk' ? 68 : 55;
  camera.updateProjectionMatrix();
  if (view === 'top') {
    orbit.theta = 0;
    orbit.radius = Math.max(ROOM.width / 1.04, ROOM.length / (1.04 * camera.aspect)) * 1.45;
    orbit.target.set(-3, 0, 0);
  }
  updateVisibility();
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
