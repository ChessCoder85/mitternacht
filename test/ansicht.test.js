import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rechenwegGruppen, kurzfassung, ohneMarkierung } from '../src/ansicht.js';
import { schritte } from '../src/schritte.js';
import { loese } from '../src/rechnen.js';
import { html, text } from '../src/format.js';

const gruppenText = (s) => rechenwegGruppen(s).map(text);

test('Rechenweg: Zeilen eines Schritts werden zu Gleichungsketten', () => {
  const s = schritte(1, -3, -10);
  assert.deepEqual(gruppenText(s[0]), ['a = 1', 'b = −3', 'c = −10']);
  assert.deepEqual(gruppenText(s[2]), ['D = b² − 4 · a · c = (−3)² − 4 · 1 · (−10) = 9 − (−40) = 49']);
  assert.deepEqual(gruppenText(s[3]), ['D = 49 > 0 ⇒ zwei Lösungen']);
  assert.deepEqual(gruppenText(s[4]), ['√D = √49 = 7', 'x₁ = (3 + 7) / 2 = 5', 'x₂ = (3 − 7) / 2 = −2']);
  assert.deepEqual(gruppenText(s[5]), ['L = {−2; 5}']);
});

test('Rechenweg ohne gelbe Markierung', () => {
  const s = schritte(1, -3, -10);
  for (const schritt of s) assert.doesNotMatch(html(rechenwegGruppen(schritt)), /class="mark"/);
  assert.equal(text(ohneMarkierung([{ mark: 'x' }, ' = ', { k: 'a', t: { mark: '1' } }])), 'x = 1');
});

test('Kurzfassung für „Bisher“', () => {
  const s = schritte(1, -3, -10);
  const l = loese(1, -3, -10);
  assert.deepEqual(s.slice(0, 5).map((x) => text(kurzfassung(x, l))), [
    'a = 1, b = −3, c = −10',
    'Eingesetzt und verstanden',
    'D = 49',
    'zwei Lösungen',
    'x₁ = 5, x₂ = −2',
  ]);
  const g = schritte(2, -3, -1);
  assert.equal(text(kurzfassung(g[4], loese(2, -3, -1))), 'x₁ ≈ 1,78, x₂ ≈ −0,28');
  const d = schritte(1, -4, 4);
  assert.equal(text(kurzfassung(d[4], loese(1, -4, 4))), 'x = 2');
  const k = schritte(1, 2, 5);
  assert.equal(text(kurzfassung(k[4], loese(1, 2, 5))), 'entfällt, weil D < 0');
});
