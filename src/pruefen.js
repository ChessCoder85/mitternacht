// Eingaben lesen, prüfen und gezielte Hinweise geben – rein, ohne DOM.
import { MAL, zahl, zahl2, klammer } from './format.js';

const ALLGEMEINER_HINWEIS = 'Noch nicht richtig. Rechne den Schritt noch einmal nach.';
const LEER_HINWEIS = 'Bitte eine Zahl eingeben.';
const RUNDEN_HINWEIS = 'Runde auf zwei Nachkommastellen.';
const FAST_HINWEIS = 'Fast! Ist die dritte Nachkommastelle 5 oder größer, wird die zweite um 1 erhöht.';
const DOPPELT_HINWEIS = 'x₁ und x₂ sind verschieden: Rechne einmal mit + und einmal mit −.';
const KEINE_ZAHL_HINWEIS = 'Das ist keine Zahl. Schreibe zum Beispiel −2,5.';
const NAH = 0.01;

export function parseZahl(eingabe) {
  const s = String(eingabe ?? '')
    .replace(/\s+/g, '')
    .replace(/[−–]/g, '-')
    .replace(',', '.');
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(s)) return null;
  const z = Number(s);
  return z === 0 ? 0 : z;
}

export function leseKoeffizienten(a, b, c) {
  const werte = [a, b, c].map((s) => {
    const z = parseZahl(s);
    return z !== null && Number.isInteger(z) && Math.abs(z) <= 99 ? z : null;
  });
  if (werte.includes(null)) return { ok: false, fehler: 'Bitte nur ganze Zahlen von −99 bis 99 eingeben' };
  if (werte[0] === 0) return { ok: false, fehler: 'Keine quadratische Gleichung (a ≠ 0)' };
  return { ok: true, a: werte[0], b: werte[1], c: werte[2] };
}

function istNahe(e, soll, toleranz) {
  return Math.abs(e - soll) <= toleranz + 1e-9;
}

// Richtig ist der Sollwert (mit Toleranz) oder – bei x – der Wert über das gerundete √D.
function passtZuFeld(e, f) {
  if (e === null) return false;
  return istNahe(e, f.soll, f.toleranz) || (f.auchRichtig !== undefined && istNahe(e, f.auchRichtig, 0));
}

function runde1(x) {
  return Math.round(x * 10) / 10;
}

// x1/x2: Reihenfolge egal – die Zuordnung mit den meisten Treffern gilt.
function ordneXZu(felder, werte, status) {
  const f1 = felder.find((f) => f.id === 'x1');
  const f2 = felder.find((f) => f.id === 'x2');
  const p = werte.x1;
  const q = werte.x2;
  const passt = passtZuFeld;
  const direkt = [passt(p, f1), passt(q, f2)];
  const getauscht = [passt(p, f2), passt(q, f1)];
  const zaehle = (t) => t.filter(Boolean).length;
  const wahl = zaehle(getauscht) > zaehle(direkt) ? getauscht : direkt;
  if (p !== null) status.x1 = wahl[0] ? 'richtig' : 'falsch';
  if (q !== null) status.x2 = wahl[1] ? 'richtig' : 'falsch';
}

function pruefeFolgefehler(nr, felder, werte, status, texte, l) {
  if (nr === 3 && status.D === 'falsch' && werte.b2 !== null && werte.vierAC !== null) {
    const davorFalsch = status.b2 !== 'richtig' || status.vierAC !== 'richtig';
    if (davorFalsch && istNahe(werte.D, werte.b2 - werte.vierAC, 0)) {
      status.D = 'folgefehler';
      const b2Falsch = status.b2 !== 'richtig';
      const vierACFalsch = status.vierAC !== 'richtig';
      texte.D = b2Falsch && vierACFalsch
        ? 'Folgefehler: stimmt, sobald b² und 4 · a · c stimmen'
        : b2Falsch
          ? 'Folgefehler: stimmt, sobald b² stimmt'
          : 'Folgefehler: stimmt, sobald 4 · a · c stimmt';
    }
  }
  if (nr === 5 && status.wurzelD === 'falsch') {
    const w = werte.wurzelD;
    for (const id of ['x1', 'x2']) {
      if (status[id] !== 'falsch') continue;
      const kandidaten = [(-l.b + w) / (2 * l.a), (-l.b - w) / (2 * l.a)];
      if (kandidaten.some((k) => istNahe(werte[id], k, NAH))) {
        status[id] = 'folgefehler';
        texte[id] = 'Folgefehler: stimmt, sobald √D stimmt';
      }
    }
  }
}

function fehlerbild(nr, feld, werte, l) {
  const e = werte[feld.id];
  const { a, b, c } = l;
  if (nr === 1) {
    if (feld.id === 'a' && Math.abs(feld.soll) === 1) {
      return feld.soll === 1 ? 'Steht vor x² keine Zahl, ist a = 1.' : 'Steht vor x² nur ein Minus, ist a = −1.';
    }
    if (feld.soll !== 0 && e === -feld.soll) return `Das Vorzeichen gehört zur Zahl: ${feld.id} = ${zahl(feld.soll)}.`;
    if (b !== c && ((feld.id === 'b' && e === c) || (feld.id === 'c' && e === b))) {
      return 'b steht vor dem x, c ist die Zahl ohne x.';
    }
    return null;
  }
  if (nr === 3) {
    if (feld.id === 'b2' && l.b2 !== 0 && e === -l.b2) {
      return b < 0
        ? `${klammer(b)}² = ${klammer(b)}${MAL}${klammer(b)} = ${zahl(l.b2)}. Minus mal Minus ergibt Plus, ein Quadrat ist nie negativ.`
        : `${zahl(b)}² = ${zahl(b)}${MAL}${zahl(b)} = ${zahl(l.b2)}. Ein Quadrat ist nie negativ.`;
    }
    if (feld.id === 'vierAC' && l.vierAC !== 0 && e === -l.vierAC) {
      return `Achte auf das Vorzeichen: 4${MAL}${klammer(a)}${MAL}${klammer(c)} = ${zahl(l.vierAC)}.`;
    }
    if (feld.id === 'D' && l.vierAC !== 0 && e === l.b2 + l.vierAC) {
      const plus = l.vierAC < 0 ? ` = ${zahl(l.b2)} + ${zahl(-l.vierAC)}` : '';
      return `D = b² − 4ac: 4ac wird abgezogen. ${zahl(l.b2)} − ${klammer(l.vierAC)}${plus} = ${zahl(l.D)}.`;
    }
    return null;
  }
  if (nr === 5) {
    const gerundet = feld.toleranz > 0;
    if (feld.id === 'wurzelD') {
      if (gerundet && e === runde1(feld.soll)) return RUNDEN_HINWEIS;
      return gerundet && istNahe(e, feld.soll, NAH) ? FAST_HINWEIS : null;
    }
    if (feld.id === 'x2' && werte.x1 !== null && istNahe(werte.x1, e, 0)) return DOPPELT_HINWEIS;
    const w = l.wurzel.wert;
    const trifft = (werteListe) => werteListe.some((k) => istNahe(e, k, NAH));
    if (a !== 1 && trifft([(-b + w) / 2, (-b - w) / 2])) return `Der Nenner ist 2a = 2${MAL}${klammer(a)} = ${zahl(2 * a)}.`;
    if (b !== 0 && trifft([(b + w) / (2 * a), (b - w) / (2 * a)])) return `−b = −${klammer(b)} = ${zahl(-b)}.`;
    const loesungen = [l.x1, l.x2].filter(Boolean).map((z) => z.wert);
    if (gerundet && loesungen.some((s) => e === runde1(s))) return RUNDEN_HINWEIS;
    if (gerundet && loesungen.some((s) => istNahe(e, s, NAH))) return FAST_HINWEIS;
    return null;
  }
  return null;
}

export function pruefeFelder(schritt, eingaben, l) {
  const felder = schritt.abfrage.felder;
  const werte = Object.fromEntries(felder.map((f) => [f.id, parseZahl(eingaben[f.id])]));
  const status = {};
  for (const f of felder) {
    const e = werte[f.id];
    const leer = String(eingaben[f.id] ?? '').trim() === '';
    status[f.id] = e === null ? (leer ? 'leer' : 'ungueltig') : passtZuFeld(e, f) ? 'richtig' : 'falsch';
  }
  if ('x1' in werte && 'x2' in werte) ordneXZu(felder, werte, status);
  const folgefehlerText = {};
  pruefeFolgefehler(schritt.nr, felder, werte, status, folgefehlerText, l);

  const richtig = felder.every((f) => status[f.id] === 'richtig');
  const erster = felder.find((f) => ['leer', 'ungueltig', 'falsch'].includes(status[f.id]));
  let hinweis = null;
  if (erster) {
    const st = status[erster.id];
    hinweis = st === 'leer' ? LEER_HINWEIS : st === 'ungueltig' ? KEINE_ZAHL_HINWEIS : fehlerbild(schritt.nr, erster, werte, l) ?? ALLGEMEINER_HINWEIS;
  }
  return { richtig, felder: status, hinweis, folgefehlerText };
}

export function pruefeWahl(schritt, wahl, l) {
  if (wahl === schritt.abfrage.soll) return { richtig: true, hinweis: null };
  if (l.D === 0) return { richtig: false, hinweis: 'Schau auf D: D = 0. Was ergibt ± √0?' };
  return { richtig: false, hinweis: `Schau auf das Vorzeichen von D: D = ${zahl(l.D)}.` };
}

export function sollEingaben(schritt) {
  return Object.fromEntries(
    schritt.abfrage.felder.map((f) => [f.id, f.toleranz === 0 ? zahl(f.soll) : zahl2(f.soll)]),
  );
}

// Ein Fehlversuch zählt nur, wenn sich die Eingabe seit der letzten Prüfung geändert hat.
// So zählt ein schneller Doppeltipp auf „Prüfen“ nicht doppelt.
export function zaehltAlsVersuch(eingaben, vorher) {
  if (!vorher) return true;
  return Object.keys(eingaben).some((k) => eingaben[k] !== vorher[k]);
}
