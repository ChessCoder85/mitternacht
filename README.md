# Mitternachtsformel

Eine kleine Lern-App zur Mitternachtsformel

  x₁,₂ = (−b ± √(b² − 4ac)) / 2a

für den Unterricht an der Realschule. Sie zeigt den Rechenweg in sechs Schritten:
a, b, c ablesen → einsetzen → Diskriminante → Anzahl der Lösungen → x berechnen → Lösungsmenge.

Die ganze App steckt in **einer Datei**: `dist/mitternacht.html`. Sie läuft offline, ohne
Installation und ohne Konto, und lädt nichts aus dem Internet.

## 1. Öffnen

Doppelklick auf `dist/mitternacht.html`. Die Datei öffnet sich im Browser.

Wenn Firefox auf Ubuntu als Snap installiert ist (Standard bei Ubuntu 22.04), darf er nur Dateien
in deinem persönlichen Ordner öffnen, zum Beispiel unter „Dokumente“, aber nicht in versteckten
Ordnern. Öffnet Firefox die Datei von einem USB-Stick nicht, kopiere sie zuerst in deinen
persönlichen Ordner.

## 2. Vorführen (Beamer, Smartboard)

- Oben auf **Vorführen** stellen. Die App startet mit 2x² − 3x − 5 = 0.
- **Weiter** und **Zurück** gehen Schritt für Schritt durch die Rechnung. Rechts zeigt die
  Formel-Karte gelb, wo in der Formel du gerade bist.
- Tasten: **Pfeil rechts / unten, Leertaste, Bild ↓** gehen weiter; **Pfeil links / oben, Bild ↑**
  gehen zurück. Eine Präsentations-Fernbedienung sendet genau diese Tasten und funktioniert deshalb
  auch.
- **Gleichung ändern** öffnet Felder für a, b und c mit großen −/+-Knöpfen, damit du am Smartboard
  keine Tastatur brauchst. Erlaubt sind ganze Zahlen von −99 bis 99, a darf nicht 0 sein.
  **Zufällige Gleichung** nimmt eine neue Aufgabe.
- Im letzten Schritt wird aus „Weiter“ **Neue Gleichung**.
- **Vollbild** blendet die Browserleisten aus (beenden mit dem Knopf oder mit Esc).
- Ein Bildschirm ab etwa 1700 × 950 Pixeln, zum Beispiel ein Beamer mit Full HD im Vollbild,
  vergrößert alles automatisch.

## 3. Üben (Schülerinnen und Schüler am PC)

- Oben auf **Üben** stellen. Die App stellt eine Zufallsaufgabe. In einer Sitzung kommt keine Aufgabe
  doppelt vor.
- Jeder Schritt wird einzeln eingegeben und mit **Prüfen** (oder Enter) kontrolliert.
  - Minus geht als „-“ oder „−“, Komma als „,“ oder „.“.
  - Nicht aufgehende Ergebnisse müssen richtig auf zwei Nachkommastellen gerundet sein:
    √17 = 4,123… wird zu 4,12, aber −2,618… zu −2,62 (abgeschnitten −2,61 gilt nicht). Genauere
    Werte wie 4,123 gelten auch. Wer mit dem gerundeten √D weiterrechnet, darf dadurch bei x
    um 0,01 abweichen.
  - Bei x₁ und x₂ ist die Reihenfolge egal.
- Bei typischen Fehlern gibt die App einen gezielten Tipp, zum Beispiel zu (−3)² oder zum Vorzeichen
  von 4ac. Folgefehler werden als solche gekennzeichnet: „stimmt, sobald b² stimmt“.
- Versuche sind unbegrenzt. Nach dem zweiten Fehlversuch in einem Schritt erscheint
  **Lösung zeigen**: Die App trägt die richtigen Werte ein, der Schüler sieht sie an und bestätigt
  mit „Prüfen“.
- Am Ende stehen die Lösungsmenge und der ganze Rechenweg. **Neue Aufgabe** startet die nächste.
- Es werden keine Ergebnisse gespeichert oder verschickt.

## 4. Weitergeben

Die Datei kann per USB-Stick, E-Mail oder Lernplattform an PCs und Laptops verteilt werden.
Getestet ist sie mit Firefox unter Ubuntu. Sie nutzt nur Standardtechnik, die auch aktuelle
Versionen von Chrome und Edge beherrschen; dort vor dem Einsatz einmal durchklicken.

Auf **iPads** läuft sie nicht als lokale Datei, weil die Dateivorschau dort kein JavaScript ausführt.
Dafür müsste die Datei im Netz liegen (siehe unten, „Für Entwickler“).

## 5. Für Entwickler

Voraussetzung: Node.js 22. Es gibt keine Abhängigkeiten, `npm install` ist nicht nötig.

```bash
npm test         # alle Tests (node --test)
npm run build    # baut dist/mitternacht.html aus src/
npm run dev      # Entwicklungsserver: http://localhost:8000 (python3 nötig)
```

- `src/` enthält ES-Module ohne Fremdpakete. `build.mjs` fügt sie zu einem einzigen Skript zusammen
  und bettet CSS und Schriften ein, damit die Datei auch per Doppelklick (`file://`) läuft.
- Konvention dafür: Importe einzeilig (`import { x } from './datei.js';`), Exporte nur als
  `export function|const|class`, Namen auf oberster Ebene über alle Module eindeutig. Der Build
  bricht mit einer Meldung ab, wenn das verletzt ist.
- Rechnen, Schreibweise, Prüfung und Aufgaben sind reine Module ohne DOM und vollständig getestet.
  Die Schreibweise (Komma, Minuszeichen, x₁,₂ …) steht zentral in `src/format.js`.
- Zum Veröffentlichen im Netz reicht es, `dist/mitternacht.html` auf einen beliebigen Webspace zu
  legen.

## 6. Lizenz der Schrift

Die App nutzt die Schrift **Atkinson Hyperlegible** (Copyright 2020 Braille Institute of America,
Inc.) unter der SIL Open Font License 1.1. Der Lizenztext liegt in `src/fonts/OFL.txt`.
