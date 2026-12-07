// Schreibweise wie im Schulheft und Formel-Terme – rein, ohne DOM.
// Eine Korrektur der Schreibweise ändert nur die Konstanten hier oben.
import { istAbbrechend, runde2 } from './rechnen.js';

export const MINUS = '−';
export const MAL = ' · ';
export const FOLGT = '⇒';
export const UNGEFAEHR = '≈';
export const INDEX_12 = '1,2';
export const GERUNDET = '(gerundet)';
export const DEZIMALZEICHEN = ',';
export const MENGEN_TRENNER = '; ';

const TIEFGESTELLT = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉' };

// Term = string | Term[] | {k, t} | {bruch: [Term, Term]} | {wurzel: Term} | {mark: Term} | {x: string}

function maskiere(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Wurzelhaken als SVG: dehnt sich mit dem Radikanden, der Strich (border-top von .rad) schließt an.
const WURZEL_HAKEN = '<svg class="sign" aria-hidden="true" focusable="false" viewBox="0 0 10 20" preserveAspectRatio="none">'
  + '<path d="M0.5 12.5L2.8 11L5.4 19.4L9.9 0.6H10"/></svg>';

export function html(t) {
  if (t == null || t === '') return '';
  if (typeof t === 'string') return maskiere(t);
  if (Array.isArray(t)) return t.map(html).join('');
  if ('k' in t) return `<span class="k${t.k}">${html(t.t)}</span>`;
  if ('bruch' in t) {
    return `<span class="frac"><span class="num">${html(t.bruch[0])}</span><span class="den">${html(t.bruch[1])}</span></span>`;
  }
  if ('wurzel' in t) return `<span class="sqrt">${WURZEL_HAKEN}<span class="rad">${html(t.wurzel)}</span></span>`;
  if ('mark' in t) return `<span class="mark">${html(t.mark)}</span>`;
  if ('x' in t) return t.x ? `x<sub>${maskiere(t.x)}</sub>` : 'x';
  throw new Error('Unbekannter Term');
}

function klammernFallsNoetig(s) {
  return /\s/.test(s) || s.startsWith(MINUS) ? `(${s})` : s;
}

export function text(t) {
  if (t == null) return '';
  if (typeof t === 'string') return t;
  if (Array.isArray(t)) return t.map(text).join('');
  if ('k' in t) return text(t.t);
  if ('bruch' in t) return `${klammernFallsNoetig(text(t.bruch[0]))} / ${klammernFallsNoetig(text(t.bruch[1]))}`;
  if ('wurzel' in t) return `√${klammernFallsNoetig(text(t.wurzel))}`;
  if ('mark' in t) return text(t.mark);
  if ('x' in t) return 'x' + [...t.x].map((z) => TIEFGESTELLT[z] ?? z).join('');
  throw new Error('Unbekannter Term');
}

export function zahl(x) {
  const s = Math.abs(x).toFixed(6).replace(/\.?0+$/, '').replace('.', DEZIMALZEICHEN);
  return (x < 0 && s !== '0' ? MINUS : '') + s;
}

export function zahl2(x) {
  const r = runde2(x);
  return (r < 0 ? MINUS : '') + Math.abs(r).toFixed(2).replace('.', DEZIMALZEICHEN);
}

export function klammer(x) {
  return x < 0 ? `(${zahl(x)})` : zahl(x);
}

export const ka = (t) => ({ k: 'a', t });
export const kb = (t) => ({ k: 'b', t });
export const kc = (t) => ({ k: 'c', t });

function gliedMitVorzeichen(k, mitX) {
  const vz = k < 0 ? MINUS : '+';
  const betrag = Math.abs(k);
  return mitX && betrag === 1 ? `${vz} ` : `${vz} ${zahl(betrag)}`;
}

export function gleichung(a, b, c) {
  const teile = [];
  const aText = a === 1 ? '' : a === -1 ? MINUS : zahl(a);
  if (aText) teile.push(ka(aText));
  teile.push('x²');
  if (b !== 0) teile.push(' ', kb(gliedMitVorzeichen(b, true)), 'x');
  if (c !== 0) teile.push(' ', kc(gliedMitVorzeichen(c, false)));
  teile.push(' = 0');
  return teile;
}

function bruchText({ z, n }) {
  return `${z < 0 ? MINUS : ''}${Math.abs(z)}/${n}`;
}

export function gleichOderUngefaehr(z) {
  if (z.bruch && istAbbrechend(z.bruch.n)) return `= ${zahl(z.wert)}`;
  if (z.bruch) return `= ${bruchText(z.bruch)} ${UNGEFAEHR} ${zahl2(z.wert)}`;
  return `${UNGEFAEHR} ${zahl2(z.wert)}`;
}

export function wertText(z) {
  if (z.bruch && istAbbrechend(z.bruch.n)) return zahl(z.wert);
  if (z.bruch) return bruchText(z.bruch);
  return zahl2(z.wert);
}

export function menge(L) {
  if (L.length === 0) return 'L = { }';
  const gerundet = L.some((z) => !z.bruch);
  return `L = {${L.map(wertText).join(MENGEN_TRENNER)}}${gerundet ? ` ${GERUNDET}` : ''}`;
}

export function formelKarte(markierung) {
  const m = (bedingung, t) => (bedingung ? { mark: t } : t);
  const koeff = markierung === 'koeffizienten';
  const A = m(koeff, ka('a'));
  const B = m(koeff, kb('b'));
  const C = m(koeff, kc('c'));
  const radikand = m(markierung === 'radikand', [B, '² − 4', A, C]);
  const bruch = { bruch: [[MINUS, B, ' ± ', { wurzel: radikand }], ['2', A]] };
  const rechts = m(markierung === 'formel' || markierung === 'bruch', bruch);
  return [m(markierung === 'x', { x: INDEX_12 }), ' = ', rechts];
}

export function zeileText(z) {
  return [text(z.links), z.rel, text(z.rechts)].filter(Boolean).join(' ');
}
