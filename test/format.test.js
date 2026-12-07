import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loese } from '../src/rechnen.js';
import {
  zahl, zahl2, klammer, gleichung, text, html, gleichOderUngefaehr,
  wertText, menge, formelKarte, kb, zeileText,
} from '../src/format.js';

test('Zahlen', () => {
  assert.equal(zahl(2.5), '2,5');
  assert.equal(zahl(-3), '−3');
  assert.equal(zahl(0), '0');
  assert.equal(zahl(0.025), '0,025');
  assert.equal(zahl2(1.7808), '1,78');
  assert.equal(zahl2(-0.2808), '−0,28');
  assert.equal(zahl2(1.8), '1,80');
  assert.equal(klammer(-3), '(−3)');
  assert.equal(klammer(3), '3');
});

test('Gleichung: ±1 unsichtbar, Nullglieder fallen weg (Review Focus 2)', () => {
  assert.equal(text(gleichung(2, -3, -5)), '2x² − 3x − 5 = 0');
  assert.equal(text(gleichung(1, -3, -10)), 'x² − 3x − 10 = 0');
  assert.equal(text(gleichung(-1, 1, 0)), '−x² + x = 0');
  assert.equal(text(gleichung(1, 0, -9)), 'x² − 9 = 0');
  assert.equal(text(gleichung(3, 6, 0)), '3x² + 6x = 0');
});

test('Gleichung als HTML: Vorzeichen gehört zur Koeffizientenfarbe', () => {
  const h = html(gleichung(2, -3, -5));
  assert.ok(h.includes('<span class="ka">2</span>x²'), h);
  assert.ok(h.includes('<span class="kb">− 3</span>x'), h);
  assert.ok(h.includes('<span class="kc">− 5</span>'), h);
});

test('Bruch, Wurzel, Index', () => {
  assert.equal(text({ bruch: ['3 + 7', '4'] }), '(3 + 7) / 4');
  assert.equal(text({ bruch: ['−4 + 2', '−2'] }), '(−4 + 2) / (−2)');
  assert.equal(text({ wurzel: '49' }), '√49');
  assert.equal(text({ wurzel: '(−3)² − 4' }), '√((−3)² − 4)');
  assert.equal(text({ x: '1,2' }), 'x₁,₂');
  assert.equal(html({ bruch: ['a', 'b'] }), '<span class="frac"><span class="num">a</span><span class="den">b</span></span>');
  // Wurzelzeichen als dehnbare SVG-Form, damit der Strich immer an den Haken anschließt.
  assert.equal(
    html({ wurzel: 'r' }),
    '<span class="sqrt"><svg class="sign" aria-hidden="true" focusable="false" viewBox="0 0 10 20" preserveAspectRatio="none">'
      + '<path d="M0.5 12.5L2.8 11L5.4 19.4L9.9 0.6H10"/></svg><span class="rad">r</span></span>',
  );
  assert.equal(text({ wurzel: 'r' }), '√r');
  assert.doesNotMatch(html({ wurzel: 'r' }), /https?:/);
  assert.equal(html(kb('<b>')), '<span class="kb">&lt;b&gt;</span>');
});

test('Ergebnisse und Lösungsmenge', () => {
  assert.equal(gleichOderUngefaehr(loese(2, -3, -5).x1), '= 2,5');
  assert.equal(gleichOderUngefaehr(loese(3, -4, 1).x2), '= 1/3 ≈ 0,33');
  assert.equal(gleichOderUngefaehr(loese(2, -3, -1).x1), '≈ 1,78');
  assert.equal(wertText(loese(3, -4, 1).x2), '1/3');
  assert.equal(menge([]), 'L = { }');
  assert.equal(menge(loese(2, -3, -5).L), 'L = {−1; 2,5}');
  assert.equal(menge(loese(2, -3, -1).L), 'L = {−0,28; 1,78} (gerundet)');
  assert.equal(menge(loese(3, -4, 1).L), 'L = {1/3; 1}');
});

test('Formel-Karte markiert den richtigen Teil', () => {
  assert.equal(text(formelKarte('radikand')), 'x₁,₂ = (−b ± √(b² − 4ac)) / 2a');
  assert.ok(html(formelKarte('radikand')).includes('<span class="rad"><span class="mark">'));
  assert.ok(html(formelKarte('x')).startsWith('<span class="mark">x<sub>1,2</sub></span>'));
});

test('zeileText verbindet nur nicht-leere Teile', () => {
  assert.equal(zeileText({ links: 'D', rel: '=', rechts: '49' }), 'D = 49');
  assert.equal(zeileText({ links: '', rel: '=', rechts: '49' }), '= 49');
  assert.equal(zeileText({ links: '', rel: '', rechts: 'L = { }' }), 'L = { }');
});
