// Bakken rundt låven: tunet, låvebrua, nabobygg og trær.
import * as THREE from 'three';
import { ROOM, GROUND, SHELL, YARD_LEVEL, RAMP } from './config.js';
import { materials, groundGroup, quad, beam, box } from './stage.js';

// Høyden på bakken. Låvegulvet ligger på 0, tunet ligger lavere, og låvebrua skrår imellom.
export function groundHeight(x, z) {
  const edge = ROOM.length / 2 + SHELL + 0.03;
  if (Math.abs(x) <= edge && Math.abs(z) <= ROOM.width / 2 + SHELL + 0.03) return 0;
  if (x > edge && x <= RAMP.end && z >= RAMP.z0 && z <= RAMP.z1) return (YARD_LEVEL * (x - edge)) / (RAMP.end - edge);
  return YARD_LEVEL;
}

// Bakken rundt låven: låven står på en steinmur, og låvebrua skrår opp fra tunet til døra,
// slik bildene viser. Rundt ligger gress, grusvei og tun, et nabobygg og bjørker.
export function buildGround() {
  const add = (...objects) => groundGroup.add(...objects);
  const low = new THREE.Group(); // alt som står nede på tunet
  low.position.y = YARD_LEVEL;
  add(low);
  const flat = (width, depth, x, z, y, material) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    return mesh;
  };
  const centerX = (GROUND.minX + GROUND.maxX) / 2;
  low.add(flat(GROUND.maxX - GROUND.minX + 60, GROUND.maxZ - GROUND.minZ + 60, centerX, 0, -0.04, materials.grass));
  low.add(flat(GROUND.maxX + 4 - RAMP.end, RAMP.z1 - RAMP.z0, (RAMP.end + GROUND.maxX + 4) / 2, (RAMP.z0 + RAMP.z1) / 2, -0.02, materials.gravel));
  const yard = new THREE.Mesh(new THREE.CircleGeometry(8, 40), materials.gravel);
  yard.rotation.x = -Math.PI / 2;
  yard.position.set(40, -0.025, 0.1);
  yard.receiveShadow = true;
  low.add(yard);

  // Steinmuren under låven og tilbygget
  const xo = ROOM.length / 2 + SHELL;
  const zo = ROOM.width / 2 + SHELL;
  const depth = -YARD_LEVEL;
  add(
    box(-xo, xo, -zo, zo, depth - 0.02, materials.stone, YARD_LEVEL),
    box(-xo, -5, zo, zo + 5, depth, materials.stone, YARD_LEVEL),
  );

  // Låvebrua: en skrå grusrampe med steinsider og rødt rekkverk som følger hellingen
  const start = xo + 0.03;
  const { end, z0, z1 } = RAMP;
  const ramp = quad([start, 0, z1], [end, YARD_LEVEL, z1], [end, YARD_LEVEL, z0], [start, 0, z0], materials.gravel, 1, 1);
  add(ramp);
  for (const z of [z0, z1]) {
    const side = new THREE.BufferGeometry();
    side.setAttribute('position', new THREE.Float32BufferAttribute([start, 0, z, start, YARD_LEVEL, z, end, YARD_LEVEL, z], 3));
    side.computeVertexNormals();
    const sideMaterial = materials.stone.clone();
    sideMaterial.side = THREE.DoubleSide;
    add(new THREE.Mesh(side, sideMaterial));
  }
  // Rekkverket, etter bildet: stolper med fire liggende røde bord og en rekke på toppen,
  // på en lav steinkant, fra låveveggen og et stykke nedover brua.
  const railStart = start + 0.25;
  const railLength = 7.2;
  const heightAt = (x) => groundHeight(x, (z0 + z1) / 2);
  const along = (lift, z, thickness, depth, material) => {
    const rail = beam([railStart, heightAt(railStart) + lift, z], [railStart + railLength, heightAt(railStart + railLength) + lift, z], thickness, depth);
    rail.material = material;
    rail.castShadow = true;
    return rail;
  };
  for (const [z, inward] of [[z0 + 0.15, 1], [z1 - 0.15, -1]]) {
    add(along(0.1, z, 0.3, 0.24, materials.stone));
    for (const lift of [0.38, 0.6, 0.82, 1.04]) add(along(lift, z + inward * 0.07, 0.03, 0.15, materials.redWall));
    add(along(1.2, z, 0.16, 0.05, materials.redWall));
    for (let x = railStart; x <= railStart + railLength + 0.01; x += railLength / 3) {
      add(box(x - 0.06, x + 0.06, z - 0.06, z + 0.06, 1.2, materials.redWall, heightAt(x)));
    }
  }

  // Nabobygget til venstre for veien, som på bildet av gårdsplassen
  low.add(box(27, 39, -17, -10, 3.2, materials.redWall));
  for (const side of [-1, 1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.15, 4.5), materials.roofOut);
    slab.position.set(33, 4.3, -13.5 + side * 1.75);
    slab.rotation.x = side * 0.62;
    slab.castShadow = true;
    low.add(slab);
  }

  // Bjørker
  const trunkGeometry = new THREE.CylinderGeometry(0.1, 0.16, 5, 10);
  const crownGeometry = new THREE.SphereGeometry(2, 14, 10);
  for (const [x, z, scale] of [[22.5, -4.8, 1.25], [33, 14, 1.2], [19.5, 9, 0.9], [43, -9, 1.1], [-22, -12, 1.2], [-20, 14, 1]]) {
    const trunk = new THREE.Mesh(trunkGeometry, materials.trunk);
    trunk.position.set(x, 2.5 * scale, z);
    trunk.scale.setScalar(scale);
    trunk.castShadow = true;
    const crown = new THREE.Mesh(crownGeometry, materials.crown);
    crown.position.set(x, 6 * scale, z);
    crown.scale.set(scale, scale * 1.35, scale);
    crown.castShadow = true;
    low.add(trunk, crown);
  }
}
