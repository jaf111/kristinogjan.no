// Panelet: telling, valgt bord, knapper, stil, leie og områder.
import { element, updateAdded } from './added.js';
import { walk, updateVisibility, setView } from './camera.js';
import { ROOM, TYPES, RENTALS, EXTRAS, clamp, snap } from './config.js';
import { look, rented, rebuildLook } from './decor.js';
import { setCurtain } from './fixed.js';
import { buildRoom } from './room.js';
import { selectedProp, rotateProp, resetProp } from './props.js';
import { presetState, seatsFor, save, afterSave, state, selected, setState, select } from './store.js';
import { rebuildTables, placeTable, clampToRoom, updateSelection } from './tables.js';
import { ui } from './ui.js';
import { LOOKS } from './looks/index.js';

export function updateCount() {
  const seats = state.tables.reduce((sum, t) => sum + t.seats, 0);
  const others = state.tables.filter((t) => TYPES[t.type].outdoor).length;
  const tables = state.tables.length - others;
  ui.count.textContent = `${tables} bord, ${seats} plasser` + (others ? `, ${others} andre ting` : '');
  updateAdded();
}
// Tellingen oppdateres hver gang oppsettet lagres.
afterSave.push(updateCount);

export function setStatus(text) {
  ui.status.textContent = text;
  clearTimeout(setStatus.timer);
  setStatus.timer = setTimeout(() => { ui.status.textContent = ''; }, 4000);
}

export function addTable(type) {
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
  select(state.tables.length - 1);
  rebuildTables();
  save();
}

export function rotateSelected(step = 15) {
  if (typeof step !== 'number') step = 15; // knappen sender klikket hit
  if (selected === null) {
    const prop = selectedProp();
    if (prop) { rotateProp(prop, step); updateSelection(); save(); }
    return;
  }
  const table = state.tables[selected];
  table.rot = (((table.rot + step) % 360) + 360) % 360;
  placeTable(selected);
  save();
}

export function duplicateSelected() {
  if (selected === null) return;
  const source = state.tables[selected];
  const copy = { ...source, x: source.x + 1.5, z: source.z + 1.5 };
  clampToRoom(copy);
  state.tables.push(copy);
  select(state.tables.length - 1);
  rebuildTables();
  save();
}

export function deleteSelected() {
  if (selected === null) return;
  state.tables.splice(selected, 1);
  select(null);
  rebuildTables();
  save();
}

export function setSeats(wanted) {
  if (selected === null || !Number.isFinite(wanted)) return;
  const table = state.tables[selected];
  table.seats = seatsFor(table.type, wanted);
  rebuildTables();
  save();
}

export function applyPreset(name) {
  const others = state.tables.filter((t) => TYPES[t.type].outdoor);
  if (state.tables.length > others.length && !window.confirm(`Vil du bytte ut bordene med oppsettet for ${name} gjester?`)) return;
  // Ting som ikke er bord (ståbord, lykter og lignende) blir stående.
  setState({ ...state, tables: [...presetState(name).tables, ...others] });
  select(null);
  rebuildTables();
  save();
}

for (const button of ui.viewButtons) button.addEventListener('click', () => setView(button.dataset.view));
for (const button of ui.addButtons) button.addEventListener('click', () => addTable(button.dataset.add));
for (const button of ui.presetButtons) button.addEventListener('click', () => applyPreset(button.dataset.preset));
ui.rotate.addEventListener('click', rotateSelected);
ui.duplicate.addEventListener('click', duplicateSelected);
ui.remove.addEventListener('click', deleteSelected);
ui.reset?.addEventListener('click', () => {
  const prop = selectedProp();
  if (!prop) return;
  resetProp(prop);
  updateSelection();
  save();
});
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

export function updateLooks() {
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

EXTRAS.forEach((extra, i) => {
  const input = document.getElementById(`extra-${extra.id}`);
  if (!input) return;
  input.max = String(extra.max);
  input.value = String(state.extra[i]);
  input.addEventListener('change', () => {
    state.extra[i] = clamp(Math.round(Number(input.value) || 0), 0, extra.max);
    input.value = String(state.extra[i]);
    save();
  });
});

// Områdene man kan hoppe til. Kameraet settes i øyehøyde, vendt mot området.
// yaw: 0 ser mot nord, pi/2 mot vest (loungen), pi mot sør (baren), -pi/2 mot øst (låvedøra).
export const FOCUS = {
  tables: () => ({ x: 4.15, z: -1.35, yaw: Math.PI / 2 }),
  head: () => {
    const table = state.tables.find((t) => t.type === 'long3' || t.type === 'long4');
    return table ? { x: table.x, z: table.z + 4.4, yaw: 0 } : { x: -2, z: 1, yaw: 0 };
  },
  entrance: () => ({ x: 7.6, z: 0.3, yaw: -Math.PI / 2 }),
  bar: () => ({ x: 4.15, z: -1.35, yaw: Math.PI }),
  lounge: () => ({ x: -9.0, z: 1.4, yaw: Math.PI / 2 }),
};

export function focusArea(id) {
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
