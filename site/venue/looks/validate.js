// Sjekker at stilene henger sammen: at pyntebitene og plassene de bruker finnes,
// og at lista over det som må skaffes er fylt ut. Gir en liste med feil (tom når alt er i orden).
// Brukes av siden ved oppstart og av kontrollen som kjøres før publisering.
export function validateLooks(looks, { tablePieces, roomPieces, places, areas }) {
  const problems = [];
  if (!looks.bare) problems.push('Stilen «bare» mangler.');
  for (const [id, entry] of Object.entries(looks)) {
    const bad = (text) => problems.push(`Stilen «${id}»: ${text}`);
    if (!/^[a-z0-9]+$/.test(id)) bad('navnet som lagres i lenken kan bare ha små bokstaver og tall');
    for (const key of ['name', 'about']) {
      if (typeof entry[key] !== 'string' || !entry[key]) bad(`mangler ${key}`);
    }

    const table = entry.table;
    if (!table || !Array.isArray(table.pieces)) {
      bad('mangler table.pieces');
    } else {
      if (table.napkin !== null && !/^#[0-9a-f]{6}$/i.test(String(table.napkin))) bad('table.napkin må være null eller en farge som #7d9479');
      for (const item of table.pieces) {
        const { piece, on = 'all' } = typeof item === 'string' ? { piece: item } : item;
        if (!tablePieces.includes(piece)) bad(`ukjent pyntebit på bordene: ${piece}`);
        if (!['all', 'round', 'long'].includes(on)) bad(`ukjent verdi for on: ${on}`);
      }
    }

    if (!Array.isArray(entry.room)) {
      bad('mangler room');
    } else {
      for (const { piece, at } of entry.room) {
        if (!roomPieces.includes(piece)) bad(`ukjent pyntebit i lokalet: ${piece}`);
        if (!places.includes(at)) bad(`ukjent plass: ${at}`);
      }
    }

    if (!Array.isArray(entry.added)) {
      bad('mangler added');
      continue;
    }
    for (const item of entry.added) {
      const label = typeof item.name === 'string' && item.name ? item.name : '(uten navn)';
      const wrong = (text) => bad(`«${label}» ${text}`);
      if (label === '(uten navn)') wrong('mangler name');
      if (!areas.includes(item.area)) wrong(`har ukjent område: ${item.area}`);
      if (typeof item.product !== 'string' || !item.product) wrong('mangler product');
      const counts = [
        Number.isFinite(item.qty),
        item.perSeat === true,
        Array.isArray(item.perTable) && item.perTable.length === 3 && item.perTable.every(Number.isFinite),
      ].filter(Boolean).length;
      if (counts !== 1) wrong('må ha nøyaktig én av qty, perSeat og perTable (tre tall)');
      if (item.price !== null && !(Number.isFinite(item.price) && item.price >= 0)) wrong('må ha price som tall eller null');
      if (!(Number.isInteger(item.pack) && item.pack > 0)) wrong('må ha pack som et helt tall over 0');
      if (item.url !== null && !(typeof item.url === 'string' && item.url.startsWith('https://'))) wrong('må ha url som starter med https:// eller null');
      if (item.search !== null && (typeof item.search !== 'string' || !item.search)) wrong('må ha search som tekst eller null');
    }
  }
  return problems;
}
