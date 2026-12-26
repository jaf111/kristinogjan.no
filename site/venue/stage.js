// Scenen: tegneflate, kamera, lys, materialer, former og gruppene alt legges i.
// Her ligger også de små byggeklossene (boks, bjelke, flate, tekst) resten bruker.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TILE, TYPES } from './config.js';
import { woodTexture, doorTexture } from './textures.js';

export const canvas = document.getElementById('scene');
// Uten 3D-grafikk (WebGL) bygges modellen likevel, så den kan sjekkes uten å tegnes.
export function createRenderer() {
  try {
    return new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch {
    return { stub: true, shadowMap: {}, toneMappingExposure: 1, setPixelRatio() {}, setSize() {}, render() {} };
  }
}
export const renderer = createRenderer();
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

export const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe9e4d8);

export const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 300);

// Filmaktig toneskala, så lyse og mørke flater oppfører seg mer som på et bilde.
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

export const skyLight = new THREE.HemisphereLight(0xfff0d8, 0x9a7650, 1.0);
scene.add(skyLight);
export const sun = new THREE.DirectionalLight(0xffe6c2, 1.0);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun, sun.target);

// Omgivelseslys og speilinger: et lite, forenklet rom med varme lamper og kjølige
// vinduer, som blanke flater (gulv, bardisk, stål) kan speile.
{
  const surroundings = new THREE.Scene();
  const side = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.BackSide });
  const wallSide = side(0.32, 0.22, 0.13);
  surroundings.add(new THREE.Mesh(
    new THREE.BoxGeometry(30, 7, 10),
    [wallSide, wallSide, side(0.75, 0.62, 0.44), side(0.1, 0.07, 0.05), wallSide, wallSide],
  ));
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 6.2, 3.2) });
  for (let x = -13; x <= 13; x += 2.6) {
    for (const z of [-4.5, 0, 4.5]) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), lamp);
      bulb.position.set(x, z === 0 ? 3.1 : 2.2, z);
      surroundings.add(bulb);
    }
  }
  const daylight = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 4.2, 5.5), side: THREE.DoubleSide });
  for (const z of [-3, 0, 3]) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.8), daylight);
    pane.position.set(-14.9, 0.2, z);
    pane.rotation.y = Math.PI / 2;
    surroundings.add(pane);
  }
  if (!renderer.stub) {
    const generator = new THREE.PMREMGenerator(renderer);
    scene.environment = generator.fromScene(surroundings, 0.03).texture;
    generator.dispose();
  }
}

// Varmt lys fra lyslenkene, som svinner med avstanden, og kjølig dagslys fra vestvinduene.
export const lampLight = new THREE.Group();
for (const x of [-12, -7, -2, 3, 8, 12.5]) {
  const lamp = new THREE.PointLight(0xffc27a, 16, 0, 2);
  lamp.position.set(x, 3.0, 0);
  lampLight.add(lamp);
}
export const windowLight = new THREE.SpotLight(0xbcd6ff, 60, 22, 1.1, 1, 1.6);
windowLight.position.set(-14.4, 2.2, 0);
windowLight.target.position.set(-6, 0, 0);
windowLight.castShadow = true;
windowLight.shadow.mapSize.set(1024, 1024);
windowLight.shadow.bias = -0.002;
windowLight.shadow.radius = 6;
lampLight.add(windowLight, windowLight.target);
scene.add(lampLight);

// Mykt, rundt lysskjær rundt hver lyspære, og myke skygger under møbler.
export function radialTexture(stops) {
  const size = 128;
  const source = document.createElement('canvas');
  source.width = size;
  source.height = size;
  const context = source.getContext('2d');
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(source);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
export const glowMaterial = new THREE.PointsMaterial({
  map: radialTexture([[0, 'rgba(255, 214, 150, 0.9)'], [0.25, 'rgba(255, 190, 110, 0.35)'], [1, 'rgba(255, 170, 80, 0)']]),
  size: 0.55,
  sizeAttenuation: true,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  toneMapped: false,
});
export function glowPoints(positions) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions.flat(), 3));
  return new THREE.Points(geometry, glowMaterial);
}
export const blobMaterial = new THREE.MeshBasicMaterial({
  map: radialTexture([[0, 'rgba(0, 0, 0, 0.5)'], [0.55, 'rgba(0, 0, 0, 0.32)'], [1, 'rgba(0, 0, 0, 0)']]),
  transparent: true,
  depthWrite: false,
  toneMapped: false,
});
export function blobShadow(width, depth, y = 0.018) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), blobMaterial);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.renderOrder = 1;
  return mesh;
}

export function standard(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
}

// Tak og vegger får litt eget lys, siden lyset ellers bare kommer ovenfra og utenfra.
export function glowing(material, strength) {
  material.emissive = new THREE.Color(0xffffff);
  material.emissiveMap = material.map;
  material.emissiveIntensity = strength;
  return material;
}

export const materials = {
  floor: standard(0xffffff, { ...woodTexture({ base: [104, 74, 50], boardPx: 26, vertical: false, seed: 11, contrast: 0.26, varied: true, worn: true }), roughness: 0.8, envMapIntensity: 1.3 }),
  wall: standard(0xffffff, { ...woodTexture({ base: [156, 118, 80], boardPx: 30, vertical: true, seed: 23, contrast: 0.22, varied: true }), roughness: 0.95 }),
  ceiling: standard(0xffffff, { ...woodTexture({ base: [214, 186, 146], boardPx: 36, vertical: false, seed: 37, contrast: 0.1 }), roughness: 0.95 }),
  beam: standard(0x8f6a45, { roughness: 0.9 }),
  piano: standard(0x161616, { roughness: 0.4 }),
  keys: standard(0xf4f0e6, { roughness: 0.4 }),
  frame: standard(0x3a2a1c),
  picture: standard(0xcfc8b4),
  cloth: standard(0xfbf9f4, { roughness: 0.95 }),
  chair: standard(0x7d6c5a, { roughness: 0.6 }),
  vase: standard(0xdfe9e6, { roughness: 0.2, transparent: true, opacity: 0.7 }),
  leaves: standard(0x5e8a4a),
  flower: standard(0xe58a8f),
  stage: standard(0xffffff, { ...woodTexture({ base: [150, 112, 72], boardPx: 34, vertical: false, seed: 51 }) }),
  bar: standard(0xffffff, { ...woodTexture({ base: [104, 50, 36], boardPx: 44, vertical: true, seed: 67, contrast: 0.12 }), roughness: 0.45 }),
  barTop: standard(0x3a2018, { roughness: 0.25 }),
  barZone: standard(0x9fa58c, { transparent: true, opacity: 0.4 }),
  sofa: standard(0x6f6a60),
  lowTable: standard(0x6b4a2e),
  wardrobe: standard(0x55504a),
  door: standard(0xffffff, { map: doorTexture() }),
  sideDoor: standard(0x8a5f38),
  windowFrame: standard(0xf6f3ec),
  windowPane: new THREE.MeshBasicMaterial({ color: 0xcfe2f0 }),
  drape: new THREE.MeshBasicMaterial({ color: 0xf4efe6, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }),
  curtain: standard(0xffffff, { transparent: true, opacity: 0.9, side: THREE.DoubleSide, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.3 }),
  curtainLine: new THREE.LineDashedMaterial({ color: 0x3a2a1a, dashSize: 0.3, gapSize: 0.2, transparent: true, opacity: 0.7 }),
  bulb: new THREE.MeshBasicMaterial({ color: 0xffe2a0 }),
  // Utsiden
  grass: standard(0x7f9c5c, { roughness: 1 }),
  gravel: standard(0xb9b2a6, { roughness: 1 }),
  redWall: standard(0xffffff, { ...woodTexture({ base: [146, 42, 34], boardPx: 30, vertical: true, seed: 71, contrast: 0.1 }), roughness: 0.95 }),
  roofOut: standard(0x4b4b4e, { roughness: 0.8 }),
  trim: standard(0xf6f3ec),
  outerDoor: standard(0xffffff, { map: doorTexture([150, 40, 32], '#f6f3ec', true) }),
  windowCurtain: new THREE.MeshBasicMaterial({ color: 0xe9eef0 }),
  dark: standard(0x1c1c1e),
  trunk: standard(0xe6e2d8),
  crown: standard(0x8fae5e, { roughness: 1 }),
  terracotta: standard(0xa5674a),
  metal: standard(0x2f2f31, { roughness: 0.5 }),
  stone: standard(0x8f8b82, { roughness: 1 }),
  glow: new THREE.MeshBasicMaterial({ color: 0xffd27a }),
  flame: new THREE.MeshBasicMaterial({ color: 0xff9a3c }),
  ring: new THREE.MeshBasicMaterial({ color: 0xd9e4b8, transparent: true, opacity: 0.95, side: THREE.DoubleSide }),
};

// Slår flere bokser sammen til én geometri, så hver stol blir ett objekt.
export function mergeBoxes(boxes) {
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

// Duken faller i myke folder som blir dypere ned mot gulvet.
export function foldedSkirt(radius, height) {
  const geometry = new THREE.CylinderGeometry(radius, radius, height, 112, 8, true);
  const position = geometry.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const down = 0.5 - position.getY(i) / height;
    const angle = Math.atan2(z, x);
    const scale = 1 + down * (0.045 + 0.04 * Math.sin(angle * 16) + 0.015 * Math.sin(angle * 7 + 1));
    position.setX(i, x * scale);
    position.setZ(i, z * scale);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Stolene på låven er brune krysstoler i bøyd tre: buet rygg med et kryss,
// rundt sete og slanke bein. Ryggen står mot lokal +z.
export function crossBackChair() {
  const tube = (points, radius, segments = 20) => new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), segments, radius, 6,
  );
  const parts = [];
  const seat = new THREE.CylinderGeometry(0.215, 0.2, 0.035, 24);
  seat.translate(0, 0.455, 0);
  parts.push(seat);
  for (const side of [-1, 1]) {
    // Bakbeina fortsetter rett opp som stolper i ryggen, svakt bakoverlent
    parts.push(tube([
      [side * 0.2, 0, 0.235], [side * 0.185, 0.25, 0.21], [side * 0.18, 0.46, 0.195],
      [side * 0.185, 0.68, 0.23], [side * 0.19, 0.88, 0.27],
    ], 0.016, 16));
    // Forbein, litt skrå utover
    parts.push(tube([[side * 0.165, 0.45, -0.16], [side * 0.175, 0.22, -0.175], [side * 0.19, 0, -0.195]], 0.016, 6));
    // Krysset: to flate spiler fra hjørnene på topplista og ned til setet
    parts.push(tube([[side * 0.175, 0.83, 0.275], [0, 0.65, 0.262], [-side * 0.17, 0.48, 0.2]], 0.012, 10));
    // Buede avstivere under setet på hver side
    parts.push(tube([[side * 0.178, 0.2, -0.17], [side * 0.165, 0.39, 0.02], [side * 0.186, 0.2, 0.205]], 0.009, 10));
  }
  // Buede avstivere foran og bak
  parts.push(tube([[-0.176, 0.2, -0.176], [0, 0.39, -0.165], [0.176, 0.2, -0.176]], 0.009, 10));
  parts.push(tube([[-0.186, 0.2, 0.212], [0, 0.39, 0.195], [0.186, 0.2, 0.212]], 0.009, 10));
  // Bred, flat toppliste som buer bakover på midten
  const rail = new THREE.BoxGeometry(0.42, 0.075, 0.02, 14, 1, 1);
  const railPosition = rail.attributes.position;
  for (let i = 0; i < railPosition.count; i++) {
    const x = railPosition.getX(i);
    railPosition.setZ(i, railPosition.getZ(i) + 0.045 * (1 - (x / 0.21) ** 2));
  }
  rail.computeVertexNormals();
  rail.translate(0, 0.865, 0.27);
  parts.push(rail);
  return mergeGeometries(parts.map((part) => (part.index ? part.toNonIndexed() : part)));
}

export const geometries = {
  roundTop: new THREE.CylinderGeometry(TYPES.round.radius, TYPES.round.radius, 0.03, 48),
  roundSkirt: foldedSkirt(TYPES.round.radius, 0.73),
  chair: crossBackChair(),
  vase: new THREE.CylinderGeometry(0.035, 0.05, 0.16, 12),
  leaves: new THREE.SphereGeometry(0.1, 12, 8),
  flower: new THREE.SphereGeometry(0.05, 10, 8),
  ring: new THREE.RingGeometry(0.94, 1, 64),
  bulb: new THREE.SphereGeometry(0.045, 8, 6),
};
glowing(materials.ceiling, 0.3);
glowing(materials.wall, 0.1);
glowing(materials.redWall, 0.18);
glowing(materials.outerDoor, 0.35);
materials.bar.map.repeat.set(3, 1);
materials.bar.bumpMap.repeat.set(3, 1);
materials.bulb.toneMapped = false;
materials.windowPane.toneMapped = false;
materials.trim.emissive = new THREE.Color(0xffffff);
materials.trim.emissiveIntensity = 0.35; // hvite detaljer skal være hvite også i skyggen

export const sharedGeometries = new Set(Object.values(geometries));

export const roomGroup = new THREE.Group(); // gulv, vegger og tak
export const roofGroup = new THREE.Group(); // bjelker, lyslenker og draperinger
export const fixedGroup = new THREE.Group(); // scene, bar, salong og dører
export const guideGroup = new THREE.Group(); // rutenett og tekst, skjules når man går rundt
export const tableGroup = new THREE.Group();
export const groundGroup = new THREE.Group(); // gress, grus, låvebru, nabobygg og trær
export const exteriorGroup = new THREE.Group(); // låvens røde yttervegger og tak, vises utenfra og når man går
scene.add(roomGroup, roofGroup, fixedGroup, guideGroup, tableGroup, groundGroup, exteriorGroup);

export const selectionRing = new THREE.Mesh(geometries.ring, materials.ring);
selectionRing.visible = false;
scene.add(selectionRing);

export const tableMeshes = []; // samme rekkefølge som state.tables

export function emptyGroup(group) {
  for (const child of [...group.children]) {
    group.remove(child);
    child.traverse?.((o) => { if (o.geometry && !sharedGeometries.has(o.geometry)) o.geometry.dispose(); });
  }
}

// En flate med fire hjørner. Forsiden er den siden hjørnene går mot klokka sett fra.
export function quad(a, b, c, d, material, uWidth, vHeight) {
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
export function beam(from, to, thickness = 0.14, depth = 0.18) {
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
export function drape(from, to, sag, width = 0.7) {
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

// En boks gitt ved hjørnene på gulvet: x0..x1 og z0..z1.
export function box(x0, x1, z0, z1, height, material, y = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, height, z1 - z0), material);
  mesh.position.set((x0 + x1) / 2, y + height / 2, (z0 + z1) / 2);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Tekst som ligger flatt, lesbar ovenfra.
export function label(text, x, z, y, size = 0.55) {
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
