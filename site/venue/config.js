// Faste mål og valg: rommet, bordtypene, gårdens eksempeloppsett og områdene i panelet.
export const STORAGE_KEY = 'venue-layout-v2';
export const HASH_PREFIX = '#l2=';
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
  // Ting til utsiden. De har ingen sitteplasser i tellingen, og kan også stå inne.
  standing: { code: 3, label: 'Ståbord', seats: 0, maxSeats: 0, outdoor: true, ring: [0.7, 0.7] },
  bench: { code: 4, label: 'Benk', seats: 0, maxSeats: 0, outdoor: true, ring: [1.15, 0.55] },
  arch: { code: 5, label: 'Blomsterbue', seats: 0, maxSeats: 0, outdoor: true, ring: [1.3, 0.6] },
  lantern: { code: 6, label: 'Lykt', seats: 0, maxSeats: 0, outdoor: true, ring: [0.4, 0.4] },
  planter: { code: 7, label: 'Blomsterkrukke', seats: 0, maxSeats: 0, outdoor: true, ring: [0.55, 0.55] },
  sign: { code: 8, label: 'Velkomstskilt', seats: 0, maxSeats: 0, outdoor: true, ring: [0.65, 0.65] },
  firepit: { code: 9, label: 'Bålpanne', seats: 0, maxSeats: 0, outdoor: true, ring: [0.75, 0.75] },
};
export const TYPE_BY_CODE = ['round', 'long3', 'long4', 'standing', 'bench', 'arch', 'lantern', 'planter', 'sign', 'firepit'];

// Området man kan gå og plassere ting på. Låven ligger midt i, med tunet mot øst.
export const GROUND = { minX: -28, maxX: 46, minZ: -22, maxZ: 22 };
export const SHELL = 0.12; // Tykkelsen på ytterveggen
export const YARD_LEVEL = -1.6; // Tunet ligger lavere enn låvegulvet. Anslag fra bildene.
export const RAMP = { end: 28, z0: -2.6, z1: 2.8 }; // Låvebrua fra døra og ned til tunet

export const PRESETS = {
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

// Områdene panelet deler lokalet i.
export const AREAS = [
  { id: 'tables', name: 'Bordene' },
  { id: 'head', name: 'Hovedbordet' },
  { id: 'entrance', name: 'Inngangen' },
  { id: 'bar', name: 'Baren' },
  { id: 'lounge', name: 'Loungen' },
  { id: 'outside', name: 'Utsiden' },
];
// Det gården leier ut. Prisene må dere få fra gården.
export const RENTALS = [
  { id: 'covers', bit: 1, area: 'tables', name: 'Hvite stoltrekk', perSeat: true },
  { id: 'carpet', bit: 2, area: 'entrance', name: 'Rød løper', qty: 1 },
];

export function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }
export function round2(v) { return Math.round(v * 100) / 100; }
export function snap(v) { return Math.round(v / SNAP) * SNAP; }
