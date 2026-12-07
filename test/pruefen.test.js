import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loese } from '../src/rechnen.js';
import { schritte } from '../src/schritte.js';
import { parseZahl, leseKoeffizienten, pruefeFelder, pruefeWahl, sollEingaben, zaehltAlsVersuch } from '../src/pruefen.js';

const pruefe = (abc, nr, eingaben) => pruefeFelder(schritte(...abc)[nr - 1], eingaben, loese(...abc));

test('parseZahl (Review Focus 3)', () => {
  for (const [e, w] of [[' −3 ', -3], ['-3', -3], ['–3', -3], ['2,5', 2.5], ['2.5', 2.5], ['+5', 5], ['5,', 5], ['- 3', -3]]) {
    assert.equal(parseZahl(e), w, e);
  }
  for (const e of ['', 'abc', '−', '--3', '1e3', '2,5,1', ',']) assert.equal(parseZahl(e), null, e);
});

test('leseKoeffizienten', () => {
  assert.deepEqual(leseKoeffizienten('2', '-3', '-5'), { ok: true, a: 2, b: -3, c: -5 });
  assert.deepEqual(leseKoeffizienten('0', '1', '1'), { ok: false, fehler: 'Keine quadratische Gleichung (a ≠ 0)' });
  for (const a of ['2,5', '100', '']) {
    assert.equal(leseKoeffizienten(a, '1', '1').fehler, 'Bitte nur ganze Zahlen von −99 bis 99 eingeben', a);
  }
});

test('Schritt 1: Fehlerbilder', () => {
  assert.equal(pruefe([2, -3, -5], 1, { a: '2', b: '-3', c: '-5' }).richtig, true);
  const v = pruefe([2, -3, -5], 1, { a: '2', b: '3', c: '-5' });
  assert.equal(v.richtig, false);
  assert.equal(v.felder.b, 'falsch');
  assert.equal(v.hinweis, 'Das Vorzeichen gehört zur Zahl: b = −3.');
  assert.equal(pruefe([2, -3, -5], 1, { a: '2', b: '-3', c: '5' }).hinweis, 'Das Vorzeichen gehört zur Zahl: c = −5.');
  assert.equal(pruefe([2, -3, -5], 1, { a: '2', b: '-5', c: '-3' }).hinweis, 'b steht vor dem x, c ist die Zahl ohne x.');
  assert.equal(pruefe([1, -3, -10], 1, { a: '0', b: '-3', c: '-10' }).hinweis, 'Steht vor x² keine Zahl, ist a = 1.');
  const leer = pruefe([2, -3, -5], 1, { a: '2', b: '', c: '-5' });
  assert.equal(leer.felder.b, 'leer');
  assert.equal(leer.hinweis, 'Bitte eine Zahl eingeben.');
  assert.equal(pruefe([2, -3, -5], 1, { a: '7', b: '-3', c: '-5' }).hinweis, 'Noch nicht richtig. Rechne den Schritt noch einmal nach.');
});

test('Schritt 3: Quadrat, Vorzeichen, Folgefehler', () => {
  const v = pruefe([1, -3, -10], 3, { b2: '-9', vierAC: '-40', D: '31' });
  assert.deepEqual(v.felder, { b2: 'falsch', vierAC: 'richtig', D: 'folgefehler' });
  assert.equal(v.hinweis, '(−3)² = (−3) · (−3) = 9. Minus mal Minus ergibt Plus, ein Quadrat ist nie negativ.');
  assert.equal(v.folgefehlerText.D, 'Folgefehler: stimmt, sobald b² stimmt');
  const w = pruefe([2, -3, -5], 3, { b2: '9', vierAC: '40', D: '-31' });
  assert.equal(w.hinweis, 'Achte auf das Vorzeichen: 4 · 2 · (−5) = −40.');
  assert.equal(w.felder.D, 'folgefehler');
  assert.equal(w.folgefehlerText.D, 'Folgefehler: stimmt, sobald 4 · a · c stimmt');
  assert.equal(
    pruefe([2, -3, -5], 3, { b2: '9', vierAC: '-40', D: '-31' }).hinweis,
    'D = b² − 4ac: 4ac wird abgezogen. 9 − (−40) = 9 + 40 = 49.',
  );
});

test('Schritt 4: Anzahl', () => {
  const s = schritte(2, -3, -5)[3];
  assert.deepEqual(pruefeWahl(s, 'zwei', loese(2, -3, -5)), { richtig: true, hinweis: null });
  assert.deepEqual(pruefeWahl(s, 'keine', loese(2, -3, -5)), { richtig: false, hinweis: 'Schau auf das Vorzeichen von D: D = 49.' });
});

test('Schritt 5: Reihenfolge egal, Nenner, −b, Rundung, Folgefehler', () => {
  assert.equal(pruefe([2, -3, -5], 5, { wurzelD: '7', x1: '-1', x2: '2,5' }).richtig, true);
  assert.equal(pruefe([2, -3, -5], 5, { wurzelD: '7', x1: '5', x2: '-2' }).hinweis, 'Der Nenner ist 2a = 2 · 2 = 4.');
  assert.equal(pruefe([2, -3, -5], 5, { wurzelD: '7', x1: '1', x2: '-2,5' }).hinweis, '−b = −(−3) = 3.');
  assert.equal(pruefe([2, -3, -1], 5, { wurzelD: '4,12', x1: '1,78', x2: '-0,28' }).richtig, true);
  assert.equal(pruefe([2, -3, -1], 5, { wurzelD: '4,1', x1: '1,78', x2: '-0,28' }).hinweis, 'Runde auf zwei Nachkommastellen.');
  const f = pruefe([2, -3, -1], 5, { wurzelD: '4', x1: '1,75', x2: '-0,25' });
  assert.deepEqual(f.felder, { wurzelD: 'falsch', x1: 'folgefehler', x2: 'folgefehler' });
  assert.equal(f.folgefehlerText.x1, 'Folgefehler: stimmt, sobald √D stimmt');
  const doppelt = pruefe([2, -3, -5], 5, { wurzelD: '7', x1: '2,5', x2: '2,5' });
  assert.deepEqual(doppelt.felder, { wurzelD: 'richtig', x1: 'richtig', x2: 'falsch' });
});

test('Schritt 5 bei D = 0 (Review Focus 5) und Lösung zeigen', () => {
  assert.equal(pruefe([1, -4, 4], 5, { x: '2' }).richtig, true);
  assert.equal(pruefe([1, -4, 4], 5, { x: '-2' }).richtig, false);
  assert.deepEqual(sollEingaben(schritte(2, -3, -1)[4]), { wurzelD: '4,12', x1: '1,78', x2: '−0,28' });
  assert.deepEqual(sollEingaben(schritte(2, -3, -5)[0]), { a: '2', b: '−3', c: '−5' });
});

// Nutzerentscheidung nach dem Abschluss-Review: nur korrekt gerundete Werte gelten.
test('Rundung: √D nur korrekt gerundet oder genauer', () => {
  for (const [w, status] of [['4,12', 'richtig'], ['4,123', 'richtig'], ['4,13', 'falsch'], ['4,11', 'falsch']]) {
    assert.equal(pruefe([2, -3, -1], 5, { wurzelD: w, x1: '1,78', x2: '-0,28' }).felder.wurzelD, status, w);
  }
  const fast = pruefe([1, 3, 1], 5, { wurzelD: '2,23', x1: '-0,38', x2: '-2,62' });
  assert.equal(fast.richtig, false);
  assert.equal(fast.hinweis, 'Fast! Ist die dritte Nachkommastelle 5 oder größer, wird die zweite um 1 erhöht.');
});

test('Rundung: abgeschnittenes x ist falsch, beide Rechenwege sind richtig', () => {
  const abgeschnitten = pruefe([1, 3, 1], 5, { wurzelD: '2,24', x1: '-0,38', x2: '-2,61' });
  assert.equal(abgeschnitten.richtig, false);
  assert.equal(abgeschnitten.felder.x2, 'falsch');
  assert.equal(abgeschnitten.hinweis, 'Fast! Ist die dritte Nachkommastelle 5 oder größer, wird die zweite um 1 erhöht.');
  // x² − 9x − 6 = 0: √105 ≈ 10,25; exakt gerundet 9,62 / −0,62, über gerundetes √D 9,63 / −0,63
  assert.equal(pruefe([1, -9, -6], 5, { wurzelD: '10,25', x1: '9,62', x2: '-0,62' }).richtig, true);
  assert.equal(pruefe([1, -9, -6], 5, { wurzelD: '10,25', x1: '9,63', x2: '-0,63' }).richtig, true);
  assert.equal(pruefe([1, -9, -6], 5, { wurzelD: '10,25', x1: '-0,63', x2: '9,63' }).richtig, true);
  assert.equal(pruefe([1, -9, -6], 5, { wurzelD: '10,25', x1: '9,61', x2: '-0,62' }).felder.x1, 'falsch');
});

test('Hinweis bei zweimal demselben x statt Rundungs-Tipp', () => {
  const r = pruefe([2, -3, -5], 5, { wurzelD: '7', x1: '2,5', x2: '2,5' });
  assert.equal(r.hinweis, 'x₁ und x₂ sind verschieden: Rechne einmal mit + und einmal mit −.');
});

test('Folgefehler nennt beide Felder, wenn b² und 4 · a · c falsch sind', () => {
  const r = pruefe([2, -3, -5], 3, { b2: '-9', vierAC: '40', D: '-49' });
  assert.equal(r.felder.D, 'folgefehler');
  assert.equal(r.folgefehlerText.D, 'Folgefehler: stimmt, sobald b² und 4 · a · c stimmen');
});

test('Unlesbare Eingabe ist „keine Zahl“, nicht „leer“', () => {
  const r = pruefe([2, -3, -5], 1, { a: '2', b: '1/2', c: '-5' });
  assert.equal(r.felder.b, 'ungueltig');
  assert.equal(r.hinweis, 'Das ist keine Zahl. Schreibe zum Beispiel −2,5.');
  assert.equal(pruefe([2, -3, -5], 1, { a: '2', b: '  ', c: '-5' }).felder.b, 'leer');
});

test('Schritt 4 bei D = 0 spricht nicht vom Vorzeichen', () => {
  const s = schritte(1, -4, 4)[3];
  assert.deepEqual(pruefeWahl(s, 'zwei', loese(1, -4, 4)), { richtig: false, hinweis: 'Schau auf D: D = 0. Was ergibt ± √0?' });
});

test('Doppeltipp auf Prüfen: gleiche Eingabe zählt nicht als neuer Versuch', () => {
  assert.equal(zaehltAlsVersuch({ a: '2' }, null), true);
  assert.equal(zaehltAlsVersuch({ a: '2', b: '3' }, { a: '2', b: '3' }), false);
  assert.equal(zaehltAlsVersuch({ a: '2', b: '4' }, { a: '2', b: '3' }), true);
  assert.equal(zaehltAlsVersuch({ wahl: 'zwei' }, { wahl: 'zwei' }), false);
  assert.equal(zaehltAlsVersuch({ wahl: 'eine' }, { wahl: 'zwei' }), true);
});
