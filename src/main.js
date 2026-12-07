// Einstieg: Moduswechsel, Tastatur, Vollbild und Startadresse.
import { tasteZuAktion, leseHash, zielIstEingabe } from './steuerung.js';
import { starteVorfuehren } from './vorfuehren.js';
import { starteUeben } from './ueben.js';

const startHash = leseHash(location.hash);
// Touch-Geräte (iPad): Ziffernfeld statt Systemtastatur, Wischen im Vorführmodus.
const touch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
document.documentElement.classList.toggle('touch', touch);
let aktiverModus = 'vorfuehren';
let uebung = null;

const vorfuehrung = starteVorfuehren(document.getElementById('vorfuehren'), {
  zufall: Math.random,
  touch,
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
  // Übungsmodus erst beim ersten Öffnen starten, damit der Fokus im sichtbaren Feld landet.
  if (modus === 'ueben' && !uebung) uebung = starteUeben(document.getElementById('ueben'), { zufall: Math.random, touch });
}

for (const knopf of document.querySelectorAll('[data-modus]')) {
  knopf.addEventListener('click', () => zeigeModus(knopf.dataset.modus));
}

function inEingabe(ziel) {
  return zielIstEingabe(ziel.tagName, Boolean(ziel.closest?.('form')));
}

document.addEventListener('keydown', (e) => {
  if (aktiverModus !== 'vorfuehren' || e.ctrlKey || e.altKey || e.metaKey) return;
  const aktion = tasteZuAktion(e.key, inEingabe(e.target));
  if (!aktion) return;
  e.preventDefault();
  if (aktion === 'weiter') vorfuehrung.weiter();
  else vorfuehrung.zurueck();
});

// Die Leertaste löst einen fokussierten Knopf erst beim Loslassen aus: auch das abfangen,
// sonst beendet z. B. ein zuvor angeklickter „Vollbild“-Knopf das Vollbild statt weiterzuschalten.
document.addEventListener('keyup', (e) => {
  if (aktiverModus === 'vorfuehren' && e.key === ' ' && !inEingabe(e.target)) e.preventDefault();
});

document.getElementById('neue-aufgabe').addEventListener('click', () => uebung?.neueAufgabe());

const vollbildKnopf = document.getElementById('vollbild');
vollbildKnopf.addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
});
document.addEventListener('fullscreenchange', () => {
  vollbildKnopf.querySelector('span').textContent = document.fullscreenElement ? 'Vollbild beenden' : 'Vollbild';
});

zeigeModus(startHash?.modus ?? 'vorfuehren');
