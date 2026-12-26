// 3D-modeller og fotograferte teksturer (Poly Haven, CC0), og hvordan de settes inn.
// Siden starter med de tegnede flatene og kassemøblene. Når filene er lastet,
// byttes de ut. Feiler en fil, blir den tegnede varianten stående.
import * as THREE from 'three';

export const ASSETS = '/venue/assets/';
export const models = {};
export const tintCache = new Map();
export const noRaycast = () => {};

export function modelInstance(key, { scale = [1, 1, 1], spin = 0, tint = null } = {}) {
  const inner = models[key].clone();
  inner.traverse((o) => {
    if (!o.isMesh) return;
    o.raycast = noRaycast; // modellene har mange trekanter, og skal ikke kunne klikkes
    if (tint !== null && tint !== undefined) {
      const cacheKey = `${o.material.uuid}:${tint}`;
      if (!tintCache.has(cacheKey)) {
        const copy = o.material.clone();
        copy.color.multiply(new THREE.Color(tint));
        tintCache.set(cacheKey, copy);
      }
      o.material = tintCache.get(cacheKey);
    }
  });
  inner.scale.set(...scale);
  inner.rotation.y = spin;
  const outer = new THREE.Group();
  outer.add(inner);
  return outer;
}

export function applyPhoto(material, maps, roughness = 1) {
  if (maps.diff) {
    material.map = maps.diff;
    if (material.emissiveMap) material.emissiveMap = maps.diff;
  }
  if (maps.nor) material.normalMap = maps.nor;
  if (maps.rough) material.roughnessMap = maps.rough;
  material.bumpMap = null;
  material.roughness = roughness;
  material.needsUpdate = true;
}
