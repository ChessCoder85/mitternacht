import { test } from 'node:test';
import assert from 'node:assert/strict';
import { erzeugeAufgabe, mulberry32, schluessel, A_WERTE } from '../src/aufgaben.js';
import { loese, istAbbrechend, runde2 } from '../src/rechnen.js';

const N = 10000;
const aufgaben = (() => {
  const z = mulberry32(42);
  return Array.from({ length: N }, () => erzeugeAufgabe(z));
})();

test('mulberry32 ist deterministisch und liegt in [0, 1)', () => {
  const p = mulberry32(1);
  const q = mulberry32(1);
  for (let i = 0; i < 100; i++) {
    const w = p();
    assert.equal(w, q());
    assert.ok(w >= 0 && w < 1);
  }
});

test('Bereiche', () => {
  for (const { a, b, c } of aufgaben) {
    assert.ok(A_WERTE.includes(a), schluessel(a, b, c));
    assert.ok(b !== 0 && c !== 0, schluessel(a, b, c));
    assert.ok(Math.abs(b) <= 20 && Math.abs(c) <= 20, schluessel(a, b, c));
  }
});

test('Art passt zur Rechnung, nie nicht-abbrechende Brüche', () => {
  for (const t of aufgaben) {
    const l = loese(t.a, t.b, t.c);
    const erwartet = { glatt: 'zwei', gerundet: 'zwei', doppelt: 'eine', keine: 'keine' }[t.art];
    assert.equal(l.fall, erwartet, schluessel(t.a, t.b, t.c));
    if (t.art === 'glatt') assert.notEqual(l.wurzel.bruch, null, schluessel(t.a, t.b, t.c));
    if (t.art === 'gerundet') assert.equal(l.wurzel.bruch, null, schluessel(t.a, t.b, t.c));
    for (const z of l.L) assert.ok(z.bruch === null || istAbbrechend(z.bruch.n), schluessel(t.a, t.b, t.c));
  }
});

test('Verteilung ±3 Prozentpunkte', () => {
  const anteil = (art) => aufgaben.filter((t) => t.art === art).length / N;
  for (const [art, soll] of [['glatt', 0.4], ['gerundet', 0.2], ['doppelt', 0.2], ['keine', 0.2]]) {
    assert.ok(Math.abs(anteil(art) - soll) <= 0.03, `${art}: ${anteil(art)}`);
  }
});

test('Toleranz 0,01 deckt den Weg über gerundetes √D ab', () => {
  for (const t of aufgaben.filter((x) => x.art === 'gerundet')) {
    const l = loese(t.a, t.b, t.c);
    const w = runde2(Math.sqrt(l.D));
    for (const [z, s] of [[l.x1, w], [l.x2, -w]]) {
      assert.ok(Math.abs(runde2((-t.b + s) / (2 * t.a)) - z.wert) <= 0.01, schluessel(t.a, t.b, t.c));
    }
  }
});

test('Vielfalt: mindestens 300 verschiedene Aufgaben', () => {
  assert.ok(new Set(aufgaben.map((t) => schluessel(t.a, t.b, t.c))).size >= 300);
});

test('keine Wiederholung bei ausschliessen', () => {
  const z = mulberry32(7);
  const gesehen = new Set();
  for (let i = 0; i < 200; i++) {
    const t = erzeugeAufgabe(z, gesehen);
    const k = schluessel(t.a, t.b, t.c);
    assert.ok(!gesehen.has(k), k);
    gesehen.add(k);
  }
});
