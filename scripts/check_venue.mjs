// Kontrollerer bordplanleggeren (site/venue) uten å tegne noe i 3D.
// Kjøres før publisering: node scripts/check_venue.mjs site/venue
//
// Sjekker at
//   1. hver modul er gyldig JavaScript,
//   2. alt en modul henter fra en annen finnes der, og at modulene ikke henter fra hverandre i ring,
//   3. hver stil i looks/ bare bruker pyntebiter og plasser som finnes, og at lista over
//      det som må skaffes er fylt ut riktig.

const BARE_IMPORTS = /^three(\/addons\/.+)?$/;

// Navnene en modul gir fra seg.
export function exportedNames(text) {
  const names = new Set();
  for (const match of text.matchAll(/^export\s+(?:async\s+function|function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)/gm)) names.add(match[1]);
  for (const match of text.matchAll(/^export\s*\{([^}]*)\}/gm)) {
    for (const part of match[1].split(',')) {
      const name = part.trim().split(/\s+as\s+/).pop();
      if (name) names.add(name);
    }
  }
  if (/^export\s+default\b/m.test(text)) names.add('default');
  return names;
}

// Det en modul henter: [{ from, names }]. «default» og «*» telles som navn.
export function importsOf(text) {
  const found = [];
  const pattern = /^import\s+(?:([\s\S]*?)\s+from\s+)?['"]([^'"]+)['"]/gm;
  for (const match of text.matchAll(pattern)) {
    const clause = (match[1] || '').trim();
    const names = [];
    const braces = clause.match(/\{([\s\S]*)\}/);
    if (braces) {
      for (const part of braces[1].split(',')) {
        const name = part.trim().split(/\s+as\s+/)[0];
        if (name) names.push(name);
      }
    }
    const rest = clause.replace(/\{[\s\S]*\}/, '').split(',').map((part) => part.trim()).filter(Boolean);
    for (const part of rest) names.push(part.startsWith('*') ? '*' : 'default');
    found.push({ from: match[2], names });
  }
  return found;
}

function resolve(file, specifier) {
  const parts = file.split('/').slice(0, -1);
  for (const part of specifier.split('/')) {
    if (part === '.' || part === '') continue;
    if (part === '..') parts.pop(); else parts.push(part);
  }
  return parts.join('/');
}

// files: { 'venue.js': tekst, 'looks/bare.js': tekst, ... }. Gir en liste med feil.
export function checkModules(files) {
  const problems = [];
  const graph = {};
  for (const [file, text] of Object.entries(files)) {
    graph[file] = [];
    for (const { from, names } of importsOf(text)) {
      if (!from.startsWith('.')) {
        if (!BARE_IMPORTS.test(from)) problems.push(`${file}: henter fra «${from}», som ikke er tillatt`);
        continue;
      }
      const target = resolve(file, from);
      if (!(target in files)) {
        problems.push(`${file}: henter fra «${from}», men fila finnes ikke`);
        continue;
      }
      graph[file].push(target);
      const available = exportedNames(files[target]);
      for (const name of names) {
        if (name !== '*' && !available.has(name)) problems.push(`${file}: henter «${name}» fra «${from}», men det finnes ikke der`);
      }
    }
  }
  // Moduler som henter fra hverandre i ring kan starte i feil rekkefølge.
  const state = {};
  const stack = [];
  const visit = (file) => {
    if (state[file] === 'done') return;
    if (state[file] === 'open') {
      problems.push(`Moduler henter fra hverandre i ring: ${[...stack.slice(stack.indexOf(file)), file].join(' → ')}`);
      return;
    }
    state[file] = 'open';
    stack.push(file);
    for (const next of graph[file]) visit(next);
    stack.pop();
    state[file] = 'done';
  };
  for (const file of Object.keys(files)) visit(file);
  return problems;
}

// Navnene på pyntebitene i decor.js, lest fra «export const NAVN = { ... };».
export function pieceNames(text, constant) {
  const start = text.indexOf(`export const ${constant} = {`);
  if (start < 0) return null;
  const end = text.indexOf('\n};', start);
  const block = text.slice(start, end < 0 ? undefined : end);
  return [...block.matchAll(/^  (?:async\s+)?([A-Za-z_$][\w$]*)\s*(?:\(|:)/gm)].map((match) => match[1]);
}

async function main() {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const os = await import('node:os');
  const { pathToFileURL } = await import('node:url');
  const { execFileSync } = await import('node:child_process');

  const root = path.resolve(process.argv[2] || 'site/venue');
  const files = {};
  const walk = (dir, prefix) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (entry.name !== 'assets') walk(path.join(dir, entry.name), `${prefix}${entry.name}/`);
      } else if (entry.name.endsWith('.js')) {
        files[prefix + entry.name] = fs.readFileSync(path.join(dir, entry.name), 'utf8');
      }
    }
  };
  walk(root, '');
  const problems = [];
  if (!('venue.js' in files)) problems.push('Fant ikke venue.js');

  // En kopi med "type": "module", så Node leser filene som moduler, slik nettleseren gjør.
  const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'venue-check-'));
  fs.writeFileSync(path.join(copy, 'package.json'), '{"type":"module"}');
  for (const [file, text] of Object.entries(files)) {
    const target = path.join(copy, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
    try {
      execFileSync(process.execPath, ['--check', target], { stdio: 'pipe' });
    } catch (error) {
      problems.push(`${file}: ugyldig JavaScript\n${String(error.stderr || error.message).trim()}`);
    }
  }

  problems.push(...checkModules(files));

  if (!problems.length) {
    try {
      const load = (file) => import(pathToFileURL(path.join(copy, file)).href);
      const [{ LOOKS }, { validateLooks }, { PLACES }, { AREAS }] = await Promise.all([
        load('looks/index.js'), load('looks/validate.js'), load('places.js'), load('config.js'),
      ]);
      const tablePieces = pieceNames(files['decor.js'] || '', 'TABLE_PIECES');
      const roomPieces = pieceNames(files['decor.js'] || '', 'ROOM_PIECES');
      if (!tablePieces || !roomPieces) {
        problems.push('decor.js: fant ikke TABLE_PIECES eller ROOM_PIECES');
      } else {
        problems.push(...validateLooks(LOOKS, {
          tablePieces, roomPieces, places: Object.keys(PLACES), areas: AREAS.map((area) => area.id),
        }));
        console.log(`Stiler: ${Object.keys(LOOKS).join(', ')}`);
      }
    } catch (error) {
      problems.push(`Kunne ikke lese stilene: ${error.message}`);
    }
  }
  fs.rmSync(copy, { recursive: true, force: true });

  if (problems.length) {
    for (const problem of problems) console.log(`::error::${problem.replace(/\n/g, '%0A')}`);
    process.exit(1);
  }
  console.log(`Bordplanleggeren er i orden: ${Object.keys(files).length} moduler kontrollert.`);
}

if (typeof process !== 'undefined' && process.argv && /check_venue\.mjs$/.test(process.argv[1] || '')) {
  main().catch((error) => {
    console.log(`::error::Kontrollen feilet: ${error.message}`);
    process.exit(1);
  });
}
