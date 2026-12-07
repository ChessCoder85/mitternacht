import { test } from 'node:test';
import assert from 'node:assert/strict';
import { schritte, naechster, vorheriger, SCHRITT_NAMEN } from '../src/schritte.js';
import { zeileText } from '../src/format.js';

const zeilen = (s) => s.zeilen.map(zeileText);

test('2x² − 3x − 5 = 0: Rechenwege', () => {
  const s = schritte(2, -3, -5);
  assert.equal(s.length, 6);
  assert.deepEqual(s.map((x) => x.name), SCHRITT_NAMEN);
  assert.deepEqual(zeilen(s[0]), ['a = 2', 'b = −3', 'c = −5']);
  assert.equal(zeilen(s[1]).at(-1), '= (−(−3) ± √((−3)² − 4 · 2 · (−5))) / (2 · 2)');
  assert.deepEqual(zeilen(s[2]), ['D = b² − 4 · a · c', '= (−3)² − 4 · 2 · (−5)', '= 9 − (−40)', '= 49']);
  assert.deepEqual(zeilen(s[3]), ['D = 49 > 0', '⇒ zwei Lösungen']);
  assert.deepEqual(zeilen(s[4]), ['√D = √49 = 7', 'x₁ = (3 + 7) / 4 = 2,5', 'x₂ = (3 − 7) / 4 = −1']);
  assert.deepEqual(zeilen(s[5]), ['L = {−1; 2,5}']);
  assert.deepEqual(s.map((x) => x.markierung), ['koeffizienten', 'formel', 'radikand', 'radikand', 'bruch', 'x']);
});

test('Abfragen im Übungsmodus', () => {
  const s = schritte(2, -3, -5);
  assert.deepEqual(s[0].abfrage.felder.map((f) => [f.id, f.soll]), [['a', 2], ['b', -3], ['c', -5]]);
  assert.equal(s[1].abfrage.typ, 'bestaetigen');
  assert.deepEqual(s[2].abfrage.felder.map((f) => [f.id, f.soll]), [['b2', 9], ['vierAC', -40], ['D', 49]]);
  assert.equal(s[3].abfrage.typ, 'wahl');
  assert.equal(s[3].abfrage.soll, 'zwei');
  assert.deepEqual(s[3].abfrage.optionen.map((o) => o.id), ['zwei', 'eine', 'keine']);
  assert.deepEqual(s[4].abfrage.felder.map((f) => [f.id, f.soll, f.toleranz]), [['wurzelD', 7, 0], ['x1', 2.5, 0], ['x2', -1, 0]]);
  assert.equal(s[5].abfrage.typ, 'abschluss');
});

test('irrational: gerundete Zeilen, Toleranz 0,005 und Rechenweg über gerundetes √D', () => {
  const s = schritte(2, -3, -1);
  assert.deepEqual(zeilen(s[4]), ['√D = √17 ≈ 4,12', 'x₁ = (3 + √17) / 4 ≈ 1,78', 'x₂ = (3 − √17) / 4 ≈ −0,28']);
  assert.ok(s[4].abfrage.felder.every((f) => f.toleranz === 0.005));
  const [, x1, x2] = schritte(1, -9, -6)[4].abfrage.felder;
  assert.equal(x1.auchRichtig, 9.63);
  assert.equal(x2.auchRichtig, -0.63);
});

test('c = 0 beim Einsetzen: 3x² + 6x = 0', () => {
  const s = schritte(3, 6, 0);
  assert.equal(zeilen(s[1]).at(-1), '= (−6 ± √(6² − 4 · 3 · 0)) / (2 · 3)');
  assert.equal(zeilen(s[2])[1], '= 6² − 4 · 3 · 0');
});

test('rational, nicht abbrechend: 3x² − 4x + 1 = 0', () => {
  assert.equal(zeilen(schritte(3, -4, 1)[4]).at(-1), 'x₂ = (4 − 2) / 6 = 1/3 ≈ 0,33');
});

test('D = 0: ein Feld x (Review Focus 5)', () => {
  const s = schritte(1, -4, 4);
  assert.deepEqual(zeilen(s[3]), ['D = 0', '⇒ eine Lösung']);
  assert.deepEqual(zeilen(s[4]), ['x = 4 / 2 = 2']);
  assert.deepEqual(s[4].abfrage.felder.map((f) => f.id), ['x']);
  assert.deepEqual(zeilen(s[5]), ['L = {2}']);
});

test('D < 0: Schritt 5 entfällt, Navigation springt', () => {
  const s = schritte(1, 2, 5);
  assert.equal(s[4].entfaellt, true);
  assert.equal(s[4].abfrage, null);
  assert.deepEqual(zeilen(s[3]), ['D = −16 < 0', '⇒ keine Lösung']);
  assert.deepEqual(zeilen(s[5]), ['L = { }']);
  assert.equal(naechster(s, 4), 6);
  assert.equal(vorheriger(s, 6), 4);
  assert.equal(naechster(s, 6), null);
  assert.equal(vorheriger(s, 1), null);
  assert.equal(naechster(schritte(2, -3, -5), 4), 5);
});

test('negatives a und Nullglieder (Review Focus 1 und 2)', () => {
  assert.equal(zeilen(schritte(-1, 4, -3)[4])[1], 'x₁ = (−4 + 2) / (−2) = 1');
  assert.equal(zeilen(schritte(-1, 4, -3)[1]).at(-1), '= (−4 ± √(4² − 4 · (−1) · (−3))) / (2 · (−1))');
  assert.equal(zeilen(schritte(1, 0, -9)[1]).at(-1), '= (−0 ± √(0² − 4 · 1 · (−9))) / (2 · 1)');
  assert.deepEqual(zeilen(schritte(1, 0, -9)[0]), ['a = 1', 'b = 0', 'c = −9']);
});

test('Titel und Erklärungen sind gesetzt', () => {
  const s = schritte(1, -4, 4);
  assert.deepEqual(s.map((x) => x.titel), [
    'a, b und c ablesen', 'In die Formel einsetzen', 'Diskriminante berechnen',
    'Anzahl der Lösungen', 'x berechnen', 'Lösungsmenge',
  ]);
  assert.equal(schritte(2, -3, -5)[4].titel, 'x₁ und x₂ berechnen');
  assert.ok(s.every((x) => typeof x.erklaerung === 'string' && x.erklaerung.length > 0));
});
