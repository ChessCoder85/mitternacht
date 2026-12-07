// Einstieg: Moduswechsel, Tastatur, Vollbild und Startadresse.
import { tasteZuAktion, leseHash } from './steuerung.js';
import { starteVorfuehren } from './vorfuehren.js';

const startHash = leseHash(location.hash);
let aktiverModus = 'vorfuehren';

const vorfuehrung = starteVorfuehren(document.getElementById('vorfuehren'), {
  zufall: Math.random,
  start: startHash?.modus === 'vorfuehren' ? startHash : undefined,
});

function zeigeModus(modus) {
  aktiverModus = modus;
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

document.addEventListener('keydown', (e) => {
  if (aktiverModus !== 'vorfuehren' || e.ctrlKey || e.altKey || e.metaKey) return;
  // Leertaste auf einem Knopf löst schon dessen Klick aus – nicht doppelt weiterschalten.
  const inEingabe = e.target.matches('input, textarea, select') || (e.key === ' ' && e.target.matches('button'));
  const aktion = tasteZuAktion(e.key, inEingabe);
  if (!aktion) return;
  e.preventDefault();
  if (aktion === 'weiter') vorfuehrung.weiter();
  else vorfuehrung.zurueck();
});

const vollbildKnopf = document.getElementById('vollbild');
vollbildKnopf.addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
});
document.addEventListener('fullscreenchange', () => {
  vollbildKnopf.querySelector('span').textContent = document.fullscreenElement ? 'Vollbild beenden' : 'Vollbild';
});

zeigeModus(startHash?.modus ?? 'vorfuehren');
