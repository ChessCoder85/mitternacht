# Mitternachtsformel-App – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eine einzelne, offline lauffähige HTML-Datei `dist/mitternacht.html`. Sie zeigt den Rechenweg der Mitternachtsformel in einem Vorführmodus (Beamer) und lässt ihn in einem Übungsmodus Schritt für Schritt üben.

**Architecture:**
- **Reiner Kern ohne DOM:** `rechnen`, `format`, `schritte`, `pruefen`, `aufgaben`, `steuerung`. Er beschreibt die sechs Schritte einmal als Daten.
- **Zwei UI-Module** (`vorfuehren`, `ueben`) zeichnen daraus mit `innerHTML`.
- **`build.mjs`** fügt ES-Module, CSS und Schriften zu einer Datei zusammen, damit sie auch per `file://` läuft.

**Tech Stack:** HTML, CSS, Vanilla JavaScript (ES-Module), Node ≥ 22 mit `node --test`, keine npm-Pakete.

**Spec:** `docs/superpowers/specs/2026-12-07-mitternachtsformel-design.md`. Der Entwurf liegt als Claude-Design-Canvas vor; die Artboards `Main`, `Vorfuehren-Keine-Loesung`, `Ueben-Schritt` und `Ueben-Geschafft` sind die visuelle Vorgabe.

## Global Constraints
- `package.json` hat **weder `dependencies` noch `devDependencies`**. Werkzeuge sind nur `node` (≥ 22), `python3` (Entwicklungs-Server) und `firefox` (Bildschirmfotos).
- Zur Laufzeit gibt es **keine Anfrage nach außen**: keine CDN-Links, keine Google-Fonts-URL, kein `fetch`.
- `rechnen.js`, `format.js`, `schritte.js`, `pruefen.js`, `aufgaben.js` und `steuerung.js` greifen **nicht auf `document` oder `window`** zu.
- **Modul-Konvention** (für `build.mjs`):
  - Importe einzeilig als `import { x, y } from './datei.js';`
  - Exporte nur als `export function`, `export const` oder `export class`
  - Namen auf oberster Ebene sind über **alle** Module eindeutig.
- **Schreibweise:**
  - Dezimalkomma, Mengen mit „; “ getrennt
  - Minus „−“ (U+2212), Malpunkt „ · “, Folgepfeil „⇒“, ungefähr „≈“
  - Eingesetzte negative Zahlen stehen in Klammern.
  - Koeffizient ±1 wird nicht geschrieben; Glieder mit 0 entfallen.
  - Bezeichnung x₁,₂
- **Gerundete Werte:** 2 Nachkommastellen (kaufmännisch). Eingaben werden mit Toleranz 0,01 verglichen; ganzzahlige und abbrechende Werte müssen exakt stimmen.
- **Sprache:** Oberfläche Deutsch; Code-Bezeichner Deutsch wie in diesem Plan.
- **Gestaltungswerte** (Farben, Größen, Schrift Atkinson Hyperlegible 400/700): wie in der Spec-Tabelle „Gestaltungswerte“.
- **Ziel:** aktuelles Firefox auf Ubuntu 22.04; `dist/mitternacht.html` muss per Doppelklick (`file://`) laufen.

## Review Focus
1. **Negatives a** (−x² + 4x − 3 = 0): Der Nenner erscheint als (−2), x₁ > x₂ ist erlaubt, L bleibt aufsteigend sortiert → Tests in Task 1 und Task 3.
2. **b = 0 oder c = 0 im Vorführmodus** (x² − 9 = 0, 3x² + 6x = 0): Die Gleichung erscheint ohne Nullglied. Beim Einsetzen bleibt das Schema erhalten, also „−0“ bzw. „· 0“ → Tests in Task 2 und Task 3.
3. **Schülereingaben mit Leerzeichen, „+5“, „5,“, Gedankenstrich „–3“, doppeltem Minus:** Werden sie gelesen oder sauber abgelehnt? → Tests in Task 4.
4. **Tastendruck, während ein Eingabefeld im Vorführmodus den Fokus hat:** Leertaste und Pfeile dürfen nicht weiterschalten → Test in Task 7.
5. **D = 0:** Im Übungsmodus gibt es nur ein Feld x. Vorführmodus „x = 4 / 2 = 2“, L mit einem Element → Tests in Task 3 und Task 4.

---

### Task 1: Rechenkern

**Files:**
- Create: `package.json`, `.gitignore`, `src/rechnen.js`
- Test: `test/rechnen.test.js`

**Interfaces:**
- Produces:
  - `ggT(a: number, b: number): number` – größter gemeinsamer Teiler von |a| und |b|; `ggT(0, n) = |n|`
  - `kuerze(z: number, n: number): {z, n}` – gekürzt, n > 0
  - `istAbbrechend(n: number): boolean` – n > 0 hat nur die Primfaktoren 2 und 5
  - `runde2(x: number): number` – kaufmännisch auf 2 Stellen, symmetrisch für negative Zahlen
  - `loese(a, b, c): Loesung` – wirft `Error('a darf nicht 0 sein')` bei a = 0
  - `Zahl = { wert: number, bruch: {z, n} | null }` – `bruch` ist gesetzt, wenn der Wert rational ist (D Quadratzahl), sonst `null`
  - `Loesung = { a, b, c, b2, vierAC, D, fall: 'zwei'|'eine'|'keine', wurzel: Zahl|null, x1: Zahl|null, x2: Zahl|null, L: Zahl[] }`
    - x1 = (−b + √D)/(2a), x2 = (−b − √D)/(2a)
    - fall 'eine': x2 = null
    - fall 'keine': wurzel = x1 = x2 = null
    - L aufsteigend nach `wert`

- [ ] **Step 1: Projekt anlegen**
  - `package.json`: `{"name":"mitternacht","private":true,"type":"module","scripts":{"test":"node --test","build":"node build.mjs","dev":"python3 -m http.server 8000 -d src"}}`
  - `.gitignore`: `dist/` und `.screenshots/`

- [ ] **Step 2: Failing tests schreiben** (`test/rechnen.test.js`)

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ggT, kuerze, istAbbrechend, runde2, loese } from '../src/rechnen.js';

const werte = (L) => L.map((z) => z.wert);

test('kuerze und ggT', () => {
  assert.equal(ggT(12, -18), 6);
  assert.deepEqual(kuerze(2, 6), { z: 1, n: 3 });
  assert.deepEqual(kuerze(4, -6), { z: -2, n: 3 });
  assert.deepEqual(kuerze(0, 5), { z: 0, n: 1 });
});

test('istAbbrechend', () => {
  for (const n of [1, 2, 4, 5, 20]) assert.equal(istAbbrechend(n), true);
  for (const n of [3, 6, 12]) assert.equal(istAbbrechend(n), false);
});

test('runde2 kaufmännisch und symmetrisch', () => {
  assert.equal(runde2(1.7808), 1.78);
  assert.equal(runde2(-0.2808), -0.28);
  assert.equal(runde2(2.345), 2.35);
  assert.equal(runde2(-2.345), -2.35);
});

test('zwei glatte Lösungen: 2x² − 3x − 5 = 0', () => {
  const l = loese(2, -3, -5);
  assert.equal(l.b2, 9); assert.equal(l.vierAC, -40); assert.equal(l.D, 49);
  assert.equal(l.fall, 'zwei');
  assert.deepEqual(l.wurzel, { wert: 7, bruch: { z: 7, n: 1 } });
  assert.deepEqual(l.x1, { wert: 2.5, bruch: { z: 5, n: 2 } });
  assert.deepEqual(l.x2, { wert: -1, bruch: { z: -1, n: 1 } });
  assert.deepEqual(werte(l.L), [-1, 2.5]);
});

test('eine Lösung: x² − 4x + 4 = 0', () => {
  const l = loese(1, -4, 4);
  assert.equal(l.fall, 'eine'); assert.equal(l.x1.wert, 2); assert.equal(l.x2, null);
  assert.deepEqual(werte(l.L), [2]);
});

test('keine Lösung: x² + 2x + 5 = 0', () => {
  const l = loese(1, 2, 5);
  assert.equal(l.D, -16); assert.equal(l.fall, 'keine');
  assert.equal(l.wurzel, null); assert.deepEqual(l.L, []);
});

test('rationale, nicht abbrechende Lösung: 3x² − 4x + 1 = 0', () => {
  const l = loese(3, -4, 1);
  assert.deepEqual(l.x2.bruch, { z: 1, n: 3 });
  assert.deepEqual(l.L.map((z) => z.bruch), [{ z: 1, n: 3 }, { z: 1, n: 1 }]);
});

test('irrationale Lösungen: 2x² − 3x − 1 = 0', () => {
  const l = loese(2, -3, -1);
  assert.equal(l.D, 17); assert.equal(l.wurzel.bruch, null);
  assert.ok(Math.abs(l.x1.wert - 1.7808) < 1e-4); assert.equal(l.x1.bruch, null);
  assert.ok(Math.abs(l.x2.wert + 0.2808) < 1e-4);
});

test('negatives a: −x² + 4x − 3 = 0 (Review Focus 1)', () => {
  const l = loese(-1, 4, -3);
  assert.equal(l.x1.wert, 1); assert.equal(l.x2.wert, 3);
  assert.deepEqual(werte(l.L), [1, 3]);
});

test('a = 0 wird abgelehnt', () => {
  assert.throws(() => loese(0, 1, 1), /a darf nicht 0 sein/);
});
```

- [ ] **Step 3: Tests laufen lassen** – `node --test test/rechnen.test.js` → FAIL (Modul fehlt)
- [ ] **Step 4: `src/rechnen.js` implementieren** (Signaturen oben)
  - Ist D eine Quadratzahl, rechnet x1/x2 ganzzahlig über `kuerze(−b ± s, 2a)`; `wert = z / n`.
  - Sonst `Math.sqrt` und `bruch: null`.
  - `runde2`: `Math.sign(x) * Math.round(Math.abs(x) * 100 + 1e-9) / 100`
- [ ] **Step 5: Tests laufen lassen** – `npm test` → alle PASS
- [ ] **Step 6: Commit** – `git add package.json .gitignore src/rechnen.js test/rechnen.test.js && git commit -m "Rechenkern der Mitternachtsformel"`

---

### Task 2: Schreibweise und Formel-Terme

**Files:**
- Create: `src/format.js`
- Test: `test/format.test.js`

**Interfaces:**
- Consumes: `istAbbrechend`, `runde2`, `Zahl` aus Task 1
- Produces:
  - **Konstanten:** `MINUS = '−'`, `MAL = ' · '`, `FOLGT = '⇒'`, `UNGEFAEHR = '≈'`, `INDEX_12 = '1,2'`, `GERUNDET = '(gerundet)'`. Eine Korrektur der Schreibweise ändert nur diese Zeilen.
  - **Datentyp `Term`:**
    - `string`
    - `Term[]` (aneinandergereiht)
    - `{ k: 'a'|'b'|'c', t: Term }` (Koeffizientenfarbe)
    - `{ bruch: [Term, Term] }`
    - `{ wurzel: Term }`
    - `{ mark: Term }` (gelbe Markierung)
    - `{ x: string }` (x mit Index, `''` = ohne Index)
  - **Renderer:**
    - `html(t: Term): string` – Strings werden HTML-escaped.
      - `{k:'a'}` → `<span class="ka">…</span>` (ebenso `kb`, `kc`)
      - Bruch → `<span class="frac"><span class="num">Z</span><span class="den">N</span></span>`
      - Wurzel → `<span class="sqrt"><span class="sign">√</span><span class="rad">R</span></span>`
      - `{mark}` → `<span class="mark">…</span>`
      - `{x:'1,2'}` → `x<sub>1,2</sub>`
    - `text(t: Term): string` – Klartext für Tests und `aria-label`.
      - Bruch → `Z / N`; jede Seite steht in Klammern, wenn ihr Text ein Leerzeichen enthält oder mit „−“ beginnt.
      - Wurzel → `√R`, in Klammern wie beim Bruch.
      - `{x:'1,2'}` → `x₁,₂`
  - **Zahlen:**
    - `zahl(x: number): string` – exakt, höchstens 6 Nachkommastellen, Nullen am Ende entfernt
    - `zahl2(x: number): string` – immer 2 Nachkommastellen
    - `klammer(x: number): string` – negative Zahl in Klammern
  - **Koeffizienten-Kürzel:** `ka(t)`, `kb(t)`, `kc(t)` → `{k, t}`
  - **Bausteine:**
    - `gleichung(a, b, c): Term`
    - `gleichOderUngefaehr(z: Zahl): string` → `'= 2,5'` | `'= 1/3 ≈ 0,33'` | `'≈ 1,78'`
    - `wertText(z: Zahl): string` → `'2,5'` | `'1/3'` | `'1,78'`
    - `menge(L: Zahl[]): string`. *Entscheidung des Erbauers:* Rationale, nicht abbrechende Werte stehen in L exakt als Bruch. „(gerundet)“ erscheint nur bei irrationalen Werten.
    - `formelKarte(markierung: 'koeffizienten'|'formel'|'radikand'|'bruch'|'x'): Term`
    - `zeileText(z: {links: Term, rel: string, rechts: Term}): string` – die nicht-leeren Teile, mit Leerzeichen verbunden

- [ ] **Step 1: Failing tests schreiben** (`test/format.test.js`)

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loese } from '../src/rechnen.js';
import { zahl, zahl2, klammer, gleichung, text, html, gleichOderUngefaehr, wertText, menge, formelKarte, kb } from '../src/format.js';

test('Zahlen', () => {
  assert.equal(zahl(2.5), '2,5'); assert.equal(zahl(-3), '−3'); assert.equal(zahl(0), '0');
  assert.equal(zahl(0.025), '0,025');
  assert.equal(zahl2(1.7808), '1,78'); assert.equal(zahl2(-0.2808), '−0,28'); assert.equal(zahl2(1.8), '1,80');
  assert.equal(klammer(-3), '(−3)'); assert.equal(klammer(3), '3');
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
  assert.ok(h.includes('<span class="ka">2</span>x²'));
  assert.ok(h.includes('<span class="kb">− 3</span>x'));
  assert.ok(h.includes('<span class="kc">− 5</span>'));
});

test('Bruch, Wurzel, Index', () => {
  assert.equal(text({ bruch: ['3 + 7', '4'] }), '(3 + 7) / 4');
  assert.equal(text({ bruch: ['−4 + 2', '−2'] }), '(−4 + 2) / (−2)');
  assert.equal(text({ wurzel: '49' }), '√49');
  assert.equal(text({ wurzel: '(−3)² − 4' }), '√((−3)² − 4)');
  assert.equal(text({ x: '1,2' }), 'x₁,₂');
  assert.equal(html({ bruch: ['a', 'b'] }), '<span class="frac"><span class="num">a</span><span class="den">b</span></span>');
  assert.equal(html({ wurzel: 'r' }), '<span class="sqrt"><span class="sign">√</span><span class="rad">r</span></span>');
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
```

- [ ] **Step 2: Tests laufen lassen** – `node --test test/format.test.js` → FAIL
- [ ] **Step 3: `src/format.js` implementieren** (Signaturen und Ausgaben oben)
  - In `gleichung` steht das Vorzeichen innerhalb der Koeffizientenspanne: `kb('− 3')`. Bei a = −1 ist es `ka('−')`.
  - `formelKarte`:
    - `'koeffizienten'` markiert die Buchstaben a, b, c einzeln.
    - `'formel'` markiert alles rechts vom „=“.
    - `'bruch'` markiert den Bruch.
- [ ] **Step 4: Tests laufen lassen** – `npm test` → alle PASS
- [ ] **Step 5: Commit** – `git add src/format.js test/format.test.js && git commit -m "Schreibweise und Formel-Terme"`

---

### Task 3: Die sechs Schritte als Daten

**Files:**
- Create: `src/schritte.js`
- Test: `test/schritte.test.js`

**Interfaces:**
- Consumes: `loese` (Task 1); `Term`, `zeileText`, Bausteine aus Task 2
- Produces:
  - `SCHRITT_NAMEN = ['Ablesen', 'Einsetzen', 'Diskriminante', 'Anzahl', 'x berechnen', 'Lösungsmenge']`
  - `schritte(a, b, c): Schritt[]` – immer 6 Einträge
  - `Schritt = { nr, name, titel, zeilen: Zeile[], erklaerung: string, markierung, entfaellt: boolean, abfrage: Abfrage|null }`
  - `Zeile = { links: Term, rel: '='|'≈'|'⇒'|'', rechts: Term }`
  - `Abfrage` ist eines von:
    - `{ typ: 'felder', felder: Feld[] }`
    - `{ typ: 'bestaetigen' }`
    - `{ typ: 'wahl', optionen: [{id:'zwei', text:'2 Lösungen'}, {id:'eine', text:'1 Lösung'}, {id:'keine', text:'keine Lösung'}], soll: fall }`
    - `{ typ: 'abschluss' }`
  - `Feld = { id: string, label: Term, soll: number, toleranz: 0 | 0.01 }`. Die Toleranz ist 0, wenn der Sollwert rational und abbrechend ist, sonst 0.01.
  - **Feld-IDs und Markierungen je Schritt:**

    | Schritt | Feld-IDs | Markierung |
    |---|---|---|
    | 1 | `a`, `b`, `c` | `koeffizienten` |
    | 2 | – (`bestaetigen`) | `formel` |
    | 3 | `b2`, `vierAC`, `D` | `radikand` |
    | 4 | – (`wahl`) | `radikand` |
    | 5 | D > 0: `wurzelD`, `x1`, `x2`; D = 0: nur `x`; D < 0: `entfaellt: true`, `abfrage: null` | `bruch` |
    | 6 | – (`abschluss`) | `x` |

  - `naechster(liste: Schritt[], nr: number): number|null` und `vorheriger(liste, nr): number|null` überspringen entfallene Schritte; am Rand geben sie `null` zurück.
- **Titel:**
  1. „a, b und c ablesen“
  2. „In die Formel einsetzen“
  3. „Diskriminante berechnen“
  4. „Anzahl der Lösungen“
  5. „x₁ und x₂ berechnen“ (D = 0: „x berechnen“)
  6. „Lösungsmenge“

  Die Erklärtexte formuliert der Erbauer, im Ton des Entwurfs (ein bis zwei Sätze).

- [ ] **Step 1: Failing tests schreiben** (`test/schritte.test.js`)

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { schritte, naechster, vorheriger } from '../src/schritte.js';
import { zeileText } from '../src/format.js';

const zeilen = (s) => s.zeilen.map(zeileText);

test('2x² − 3x − 5 = 0: Rechenwege', () => {
  const s = schritte(2, -3, -5);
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
  assert.equal(s[3].abfrage.soll, 'zwei');
  assert.deepEqual(s[4].abfrage.felder.map((f) => [f.id, f.soll, f.toleranz]), [['wurzelD', 7, 0], ['x1', 2.5, 0], ['x2', -1, 0]]);
  assert.equal(s[5].abfrage.typ, 'abschluss');
});

test('irrational: gerundete Zeilen und Toleranz 0,01', () => {
  const s = schritte(2, -3, -1);
  assert.deepEqual(zeilen(s[4]), ['√D = √17 ≈ 4,12', 'x₁ = (3 + √17) / 4 ≈ 1,78', 'x₂ = (3 − √17) / 4 ≈ −0,28']);
  assert.ok(s[4].abfrage.felder.every((f) => f.toleranz === 0.01));
});

test('rational, nicht abbrechend: 3x² − 4x + 1 = 0', () => {
  assert.equal(zeilen(schritte(3, -4, 1)[4]).at(-1), 'x₂ = (4 − 2) / 6 = 1/3 ≈ 0,33');
});

test('D = 0: ein Feld x (Review Focus 5)', () => {
  const s = schritte(1, -4, 4);
  assert.deepEqual(zeilen(s[4]), ['x = 4 / 2 = 2']);
  assert.deepEqual(s[4].abfrage.felder.map((f) => f.id), ['x']);
  assert.deepEqual(zeilen(s[5]), ['L = {2}']);
});

test('D < 0: Schritt 5 entfällt, Navigation springt', () => {
  const s = schritte(1, 2, 5);
  assert.equal(s[4].entfaellt, true); assert.equal(s[4].abfrage, null);
  assert.deepEqual(zeilen(s[3]), ['D = −16 < 0', '⇒ keine Lösung']);
  assert.deepEqual(zeilen(s[5]), ['L = { }']);
  assert.equal(naechster(s, 4), 6); assert.equal(vorheriger(s, 6), 4);
  assert.equal(naechster(s, 6), null); assert.equal(vorheriger(s, 1), null);
});

test('negatives a und Nullglieder (Review Focus 1 und 2)', () => {
  assert.equal(zeilen(schritte(-1, 4, -3)[4])[1], 'x₁ = (−4 + 2) / (−2) = 1');
  assert.equal(zeilen(schritte(1, 0, -9)[1]).at(-1), '= (−0 ± √(0² − 4 · 1 · (−9))) / (2 · 1)');
  assert.deepEqual(zeilen(schritte(1, 0, -9)[0]), ['a = 1', 'b = 0', 'c = −9']);
});
```

- [ ] **Step 2: Tests laufen lassen** – `node --test test/schritte.test.js` → FAIL
- [ ] **Step 3: `src/schritte.js` implementieren** (Signaturen oben)
  - Eingesetzte Zahlen sind farbig (`ka`, `kb`, `kc`) und folgen der Klammerregel aus Task 2.
  - In Schritt 5 steht im Zähler der ausgerechnete Wert von −b, im Nenner der von 2a.
  - Schritt 2 hat zwei Zeilen: die allgemeine Formel, dann die eingesetzte.
- [ ] **Step 4: Tests laufen lassen** – `npm test` → alle PASS
- [ ] **Step 5: Commit** – `git add src/schritte.js test/schritte.test.js && git commit -m "Die sechs Schritte als Daten"`

---

### Task 4: Eingaben prüfen und Hinweise

**Files:**
- Create: `src/pruefen.js`
- Test: `test/pruefen.test.js`

**Interfaces:**
- Consumes: `Schritt`, `Feld` (Task 3); `Loesung` (Task 1); `zahl`, `zahl2`, `klammer` (Task 2)
- Produces:
  - `parseZahl(eingabe: string): number|null`
    - Minus darf „-“, „−“ oder „–“ sein, Komma „,“ oder „.“.
    - Ein führendes „+“ ist erlaubt, Leerzeichen werden ignoriert.
    - Sonst nur Ziffern; sonst `null`.
  - `leseKoeffizienten(a: string, b: string, c: string): {ok: true, a, b, c} | {ok: false, fehler: string}`
    - erlaubt sind ganze Zahlen von −99 bis 99
    - Fehlertexte: `'Bitte nur ganze Zahlen von −99 bis 99 eingeben'` und `'Keine quadratische Gleichung (a ≠ 0)'`
  - `pruefeFelder(schritt: Schritt, eingaben: Record<string,string>, loesung: Loesung): { richtig: boolean, felder: Record<string,'richtig'|'falsch'|'folgefehler'|'leer'>, hinweis: string|null, folgefehlerText: Record<string,string> }`
  - `pruefeWahl(schritt: Schritt, wahl: string, loesung: Loesung): { richtig: boolean, hinweis: string|null }`
  - `sollEingaben(schritt: Schritt): Record<string,string>` – für „Lösung zeigen“: abbrechende Werte mit `zahl`, sonst `zahl2`
- **Regeln:**
  - **Vergleich:** `|e − soll| ≤ toleranz + 1e-9`.
  - **Fehlerbilder in Schritt 1** gelten für alle drei Felder. Ein Vorzeichenfehler bei c ergibt also `'Das Vorzeichen gehört zur Zahl: c = −5.'`.
  - **„Unsichtbare 1“:** Ist a = ±1 und die Eingabe falsch, lautet der Hinweis `'Steht vor x² keine Zahl, ist a = 1.'` (bzw. `… kein Zahlzeichen außer −, ist a = −1.`).
  - **x1/x2:** Die Zuordnung zu den Sollwerten wird so gewählt, dass die meisten Felder passen; damit ist die Reihenfolge egal.
  - **Hinweis:** Er kommt vom ersten Feld (in Feldreihenfolge), das weder `richtig` noch `folgefehler` ist.
    - `leer` → `'Bitte eine Zahl eingeben.'`
    - erkanntes Fehlerbild → dessen Text
    - sonst → `'Noch nicht richtig. Rechne den Schritt noch einmal nach.'`
  - **Folgefehler** (`folgefehlerText`):
    - D passt zu den eigenen Werten b2_e − vierAC_e, und b2 oder vierAC ist falsch → `'Folgefehler: stimmt, sobald b² stimmt'` bzw. `… sobald 4 · a · c stimmt`.
    - x-Werte passen zu (−b ± w_e)/(2a), mit eigenem, falschem w_e, bei Toleranz 0,01 → `'Folgefehler: stimmt, sobald √D stimmt'`.

- [ ] **Step 1: Failing tests schreiben** (`test/pruefen.test.js`)

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loese } from '../src/rechnen.js';
import { schritte } from '../src/schritte.js';
import { parseZahl, leseKoeffizienten, pruefeFelder, pruefeWahl, sollEingaben } from '../src/pruefen.js';

const pruefe = (abc, nr, eingaben) => pruefeFelder(schritte(...abc)[nr - 1], eingaben, loese(...abc));

test('parseZahl (Review Focus 3)', () => {
  for (const [e, w] of [[' −3 ', -3], ['-3', -3], ['–3', -3], ['2,5', 2.5], ['2.5', 2.5], ['+5', 5], ['5,', 5]]) assert.equal(parseZahl(e), w, e);
  for (const e of ['', 'abc', '−', '--3', '1e3', '2,5,1']) assert.equal(parseZahl(e), null, e);
});

test('leseKoeffizienten', () => {
  assert.deepEqual(leseKoeffizienten('2', '-3', '-5'), { ok: true, a: 2, b: -3, c: -5 });
  assert.deepEqual(leseKoeffizienten('0', '1', '1'), { ok: false, fehler: 'Keine quadratische Gleichung (a ≠ 0)' });
  for (const a of ['2,5', '100', '']) assert.equal(leseKoeffizienten(a, '1', '1').fehler, 'Bitte nur ganze Zahlen von −99 bis 99 eingeben');
});

test('Schritt 1: Fehlerbilder', () => {
  assert.equal(pruefe([2, -3, -5], 1, { a: '2', b: '-3', c: '-5' }).richtig, true);
  const v = pruefe([2, -3, -5], 1, { a: '2', b: '3', c: '-5' });
  assert.equal(v.felder.b, 'falsch'); assert.equal(v.hinweis, 'Das Vorzeichen gehört zur Zahl: b = −3.');
  assert.equal(pruefe([2, -3, -5], 1, { a: '2', b: '-5', c: '-3' }).hinweis, 'b steht vor dem x, c ist die Zahl ohne x.');
  assert.equal(pruefe([1, -3, -10], 1, { a: '0', b: '-3', c: '-10' }).hinweis, 'Steht vor x² keine Zahl, ist a = 1.');
  const leer = pruefe([2, -3, -5], 1, { a: '2', b: '', c: '-5' });
  assert.equal(leer.felder.b, 'leer'); assert.equal(leer.hinweis, 'Bitte eine Zahl eingeben.');
});

test('Schritt 3: Quadrat, Vorzeichen, Folgefehler', () => {
  const v = pruefe([1, -3, -10], 3, { b2: '-9', vierAC: '-40', D: '31' });
  assert.deepEqual(v.felder, { b2: 'falsch', vierAC: 'richtig', D: 'folgefehler' });
  assert.equal(v.hinweis, '(−3)² = (−3) · (−3) = 9. Minus mal Minus ergibt Plus, ein Quadrat ist nie negativ.');
  assert.equal(v.folgefehlerText.D, 'Folgefehler: stimmt, sobald b² stimmt');
  const w = pruefe([2, -3, -5], 3, { b2: '9', vierAC: '40', D: '-31' });
  assert.equal(w.hinweis, 'Achte auf das Vorzeichen: 4 · 2 · (−5) = −40.'); assert.equal(w.felder.D, 'folgefehler');
  assert.equal(pruefe([2, -3, -5], 3, { b2: '9', vierAC: '-40', D: '-31' }).hinweis, 'D = b² − 4ac: 4ac wird abgezogen. 9 − (−40) = 9 + 40 = 49.');
});

test('Schritt 4: Anzahl', () => {
  const s = schritte(2, -3, -5)[3];
  assert.equal(pruefeWahl(s, 'zwei', loese(2, -3, -5)).richtig, true);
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
});

test('Schritt 5 bei D = 0 (Review Focus 5) und Lösung zeigen', () => {
  assert.equal(pruefe([1, -4, 4], 5, { x: '2' }).richtig, true);
  assert.deepEqual(sollEingaben(schritte(2, -3, -1)[4]), { wurzelD: '4,12', x1: '1,78', x2: '−0,28' });
});
```

- [ ] **Step 2: Tests laufen lassen** – `node --test test/pruefen.test.js` → FAIL
- [ ] **Step 3: `src/pruefen.js` implementieren** (Regeln und Texte oben; die Zahlen in Hinweisen kommen immer aus der aktuellen `loesung`)
- [ ] **Step 4: Tests laufen lassen** – `npm test` → alle PASS
- [ ] **Step 5: Commit** – `git add src/pruefen.js test/pruefen.test.js && git commit -m "Eingaben prüfen mit gezielten Hinweisen"`

---

### Task 5: Zufallsaufgaben

**Files:**
- Create: `src/aufgaben.js`
- Test: `test/aufgaben.test.js`

**Interfaces:**
- Consumes: `loese`, `istAbbrechend`, `runde2` (Task 1)
- Produces:
  - `A_WERTE = [-4, -3, -2, -1, 1, 2, 3, 4, 5]`
  - `mulberry32(seed: number): () => number` – deterministisch, Werte aus [0, 1)
  - `schluessel(a, b, c): string` → `'a,b,c'`
  - `erzeugeAufgabe(zufall: () => number, ausschliessen: Set<string> = new Set()): { a, b, c, art: 'glatt'|'gerundet'|'doppelt'|'keine' }`
- **Art nach `zufall()`:**
  - < 0,4 → `glatt`: k(q₁x − p₁)(q₂x − p₂) mit q ∈ {1, 2}, verschiedene Lösungen
  - < 0,6 → `gerundet`: D > 0, aber keine Quadratzahl
  - < 0,8 → `doppelt`: k(qx − p)²
  - sonst → `keine`: D < 0
- **Für jede Art gilt:** a ∈ `A_WERTE`, b, c ≠ 0, |b|, |c| ≤ 20, `schluessel` nicht in `ausschliessen`. Passt ein Wurf nicht, wird **innerhalb derselben Art** erneut gewürfelt. Die Art wird nicht neu gewählt, sonst verschiebt sich die Verteilung.

- [ ] **Step 1: Failing tests schreiben** (`test/aufgaben.test.js`)

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { erzeugeAufgabe, mulberry32, schluessel, A_WERTE } from '../src/aufgaben.js';
import { loese, istAbbrechend, runde2 } from '../src/rechnen.js';

const N = 10000;
const aufgaben = (() => { const z = mulberry32(42); return Array.from({ length: N }, () => erzeugeAufgabe(z)); })();

test('Bereiche', () => {
  for (const { a, b, c } of aufgaben) {
    assert.ok(A_WERTE.includes(a)); assert.ok(b !== 0 && c !== 0);
    assert.ok(Math.abs(b) <= 20 && Math.abs(c) <= 20);
  }
});

test('Art passt zur Rechnung, nie nicht-abbrechende Brüche', () => {
  for (const t of aufgaben) {
    const l = loese(t.a, t.b, t.c);
    const erwartet = { glatt: 'zwei', gerundet: 'zwei', doppelt: 'eine', keine: 'keine' }[t.art];
    assert.equal(l.fall, erwartet, schluessel(t.a, t.b, t.c));
    if (t.art === 'gerundet') assert.equal(l.wurzel.bruch, null);
    for (const z of l.L) assert.ok(z.bruch === null || istAbbrechend(z.bruch.n), schluessel(t.a, t.b, t.c));
  }
});

test('Verteilung ±3 Prozentpunkte', () => {
  const anteil = (art) => aufgaben.filter((t) => t.art === art).length / N;
  for (const [art, soll] of [['glatt', 0.4], ['gerundet', 0.2], ['doppelt', 0.2], ['keine', 0.2]]) assert.ok(Math.abs(anteil(art) - soll) <= 0.03, art);
});

test('Toleranz 0,01 deckt den Weg über gerundetes √D ab', () => {
  for (const t of aufgaben.filter((t) => t.art === 'gerundet')) {
    const l = loese(t.a, t.b, t.c); const w = runde2(Math.sqrt(l.D));
    for (const [z, s] of [[l.x1, w], [l.x2, -w]]) assert.ok(Math.abs(runde2((-t.b + s) / (2 * t.a)) - z.wert) <= 0.01);
  }
});

test('keine Wiederholung bei ausschliessen', () => {
  const z = mulberry32(7); const gesehen = new Set();
  for (let i = 0; i < 200; i++) { const t = erzeugeAufgabe(z, gesehen); const k = schluessel(t.a, t.b, t.c); assert.ok(!gesehen.has(k)); gesehen.add(k); }
});
```

- [ ] **Step 2: Tests laufen lassen** – `node --test test/aufgaben.test.js` → FAIL
- [ ] **Step 3: `src/aufgaben.js` implementieren** (Regeln oben; p aus −6 … 6 genügt für die Bereiche)
- [ ] **Step 4: Tests laufen lassen** – `npm test` → alle PASS
- [ ] **Step 5: Commit** – `git add src/aufgaben.js test/aufgaben.test.js && git commit -m "Zufallsaufgaben"`

---

### Task 6: Build, Gerüst, Schriften und Grundlayout

**Files:**
- Create:
  - `build.mjs`
  - `src/index.html`, `src/app.css`, `src/main.js`
  - `src/fonts/AtkinsonHyperlegible-Regular.woff2`, `src/fonts/AtkinsonHyperlegible-Bold.woff2`, `src/fonts/OFL.txt`
- Test: `test/build.test.js`

**Interfaces:**
- Consumes: alle Module unter `src/`
- Produces:
  - `baueSkript(srcDir: string, einstieg = 'main.js'): Promise<string>` liefert ein klassisches Skript `(() => { 'use strict'; … })();`.
    - Module stehen in Abhängigkeitsreihenfolge, ermittelt aus den Importzeilen.
    - `import`-Zeilen werden entfernt, `export ` vor `function|const|class` gestrichen.
    - Kommt ein Name auf oberster Ebene doppelt vor, wird mit `Error` abgebrochen; die Meldung nennt den Namen.
  - `baue({ srcDir = 'src', outFile = 'dist/mitternacht.html' } = {}): Promise<string>` – schreibt und liefert das HTML. Dabei werden ersetzt:
    - `<link rel="stylesheet" href="app.css">` → `<style>` mit dem CSS; `url('fonts/X.woff2')` wird zu `url(data:font/woff2;base64,…)`
    - `<script type="module" src="main.js"></script>` → `<script>` mit dem Skript
  - Aufruf von der Kommandozeile (`node build.mjs`) ruft `baue()` auf.
  - **`src/index.html`:**
    - `<html lang="de">`, Titel „Mitternachtsformel“
    - Kopfzeile wie im Entwurf: Wortmarke, Reiter „Vorführen | Üben“ als `<button aria-pressed>`, rechts ein Platz für den Modus-Knopf
    - `<main>` mit `<section id="vorfuehren">` und `<section id="ueben" hidden>`
  - **`src/main.js`:** schaltet die Reiter um. Die Modi selbst kommen in Task 7 und 8.
  - **`src/app.css`:**
    - Gestaltungswerte der Spec als CSS-Variablen
    - `@font-face` für 400/700
    - Klassen `.ka .kb .kc .frac .num .den .sqrt .sign .rad .mark` wie im Entwurf (`.mark` mit Hintergrund #FFF1B8)
    - Kopfzeile, Knöpfe (min. 44 px, Hauptknopf 52 px)

- [ ] **Step 1: Schriften holen.** Woff2 nur als Datei ablegen, nicht ausführen.
  - CSS-Antwort von `https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&display=swap` mit Browser-User-Agent abrufen.
  - Aus den Blöcken `/* latin */` die woff2-URLs für 400 und 700 nach `src/fonts/` laden.
  - `OFL.txt` aus `https://raw.githubusercontent.com/google/fonts/main/ofl/atkinsonhyperlegible/OFL.txt` laden.
  - Prüfen: `file src/fonts/*.woff2` meldet „Web Open Font Format (Version 2)“.
- [ ] **Step 2: Failing tests schreiben** (`test/build.test.js`)

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { baue, baueSkript } from '../build.mjs';

const ausgabe = join(tmpdir(), 'mitternacht-test.html');

test('eine Datei ohne externe Quellen', async () => {
  const h = await baue({ srcDir: 'src', outFile: ausgabe });
  assert.ok(h.includes('<title>Mitternachtsformel</title>'));
  assert.ok(h.includes('data:font/woff2;base64,'));
  assert.doesNotMatch(h, /(src|href)=["']?https?:/i);
  assert.doesNotMatch(h, /url\(["']?https?:/i);
  assert.doesNotMatch(h, /type="module"/);
});

test('Skript kompiliert und enthält keine import/export-Zeilen', async () => {
  const s = await baueSkript('src');
  assert.doesNotMatch(s, /^\s*(import|export)\s/m);
  new vm.Script(s); // wirft bei Syntaxfehlern
});

test('doppelte Namen brechen den Build ab', async () => {
  const d = await mkdtemp(join(tmpdir(), 'mn-'));
  await writeFile(join(d, 'main.js'), "import { doppelt } from './x.js';\nfunction doppelt() {}\n");
  await writeFile(join(d, 'x.js'), 'export function doppelt() {}\n');
  await assert.rejects(baueSkript(d), /doppelt/);
});
```

- [ ] **Step 3: Tests laufen lassen** – `node --test test/build.test.js` → FAIL
- [ ] **Step 4: `build.mjs`, `src/index.html`, `src/app.css`, `src/main.js` implementieren** (Interfaces oben)
- [ ] **Step 5: Tests laufen lassen** – `npm test` → alle PASS
- [ ] **Step 6: Sichtprüfung.**
  - `npm run build`
  - `firefox --headless --no-remote --profile "$(mktemp -d -p ~/.cache)" --screenshot "$PWD/.screenshots/geruest.png" --window-size=1366,768 "file://$PWD/dist/mitternacht.html"`
  - Das Bild ansehen: Kopfzeile mit Reitern in Atkinson Hyperlegible.
  - Snap-Firefox darf nur ins Home-Verzeichnis schreiben, deshalb liegt `.screenshots/` im Projekt.
- [ ] **Step 7: Commit** – `git add build.mjs src/index.html src/app.css src/main.js src/fonts test/build.test.js && git commit -m "Build zu einer Datei, Gerüst und Schriften"`

---

### Task 7: Vorführmodus

**Files:**
- Create: `src/steuerung.js`, `src/vorfuehren.js`
- Modify: `src/main.js`, `src/app.css`
- Test: `test/steuerung.test.js`

**Interfaces:**
- Consumes:
  - `schritte`, `naechster`, `vorheriger`, `SCHRITT_NAMEN` (Task 3)
  - `html`, `text`, `gleichung`, `formelKarte` (Task 2)
  - `leseKoeffizienten` (Task 4)
  - `erzeugeAufgabe` (Task 5)
- Produces:
  - `tasteZuAktion(taste: string, inEingabe: boolean): 'weiter'|'zurueck'|null`
    - weiter: `ArrowRight`, `ArrowDown`, `PageDown`, `' '`
    - zurück: `ArrowLeft`, `ArrowUp`, `PageUp`
    - immer `null`, wenn `inEingabe` wahr ist
  - `leseHash(hash: string): {modus: 'vorfuehren', a, b, c, schritt} | {modus: 'ueben'} | null`
    - Format `#vorfuehren=a,b,c,schritt` (Schritt 1–6, a ≠ 0, |a|, |b|, |c| ≤ 99) oder `#ueben`
    - sonst `null`
  - `starteVorfuehren(wurzel: HTMLElement, { zufall: () => number, start?: {a, b, c, schritt} }): void`
    - Startgleichung ohne `start`: 2x² − 3x − 5 = 0, Schritt 1

- [ ] **Step 1: Failing tests schreiben** (`test/steuerung.test.js`)

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tasteZuAktion, leseHash } from '../src/steuerung.js';

test('Tasten und Fernbedienung', () => {
  for (const t of ['ArrowRight', 'ArrowDown', 'PageDown', ' ']) assert.equal(tasteZuAktion(t, false), 'weiter');
  for (const t of ['ArrowLeft', 'ArrowUp', 'PageUp']) assert.equal(tasteZuAktion(t, false), 'zurueck');
  assert.equal(tasteZuAktion('a', false), null);
});

test('im Eingabefeld schaltet nichts weiter (Review Focus 4)', () => {
  for (const t of ['ArrowRight', ' ', 'PageDown', 'ArrowLeft']) assert.equal(tasteZuAktion(t, true), null);
});

test('leseHash', () => {
  assert.deepEqual(leseHash('#vorfuehren=2,-3,-5,3'), { modus: 'vorfuehren', a: 2, b: -3, c: -5, schritt: 3 });
  assert.deepEqual(leseHash('#ueben'), { modus: 'ueben' });
  for (const h of ['', '#vorfuehren=0,1,1,1', '#vorfuehren=2,-3,-5,9', '#quatsch']) assert.equal(leseHash(h), null);
});
```

- [ ] **Step 2: Tests laufen lassen** – `node --test test/steuerung.test.js` → FAIL
- [ ] **Step 3: `src/steuerung.js` implementieren**, dann `npm test` → PASS
- [ ] **Step 4: `src/vorfuehren.js` implementieren** nach Artboard `Main` bzw. `Vorfuehren-Keine-Loesung`:
  - **Gleichungsleiste:** Gleichung 48 px (`html(gleichung(…))`), Chips a/b/c, Knopf „Gleichung ändern“.
    - Er öffnet je Koeffizient ein Zahlenfeld mit −/+-Knöpfen sowie „Zufällige Gleichung“ und „Übernehmen“.
    - Fehlermeldung aus `leseKoeffizienten`; nach der Übernahme geht es zu Schritt 1.
  - **Links:** „Schritt n von 6“, Titel, Zeilen im 3-Spalten-Gitter (links | rel | rechts), Erklärung.
  - **Rechts:** Formel-Karte (`formelKarte(schritt.markierung)`) mit dem Satz „Gelb markiert: hier sind wir gerade.“
  - **Jede Formel** bekommt `role="img"` und `aria-label` = `text(…)`.
  - **Fußleiste:**
    - Fortschritt mit `SCHRITT_NAMEN`; ein entfallener Schritt ist durchgestrichen und gestrichelt.
    - Zurück/Weiter; auf Schritt 6 wird „Weiter“ zu „Neue Gleichung“ (`erzeugeAufgabe`).
- [ ] **Step 5: `src/main.js` erweitern**
  - `keydown` am Dokument → `tasteZuAktion(e.key, e.target.matches('input, textarea, select'))`, nur im Vorführmodus. Bei einer Aktion `preventDefault()`.
  - Vollbild-Knopf → `document.documentElement.requestFullscreen()` bzw. `exitFullscreen()`.
  - `leseHash(location.hash)` wählt beim Start Modus und Zustand.
- [ ] **Step 6: Sichtprüfung**
  - `npm run build`, dann Bildschirmfotos wie in Task 6 für `#vorfuehren=2,-3,-5,3`, `#vorfuehren=1,2,5,6`, `#vorfuehren=2,-3,-1,5` und `#vorfuehren=-1,4,-3,5`, jeweils bei 1366×768 und 1920×1080.
  - Bilder ansehen und mit `Main` vergleichen: nichts abgeschnitten, Wurzelstrich schließt an das √ an, Farben a/b/c, gelbe Markierung an der richtigen Stelle.
- [ ] **Step 7: Commit** – `git add src/steuerung.js src/vorfuehren.js src/main.js src/app.css test/steuerung.test.js && git commit -m "Vorführmodus"`

---

### Task 8: Übungsmodus

**Files:**
- Create: `src/ueben.js`
- Modify: `src/main.js`, `src/app.css`

**Interfaces:**
- Consumes:
  - `schritte`, `naechster` (Task 3)
  - `html`, `text`, `gleichung`, `formelKarte`, `menge` (Task 2)
  - `pruefeFelder`, `pruefeWahl`, `sollEingaben` (Task 4)
  - `erzeugeAufgabe`, `schluessel` (Task 5)
- Produces: `starteUeben(wurzel: HTMLElement, { zufall: () => number }): void`

- [ ] **Step 1: `src/ueben.js` implementieren** nach den Artboards `Ueben-Schritt` und `Ueben-Geschafft`:
  - **Aufgabenleiste:** „Löse:“ + Gleichung 40 px.
    - Die Koeffizientenfarben erscheinen erst, wenn Schritt 1 gelöst ist; vorher ist die Gleichung einfarbig.
    - Fortschrittspunkte 1–6: grün = erledigt, schwarz = aktuell, Umriss = offen.
  - **Schrittkarte nach `abfrage.typ`:**
    - `felder`:
      - Gitter mit Beschriftung 180 px, `<input inputmode="text">` 170 × 56 px und Status (Symbol + „richtig“ / „noch nicht“ / Folgefehlertext)
      - Hinweisbox (`role="status"`)
      - „Prüfen“ als `<form>`-Submit, damit Enter prüft
      - Ab dem 2. Fehlversuch „Lösung zeigen“ (`sollEingaben`)
    - `bestaetigen`: eingesetzte Formel (`zeilen` von Schritt 2), Knopf „Verstanden“
    - `wahl`: drei Knöpfe, `pruefeWahl`
    - `abschluss`: Ansicht `Ueben-Geschafft`, also „Richtig gelöst“, `menge(L)` 48 px, „Neue Aufgabe“ und „Dein Rechenweg“ mit allen Zeilen
  - **Weiter:** Ist ein Schritt richtig, geht es nach ca. 600 ms per `naechster` weiter; ein entfallener Schritt 5 wird übersprungen.
  - **Rechts:** Formel-Karte und „Bisher“ (Kurzfassung der erledigten Schritte).
  - **„Neue Aufgabe“:** oben und am Ende; benutzt ein `Set` der Sitzung über `schluessel`.
- [ ] **Step 2: `src/main.js` erweitern** – `starteUeben` beim ersten Wechsel auf „Üben“ bzw. bei `#ueben`; rechts in der Kopfzeile steht je nach Modus „Vollbild“ oder „Neue Aufgabe“.
- [ ] **Step 3: Tests und Build** – `npm test` → alle PASS; `npm run build` → ohne Fehler
- [ ] **Step 4: Sichtprüfung**
  - Bildschirmfoto `#ueben` bei 1366×768, mit `Ueben-Schritt` vergleichen (Aufbau, Abstände, Feldgrößen).
  - Den Ablauf über mehrere Schritte prüft der Nutzer in Task 9.
- [ ] **Step 5: Commit** – `git add src/ueben.js src/main.js src/app.css && git commit -m "Übungsmodus"`

---

### Task 9: README und Abnahme

**Files:**
- Create: `README.md`

- [ ] **Step 1: `README.md` schreiben**, für die Lehrerin, in Du-Form wie der Rest:
  1. Datei öffnen: Doppelklick auf `dist/mitternacht.html`. Bei Firefox als Snap muss die Datei im persönlichen Ordner liegen.
  2. Vorführen: Gleichung ändern, Tasten und Fernbedienung, Vollbild
  3. Üben: Ablauf, „Lösung zeigen“
  4. Weitergeben: Die Datei kann per USB-Stick oder Lernplattform an PCs verteilt werden. Auf iPads läuft sie nicht als lokale Datei.
  5. Für Entwickler: `npm test`, `npm run build`, `npm run dev`
  6. Lizenz der Schrift: OFL, siehe `src/fonts/OFL.txt`
- [ ] **Step 2: Gesamtprüfung** – `npm test` → alle PASS; `npm run build`; `grep -c "https\?://" dist/mitternacht.html` → `0`
- [ ] **Step 3: Abnahme mit dem Nutzer** – Checkliste aus der Spec, Abschnitt „Verifikation“, Punkt 3: per Doppelklick in Firefox, Netzwerk-Tab leer.
- [ ] **Step 4: Commit** – `git add README.md && git commit -m "README für die Lehrerin"`
