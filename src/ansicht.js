// Gemeinsame HTML-Bausteine für Vorführ- und Übungsmodus.
import { html, text, formelKarte, zeileText, zahl, ka, kb, kc, gleichOderUngefaehr, menge } from './format.js';

const SVG_ANFANG = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"';
export const SYMBOL_ZURUECK = `${SVG_ANFANG} stroke-width="2.2"><path d="M15 18l-6-6 6-6"/></svg>`;
export const SYMBOL_WEITER = `${SVG_ANFANG} stroke-width="2.2"><path d="M9 18l6-6-6-6"/></svg>`;
export const SYMBOL_RICHTIG = `${SVG_ANFANG} stroke-width="2.6"><path d="M5 12.5l4.5 4.5L19 7"/></svg>`;
export const SYMBOL_FALSCH = `${SVG_ANFANG} stroke-width="2.4"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
export const SYMBOL_HINWEIS = `${SVG_ANFANG} stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.5"/></svg>`;
export const SYMBOL_GESCHAFFT = '<svg aria-hidden="true" width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M7.5 12.5l3 3 6-6.5"/></svg>';

const KARTEN_TEXT = {
  koeffizienten: 'Gelb markiert: a, b und c.',
  formel: 'Gelb markiert: hier wird eingesetzt.',
  radikand: 'Gelb markiert: die Diskriminante D\u00a0=\u00a0b²\u00a0−\u00a04ac.',
  bruch: 'Gelb markiert: hier sind wir gerade.',
  x: 'Gelb markiert: die Lösungen.',
};

export function formelKarteHtml(markierung) {
  const formel = formelKarte(markierung);
  return `<div class="karte-titel">Die Formel</div>
<div class="karte-formel" role="img" aria-label="${html(text(formel))}">${html(formel)}</div>
<div class="karte-text">${html(KARTEN_TEXT[markierung] ?? '')}</div>`;
}

export function rechnungHtml(zeilen) {
  const beschriftung = zeilen.map(zeileText).join('. ');
  const inhalt = zeilen
    .map((z) => `<span class="r-links">${html(z.links)}</span><span class="r-rel">${html(z.rel)}</span><span class="r-rechts">${html(z.rechts)}</span>`)
    .join('');
  return `<div class="rechnung" role="img" aria-label="${html(beschriftung)}">${inhalt}</div>`;
}

export function chipsHtml(a, b, c) {
  return `<span class="chip chip-a"><span class="ka">a = ${zahl(a)}</span></span>
<span class="chip chip-b"><span class="kb">b = ${zahl(b)}</span></span>
<span class="chip chip-c"><span class="kc">c = ${zahl(c)}</span></span>`;
}

// Term ohne gelbe Markierungen – für Rückblicke, in denen nichts hervorgehoben wird.
export function ohneMarkierung(t) {
  if (t == null || typeof t === 'string') return t;
  if (Array.isArray(t)) return t.map(ohneMarkierung);
  if ('mark' in t) return ohneMarkierung(t.mark);
  if ('k' in t) return { k: t.k, t: ohneMarkierung(t.t) };
  if ('bruch' in t) return { bruch: t.bruch.map(ohneMarkierung) };
  if ('wurzel' in t) return { wurzel: ohneMarkierung(t.wurzel) };
  return t;
}

function mitLeerzeichen(teile) {
  return teile.filter((t) => t !== '' && t != null).flatMap((t, i) => (i === 0 ? [t] : [' ', t]));
}

// Zeilen eines Schritts als Gleichungsketten: Zeilen ohne linke Seite hängen an die vorige an.
export function rechenwegGruppen(schritt) {
  const gruppen = [];
  for (const z of schritt.zeilen) {
    const teile = mitLeerzeichen([z.links, z.rel, z.rechts].map(ohneMarkierung));
    if (z.links === '' && gruppen.length > 0) gruppen[gruppen.length - 1].push(' ', ...teile);
    else gruppen.push(teile);
  }
  return gruppen;
}

// Ein Ergebnis pro erledigtem Schritt, für die Spalte „Bisher“.
export function kurzfassung(schritt, l) {
  switch (schritt.nr) {
    case 1:
      return [ka(`a = ${zahl(l.a)}`), ', ', kb(`b = ${zahl(l.b)}`), ', ', kc(`c = ${zahl(l.c)}`)];
    case 2:
      return 'Eingesetzt und verstanden';
    case 3:
      return `D = ${zahl(l.D)}`;
    case 4:
      return ohneMarkierung(schritt.zeilen[schritt.zeilen.length - 1].rechts);
    case 5:
      if (schritt.entfaellt) return 'entfällt, weil D < 0';
      if (l.fall === 'eine') return [{ x: '' }, ' ', gleichOderUngefaehr(l.x1)];
      return [{ x: '1' }, ' ', gleichOderUngefaehr(l.x1), ', ', { x: '2' }, ' ', gleichOderUngefaehr(l.x2)];
    default:
      return menge(l.L);
  }
}
