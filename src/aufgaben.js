// Zufallsaufgaben für den Übungsmodus – rein, ohne DOM.
import { loese, istAbbrechend } from './rechnen.js';

export const A_WERTE = [-4, -3, -2, -1, 1, 2, 3, 4, 5];
const GRENZE_BC = 20;
const GRENZE_ZUFALL = 12;

export function mulberry32(seed) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function schluessel(a, b, c) {
  return `${a},${b},${c}`;
}

function ganzzahl(zufall, min, max) {
  return min + Math.floor(zufall() * (max - min + 1));
}

function waehle(zufall, liste) {
  return liste[Math.floor(zufall() * liste.length)];
}

function ohneNull(zufall, grenze) {
  const n = ganzzahl(zufall, 1, grenze);
  return zufall() < 0.5 ? -n : n;
}

const ERZEUGER = {
  // k(q₁x − p₁)(q₂x − p₂): zwei verschiedene, abbrechende Lösungen p/q
  glatt(z) {
    const q1 = z() < 0.7 ? 1 : 2;
    const q2 = z() < 0.7 ? 1 : 2;
    const p1 = ganzzahl(z, -6, 6);
    const p2 = ganzzahl(z, -6, 6);
    const k = waehle(z, [1, 1, 1, -1, 2, -2, 3, -3, 5]);
    if (p1 * q2 === p2 * q1) return null;
    return { a: k * q1 * q2, b: -k * (q1 * p2 + q2 * p1), c: k * p1 * p2 };
  },
  gerundet(z) {
    return { a: waehle(z, A_WERTE), b: ohneNull(z, GRENZE_ZUFALL), c: ohneNull(z, GRENZE_ZUFALL) };
  },
  // k(qx − p)²: eine doppelte, abbrechende Lösung p/q
  doppelt(z) {
    const q = z() < 0.8 ? 1 : 2;
    const p = ohneNull(z, 6);
    const k = waehle(z, [1, 1, -1, 2, -2, 3, -3, 5]);
    return { a: k * q * q, b: -2 * k * p * q, c: k * p * p };
  },
  keine(z) {
    return { a: waehle(z, A_WERTE), b: ohneNull(z, GRENZE_ZUFALL), c: ohneNull(z, GRENZE_ZUFALL) };
  },
};

function passtZurArt({ a, b, c }, art) {
  if (!A_WERTE.includes(a) || b === 0 || c === 0) return false;
  if (Math.abs(b) > GRENZE_BC || Math.abs(c) > GRENZE_BC) return false;
  const l = loese(a, b, c);
  const abbrechend = l.L.every((z) => z.bruch !== null && istAbbrechend(z.bruch.n));
  if (art === 'glatt') return l.fall === 'zwei' && abbrechend;
  if (art === 'gerundet') return l.fall === 'zwei' && l.wurzel.bruch === null;
  if (art === 'doppelt') return l.fall === 'eine' && abbrechend;
  return l.fall === 'keine';
}

export function erzeugeAufgabe(zufall, ausschliessen = new Set()) {
  const r = zufall();
  const art = r < 0.4 ? 'glatt' : r < 0.6 ? 'gerundet' : r < 0.8 ? 'doppelt' : 'keine';
  for (let versuch = 0; versuch < 10000; versuch++) {
    const t = ERZEUGER[art](zufall);
    if (t && passtZurArt(t, art) && !ausschliessen.has(schluessel(t.a, t.b, t.c))) return { ...t, art };
  }
  throw new Error('Keine neue Aufgabe gefunden');
}
