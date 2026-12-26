// Møblene som står i lokalet fra før, og som kan flyttes: dobbeltklikk for å velge, dra for å flytte.
// Det som står i baren, på scenen og på veggene er ikke med her, og står fast.
import * as THREE from 'three';
import { round2 } from './config.js';
import { groundHeight } from './ground.js';
import { fixedGroup, selectionRing } from './stage.js';
import { state } from './store.js';

export const propGroups = [];
let selectedId = null;

export function clearProps() { propGroups.length = 0; }

// Samler delene til ett møbel i en gruppe rundt midten av møbelet, så det kan flyttes og roteres.
// Delene lages med plasseringen de har i lokalet fra før.
export function movable(id, name, ...objects) {
  const bounds = new THREE.Box3();
  for (const object of objects) bounds.expandByObject(object);
  const cx = (bounds.min.x + bounds.max.x) / 2;
  const cz = (bounds.min.z + bounds.max.z) / 2;
  const group = new THREE.Group();
  for (const object of objects) {
    object.position.x -= cx;
    object.position.z -= cz;
    group.add(object);
  }
  group.userData.prop = {
    id,
    name,
    home: [cx, cz],
    half: [(bounds.max.x - bounds.min.x) / 2 + 0.1, (bounds.max.z - bounds.min.z) / 2 + 0.1],
  };
  propGroups.push(group);
  fixedGroup.add(group);
  placeProp(group);
  return group;
}

export function placeProp(group) {
  const { id, home } = group.userData.prop;
  const moved = state.props[id];
  const x = moved ? moved[0] : home[0];
  const z = moved ? moved[1] : home[1];
  group.position.set(x, groundHeight(x, z), z);
  group.rotation.y = THREE.MathUtils.degToRad(moved ? moved[2] : 0);
  if (id === selectedId) placePropRing(group);
}

export function selectProp(id) { selectedId = id; }
export function selectedProp() {
  return selectedId === null ? null : propGroups.find((group) => group.userData.prop.id === selectedId) || null;
}

export function placePropRing(group) {
  const { half } = group.userData.prop;
  selectionRing.scale.set(half[0], half[1], 1);
  selectionRing.rotation.set(-Math.PI / 2, 0, group.rotation.y);
  selectionRing.position.set(group.position.x, group.position.y + 0.012, group.position.z);
}

export function moveProp(group, x, z) {
  const { id } = group.userData.prop;
  state.props[id] = [round2(x), round2(z), state.props[id] ? state.props[id][2] : 0];
  placeProp(group);
}

export function rotateProp(group, step = 15) {
  const { id, home } = group.userData.prop;
  const now = state.props[id] || [round2(home[0]), round2(home[1]), 0];
  state.props[id] = [now[0], now[1], (((now[2] + step) % 360) + 360) % 360];
  placeProp(group);
}

// Setter møbelet tilbake der det står i lokalet fra før.
export function resetProp(group) {
  delete state.props[group.userData.prop.id];
  placeProp(group);
}
