// Lista «Dette er lagt til»: hva stilen og leien legger til, hvor mye, pris og lenker.
import { AREAS, RENTALS, EXTRAS } from './config.js';
import { look, rented } from './decor.js';
import { state } from './store.js';
import { ui } from './ui.js';

export const kroner = (amount) => `${Math.round(amount).toLocaleString('nb-NO')} kr`;
export const searchUrl = (term) => `https://www.prisjakt.no/search?search=${encodeURIComponent(term)}`;

export function element(tag, properties = {}, children = []) {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
}

export function outLink(href, text) {
  return element('a', { href, target: '_blank', rel: 'noopener noreferrer', textContent: text });
}

// Hvor mange som trengs av en ting, ut fra bordene og plassene i oppsettet.
export function quantityOf(item) {
  if (Number.isFinite(item.qty)) return item.qty;
  const kinds = ['round', 'long3', 'long4'];
  let total = 0;
  for (const table of state.tables) {
    // Et langbord på 1,8 m er én av de tre platene i et langbord på 5,4 m.
    const single = table.type === 'long1';
    const k = single ? 1 : kinds.indexOf(table.type);
    if (k < 0) continue;
    if (item.perSeat) total += table.seats;
    else total += single ? Math.ceil(item.perTable[k] / 3) : item.perTable[k];
  }
  return total;
}

// Lista over det stilen legger til, delt på område, med lenker og omtrentlig pris.
export function updateAdded() {
  if (!ui.added) return;
  ui.added.replaceChildren();
  let total = 0;
  let unknown = 0;
  const rentals = RENTALS.filter((rental) => rented(rental.id));
  for (const area of AREAS) {
    const bought = look().added.filter((item) => item.area === area.id);
    const hired = rentals.filter((rental) => rental.area === area.id);
    // Det som bestilles i antall fra gården, står under «Annet fra gården»
    const extras = area.id === 'venue' ? EXTRAS.map((extra, i) => ({ ...extra, qty: state.extra[i] })).filter((extra) => extra.qty > 0) : [];
    if (!bought.length && !hired.length && !extras.length) continue;
    const list = element('ul', { className: 'shopping' });
    for (const rental of [...hired, ...extras]) {
      const need = quantityOf(rental);
      total += need * rental.price;
      list.append(element('li', {}, [
        element('strong', { textContent: `${rental.name}: ${need} ${rental.unit}` }),
        element('span', { textContent: `Leies av gården. ${need} × ${kroner(rental.price)} = ${kroner(need * rental.price)}` }),
      ]));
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
