# Mitternachtsformel – iPad-Ausbau und Veröffentlichung · Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Die App ist auf iPads (Safari, quer und hochkant) mit eigenem Ziffernfeld und Wischen bedienbar und wird per GitHub Actions auf GitHub Pages veröffentlicht.

**Architecture:**
- Reine, getestete Logik kommt in bestehende bzw. ein neues DOM-freies Modul: `steuerung.js` (Wischen, Vollbild-Erkennung) und `ziffernfeld.js` (Tastenlogik, HTML des Ziffernfelds).
- `main.js` setzt auf Touch-Geräten die Klasse `touch` an `<html>`. CSS und UI-Module richten sich nur nach dieser Klasse, deshalb bleibt der Laptop unverändert.
- Veröffentlicht wird `dist/mitternacht.html` als `index.html`.

**Tech Stack:** Vanilla JS (ES-Module, Build zu einer Datei), `node --test`, GitHub Actions + Pages.

**Spec:** `docs/superpowers/specs/2026-12-07-mitternachtsformel-ipad-design.md` (ergänzt `docs/superpowers/specs/2026-12-07-mitternachtsformel-design.md`)

## Global Constraints

- **Keine Abhängigkeiten.** `dist/mitternacht.html` enthält keine externe URL (`grep -c "https\?://"` → 0).
- **Build-Konvention:** Importe einzeilig `import { … } from './x.js';`, Exporte nur `export function|const|class`, Namen auf oberster Ebene über alle Module eindeutig.
- **Mindestziel iPadOS 15 / Safari 15.** Nicht benutzen: `Array.prototype.at`, `findLast`, `Object.hasOwn`, `structuredClone`, `requestSubmit`, `toSorted`.
- **Am Laptop ändert sich nichts.** Ohne `touch`-Klasse kein Ziffernfeld, `inputmode` wie bisher, kein Wischen nötig.
- **Texte deutsch, Schreibweise wie in der Haupt-Spezifikation:** „−“ (U+2212), Dezimalkomma.
- **Commits als ChessCoder85** (repo-lokale git config ist gesetzt). Repository anlegen, pushen und Historie umschreiben nur nach ausdrücklicher Freigabe durch den Nutzer.

## Review Focus

1. **Hardware-Tastatur am iPad und Ziffernfeld gleichzeitig:** Beide schreiben ins selbe Feld, Enter prüft weiterhin.
2. **Ziffernfeld nach einem Schrittwechsel oder ohne angetipptes Feld:** Die Taste landet im ersten offenen Feld, nie im Nichts.
3. **Senkrechtes Scrollen hochkant und Wischen bei offenem Formular:** Nichts davon blättert.
4. **iPad drehen mitten in einer Aufgabe:** Eingaben und Schritt bleiben erhalten, das Layout ordnet sich nur neu an.
5. **Schnelles Doppeltippen („5“, „5“):** ergibt „55“, die Seite zoomt nicht.

---

### Task 1: iPadOS-15-Kompatibilität und Touch-Grundlagen

**Files:**
- Modify: `test/build.test.js`, `src/ansicht.js`, `src/ueben.js`, `src/index.html`, `src/app.css`

**Interfaces:**
- Consumes: `baue`, `baueSkript` (build.mjs)
- Produces: nichts Neues; CSS-Grundregeln für Touch

- [ ] **Step 1: Failing tests** in `test/build.test.js`

```js
test('keine Sprachmittel jünger als Safari 15', async () => {
  const s = await baueSkript('src');
  assert.doesNotMatch(s, /\.at\(|\.findLast\(|Object\.hasOwn\(|structuredClone\(|\.requestSubmit\(|\.toSorted\(/);
});

test('Meta-Tags für den iPad-Homebildschirm', async () => {
  const h = await baue({ srcDir: 'src', outFile: ausgabe });
  assert.match(h, /<meta name="apple-mobile-web-app-capable" content="yes">/);
  assert.match(h, /<meta name="apple-mobile-web-app-title" content="Mitternacht">/);
});
```

- [ ] **Step 2:** `node --test test/build.test.js` → 2 FAIL (`.at(` gefunden, Meta fehlt)
- [ ] **Step 3: Umsetzen**
  - `.at(-1)` durch Indexzugriff ersetzen (`ansicht.js`, `ueben.js`).
  - In `index.html` die Meta-Tags `apple-mobile-web-app-capable`, `apple-mobile-web-app-title` und `theme-color` `#FAFAF7` ergänzen.
  - In `app.css`:
    - `html { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }`
    - `button, input, .buehne { touch-action: manipulation; }`
    - `button { -webkit-tap-highlight-color: transparent; }`
- [ ] **Step 4:** `npm test` → alle PASS
- [ ] **Step 5: Commit** „iPadOS 15 und Touch-Grundlagen“

### Task 2: Ziffernfeld-Logik

**Files:**
- Create: `src/ziffernfeld.js`, `test/ziffernfeld.test.js`

**Interfaces:**
- Produces:
  - `tippe(wert: string, taste: string): string` – Tasten: `'0'…'9'`, `'−'`, `','`, `'⌫'`
  - `ZIFFERNFELD_TASTEN: {taste: string, text: string, label: string, breit?: boolean}[]` in der Reihenfolge 7 8 9 ⌫ / 4 5 6 − / 1 2 3 , / 0 (breit)
  - `ziffernfeldHtml(aktionText: string): string` – `<div class="ziffernfeld" role="group" aria-label="Ziffernfeld">` mit einem `<button type="button" data-taste="…" aria-label="…">` je Taste und `<button type="button" data-taste="aktion">aktionText</button>`

- [ ] **Step 1: Failing tests**

```js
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
  const h = ziffernfeldHtml('Prüfen');
  assert.equal((h.match(/data-taste=/g) ?? []).length, 14);
  for (const l of ['Minus', 'Komma', 'Löschen']) assert.match(h, new RegExp(`aria-label="${l}"`));
  assert.match(h, />Prüfen</);
});
```

- [ ] **Step 2:** `node --test test/ziffernfeld.test.js` → FAIL (Modul fehlt)
- [ ] **Step 3:** `src/ziffernfeld.js` umsetzen. Höchstlänge 10 Zeichen. Ein bereits vorhandenes „.“ zählt als Komma.
- [ ] **Step 4:** `npm test` → alle PASS
- [ ] **Step 5: Commit** „Ziffernfeld-Logik“

### Task 3: Ziffernfeld im Übungsmodus und in „Gleichung ändern“

**Files:**
- Modify: `src/ziffernfeld.js`, `src/main.js`, `src/ueben.js`, `src/vorfuehren.js`, `src/app.css`

**Interfaces:**
- Consumes: `tippe`, `ziffernfeldHtml` (Task 2)
- Produces:
  - `verbindeZiffernfeld(tastatur: HTMLElement, { aktivesFeld: () => HTMLInputElement | null, beiAktion: () => void }): void`
  - `istTouch(): boolean` in `main.js`, wird als Option `{ touch }` an `starteUeben` / `starteVorfuehren` übergeben

- [ ] **Step 1: `verbindeZiffernfeld`**
  - `pointerdown` mit `preventDefault`, damit der Fokus bleibt.
  - Bei `click` wird `tippe(feld.value, taste)` ins aktive Feld geschrieben und ein `input`-Event ausgelöst; Statusanzeigen setzen sich so zurück.
  - `aktion` ruft `beiAktion()`.
- [ ] **Step 2: `main.js`**
  - `istTouch()` = `matchMedia('(pointer: coarse)').matches`
  - `document.documentElement.classList.toggle('touch', …)`
  - `{ touch }` wird an beide Modi übergeben.
- [ ] **Step 3: `ueben.js` (nur bei `touch`)**
  - Felder bekommen `inputmode="none"`.
  - Das aktive Feld wird per `focusin`/`pointerdown` verfolgt (Klasse `ist-aktiv`); Standard ist das erste offene Feld.
  - Das Ziffernfeld steht bei `felder`-Schritten oben in der Seitenleiste; „Prüfen“ klickt den Submit-Knopf (kein `requestSubmit`).
  - Nach dem Prüfen wird das erste offene Feld aktiv.
- [ ] **Step 4: `vorfuehren.js` (nur bei `touch`)**
  - Im Formular „Gleichung ändern“ bekommen die Felder `inputmode="none"`.
  - Ein Ziffernfeld mit „Übernehmen“ steht neben den Feldern.
- [ ] **Step 5: CSS**
  - Tasten mindestens 56 px, `.ziffernfeld` als 4-Spalten-Gitter, „0“ über zwei Spalten.
  - Ein `:active`-Zustand dient als Tipp-Rückmeldung; `.ist-aktiv` ist sichtbar umrandet.
  - Bei 1024 px Breite muss die Seitenleiste neben der Karte bleiben: Grundbreite der Karte und Label-Spalte unter `.touch` verkleinern.
- [ ] **Step 6:** `npm test` → PASS; `npm run build`
- [ ] **Step 7: Sichtprüfung**
  - Testkopien wie in Task 8 des ersten Plans, zusätzlich mit `matchMedia`-Stub für `(pointer: coarse)`.
  - Übungsmodus bei 1180×760, 1024×690 und 820×1100; „Gleichung ändern“ bei 1180×760.
  - Erwartet: kein Scrollen quer, Ziffernfeld sichtbar, aktives Feld markiert.
- [ ] **Step 8: Commit** „Ziffernfeld auf Touch-Geräten“

### Task 4: Vorführen vom iPad

**Files:**
- Modify: `src/steuerung.js`, `test/steuerung.test.js`, `src/main.js`, `src/app.css`

**Interfaces:**
- Produces:
  - `wischZuAktion(dx: number, dy: number): 'weiter' | 'zurueck' | null`
  - `vollbildMoeglich(doc: {fullscreenEnabled?: boolean, webkitFullscreenEnabled?: boolean}): boolean`

- [ ] **Step 1: Failing tests**

```js
test('Wischen', () => {
  assert.equal(wischZuAktion(-80, 10), 'weiter');
  assert.equal(wischZuAktion(80, -10), 'zurueck');
  assert.equal(wischZuAktion(-50, 0), null);   // zu kurz
  assert.equal(wischZuAktion(-80, 60), null);  // eher senkrecht (Scrollen)
});
test('Vollbild nur, wo möglich', () => {
  assert.equal(vollbildMoeglich({ fullscreenEnabled: true }), true);
  assert.equal(vollbildMoeglich({ webkitFullscreenEnabled: true }), true);
  assert.equal(vollbildMoeglich({}), false);
});
```

- [ ] **Step 2:** `node --test test/steuerung.test.js` → FAIL
- [ ] **Step 3: Umsetzen**
  - Schwelle 60 px; |dx| muss größer als 2·|dy| sein.
  - In `main.js`:
    - `pointerdown`/`pointerup` mit `pointerType === 'touch'` auf `#vorfuehren .buehne` → `vorfuehrung.weiter()`/`zurueck()`; bei offenem Formular verweigert `weiter()` ohnehin.
    - Vollbild-Knopf nur bei `vollbildMoeglich(document)`; Fallback `webkitRequestFullscreen`/`webkitExitFullscreen`/`webkitfullscreenchange`.
  - CSS für iPad-Formate:
    - `@media (max-width: 1100px)`: Formel-Karte unter dem Schrittinhalt, kompakt (Schrift 24 px).
    - `@media (max-height: 720px)`: Gleichung 40 px, Titel 32 px, Rechnung 32 px.
- [ ] **Step 4:** `npm test` → PASS; `npm run build`
- [ ] **Step 5: Sichtprüfung**
  - Vorführmodus `#vorfuehren=2,-3,-1,5` und `#vorfuehren=-1,4,-3,2` bei 1180×760, 1024×690 und 820×1100.
  - Erwartet: quer ohne Scrollen, nichts abgeschnitten.
  - Zusätzlich 1366×768 und 1920×1080 erneut, damit der Laptop unverändert bleibt.
- [ ] **Step 6: Commit** „Vorführen vom iPad: Wischen, Vollbild-Erkennung, Layout“

### Task 5: Veröffentlichung vorbereiten

**Files:**
- Create: `.github/workflows/pages.yml`, `test/veroeffentlichung.test.js`
- Modify: `README.md`

- [ ] **Step 1: Failing test** `test/veroeffentlichung.test.js` liest den Workflow als Text und prüft:
  - Er läuft bei `push` auf `master` und per `workflow_dispatch`.
  - `npm test` kommt vor `npm run build`.
  - `dist/mitternacht.html` wird nach `_site/index.html` kopiert.
  - Es werden `actions/upload-pages-artifact` und `actions/deploy-pages` verwendet.
  - Er hat die Rechte `pages: write` und `id-token: write`.
- [ ] **Step 2:** `node --test test/veroeffentlichung.test.js` → FAIL
- [ ] **Step 3: Workflow schreiben**
  - Node 22; aktuelle Hauptversionen der Actions per `gh api repos/actions/<name>/releases/latest` ermitteln.
  - README ergänzen: Link `https://chesscoder85.github.io/mitternacht/`, Abschnitt „Auf dem iPad“ (Lesezeichen, „Zum Home-Bildschirm“, Ziffernfeld, Wischen), Hinweis zum Datenschutz (IP-Adressen in GitHub-Logs).
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5: Commit** „Veröffentlichung auf GitHub Pages vorbereiten“

### Task 6: Veröffentlichen (nur nach ausdrücklicher Freigabe)

- [ ] **Step 1: Freigabe einholen.** Ich frage den Nutzer ausdrücklich: Branch `umsetzung` nach `master` übernehmen, Autor und Committer aller Commits mit privater Identität auf `ChessCoder85 <321914934+ChessCoder85@users.noreply.github.com>` umschreiben (Datum bleibt), öffentliches Repository `ChessCoder85/mitternacht` anlegen, pushen, Pages auf „GitHub Actions“ stellen.
- [ ] **Step 2: Vor dem Push prüfen**
  - `git log --all --format='%an <%ae> | %cn <%ce>' | sort -u` darf nur ChessCoder85 zeigen.
  - Eine Suche nach Klarname und privater E-Mail-Adresse über den ganzen Verlauf (`git grep` über `git rev-list --all`) darf nichts finden.
- [ ] **Step 3: Anlegen und veröffentlichen**
  - `gh repo create ChessCoder85/mitternacht --public --source . --remote origin`, dann `git push -u origin master`.
  - `gh api -X POST repos/ChessCoder85/mitternacht/pages -f build_type=workflow`
  - `gh run watch` → Erfolg.
- [ ] **Step 4: Prüfen**
  - `curl -s https://chesscoder85.github.io/mitternacht/ | grep -c "<title>Mitternachtsformel</title>"` → 1
  - `… | grep -c "https\?://"` → 0
- [ ] **Step 5: Abnahme am echten iPad** durch den Nutzer bzw. die Lehrerin; Checkliste im Abschlussbericht.
