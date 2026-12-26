// Pynt: det stilen legger på bordene og ellers i lokalet, og det som leies av gården.
// Pyntebitene her er byggeklosser alle stiler kan bruke. En stil (se looks/) sier bare
// hvilke biter som skal stå på bordene, og hvilken bit som skal stå på hvilken plass (se places.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ROOM, CURTAIN_X, SHELL, YARD_LEVEL, RAMP, RENTALS, CARPET_LENGTH } from './config.js';
import { PLACES } from './places.js';
import { scene, standard, materials, sharedGeometries, emptyGroup, box } from './stage.js';
import { state } from './store.js';
import { LOOKS } from './looks/index.js';

export const lookGroup = new THREE.Group(); // pynt som hører til den valgte stilen, og rød løper
scene.add(lookGroup);

export const look = () => LOOKS[state.look] || LOOKS.bare;
export const rented = (id) => (state.rent & RENTALS.find((rental) => rental.id === id).bit) !== 0;

export const styleMaterials = {
  brass: standard(0xdfe6e6, { roughness: 0.15, transparent: true, opacity: 0.75 }), // lysestaker i glass
  candle: standard(0xfaf6ec, { roughness: 0.6 }),
  leaf: standard(0x7c9a86, { roughness: 0.9 }),
  plate: standard(0xf4f1ea, { roughness: 0.3 }),
  napkin: standard(0xfbfaf6, { roughness: 1 }),
  steel: standard(0xe4e6e8, { roughness: 0.22, metalness: 0.8 }), // blankt stål som speiler rommet
  glass: standard(0xffffff, { roughness: 0.03, metalness: 0.1, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6 }),
  cover: standard(0xf6f4ef, { roughness: 0.95 }),
  carpet: standard(0xa3202a, { roughness: 1 }),
  hydrangea: standard(0xeef0e4, { roughness: 1 }),
  hydrangeaGreen: standard(0xb9cf9a, { roughness: 1 }),
  paper: standard(0xfbf8f0, { roughness: 0.9 }),
};
// Dekketøyet: formene er laget for å se riktige ut på nært hold i visningen «Bord».
// Fasongene er vanlige vinglass, champagneglass og bestikk; gårdens video viser hvor de ligger, ikke nøyaktig modell.

// Et glass dreid rundt sin egen akse. Punktene er [radius, høyde] fra foten og opp.
function turnedGlass(points) {
  return new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 20);
}

// Et flatt stykke bestikk, klippet ut etter omrisset og lagt ned på bordet med tuppen mot bordets midte (−z).
function flatware(shape) {
  return new THREE.ExtrudeGeometry(shape, { depth: 0.003, bevelEnabled: false, curveSegments: 10 }).rotateX(-Math.PI / 2);
}

function forkShape(length) {
  const end = length / 2;
  const base = length * 0.3;
  const shape = new THREE.Shape();
  shape.moveTo(-0.006, -end);
  shape.lineTo(0.006, -end);
  shape.lineTo(0.0045, length * 0.1);
  shape.lineTo(0.012, length * 0.22);
  shape.lineTo(0.012, end);
  // Fire tinder med tre spalter imellom
  for (const x of [0.008, 0.00133, -0.00533]) {
    shape.lineTo(x, end);
    shape.lineTo(x, base);
    shape.lineTo(x - 0.00267, base);
    shape.lineTo(x - 0.00267, end);
  }
  shape.lineTo(-0.012, end);
  shape.lineTo(-0.012, length * 0.22);
  shape.lineTo(-0.0045, length * 0.1);
  shape.closePath();
  return shape;
}

function knifeShape(length) {
  const end = length / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-0.007, -end);
  shape.lineTo(0.007, -end);
  shape.lineTo(0.007, 0);
  shape.lineTo(0.01, 0.012);
  shape.lineTo(0.01, end - 0.035);
  shape.quadraticCurveTo(0.009, end, -0.004, end);
  shape.lineTo(-0.007, end - 0.012);
  shape.closePath();
  return shape;
}

function spoonShape(length) {
  const end = length / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-0.006, -end);
  shape.lineTo(0.006, -end);
  shape.lineTo(0.004, end - 0.056);
  shape.absellipse(0, end - 0.029, 0.019, 0.029, -Math.PI / 2 + 0.21, (3 * Math.PI) / 2 - 0.21, false);
  shape.lineTo(-0.004, end - 0.056);
  shape.closePath();
  return shape;
}

export const styleGeometries = {
  holder: new THREE.CylinderGeometry(0.02, 0.03, 0.04, 12),
  candle: new THREE.CylinderGeometry(0.011, 0.011, 0.35, 8),
  flame: new THREE.SphereGeometry(0.014, 6, 5),
  leaf: new THREE.SphereGeometry(0.09, 8, 6),
  plate: new THREE.CylinderGeometry(0.135, 0.1, 0.014, 24),
  napkin: new THREE.BoxGeometry(0.09, 0.012, 0.19),
  // Rødvinsglass, hvitvinsglass og champagneglass med fot, stett og kupa
  wineGlass: turnedGlass([[0.034, 0], [0.034, 0.002], [0.007, 0.006], [0.004, 0.014], [0.004, 0.085], [0.012, 0.096], [0.03, 0.115], [0.04, 0.145], [0.04, 0.17], [0.034, 0.205]]),
  smallWineGlass: turnedGlass([[0.03, 0], [0.03, 0.002], [0.006, 0.006], [0.004, 0.013], [0.004, 0.075], [0.011, 0.085], [0.026, 0.102], [0.033, 0.128], [0.033, 0.148], [0.028, 0.178]]),
  flute: turnedGlass([[0.03, 0], [0.03, 0.002], [0.006, 0.006], [0.004, 0.013], [0.004, 0.085], [0.009, 0.096], [0.02, 0.118], [0.026, 0.165], [0.024, 0.232]]),
  smallVase: new THREE.CylinderGeometry(0.028, 0.038, 0.12, 12),
  bloom: new THREE.SphereGeometry(0.045, 10, 8),
  // Bestikket slik gården dekker: to gafler til venstre, to kniver og en skje til høyre, dessertskje øverst
  cutlery: mergeGeometries([
    flatware(forkShape(0.2)).translate(-0.17, 0, 0),
    flatware(forkShape(0.18)).translate(-0.135, 0, 0.01),
    flatware(knifeShape(0.22)).translate(0.13, 0, 0),
    flatware(knifeShape(0.2)).translate(0.16, 0, 0.01),
    flatware(spoonShape(0.19)).translate(0.195, 0, 0.01),
    flatware(spoonShape(0.145)).rotateY(Math.PI / 2).translate(0, 0, -0.14),
  ]),
  // Hvitt stoltrekk: setet ned til gulvet og ryggen. Ryggen er mot +z, som på stolen.
  cover: mergeGeometries([
    new THREE.BoxGeometry(0.47, 0.47, 0.47).translate(0, 0.235, 0),
    new THREE.BoxGeometry(0.45, 0.5, 0.07).translate(0, 0.7, 0.21),
  ]),
};
for (const geometry of Object.values(styleGeometries)) sharedGeometries.add(geometry);

export function clearTints() {
  for (const material of styleTints.values()) material.dispose();
  styleTints.clear();
}

// Materialer i en bestemt farge. De lages én gang per farge.
export const styleTints = new Map();
export function tinted(base, hex) {
  const key = base.uuid + hex;
  let material = styleTints.get(key);
  if (!material) {
    material = base.clone();
    material.color.set(hex);
    styleTints.set(key, material);
  }
  return material;
}

// Pyntebiter til bordene. Hver bit tegnes én gang per 2,4 m bordlengde (én gang på et
// rundt bord). put(form, materiale, x, y, z) setter en form på bordet, centre er midten
// av bordlengden, top er høyden på bordplata.
export const TABLE_PIECES = {
  // Tre høye lys i lave glasstaker
  candles({ put, centre, top }) {
    for (const [dx, dz] of [[-0.2, 0.05], [0, -0.06], [0.2, 0.06]]) {
      put(styleGeometries.holder, styleMaterials.brass, centre + dx, top + 0.02, dz);
      put(styleGeometries.candle, styleMaterials.candle, centre + dx, top + 0.215, dz);
      put(styleGeometries.flame, materials.bulb, centre + dx, top + 0.405, dz).scale.y = 1.7;
    }
  },
  // Tre små vaser med blandede blomster
  vases({ put, centre, top, round }) {
    const spots = round ? [[-0.36, 0], [0.36, 0], [0, 0.3]] : [[-0.42, 0.02], [0.42, -0.02], [0.64, 0.02]];
    spots.forEach(([dx, dz], index) => {
      put(styleGeometries.smallVase, materials.vase, centre + dx, top + 0.06, dz);
      put(styleGeometries.leaf, styleMaterials.leaf, centre + dx, top + 0.15, dz).scale.set(0.55, 0.45, 0.55);
      put(styleGeometries.bloom, index % 2 ? materials.flower : styleMaterials.hydrangea, centre + dx - 0.02, top + 0.2, dz + 0.01);
      put(styleGeometries.bloom, styleMaterials.hydrangea, centre + dx + 0.03, top + 0.18, dz - 0.02).scale.setScalar(0.8);
    });
  },
};

// Pyntebiter til resten av lokalet. Hver bit tegnes på et punkt (x, y, z) fra en plass
// i places.js. add(...) legger formene inn i modellen.
// Nye biter skrives som de under, rett i lista. Kontrollen før publisering leser navnene herfra.
export const ROOM_PIECES = {
  // En bukett hortensia, laget for å stå i et melkespann
  hydrangeas({ add, x, y, z }) {
    for (const [dx, dy, dz, green] of [[0, 0.86, 0, 0], [0.11, 0.8, 0.05, 1], [-0.1, 0.8, 0.07, 0], [0.02, 0.79, -0.12, 1], [-0.06, 0.93, -0.03, 0]]) {
      const head = new THREE.Mesh(styleGeometries.bloom, green ? styleMaterials.hydrangeaGreen : styleMaterials.hydrangea);
      head.scale.setScalar(2.6);
      head.position.set(x + dx, y + dy, z + dz);
      add(head);
    }
  },
  // Et stort ark, for eksempel bordkartet, hengt opp i øyehøyde
  sheet({ add, x, y, z }) {
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.6, 0.85), styleMaterials.paper);
    sheet.position.set(x + 0.03, y + 1.25, z);
    add(sheet);
  },
  // Et lavt, bredt skilt med frittstående bokstaver
  sign({ add, x, y, z }) {
    add(box(x - 0.25, x + 0.25, z, z + 0.03, 0.22, styleMaterials.paper, y));
  },
  // En stående meny
  menu({ add, x, y, z }) {
    add(box(x - 0.15, x + 0.15, z, z + 0.02, 0.42, styleMaterials.paper, y));
  },
  // En vase med en bukett hvite blomster
  flowerVase({ add, x, y, z }) {
    const vase = new THREE.Mesh(styleGeometries.smallVase, materials.vase);
    vase.scale.setScalar(1.5);
    vase.position.set(x, y + 0.09, z);
    const bunch = new THREE.Mesh(styleGeometries.bloom, styleMaterials.hydrangea);
    bunch.scale.setScalar(2.2);
    bunch.position.set(x, y + 0.25, z);
    add(vase, bunch);
  },
  // En klase med hengende grønt og hvite blomster. Punktet er der klasen henger fra.
  hangingGreen({ add, x, y, z }) {
    for (let i = 0; i < 9; i++) {
      const strand = new THREE.Mesh(styleGeometries.leaf, i % 3 ? styleMaterials.leaf : styleMaterials.hydrangea);
      strand.scale.set(1.2, 3 + (i % 4), 1.2);
      strand.position.set(x + ((i % 3) - 1) * 0.28, y - (i % 4) * 0.12, z + (Math.floor(i / 3) - 1) * 0.3);
      add(strand);
    }
  },
};

// Dekketøyet fra gården står alltid på bordene. Resten kommer fra den valgte stilen.
export function addTableStyling(group, table, spec) {
  if (spec.plain) return; // bare bordet, uten dekketøy og pynt
  const top = 0.762;
  const round = table.type === 'round';
  const style = look().table;
  const sets = round ? 1 : Math.round(spec.width / 2.4);
  const centres = [];
  for (let set = 0; set < sets; set++) centres.push(round ? 0 : -spec.width / 2 + (set + 0.5) * (spec.width / sets));
  const put = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };

  // Bestikk og tre glass ved hver plass, slik gården dekker bordene. Tallerkenene kommer med maten.
  const napkin = style.napkin ? tinted(styleMaterials.napkin, style.napkin) : null;
  for (const child of [...group.children]) {
    if (!child.userData.seat) continue;
    const distance = Math.hypot(child.position.x, child.position.z);
    const inward = (distance - 0.52) / distance;
    const x = child.position.x * (round ? inward : 1);
    const z = round ? child.position.z * inward : child.position.z - Math.sign(child.position.z) * 0.47;
    const turn = child.rotation.y;
    put(styleGeometries.cutlery, styleMaterials.steel, x, top + 0.004, z).rotation.y = turn;
    // Rødvinsglass, hvitvinsglass og champagneglass innenfor bestikket, litt til høyre
    for (const [inward, right, shape] of [[0.24, 0.05, 'wineGlass'], [0.2, 0.135, 'smallWineGlass'], [0.14, 0.2, 'flute']]) {
      const glass = put(styleGeometries[shape], styleMaterials.glass, x, top + 0.001, z);
      glass.position.x += -Math.sin(turn) * inward + Math.cos(turn) * right;
      glass.position.z += -Math.cos(turn) * inward - Math.sin(turn) * right;
    }
    if (napkin) put(styleGeometries.napkin, napkin, x, top + 0.022, z).rotation.y = turn;
  }

  // Pyntebitene fra stilen. En bit kan gjelde bare runde bord eller bare langbord:
  // { piece: 'candles', on: 'long' }.
  for (const entry of style.pieces) {
    const { piece, on = 'all' } = typeof entry === 'string' ? { piece: entry } : entry;
    if (on !== 'all' && (on === 'round') !== round) continue;
    const draw = TABLE_PIECES[piece];
    if (!draw) continue;
    for (const centre of centres) draw({ put, centre, top, round });
  }
}

// Pynt som ikke står på bordene: rød løper fra gården, og det stilen setter på plassene i lokalet.
export function rebuildLook() {
  emptyGroup(lookGroup);
  const add = (...objects) => lookGroup.add(...objects);
  const east = ROOM.length / 2;

  if (rented('carpet')) {
    // Løperen er 10 m: fra gardinen og ut døra, og resten et stykke ned låvebrua
    const edge = east + SHELL + 0.03;
    const slope = YARD_LEVEL / (RAMP.end - edge);
    const outside = Math.max(0.2, CARPET_LENGTH - (edge - CURTAIN_X - 0.4));
    const run = outside / Math.hypot(1, slope);
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(outside, 0.012, 1.4), styleMaterials.carpet);
    ramp.position.set(edge + run / 2, (slope * run) / 2 + 0.02, 0);
    ramp.rotation.z = Math.atan(slope);
    add(ramp, box(CURTAIN_X + 0.4, edge, -0.7, 0.7, 0.012, styleMaterials.carpet, 0.016));
  }

  for (const { piece, at } of look().room) {
    const draw = ROOM_PIECES[piece];
    if (!draw) continue;
    for (const { x, y = 0, z } of PLACES[at] || []) draw({ add, x, y, z });
  }
  lookGroup.traverse((o) => { if (o.isMesh) o.castShadow = true; });
}
