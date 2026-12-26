// Rabattkoden til hotellet. Koden skal være lett å finne for gjestene, men ikke
// stå i klartekst i HTML-en eller i språkfilene, slik at den ikke kan søkes opp.
// Den ligger derfor her, baklengs og base64-kodet, og vises først når gjesten
// trykker på «Vis rabattkode». Dette skjuler koden for søk; det er ingen hemmelighet.
//
// Slik lager du verdien i nettleserens konsoll: btoa([...'KODEN'].reverse().join(''))
const ENCODED = 'QjUxT01PUlA=';

const show = document.getElementById('vis-kode');
const box = document.getElementById('kode');
const text = document.getElementById('kode-tekst');
const hint = document.getElementById('kode-hint');
const copy = document.getElementById('kopier-kode');

if (ENCODED && show && box && text) {
  const code = [...atob(ENCODED)].reverse().join('');
  show.hidden = false;
  show.addEventListener('click', () => {
    text.textContent = code;
    box.hidden = false;
    if (hint) hint.hidden = false;
    show.hidden = true;
  });
  if (copy) {
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code);
        copy.classList.add('is-done');
      } catch (error) {
        // Uten tilgang til utklippstavlen kan gjesten markere koden selv.
        const range = document.createRange();
        range.selectNodeContents(text);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
      }
    });
  }
}
