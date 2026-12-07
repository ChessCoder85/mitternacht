import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tippe, ziffernfeldHtml, ZIFFERNFELD_TASTEN } from '../src/ziffernfeld.js';

test('Ziffern werden angehängt', () => {
  assert.equal(tippe('', '3'), '3');
  assert.equal(tippe('3', '4'), '34');
});

test('Minus nur am Anfang', () => {
  assert.equal(tippe('', '−'), '−');
  assert.equal(tippe('3', '−'), '3');
  assert.equal(tippe('−', '−'), '−');
});

test('Komma höchstens einmal, davor notfalls eine 0', () => {
  assert.equal(tippe('', ','), '0,');
  assert.equal(tippe('−', ','), '−0,');
  assert.equal(tippe('2,5', ','), '2,5');
  assert.equal(tippe('2.5', ','), '2.5');
});

test('Löschen und Grenzen', () => {
  assert.equal(tippe('2,5', '⌫'), '2,');
  assert.equal(tippe('', '⌫'), '');
  assert.equal(tippe('1234567890', '1'), '1234567890');
  assert.equal(tippe('12', 'x'), '12');
});

test('Ziffernfeld-HTML', () => {
  assert.deepEqual(ZIFFERNFELD_TASTEN.map((t) => t.taste), ['7', '8', '9', '⌫', '4', '5', '6', '−', '1', '2', '3', ',', '0']);
  const h = ziffernfeldHtml('Prüfen');
  assert.equal((h.match(/data-taste=/g) ?? []).length, 14);
  for (const l of ['Minus', 'Komma', 'Löschen']) assert.match(h, new RegExp(`aria-label="${l}"`));
  assert.match(h, />Prüfen</);
});
