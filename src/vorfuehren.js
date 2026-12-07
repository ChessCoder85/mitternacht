// Vorführmodus: ein Schritt pro Bild, für Beamer und Smartboard.
import { schritte, naechster, vorheriger, SCHRITT_NAMEN } from './schritte.js';
import { html, text, gleichung } from './format.js';
import { leseKoeffizienten } from './pruefen.js';
import { erzeugeAufgabe, schluessel } from './aufgaben.js';
import { ziffernfeldHtml, verbindeZiffernfeld } from './ziffernfeld.js';
import { formelKarteHtml, rechnungHtml, chipsHtml, SYMBOL_ZURUECK, SYMBOL_WEITER } from './ansicht.js';

const KOEFFIZIENTEN = ['a', 'b', 'c'];

function eingabeFormularHtml(touch) {
  const feld = (k) => `<div class="koeff-feld">
  <label class="k${k}" for="v-${k}">${k} =</label>
  <button type="button" class="knopf knopf-rund" data-aktion="minus" data-feld="${k}" aria-label="${k} um 1 verkleinern">−</button>
  <input id="v-${k}" name="${k}" inputmode="${touch ? 'none' : 'numeric'}" autocomplete="off" size="4">
  <button type="button" class="knopf knopf-rund" data-aktion="plus" data-feld="${k}" aria-label="${k} um 1 vergrößern">+</button>
</div>`;
  return `<form class="eingabe" hidden aria-label="Gleichung eingeben">
  <div class="eingabe-links">
    <div class="eingabe-felder">${KOEFFIZIENTEN.map(feld).join('')}</div>
    <div class="eingabe-aktionen">
      <button type="submit" class="knopf knopf-primaer">Übernehmen</button>
      <button type="button" class="knopf" data-aktion="zufall">Zufällige Gleichung</button>
      <button type="button" class="knopf" data-aktion="abbrechen">Abbrechen</button>
    </div>
    <p class="eingabe-fehler" role="alert"></p>
  </div>
  ${touch ? `<div class="eingabe-ziffernfeld">${ziffernfeldHtml('Übernehmen')}</div>` : ''}
</form>`;
}

export function starteVorfuehren(wurzel, { zufall, start, touch = false } = {}) {
  const gesehen = new Set();
  const zustand = { a: 2, b: -3, c: -5, schritt: 1 };
  if (start) Object.assign(zustand, start);
  let liste = schritte(zustand.a, zustand.b, zustand.c);
  if (liste[zustand.schritt - 1].entfaellt) zustand.schritt = naechster(liste, zustand.schritt);

  wurzel.innerHTML = `<section class="gleichungsleiste" aria-label="Gleichung">
  <div class="gleichung-gross"></div>
  <div class="chips"></div>
</section>
${eingabeFormularHtml(touch)}
<div class="buehne">
  <div class="schritt-inhalt" aria-live="polite"></div>
  <aside class="formelkarte" aria-label="Die Formel"></aside>
</div>
<footer class="fussleiste">
  <ol class="fortschritt" aria-label="Fortschritt"></ol>
  <div class="navigation">
    <button type="button" class="knopf knopf-gross" data-aktion="zurueck">${SYMBOL_ZURUECK}<span>Zurück</span></button>
    <button type="button" class="knopf knopf-gross knopf-primaer" data-aktion="weiter"></button>
  </div>
</footer>`;

  const $ = (sel) => wurzel.querySelector(sel);
  const formular = $('.eingabe');
  const fehler = $('.eingabe-fehler');
  // Touch: aktives Koeffizientenfeld merken; beim Antippen ist der alte Wert markiert und wird ersetzt.
  let aktivesKoeffFeld = null;
  function markiereKoeffFeld(input) {
    aktivesKoeffFeld = input;
    for (const k of KOEFFIZIENTEN) formular.elements[k].classList.toggle('ist-aktiv', formular.elements[k] === input);
  }
  formular.addEventListener('pointerdown', (e) => {
    if (e.target.tagName === 'INPUT') markiereKoeffFeld(e.target);
  });
  formular.addEventListener('focusin', (e) => {
    if (e.target.tagName !== 'INPUT') return;
    markiereKoeffFeld(e.target);
    e.target.setSelectionRange(0, e.target.value.length);
  });
  const koeffTastatur = formular.querySelector('.ziffernfeld');
  if (koeffTastatur) {
    verbindeZiffernfeld(koeffTastatur, {
      aktivesFeld: () => aktivesKoeffFeld,
      beiAktion: () => formular.querySelector('button[type="submit"]').click(),
    });
  }

  function zeichne() {
    const { a, b, c } = zustand;
    const s = liste[zustand.schritt - 1];
    const gl = gleichung(a, b, c);
    $('.gleichung-gross').innerHTML = `<span role="img" aria-label="${html(text(gl))}">${html(gl)}</span>`;
    $('.chips').innerHTML = `${chipsHtml(a, b, c)}
<button type="button" class="knopf" data-aktion="aendern" aria-expanded="${!formular.hidden}">Gleichung ändern</button>`;
    $('.schritt-inhalt').innerHTML = `<div class="schritt-nr">Schritt ${s.nr} von 6</div>
<h1 class="schritt-titel">${html(s.titel)}</h1>
${rechnungHtml(s.zeilen)}
<p class="erklaerung">${html(s.erklaerung)}</p>`;
    $('.formelkarte').innerHTML = formelKarteHtml(s.markierung);
    $('.fortschritt').innerHTML = liste
      .map((x) => {
        const art = x.entfaellt ? 'entfaellt' : x.nr === s.nr ? 'aktuell' : x.nr < s.nr ? 'erledigt' : 'offen';
        const aktuell = art === 'aktuell' ? ' aria-current="step"' : '';
        return `<li class="fs-${art}"${aktuell}><span class="fs-kreis">${x.nr}</span>${html(SCHRITT_NAMEN[x.nr - 1])}</li>`;
      })
      .join('');
    $('[data-aktion="zurueck"]').disabled = vorheriger(liste, s.nr) === null;
    const amEnde = naechster(liste, s.nr) === null;
    $('[data-aktion="weiter"]').innerHTML = amEnde ? '<span>Neue Gleichung</span>' : `<span>Weiter</span>${SYMBOL_WEITER}`;
  }

  function setzeGleichung(a, b, c) {
    Object.assign(zustand, { a, b, c, schritt: 1 });
    gesehen.add(schluessel(a, b, c));
    liste = schritte(a, b, c);
    formular.hidden = true;
    zeichne();
  }

  function zufaelligeGleichung() {
    const t = erzeugeAufgabe(zufall, gesehen);
    setzeGleichung(t.a, t.b, t.c);
  }

  function weiter() {
    if (!formular.hidden) return;
    const n = naechster(liste, zustand.schritt);
    if (n === null) zufaelligeGleichung();
    else {
      zustand.schritt = n;
      zeichne();
    }
  }

  function zurueck() {
    if (!formular.hidden) return;
    const n = vorheriger(liste, zustand.schritt);
    if (n !== null) {
      zustand.schritt = n;
      zeichne();
    }
  }

  function oeffneFormular() {
    for (const k of KOEFFIZIENTEN) formular.elements[k].value = String(zustand[k]).replace('-', '−');
    fehler.textContent = '';
    formular.hidden = false;
    zeichne();
    markiereKoeffFeld(formular.elements.a);
    formular.elements.a.focus();
    formular.elements.a.setSelectionRange(0, formular.elements.a.value.length);
  }

  wurzel.addEventListener('click', (e) => {
    const knopf = e.target.closest('[data-aktion]');
    if (!knopf) return;
    const aktion = knopf.dataset.aktion;
    if (aktion === 'weiter') weiter();
    else if (aktion === 'zurueck') zurueck();
    else if (aktion === 'aendern' && formular.hidden) oeffneFormular();
    else if (aktion === 'aendern' || aktion === 'abbrechen') {
      formular.hidden = true;
      zeichne();
    } else if (aktion === 'zufall') zufaelligeGleichung();
    else if (aktion === 'minus' || aktion === 'plus') {
      const feld = formular.elements[knopf.dataset.feld];
      const alt = Number.parseInt(feld.value.replace(/[−–]/g, '-'), 10) || 0;
      const neu = Math.max(-99, Math.min(99, alt + (aktion === 'plus' ? 1 : -1)));
      feld.value = String(neu).replace('-', '−');
    }
  });

  formular.addEventListener('submit', (e) => {
    e.preventDefault();
    const ergebnis = leseKoeffizienten(formular.elements.a.value, formular.elements.b.value, formular.elements.c.value);
    if (!ergebnis.ok) {
      fehler.textContent = ergebnis.fehler;
      return;
    }
    setzeGleichung(ergebnis.a, ergebnis.b, ergebnis.c);
  });

  gesehen.add(schluessel(zustand.a, zustand.b, zustand.c));
  zeichne();
  return { weiter, zurueck };
}
