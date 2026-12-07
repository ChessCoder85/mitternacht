# Mitternachtsformel – Ausbau für iPads und Veröffentlichung

Ergänzt `2026-12-07-mitternachtsformel-design.md`. Alles dort gilt weiter, außer wo dieses Dokument
es ausdrücklich ändert.

## Anlass

Die Schule hat nur iPads. Lokale HTML-Dateien laufen dort nicht, weil die Dateivorschau kein
JavaScript ausführt. Die App muss deshalb online liegen und mit dem Finger bedienbar sein. Am
Laptop bleibt der Doppelklick auf die Datei möglich.

## Entscheidungen des Nutzers (2026-12-07)

- **Hosting: GitHub Pages**
  - Konto ChessCoder85, öffentliches Repository `mitternacht`, Link `https://chesscoder85.github.io/mitternacht/`.
  - Datenschutz: GitHub speichert die IP-Adressen der Aufrufe. Das klärt die Lehrerin mit der Schule.
- **Eingabe im Übungsmodus:** eigenes Ziffernfeld in der App statt der iPad-Tastatur.
- **Vorführen:** Die Lehrerin führt auch vom iPad aus vor (AirPlay an den Beamer).
- **Kein Offline-Betrieb:** Das WLAN reicht.
- **Commits erscheinen als ChessCoder85** mit der noreply-Adresse von GitHub. Klarname und private
  E-Mail werden nicht veröffentlicht.

## Ziele, Nicht-Ziele, Anti-Ziele

**Ziele**
- Eine Aufgabe lässt sich in Safari auf dem iPad quer und hochkant komplett lösen, ohne dass die
  Systemtastatur aufgeht.
- Der Vorführmodus lässt sich am iPad per Wischen bedienen, und jeder Schritt passt quer ohne Scrollen
  auf den Bildschirm.
- Ein Link für alle Geräte. Am Laptop funktioniert der Doppelklick auf die Datei weiterhin.

**Nicht-Ziele**
- Offline-Betrieb bzw. Service Worker
- App-Store-App
- Tests auf Android
- Ergebnisse speichern
- QR-Code-Erzeugung

**Anti-Ziele** (zusätzlich zu denen der Haupt-Spezifikation)
- Die iPad-Tastatur springt im Übungsmodus auf und verdeckt die Aufgabe.
- Die Seite zoomt oder springt beim schnellen Tippen auf dem Ziffernfeld (Doppeltipp-Zoom).
- Die gebaute Datei bekommt externe Quellen. Die Seite liegt auf GitHub, lädt aber selbst weiterhin
  nichts nach.

## Design

**1. Ziffernfeld** (im Übungsmodus und im Formular „Gleichung ändern“)
- **Tasten:**
  ```
  7  8  9  ⌫
  4  5  6  −
  1  2  3  ,
  0 (doppelt breit)  Prüfen
  ```
  Im Formular steht statt „Prüfen“ „Übernehmen“. Jede Taste ist mindestens 56 px groß.
- **Nur auf Touch-Geräten** (`(pointer: coarse)`). Dort bekommen die Felder `inputmode="none"`, damit
  die Systemtastatur zu bleibt. Am Laptop ändert sich nichts. Mit einer Hardware-Tastatur am iPad
  funktioniert beides.
- **Eingabe:**
  - Die Taste schreibt in das zuletzt angetippte Feld; zu Beginn eines Schritts ist das das erste Feld.
  - Neue Zeichen werden hinten angefügt.
  - „⌫“ löscht das letzte Zeichen.
  - „−“ schreibt U+2212.
  - Ungültige Folgen (zweites Komma, Minus nicht am Anfang) werden ignoriert.
- **Platz:**
  - Quer: in der rechten Spalte über der Formel-Karte; „Bisher“ rückt nach unten.
  - Hochkant: unter der Schrittkarte.
- **Tests:** Die Logik (Feldinhalt + Taste → neuer Feldinhalt) ist eine reine Funktion mit Tests.

**2. Vorführen vom iPad**
- **Wischen:**
  - Nach links heißt weiter, nach rechts zurück.
  - Es zählt nur eine waagrechte Bewegung von mindestens 60 px, die deutlich waagrechter als senkrecht ist.
  - Bei geöffnetem Formular „Gleichung ändern“ ist Wischen wirkungslos.
  - Die Entscheidung ist eine reine Funktion mit Tests.
- **Layout:**
  - Bei 1180×820 und 1024×768 im Querformat passt jeder Schritt ohne Scrollen.
  - Dafür darf die Formel-Karte schmaler werden oder unterhalb einer Breite von etwa 1100 px kompakt unter dem Titel stehen.
  - Hochkant darf gescrollt werden.
- **Vollbild:**
  - Der Vollbild-Knopf erscheint nur, wenn der Browser Vollbild unterstützt.
  - Für den iPad-Homebildschirm sorgen Meta-Tags dafür, dass die App ohne Safari-Leisten startet.
  - Das README erklärt „Zum Home-Bildschirm“.

**3. Feinschliff für Touch**
- `touch-action: manipulation` auf Knöpfen und Tasten, damit es keinen Doppeltipp-Zoom gibt.
- Keine automatische Textvergrößerung.
- Tippziele mindestens 44 px; das ist schon erfüllt.

**4. Mindestversion:** iPadOS 15 bzw. Safari 15. Sprachmittel, die erst danach kamen, werden ersetzt
(z. B. `Array.prototype.at`).

**5. Veröffentlichung**
- **Automatik:** GitHub Actions (`.github/workflows/pages.yml`) läuft bei jedem Push auf `master`:
  `npm test` → `npm run build` → `dist/mitternacht.html` wird als `index.html` auf GitHub Pages veröffentlicht.
- **README:** bekommt den Link und eine Anleitung fürs iPad (Lesezeichen, „Zum Home-Bildschirm“).
- **Vor dem ersten Push:**
  - Autor und Committer aller bisherigen Commits werden auf ChessCoder85 mit noreply-Adresse umgeschrieben.
  - Repository anlegen und pushen erst nach ausdrücklicher Freigabe durch den Nutzer.

## Verifikation

1. `npm test`, einschließlich der neuen Tests für Ziffernfeld und Wischen.
2. Headless-Bildschirmfotos (Firefox) bei 1180×820, 1024×768 und 820×1180, für beide Modi und mit
   simulierter Touch-Darstellung. Das ist eine Annäherung, kein Ersatz für ein echtes iPad.
3. Nach der Veröffentlichung auf einem echten iPad:
   - Link öffnen und eine Aufgabe nur mit dem Ziffernfeld lösen.
   - Vorführmodus per Wischen bedienen.
   - Prüfen, dass die Systemtastatur nicht aufgeht.

## Dem Erbauer überlassen

- Genaue Maße und Farben der Tasten, im Stil des bestehenden Entwurfs
- Wischschwelle im Detail
- Wie die Formel-Karte bei schmalen Breiten aussieht
