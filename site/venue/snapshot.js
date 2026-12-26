// Et avtrykk av alt som står i modellen. Brukes til å sjekke koden uten å tegne noe.
import * as THREE from 'three';
import { scene } from './stage.js';

export function snapshot() {
  scene.updateMatrixWorld(true);
  const rows = [];
  const position = new THREE.Vector3();
  const size = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const fixed = (v) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2);
  scene.traverse((o) => {
    if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite && !o.isLight) return;
    o.getWorldPosition(position);
    o.getWorldQuaternion(turn);
    let shown = true;
    for (let p = o; p; p = p.parent) shown = shown && p.visible;
    const geometry = o.geometry;
    if (geometry) {
      geometry.computeBoundingBox();
      geometry.boundingBox.getSize(size);
    } else size.set(0, 0, 0);
    const material = Array.isArray(o.material) ? o.material[0] : o.material;
    rows.push([
      o.type, fixed(position.x), fixed(position.y), fixed(position.z),
      fixed(Math.abs(turn.x)), fixed(Math.abs(turn.y)), fixed(Math.abs(turn.z)), fixed(Math.abs(turn.w)),
      fixed(size.x), fixed(size.y), fixed(size.z),
      geometry ? geometry.attributes.position.count : 0, o.count ?? '',
      material && material.color ? material.color.getHexString() : '', shown ? 1 : 0,
    ].join(' '));
  });
  return rows.sort();
}
