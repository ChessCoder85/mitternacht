import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tasteZuAktion, leseHash, zielIstEingabe, wischZuAktion, vollbildMoeglich } from '../src/steuerung.js';

test('Tasten und Fernbedienung', () => {
  for (const t of ['ArrowRight', 'ArrowDown', 'PageDown', ' ']) assert.equal(tasteZuAktion(t, false), 'weiter', t);
  for (const t of ['ArrowLeft', 'ArrowUp', 'PageUp']) assert.equal(tasteZuAktion(t, false), 'zurueck', t);
  assert.equal(tasteZuAktion('a', false), null);
  assert.equal(tasteZuAktion('Enter', false), null);
});

test('im Eingabefeld schaltet nichts weiter (Review Focus 4)', () => {
  for (const t of ['ArrowRight', ' ', 'PageDown', 'ArrowLeft', 'PageUp']) assert.equal(tasteZuAktion(t, true), null, t);
});

test('leseHash', () => {
  assert.deepEqual(leseHash('#vorfuehren=2,-3,-5,3'), { modus: 'vorfuehren', a: 2, b: -3, c: -5, schritt: 3 });
  assert.deepEqual(leseHash('#ueben'), { modus: 'ueben' });
  for (const h of ['', '#vorfuehren=0,1,1,1', '#vorfuehren=2,-3,-5,9', '#vorfuehren=2,-3,-5,0', '#vorfuehren=100,1,1,1', '#vorfuehren=2,x,1,1', '#quatsch']) {
    assert.equal(leseHash(h), null, h);
  }
});

test('Leertaste auf einem angeklickten Knopf schaltet weiter, nur Formulare behalten ihre Tasten', () => {
  assert.equal(zielIstEingabe('BUTTON', false), false);
  assert.equal(zielIstEingabe('BODY', false), false);
  assert.equal(zielIstEingabe('INPUT', false), true);
  assert.equal(zielIstEingabe('TEXTAREA', false), true);
  assert.equal(zielIstEingabe('SELECT', false), true);
  assert.equal(zielIstEingabe('BUTTON', true), true);
  assert.equal(tasteZuAktion(' ', zielIstEingabe('BUTTON', false)), 'weiter');
});

test('Wischen', () => {
  assert.equal(wischZuAktion(-80, 10), 'weiter');
  assert.equal(wischZuAktion(80, -10), 'zurueck');
  assert.equal(wischZuAktion(-50, 0), null); // zu kurz
  assert.equal(wischZuAktion(-80, 60), null); // eher senkrecht (Scrollen)
});

test('Vollbild nur, wo möglich', () => {
  assert.equal(vollbildMoeglich({ fullscreenEnabled: true }), true);
  assert.equal(vollbildMoeglich({ webkitFullscreenEnabled: true }), true);
  assert.equal(vollbildMoeglich({}), false);
});
