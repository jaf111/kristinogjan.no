// Elementene i panelet og hjelpetekstene for hver visning.

export const ui = {
  viewButtons: [...document.querySelectorAll('[data-view]')],
  addButtons: [...document.querySelectorAll('[data-add]')],
  presetButtons: [...document.querySelectorAll('[data-preset]')],
  rotate: document.querySelector('[data-action="rotate"]'),
  duplicate: document.querySelector('[data-action="duplicate"]'),
  remove: document.querySelector('[data-action="delete"]'),
  reset: document.querySelector('[data-action="reset"]'),
  seats: document.getElementById('seat-count'),
  share: document.querySelector('[data-action="share"]'),
  hint: document.getElementById('selection-hint'),
  count: document.getElementById('count'),
  status: document.getElementById('status'),
  help: document.getElementById('help'),
  height: document.getElementById('room-height'),
  curtain: document.getElementById('curtain-state'),
  roof: document.getElementById('show-roof'),
  added: document.getElementById('added'),
  addedTotal: document.getElementById('added-total'),
  looks: document.getElementById('looks'),
  lookAbout: document.getElementById('look-about'),
  focusButtons: [...document.querySelectorAll('[data-focus]')],
};

export const HELP = {
  orbit: 'Dra for å snu modellen. Rull for å zoome. Høyreklikk og dra, eller hold Shift, for å flytte utsnittet. Dra et bord for å flytte det.',
  top: 'Dra for å flytte utsnittet. Rull for å zoome. Dra et bord for å flytte det.',
  walk: 'Gå med piltastene eller W, A, S og D. Dra for å se deg rundt. Dobbeltklikk på et bord eller møbel for å velge det. Dra det for å flytte det, og roter det med venstre og høyre piltast. Du kan gå rett ut gjennom låvedøra.',
  outside: 'Dra for å snu modellen. Rull for å zoome. Høyreklikk og dra, eller hold Shift, for å flytte utsnittet. Dra en ting for å flytte den.',
  table: 'Ett bord på nært hold. Dra for å se bordet fra andre sider, og rull for å gå nærmere. Klikk på et annet bord for å se på det.',
};
