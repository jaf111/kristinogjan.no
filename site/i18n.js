// Språkvalg for forsiden. Teksten i index.html er norsk og er kilden; den samme teksten
// ligger i i18n/no-NB.json, og oversettelsene i i18n/pl-PL.json og i18n/en-GB.json.
// Elementer merket med data-i18n="nøkkel" får teksten sin byttet ut, og
// data-i18n-aria-label="nøkkel" bytter aria-label.
const FILES = { no: 'no-NB', pl: 'pl-PL', en: 'en-GB' };
const HTML_LANG = { no: 'nb', pl: 'pl', en: 'en' };
const STORAGE_KEY = 'site-lang';
const VERSION = '1'; // Økes når språkfilene endres, så nettleseren henter dem på nytt.

const known = (lang) => Object.hasOwn(FILES, lang);

// Rekkefølge: ?lang= i adressen, tidligere valg, så språket i nettleseren. Ellers norsk.
function preferred() {
  const fromUrl = new URLSearchParams(location.search).get('lang');
  if (known(fromUrl)) return fromUrl;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (known(saved)) return saved;
  } catch { /* lagring kan være slått av */ }
  for (const tag of navigator.languages || [navigator.language || '']) {
    const short = tag.slice(0, 2).toLowerCase();
    if (['nb', 'nn', 'no'].includes(short)) return 'no';
    if (known(short)) return short;
  }
  return 'no';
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
    try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* ignorer */ }
    // Et valg med knappen skal gjelde også når adressen har ?lang= fra en delt lenke.
    if (location.search.includes('lang=')) history.replaceState(null, '', location.pathname + location.hash);
    if (lang !== current) apply(lang);
  });
}

if (picker) picker.hidden = false;
mark(current);
const start = preferred();
if (start !== 'no') apply(start);
