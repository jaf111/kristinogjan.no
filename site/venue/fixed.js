// Det som står fast i lokalet: scene, bar, garderobe, lounge, dører, gardin og gårdens egne ting.
import * as THREE from 'three';
import { ROOM, EAVE, CURTAIN_X } from './config.js';
import { models, modelInstance } from './models.js';
import { movable, clearProps } from './props.js';
import { glowPoints, blobShadow, standard, materials, geometries, fixedGroup, guideGroup, beam, box, label } from './stage.js';
import { state } from './store.js';
import { randomSource, woodTexture } from './textures.js';
import { ui } from './ui.js';

export let curtain = null;

export function buildFixed() {
  clearProps();
  const fixedGlow = [];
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
  // Scenen har to brede trinn i lys furu langs hele forkanten, og et rødt teppe oppå.
  const pine = standard(0xd2a468, { roughness: 0.6 });
  add(
    box(-3.8, -0.5, 2.8, south, 0.45, materials.stage),
    box(-3.8, -0.5, 2.45, 2.8, 0.3, pine),
    box(-3.8, -0.5, 2.1, 2.45, 0.15, pine),
    box(-3.8, -0.5, 2.78, 2.8, 0.45, pine),
    box(-3.3, -1.1, 3.2, 4.6, 0.012, standard(0x8c3a34, { roughness: 1 }), 0.45),
    // Mikrofonstativ
    box(-2.22, -2.18, 3.48, 3.52, 1.45, materials.metal, 0.45),
    box(-2.36, -2.04, 3.36, 3.64, 0.02, materials.metal, 0.462),
    // Høyttalere mellom scenen og baren
    box(0.25, 0.85, 3.0, 3.55, 0.75, materials.dark),
    box(0.3, 0.8, 3.05, 3.5, 0.8, materials.dark, 0.75),
  );
  // Liten lysrigg over scenen: en stang i taket med to sølvfargede lyskastere
  // og en liten diskokule.
  const chrome = standard(0xd8dadd, { roughness: 0.15, metalness: 0.9 });
  const rigY = 3.05;
  add(
    box(-2.9, -1.4, 3.38, 3.42, 0.04, materials.metal, rigY),
    box(-2.82, -2.8, 3.39, 3.41, 0.35, materials.metal, rigY),
    box(-1.5, -1.48, 3.39, 3.41, 0.35, materials.metal, rigY),
  );
  for (const x of [-2.6, -2.3]) {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.24, 20), chrome);
    can.position.set(x, rigY - 0.16, 3.36);
    can.rotation.x = -0.5;
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.08, 20), materials.bulb);
    lens.position.set(0, -0.121, 0);
    lens.rotation.x = Math.PI / 2;
    can.add(lens);
    add(can);
  }
  const discoBall = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 2), standard(0xe6e8ee, { roughness: 0.05, metalness: 1, flatShading: true }));
  discoBall.position.set(-1.8, rigY - 0.22, 3.4);
  add(discoBall, box(-1.803, -1.797, 3.397, 3.403, 0.12, materials.metal, rigY - 0.12));
  guide(label('Scene', -2.15, 3.9, 0.47));

  // Pianoet står inntil sørveggen like vest for scenen, slik bildene viser.
  movable('piano', 'Piano',
    box(-5.6, -4.15, 4.42, south - 0.03, 0.86, materials.piano),
    box(-5.55, -4.2, 4.12, 4.42, 0.1, materials.piano, 0.66),
    box(-5.5, -4.25, 4.14, 4.4, 0.02, materials.keys, 0.76),
    box(-5.58, -5.5, 4.14, 4.42, 0.66, materials.piano),
    box(-4.25, -4.17, 4.14, 4.42, 0.66, materials.piano),
  );
  movable('piano-stool', 'Pianokrakk',     box(-5.15, -4.6, 3.55, 3.9, 0.48, materials.piano));
  guide(label('Piano', -4.88, 3.2, 0.02, 0.35));

  // Innrammede bilder på nordveggen
  for (const [x, width] of [[-6.5, 0.7], [-2.2, 0.5], [2.6, 0.8], [6.2, 0.55], [10.4, 0.7]]) {
    add(
      box(x - width / 2, x + width / 2, -south + 0.02, -south + 0.06, width * 0.75, materials.frame, 1.55),
      box(x - width / 2 + 0.05, x + width / 2 - 0.05, -south + 0.06, -south + 0.07, width * 0.75 - 0.1, materials.picture, 1.6),
    );
  }
  // Baren: mørk front med rødbrun, blank disk, og en lavere grå arbeidsbenk med vask innenfor.
  const steel = standard(0xc6c9cd, { roughness: 0.35, metalness: 0.15 });
  const black = standard(0x1b1b1d, { roughness: 0.6 });
  add(
    box(1.6, 5.9, 2.8, 3.3, 1.08, materials.bar),
    box(1.55, 5.95, 2.72, 3.36, 0.05, materials.barTop, 1.08),
    box(1.6, 5.9, 3.3, 3.7, 0.9, standard(0x8d8f92, { roughness: 0.6 })),
    box(3.2, 3.8, 3.36, 3.66, 0.012, steel, 0.9),
    box(3.47, 3.53, 3.36, 3.4, 0.22, steel, 0.9),
    box(3.47, 3.53, 3.4, 3.52, 0.03, steel, 1.1),
    // Endestykke på baren mot inngangen, og lysere gulv i barområdet
    box(5.8, 5.9, 3.3, 4.2, 1.08, materials.bar),
    box(5.76, 5.95, 3.3, 4.24, 0.05, materials.barTop, 1.08),
    box(1.4, 6.1, 2.4, south - 0.02, 0.008, standard(0xb48c5c, { roughness: 0.5 })),
    // Stang over bardisken, med stolper i hver ende
    box(1.55, 5.95, 2.76, 2.82, 0.05, materials.dark, 2.25),
    box(1.57, 1.63, 2.76, 2.82, 1.17, materials.dark, 1.08),
    box(5.87, 5.93, 2.76, 2.82, 1.17, materials.dark, 1.08),
  );
  // Burgunderrøde fløyelsgardiner i endene av stanga og ved scenekanten
  const velvet = standard(0x5a1420, { roughness: 0.55, side: THREE.DoubleSide });
  for (const [x, bottom] of [[5.72, 0.1], [1.78, 1.13], [-0.42, 0.5]]) {
    const geometry = new THREE.PlaneGeometry(0.9, 2.25 - bottom, 30, 1);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      position.setZ(i, 0.05 * Math.sin((position.getX(i) * Math.PI * 2) / 0.2));
    }
    geometry.computeVertexNormals();
    const drop = new THREE.Mesh(geometry, velvet);
    drop.scale.x = 0.36;
    drop.position.set(x, (2.25 + bottom) / 2, 2.74);
    drop.castShadow = true;
    add(drop);
  }
  add(box(-0.48, -0.36, 2.72, 2.78, 2.3, materials.beam)); // stolpen gardinen ved scenen henger på
  // Lyslenke langs stanga
  for (let x = 1.9; x < 5.8; x += 0.45) {
    const bulb = new THREE.Mesh(geometries.bulb, materials.bulb);
    bulb.position.set(x, 2.17, 2.79);
    fixedGlow.push(bulb.position.toArray());
    add(bulb);
  }
  // Inntil veggen bak baren, fra øst mot vest: lyst skap med skyvedører, grønt
  // retrokjøleskap, lavt svart skap med stålplate og et kjøleskap i stål.
  const honey = standard(0xc49352, { roughness: 0.6 });
  const fridgeGreen = standard(0x5f9a78, { roughness: 0.35 });
  add(
    box(4.0, 5.85, 4.42, south - 0.02, 1.3, honey),
    box(3.97, 5.88, 4.39, south - 0.02, 0.04, standard(0xa87a40, { roughness: 0.5 }), 1.3),
    box(4.915, 4.935, 4.405, 4.42, 1.1, materials.frame, 0.12),
    box(4.05, 5.8, 4.405, 4.42, 0.03, materials.frame, 0.08),
    box(3.3, 3.9, 4.38, south - 0.02, 1.5, fridgeGreen),
    box(3.34, 3.37, 4.34, 4.38, 0.45, steel, 0.75),
    box(3.3, 3.9, 4.37, 4.38, 0.012, black, 1.08),
    box(2.3, 3.2, 4.42, south - 0.02, 0.88, black),
    box(2.28, 3.22, 4.4, south - 0.02, 0.03, steel, 0.88),
    box(1.65, 2.25, 4.38, south - 0.02, 1.7, steel),
    box(2.19, 2.22, 4.34, 4.38, 0.6, black, 0.8),
    box(2.45, 2.85, 3.85, 4.15, 0.24, materials.lowTable), // trappekrakk
  );
  // Svart tavle på veggen over baren, med en hylle på svarte konsoller under
  const slate = standard(0x39424a, { roughness: 0.9 });
  add(
    box(3.25, 4.65, south - 0.05, south - 0.02, 1.0, slate, 1.75),
    box(3.2, 4.9, south - 0.3, south - 0.02, 0.03, honey, 1.66),
    box(3.4, 3.43, south - 0.28, south - 0.02, 0.03, black, 1.63),
    box(3.4, 3.43, south - 0.05, south - 0.02, 0.25, black, 1.4),
    box(4.65, 4.68, south - 0.28, south - 0.02, 0.03, black, 1.63),
    box(4.65, 4.68, south - 0.05, south - 0.02, 0.25, black, 1.4),
  );
  guide(box(1.6, 5.9, 3.7, 4.38, 0.02, materials.barZone), label('Bar', 3.75, 4.05, 0.04, 0.4));

  // Gavebord.
  movable('gift-1', 'Gavebord', box(6.6, 9.9, 3.85, 4.25, 0.74, materials.cloth)); // trukket ut fra veggen, klar av skråstiveren
  movable('gift-2', 'Gavebord', box(6.0, 6.5, 3.4, 4.9, 0.74, materials.cloth));
  guide(label('Gavebord', 8.25, 4.1, 0.02, 0.35));

  // Garderoben: kjetting med kleshengere på veggen, gamle kister under, rød benk
  // og grått teppe foran, og et klesstativ ved siden av.
  const random = randomSource(41);
  const wallZ = south - 0.12;
  const sagging = (x0, x1, y, sag, z) => new THREE.CatmullRomCurve3(
    Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      return new THREE.Vector3(x0 + (x1 - x0) * t, y - sag * 4 * t * (1 - t), z);
    }),
  );
  const chain = sagging(11.5, 14.7, 1.78, 0.16, wallZ);
  add(new THREE.Mesh(new THREE.TubeGeometry(chain, 40, 0.012, 6), materials.metal));
  const hangerWood = standard(0xb98a55, { roughness: 0.7 });
  for (let i = 0; i < 26; i++) {
    const at = chain.getPoint((i + 0.5) / 26);
    const hanger = new THREE.Group();
    const hook = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.1, 0.012), materials.metal);
    hook.position.y = -0.05;
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.014), hangerWood);
    left.position.set(-0.1, -0.14, 0);
    left.rotation.z = 0.35;
    const right = left.clone();
    right.position.x = 0.1;
    right.rotation.z = -0.35;
    hanger.add(hook, left, right);
    hanger.position.copy(at);
    hanger.rotation.y = Math.PI / 2 + (random() - 0.5) * 0.9;
    add(hanger);
  }
  const lights = sagging(11.4, 14.8, 2.45, 0.3, south - 0.06);
  for (let i = 0; i <= 18; i++) {
    const bulb = new THREE.Mesh(geometries.bulb, materials.bulb);
    bulb.position.copy(lights.getPoint(i / 18));
    fixedGlow.push(bulb.position.toArray());
    add(bulb);
  }
  const brace = beam([11.55, 0.1, south - 0.1], [13.5, 2.75, south - 0.1], 0.22, 0.22);
  const hide = standard(0xd9d3c8, { roughness: 1 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), materials.lowTable);
  head.position.set(14.6, 0.98, 4.55);
  add(brace);
  movable('chest-1', 'Svart kiste',
    box(11.5, 12.3, 4.25, 4.8, 0.45, black),
    box(11.58, 12.2, 4.32, 4.74, 0.2, standard(0x2a2a2d, { roughness: 0.5 }), 0.45),
  );
  movable('chest-2', 'Trekiste med skinn',
    box(12.5, 13.4, 4.2, 4.8, 0.5, materials.lowTable),
    box(12.45, 13.45, 4.12, 4.82, 0.05, hide, 0.5),
    box(12.6, 13.3, 4.1, 4.13, 0.3, hide, 0.22),
  );
  movable('chest-3', 'Blå og rød kiste',
    box(13.6, 14.3, 4.25, 4.8, 0.4, standard(0x3f6088, { roughness: 0.7 })),
    box(13.65, 14.25, 4.3, 4.76, 0.34, standard(0x93302a, { roughness: 0.7 }), 0.4),
  );
  // Trefiguren av en sittende mann
  movable('figure', 'Trefigur',
    box(14.42, 14.78, 4.4, 4.75, 0.42, materials.lowTable),
    box(14.46, 14.74, 4.48, 4.7, 0.46, materials.lowTable, 0.42),
    head,
  );
  // Lysere gulv i garderoben og ved inngangen, og den røde benken inntil gavlveggen
  const benchRed = standard(0x9a2e26, { roughness: 0.7 });
  add(
    box(CURTAIN_X + 0.6, east - 0.05, 1.9, south - 0.02, 0.006, standard(0xc79b5c, { roughness: 0.5 })),
  );
  movable('bench', 'Rød benk',
    box(east - 0.5, east - 0.12, 2.3, 3.9, 0.05, benchRed, 0.4),
    box(east - 0.48, east - 0.14, 2.34, 2.42, 0.4, benchRed),
    box(east - 0.48, east - 0.14, 3.78, 3.86, 0.4, benchRed),
  );
  // Svart klesstativ ved siden av gavebordene
  movable('rack', 'Klesstativ',
    box(10.15, 10.19, 4.5, 4.54, 1.65, materials.metal),
    box(11.11, 11.15, 4.5, 4.54, 1.65, materials.metal),
    box(10.15, 11.15, 4.5, 4.54, 0.04, materials.metal, 1.61),
    box(10.15, 10.19, 4.25, 4.8, 0.04, materials.metal),
    box(11.11, 11.15, 4.25, 4.8, 0.04, materials.metal),
  );
  // Vinduene på hver side av låvedøra, med hvite gardiner trukket for
  for (const z of [-3.35, 3.55]) {
    add(
      box(east - 0.05, east - 0.01, z - 0.65, z + 0.65, 0.8, materials.windowFrame, 1.8),
      box(east - 0.07, east - 0.05, z - 0.57, z + 0.57, 0.64, materials.windowPane, 1.88),
      box(east - 0.12, east - 0.09, z - 0.72, z + 0.72, 0.95, materials.cloth, 1.68),
    );
  }
  const extinguisher = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 12), standard(0xc62a22, { roughness: 0.4 }));
  extinguisher.position.set(east - 0.15, 0.25, 4.3);
  add(extinguisher);
  guide(label('Garderobe', 13.1, 3.2, 0.02, 0.4));

  // Salongen i vest, tegnet etter bildene: mørkegrønne sofaer langs gavlveggen,
  // lave teakbord foran og lenestoler vendt mot sofaene.
  const furniture = (parts, x, z, turn, model = null) => {
    const ready = model && models[model.key];
    const group = ready ? modelInstance(model.key, model) : new THREE.Group();
    for (const [w, h, d, px, py, pz, material] of ready ? [] : parts) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      mesh.position.set(px, py, pz);
      mesh.castShadow = true;
      group.add(mesh);
    }
    group.add(blobShadow(parts[0][0] + 0.7, parts[0][2] + 0.8));
    group.position.set(x, 0, z);
    group.rotation.y = turn;
    const kind = model.key;
    counts[kind] = (counts[kind] || 0) + 1;
    movable(`${kind}-${counts[kind]}`, { sofa: 'Sofa', table: 'Salongbord' }[kind] || 'Lenestol', group);
  };
  const counts = {};
  const teak = standard(0x8a5a33, { roughness: 0.5 });
  const legs = (halfX, halfZ, height) => [-1, 1].flatMap((sx) => [-1, 1].map((sz) => (
    [0.05, height, 0.05, sx * halfX, height / 2, sz * halfZ, teak]
  )));
  // Sofa med ryggen mot lokal -z, og lengden langs lokal x.
  const sofa = (length, material) => [
    [length, 0.22, 0.7, 0, 0.31, 0.05, material],
    [length, 0.45, 0.16, 0, 0.62, -0.34, material],
    [0.14, 0.34, 0.8, -length / 2 + 0.07, 0.42, 0, material],
    [0.14, 0.34, 0.8, length / 2 - 0.07, 0.42, 0, material],
    ...legs(length / 2 - 0.1, 0.3, 0.2),
  ];
  const armchair = (material) => [
    [0.62, 0.18, 0.6, 0, 0.36, 0.03, material],
    [0.62, 0.42, 0.12, 0, 0.62, -0.27, material],
    [0.08, 0.2, 0.6, -0.31, 0.5, 0, material],
    [0.08, 0.2, 0.6, 0.31, 0.5, 0, material],
    ...legs(0.26, 0.24, 0.27),
  ];
  const lowTable = (lengthZ) => [
    [0.6, 0.04, lengthZ, 0, 0.46, 0, teak],
    [0.26, 0.006, lengthZ * 0.55, 0, 0.483, 0, materials.cloth], // hvit løper
    ...legs(0.24, lengthZ / 2 - 0.1, 0.46),
  ];
  const green = standard(0x2f4034, { roughness: 0.95 });
  const olive = standard(0x6c7355, { roughness: 0.95 });
  const teal = standard(0x2d5a5e, { roughness: 0.95 });
  const striped = standard(0x6a5140, { roughness: 0.95 });
  const floral = standard(0xbcae90, { roughness: 0.95 });
  const faceEast = Math.PI / 2;
  const faceWest = -Math.PI / 2;
  for (const z of [2.95, 0, -2.4]) { // den sørligste står klar av hjørneskapet
    furniture(sofa(2.3, green), west + 0.5, z, faceEast, { key: 'sofa', scale: [1.42, 1.05, 1.15], tint: 0x4c6553 });
    furniture(lowTable(1.9), west + 1.55, z, 0, { key: 'table', scale: [1.2, 0.9, 0.62], spin: Math.PI / 2 });
  }
  furniture(sofa(2.1, olive), -12.9, -south + 0.5, 0, { key: 'sofa', scale: [1.3, 1.05, 1.15], tint: 0xa6b184 }); // sofaen langs nordveggen
  furniture(lowTable(1.2), -12.45, -south + 1.4, Math.PI / 2, { key: 'table', scale: [0.78, 0.9, 0.62], spin: Math.PI / 2 });
  const chairs = [
    [4.3, green, 0.5], [2.75, teal, 0], [0.75, olive, 0.15], [-0.45, olive, -0.1],
    [-1.75, striped, 0], [-2.9, green, 0], // en sjuende stol sto oppi sofaen ved nordveggen og er tatt ut
  ];
  const chairTint = new Map([[green, null], [olive, 0xe0dca8], [teal, 0x9cc8d0], [striped, 0xd6b090]]);
  for (const [z, material, turn] of chairs) {
    furniture(armchair(material), west + 2.65, z, faceWest + turn, { key: 'green', scale: [0.95, 0.82, 0.95], tint: chairTint.get(material) });
  }
  furniture(armchair(green), west + 0.6, -4.05, faceEast - 0.5, { key: 'green', scale: [0.95, 0.82, 0.95] });
  furniture(armchair(floral), -9.4, -south + 0.55, 0.15, { key: 'arm', scale: [0.9, 0.85, 0.9] });
  furniture(armchair(floral), -8.5, -south + 0.55, -0.15, { key: 'arm', scale: [0.9, 0.85, 0.9] });

  // Mørkt hjørneskap i sørvest, skjenk ved nordveggen og hylle med kurver i nordvest.
  const darkWood = standard(0x2e2018, { roughness: 0.7 });
  const mahogany = standard(0x4a2418, { roughness: 0.5 });
  if (models.cabinet) {
    const cabinet = modelInstance('cabinet', { scale: [0.62, 0.89, 0.58], spin: Math.PI });
    cabinet.position.set(west + 0.62, 0, south - 0.42);
    movable('cabinet', 'Hjørneskap', cabinet);
  } else {
    movable('cabinet', 'Hjørneskap',
    box(west + 0.1, west + 1.15, south - 0.7, south - 0.05, 2.1, darkWood),
    box(west + 0.06, west + 1.19, south - 0.74, south - 0.05, 0.08, darkWood, 2.1),
    box(west + 0.12, west + 1.13, south - 0.72, south - 0.7, 0.04, materials.frame, 1.0),
    box(west + 0.62, west + 0.64, south - 0.72, south - 0.7, 1.9, materials.frame, 0.1),
    );
  }
  movable('sideboard', 'Skjenk',
    box(-11.1, -10.0, -south + 0.05, -south + 0.5, 1.1, mahogany), // øst for skråstiveren
    box(-10.8, -10.3, -south + 0.1, -south + 0.4, 0.35, darkWood, 1.1),
  );
  add(
    box(west + 0.08, west + 0.6, -south + 0.08, -south + 0.45, 0.04, materials.metal, 0.45),
    box(west + 0.08, west + 0.6, -south + 0.08, -south + 0.45, 0.04, materials.metal, 0.9),
    box(west + 0.08, west + 0.12, -south + 0.08, -south + 0.45, 0.9, materials.metal),
    box(west + 0.56, west + 0.6, -south + 0.08, -south + 0.45, 0.9, materials.metal),
  );
  const basketMaterial = standard(0xb5682e, { roughness: 0.8 });
  for (const [x, y, radius] of [[west + 0.22, 0.94, 0.11], [west + 0.45, 0.94, 0.13], [west + 0.34, 0.49, 0.14]]) {
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.2, 14), basketMaterial);
    basket.position.set(x, y + 0.1, -south + 0.27);
    add(basket);
  }
  guide(label('Salong', -11.6, 0.6, 0.02, 0.5));

  // Vestveggen: tre lave vinduer med oppbundne gardiner, og et høyt vindu i gavlen
  // med lange, hvite draperinger som deles og bindes opp på hver side.
  const ridge = state.height;
  for (const z of [-3, 0, 3]) {
    add(
      box(west + 0.01, west + 0.05, z - 0.55, z + 0.55, 0.85, materials.windowFrame, 1.2),
      box(west + 0.05, west + 0.07, z - 0.47, z + 0.47, 0.69, materials.windowPane, 1.28),
      box(west + 0.07, west + 0.11, z - 0.8, z - 0.42, 0.75, materials.cloth, 1.4),
      box(west + 0.07, west + 0.11, z + 0.42, z + 0.8, 0.75, materials.cloth, 1.4),
      box(west + 0.07, west + 0.11, z - 0.8, z - 0.62, 0.65, materials.cloth, 0.78),
      box(west + 0.07, west + 0.11, z + 0.62, z + 0.8, 0.65, materials.cloth, 0.78),
      box(west + 0.05, west + 0.14, z - 0.62, z + 0.62, 0.1, materials.beam, 1.1),
    );
  }
  const highTop = Math.max(3.6, Math.min(5.3, ridge - 0.9));
  add(
    box(west + 0.01, west + 0.05, -0.55, 0.55, highTop - 3.1, materials.windowFrame, 3.1),
    box(west + 0.05, west + 0.07, -0.47, 0.47, highTop - 3.26, materials.windowPane, 3.18),
  );
  for (const side of [-1, 1]) {
    const x = west + 0.16;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x, highTop + 0.1, side * 0.3),
      new THREE.Vector3(x, 2.6, side * 0.45),
      new THREE.Vector3(x, 1.55, side * 1.6),
    );
    const positions = [];
    const indices = [];
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const point = curve.getPoint(i / steps);
      const half = (0.56 - 0.34 * (i / steps)) / 2;
      positions.push(point.x, point.y, point.z - half, point.x, point.y, point.z + half);
      if (i < steps) indices.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    add(new THREE.Mesh(geometry, materials.drape));
    const z = side * 1.6;
    add(box(west + 0.1, west + 0.18, z - 0.11, z + 0.11, 1.15, materials.cloth, 0.4));
  }
  // Lyslenker i buer på gavlveggen
  const swag = (from, to, sag, count) => {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const middle = start.clone().add(end).multiplyScalar(0.5);
    middle.y -= sag;
    const curve = new THREE.QuadraticBezierCurve3(start, middle, end);
    add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.008, 4), materials.dark));
    for (let i = 0; i < count; i++) {
      const bulb = new THREE.Mesh(geometries.bulb, materials.bulb);
      bulb.position.copy(curve.getPoint((i + 0.5) / count));
      bulb.position.y -= 0.05;
      fixedGlow.push(bulb.position.toArray());
      add(bulb);
    }
  };
  const gableY = (z, drop) => EAVE + (ridge - EAVE) * (1 - Math.abs(z) / south) - drop;
  const lightX = west + 0.22;
  swag([lightX, 2.6, -4.8], [lightX, 2.75, 0], 0.5, 9);
  swag([lightX, 2.75, 0], [lightX, 2.6, 4.8], 0.5, 9);
  swag([lightX, gableY(3.6, 0.5), -3.6], [lightX, gableY(0, 0.9), 0], 0.35, 6);
  swag([lightX, gableY(0, 0.9), 0], [lightX, gableY(3.6, 0.5), 3.6], 0.35, 6);
  // Lykter mellom vinduene, og vevde tepper og bilder i nordvesthjørnet
  add(
    box(west + 0.03, west + 0.13, 3.92, 4.04, 0.3, materials.dark, 1.4),
    box(west + 0.03, west + 0.13, -4.0, -3.9, 0.3, materials.dark, 1.4),
    box(west + 0.02, west + 0.05, -4.3, -4.06, 0.26, standard(0x7c3b34), 1.42),
    box(west + 0.02, west + 0.05, -4.52, -4.34, 0.85, standard(0x40201c), 1.3),
    box(west + 0.02, west + 0.05, -4.92, -4.58, 0.8, standard(0x2f5c6e), 1.35),
    box(-14.5, -13.95, -south + 0.02, -south + 0.06, 0.7, materials.frame, 1.5),
    box(-14.45, -14.0, -south + 0.06, -south + 0.07, 0.6, standard(0x9db7a8), 1.55),
    box(-13.75, -13.2, -south + 0.02, -south + 0.06, 0.45, materials.frame, 1.6),
    box(-13.7, -13.25, -south + 0.06, -south + 0.07, 0.35, standard(0xc9b79a), 1.65),
  );

  // --- Det som står i lokalet fra før, etter gårdens egne bilder ---
  const wood = materials.lowTable;
  const oldWood = standard(0x3b281b, { roughness: 0.6 });
  const seatVelvet = standard(0x2f4a35, { roughness: 1 });
  const zinc = standard(0x8d9196, { roughness: 0.55, metalness: 0.5 });
  const onNorth = (x0, x1, y, height, material, depth = 0.04) => box(x0, x1, -south + 0.02, -south + 0.02 + depth, height, material, y);
  const onSouth = (x0, x1, y, height, material, depth = 0.04) => box(x0, x1, south - 0.02 - depth, south - 0.02, height, material, y);
  const framed = (wall, x, y, width, height, colour) => add(
    wall(x - width / 2, x + width / 2, y, height, materials.frame),
    wall(x - width / 2 + 0.04, x + width / 2 - 0.04, y + 0.04, height - 0.08, standard(colour, { roughness: 0.9 }), 0.05),
  );

  // Nordveggen langs bordene: hylle med kopper, to trau i tre og flere bilder
  add(
    onNorth(0.1, 1.3, 1.45, 0.75, oldWood, 0.1),
    onNorth(0.15, 1.25, 1.68, 0.02, wood, 0.14),
    onNorth(0.15, 1.25, 1.93, 0.02, wood, 0.14),
  );
  for (let i = 0; i < 10; i++) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.08, 10), standard(i % 3 ? 0xe9e4d6 : 0x9fb3bd, { roughness: 0.4 }));
    cup.position.set(0.25 + (i % 5) * 0.225, i < 5 ? 1.74 : 1.99, -south + 0.11);
    add(cup);
  }
  for (const x of [-3.3, -0.7, 4.5]) {
    const trough = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 10), standard(0x9a7448, { roughness: 0.9 }));
    trough.scale.set(1, 1.5, 0.3);
    trough.position.set(x, 2.0, -south + 0.08);
    add(trough);
  }
  framed(onNorth, -8.6, 1.6, 0.45, 0.6, 0xb9b3a2);
  framed(onNorth, 2.3, 1.65, 0.4, 0.5, 0x8ea29a);
  framed(onNorth, 4.0, 1.7, 0.35, 0.45, 0xc7b48f);

  // Fra gårdens video: tre utskårne stoler med grå seter vest for avsatsen
  const seatGrey = standard(0x6f7480, { roughness: 1 });
  [-7.05, -6.5, -5.95].forEach((x, i) => { // mellom skråstiveren og benken
    const parts = [
      box(x - 0.23, x + 0.23, -south + 0.12, -south + 0.56, 0.05, seatGrey, 0.45),
      box(x - 0.24, x + 0.24, -south + 0.1, -south + 0.58, 0.04, oldWood, 0.41),
      box(x - 0.22, x + 0.22, -south + 0.08, -south + 0.13, 0.75, oldWood, 0.5),
    ];
    for (const [dx, dz] of [[-0.21, 0.13], [0.21, 0.13], [-0.21, 0.55], [0.21, 0.55]]) parts.push(box(x + dx - 0.02, x + dx + 0.02, -south + dz - 0.02, -south + dz + 0.02, 0.41, oldWood));
    movable(`carved-${i + 1}`, 'Utskåret stol', ...parts);
  });
  // To høye stoler med røde puter mellom de to delene av avsatsen, med et lite bord imellom
  const seatRed = standard(0x8c2f3a, { roughness: 1 });
  [-2.95, -1.05].forEach((x, i) => {
    movable(`throne-${i + 1}`, 'Høy stol',
      box(x - 0.4, x + 0.4, -south + 0.1, -south + 0.85, 0.4, oldWood),
      box(x - 0.3, x + 0.3, -south + 0.24, -south + 0.82, 0.1, seatRed, 0.4),
      box(x - 0.4, x + 0.4, -south + 0.06, -south + 0.2, 1.5, oldWood),
      box(x - 0.28, x + 0.28, -south + 0.2, -south + 0.25, 0.8, seatRed, 0.5),
      box(x - 0.44, x - 0.37, -south + 0.1, -south + 0.85, 0.75, oldWood),
      box(x + 0.37, x + 0.44, -south + 0.1, -south + 0.85, 0.75, oldWood),
    );
  });
  movable('side-table', 'Lite bord',
    box(-2.35, -1.65, -south + 0.2, -south + 0.8, 0.04, wood, 0.62),
    box(-2.3, -1.7, -south + 0.25, -south + 0.75, 0.03, wood, 0.25),
    ...[[-2.31, 0.24], [-1.69, 0.24], [-2.31, 0.76], [-1.69, 0.76]].map(([x, z]) => box(x - 0.025, x + 0.025, -south + z - 0.025, -south + z + 0.025, 0.62, wood)),
  );
  // Vevd teppe i rødt og grått på veggen over stolene
  add(onNorth(-2.85, -1.15, 1.3, 1.35, standard(0xa9525c, { roughness: 1 }), 0.03));
  for (let i = 0; i < 6; i++) add(onNorth(-2.85, -1.15, 1.42 + i * 0.21, 0.07, standard(0x8d8a84, { roughness: 1 }), 0.035));

  // Sørveggen i loungen: en vegg med små bilder og et speil, mellom hjørneskapet og døra
  [[-13.2, 1.9, 0.3, 0.38], [-12.8, 1.45, 0.26, 0.2], [-12.45, 1.85, 0.22, 0.3], [-12.1, 1.5, 0.34, 0.26],
    [-11.7, 2.0, 0.5, 0.36], [-11.25, 1.55, 0.2, 0.26], [-10.9, 1.85, 0.24, 0.2], [-10.5, 1.5, 0.3, 0.4],
    [-10.05, 1.95, 0.36, 0.28], [-9.6, 1.6, 0.22, 0.3]].forEach(([x, y, width, height], index) => {
    framed(onSouth, x, y, width, height, [0xd8d2c2, 0x9c9a90, 0xbfae8e][index % 3]);
  });
  add(
    onSouth(-12.25, -11.55, 0.95, 0.42, materials.frame),
    onSouth(-12.2, -11.6, 1.0, 0.32, standard(0xcfd6d8, { roughness: 0.05, metalness: 0.9 }), 0.05),
  );

  // Inngangen, nordveggen: skrivebordet, en rekke utskårne stoler og tre malerier over
  // Skrivebordet står foran benken, som går langs veggen her. Plasseringen er et anslag.
  const deskZ0 = -south + 0.62;
  movable('desk', 'Skrivebord',
    box(8.3, 9.9, deskZ0, deskZ0 + 0.72, 0.04, wood, 0.74),
    box(8.35, 9.85, deskZ0 + 0.04, deskZ0 + 0.68, 0.16, oldWood, 0.58),
    box(8.35, 8.8, deskZ0 + 0.04, deskZ0 + 0.68, 0.16, oldWood, 0.42),
    box(9.4, 9.85, deskZ0 + 0.04, deskZ0 + 0.68, 0.16, oldWood, 0.42),
    box(8.35, 9.85, deskZ0, deskZ0 + 0.05, 0.3, wood, 0.78), // ryggstykke
    box(8.4, 9.8, deskZ0, deskZ0 + 0.2, 0.03, wood, 1.08), // hylle øverst
    ...[[8.38, deskZ0 + 0.06], [9.82, deskZ0 + 0.06], [8.38, deskZ0 + 0.66], [9.82, deskZ0 + 0.66]].map(([x, z]) => box(x - 0.035, x + 0.035, z - 0.035, z + 0.035, 0.42, wood)),
  );
  // Stolene står øst for benken og den siste skråstiveren, så de går klar av begge. Anslag.
  [12.3, 12.95, 13.6].forEach((x, i) => {
    const parts = [
      box(x - 0.23, x + 0.23, -south + 0.12, -south + 0.56, 0.05, seatVelvet, 0.45),
      box(x - 0.24, x + 0.24, -south + 0.1, -south + 0.58, 0.04, oldWood, 0.41),
      box(x - 0.22, x + 0.22, -south + 0.08, -south + 0.13, 0.6, oldWood, 0.5),
      box(x - 0.1, x + 0.1, -south + 0.13, -south + 0.14, 0.34, seatVelvet, 0.62),
    ];
    for (const [dx, dz] of [[-0.21, 0.13], [0.21, 0.13], [-0.21, 0.55], [0.21, 0.55]]) parts.push(box(x + dx - 0.02, x + dx + 0.02, -south + dz - 0.02, -south + dz + 0.02, 0.41, oldWood));
    movable(`entry-chair-${i + 1}`, 'Utskåret stol', ...parts);
  });
  framed(onNorth, 11.1, 1.45, 0.7, 0.5, 0x8fa7a0);
  framed(onNorth, 12.15, 1.5, 0.65, 0.5, 0xa9a05e);
  framed(onNorth, 13.4, 1.65, 0.95, 0.6, 0xd0a23c);
  add(onNorth(11.6, 12.7, 2.25, 0.04, wood, 0.22));
  guide(label('Skrivebord', 9.1, -3.4, 0.02, 0.3));

  // Stativet med snorer og klyper, der man kan henge opp bordkart
  const frameWood = standard(0x2e2018, { roughness: 0.7 });
  const rope = standard(0xd8ccb0, { roughness: 1 });
  const stand = new THREE.Group();
  const standPart = (width, height, depth, x, y, z, material) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    stand.add(mesh);
    return mesh;
  };
  standPart(0.07, 1.9, 0.07, 0, 0.95, -0.75, frameWood);
  standPart(0.07, 1.9, 0.07, 0, 0.95, 0.75, frameWood);
  standPart(0.07, 0.07, 1.57, 0, 1.9, 0, frameWood);
  standPart(0.07, 0.07, 1.57, 0, 0.12, 0, frameWood);
  for (const y of [0.5, 0.9, 1.3, 1.65]) standPart(0.012, 0.012, 1.45, 0, y, 0, rope);
  standPart(0.06, 1.85, 0.06, -0.5, 0.9, 0, frameWood).rotation.z = -0.28; // støttebein bak
  stand.position.set(8.6, 0, -2.6);
  stand.rotation.z = -0.08; // lener seg litt bakover
  movable('stand', 'Stativ med snorer', stand);
  guide(label('Stativ', 8.6, -1.6, 0.02, 0.3));

  // Melkespann på hver side av låvedøra
  for (const z of [-1.9, 1.9]) {
    const lathe = [[0, 0], [0.17, 0], [0.18, 0.02], [0.18, 0.46], [0.12, 0.58], [0.11, 0.7], [0.135, 0.72]]
      .map(([radius, y]) => new THREE.Vector2(radius, y));
    const churn = new THREE.Mesh(new THREE.LatheGeometry(lathe, 20), zinc);
    churn.position.set(east - 0.7, 0, z);
    churn.castShadow = true;
    movable(z < 0 ? 'churn-1' : 'churn-2', 'Melkespann', churn);
  }

  // Dører: låvedøra i øst, og døra til WC og kjøkken i sør.
  const barnDoor = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.6), materials.door);
  barnDoor.position.set(east - 0.02, 1.3, 0.1);
  barnDoor.rotation.y = -Math.PI / 2;
  add(barnDoor, box(-8.9, -7.1, south - 0.06, south - 0.01, 2.1, materials.sideDoor));
  guide(label('Inngang', east - 1.8, 0.1, 0.02, 0.45), label('WC og kjøkken', -8.0, 4.4, 0.02, 0.35));

  // Gardinen ved inngangen: hvit og foldet, på en mørk skinne i høyde med bjelkene.
  const linePoints = [new THREE.Vector3(CURTAIN_X, 0.01, -south), new THREE.Vector3(CURTAIN_X, 0.01, south)];
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePoints), materials.curtainLine);
  line.computeLineDistances();
  guide(line);
  const railHeight = 2.72;
  add(box(CURTAIN_X - 0.06, CURTAIN_X + 0.06, -south, south, 0.12, materials.beam, railHeight));
  const panel = (z0, z1, squeeze = 1) => {
    const width = (z1 - z0) / squeeze;
    const segments = Math.max(8, Math.round(width / 0.05));
    const geometry = new THREE.PlaneGeometry(width, railHeight - 0.02, segments, 1);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      position.setZ(i, 0.06 * Math.sin((position.getX(i) * Math.PI * 2) / 0.32));
    }
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, materials.curtain);
    mesh.rotation.y = Math.PI / 2;
    mesh.scale.x = squeeze;
    mesh.position.set(CURTAIN_X, (railHeight + 0.02) / 2, (z0 + z1) / 2);
    add(mesh);
    return mesh;
  };
  curtain = {
    north: panel(-south + 0.05, 0),
    south: panel(0, south - 0.05),
    bundleNorth: panel(-south + 0.05, -south + 0.6, 0.3),
    bundleSouth: panel(south - 0.6, south - 0.05, 0.3),
  };
  setCurtain(ui.curtain.value);

  add(glowPoints(fixedGlow));

  // Grå løper innenfor låvedøra, og en tønne med tau ved enden av baren.
  add(box(CURTAIN_X + 0.6, east - 0.4, -1.5, 1.5, 0.015, standard(0x77777a, { roughness: 1 })));
  // Et bredt, lavt trekar med lokk ved enden av baren: staver, lyse bånd og en list over lokket.
  const tub = new THREE.Group();
  const staves = standard(0xffffff, { ...woodTexture({ base: [150, 118, 82], boardPx: 26, vertical: true, seed: 73, contrast: 0.16 }), roughness: 0.9 });
  staves.map.repeat.set(4, 1);
  staves.bumpMap.repeat.set(4, 1);
  const lidWood = standard(0xa98c64, { roughness: 0.9 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.39, 0.62, 32), staves);
  body.position.y = 0.31;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.385, 0.385, 0.04, 32), lidWood);
  lid.position.y = 0.64;
  const batten = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.035, 0.11), lidWood);
  batten.position.y = 0.675;
  tub.add(body, lid, batten);
  for (const [y, radius] of [[0.05, 0.392], [0.13, 0.39], [0.36, 0.383]]) {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.014, 6, 36), standard(0xb9a37e, { roughness: 0.9 }));
    hoop.rotation.x = Math.PI / 2;
    hoop.position.y = y;
    tub.add(hoop);
  }
  tub.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  tub.add(blobShadow(1.3, 1.3));
  tub.position.set(6.45, 0, 2.55);
  movable('tub', 'Trekar', tub);
}

export function setCurtain(mode) {
  if (!curtain) return;
  curtain.north.visible = mode !== 'open';
  curtain.south.visible = mode === 'closed';
  curtain.bundleNorth.visible = mode === 'open';
  curtain.bundleSouth.visible = mode !== 'closed';
}
