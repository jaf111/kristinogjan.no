// Bord, stoler og løse ting: hvordan de bygges, plasseres og holdes innenfor området.
import * as THREE from 'three';
import { TYPES, GROUND, clamp } from './config.js';
import { rented, styleMaterials, styleGeometries, addTableStyling } from './decor.js';
import { groundHeight } from './ground.js';
import { blobShadow, materials, geometries, tableGroup, selectionRing, tableMeshes, emptyGroup } from './stage.js';
import { state, selected, select } from './store.js';
import { ui } from './ui.js';
import { selectedProp, selectProp, placePropRing } from './props.js';

export function makeChair() {
  // Med stoltrekk fra gården vises stolen som et hvitt trekk
  if (rented('covers')) return new THREE.Mesh(styleGeometries.cover, styleMaterials.cover);
  return new THREE.Mesh(geometries.chair, materials.chair);
}

// Ting til utsiden: ståbord, benk, blomsterbue, lykt, blomsterkrukke, skilt og bålpanne.
export function makeItem(type) {
  const group = new THREE.Group();
  const part = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  if (type === 'standing') {
    part(new THREE.CylinderGeometry(0.36, 0.36, 0.03, 28), materials.cloth, 0, 1.1, 0);
    part(new THREE.CylinderGeometry(0.36, 0.2, 0.55, 28, 1, true), materials.cloth, 0, 0.82, 0);
    part(new THREE.CylinderGeometry(0.2, 0.34, 0.55, 28, 1, true), materials.cloth, 0, 0.275, 0);
  } else if (type === 'bench') {
    part(new THREE.BoxGeometry(1.8, 0.06, 0.4), materials.lowTable, 0, 0.45, 0);
    for (const x of [-0.75, 0.75]) part(new THREE.BoxGeometry(0.06, 0.45, 0.36), materials.lowTable, x, 0.225, 0);
  } else if (type === 'arch') {
    for (const x of [-0.95, 0.95]) part(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 10), materials.lowTable, x, 0.75, 0);
    part(new THREE.TorusGeometry(0.95, 0.1, 8, 28, Math.PI), materials.leaves, 0, 1.5, 0);
    for (let i = 0; i <= 8; i++) {
      const angle = (i / 8) * Math.PI;
      part(geometries.flower, i % 2 ? materials.flower : materials.cloth, Math.cos(angle) * 0.95, 1.5 + Math.sin(angle) * 0.95, 0.1).scale.setScalar(1.6);
    }
  } else if (type === 'lantern') {
    part(new THREE.BoxGeometry(0.22, 0.04, 0.22), materials.metal, 0, 0.02, 0);
    part(new THREE.BoxGeometry(0.15, 0.26, 0.15), materials.glow, 0, 0.17, 0);
    part(new THREE.ConeGeometry(0.17, 0.1, 4), materials.metal, 0, 0.35, 0).rotation.y = Math.PI / 4;
  } else if (type === 'planter') {
    part(new THREE.CylinderGeometry(0.3, 0.22, 0.45, 20), materials.terracotta, 0, 0.225, 0);
    part(new THREE.SphereGeometry(0.34, 14, 10), materials.leaves, 0, 0.62, 0);
    for (const [x, y, z] of [[0.18, 0.85, 0.1], [-0.15, 0.9, -0.08], [0.02, 0.95, -0.2], [-0.1, 0.8, 0.22]]) {
      part(geometries.flower, materials.flower, x, y, z).scale.setScalar(1.5);
    }
  } else if (type === 'sign') {
    const board = part(new THREE.BoxGeometry(0.7, 0.95, 0.03), materials.trim, 0, 1.05, 0);
    board.rotation.x = -0.14;
    for (const x of [-0.3, 0.3]) part(new THREE.BoxGeometry(0.04, 1.5, 0.04), materials.lowTable, x, 0.75, 0.06).rotation.x = -0.14;
    part(new THREE.BoxGeometry(0.04, 1.45, 0.04), materials.lowTable, 0, 0.7, -0.28).rotation.x = 0.3;
  } else {
    part(new THREE.CylinderGeometry(0.42, 0.24, 0.22, 20), materials.metal, 0, 0.45, 0);
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2;
      part(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 6), materials.metal, Math.cos(angle) * 0.25, 0.18, Math.sin(angle) * 0.25);
    }
    part(new THREE.ConeGeometry(0.2, 0.5, 10), materials.flame, 0, 0.78, 0);
  }
  group.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return group;
}

export function makeTable(table) {
  const spec = TYPES[table.type];
  if (spec.outdoor) return makeItem(table.type);
  const group = new THREE.Group();
  if (table.type === 'round') {
    const top = new THREE.Mesh(geometries.roundTop, materials.cloth);
    top.position.y = 0.745;
    const skirt = new THREE.Mesh(geometries.roundSkirt, materials.cloth);
    skirt.position.y = 0.365;
    group.add(top, skirt);
    const distance = spec.radius + 0.32;
    for (let i = 0; i < table.seats; i++) {
      const angle = (i / table.seats) * Math.PI * 2;
      const chair = makeChair();
      chair.position.set(Math.sin(angle) * distance, 0, Math.cos(angle) * distance);
      chair.rotation.y = angle;
      chair.userData.seat = true;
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
        chair.userData.seat = true;
        group.add(chair);
      }
    }
  }
  addTableStyling(group, table, spec);
  group.traverse((o) => { if (o.isMesh && !o.userData.model) { o.castShadow = true; o.receiveShadow = true; } });
  group.add(table.type === 'round' ? blobShadow(3.4, 3.4) : blobShadow(spec.width + 1.2, spec.depth + 2.2));
  return group;
}

export function rebuildTables() {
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

export function placeTable(index) {
  const table = state.tables[index];
  const mesh = tableMeshes[index];
  mesh.position.set(table.x, groundHeight(table.x, table.z), table.z);
  mesh.rotation.y = THREE.MathUtils.degToRad(table.rot);
  if (index === selected) placeRing(table);
}

export function placeRing(table) {
  const spec = TYPES[table.type];
  let halfX = spec.radius + 0.75;
  let halfZ = halfX;
  if (spec.ring) [halfX, halfZ] = spec.ring;
  else if (table.type !== 'round') { halfX = spec.width / 2 + 0.4; halfZ = spec.depth / 2 + (spec.plain ? 0.3 : 0.95); }
  selectionRing.scale.set(halfX, halfZ, 1);
  selectionRing.rotation.set(-Math.PI / 2, 0, THREE.MathUtils.degToRad(table.rot));
  selectionRing.position.set(table.x, groundHeight(table.x, table.z) + 0.012, table.z);
}

export function clampToRoom(table) {
  // Alt kan stå både inne og ute, så grensen er området rundt låven, ikke veggene.
  table.x = clamp(table.x, GROUND.minX + 1, GROUND.maxX - 1);
  table.z = clamp(table.z, GROUND.minZ + 1, GROUND.maxZ - 1);
}

// Viser hvilket bord som er valgt: ringen i modellen og feltene i panelet.
export function updateSelection() {
  const table = selected !== null ? state.tables[selected] : null;
  if (!table) select(null);
  else selectProp(null);
  const prop = table ? null : selectedProp();
  selectionRing.visible = Boolean(table || prop);
  for (const control of [ui.rotate, ui.duplicate, ui.remove]) control.disabled = !table;
  if (prop) ui.rotate.disabled = false;
  if (ui.reset) ui.reset.disabled = !prop || !state.props[prop.userData.prop.id];
  const hasSeats = Boolean(table) && TYPES[table.type].maxSeats > 0;
  ui.seats.disabled = !hasSeats;
  if (table) {
    placeRing(table);
    ui.seats.max = TYPES[table.type].maxSeats;
    ui.seats.value = hasSeats ? table.seats : '';
    ui.hint.textContent = hasSeats
      ? `${TYPES[table.type].label}. Plass til opptil ${TYPES[table.type].maxSeats}. Dra for å flytte, roter med R eller venstre og høyre piltast.`
      : `${TYPES[table.type].label}. Dra for å flytte, roter med R eller venstre og høyre piltast.`;
  } else if (prop) {
    placePropRing(prop);
    ui.seats.value = '';
    ui.hint.textContent = `${prop.userData.prop.name}. Dra for å flytte, roter med R eller venstre og høyre piltast. «Sett tilbake» flytter det dit det sto.`;
  } else {
    ui.seats.value = '';
    ui.hint.textContent = 'Klikk på et bord for å velge det. Dobbeltklikk på et møbel for å flytte det.';
  }
}
