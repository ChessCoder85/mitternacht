// Einstieg: Moduswechsel über die Reiter.

function zeigeModus(modus) {
  for (const knopf of document.querySelectorAll('[data-modus]')) {
    knopf.setAttribute('aria-pressed', String(knopf.dataset.modus === modus));
  }
  document.getElementById('vorfuehren').hidden = modus !== 'vorfuehren';
  document.getElementById('ueben').hidden = modus !== 'ueben';
  document.getElementById('vollbild').hidden = modus !== 'vorfuehren';
  document.getElementById('neue-aufgabe').hidden = modus !== 'ueben';
}

for (const knopf of document.querySelectorAll('[data-modus]')) {
  knopf.addEventListener('click', () => zeigeModus(knopf.dataset.modus));
}
zeigeModus('vorfuehren');
