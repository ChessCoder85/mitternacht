// Ziffernfeld für Touch-Geräte: Tastenlogik (rein) und HTML. Die iPad-Tastatur bleibt dabei zu.
import { html } from './format.js';

const ZIFFERNFELD_MAX_LAENGE = 10;

export const ZIFFERNFELD_TASTEN = [
  ...['7', '8', '9'].map((z) => ({ taste: z, text: z, label: z })),
  { taste: '⌫', text: '⌫', label: 'Löschen' },
  ...['4', '5', '6'].map((z) => ({ taste: z, text: z, label: z })),
  { taste: '−', text: '−', label: 'Minus' },
  ...['1', '2', '3'].map((z) => ({ taste: z, text: z, label: z })),
  { taste: ',', text: ',', label: 'Komma' },
  { taste: '0', text: '0', label: '0', breit: true },
];

// Neuer Feldinhalt nach einem Tastendruck. Ungültige Folgen werden ignoriert.
export function tippe(wert, taste) {
  if (taste === '⌫') return wert.slice(0, -1);
  if (wert.length >= ZIFFERNFELD_MAX_LAENGE) return wert;
  if (/^[0-9]$/.test(taste)) return wert + taste;
  if (taste === '−') return wert === '' ? '−' : wert;
  if (taste === ',') {
    if (/[,.]/.test(wert)) return wert;
    return wert === '' || wert === '−' ? `${wert}0,` : `${wert},`;
  }
  return wert;
}

export function ziffernfeldHtml(aktionText) {
  const tasten = ZIFFERNFELD_TASTEN.map(
    (t) => `<button type="button" class="taste${t.breit ? ' taste-breit' : ''}" data-taste="${t.taste}" aria-label="${t.label}">${t.text}</button>`,
  ).join('');
  return `<div class="ziffernfeld" role="group" aria-label="Ziffernfeld">${tasten}<button type="button" class="taste taste-aktion" data-taste="aktion">${html(aktionText)}</button></div>`;
}

// Verbindet ein gerendertes Ziffernfeld mit dem jeweils aktiven Eingabefeld.
// Ist der ganze Inhalt markiert (z. B. beim Öffnen von „Gleichung ändern“), ersetzt die erste Taste ihn.
export function verbindeZiffernfeld(tastatur, { aktivesFeld, beiAktion }) {
  // Fokus im Eingabefeld lassen; der Klick kommt trotzdem an.
  tastatur.addEventListener('pointerdown', (e) => {
    if (e.target.closest('[data-taste]')) e.preventDefault();
  });
  tastatur.addEventListener('click', (e) => {
    const knopf = e.target.closest('[data-taste]');
    if (!knopf || knopf.disabled) return;
    if (knopf.dataset.taste === 'aktion') {
      beiAktion();
      return;
    }
    const feld = aktivesFeld();
    if (!feld || feld.disabled) return;
    const allesMarkiert = feld.value !== '' && feld.selectionStart === 0 && feld.selectionEnd === feld.value.length;
    feld.value = tippe(allesMarkiert ? '' : feld.value, knopf.dataset.taste);
    feld.dispatchEvent(new Event('input', { bubbles: true }));
  });
}
