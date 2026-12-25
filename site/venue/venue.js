// Bordplanlegger for låven på Lerflaten gård.
// Rommet og de faste tingene er tegnet etter gårdens oversiktskart (30 x 10 m).
// Utseendet (tømmervegger, skråtak med bjelker, lyslenker, hvite draperinger)
// er tegnet etter bildene deres. Oppsettet lagres i nettleseren og i lenken (etter #).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const STORAGE_KEY = 'venue-layout-v2';
const HASH_PREFIX = '#l2=';
const EYE_HEIGHT = 1.65;
const SNAP = 0.1;

// Fra oversiktskartet: låven er 30 m lang (x) og 10 m bred (z).
// Vest (x = -15) er salongen, øst (x = +15) er inngangen, sør (z = +5) er scene og bar.
const ROOM = { length: 30, width: 10 };
const EAVE = 2.8; // Vegghøyde opp til takfoten. Anslag fra bildene.
const DEFAULT_HEIGHT = 6.5; // Høyde til mønet. Anslag fra bildene.
const CURTAIN_X = 7; // Gardinen kan trekkes for ca. 8 m inn fra låvedøra.
const TILE = 2; // Én teksturflis dekker 2 x 2 meter.

// Bordtyper. Mål i meter, fra gårdens eksempeloppsett.
const TYPES = {
  round: { code: 0, label: 'Rundt bord', seats: 8, maxSeats: 10, radius: 0.8 },
  long3: { code: 1, label: 'Langbord 5,4 m', seats: 8, maxSeats: 18, width: 5.4, depth: 0.6 },
  long4: { code: 2, label: 'Langbord 7,2 m', seats: 10, maxSeats: 24, width: 7.2, depth: 0.6 },
  // Ting til utsiden. De har ingen sitteplasser i tellingen, og kan også stå inne.
  standing: { code: 3, label: 'Ståbord', seats: 0, maxSeats: 0, outdoor: true, ring: [0.7, 0.7] },
  bench: { code: 4, label: 'Benk', seats: 0, maxSeats: 0, outdoor: true, ring: [1.15, 0.55] },
  arch: { code: 5, label: 'Blomsterbue', seats: 0, maxSeats: 0, outdoor: true, ring: [1.3, 0.6] },
  lantern: { code: 6, label: 'Lykt', seats: 0, maxSeats: 0, outdoor: true, ring: [0.4, 0.4] },
  planter: { code: 7, label: 'Blomsterkrukke', seats: 0, maxSeats: 0, outdoor: true, ring: [0.55, 0.55] },
  sign: { code: 8, label: 'Velkomstskilt', seats: 0, maxSeats: 0, outdoor: true, ring: [0.65, 0.65] },
  firepit: { code: 9, label: 'Bålpanne', seats: 0, maxSeats: 0, outdoor: true, ring: [0.75, 0.75] },
};
const TYPE_BY_CODE = ['round', 'long3', 'long4', 'standing', 'bench', 'arch', 'lantern', 'planter', 'sign', 'firepit'];

// Området man kan gå og plassere ting på. Låven ligger midt i, med tunet mot øst.
const GROUND = { minX: -28, maxX: 46, minZ: -22, maxZ: 22 };
const SHELL = 0.12; // Tykkelsen på ytterveggen
const YARD_LEVEL = -1.6; // Tunet ligger lavere enn låvegulvet. Anslag fra bildene.
const RAMP = { end: 28, z0: -2.6, z1: 2.8 }; // Låvebrua fra døra og ned til tunet

const PRESETS = {
  // Gårdens eksempeloppsett, lest av fra tegningene deres.
  70: [
    ['long3', -2.3, -3.7, 8],
    ['round', -7.2, -1.5, 8], ['round', -3.8, -1.5, 8], ['round', -0.3, -1.5, 8], ['round', 3.2, -1.5, 8],
    ['round', -9.0, 0.9, 8], ['round', -5.3, 0.9, 8], ['round', 1.1, 0.9, 8], ['round', 4.3, 0.9, 8],
  ],
  // Vårt eget utgangspunkt: gårdens oppsett for 100, med ett bord færre.
  85: [
    ['long3', -2.3, -3.7, 8],
    ['round', -9.5, -1.5, 8], ['round', -6.8, -1.5, 8], ['round', -4.0, -1.5, 8],
    ['round', -0.2, -1.5, 8], ['round', 2.6, -1.5, 8],
    ['round', -10.0, 1.4, 7], ['round', -7.3, 1.4, 7], ['round', -4.6, 1.4, 7],
    ['round', -0.9, 1.4, 8], ['round', 2.0, 1.4, 8],
  ],
  100: [
    ['long4', -2.2, -3.8, 10],
    ['round', -9.5, -1.5, 8], ['round', -6.8, -1.5, 8], ['round', -4.0, -1.5, 8],
    ['round', -0.2, -1.5, 8], ['round', 2.6, -1.5, 8], ['round', 5.4, -1.5, 8],
    ['round', -10.0, 1.4, 8], ['round', -7.3, 1.4, 8], ['round', -4.6, 1.4, 8],
    ['round', -0.9, 1.4, 8], ['round', 2.0, 1.4, 8],
  ],
  150: [
    ['long4', -2.1, -3.6, 10],
    ['round', -9.5, -2.2, 9], ['round', -7.1, -1.5, 9], ['round', -4.3, -1.5, 10], ['round', -0.5, -1.5, 10],
    ['round', 2.4, -1.5, 9], ['round', 5.0, -1.5, 9], ['round', 7.6, -2.7, 9], ['round', 8.2, -0.1, 9],
    ['round', -9.9, 0.2, 9], ['round', -7.4, 1.4, 10], ['round', -4.7, 1.3, 10], ['round', -0.3, 1.3, 10],
    ['round', 2.8, 1.3, 9], ['round', 5.7, 1.3, 9], ['round', -10.1, 2.75, 9],
  ],
};

// ---------- Stiler ----------
// En stil er et navngitt utseende for lokalet. «Bart lokale» viser det som står der
// fra før. Nye stiler legges til her, ut fra inspirasjonsbilder, med en liste over
// hva som er lagt til og hvor det kan kjøpes.
// «table» styrer pynten på bordene, «props» pynten ellers i lokalet, og «added» er
// lista som vises i panelet. Antall: perTable = [rundt bord, langbord 5,4 m,
// langbord 7,2 m], perSeat = per plass, qty = fast antall.
// Prisene er fra ikea.com/no, sjekket 25.12.2026.

const IKEA = 'https://www.ikea.com/no/no/p/';
const AREAS = [
  { id: 'tables', name: 'Bordene' },
  { id: 'head', name: 'Hovedbordet' },
  { id: 'entrance', name: 'Inngangen' },
  { id: 'bar', name: 'Baren' },
  { id: 'lounge', name: 'Loungen' },
  { id: 'outside', name: 'Utsiden' },
];
const LOOKS = {
  bare: {
    name: 'Bart lokale',
    about: 'Slik lokalet står før dere pynter: bord med hvite duker og dekketøy fra gården, bildene på veggene, skrivebordet, melkespannene og stativet med snorer.',
    table: null,
    props: [],
    added: [],
  },
  hvitgronn: {
    name: 'Hvitt og grønt',
    about: 'Laget etter bildene gården har delt fra tidligere bryllup: høye hvite lys i glasstaker, små vaser med blomster, grønne servietter, grønt i taket og hortensia i melkespannene.',
    table: { candles: true, vases: true, napkin: '#7d9479' },
    props: ['churnFlowers', 'seatingChart', 'barSign', 'ceilingGreen'],
    added: [
      { area: 'tables', name: 'Høye hvite kronelys', perTable: [3, 6, 9], product: 'JUBLA lys, hvit, 35 cm, 8 stk. (IKEA)', price: 79, pack: 8, url: IKEA + 'jubla-lys-uparfymert-hvit-40154401/', search: 'kronelys hvit 35 cm' },
      { area: 'tables', name: 'Lysestaker i glass', perTable: [3, 6, 9], product: 'FINSMAK lysestake, klart glass, 4 cm (IKEA)', price: 9, pack: 1, url: IKEA + 'finsmak-lysestake-klart-glass-80630774/', search: 'lysestake glass kronelys' },
      { area: 'tables', name: 'Små vaser', perTable: [3, 6, 9], product: 'GRÅSPARV vase, klart glass, 10 cm (IKEA)', price: 12, pack: 1, url: IKEA + 'grasparv-vase-klart-glass-20639782/', search: 'liten vase glass' },
      { area: 'tables', name: 'Blomster til vasene', perTable: [3, 6, 9], product: 'Ferske blomster, kjøpes rett før bryllupet', price: null, pack: 1, url: null, search: 'snittblomster' },
      { area: 'tables', name: 'Grønne servietter', perSeat: true, product: 'FANTASTISK papirservietter, grønn, 40 × 40 cm, 50 stk. (IKEA)', price: 29, pack: 50, url: IKEA + 'fantastisk-servietter-gronn-30633280/', search: 'servietter grønn' },
      { area: 'entrance', name: 'Hortensia til melkespannene', qty: 10, product: 'Kunstig eller fersk hortensia, 5 stilker per spann', price: null, pack: 1, url: null, search: 'kunstig hortensia' },
      { area: 'entrance', name: 'Bordkart til stativet', qty: 1, product: 'Skrives ut selv og henges opp med klypene på stativet', price: null, pack: 1, url: null, search: null },
      { area: 'bar', name: 'BAR-skilt', qty: 1, product: 'Frittstående bokstaver i hvitt', price: null, pack: 1, url: null, search: 'bar skilt bokstaver' },
      { area: 'bar', name: 'Drinkmeny', qty: 1, product: 'Skrives ut selv', price: null, pack: 1, url: null, search: null },
      { area: 'bar', name: 'Blomster til baren', qty: 2, product: 'Ferske blomster i vase', price: null, pack: 1, url: null, search: 'snittblomster' },
      { area: 'lounge', name: 'Hengende grønt i taket', qty: 2, product: 'SMYCKA kunstig girlander, eukalyptus, 3 m (IKEA)', price: 89, pack: 1, url: IKEA + 'smycka-kunstig-girlander-inne-ute-eukalyptus-80606571/', search: 'kunstig hengende plante' },
    ],
  },
};
// Det gården leier ut. Prisene må dere få fra gården.
const RENTALS = [
  { id: 'covers', bit: 1, area: 'tables', name: 'Hvite stoltrekk', perSeat: true },
  { id: 'carpet', bit: 2, area: 'entrance', name: 'Rød løper', qty: 1 },
];

function presetState(name) {
  return {
    height: DEFAULT_HEIGHT,
    tables: PRESETS[name].map(([type, x, z, seats]) => ({ type, x, z, rot: 0, seats })),
    look: 'bare',
    rent: 0,
  };
}

// ---------- Lagring ----------

function encode(state) {
  const compact = {
    h: state.height,
    k: state.look,
    r: state.rent,
    t: state.tables.map((t) => [TYPES[t.type].code, round2(t.x), round2(t.z), Math.round(t.rot), t.seats]),
  };
  return btoa(JSON.stringify(compact)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decode(text) {
  try {
    const c = JSON.parse(atob(text.replace(/-/g, '+').replace(/_/g, '/')));
    const height = Number(c.h);
    if (!Number.isFinite(height) || !Array.isArray(c.t)) return null;
    const tables = c.t.slice(0, 100).map(([code, x, z, rot, seats]) => {
      const type = TYPE_BY_CODE[code] || 'round';
      return {
        type,
        x: Number(x) || 0,
        z: Number(z) || 0,
        rot: Number(rot) || 0,
        seats: seatsFor(type, Number(seats)),
      };
    });
    return {
      height: clamp(height, 4, 12),
      tables,
      look: Object.hasOwn(LOOKS, c.k) ? c.k : 'bare',
      rent: Number.isInteger(c.r) ? c.r & 3 : 0,
    };
  } catch {
    return null;
  }
}

function seatsFor(type, wanted) {
  const spec = TYPES[type];
  if (!Number.isFinite(wanted)) return spec.seats;
  return clamp(Math.round(wanted), 1, spec.maxSeats);
}

function loadState() {
  const fromHash = location.hash.startsWith(HASH_PREFIX) ? decode(location.hash.slice(HASH_PREFIX.length)) : null;
  if (fromHash) return fromHash;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const fromStorage = stored ? decode(stored) : null;
    if (fromStorage) return fromStorage;
  } catch { /* lagring kan være slått av */ }
  return presetState(85);
}

function save() {
  const text = encode(state);
  try { localStorage.setItem(STORAGE_KEY, text); } catch { /* ignorer */ }
  history.replaceState(null, '', HASH_PREFIX + text);
  updateCount();
}

function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }
function round2(v) { return Math.round(v * 100) / 100; }
function snap(v) { return Math.round(v / SNAP) * SNAP; }

// ---------- Teksturer ----------

// Fast tilfeldighet, så treverket ser likt ut hver gang.
function randomSource(seed) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

// Bordkledning tegnet på et lerret. 512 px tilsvarer TILE meter.
// Bordene har ulik bredde, svak fargeforskjell, årer og kvister, slik at flaten
// ligner værbitt treverk og ikke striper. Gir også et relieffkart for sprekkene.
function woodTexture({ base, boardPx, vertical, seed, contrast = 0.14, varied = false, worn = false }) {
  const size = 512;
  const random = randomSource(seed);
  const colorCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  for (const target of [colorCanvas, bumpCanvas]) { target.width = size; target.height = size; }
  const color = colorCanvas.getContext('2d');
  const bump = bumpCanvas.getContext('2d');
  // Tegner et rektangel langs bordretningen: «across» er på tvers av bordene.
  const rect = (context, across, along, width, length) => {
    if (vertical) context.fillRect(across, along, width, length); else context.fillRect(along, across, length, width);
  };
  bump.fillStyle = '#c8c8c8';
  bump.fillRect(0, 0, size, size);
  // Slitte gulv er blanke noen steder og matte andre: eget kart for glansen.
  const roughCanvas = worn ? document.createElement('canvas') : null;
  const rough = roughCanvas ? roughCanvas.getContext('2d') : null;
  if (roughCanvas) { roughCanvas.width = size; roughCanvas.height = size; }

  let offset = 0;
  while (offset < size) {
    const width = Math.min(size - offset, Math.round(boardPx * (0.7 + random() * 0.6)));
    const shade = 1 - contrast / 2 + random() * contrast;
    // Gamle vegger har bord i ulike toner: noen grå, noen rødlige, noen lyse
    let tone = base;
    if (varied) {
      const pick = random();
      const other = pick < 0.28 ? [138, 130, 118] : pick < 0.42 ? [150, 92, 64] : pick < 0.6 ? [192, 148, 94] : null;
      if (other) tone = base.map((c, i) => c * 0.45 + other[i] * 0.55);
    }
    const warm = (random() - 0.5) * 10;
    const [r, g, b] = [tone[0] * shade + warm, tone[1] * shade, tone[2] * shade - warm].map((c) => clamp(Math.round(c), 0, 255));
    color.fillStyle = `rgb(${r}, ${g}, ${b})`;
    rect(color, offset, 0, width, size);
    if (rough) {
      const grey = Math.round(120 + random() * 80);
      rough.fillStyle = `rgb(${grey}, ${grey}, ${grey})`;
      rect(rough, offset, 0, width, size);
    }
    // Årer: mange tynne, svake streker langs bordet
    for (let i = 0; i < 14; i++) {
      const dark = random() < 0.7;
      color.fillStyle = dark ? `rgba(50, 30, 14, ${0.03 + random() * 0.06})` : `rgba(255, 240, 215, ${0.02 + random() * 0.05})`;
      rect(color, offset + random() * width, 0, 1 + random() * 1.5, size);
    }
    // Kvister på noen av bordene
    if (random() < 0.35) {
      const across = offset + width * (0.3 + random() * 0.4);
      const along = random() * size;
      const cx = vertical ? across : along;
      const cy = vertical ? along : across;
      color.fillStyle = 'rgba(60, 36, 18, 0.55)';
      color.beginPath();
      color.ellipse(cx, cy, vertical ? 3 : 5, vertical ? 5 : 3, 0, 0, Math.PI * 2);
      color.fill();
    }
    // Skjøter i lengderetningen, så bordene ikke ser endeløse ut
    if (random() < 0.5) {
      color.fillStyle = 'rgba(30, 18, 8, 0.35)';
      rect(color, offset, random() * size, width, 1.5);
    }
    // Sprekken mellom bordene
    color.fillStyle = 'rgba(28, 16, 8, 0.5)';
    rect(color, offset, 0, 1.5, size);
    bump.fillStyle = '#303030';
    rect(bump, offset, 0, 2.5, size);
    offset += width;
  }
  if (rough) {
    for (let i = 0; i < 46; i++) {
      const glossy = random() < 0.5;
      const cx = random() * size;
      const cy = random() * size;
      const rx = 14 + random() * 60;
      const ry = 8 + random() * 30;
      rough.fillStyle = glossy ? `rgba(70, 70, 70, ${0.25 + random() * 0.3})` : `rgba(235, 235, 235, ${0.2 + random() * 0.3})`;
      rough.beginPath();
      rough.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      rough.fill();
      if (!glossy) {
        color.fillStyle = `rgba(150, 140, 126, ${0.05 + random() * 0.1})`;
        color.beginPath();
        color.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        color.fill();
      }
    }
  }

  const finish = (source, isColor) => {
    const texture = new THREE.CanvasTexture(source);
    if (isColor) texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
    return texture;
  };
  const result = { map: finish(colorCanvas, true), bumpMap: finish(bumpCanvas, false), bumpScale: 1.5 };
  if (roughCanvas) result.roughnessMap = finish(roughCanvas, false);
  return result;
}

// Låvedøra sett fra innsiden: to dørblad med kryssbånd.
function doorTexture(plank = [150, 98, 56], trim = '#6a4424', topRail = false) {
  const textureCanvas = document.createElement('canvas');
  textureCanvas.width = 512;
  textureCanvas.height = 512;
  const context = textureCanvas.getContext('2d');
  const random = randomSource(7);
  for (let x = 0; x < 512; x += 24) {
    const shade = 0.8 + random() * 0.25;
    context.fillStyle = `rgb(${Math.round(plank[0] * shade)}, ${Math.round(plank[1] * shade)}, ${Math.round(plank[2] * shade)})`;
    context.fillRect(x, 0, 24, 512);
    context.fillStyle = 'rgba(35, 20, 10, 0.5)';
    context.fillRect(x, 0, 2, 512);
  }
  // Ramme og kryss på hvert dørblad. Ytterdøra har et tverrbord øverst med krysset under.
  context.strokeStyle = trim;
  context.lineWidth = 22;
  for (const left of [8, 264]) {
    const crossTop = topRail ? 130 : 14;
    context.strokeRect(left + 6, 14, 228, 484);
    context.beginPath();
    if (topRail) { context.moveTo(left + 6, crossTop); context.lineTo(left + 234, crossTop); }
    context.moveTo(left + 6, crossTop); context.lineTo(left + 234, 498);
    context.moveTo(left + 234, crossTop); context.lineTo(left + 6, 498);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(textureCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Gjør om UV fra 0..1 til meter, slik at alle flater får like brede bord.
function tileUV(geometry, width, height) {
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * width) / TILE, (uv.getY(i) * height) / TILE);
  return geometry;
}

// ---------- Scene ----------

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe9e4d8);

const camera = new THREE.PerspectiveCamera(55, 1, 0.05, 300);

// Filmaktig toneskala, så lyse og mørke flater oppfører seg mer som på et bilde.
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const skyLight = new THREE.HemisphereLight(0xfff0d8, 0x9a7650, 1.0);
scene.add(skyLight);
const sun = new THREE.DirectionalLight(0xffe6c2, 1.0);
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
  const generator = new THREE.PMREMGenerator(renderer);
  scene.environment = generator.fromScene(surroundings, 0.03).texture;
  generator.dispose();
}

// Varmt lys fra lyslenkene, som svinner med avstanden, og kjølig dagslys fra vestvinduene.
const lampLight = new THREE.Group();
for (const x of [-12, -7, -2, 3, 8, 12.5]) {
  const lamp = new THREE.PointLight(0xffc27a, 16, 0, 2);
  lamp.position.set(x, 3.0, 0);
  lampLight.add(lamp);
}
const windowLight = new THREE.SpotLight(0xbcd6ff, 60, 22, 1.1, 1, 1.6);
windowLight.position.set(-14.4, 2.2, 0);
windowLight.target.position.set(-6, 0, 0);
windowLight.castShadow = true;
windowLight.shadow.mapSize.set(1024, 1024);
windowLight.shadow.bias = -0.002;
windowLight.shadow.radius = 6;
lampLight.add(windowLight, windowLight.target);
scene.add(lampLight);

// Mykt, rundt lysskjær rundt hver lyspære, og myke skygger under møbler.
function radialTexture(stops) {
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
const glowMaterial = new THREE.PointsMaterial({
  map: radialTexture([[0, 'rgba(255, 214, 150, 0.9)'], [0.25, 'rgba(255, 190, 110, 0.35)'], [1, 'rgba(255, 170, 80, 0)']]),
  size: 0.55,
  sizeAttenuation: true,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  toneMapped: false,
});
function glowPoints(positions) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions.flat(), 3));
  return new THREE.Points(geometry, glowMaterial);
}
const blobMaterial = new THREE.MeshBasicMaterial({
  map: radialTexture([[0, 'rgba(0, 0, 0, 0.5)'], [0.55, 'rgba(0, 0, 0, 0.32)'], [1, 'rgba(0, 0, 0, 0)']]),
  transparent: true,
  depthWrite: false,
  toneMapped: false,
});
function blobShadow(width, depth, y = 0.018) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), blobMaterial);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.renderOrder = 1;
  return mesh;
}

function standard(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
}

// Tak og vegger får litt eget lys, siden lyset ellers bare kommer ovenfra og utenfra.
function glowing(material, strength) {
  material.emissive = new THREE.Color(0xffffff);
  material.emissiveMap = material.map;
  material.emissiveIntensity = strength;
  return material;
}

const materials = {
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
function mergeBoxes(boxes) {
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
function foldedSkirt(radius, height) {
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
function crossBackChair() {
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

const geometries = {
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

const sharedGeometries = new Set(Object.values(geometries));

const roomGroup = new THREE.Group(); // gulv, vegger og tak
const roofGroup = new THREE.Group(); // bjelker, lyslenker og draperinger
const fixedGroup = new THREE.Group(); // scene, bar, salong og dører
const guideGroup = new THREE.Group(); // rutenett og tekst, skjules når man går rundt
const tableGroup = new THREE.Group();
const groundGroup = new THREE.Group(); // gress, grus, låvebru, nabobygg og trær
const exteriorGroup = new THREE.Group(); // låvens røde yttervegger og tak, vises utenfra og når man går
scene.add(roomGroup, roofGroup, fixedGroup, guideGroup, tableGroup, groundGroup, exteriorGroup);

const selectionRing = new THREE.Mesh(geometries.ring, materials.ring);
selectionRing.visible = false;
scene.add(selectionRing);

let state = loadState();
let selected = null; // indeks i state.tables
const tableMeshes = []; // samme rekkefølge som state.tables

function emptyGroup(group) {
  for (const child of [...group.children]) {
    group.remove(child);
    child.traverse?.((o) => { if (o.geometry && !sharedGeometries.has(o.geometry)) o.geometry.dispose(); });
  }
}

// En flate med fire hjørner. Forsiden er den siden hjørnene går mot klokka sett fra.
function quad(a, b, c, d, material, uWidth, vHeight) {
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
function beam(from, to, thickness = 0.14, depth = 0.18) {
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
function drape(from, to, sag, width = 0.7) {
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

function buildRoom() {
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
function buildExterior(ridge) {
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

// Høyden på bakken. Låvegulvet ligger på 0, tunet ligger lavere, og låvebrua skrår imellom.
function groundHeight(x, z) {
  const edge = ROOM.length / 2 + SHELL + 0.03;
  if (Math.abs(x) <= edge && Math.abs(z) <= ROOM.width / 2 + SHELL + 0.03) return 0;
  if (x > edge && x <= RAMP.end && z >= RAMP.z0 && z <= RAMP.z1) return (YARD_LEVEL * (x - edge)) / (RAMP.end - edge);
  return YARD_LEVEL;
}

// Bakken rundt låven: låven står på en steinmur, og låvebrua skrår opp fra tunet til døra,
// slik bildene viser. Rundt ligger gress, grusvei og tun, et nabobygg og bjørker.
function buildGround() {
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

// En boks gitt ved hjørnene på gulvet: x0..x1 og z0..z1.
function box(x0, x1, z0, z1, height, material, y = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, height, z1 - z0), material);
  mesh.position.set((x0 + x1) / 2, y + height / 2, (z0 + z1) / 2);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Tekst som ligger flatt, lesbar ovenfra.
function label(text, x, z, y, size = 0.55) {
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

let curtain = null;
let drapeGroup = null; // draperingene vises bare når man går rundt, så de ikke dekker bordene

function buildFixed() {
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
  add(
    box(-5.6, -4.15, 4.42, south - 0.03, 0.86, materials.piano),
    box(-5.55, -4.2, 4.12, 4.42, 0.1, materials.piano, 0.66),
    box(-5.5, -4.25, 4.14, 4.4, 0.02, materials.keys, 0.76),
    box(-5.58, -5.5, 4.14, 4.42, 0.66, materials.piano),
    box(-4.25, -4.17, 4.14, 4.42, 0.66, materials.piano),
    box(-5.15, -4.6, 3.55, 3.9, 0.48, materials.piano), // pianokrakk
  );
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
  add(box(6.6, 9.9, 4.5, 4.9, 0.74, materials.cloth), box(6.0, 6.5, 3.4, 4.9, 0.74, materials.cloth));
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
  add(
    brace,
    box(11.5, 12.3, 4.25, 4.8, 0.45, black),
    box(11.58, 12.2, 4.32, 4.74, 0.2, standard(0x2a2a2d, { roughness: 0.5 }), 0.45),
    box(12.5, 13.4, 4.2, 4.8, 0.5, materials.lowTable),
    box(12.45, 13.45, 4.12, 4.82, 0.05, hide, 0.5),
    box(12.6, 13.3, 4.1, 4.13, 0.3, hide, 0.22),
    box(13.6, 14.3, 4.25, 4.8, 0.4, standard(0x3f6088, { roughness: 0.7 })),
    box(13.65, 14.25, 4.3, 4.76, 0.34, standard(0x93302a, { roughness: 0.7 }), 0.4),
    // Trefiguren av en sittende mann
    box(14.42, 14.78, 4.4, 4.75, 0.42, materials.lowTable),
    box(14.46, 14.74, 4.48, 4.7, 0.46, materials.lowTable, 0.42),
    head,
  );
  // Lysere gulv i garderoben og ved inngangen, og den røde benken inntil gavlveggen
  const benchRed = standard(0x9a2e26, { roughness: 0.7 });
  add(
    box(CURTAIN_X + 0.6, east - 0.05, 1.9, south - 0.02, 0.006, standard(0xc79b5c, { roughness: 0.5 })),
    box(east - 0.5, east - 0.12, 2.3, 3.9, 0.05, benchRed, 0.4),
    box(east - 0.48, east - 0.14, 2.34, 2.42, 0.4, benchRed),
    box(east - 0.48, east - 0.14, 3.78, 3.86, 0.4, benchRed),
    // Svart klesstativ ved siden av gavebordene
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
  // Et rundt bord som står på høykant inntil gavebordet
  const spareTable = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.03, 40), standard(0x6f7175, { roughness: 0.5 }));
  spareTable.rotation.z = Math.PI / 2 - 0.14;
  spareTable.position.set(6.68, 0.8, 4.05);
  spareTable.castShadow = true;
  add(spareTable);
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
    add(group);
  };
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
  for (const z of [3.15, 0, -2.4]) {
    furniture(sofa(2.3, green), west + 0.5, z, faceEast, { key: 'sofa', scale: [1.42, 1.05, 1.15], tint: 0x4c6553 });
    furniture(lowTable(1.9), west + 1.55, z, 0, { key: 'table', scale: [1.2, 0.9, 0.62], spin: Math.PI / 2 });
  }
  furniture(sofa(2.1, olive), -12.9, -south + 0.5, 0, { key: 'sofa', scale: [1.3, 1.05, 1.15], tint: 0xa6b184 }); // sofaen langs nordveggen
  furniture(lowTable(1.2), -12.9, -south + 1.5, Math.PI / 2, { key: 'table', scale: [0.78, 0.9, 0.62], spin: Math.PI / 2 });
  const chairs = [
    [4.3, green, 0.5], [2.75, teal, 0], [0.75, olive, 0.15], [-0.45, olive, -0.1],
    [-1.75, striped, 0], [-2.9, green, 0], [-3.9, olive, -0.5],
  ];
  const chairTint = new Map([[green, null], [olive, 0xe0dca8], [teal, 0x9cc8d0], [striped, 0xd6b090]]);
  for (const [z, material, turn] of chairs) {
    furniture(armchair(material), west + 2.65, z, faceWest + turn, { key: 'green', scale: [0.95, 0.82, 0.95], tint: chairTint.get(material) });
  }
  furniture(armchair(green), west + 0.6, -4.05, faceEast - 0.5, { key: 'green', scale: [0.95, 0.82, 0.95] });
  furniture(armchair(floral), -9.6, -south + 0.55, 0.15, { key: 'arm', scale: [0.9, 0.85, 0.9] });
  furniture(armchair(floral), -8.7, -south + 0.55, -0.15, { key: 'arm', scale: [0.9, 0.85, 0.9] });

  // Mørkt hjørneskap i sørvest, skjenk ved nordveggen og hylle med kurver i nordvest.
  const darkWood = standard(0x2e2018, { roughness: 0.7 });
  const mahogany = standard(0x4a2418, { roughness: 0.5 });
  if (models.cabinet) {
    const cabinet = modelInstance('cabinet', { scale: [0.62, 0.89, 0.58], spin: Math.PI });
    cabinet.position.set(west + 0.62, 0, south - 0.42);
    add(cabinet);
  } else {
    add(
    box(west + 0.1, west + 1.15, south - 0.7, south - 0.05, 2.1, darkWood),
    box(west + 0.06, west + 1.19, south - 0.74, south - 0.05, 0.08, darkWood, 2.1),
    box(west + 0.12, west + 1.13, south - 0.72, south - 0.7, 0.04, materials.frame, 1.0),
    box(west + 0.62, west + 0.64, south - 0.72, south - 0.7, 1.9, materials.frame, 0.1),
    );
  }
  add(
    box(-11.3, -10.2, -south + 0.05, -south + 0.5, 1.1, mahogany),
    box(-11.0, -10.5, -south + 0.1, -south + 0.4, 0.35, darkWood, 1.1),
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
  for (const x of [-4.4, 4.5]) {
    const trough = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 10), standard(0x9a7448, { roughness: 0.9 }));
    trough.scale.set(1, 1.5, 0.3);
    trough.position.set(x, 2.0, -south + 0.08);
    add(trough);
  }
  framed(onNorth, -8.6, 1.6, 0.45, 0.6, 0xb9b3a2);
  framed(onNorth, -0.9, 1.65, 0.4, 0.5, 0x8ea29a);
  framed(onNorth, 4.0, 1.7, 0.35, 0.45, 0xc7b48f);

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
  const deskZ0 = -south + 0.05;
  add(
    box(8.0, 9.6, deskZ0, deskZ0 + 0.72, 0.04, wood, 0.74),
    box(8.05, 9.55, deskZ0 + 0.04, deskZ0 + 0.68, 0.16, oldWood, 0.58),
    box(8.05, 8.5, deskZ0 + 0.04, deskZ0 + 0.68, 0.16, oldWood, 0.42),
    box(9.1, 9.55, deskZ0 + 0.04, deskZ0 + 0.68, 0.16, oldWood, 0.42),
    box(8.05, 9.55, deskZ0, deskZ0 + 0.05, 0.3, wood, 0.78), // ryggstykke
    box(8.1, 9.5, deskZ0, deskZ0 + 0.2, 0.03, wood, 1.08), // hylle øverst
  );
  for (const [x, z] of [[8.08, deskZ0 + 0.06], [9.52, deskZ0 + 0.06], [8.08, deskZ0 + 0.66], [9.52, deskZ0 + 0.66]]) {
    add(box(x - 0.035, x + 0.035, z - 0.035, z + 0.035, 0.42, wood));
  }
  for (const x of [11.2, 11.85, 12.5]) {
    add(
      box(x - 0.23, x + 0.23, -south + 0.12, -south + 0.56, 0.05, seatVelvet, 0.45),
      box(x - 0.24, x + 0.24, -south + 0.1, -south + 0.58, 0.04, oldWood, 0.41),
      box(x - 0.22, x + 0.22, -south + 0.08, -south + 0.13, 0.6, oldWood, 0.5),
      box(x - 0.1, x + 0.1, -south + 0.13, -south + 0.14, 0.34, seatVelvet, 0.62),
    );
    for (const [dx, dz] of [[-0.21, 0.13], [0.21, 0.13], [-0.21, 0.55], [0.21, 0.55]]) {
      add(box(x + dx - 0.02, x + dx + 0.02, -south + dz - 0.02, -south + dz + 0.02, 0.41, oldWood));
    }
  }
  framed(onNorth, 11.1, 1.45, 0.7, 0.5, 0x8fa7a0);
  framed(onNorth, 12.15, 1.5, 0.65, 0.5, 0xa9a05e);
  framed(onNorth, 13.4, 1.65, 0.95, 0.6, 0xd0a23c);
  add(onNorth(11.6, 12.7, 2.25, 0.04, wood, 0.22));
  guide(label('Skrivebord', 8.8, -4.1, 0.02, 0.3));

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
  add(stand);
  guide(label('Stativ', 8.6, -1.6, 0.02, 0.3));

  // Melkespann på hver side av låvedøra
  for (const z of [-1.9, 1.9]) {
    const lathe = [[0, 0], [0.17, 0], [0.18, 0.02], [0.18, 0.46], [0.12, 0.58], [0.11, 0.7], [0.135, 0.72]]
      .map(([radius, y]) => new THREE.Vector2(radius, y));
    const churn = new THREE.Mesh(new THREE.LatheGeometry(lathe, 20), zinc);
    churn.position.set(east - 0.7, 0, z);
    churn.castShadow = true;
    add(churn);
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
  add(tub);
}

function setCurtain(mode) {
  if (!curtain) return;
  curtain.north.visible = mode !== 'open';
  curtain.south.visible = mode === 'closed';
  curtain.bundleNorth.visible = mode === 'open';
  curtain.bundleSouth.visible = mode !== 'closed';
}

// ---------- Fotograferte teksturer og 3D-modeller (Poly Haven, CC0) ----------
// Siden starter med de tegnede flatene og kassemøblene. Når filene er lastet,
// byttes de ut. Feiler en fil, blir den tegnede varianten stående.

const ASSETS = '/venue/assets/';
const models = {};
const tintCache = new Map();
const noRaycast = () => {};

function modelInstance(key, { scale = [1, 1, 1], spin = 0, tint = null } = {}) {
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

function applyPhoto(material, maps, roughness = 1) {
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

async function loadAssets() {
  const jobs = [];
  const textureLoader = new THREE.TextureLoader();
  const photo = async (name, kinds, { rotate = false, repeat = 1 } = {}) => {
    const maps = {};
    await Promise.all(kinds.map(async (kind) => {
      const texture = await textureLoader.loadAsync(`${ASSETS}t/${name}_${kind}.jpg`);
      if (kind === 'diff') texture.colorSpace = THREE.SRGBColorSpace;
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(repeat, repeat);
      if (rotate) texture.rotation = Math.PI / 2; // bordene i bildet ligger vannrett
      texture.anisotropy = 8;
      maps[kind] = texture;
    }));
    return maps;
  };
  const all = ['diff', 'nor', 'rough'];
  jobs.push(photo('weathered_brown_planks', all).then((maps) => applyPhoto(materials.floor, maps, 0.8)));
  jobs.push(photo('wood_floor_worn', all, { rotate: true }).then((maps) => applyPhoto(materials.wall, maps)));
  jobs.push(photo('rough_linen', ['nor', 'rough'], { repeat: 3 }).then((maps) => applyPhoto(materials.cloth, maps)));

  const gltfLoader = new GLTFLoader();
  for (const key of ['sofa', 'green', 'arm', 'table', 'cabinet']) {
    jobs.push(gltfLoader.loadAsync(`${ASSETS}m/${key}/model.gltf`).then((result) => {
      result.scene.traverse((o) => {
        if (!o.isMesh) return;
        o.userData.model = true;
        o.castShadow = true;
        o.receiveShadow = true;
      });
      models[key] = result.scene;
    }));
  }

  // Et fotografert loft gir speilinger og omgivelseslys. Lysstyrken justeres til
  // samme nivå som det tegnede rommet, så resten av lyssettingen fortsatt passer.
  jobs.push(new RGBELoader().setDataType(THREE.FloatType).loadAsync(`${ASSETS}env.hdr`).then((texture) => {
    const data = texture.image.data;
    let sum = 0;
    let count = 0;
    for (let i = 0; i + 2 < data.length; i += 4 * 53) {
      sum += Math.min(4, 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]);
      count++;
    }
    const gain = 0.4 / Math.max(1e-4, sum / Math.max(1, count));
    for (let i = 0; i + 2 < data.length; i += 4) {
      data[i] = Math.min(40, data[i] * gain);
      data[i + 1] = Math.min(40, data[i + 1] * gain);
      data[i + 2] = Math.min(40, data[i + 2] * gain);
    }
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.needsUpdate = true;
    const generator = new THREE.PMREMGenerator(renderer);
    scene.environment = generator.fromEquirectangular(texture).texture;
    generator.dispose();
    texture.dispose();
  }));

  const results = await Promise.allSettled(jobs);
  for (const result of results) if (result.status === 'rejected') console.warn('Kunne ikke laste en fil:', result.reason);
  emptyGroup(fixedGroup);
  emptyGroup(guideGroup);
  buildFixed();
  clearTints();
  rebuildTables();
  rebuildLook();
  updateVisibility();
}

function makeChair() {
  // Med stoltrekk fra gården vises stolen som et hvitt trekk
  if (rented('covers')) return new THREE.Mesh(styleGeometries.cover, styleMaterials.cover);
  return new THREE.Mesh(geometries.chair, materials.chair);
}

// Ting til utsiden: ståbord, benk, blomsterbue, lykt, blomsterkrukke, skilt og bålpanne.
function makeItem(type) {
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

// ---------- Stiler: bordene, pynten i lokalet og lista over det som er lagt til ----------

const lookGroup = new THREE.Group(); // pynt som hører til den valgte stilen, og rød løper
scene.add(lookGroup);

const look = () => LOOKS[state.look] || LOOKS.bare;
const rented = (id) => (state.rent & RENTALS.find((rental) => rental.id === id).bit) !== 0;
// Melkespannene står på hver side av låvedøra, og stativet med snorer rett innenfor.
const CHURNS = [[ROOM.length / 2 - 0.7, -1.9], [ROOM.length / 2 - 0.7, 1.9]];
const STAND = { x: 8.6, z: -2.6 };

const styleMaterials = {
  brass: standard(0xdfe6e6, { roughness: 0.15, transparent: true, opacity: 0.75 }), // lysestaker i glass
  candle: standard(0xfaf6ec, { roughness: 0.6 }),
  leaf: standard(0x7c9a86, { roughness: 0.9 }),
  plate: standard(0xf4f1ea, { roughness: 0.3 }),
  napkin: standard(0xfbfaf6, { roughness: 1 }),
  steel: standard(0xc9ccd0, { roughness: 0.3, metalness: 0.6 }),
  cover: standard(0xf6f4ef, { roughness: 0.95 }),
  carpet: standard(0xa3202a, { roughness: 1 }),
  hydrangea: standard(0xeef0e4, { roughness: 1 }),
  hydrangeaGreen: standard(0xb9cf9a, { roughness: 1 }),
  paper: standard(0xfbf8f0, { roughness: 0.9 }),
};
const styleGeometries = {
  holder: new THREE.CylinderGeometry(0.02, 0.03, 0.04, 12),
  candle: new THREE.CylinderGeometry(0.011, 0.011, 0.35, 8),
  flame: new THREE.SphereGeometry(0.014, 6, 5),
  leaf: new THREE.SphereGeometry(0.09, 8, 6),
  plate: new THREE.CylinderGeometry(0.135, 0.1, 0.014, 24),
  napkin: new THREE.BoxGeometry(0.09, 0.012, 0.19),
  glass: new THREE.CylinderGeometry(0.035, 0.022, 0.13, 12),
  smallVase: new THREE.CylinderGeometry(0.028, 0.038, 0.12, 12),
  bloom: new THREE.SphereGeometry(0.045, 10, 8),
  // Kniv og gaffel på hver side av tallerkenen, som én form
  cutlery: mergeGeometries([
    new THREE.BoxGeometry(0.016, 0.004, 0.2).translate(-0.165, 0, 0),
    new THREE.BoxGeometry(0.018, 0.004, 0.21).translate(0.165, 0, 0),
  ]),
  // Hvitt stoltrekk: setet ned til gulvet og ryggen. Ryggen er mot +z, som på stolen.
  cover: mergeGeometries([
    new THREE.BoxGeometry(0.47, 0.47, 0.47).translate(0, 0.235, 0),
    new THREE.BoxGeometry(0.45, 0.5, 0.07).translate(0, 0.7, 0.21),
  ]),
};
for (const geometry of Object.values(styleGeometries)) sharedGeometries.add(geometry);

function clearTints() {
  for (const material of styleTints.values()) material.dispose();
  styleTints.clear();
}

// Materialer i en bestemt farge. De lages én gang per farge.
const styleTints = new Map();
function tinted(base, hex) {
  const key = base.uuid + hex;
  let material = styleTints.get(key);
  if (!material) {
    material = base.clone();
    material.color.set(hex);
    styleTints.set(key, material);
  }
  return material;
}

// Dekketøyet fra gården står alltid på bordene. Resten kommer fra den valgte stilen.
function addTableStyling(group, table, spec) {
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

  // Tallerken, bestikk og glass ved hver plass
  const napkin = style?.napkin ? tinted(styleMaterials.napkin, style.napkin) : null;
  for (const child of [...group.children]) {
    if (!child.userData.seat) continue;
    const distance = Math.hypot(child.position.x, child.position.z);
    const inward = (distance - 0.52) / distance;
    const x = child.position.x * (round ? inward : 1);
    const z = round ? child.position.z * inward : child.position.z - Math.sign(child.position.z) * 0.47;
    const turn = child.rotation.y;
    put(styleGeometries.plate, styleMaterials.plate, x, top + 0.008, z);
    put(styleGeometries.cutlery, styleMaterials.steel, x, top + 0.004, z).rotation.y = turn;
    // Glasset står innenfor tallerkenen, litt til høyre
    const glass = put(styleGeometries.glass, materials.vase, x, top + 0.065, z);
    glass.position.x += -Math.sin(turn) * 0.19 + Math.cos(turn) * 0.1;
    glass.position.z += -Math.cos(turn) * 0.19 - Math.sin(turn) * 0.1;
    if (napkin) put(styleGeometries.napkin, napkin, x, top + 0.022, z).rotation.y = turn;
  }
  if (!style) return;

  for (const centre of centres) {
    if (style.candles) {
      // Høye lys i lave glasstaker
      for (const [dx, dz] of [[-0.2, 0.05], [0, -0.06], [0.2, 0.06]]) {
        put(styleGeometries.holder, styleMaterials.brass, centre + dx, top + 0.02, dz);
        put(styleGeometries.candle, styleMaterials.candle, centre + dx, top + 0.215, dz);
        put(styleGeometries.flame, materials.bulb, centre + dx, top + 0.405, dz).scale.y = 1.7;
      }
    }
    if (style.vases) {
      // Tre små vaser med blandede blomster
      const spots = round ? [[-0.36, 0], [0.36, 0], [0, 0.3]] : [[-0.42, 0.02], [0.42, -0.02], [0.64, 0.02]];
      spots.forEach(([dx, dz], index) => {
        put(styleGeometries.smallVase, materials.vase, centre + dx, top + 0.06, dz);
        put(styleGeometries.leaf, styleMaterials.leaf, centre + dx, top + 0.15, dz).scale.set(0.55, 0.45, 0.55);
        put(styleGeometries.bloom, index % 2 ? materials.flower : styleMaterials.hydrangea, centre + dx - 0.02, top + 0.2, dz + 0.01);
        put(styleGeometries.bloom, styleMaterials.hydrangea, centre + dx + 0.03, top + 0.18, dz - 0.02).scale.setScalar(0.8);
      });
    }
  }
}

// Pynt som ikke står på bordene: rød løper fra gården, og det stilen legger til
// i melkespannene, på stativet, på baren og i taket.
function rebuildLook() {
  emptyGroup(lookGroup);
  const add = (...objects) => lookGroup.add(...objects);
  const east = ROOM.length / 2;

  if (rented('carpet')) {
    // Løperen går opp låvebrua og inn til gardinen
    const edge = east + SHELL + 0.03;
    const run = RAMP.end - edge;
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(run, YARD_LEVEL), 0.012, 1.4), styleMaterials.carpet);
    ramp.position.set(edge + run / 2, YARD_LEVEL / 2 + 0.02, 0);
    ramp.rotation.z = Math.atan2(YARD_LEVEL, run);
    add(ramp, box(CURTAIN_X + 0.4, edge, -0.7, 0.7, 0.012, styleMaterials.carpet, 0.016));
  }

  const props = look().props;
  if (props.includes('churnFlowers')) {
    for (const [x, z] of CHURNS) {
      for (const [dx, dy, dz, green] of [[0, 0.86, 0, 0], [0.11, 0.8, 0.05, 1], [-0.1, 0.8, 0.07, 0], [0.02, 0.79, -0.12, 1], [-0.06, 0.93, -0.03, 0]]) {
        const head = new THREE.Mesh(styleGeometries.bloom, green ? styleMaterials.hydrangeaGreen : styleMaterials.hydrangea);
        head.scale.setScalar(2.6);
        head.position.set(x + dx, dy, z + dz);
        add(head);
      }
    }
  }
  if (props.includes('seatingChart')) {
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.6, 0.85), styleMaterials.paper);
    sheet.position.set(STAND.x + 0.03, 1.25, STAND.z);
    add(sheet);
  }
  if (props.includes('barSign')) {
    // BAR-skilt, drinkmeny og blomster på disken, ved enden mot inngangen
    add(
      box(5.0, 5.5, 2.95, 2.98, 0.22, styleMaterials.paper, 1.09),
      box(4.55, 4.85, 2.93, 2.95, 0.42, styleMaterials.paper, 1.09),
    );
    for (const x of [4.25, 3.2]) {
      const vase = new THREE.Mesh(styleGeometries.smallVase, materials.vase);
      vase.scale.setScalar(1.5);
      vase.position.set(x, 1.18, 3.0);
      const bunch = new THREE.Mesh(styleGeometries.bloom, styleMaterials.hydrangea);
      bunch.scale.setScalar(2.2);
      bunch.position.set(x, 1.34, 3.0);
      add(vase, bunch);
    }
  }
  if (props.includes('ceilingGreen')) {
    // To klaser med hengende grønt og hvite blomster under mønet, mot loungen
    for (const x of [-7.5, -10.5]) {
      for (let i = 0; i < 9; i++) {
        const strand = new THREE.Mesh(styleGeometries.leaf, i % 3 ? styleMaterials.leaf : styleMaterials.hydrangea);
        strand.scale.set(1.2, 3 + (i % 4), 1.2);
        strand.position.set(x + ((i % 3) - 1) * 0.28, 3.55 - (i % 4) * 0.12, (Math.floor(i / 3) - 1) * 0.3);
        add(strand);
      }
    }
  }
  lookGroup.traverse((o) => { if (o.isMesh) o.castShadow = true; });
}

const kroner = (amount) => `${Math.round(amount).toLocaleString('nb-NO')} kr`;
const searchUrl = (term) => `https://www.prisjakt.no/search?search=${encodeURIComponent(term)}`;

function element(tag, properties = {}, children = []) {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
}

function outLink(href, text) {
  return element('a', { href, target: '_blank', rel: 'noopener noreferrer', textContent: text });
}

// Hvor mange som trengs av en ting, ut fra bordene og plassene i oppsettet.
function quantityOf(item) {
  if (Number.isFinite(item.qty)) return item.qty;
  const kinds = ['round', 'long3', 'long4'];
  let total = 0;
  for (const table of state.tables) {
    const k = kinds.indexOf(table.type);
    if (k < 0) continue;
    total += item.perSeat ? table.seats : item.perTable[k];
  }
  return total;
}

// Lista over det stilen legger til, delt på område, med lenker og omtrentlig pris.
function updateAdded() {
  if (!ui.added) return;
  ui.added.replaceChildren();
  let total = 0;
  let unknown = 0;
  const rentals = RENTALS.filter((rental) => rented(rental.id));
  for (const area of AREAS) {
    const bought = look().added.filter((item) => item.area === area.id);
    const hired = rentals.filter((rental) => rental.area === area.id);
    if (!bought.length && !hired.length) continue;
    const list = element('ul', { className: 'shopping' });
    for (const rental of hired) {
      list.append(element('li', {}, [
        element('strong', { textContent: `${rental.name}: ${quantityOf(rental)} stk.` }),
        element('span', { textContent: 'Leies av gården. Spør dem om prisen.' }),
      ]));
      unknown++;
    }
    for (const item of bought) {
      const need = quantityOf(item);
      if (!need) continue;
      const row = element('li', {}, [element('strong', { textContent: `${item.name}: ${need} stk.` })]);
      row.append(item.url ? element('span', {}, [outLink(item.url, item.product)]) : element('span', { textContent: item.product }));
      const packs = Math.ceil(need / item.pack);
      if (item.price === null && !item.search) {
        row.append(element('span', { textContent: 'Lager dere selv' }));
      } else if (item.price === null) {
        unknown++;
        row.append(element('span', { textContent: 'Pris ikke funnet ennå' }));
      } else {
        total += packs * item.price;
        row.append(element('span', { textContent: `${packs} × ${kroner(item.price)} = ${kroner(packs * item.price)}` }));
      }
      if (item.search) row.append(element('span', {}, [outLink(searchUrl(item.search), 'Søk etter billigere')]));
      list.append(row);
    }
    ui.added.append(element('h3', { className: 'panel__sub', textContent: area.name }), list);
  }
  if (!ui.added.children.length) {
    ui.addedTotal.textContent = 'Ingenting er lagt til. Dette er lokalet slik det står.';
  } else {
    ui.addedTotal.textContent = `Til sammen omtrent ${kroner(total)}` + (unknown ? `, pluss ${unknown} ting uten pris.` : '.');
  }
}

function makeTable(table) {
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

function rebuildTables() {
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

function placeTable(index) {
  const table = state.tables[index];
  const mesh = tableMeshes[index];
  mesh.position.set(table.x, groundHeight(table.x, table.z), table.z);
  mesh.rotation.y = THREE.MathUtils.degToRad(table.rot);
  if (index === selected) placeRing(table);
}

function placeRing(table) {
  const spec = TYPES[table.type];
  let halfX = spec.radius + 0.75;
  let halfZ = halfX;
  if (spec.ring) [halfX, halfZ] = spec.ring;
  else if (table.type !== 'round') { halfX = spec.width / 2 + 0.4; halfZ = spec.depth / 2 + 0.95; }
  selectionRing.scale.set(halfX, halfZ, 1);
  selectionRing.rotation.set(-Math.PI / 2, 0, THREE.MathUtils.degToRad(table.rot));
  selectionRing.position.set(table.x, groundHeight(table.x, table.z) + 0.012, table.z);
}

function clampToRoom(table) {
  // Alt kan stå både inne og ute, så grensen er området rundt låven, ikke veggene.
  table.x = clamp(table.x, GROUND.minX + 1, GROUND.maxX - 1);
  table.z = clamp(table.z, GROUND.minZ + 1, GROUND.maxZ - 1);
}

// ---------- Panelet ----------

const ui = {
  viewButtons: [...document.querySelectorAll('[data-view]')],
  addButtons: [...document.querySelectorAll('[data-add]')],
  presetButtons: [...document.querySelectorAll('[data-preset]')],
  rotate: document.querySelector('[data-action="rotate"]'),
  duplicate: document.querySelector('[data-action="duplicate"]'),
  remove: document.querySelector('[data-action="delete"]'),
  seats: document.getElementById('seat-count'),
  share: document.querySelector('[data-action="share"]'),
  hint: document.getElementById('selection-hint'),
  count: document.getElementById('count'),
  status: document.getElementById('status'),
  help: document.getElementById('help'),
  height: document.getElementById('room-height'),
  curtain: document.getElementById('curtain-state'),
  roof: document.getElementById('show-roof'),
  added: document.getElementById('added'),
  addedTotal: document.getElementById('added-total'),
  looks: document.getElementById('looks'),
  lookAbout: document.getElementById('look-about'),
  focusButtons: [...document.querySelectorAll('[data-focus]')],
};

const HELP = {
  orbit: 'Dra for å snu modellen. Rull for å zoome. Høyreklikk og dra, eller hold Shift, for å flytte utsnittet. Dra et bord for å flytte det.',
  top: 'Dra for å flytte utsnittet. Rull for å zoome. Dra et bord for å flytte det.',
  walk: 'Gå med piltastene eller W, A, S og D. Dra for å se deg rundt. Dobbeltklikk på bakken for å gå dit. Du kan gå rett ut gjennom låvedøra.',
  outside: 'Dra for å snu modellen. Rull for å zoome. Høyreklikk og dra, eller hold Shift, for å flytte utsnittet. Dra en ting for å flytte den.',
};

function updateCount() {
  const seats = state.tables.reduce((sum, t) => sum + t.seats, 0);
  const others = state.tables.filter((t) => TYPES[t.type].outdoor).length;
  const tables = state.tables.length - others;
  ui.count.textContent = `${tables} bord, ${seats} plasser` + (others ? `, ${others} andre ting` : '');
  updateAdded();
}

function updateSelection() {
  const table = selected !== null ? state.tables[selected] : null;
  if (!table) selected = null;
  selectionRing.visible = Boolean(table);
  for (const control of [ui.rotate, ui.duplicate, ui.remove]) control.disabled = !table;
  const hasSeats = Boolean(table) && TYPES[table.type].maxSeats > 0;
  ui.seats.disabled = !hasSeats;
  if (table) {
    placeRing(table);
    ui.seats.max = TYPES[table.type].maxSeats;
    ui.seats.value = hasSeats ? table.seats : '';
    ui.hint.textContent = hasSeats
      ? `${TYPES[table.type].label}. Plass til opptil ${TYPES[table.type].maxSeats}. Dra for å flytte, trykk R for å rotere.`
      : `${TYPES[table.type].label}. Dra for å flytte, trykk R for å rotere.`;
  } else {
    ui.seats.value = '';
    ui.hint.textContent = 'Klikk på et bord eller en ting for å velge.';
  }
}

function setStatus(text) {
  ui.status.textContent = text;
  clearTimeout(setStatus.timer);
  setStatus.timer = setTimeout(() => { ui.status.textContent = ''; }, 4000);
}

function addTable(type) {
  // Nye bord settes midt i rommet, litt forskjøvet hvis plassen er opptatt.
  // Ting til utsiden settes på låvebrua, rett utenfor døra.
  const outdoor = Boolean(TYPES[type].outdoor);
  const startX = outdoor ? ROOM.length / 2 + 4 : 0;
  const gap = outdoor ? 1.4 : 2.6;
  const table = { type, x: startX, z: 0, rot: outdoor ? 90 : 0, seats: TYPES[type].seats };
  let tries = 0;
  while (tries < 60 && state.tables.some((t) => Math.hypot(t.x - table.x, t.z - table.z) < gap)) {
    const angle = tries * 0.9;
    const distance = (outdoor ? 0.8 : 1.2) + tries * 0.3;
    table.x = snap(startX + Math.cos(angle) * distance);
    table.z = snap(Math.sin(angle) * distance * 0.5);
    clampToRoom(table);
    tries++;
  }
  state.tables.push(table);
  selected = state.tables.length - 1;
  rebuildTables();
  save();
}

function rotateSelected() {
  if (selected === null) return;
  const table = state.tables[selected];
  table.rot = (table.rot + 15) % 360;
  placeTable(selected);
  save();
}

function duplicateSelected() {
  if (selected === null) return;
  const source = state.tables[selected];
  const copy = { ...source, x: source.x + 1.5, z: source.z + 1.5 };
  clampToRoom(copy);
  state.tables.push(copy);
  selected = state.tables.length - 1;
  rebuildTables();
  save();
}

function deleteSelected() {
  if (selected === null) return;
  state.tables.splice(selected, 1);
  selected = null;
  rebuildTables();
  save();
}

function setSeats(wanted) {
  if (selected === null || !Number.isFinite(wanted)) return;
  const table = state.tables[selected];
  table.seats = seatsFor(table.type, wanted);
  rebuildTables();
  save();
}

function applyPreset(name) {
  const others = state.tables.filter((t) => TYPES[t.type].outdoor);
  if (state.tables.length > others.length && !window.confirm(`Vil du bytte ut bordene med oppsettet for ${name} gjester?`)) return;
  // Ting som ikke er bord (ståbord, lykter og lignende) blir stående.
  state = { ...state, tables: [...presetState(name).tables, ...others] };
  selected = null;
  rebuildTables();
  save();
}

for (const button of ui.viewButtons) button.addEventListener('click', () => setView(button.dataset.view));
for (const button of ui.addButtons) button.addEventListener('click', () => addTable(button.dataset.add));
for (const button of ui.presetButtons) button.addEventListener('click', () => applyPreset(button.dataset.preset));
ui.rotate.addEventListener('click', rotateSelected);
ui.duplicate.addEventListener('click', duplicateSelected);
ui.remove.addEventListener('click', deleteSelected);
ui.seats.addEventListener('change', () => setSeats(Number(ui.seats.value)));

ui.height.addEventListener('change', () => {
  const height = Number(ui.height.value);
  if (!Number.isFinite(height) || height <= 0) return;
  state.height = clamp(height, 4, 12);
  ui.height.value = state.height;
  buildRoom();
  updateVisibility();
  save();
});

ui.curtain.addEventListener('change', () => setCurtain(ui.curtain.value));
ui.roof.addEventListener('change', updateVisibility);

// ---------- Stil, leie og områder i panelet ----------

function updateLooks() {
  if (!ui.looks) return;
  ui.looks.replaceChildren();
  for (const [id, entry] of Object.entries(LOOKS)) {
    const button = element('button', { type: 'button', textContent: entry.name });
    button.setAttribute('aria-pressed', String(id === state.look));
    button.addEventListener('click', () => {
      state.look = id;
      rebuildTables();
      rebuildLook();
      updateLooks();
      save();
    });
    ui.looks.append(button);
  }
  ui.lookAbout.textContent = look().about;
}

for (const rental of RENTALS) {
  const input = document.getElementById(`rent-${rental.id}`);
  if (!input) continue;
  input.checked = rented(rental.id);
  input.addEventListener('change', () => {
    state.rent = input.checked ? state.rent | rental.bit : state.rent & ~rental.bit;
    rebuildTables();
    rebuildLook();
    save();
  });
}

// Områdene man kan hoppe til. Kameraet settes i øyehøyde, vendt mot området.
// yaw: 0 ser mot nord, pi/2 mot vest (loungen), pi mot sør (baren), -pi/2 mot øst (låvedøra).
const FOCUS = {
  tables: () => ({ x: 6.2, z: 0.4, yaw: Math.PI / 2 }),
  head: () => {
    const table = state.tables.find((t) => t.type === 'long3' || t.type === 'long4');
    return table ? { x: table.x, z: table.z + 4.4, yaw: 0 } : { x: -2, z: 1, yaw: 0 };
  },
  entrance: () => ({ x: 7.6, z: 0.3, yaw: -Math.PI / 2 }),
  bar: () => ({ x: 3.7, z: -0.6, yaw: Math.PI }),
  lounge: () => ({ x: -8.6, z: 0.2, yaw: Math.PI / 2 }),
};

function focusArea(id) {
  if (id === 'outside') { setView('outside'); return; }
  const spot = FOCUS[id]?.();
  if (!spot) return;
  Object.assign(walk, { x: spot.x, z: spot.z, yaw: spot.yaw, pitch: -0.05 });
  setView('walk');
}
for (const button of ui.focusButtons) button.addEventListener('click', () => focusArea(button.dataset.focus));

updateLooks();

ui.share.addEventListener('click', async () => {
  save();
  try {
    await navigator.clipboard.writeText(location.href);
    setStatus('Lenken er kopiert. Den inneholder hele oppsettet.');
  } catch {
    setStatus('Kopier adressen fra adressefeltet. Den inneholder hele oppsettet.');
  }
});

// ---------- Kamera og navigasjon ----------

let view = 'orbit';
// To kamerastillinger: én for rommet (uten yttervegger) og én for utsiden.
const cameras = {
  orbit: { target: new THREE.Vector3(-3, 0.6, 0), radius: 29, theta: 0.3, phi: 0.9 }, // Litt til venstre, siden panelet dekker venstre kant
  outside: { target: new THREE.Vector3(15, 0.3, 0), radius: 27, theta: 1.3, phi: 1.22 }, // Fra tunet mot låvedøra
};
let orbit = cameras.orbit;
const walk = { x: ROOM.length / 2 - 1.5, z: 0.1, yaw: Math.PI / 2, pitch: 0.02, ground: 0 }; // Innenfor låvedøra, vendt inn i rommet
const keys = new Set();

// Man kan gå fritt, også gjennom veggene og ut på tunet.
function clampWalk() {
  walk.x = clamp(walk.x, GROUND.minX, GROUND.maxX);
  walk.z = clamp(walk.z, GROUND.minZ, GROUND.maxZ);
}

// Ytterveggene vises utenfra og når man går. Tak og pynt skjules ovenfra,
// og rutenett og tekst vises bare i oversikten og ovenfra.
function updateVisibility() {
  const outside = view === 'walk' || view === 'outside';
  exteriorGroup.visible = outside;
  roofGroup.visible = ui.roof.checked && view !== 'top';
  guideGroup.visible = !outside;
  if (drapeGroup) drapeGroup.visible = view === 'walk';
  scene.background.set(outside ? 0xcfe3f2 : 0xe9e4d8);
  // Inne i rommet skal lyset komme fra lamper og vinduer, ikke fra en sol rett ovenfra.
  const inside = view === 'walk';
  skyLight.intensity = inside ? 0.45 : 1.0;
  sun.intensity = inside ? 0.25 : 0.9;
  renderer.toneMappingExposure = inside ? 1.15 : 1.0;
}

function setView(next) {
  view = next;
  for (const button of ui.viewButtons) button.setAttribute('aria-pressed', String(button.dataset.view === view));
  ui.help.textContent = HELP[view];
  camera.fov = view === 'walk' ? 68 : 55;
  camera.updateProjectionMatrix();
  if (view !== 'walk') orbit = view === 'outside' ? cameras.outside : cameras.orbit;
  if (view === 'top') {
    orbit.theta = 0;
    orbit.radius = Math.max(ROOM.width / 1.04, ROOM.length / (1.04 * camera.aspect)) * 1.45;
    orbit.target.set(-3, 0, 0);
  }
  updateVisibility();
}

function updateCamera() {
  if (view === 'walk') {
    walk.ground += (groundHeight(walk.x, walk.z) - walk.ground) * 0.2; // myk overgang på låvebrua
    camera.position.set(walk.x, EYE_HEIGHT + walk.ground, walk.z);
    camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
    return;
  }
  const phi = view === 'top' ? 0.001 : orbit.phi;
  const { target, radius, theta } = orbit;
  camera.position.set(
    target.x + radius * Math.sin(phi) * Math.sin(theta),
    target.y + radius * Math.cos(phi),
    target.z + radius * Math.sin(phi) * Math.cos(theta),
  );
  camera.up.set(0, 1, 0);
  camera.lookAt(target);
}

function pan(dx, dy) {
  const scale = orbit.radius * 0.0016;
  const { theta } = orbit;
  orbit.target.x = clamp(orbit.target.x + (-Math.cos(theta) * dx - Math.sin(theta) * dy) * scale, GROUND.minX, GROUND.maxX);
  orbit.target.z = clamp(orbit.target.z + (Math.sin(theta) * dx - Math.cos(theta) * dy) * scale, GROUND.minX, GROUND.maxX);
}

function zoom(factor) {
  orbit.radius = clamp(orbit.radius * factor, 2, 120);
}

// ---------- Pekerhåndtering ----------

const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const hitPoint = new THREE.Vector3();
const pointers = new Map();
let gesture = null;

function setRay(event) {
  const rect = canvas.getBoundingClientRect();
  pointerNdc.set(
    ((event.clientX - rect.left) / rect.width) * 2 - 1,
    -((event.clientY - rect.top) / rect.height) * 2 + 1,
  );
  raycaster.setFromCamera(pointerNdc, camera);
}

function pickTable(event) {
  setRay(event);
  const hit = raycaster.intersectObjects(tableMeshes, true)[0];
  if (!hit) return null;
  let object = hit.object;
  while (object && object.userData.index === undefined) object = object.parent;
  return object ? object.userData.index : null;
}

// Punktet på bakken under pekeren. Bakken har ulik høyde inne, på låvebrua og på tunet,
// så punktet finnes ved å prøve seg fram mot riktig høyde.
function floorPoint(event) {
  setRay(event);
  let height = 0;
  let point = null;
  for (let i = 0; i < 4; i++) {
    floorPlane.constant = -height;
    if (!raycaster.ray.intersectPlane(floorPlane, hitPoint)) break;
    point = hitPoint.clone();
    const next = groundHeight(point.x, point.z);
    if (Math.abs(next - height) < 0.01) break;
    height = next;
  }
  floorPlane.constant = 0;
  return point;
}

canvas.addEventListener('contextmenu', (event) => event.preventDefault());

canvas.addEventListener('pointerdown', (event) => {
  canvas.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    gesture = { mode: 'pinch', distance: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
    return;
  }

  const index = event.button === 0 && !event.shiftKey ? pickTable(event) : null;
  if (index !== null) {
    selected = index;
    updateSelection();
    const point = floorPoint(event);
    const table = state.tables[index];
    gesture = {
      mode: 'table',
      index,
      offsetX: point ? table.x - point.x : 0,
      offsetZ: point ? table.z - point.z : 0,
      moved: false,
    };
  } else {
    const wantsPan = event.button === 2 || event.shiftKey || view === 'top';
    gesture = { mode: wantsPan && view !== 'walk' ? 'pan' : 'look', moved: false };
  }
  canvas.classList.add('is-dragging');
});

canvas.addEventListener('pointermove', (event) => {
  const previous = pointers.get(event.pointerId);
  if (!previous || !gesture) return;
  const dx = event.clientX - previous.x;
  const dy = event.clientY - previous.y;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

  if (gesture.mode === 'pinch' && pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const distance = Math.hypot(a.x - b.x, a.y - b.y);
    const cx = (a.x + b.x) / 2;
    const cy = (a.y + b.y) / 2;
    if (view !== 'walk') {
      if (gesture.distance > 0 && distance > 0) zoom(gesture.distance / distance);
      pan(cx - gesture.cx, cy - gesture.cy);
    }
    Object.assign(gesture, { distance, cx, cy });
    return;
  }

  if (Math.abs(dx) + Math.abs(dy) > 0) gesture.moved = true;

  if (gesture.mode === 'table') {
    const point = floorPoint(event);
    if (!point) return;
    const table = state.tables[gesture.index];
    table.x = snap(point.x + gesture.offsetX);
    table.z = snap(point.z + gesture.offsetZ);
    clampToRoom(table);
    placeTable(gesture.index);
  } else if (gesture.mode === 'pan') {
    pan(dx, dy);
  } else if (view === 'walk') {
    walk.yaw -= dx * 0.004;
    walk.pitch = clamp(walk.pitch - dy * 0.004, -1.2, 1.2);
  } else {
    orbit.theta -= dx * 0.006;
    orbit.phi = clamp(orbit.phi - dy * 0.006, 0.15, 1.5);
  }
});

function endPointer(event) {
  if (!pointers.has(event.pointerId)) return;
  pointers.delete(event.pointerId);
  if (!gesture) return;
  if (gesture.mode === 'table') {
    if (gesture.moved) save();
  } else if (gesture.mode !== 'pinch' && !gesture.moved && event.type === 'pointerup') {
    selected = null;
    updateSelection();
  }
  if (pointers.size === 0) {
    gesture = null;
    canvas.classList.remove('is-dragging');
  } else if (gesture.mode === 'pinch') {
    gesture = { mode: view === 'top' ? 'pan' : 'look', moved: true };
  }
}
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);

canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  if (view === 'walk') {
    const step = -Math.sign(event.deltaY) * 0.5;
    walk.x += -Math.sin(walk.yaw) * step;
    walk.z += -Math.cos(walk.yaw) * step;
    clampWalk();
  } else {
    zoom(Math.exp(event.deltaY * 0.0012));
  }
}, { passive: false });

canvas.addEventListener('dblclick', (event) => {
  if (view !== 'walk') return;
  const point = floorPoint(event);
  if (!point) return;
  walk.x = point.x;
  walk.z = point.z;
  clampWalk();
});

window.addEventListener('keydown', (event) => {
  if (event.target instanceof HTMLInputElement) return;
  const key = event.key.toLowerCase();
  if (key === 'r') rotateSelected();
  else if (key === 'delete' || key === 'backspace') deleteSelected();
  else if (key === 'escape') { selected = null; updateSelection(); }
  else if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
    keys.add(key);
    if (key.startsWith('arrow')) event.preventDefault();
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());

function moveWalk(seconds) {
  if (view !== 'walk' || keys.size === 0) return;
  const forward = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
  const strafe = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
  const turn = (keys.has('arrowleft') ? 1 : 0) - (keys.has('arrowright') ? 1 : 0);
  walk.yaw += turn * 1.8 * seconds;
  const speed = 2.5 * seconds;
  walk.x += (-Math.sin(walk.yaw) * forward + Math.cos(walk.yaw) * strafe) * speed;
  walk.z += (-Math.cos(walk.yaw) * forward - Math.sin(walk.yaw) * strafe) * speed;
  clampWalk();
}

// ---------- Oppstart ----------

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / Math.max(1, height);
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

let last = performance.now();
function frame(now) {
  const seconds = Math.min(0.1, (now - last) / 1000);
  last = now;
  moveWalk(seconds);
  updateCamera();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

state.tables.forEach(clampToRoom);
ui.height.value = state.height;
buildRoom();
buildFixed();
buildGround();
rebuildTables();
rebuildLook();
resize();
setView('orbit');
updateCount();
loadAssets();
requestAnimationFrame(frame);

// Gjør tilstanden tilgjengelig for feilsøking i konsollen.
window.venue = { get state() { return state; }, get view() { return view; }, camera, walk, tables: tableMeshes };
