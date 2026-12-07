# Mitternachtsformel-App – Design

Stand: 2026-12-07 · Entwurf: Claude-Design-Canvas „Mitternachtsformel“
(https://claude.ai/artifact/EJnzq8jvn4qbLvidNDvAGc, Artboards `Main`, `Vorfuehren-Keine-Loesung`,
`Ueben-Schritt`, `Ueben-Geschafft`; `Vorfuehren-Tafelbild` wurde verworfen).

## Absicht
Eine Lehrerin an der Realschule will die Mitternachtsformel
**x₁,₂ = (−b ± √(b² − 4ac)) / 2a** im Unterricht verdeutlichen. Sie führt den Rechenweg am Beamer vor,
und die Schüler üben ihn danach selbst. Im Mittelpunkt steht der **Rechenweg Schritt für Schritt**:
Die Schüler sollen das Verfahren sicher anwenden, nicht nur das Ergebnis kennen. Die App läuft ohne
Backend direkt im Browser.

## Entscheidungen (Nutzer)
- **Zwei Modi:** Vorführmodus (Beamer) und Übungsmodus (Schüler).
- **Schwerpunkt:** Rechenweg Schritt für Schritt.
- **Übung:** Zufallsaufgaben; jeder Schritt wird einzeln eingegeben und geprüft.
- **Gleichungen:** nur ax² + bx + c = 0 mit ganzzahligen Koeffizienten.
- **Technik:** eine einzige HTML-Datei, Vanilla JS, keine Laufzeit-Abhängigkeiten.
- **Zielgerät vorerst:** Ubuntu-Laptop (22.04, Firefox als Snap). Ausgeliefert wird nur die Datei, kein Hosting.
- **Vorführ-Variante A, „ein Schritt pro Bild“.** Die Tafelbild-Variante wird nicht gebaut.
- **Schreibweise wie vorgeschlagen bestätigt** (siehe unten). Formel-Karte und Folgefehler-Erkennung sind übernommen.

## Ziele, Nicht-Ziele, Anti-Ziele
**Ziele**
- Beide Modi zeigen dieselben sechs Schritte in derselben Reihenfolge und Schreibweise.
- Am Beamer aus der letzten Reihe lesbar.
- Startet per Doppelklick, offline, ohne Installation und ohne Konto.

**Nicht-Ziele (v1)**
- Parabel/Graph
- Herleitung der Formel
- Gleichungen, die erst umgeformt werden müssen
- Brüche oder Dezimalzahlen als Koeffizienten
- Schwierigkeitsstufen
- Eigene Aufgabenlisten der Lehrerin
- Speichern oder Übermitteln von Ergebnissen
- Tablet-Unterstützung mit Ziffernfeld
- Tafelbild-Variante

**Anti-Ziele** (die App gilt dann als gescheitert, auch wenn sie technisch läuft)
- Die App lädt irgendetwas von fremden Servern.
- Die App rechnet falsch oder bestätigt eine falsche Antwort als richtig.
- Die Schreibweise weicht vom Schulheft ab: Punkt statt Komma, fehlende Klammern, „1x²“.
- Der Übungsmodus fühlt sich an wie ein Test.

## Ansätze
- **A · Einzel-HTML mit Vanilla JS (gewählt).**
  - Der Quellcode besteht aus ES-Modulen. Ein Build-Skript ohne Fremdpakete fügt alles zu einer Datei zusammen.
  - Getestet wird mit `node --test`.
  - Begründung: Die Datei lässt sich frei weitergeben, es entsteht kein Datenschutzaufwand, und es gibt keine Abhängigkeiten, die veralten.
- **B · Vite + TypeScript + Framework (verworfen).** Für diesen Umfang sind Toolchain und Abhängigkeiten zu viel.
- **C · GeoGebra oder Desmos einbetten (verworfen).** Beides braucht externe Server, und es sind Werkzeuge für Graphen, nicht für den Rechenweg.

## Die sechs Schritte
Beispiel: 2x² − 3x − 5 = 0

| # | Schritt | Vorführmodus zeigt | Übungsmodus fragt ab |
|---|---------|--------------------|----------------------|
| 1 | Ablesen | a = 2, b = −3, c = −5 | Felder a, b, c |
| 2 | Einsetzen | x₁,₂ = (−(−3) ± √((−3)² − 4·2·(−5))) / (2·2) | nichts; die App zeigt die eingesetzte Formel, der Schüler klickt „Verstanden“ |
| 3 | Diskriminante | D = b² − 4·a·c = (−3)² − 4·2·(−5) = 9 − (−40) = 49 | Felder b², 4·a·c, D |
| 4 | Anzahl | D > 0 ⇒ zwei Lösungen / D = 0 ⇒ eine / D < 0 ⇒ keine | drei Knöpfe |
| 5 | x berechnen | √49 = 7; x₁ = (3 + 7)/4 = 2,5; x₂ = (3 − 7)/4 = −1 | D > 0: √D, x₁, x₂ · D = 0: x · D < 0: entfällt |
| 6 | Lösungsmenge | L = {−1; 2,5} bzw. L = { } | Abschlussansicht mit L und Rechenweg |

Ist D < 0, entfällt Schritt 5. In der Fortschrittsleiste wird er durchgestrichen angezeigt, und von Schritt 4 geht es direkt zu Schritt 6.

### Schreibweise
Sie wird zentral in `format.js` umgesetzt. Die Konstanten dort sind so gehalten, dass eine Änderung eine Zeile kostet.
- **Zahlen:** Dezimalkomma; Mengen werden mit „;“ getrennt.
- **Zeichen:** Minus „−“ (U+2212), Malpunkt „·“, Folgepfeil „⇒“.
- **Eingesetzte negative Zahlen** stehen in Klammern: (−3)², 4 · 2 · (−5), −(−3).
- **Koeffizient 1 bzw. −1** wird nicht geschrieben: x², −x. Glieder mit Koeffizient 0 entfallen, zum Beispiel x² − 9 = 0 (das ist nur im Vorführmodus möglich).
- **Bezeichnung:** x₁,₂ (als `x<sub>1,2</sub>`).
- **√D keine Quadratzahl:** Die App zeigt √17 ≈ 4,12. x₁ und x₂ werden mit dem exakten Wert berechnet und erst am Ende auf 2 Nachkommastellen gerundet, mit „≈“.
- **Rationale Lösung, die nicht abbricht** (nur im Vorführmodus): x₂ = (4 − 2)/6 = 1/3 ≈ 0,33, also erst der gekürzte Bruch, dann der gerundete Wert.
- **Lösungsmenge mit gerundeten Werten:** L = {−0,28; 1,78}, dahinter klein „(gerundet)“. Die Werte sind aufsteigend sortiert.

### Prüfung im Übungsmodus
- **Eingabe:** akzeptiert „-“, „−“ und „–“ als Minus sowie „,“ und „.“ als Komma. Leerzeichen werden ignoriert. Ein leeres Feld ergibt „Bitte eine Zahl eingeben“, ein unlesbares (z. B. „1/2“) „keine Zahl“ mit dem Hinweis „Das ist keine Zahl. Schreibe zum Beispiel −2,5.“
- **Ganzzahlige und abbrechende Werte** müssen exakt stimmen.
- **Gerundete Werte** (√D, x₁, x₂, wenn irrational) gelten nur, wenn sie korrekt auf zwei Nachkommastellen gerundet sind oder genauer: Abstand zum exakten Wert höchstens 0,005. Abgeschnittene oder falsch gerundete Werte sind falsch (Nutzerentscheidung nach dem Abschluss-Review am 2026-12-07; vorher ±0,01). Zusätzlich gilt für x₁/x₂ der korrekt gerundete Wert des zweiten Rechenwegs (−b ± gerundetes √D) / 2a, denn er kann um 0,01 abweichen (z. B. x² − 9x − 6 = 0: 9,62 exakt, 9,63 über √105 ≈ 10,25).
- **x₁ und x₂** dürfen in beliebiger Reihenfolge stehen.
- **Ein Schritt muss stimmen,** bevor der nächste kommt. Folgefehler über Schrittgrenzen hinweg gibt es deshalb nicht.
- **Versuche sind unbegrenzt.** Ab dem 2. Fehlversuch im selben Schritt erscheint „Lösung zeigen“. Es füllt die Felder richtig aus und gibt den Schritt frei.
- **Folgefehler innerhalb eines Schritts:** Passt ein Feld zu den eigenen, falschen Eingaben davor, wird es neutral markiert. Beispiel: D passt zu den eingegebenen b² und 4ac, oder x₁/x₂ passen zum eingegebenen √D. Der Text lautet „Folgefehler: stimmt, sobald … stimmt“.

### Gezielte Hinweise (Fehlerbilder)
| Fehlerbild | Hinweis (sinngemäß) |
|------------|--------------------|
| b ohne Vorzeichen abgelesen (z. B. 3 statt −3); dasselbe für c | „Das Vorzeichen gehört zur Zahl: b = −3“ |
| b oder c vertauscht | „b steht vor x, c ist die Zahl ohne x“ |
| (−3)² als −9 | „(−3)² = (−3) · (−3) = 9. Minus mal Minus ergibt Plus, ein Quadrat ist nie negativ.“ |
| 4ac mit falschem Vorzeichen | „Achte auf das Vorzeichen: 4 · 2 · (−5) = −40“ |
| D = b² + 4ac statt b² − 4ac | „D = b² − 4ac: 4ac wird abgezogen. 9 − (−40) = 9 + 40“ |
| bei D < 0 „2 Lösungen“ gewählt (oder ähnlich falsch) | „Schau auf das Vorzeichen von D“ |
| durch 2 statt durch 2a geteilt | „Der Nenner ist 2a = 2 · 2 = 4“ |
| −b falsch (−(−3) als −3) | „−b = −(−3) = 3“ |
| auf 1 statt 2 Nachkommastellen gerundet | „Runde auf zwei Nachkommastellen“ |
| abgeschnitten bzw. falsch gerundet (höchstens 0,01 daneben) | „Fast! Ist die dritte Nachkommastelle 5 oder größer, wird die zweite um 1 erhöht.“ |
| x₁ und x₂ gleich eingegeben, obwohl es zwei Lösungen gibt | „x₁ und x₂ sind verschieden: Rechne einmal mit + und einmal mit −.“ |
| bei D = 0 falsch gewählt | „Schau auf D: D = 0. Was ergibt ± √0?“ |
| sonst | „Noch nicht richtig. Rechne den Schritt noch einmal nach.“ |

Die genauen Formulierungen legt der Erbauer fest. Die eingesetzten Zahlen stammen immer aus der aktuellen Aufgabe.

### Zufallsaufgaben
- a ∈ {−4…−1, 1…5}; b, c ganzzahlig, ≠ 0, |b|, |c| ≤ 20.
- **Verteilung etwa:**
  - 40 %: zwei „glatte“ Lösungen. Die Gleichung wird aus Linearfaktoren k(q₁x − p₁)(q₂x − p₂) gebaut, mit q ∈ {1, 2}, also mit Lösungen wie 2,5.
  - 20 %: zwei gerundete Lösungen (D > 0, aber keine Quadratzahl).
  - 20 %: D = 0.
  - 20 %: D < 0.
- **Nur abbrechende oder irrationale Lösungen.** Ergebnisse wie 1/3 kommen in Übungsaufgaben nicht vor.
- **Keine Wiederholung** derselben (a, b, c) innerhalb einer Sitzung.
- **Zufallsfunktion als Parameter,** damit die Tests reproduzierbar sind.

## Bedienung
**Vorführmodus**
- **Eingabe:** Gleichungsleiste mit a, b, c, jeweils mit großen −/+-Knöpfen und einem Zahlenfeld. Erlaubt sind ganze Zahlen von −99 bis 99. Bei a = 0 erscheint „Keine quadratische Gleichung (a ≠ 0)“.
- **„Zufällige Gleichung“** nimmt eine Aufgabe aus dem Generator.
- **„Gleichung ändern“** klappt die Eingabe auf. Nach einer Änderung springt die Anzeige auf Schritt 1.
- **Navigation:** Weiter/Zurück per Knopf, mit →/↓/Leertaste/Bild↓ und ←/↑/Bild↑. Präsentations-Fernbedienungen senden diese Tasten. Hat ein Eingabefeld den Fokus, sind die Tasten nicht belegt.
- **Am Ende:** Auf Schritt 6 wird aus „Weiter“ der Knopf „Neue Gleichung“.
- **Vollbild-Knopf.**

**Übungsmodus**
- **Eingabe:** normale Textfelder. Enter prüft den Schritt, Tab springt zum nächsten Feld.
- **„Neue Aufgabe“** steht oben rechts, außerdem auf der Abschlussansicht.
- **Kein Speichern:** Ein Neuladen beginnt eine neue Sitzung.

**Moduswechsel:** über Reiter oben („Vorführen | Üben“). Jeder Modus behält seinen Zustand, solange die Seite offen ist.

## Gestaltung (aus dem Entwurf)
### Seitenaufbau Vorführmodus
1. Kopfzeile: Wortmarke, Modus-Reiter, Vollbild
2. Gleichungsleiste: Gleichung 48 px mit farbigen Koeffizienten, Chips a/b/c, „Gleichung ändern“
3. Hauptbereich:
   - links: „Schritt n von 6“, Überschrift 40 px, Rechenzeilen 38 px mit ausgerichteten „=“, Erklärung 21 px
   - rechts: **Formel-Karte**
4. Fußleiste: Fortschritt mit den Schritten 1–6 und ihren Namen, Zurück/Weiter

### Formel-Karte
Die allgemeine Formel; der Teil, um den es gerade geht, ist gelb hinterlegt:

| Schritt | gelb hinterlegt |
|---------|-----------------|
| 1 | a, b, c |
| 2 | die ganze Formel |
| 3–4 | der Radikand b² − 4ac |
| 5 | der ganze Bruch |
| 6 | x₁,₂ |

Darunter steht eine kurze Zeile wie „Gelb markiert: hier sind wir gerade.“

### Übungsmodus
1. Kopfzeile mit „Neue Aufgabe“
2. Aufgabenleiste: „Löse:“ + Gleichung 40 px, Fortschrittspunkte 1–6
3. links die Schrittkarte:
   - Titel, Formelzeile mit a, b, c
   - Eingabegitter: Beschriftung 180 px, Feld 170 × 56 px, Status
   - Hinweisbox
   - „Prüfen“ und „Lösung zeigen“
4. rechts: Formel-Karte und „Bisher“, eine Liste der erledigten Schritte
5. Abschluss:
   - grüne Karte „Richtig gelöst“ mit L (48 px) und „Neue Aufgabe“
   - daneben „Dein Rechenweg“ mit allen sechs Zeilen

### Gestaltungswerte
| Zweck | Wert |
|-------|------|
| Grund / Fläche / Linie | #FAFAF7 / #FFFFFF / #DEDBD3 |
| Text / gedämpft | #15171C / #545B67 |
| a (Text / Chip) | #1D4ED8 / #E8EEFD |
| b (Text / Chip) | #B45309 / #FBEFE3 |
| c (Text / Chip) | #7C3AED / #F1EAFE |
| Markierung | #FFF1B8 |
| richtig (Text / Fläche / Rand) | #15803D / #EDF7F0 / #9FD1B1 |
| falsch (Rand / Fläche) | #B42318 / #FEF3F2 |
| Hinweis (Fläche / Rand / Symbol) | #FFF8E6 / #E9C46A / #8A5A00 |
| Reiter-Hintergrund, erledigte Kreise, Umrisse | #EFEDE7, #D9D6CE, #C9C5BB / #A8A398 |
| Primärknopf | Fläche #15171C, Text weiß |

- **Schrift:** Atkinson Hyperlegible 400/700 (OFL), als woff2 in die Datei eingebettet. Fehlende Zeichen (z. B. √, ⇒, ≈) übernimmt der Browser aus einer Systemschrift.
- **Größen:** Touch-Ziele mindestens 44 px, Hauptknöpfe 52 px hoch, Radien 9–16 px.
- **Keine** Emojis, Verläufe oder Schatten.
- **Koeffizienten:** Ihre Farben stehen immer zusammen mit dem Buchstaben, damit Farbe nie das einzige Merkmal ist.
- **Formeln** werden mit HTML/CSS gesetzt: Flexbox für den Bruch, Wurzel als „√“ mit `border-top` über dem Radikanden, Hochzahl als ². Jede Formel bekommt ein `aria-label` mit der gesprochenen Form.

## Technik
```
mitternacht/
├── package.json          # "type": "module"; Skripte test, build, dev – keine dependencies
├── build.mjs             # erzeugt dist/mitternacht.html
├── src/
│   ├── index.html        # Gerüst (Entwicklung über lokalen Server)
│   ├── app.css
│   ├── fonts/            # AtkinsonHyperlegible-{Regular,Bold}.woff2 + OFL.txt
│   ├── rechnen.js        # reiner Rechenkern, kein DOM
│   ├── aufgaben.js       # Zufallsgenerator
│   ├── format.js         # Zahlen/Terme → Text bzw. HTML-Bausteine
│   ├── pruefen.js        # Parsen, Vergleichen, Fehlerbild → Hinweis
│   ├── schritte.js       # die sechs Schritte als Daten (gemeinsam für beide Modi)
│   ├── vorfuehren.js     # UI Vorführmodus
│   ├── ueben.js          # UI Übungsmodus
│   └── main.js           # Moduswechsel, Start
├── test/*.test.js        # node --test
├── dist/mitternacht.html # das Produkt
└── README.md             # für die Lehrerin
```
- **Kernidee:** `schritte.js` beschreibt jeden Schritt einmal als Daten: Titel, Formelzeilen, abzufragende Werte mit Sollwert und Toleranz, Markierung in der Formel-Karte. Beide Modi zeichnen daraus.
- **Build:**
  - Das Skript liest `src/index.html`.
  - Es bettet `app.css` und die Schriften (base64-`@font-face`) ein.
  - Es hängt die Module in Abhängigkeitsreihenfolge aneinander: `import`-Zeilen raus, `export` weg, das Ganze in eine IIFE.
  - Konvention dafür: Importe einzeilig, Namen auf oberster Ebene eindeutig.
  - Grund: Beim Öffnen per Doppelklick (file://) blockieren Browser das Nachladen von ES-Modulen.
- **Keine Laufzeit-Anfragen nach außen.** Ein Test prüft `dist/mitternacht.html` auf `http(s)://` in `src`, `href` und `url()`.

## Dem Erbauer überlassen
- Genaue Formulierungen der Erklär- und Hinweistexte (im Sinne der Tabellen oben)
- Animationen
- Innere Aufteilung der Module, solange `rechnen`, `format` und `pruefen` frei von DOM bleiben

## Verifikation
1. `npm test`:
   - Rechenkern für alle drei Fälle
   - Schreibweise
   - jedes Fehlerbild → richtiger Hinweis
   - Folgefehler
   - Generator über 10 000 Aufgaben (Bereiche, Verteilung, keine nicht abbrechenden Brüche, beide Rechenwege – exaktes und gerundetes √D – werden akzeptiert)
   - Build ohne externe URLs
2. Bildschirmfotos mit `firefox --headless --screenshot` bei 1366×768 und 1920×1080, per Auge mit dem Entwurf vergleichen.
3. Gemeinsam mit dem Nutzer per Doppelklick in Firefox prüfen:
   - Vorführmodus mit 2x² − 3x − 5 = 0, x² − 4x + 4 = 0, x² + 2x + 5 = 0 und 3x² − 4x + 1 = 0, auch per Tastatur und im Vollbild
   - Übungsmodus: eine Aufgabe richtig lösen, eine mit Fehlern
   - Netzwerk-Tab leer
