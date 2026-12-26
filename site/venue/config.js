// Faste mål og valg: rommet, bordtypene, gårdens eksempeloppsett og områdene i panelet.
export const STORAGE_KEY = 'venue-layout-v3'; // v3: bordene ble lagt om, så eldre lagrede oppsett brukes ikke
export const HASH_PREFIX = '#l3=';
export const EYE_HEIGHT = 1.65;
export const SNAP = 0.1;

// Fra oversiktskartet: låven er 30 m lang (x) og 10 m bred (z).
// Vest (x = -15) er salongen, øst (x = +15) er inngangen, sør (z = +5) er scene og bar.
export const ROOM = { length: 30, width: 10 };
export const EAVE = 2.8; // Vegghøyde opp til takfoten. Anslag fra bildene.
export const DEFAULT_HEIGHT = 6.5; // Høyde til mønet. Anslag fra bildene.
export const CURTAIN_X = 7; // Gardinen kan trekkes for ca. 8 m inn fra låvedøra.
export const TILE = 2; // Én teksturflis dekker 2 x 2 meter.

// Bordtyper. Mål i meter, fra gårdens eksempeloppsett.
export const TYPES = {
  round: { code: 0, label: 'Rundt bord', seats: 8, maxSeats: 10, radius: 0.8 },
  long3: { code: 1, label: 'Langbord 5,4 m', seats: 8, maxSeats: 18, width: 5.4, depth: 0.6 },
  long4: { code: 2, label: 'Langbord 7,2 m', seats: 10, maxSeats: 24, width: 7.2, depth: 0.6 },
  // Én plate på 180 cm, bare bordet: ingen stoler, dekketøy eller pynt. For eksempel til kake eller gaver.
  long1: { code: 10, label: 'Langbord 1,8 m', seats: 0, maxSeats: 0, width: 1.8, depth: 0.6, plain: true },
  // Ting til utsiden. De har ingen sitteplasser i tellingen, og kan også stå inne.
  standing: { code: 3, label: 'Ståbord', seats: 0, maxSeats: 0, outdoor: true, ring: [0.7, 0.7] },
  bench: { code: 4, label: 'Benk', seats: 0, maxSeats: 0, outdoor: true, ring: [1.15, 0.55] },
  arch: { code: 5, label: 'Blomsterbue', seats: 0, maxSeats: 0, outdoor: true, ring: [1.3, 0.6] },
  lantern: { code: 6, label: 'Lykt', seats: 0, maxSeats: 0, outdoor: true, ring: [0.4, 0.4] },
  planter: { code: 7, label: 'Blomsterkrukke', seats: 0, maxSeats: 0, outdoor: true, ring: [0.55, 0.55] },
  sign: { code: 8, label: 'Velkomstskilt', seats: 0, maxSeats: 0, outdoor: true, ring: [0.65, 0.65] },
  firepit: { code: 9, label: 'Bålpanne', seats: 0, maxSeats: 0, outdoor: true, ring: [0.75, 0.75] },
};
export const TYPE_BY_CODE = ['round', 'long3', 'long4', 'standing', 'bench', 'arch', 'lantern', 'planter', 'sign', 'firepit', 'long1'];

// Området man kan gå og plassere ting på. Låven ligger midt i, med tunet mot øst.
export const GROUND = { minX: -28, maxX: 46, minZ: -22, maxZ: 22 };
export const SHELL = 0.12; // Tykkelsen på ytterveggen
export const YARD_LEVEL = -1.6; // Tunet ligger lavere enn låvegulvet. Anslag fra bildene.
export const RAMP = { end: 28, z0: -2.6, z1: 2.8 }; // Låvebrua fra døra og ned til tunet

// Plassene bordene kan stå på uten å komme borti scenen, baren, avsatsen, stolene langs veggen,
// loungen eller gardinen. Et rundt bord med stoler trenger 1,35 m fra midten.
const WEST = [[-10.4, -2.7], [-7.6, -2.7], [-10.4, 0.05], [-7.6, 0.05], [-10.4, 2.8], [-7.6, 2.8]];
const MIDDLE = [[-3.7, 0.25], [-0.9, 0.25]]; // foran scenen er det bare plass til én rekke
const EAST = [[2.8, -2.75], [5.5, -2.75], [2.8, 0], [5.5, 0]];
const ENTRY = [[8.25, 0.9], [11.0, 0.9], [11.0, -1.9]]; // innenfor låvedøra, bare når det trengs
const rounds = (spots, seats) => spots.map(([x, z], i) => ['round', x, z, Array.isArray(seats) ? seats[i] : seats]);

export const PRESETS = {
  // Bygger på gårdens eksempeloppsett: langbordet ved nordveggen, runde bord i rekker.
  // Bordene er flyttet så de går klar av det som står fast i lokalet.
  70: [
    ['long3', -2.3, -2.55, 8],
    ...rounds([WEST[1], WEST[3], ...MIDDLE, ...EAST], 8),
  ],
  // Vårt eget utgangspunkt: 85 gjester.
  85: [
    ['long3', -2.3, -2.55, 8],
    ...rounds([...WEST.slice(0, 4), ...MIDDLE, ...EAST], [7, 8, 7, 8, 8, 8, 8, 8, 8, 7]),
  ],
  100: [
    ['long4', -2.3, -2.55, 10],
    ...rounds([...WEST.slice(0, 5), ...MIDDLE, ...EAST], 8),
  ],
  150: [
    ['long4', -2.3, -2.55, 10],
    ...rounds([...WEST, ...MIDDLE, ...EAST, ...ENTRY], [9, 9, 9, 9, 9, 9, 10, 10, 10, 10, 10, 9, 9, 9, 9]),
  ],
};

// Områdene panelet deler lokalet i.
export const AREAS = [
  { id: 'tables', name: 'Bordene' },
  { id: 'head', name: 'Hovedbordet' },
  { id: 'entrance', name: 'Inngangen' },
  { id: 'bar', name: 'Baren' },
  { id: 'lounge', name: 'Loungen' },
  { id: 'outside', name: 'Utsiden' },
  { id: 'venue', name: 'Annet fra gården' },
];
// Det gården leier ut, med prisene fra gårdens prisliste for ekstrautstyr (desember 2026).
export const RENTALS = [
  { id: 'covers', bit: 1, area: 'tables', name: 'Hvite stoltrekk', perSeat: true, price: 25, unit: 'stk.' },
  { id: 'setting', bit: 4, area: 'tables', name: 'Dekking av bord', perSeat: true, price: 100, unit: 'kuverter' },
  { id: 'carpet', bit: 2, area: 'entrance', name: 'Rød løper, 10 m', qty: 1, price: 1000, unit: 'stk.' },
  { id: 'candy', bit: 8, area: 'venue', name: 'Rosa sukkerspinnmaskin', qty: 1, price: 500, unit: 'dag' },
];
export const RENT_MASK = RENTALS.reduce((mask, rental) => mask | rental.bit, 0);
// Ekstra fra gården som bestilles i antall. Rekkefølgen lagres i lenken, så nye legges til sist.
export const EXTRAS = [
  { id: 'cloths', name: 'Ekstra duker', price: 200, unit: 'stk.', max: 40 },
  { id: 'days', name: 'Ekstra dag for pynting', price: 5000, unit: 'dager', max: 5 },
  { id: 'hours', name: 'Ekstra timer', price: 500, unit: 'timer', max: 24 },
];
export const CARPET_LENGTH = 10; // Den røde løperen leies i 10 meter.
// Benken langs nordveggen, lest av fra gårdens video og bilder: én lang, lav sittebenk i to deler,
// med to høye stoler imellom. Der skråstiverne står, går benken litt ut i rommet rundt foten og
// fortsetter så langs veggen. Den østre delen slutter rundt den siste skråstiveren, innenfor låvedøra.
// Lengde, dybde, høyde og hvor langt den går ut ved skråstiverne er anslag fra bildene.
export const LEDGES = [
  { x0: -5.6, x1: -3.4, depth: 0.65, height: 0.45 },
  { x0: -0.5, x1: 11.7, depth: 0.55, height: 0.42 },
];
export const LEDGE_BUMP = { half: 0.5, extra: 0.3 }; // utbygget rundt hver skråstiver: 1 m bredt, 30 cm lenger ut


export function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }
export function round2(v) { return Math.round(v * 100) / 100; }
export function snap(v) { return Math.round(v / SNAP) * SNAP; }
