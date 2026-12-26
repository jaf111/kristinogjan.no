// Selve låven: gulv, vegger, tak med bjelker og lyslenker, og låven sett utenfra.
import * as THREE from 'three';
import { ROOM, EAVE, TILE, SHELL, LEDGES, LEDGE_BUMP } from './config.js';
import { sun, glowPoints, materials, geometries, roomGroup, roofGroup, exteriorGroup, emptyGroup, quad, beam, drape, box } from './stage.js';
import { state } from './store.js';
import { tileUV } from './textures.js';

export let drapeGroup = null; // draperingene vises bare når man går rundt, så de ikke dekker bordene
const tulle = materials.drape.clone(); // tynnere enn draperingene i taket
tulle.opacity = 0.6;

export function buildRoom() {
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
      // Skråstivere fra gulvet ved veggen og opp til sperrene, som på bildene
      beam([x, 0, -halfW + 0.15], [x, mid, -halfW / 2], 0.14, 0.16),
      beam([x, 0, halfW - 0.15], [x, mid, halfW / 2], 0.14, 0.16),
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
    // Hvit tyll surret rundt skråstiverne langs nordveggen, som i gårdens video. To av dem har lyslenke.
    if (k >= 2 && k <= 5) {
      const foot = new THREE.Vector3(x, 0, -halfW + 0.15);
      const head = new THREE.Vector3(x, mid, -halfW / 2);
      const along = (t) => foot.clone().lerp(head, t);
      const wrap = beam(along(0.1).toArray(), along(0.78).toArray(), 0.25, 0.27);
      wrap.material = tulle;
      roofGroup.add(wrap);
      if (k === 2 || k === 5) {
        for (let i = 0; i < 14; i++) {
          const p = along(0.1 + (0.66 * i) / 13);
          bulbs.push([p.x + (i % 2 ? 0.15 : -0.15), p.y, p.z + 0.1]);
        }
      }
    }
  }
  // Benken langs nordveggen. Ved hver skråstiver går den litt ut i rommet rundt foten.
  for (const ledge of LEDGES) {
    roomGroup.add(box(ledge.x0, ledge.x1, -halfW, -halfW + ledge.depth, ledge.height, materials.stage));
    for (let k = 1; k <= trussCount; k++) {
      const x = -halfL + (ROOM.length / (trussCount + 1)) * k;
      const x0 = Math.max(ledge.x0, x - LEDGE_BUMP.half);
      const x1 = Math.min(ledge.x1, x + LEDGE_BUMP.half);
      if (x1 - x0 < 0.2) continue;
      roomGroup.add(box(x0, x1, -halfW + ledge.depth, -halfW + ledge.depth + LEDGE_BUMP.extra, ledge.height, materials.stage));
    }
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
  roofGroup.add(glowPoints(bulbs));

  buildExterior(ridge);

  sun.position.set(12, ridge + 14, -6);
  sun.target.position.set(8, 0, 0);
  const reach = 40;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: ridge + 25 });
  sun.shadow.camera.updateProjectionMatrix();
}

// Låven sett utenfra: røde vegger med hvite detaljer og mørkt tak, etter bildene.
// Ytterflatene har bare en utside, så de ikke skjuler rommet når man står inne.
export function buildExterior(ridge) {
  emptyGroup(exteriorGroup);
  const add = (...objects) => exteriorGroup.add(...objects);
  const xo = ROOM.length / 2 + SHELL;
  const zo = ROOM.width / 2 + SHELL;
  const top = ridge + 0.15;

  const north = new THREE.Mesh(tileUV(new THREE.PlaneGeometry(xo * 2, EAVE), xo * 2, EAVE), materials.redWall);
  north.position.set(0, EAVE / 2, -zo);
  north.rotation.y = Math.PI;
  const south = new THREE.Mesh(north.geometry, materials.redWall);
  south.position.set(0, EAVE / 2, zo);

  const shape = new THREE.Shape();
  shape.moveTo(-zo, 0);
  shape.lineTo(zo, 0);
  shape.lineTo(zo, EAVE);
  shape.lineTo(0, top);
  shape.lineTo(-zo, EAVE);
  shape.closePath();
  const gable = new THREE.ShapeGeometry(shape);
  const uv = gable.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / TILE, uv.getY(i) / TILE);
  const west = new THREE.Mesh(gable, materials.redWall);
  west.position.x = -xo;
  west.rotation.y = -Math.PI / 2;
  const east = new THREE.Mesh(gable, materials.redWall);
  east.position.x = xo;
  east.rotation.y = Math.PI / 2;
  add(north, south, west, east);

  // Taket med utstikk
  const over = 0.45;
  const xr = xo + 0.4;
  const zr = zo + over;
  const low = EAVE - (over * (top - EAVE)) / zo + 0.1;
  const high = top + 0.1;
  add(
    quad([-xr, low, -zr], [-xr, high, 0], [xr, high, 0], [xr, low, -zr], materials.roofOut, 1, 1),
    quad([xr, low, zr], [xr, high, 0], [-xr, high, 0], [-xr, low, zr], materials.roofOut, 1, 1),
  );

  // Hvite hjørnebord, brede hvite vindskier langs gavlene og hvitt bord langs takfoten
  for (const [x, z] of [[-xo, -zo], [-xo, zo], [xo, -zo], [xo, zo]]) {
    add(box(x - 0.08, x + 0.08, z - 0.08, z + 0.08, EAVE, materials.trim));
  }
  for (const x of [-xr, xr]) {
    for (const side of [-1, 1]) {
      const board = beam([x, low - 0.12, side * (zr + 0.05)], [x, high - 0.1, 0], 0.1, 0.4);
      board.material = materials.trim;
      add(board);
    }
  }
  for (const side of [-1, 1]) {
    add(box(-xr, xr, side * zr - 0.04, side * zr + 0.04, 0.2, materials.trim, low - 0.16));
  }

  // Gavlen mot tunet, etter bildet: rød dobbeltdør med hvite kryss, og et lavt,
  // bredt vindu med hvite gardiner på hver side, i høyde med toppen av døra.
  const doorHeight = 2.6;
  const door = new THREE.Mesh(new THREE.PlaneGeometry(3.2, doorHeight), materials.outerDoor);
  door.position.set(xo + 0.02, doorHeight / 2, 0.1);
  door.rotation.y = Math.PI / 2;
  add(door);
  add(
    box(xo, xo + 0.07, -1.66, -1.5, doorHeight + 0.1, materials.trim),
    box(xo, xo + 0.07, 1.7, 1.86, doorHeight + 0.1, materials.trim),
    box(xo, xo + 0.07, -1.66, 1.86, 0.16, materials.trim, doorHeight),
  );
  const windowWidth = 1.3;
  const windowHeight = 0.8;
  const windowBottom = doorHeight - windowHeight;
  for (const z of [-3.35, 3.55]) {
    add(
      box(xo, xo + 0.06, z - windowWidth / 2, z + windowWidth / 2, windowHeight, materials.trim, windowBottom),
      box(xo + 0.06, xo + 0.08, z - windowWidth / 2 + 0.09, z + windowWidth / 2 - 0.09, windowHeight - 0.18, materials.windowCurtain, windowBottom + 0.09),
    );
  }
  add(box(xo, xo + 0.14, 4.5, 4.72, 0.14, materials.trim, 2.5)); // utelampe

  // Klokketårnet på mønet, like innenfor gavlen
  const cx = xo - 1.8;
  const towerBase = top - 0.35;
  add(
    box(cx - 0.45, cx + 0.45, -0.45, 0.45, 0.85, materials.redWall, towerBase),
    box(cx - 0.52, cx + 0.52, -0.52, 0.52, 0.07, materials.trim, towerBase + 0.85),
    box(cx - 0.28, cx + 0.28, -0.28, 0.28, 0.5, materials.dark, towerBase + 0.92),
    box(cx - 0.55, cx + 0.55, -0.55, 0.55, 0.08, materials.trim, towerBase + 1.47),
  );
  for (const [dx, dz] of [[-0.4, -0.4], [-0.4, 0.4], [0.4, -0.4], [0.4, 0.4]]) {
    add(box(cx + dx - 0.05, cx + dx + 0.05, dz - 0.05, dz + 0.05, 0.55, materials.trim, towerBase + 0.92));
  }
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.82, 0.8, 4), materials.roofOut);
  cap.position.set(cx, towerBase + 1.95, 0);
  cap.rotation.y = Math.PI / 4;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.6, 6), materials.dark);
  spire.position.set(cx, towerBase + 2.6, 0);
  add(cap, spire);


  // Tilbygget med kjøkken og WC på sørsiden
  add(
    box(-xo, -5, zo, zo + 5, 2.6, materials.redWall),
    box(-xo - 0.2, -4.8, zo, zo + 5.2, 0.15, materials.roofOut, 2.6),
  );
}
