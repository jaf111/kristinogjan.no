// Oppsettet (bord, stil, leie og takhøyde) og lagringen av det i nettleseren og i lenken.
import { STORAGE_KEY, HASH_PREFIX, DEFAULT_HEIGHT, TYPES, TYPE_BY_CODE, PRESETS, RENT_MASK, EXTRAS, clamp, round2 } from './config.js';
import { LOOKS } from './looks/index.js';

export function presetState(name) {
  return {
    height: DEFAULT_HEIGHT,
    tables: PRESETS[name].map(([type, x, z, seats]) => ({ type, x, z, rot: 0, seats })),
    look: 'bare',
    rent: 0,
    extra: EXTRAS.map(() => 0),
    props: {},
  };
}

export function encode(state) {
  const compact = {
    h: state.height,
    k: state.look,
    r: state.rent,
    e: state.extra,
    p: state.props,
    t: state.tables.map((t) => [TYPES[t.type].code, round2(t.x), round2(t.z), Math.round(t.rot), t.seats]),
  };
  return btoa(JSON.stringify(compact)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decode(text) {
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
      rent: Number.isInteger(c.r) ? c.r & RENT_MASK : 0,
      extra: EXTRAS.map((extra, i) => clamp(Math.round(Number(Array.isArray(c.e) ? c.e[i] : 0) || 0), 0, extra.max)),
      props: propsFrom(c.p),
    };
  } catch {
    return null;
  }
}

// Møbler som er flyttet: navn og [x, z, rotasjon]. Alt annet i lenken forkastes.
function propsFrom(saved) {
  const props = {};
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return props;
  for (const [id, value] of Object.entries(saved).slice(0, 80)) {
    if (!/^[a-z0-9-]{1,24}$/.test(id) || !Array.isArray(value)) continue;
    const [x, z, rot] = value.map(Number);
    if (![x, z, rot].every(Number.isFinite)) continue;
    props[id] = [clamp(x, -60, 60), clamp(z, -60, 60), ((Math.round(rot) % 360) + 360) % 360];
  }
  return props;
}

export function seatsFor(type, wanted) {
  const spec = TYPES[type];
  if (!Number.isFinite(wanted)) return spec.seats;
  return clamp(Math.round(wanted), 1, spec.maxSeats);
}

export function loadState() {
  const fromHash = location.hash.startsWith(HASH_PREFIX) ? decode(location.hash.slice(HASH_PREFIX.length)) : null;
  if (fromHash) return fromHash;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const fromStorage = stored ? decode(stored) : null;
    if (fromStorage) return fromStorage;
  } catch { /* lagring kan være slått av */ }
  return presetState(85);
}

export function save() {
  const text = encode(state);
  try { localStorage.setItem(STORAGE_KEY, text); } catch { /* ignorer */ }
  history.replaceState(null, '', HASH_PREFIX + text);
  for (const run of afterSave) run();
}

// Det som skal skje hver gang oppsettet er lagret. Panelet legger til tellingen sin her.
export const afterSave = [];

// Andre moduler leser state og selected direkte, men endrer dem gjennom setState og select.
export let state = loadState();
export let selected = null; // indeks i state.tables
export function setState(next) { state = next; }
export function select(index) { selected = index; }
