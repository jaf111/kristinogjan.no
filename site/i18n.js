// Språkvalg for forsiden. Teksten i index.html er norsk og er kilden; den samme teksten
// ligger i i18n/no-NB.json, og oversettelsene i i18n/pl-PL.json og i18n/en-GB.json.
// Elementer merket med data-i18n="nøkkel" får teksten sin byttet ut, og
// data-i18n-aria-label="nøkkel" bytter aria-label.
const FILES = { no: 'no-NB', pl: 'pl-PL', en: 'en-GB' };
const HTML_LANG = { no: 'nb', pl: 'pl', en: 'en' };
const VERSION = '6'; // Økes når språkfilene endres, så nettleseren henter dem på nytt.

const known = (lang) => Object.hasOwn(FILES, lang);

// Norsk er standard. Polsk og engelsk velges med ?lang=pl eller ?lang=en i adressen,
// slik at en lenke alltid viser det samme språket for alle som åpner den.
// Hele ord (polish, polski, english) godtas også, i tilfelle noen skriver lenken for hånd.
const ALIASES = { polish: 'pl', polski: 'pl', english: 'en', norsk: 'no', nb: 'no' };
function preferred() {
  const asked = (new URLSearchParams(location.search).get('lang') || '').toLowerCase();
  const lang = ALIASES[asked] || asked;
  return known(lang) ? lang : 'no';
}

// Skriver valget inn i adressen: ?lang=pl eller ?lang=en, og ingenting for norsk.
function writeAddress(lang) {
  const url = new URL(location.href);
  if (lang === 'no') url.searchParams.delete('lang');
  else url.searchParams.set('lang', lang);
  history.replaceState(null, '', url);
}

const picker = document.querySelector('.lang');
const buttons = picker ? [...picker.querySelectorAll('[data-lang]')] : [];
let current = 'no';

function mark(lang) {
  for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
}

async function apply(lang) {
  let strings;
  try {
    const response = await fetch(`i18n/${FILES[lang]}.json?v=${VERSION}`);
    if (!response.ok) return;
    strings = await response.json();
  } catch {
    return; // Uten språkfil blir siden stående som den er.
  }
  for (const node of document.querySelectorAll('[data-i18n]')) {
    const text = strings[node.dataset.i18n];
    if (typeof text === 'string') node.textContent = text;
  }
  for (const node of document.querySelectorAll('[data-i18n-aria-label]')) {
    const text = strings[node.dataset.i18nAriaLabel];
    if (typeof text === 'string') node.setAttribute('aria-label', text);
  }
  if (typeof strings['meta.title'] === 'string') document.title = strings['meta.title'];
  const description = document.querySelector('meta[name="description"]');
  if (description && typeof strings['meta.description'] === 'string') description.content = strings['meta.description'];
  document.documentElement.lang = HTML_LANG[lang];
  current = lang;
  mark(lang);
}

for (const button of buttons) {
  button.addEventListener('click', () => {
    const lang = button.dataset.lang;
    writeAddress(lang);
    if (lang !== current) apply(lang);
  });
}

if (picker) picker.hidden = false;
mark(current);
const start = preferred();
if (start !== 'no') apply(start);
