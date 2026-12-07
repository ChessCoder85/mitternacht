import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ggT, kuerze, istAbbrechend, runde2, loese } from '../src/rechnen.js';

const werte = (L) => L.map((z) => z.wert);

test('kuerze und ggT', () => {
  assert.equal(ggT(12, -18), 6);
  assert.equal(ggT(0, -5), 5);
  assert.deepEqual(kuerze(2, 6), { z: 1, n: 3 });
  assert.deepEqual(kuerze(4, -6), { z: -2, n: 3 });
  assert.deepEqual(kuerze(0, 5), { z: 0, n: 1 });
});

test('istAbbrechend', () => {
  for (const n of [1, 2, 4, 5, 20]) assert.equal(istAbbrechend(n), true, String(n));
  for (const n of [3, 6, 12]) assert.equal(istAbbrechend(n), false, String(n));
});

test('runde2 kaufmännisch und symmetrisch', () => {
  assert.equal(runde2(1.7808), 1.78);
  assert.equal(runde2(-0.2808), -0.28);
  assert.equal(runde2(2.345), 2.35);
  assert.equal(runde2(-2.345), -2.35);
});

test('zwei glatte Lösungen: 2x² − 3x − 5 = 0', () => {
  const l = loese(2, -3, -5);
  assert.equal(l.b2, 9);
  assert.equal(l.vierAC, -40);
  assert.equal(l.D, 49);
  assert.equal(l.fall, 'zwei');
  assert.deepEqual(l.wurzel, { wert: 7, bruch: { z: 7, n: 1 } });
  assert.deepEqual(l.x1, { wert: 2.5, bruch: { z: 5, n: 2 } });
  assert.deepEqual(l.x2, { wert: -1, bruch: { z: -1, n: 1 } });
  assert.deepEqual(werte(l.L), [-1, 2.5]);
});

test('eine Lösung: x² − 4x + 4 = 0', () => {
  const l = loese(1, -4, 4);
  assert.equal(l.fall, 'eine');
  assert.equal(l.x1.wert, 2);
  assert.equal(l.x2, null);
  assert.deepEqual(werte(l.L), [2]);
});

test('keine Lösung: x² + 2x + 5 = 0', () => {
  const l = loese(1, 2, 5);
  assert.equal(l.D, -16);
  assert.equal(l.fall, 'keine');
  assert.equal(l.wurzel, null);
  assert.equal(l.x1, null);
  assert.deepEqual(l.L, []);
});

test('rationale, nicht abbrechende Lösung: 3x² − 4x + 1 = 0', () => {
  const l = loese(3, -4, 1);
  assert.deepEqual(l.x2.bruch, { z: 1, n: 3 });
  assert.deepEqual(l.L.map((z) => z.bruch), [{ z: 1, n: 3 }, { z: 1, n: 1 }]);
});

test('irrationale Lösungen: 2x² − 3x − 1 = 0', () => {
  const l = loese(2, -3, -1);
  assert.equal(l.D, 17);
  assert.equal(l.wurzel.bruch, null);
  assert.ok(Math.abs(l.x1.wert - 1.7808) < 1e-4);
  assert.equal(l.x1.bruch, null);
  assert.ok(Math.abs(l.x2.wert + 0.2808) < 1e-4);
});

test('negatives a: −x² + 4x − 3 = 0 (Review Focus 1)', () => {
  const l = loese(-1, 4, -3);
  assert.equal(l.x1.wert, 1);
  assert.equal(l.x2.wert, 3);
  assert.deepEqual(werte(l.L), [1, 3]);
});

test('a = 0 wird abgelehnt', () => {
  assert.throws(() => loese(0, 1, 1), /a darf nicht 0 sein/);
});
