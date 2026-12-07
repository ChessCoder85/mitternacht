// Übungsmodus: Zufallsaufgabe, jeder Schritt einzeln mit Rückmeldung.
import { schritte, naechster } from './schritte.js';
import { loese } from './rechnen.js';
import { html, text, gleichung, menge, zahl, ka, kb, kc, MAL, MINUS, INDEX_12 } from './format.js';
import { pruefeFelder, pruefeWahl, sollEingaben, zaehltAlsVersuch } from './pruefen.js';
import { erzeugeAufgabe, schluessel } from './aufgaben.js';
import { ziffernfeldHtml, verbindeZiffernfeld } from './ziffernfeld.js';
import { formelKarteHtml, rechnungHtml, rechenwegGruppen, kurzfassung, SYMBOL_RICHTIG, SYMBOL_FALSCH, SYMBOL_HINWEIS, SYMBOL_GESCHAFFT } from './ansicht.js';

const WARTEZEIT_MS = 600;
const FEHLVERSUCHE_BIS_LOESUNG = 2;
const ANZAHL_TEXT = { zwei: 'Die Gleichung hat zwei Lösungen:', eine: 'Die Gleichung hat eine Lösung:', keine: 'Die Gleichung hat keine Lösung:' };

function formel(t) {
  return `<span role="img" aria-label="${html(text(t))}">${html(t)}</span>`;
}

function koeffizientenText(l) {
  return [ka(`a = ${zahl(l.a)}`), ', ', kb(`b = ${zahl(l.b)}`), ', ', kc(`c = ${zahl(l.c)}`)];
}

// Aufgabenstellung über den Eingabefeldern.
function vorgabe(s, l) {
  if (s.nr === 1) return 'Lies a, b und c aus der Gleichung ab. Das Vorzeichen gehört zur Zahl.';
  if (s.nr === 2) return 'Setze a, b und c in die Formel ein. So sieht das aus:';
  if (s.nr === 3) return ['D = ', kb('b'), '² − 4', MAL, ka('a'), MAL, kc('c'), '   mit   ', koeffizientenText(l)];
  if (s.nr === 4) return `D = ${zahl(l.D)}. Wie viele Lösungen hat die Gleichung?`;
  const gerundet = s.abfrage.felder.some((f) => f.toleranz > 0) ? '  Nicht aufgehende Ergebnisse auf zwei Nachkommastellen runden.' : '';
  const bruch =
    l.fall === 'eine'
      ? [{ x: '' }, ' = ', { bruch: [[MINUS, kb('b')], ['2', ka('a')]] }]
      : [{ x: INDEX_12 }, ' = ', { bruch: [[MINUS, kb('b'), ' ± ', { wurzel: 'D' }], ['2', ka('a')]] }];
  return [bruch, '   mit   ', koeffizientenText(l), `, D = ${zahl(l.D)}.${gerundet}`];
}

export function starteUeben(wurzel, { zufall, touch = false }) {
  const gesehen = new Set();
  let aufgabe;
  let liste;
  let l;
  let nr;
  let fehlversuche;
  let erledigt;
  let timer = null;

  wurzel.innerHTML = `<section class="aufgabenleiste" aria-label="Aufgabe">
  <div class="aufgabe-text"><span class="loese">Löse:</span><span class="aufgabe-gleichung"></span></div>
  <ol class="punkte" aria-label="Fortschritt"></ol>
</section>
<div class="uebungsflaeche"></div>`;
  const $ = (sel) => wurzel.querySelector(sel);
  const flaeche = $('.uebungsflaeche');

  function zeichneLeiste() {
    const farbig = erledigt.has(1);
    const gl = gleichung(aufgabe.a, aufgabe.b, aufgabe.c);
    $('.aufgabe-gleichung').innerHTML = formel(farbig ? gl : text(gl));
    // Schritt 5 erst als „entfällt“ zeigen, wenn Schritt 4 gelöst ist – sonst verrät der Punkt die Antwort.
    $('.punkte').innerHTML = liste
      .map((s) => {
        const art = erledigt.has(s.nr) ? 'erledigt' : s.nr === nr ? 'aktuell' : s.entfaellt && erledigt.has(4) ? 'entfaellt' : 'offen';
        const beschreibung = { erledigt: 'erledigt', aktuell: 'aktuell', entfaellt: 'entfällt', offen: 'offen' }[art];
        const aktuell = art === 'aktuell' ? ' aria-current="step"' : '';
        return `<li class="p-${art}"${aktuell} aria-label="Schritt ${s.nr}, ${beschreibung}">${s.nr}</li>`;
      })
      .join('');
  }

  function seitenleisteHtml(s) {
    const zeilen = liste
      .filter((x) => erledigt.has(x.nr) || (x.entfaellt && erledigt.has(4)))
      .map((x) => `<div class="bisher-zeile"><span class="bisher-nr">${x.nr}</span><span>${html(kurzfassung(x, l))}</span></div>`)
      .join('');
    const tastatur = touch && s.abfrage.typ === 'felder' ? `<div class="karte ziffernfeld-karte">${ziffernfeldHtml('Prüfen')}</div>` : '';
    return `<aside class="seitenleiste">
  ${tastatur}
  <div class="karte formelkarte-klein" aria-label="Die Formel">${formelKarteHtml(s.markierung)}</div>
  ${zeilen ? `<div class="karte bisher"><div class="karte-titel">Bisher</div>${zeilen}</div>` : ''}
</aside>`;
  }

  function kopfHtml(s) {
    return `<div class="karte-kopf">
  <h1 class="ueben-titel">Schritt ${s.nr} · ${html(s.titel)}</h1>
  <span class="versuch"></span>
</div>
<div class="vorgabe">${html(vorgabe(s, l))}</div>`;
  }

  function hinweisHtml() {
    return `<div class="hinweis" role="status" hidden>${SYMBOL_HINWEIS}<div class="hinweis-text"></div></div>`;
  }

  function zeigeHinweis(karte, inhalt, art = 'tipp') {
    const box = karte.querySelector('.hinweis');
    box.hidden = !inhalt;
    box.classList.toggle('hinweis-erfolg', art === 'erfolg');
    box.querySelector('svg').outerHTML = art === 'erfolg' ? SYMBOL_RICHTIG : SYMBOL_HINWEIS;
    box.querySelector('.hinweis-text').textContent = inhalt ?? '';
  }

  function zaehleFehlversuch(karte) {
    fehlversuche += 1;
    karte.querySelector('.versuch').textContent = `${fehlversuche + 1}. Versuch`;
    const loesungKnopf = karte.querySelector('[data-aktion="loesung"]');
    if (loesungKnopf) loesungKnopf.hidden = fehlversuche < FEHLVERSUCHE_BIS_LOESUNG;
  }

  function schrittGeschafft(karte) {
    erledigt.add(nr);
    zeigeHinweis(karte, 'Richtig!', 'erfolg');
    for (const el of karte.querySelectorAll('button, input')) el.disabled = true;
    zeichneLeiste();
    timer = setTimeout(() => {
      timer = null;
      geheZu(naechster(liste, nr));
    }, WARTEZEIT_MS);
  }

  function felderKarte(s) {
    const zeilen = s.abfrage.felder
      .map(
        (f) => `<label for="u-${f.id}" class="feld-label">${html(f.label)} =</label>
<input id="u-${f.id}" name="${f.id}" inputmode="${touch ? 'none' : 'text'}" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="u-${f.id}-status">
<span class="feld-status" id="u-${f.id}-status"></span>`,
      )
      .join('');
    flaeche.innerHTML = `<form class="karte schritt-karte" aria-label="Schritt ${s.nr}: ${html(s.titel)}" novalidate>
${kopfHtml(s)}
<div class="felder-gitter">${zeilen}</div>
${hinweisHtml()}
<div class="aktionen">
  <button type="submit" class="knopf knopf-gross knopf-primaer">Prüfen</button>
  <button type="button" class="knopf knopf-gross" data-aktion="loesung" hidden>Lösung zeigen</button>
</div>
</form>
${seitenleisteHtml(s)}`;
    const karte = flaeche.querySelector('form');
    // Auf Touch-Geräten schreibt das Ziffernfeld ins zuletzt angetippte Feld (sichtbar markiert).
    let aktiv = null;
    function aktiviere(input) {
      aktiv = input;
      for (const f of s.abfrage.felder) karte.elements[f.id].classList.toggle('ist-aktiv', karte.elements[f.id] === input);
    }
    for (const art of ['focusin', 'pointerdown']) {
      karte.addEventListener(art, (e) => {
        if (e.target.tagName === 'INPUT') aktiviere(e.target);
      });
    }
    const tastatur = flaeche.querySelector('.ziffernfeld');
    if (tastatur) {
      verbindeZiffernfeld(tastatur, {
        aktivesFeld: () => aktiv,
        beiAktion: () => karte.querySelector('button[type="submit"]').click(),
      });
    }

    function setzeStatus(id, status, folgeText) {
      const input = karte.elements[id];
      const anzeige = karte.querySelector(`#u-${id}-status`);
      input.classList.toggle('ist-richtig', status === 'richtig');
      input.classList.toggle('ist-falsch', ['falsch', 'folgefehler', 'leer', 'ungueltig'].includes(status));
      input.toggleAttribute('aria-invalid', status !== null && status !== 'richtig');
      anzeige.className = `feld-status status-${status ?? 'neutral'}`;
      if (status === 'richtig') anzeige.innerHTML = `${SYMBOL_RICHTIG}<span>richtig</span>`;
      else if (status === 'falsch') anzeige.innerHTML = `${SYMBOL_FALSCH}<span>noch nicht</span>`;
      else if (status === 'leer') anzeige.innerHTML = `${SYMBOL_FALSCH}<span>fehlt noch</span>`;
      else if (status === 'ungueltig') anzeige.innerHTML = `${SYMBOL_FALSCH}<span>keine Zahl</span>`;
      else if (status === 'folgefehler') anzeige.textContent = folgeText;
      else anzeige.textContent = '';
    }

    karte.addEventListener('input', (e) => {
      if (e.target.name) setzeStatus(e.target.name, null);
    });

    let letzteEingaben = null;
    karte.addEventListener('submit', (e) => {
      e.preventDefault();
      if (timer) return;
      const eingaben = Object.fromEntries(s.abfrage.felder.map((f) => [f.id, karte.elements[f.id].value]));
      const neuerVersuch = zaehltAlsVersuch(eingaben, letzteEingaben);
      letzteEingaben = eingaben;
      const ergebnis = pruefeFelder(s, eingaben, l);
      for (const f of s.abfrage.felder) setzeStatus(f.id, ergebnis.felder[f.id], ergebnis.folgefehlerText[f.id]);
      if (ergebnis.richtig) {
        schrittGeschafft(karte);
        return;
      }
      zeigeHinweis(karte, ergebnis.hinweis);
      if (neuerVersuch && Object.values(ergebnis.felder).includes('falsch')) zaehleFehlversuch(karte);
      const erstesOffenes = s.abfrage.felder.find((f) => ergebnis.felder[f.id] !== 'richtig');
      aktiviere(karte.elements[erstesOffenes.id]);
      karte.elements[erstesOffenes.id].focus();
    });

    karte.querySelector('[data-aktion="loesung"]').addEventListener('click', () => {
      const soll = sollEingaben(s);
      for (const f of s.abfrage.felder) {
        karte.elements[f.id].value = soll[f.id];
        setzeStatus(f.id, null);
      }
      zeigeHinweis(karte, 'So stimmt es. Schau dir die Werte an und drück dann auf „Prüfen“.');
      karte.querySelector('button[type="submit"]').focus();
    });

    aktiviere(karte.elements[s.abfrage.felder[0].id]);
    karte.elements[s.abfrage.felder[0].id].focus();
  }

  function bestaetigenKarte(s) {
    flaeche.innerHTML = `<section class="karte schritt-karte" aria-label="Schritt ${s.nr}: ${html(s.titel)}">
${kopfHtml(s)}
<div class="ueben-rechnung">${rechnungHtml(s.zeilen)}</div>
<p class="ueben-erklaerung">${html(s.erklaerung)}</p>
${hinweisHtml()}
<div class="aktionen"><button type="button" class="knopf knopf-gross knopf-primaer" data-aktion="verstanden">Verstanden</button></div>
</section>
${seitenleisteHtml(s)}`;
    const karte = flaeche.querySelector('.schritt-karte');
    const knopf = karte.querySelector('[data-aktion="verstanden"]');
    knopf.addEventListener('click', () => {
      erledigt.add(nr);
      geheZu(naechster(liste, nr));
    });
    knopf.focus();
  }

  function wahlKarte(s) {
    const knoepfe = s.abfrage.optionen
      .map((o) => `<button type="button" class="knopf knopf-gross wahl-knopf" data-wahl="${o.id}">${html(o.text)}</button>`)
      .join('');
    flaeche.innerHTML = `<section class="karte schritt-karte" aria-label="Schritt ${s.nr}: ${html(s.titel)}">
${kopfHtml(s)}
<div class="wahl-knoepfe" role="group" aria-label="Anzahl der Lösungen">${knoepfe}</div>
${hinweisHtml()}
<div class="aktionen"><button type="button" class="knopf knopf-gross" data-aktion="loesung" hidden>Lösung zeigen</button></div>
</section>
${seitenleisteHtml(s)}`;
    const karte = flaeche.querySelector('.schritt-karte');
    let letzteWahl = null;
    karte.addEventListener('click', (e) => {
      if (timer) return;
      const knopf = e.target.closest('button');
      if (!knopf) return;
      if (knopf.dataset.aktion === 'loesung') {
        const richtig = karte.querySelector(`[data-wahl="${s.abfrage.soll}"]`);
        richtig.classList.add('wahl-gezeigt');
        zeigeHinweis(karte, `Richtig ist „${richtig.textContent}“. Tippe darauf, um weiterzumachen.`);
        richtig.focus();
        return;
      }
      const ergebnis = pruefeWahl(s, knopf.dataset.wahl, l);
      for (const k of karte.querySelectorAll('.wahl-knopf')) k.classList.remove('wahl-falsch');
      if (ergebnis.richtig) {
        knopf.classList.add('wahl-richtig');
        schrittGeschafft(karte);
        return;
      }
      knopf.classList.add('wahl-falsch');
      zeigeHinweis(karte, ergebnis.hinweis);
      if (zaehltAlsVersuch({ wahl: knopf.dataset.wahl }, letzteWahl)) zaehleFehlversuch(karte);
      letzteWahl = { wahl: knopf.dataset.wahl };
    });
    karte.querySelector('.wahl-knopf').focus();
  }

  function abschlussAnsicht() {
    const zeilen = liste
      .map((s) => {
        const gruppen = s.entfaellt ? [kurzfassung(s, l)] : rechenwegGruppen(s);
        const inhalt = gruppen.map((g) => `<span class="rw-gruppe">${html(g)}</span>`).join('');
        return `<div class="rw-zeile${s.entfaellt ? ' rw-entfaellt' : ''}"><span class="rw-nr">${s.nr}</span><span class="rw-inhalt" role="img" aria-label="${html(gruppen.map(text).join('; '))}">${inhalt}</span></div>`;
      })
      .join('');
    flaeche.innerHTML = `<div class="karte geschafft" role="status">
  <div class="geschafft-kopf">${SYMBOL_GESCHAFFT}<h1>Richtig gelöst</h1></div>
  <p>Alle Schritte stimmen. ${ANZAHL_TEXT[l.fall]}</p>
  <div class="geschafft-menge">${formel(menge(l.L))}</div>
  <div class="aktionen"><button type="button" class="knopf knopf-gross knopf-primaer" data-aktion="neu">Neue Aufgabe</button></div>
</div>
<section class="karte rechenweg" aria-label="Dein Rechenweg">
  <h2>Dein Rechenweg</h2>
  ${zeilen}
</section>`;
    const knopf = flaeche.querySelector('[data-aktion="neu"]');
    knopf.addEventListener('click', neueAufgabe);
    knopf.focus();
  }

  function geheZu(n) {
    nr = n;
    fehlversuche = 0;
    zeichneLeiste();
    const s = liste[nr - 1];
    const typ = s.abfrage.typ;
    if (typ === 'felder') felderKarte(s);
    else if (typ === 'bestaetigen') bestaetigenKarte(s);
    else if (typ === 'wahl') wahlKarte(s);
    else {
      erledigt.add(nr);
      zeichneLeiste();
      abschlussAnsicht();
    }
  }

  function neueAufgabe() {
    if (timer) clearTimeout(timer);
    timer = null;
    aufgabe = erzeugeAufgabe(zufall, gesehen);
    gesehen.add(schluessel(aufgabe.a, aufgabe.b, aufgabe.c));
    liste = schritte(aufgabe.a, aufgabe.b, aufgabe.c);
    l = loese(aufgabe.a, aufgabe.b, aufgabe.c);
    erledigt = new Set();
    geheZu(1);
  }

  neueAufgabe();
  return { neueAufgabe };
}
