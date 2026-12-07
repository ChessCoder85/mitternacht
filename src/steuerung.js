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
