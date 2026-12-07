// Tastatur- und Startadress-Logik – rein, ohne DOM.

const WEITER_TASTEN = ['ArrowRight', 'ArrowDown', 'PageDown', ' '];
const ZURUECK_TASTEN = ['ArrowLeft', 'ArrowUp', 'PageUp'];

export function tasteZuAktion(taste, inEingabe) {
  if (inEingabe) return null;
  if (WEITER_TASTEN.includes(taste)) return 'weiter';
  if (ZURUECK_TASTEN.includes(taste)) return 'zurueck';
  return null;
}

export function leseHash(hash) {
  if (hash === '#ueben') return { modus: 'ueben' };
  const treffer = /^#vorfuehren=(-?\d+),(-?\d+),(-?\d+),(\d)$/.exec(hash ?? '');
  if (!treffer) return null;
  const [a, b, c, schritt] = treffer.slice(1).map(Number);
  if (a === 0 || [a, b, c].some((k) => Math.abs(k) > 99) || schritt < 1 || schritt > 6) return null;
  return { modus: 'vorfuehren', a, b, c, schritt };
}

// Nur echte Eingabefelder und das Formular „Gleichung ändern“ behalten ihre Tasten.
// Ein angeklickter Knopf (Firefox unter Linux behält danach den Fokus) zählt nicht dazu.
export function zielIstEingabe(tagName, imFormular) {
  return imFormular || ['INPUT', 'TEXTAREA', 'SELECT'].includes(tagName);
}

const WISCH_MINDESTWEG = 60;

// Waagrechtes Wischen blättert; eher senkrechte Bewegungen sind Scrollen und zählen nicht.
export function wischZuAktion(dx, dy) {
  if (Math.abs(dx) < WISCH_MINDESTWEG || Math.abs(dx) <= 2 * Math.abs(dy)) return null;
  return dx < 0 ? 'weiter' : 'zurueck';
}

export function vollbildMoeglich(doc) {
  return Boolean(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
}
