// Bakken rundt låven: tunet, låvebrua, nabobygg og trær.
import * as THREE from 'three';
import { ROOM, GROUND, SHELL, YARD_LEVEL, RAMP } from './config.js';
import { standard, materials, groundGroup, quad, beam, box } from './stage.js';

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
  const yard = new THREE.Mesh(new THREE.CircleGeometry(11, 48), materials.gravel);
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

  // Husene rundt tunet, etter bildene fra gårdsplassen. Plasseringen er omtrentlig.
  // Et hus med saltak. Mønet går langs x, og gavlene vender mot øst og vest.
  const house = (x0, x1, z0, z1, wallHeight, roofHeight, wall, roof) => {
    const halfDepth = (z1 - z0) / 2;
    const middle = (z0 + z1) / 2;
    low.add(box(x0, x1, z0, z1, wallHeight, wall));
    const gableWall = wall.clone();
    gableWall.side = THREE.DoubleSide;
    for (const x of [x0, x1]) {
      const gable = new THREE.BufferGeometry();
      gable.setAttribute('position', new THREE.Float32BufferAttribute(
        [x, wallHeight, z0, x, wallHeight, z1, x, wallHeight + roofHeight, middle], 3,
      ));
      gable.computeVertexNormals();
      low.add(new THREE.Mesh(gable, gableWall));
    }
    const slope = Math.hypot(halfDepth, roofHeight);
    for (const side of [-1, 1]) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 + 0.7, 0.14, slope + 0.45), roof);
      slab.position.set((x0 + x1) / 2, wallHeight + roofHeight / 2 + 0.05, middle + side * (halfDepth / 2 + 0.1));
      slab.rotation.x = side * Math.atan2(roofHeight, halfDepth);
      slab.castShadow = true;
      low.add(slab);
    }
  };
  // Vindu med hvit karm på en gavl mot øst (x) eller en langvegg mot sør (z)
  const pane = standard(0x2f3a40, { roughness: 0.2 });
  const windowEast = (x, z, y, width, height) => low.add(
    box(x, x + 0.06, z - width / 2 - 0.08, z + width / 2 + 0.08, height + 0.16, materials.trim, y - 0.08),
    box(x + 0.06, x + 0.08, z - width / 2, z + width / 2, height, pane, y),
  );
  const windowSouth = (x, z, y, width, height) => low.add(
    box(x - width / 2 - 0.08, x + width / 2 + 0.08, z, z + 0.06, height + 0.16, materials.trim, y - 0.08),
    box(x - width / 2, x + width / 2, z + 0.06, z + 0.08, height, pane, y),
  );

  // Tunet, etter bildet tatt fra innkjørselen: veien kommer fra sørøst og deler seg. Til venstre går den
  // mot parkeringen og de lave røde husene, til høyre opp til tunet foran låvebrua. På plenen mellom
  // veiene står flaggstanga. Det gule huset står langs låven, og det røde huset skjermer veien opp
  // til låvebrua. Det hvite bolighuset ligger lengst til høyre. Avstandene er anslag.
  const road = (x0, z0, x1, z1, width) => {
    const length = Math.hypot(x1 - x0, z1 - z0);
    const strip = flat(length + width * 0.6, width, (x0 + x1) / 2, (z0 + z1) / 2, -0.015, materials.gravel);
    strip.rotation.z = Math.atan2(-(z1 - z0), x1 - x0);
    low.add(strip);
  };
  road(52, 44, 36, 27, 4.5); // innkjørselen
  road(36, 27, 8, 25, 4); // til venstre, mot parkeringen
  road(36, 27, 42, 9, 5); // til høyre, opp til tunet
  low.add(flat(20, 11, 0, 27, -0.018, materials.gravel)); // parkeringsplassen

  // Det røde huset sør for låvebrua: to etasjer, hvite vinduer og pipe
  const tiles = standard(0x8a8a88, { roughness: 0.9 });
  house(30, 37.5, 7, 13, 4.3, 2.6, materials.redWall, tiles);
  windowEast(37.5, 10, 1.2, 1.0, 1.1);
  windowEast(37.5, 10, 4.0, 1.0, 1.0);
  windowSouth(32.2, 13, 1.3, 0.6, 1.1);
  windowSouth(35.2, 13, 1.3, 0.6, 1.1);
  low.add(box(32.4, 32.9, 9.6, 10.1, 1.1, standard(0x9a5a48, { roughness: 1 }), 6.3)); // pipe

  // Det gule huset, som står langs sørsiden av låven
  house(6, 14, 12, 18, 3.6, 2.4, standard(0xdd9a3c, { roughness: 0.9 }), tiles);
  windowEast(14, 15, 1.2, 0.9, 1.1);

  // Det hvite bolighuset med svart tak, lengst til høyre
  const blackRoof = standard(0x1d2126, { roughness: 0.7 });
  house(46, 58, -16, -8, 5.2, 1.8, standard(0xf0eee8, { roughness: 0.9 }), blackRoof);
  for (const x of [48, 51, 54, 57]) {
    windowSouth(x, -8, 1.0, 1.0, 1.2);
    windowSouth(x, -8, 3.4, 1.0, 1.1);
  }

  // De lave røde husene til venstre, bortenfor parkeringen
  house(-26, -12, 20, 26, 3.0, 2.0, materials.redWall, blackRoof);

  // Flaggstanga på plenen mellom veiene
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 11, 10), materials.trim);
  pole.position.set(24, 5.5, 20);
  pole.castShadow = true;
  const blue = standard(0x1f3f7a, { roughness: 0.9 });
  low.add(
    pole,
    box(24.08, 25.9, 19.98, 20.02, 1.3, standard(0xba2532, { roughness: 0.9 }), 9.5),
    box(24.55, 24.9, 19.97, 20.03, 1.3, materials.trim, 9.5),
    box(24.08, 25.9, 19.97, 20.03, 0.34, materials.trim, 9.98),
    box(24.64, 24.81, 19.96, 20.04, 1.3, blue, 9.5),
    box(24.08, 25.9, 19.96, 20.04, 0.16, blue, 10.07),
  );

  // Bjørker
  const trunkGeometry = new THREE.CylinderGeometry(0.1, 0.16, 5, 10);
  const crownGeometry = new THREE.SphereGeometry(2, 14, 10);
  for (const [x, z, scale] of [[22.5, -4.8, 1.25], [20, 14, 1.2], [44, 20, 0.9], [38, -15, 1.1], [-22, -12, 1.2], [-20, 14, 1]]) {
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
