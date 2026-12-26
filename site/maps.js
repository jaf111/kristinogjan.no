// Kartlenker. Alle lenkene i index.html peker til Google Maps og åpnes i ny fane.
// På Android åpner den lenken kartappen direkte. På iPhone og iPad bytter vi til
// Apple Kart, som er kartappen som følger med der. Uten JavaScript virker
// Google-lenkene som de står.
const PREFIX = 'https://www.google.com/maps/search/';

function isApple() {
  const ua = navigator.userAgent;
  // Nyere iPad-er oppgir seg som Mac, men har berøringsskjerm.
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

if (isApple()) {
  for (const link of document.querySelectorAll('a[href^="' + PREFIX + '"]')) {
    const query = new URL(link.getAttribute('href')).searchParams.get('query');
    if (query) link.setAttribute('href', 'https://maps.apple.com/?q=' + encodeURIComponent(query));
  }
}
