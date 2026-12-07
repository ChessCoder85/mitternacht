// Die sechs Schritte als Daten – gemeinsam für Vorführ- und Übungsmodus, ohne DOM.
import { loese, istAbbrechend, runde2 } from './rechnen.js';
import { MINUS, MAL, FOLGT, INDEX_12, zahl, klammer, ka, kb, kc, gleichOderUngefaehr, menge } from './format.js';

export const SCHRITT_NAMEN = ['Ablesen', 'Einsetzen', 'Diskriminante', 'Anzahl', 'x berechnen', 'Lösungsmenge'];

const FALL_TEXT = { zwei: 'zwei Lösungen', eine: 'eine Lösung', keine: 'keine Lösung' };

const WAHL_OPTIONEN = [
  { id: 'zwei', text: '2 Lösungen' },
  { id: 'eine', text: '1 Lösung' },
  { id: 'keine', text: 'keine Lösung' },
];

function neueZeile(links, rel, rechts) {
  return { links, rel, rechts };
}

// Abbrechende Werte exakt; sonst gilt nur der korrekt gerundete Wert (oder ein genauerer):
// Abstand ≤ 0,005 trifft bei zwei Nachkommastellen genau die richtige Rundung.
function toleranzFuer(z) {
  return z.bruch && istAbbrechend(z.bruch.n) ? 0 : 0.005;
}

function schritt(nr, felder) {
  return { nr, name: SCHRITT_NAMEN[nr - 1], entfaellt: false, ...felder };
}

export function schritte(a, b, c) {
  const l = loese(a, b, c);
  const A = ka(klammer(a));
  const B = kb(klammer(b));
  const C = kc(klammer(c));
  const radikandEingesetzt = [B, '² − 4', MAL, A, MAL, C];
  const allgemeinerBruch = {
    bruch: [[MINUS, kb('b'), ' ± ', { wurzel: [kb('b'), '² − 4', ka('a'), kc('c')] }], ['2', ka('a')]],
  };
  const eingesetzterBruch = { bruch: [[MINUS, B, ' ± ', { wurzel: radikandEingesetzt }], ['2', MAL, A]] };

  const s1 = schritt(1, {
    titel: 'a, b und c ablesen',
    zeilen: [
      neueZeile(ka('a'), '=', ka(zahl(a))),
      neueZeile(kb('b'), '=', kb(zahl(b))),
      neueZeile(kc('c'), '=', kc(zahl(c))),
    ],
    erklaerung: 'a steht vor x², b vor x, c ist die Zahl ohne x. Das Vorzeichen gehört immer zur Zahl.',
    markierung: 'koeffizienten',
    abfrage: {
      typ: 'felder',
      felder: [
        { id: 'a', label: ka('a'), soll: a, toleranz: 0 },
        { id: 'b', label: kb('b'), soll: b, toleranz: 0 },
        { id: 'c', label: kc('c'), soll: c, toleranz: 0 },
      ],
    },
  });

  const s2 = schritt(2, {
    titel: 'In die Formel einsetzen',
    zeilen: [neueZeile({ x: INDEX_12 }, '=', allgemeinerBruch), neueZeile('', '=', eingesetzterBruch)],
    erklaerung: 'Jeder Buchstabe wird durch seine Zahl ersetzt. Negative Zahlen kommen dabei in Klammern.',
    markierung: 'formel',
    abfrage: { typ: 'bestaetigen' },
  });

  const s3 = schritt(3, {
    titel: 'Diskriminante berechnen',
    zeilen: [
      neueZeile('D', '=', [kb('b'), '² − 4', MAL, ka('a'), MAL, kc('c')]),
      neueZeile('', '=', radikandEingesetzt),
      neueZeile('', '=', `${zahl(l.b2)} − ${klammer(l.vierAC)}`),
      neueZeile('', '=', { mark: zahl(l.D) }),
    ],
    erklaerung: 'D ist der Term unter der Wurzel. Sein Vorzeichen entscheidet im nächsten Schritt, wie viele Lösungen es gibt.',
    markierung: 'radikand',
    abfrage: {
      typ: 'felder',
      felder: [
        { id: 'b2', label: [kb('b'), '²'], soll: l.b2, toleranz: 0 },
        { id: 'vierAC', label: ['4', MAL, ka('a'), MAL, kc('c')], soll: l.vierAC, toleranz: 0 },
        { id: 'D', label: 'D', soll: l.D, toleranz: 0 },
      ],
    },
  });

  const vergleich = l.D === 0 ? '0' : `${zahl(l.D)} ${l.D > 0 ? '>' : '<'} 0`;
  const s4 = schritt(4, {
    titel: 'Anzahl der Lösungen',
    zeilen: [neueZeile('D', '=', vergleich), neueZeile('', FOLGT, { mark: FALL_TEXT[l.fall] })],
    erklaerung: 'D > 0: zwei Lösungen. D = 0: eine Lösung. D < 0: keine Lösung.',
    markierung: 'radikand',
    abfrage: { typ: 'wahl', optionen: WAHL_OPTIONEN, soll: l.fall },
  });

  let s5;
  if (l.fall === 'keine') {
    s5 = schritt(5, {
      titel: 'x₁ und x₂ berechnen',
      zeilen: [],
      erklaerung: 'Entfällt, weil D < 0 ist: Aus einer negativen Zahl kann man keine Wurzel ziehen.',
      markierung: 'bruch',
      entfaellt: true,
      abfrage: null,
    });
  } else if (l.fall === 'eine') {
    s5 = schritt(5, {
      titel: 'x berechnen',
      zeilen: [neueZeile({ x: '' }, '=', [{ bruch: [zahl(-b), zahl(2 * a)] }, ' ', gleichOderUngefaehr(l.x1)])],
      erklaerung: 'Weil √0 = 0 ist, fallen + und − zusammen: Es gibt nur eine Lösung.',
      markierung: 'bruch',
      abfrage: { typ: 'felder', felder: [{ id: 'x', label: { x: '' }, soll: l.x1.wert, toleranz: toleranzFuer(l.x1) }] },
    });
  } else {
    const wurzelWert = l.wurzel.bruch ? zahl(l.wurzel.wert) : { wurzel: zahl(l.D) };
    // Zweiter erlaubter Rechenweg: mit dem auf zwei Stellen gerundeten √D weiterrechnen.
    const ueberGerundet = (vz) =>
      l.wurzel.bruch ? undefined : runde2((-b + vz * runde2(l.wurzel.wert)) / (2 * a));
    const xZeile = (index, op, z) =>
      neueZeile({ x: index }, '=', [{ bruch: [[zahl(-b), op, wurzelWert], zahl(2 * a)] }, ' ', gleichOderUngefaehr(z)]);
    s5 = schritt(5, {
      titel: 'x₁ und x₂ berechnen',
      zeilen: [
        neueZeile({ wurzel: 'D' }, '=', [{ wurzel: zahl(l.D) }, ' ', gleichOderUngefaehr(l.wurzel)]),
        xZeile('1', ' + ', l.x1),
        xZeile('2', ' − ', l.x2),
      ],
      erklaerung: 'Einmal mit +, einmal mit − rechnen: So entstehen die beiden Lösungen x₁ und x₂.',
      markierung: 'bruch',
      abfrage: {
        typ: 'felder',
        felder: [
          { id: 'wurzelD', label: { wurzel: 'D' }, soll: l.wurzel.wert, toleranz: toleranzFuer(l.wurzel) },
          { id: 'x1', label: { x: '1' }, soll: l.x1.wert, toleranz: toleranzFuer(l.x1), auchRichtig: ueberGerundet(1) },
          { id: 'x2', label: { x: '2' }, soll: l.x2.wert, toleranz: toleranzFuer(l.x2), auchRichtig: ueberGerundet(-1) },
        ],
      },
    });
  }

  const s6 = schritt(6, {
    titel: 'Lösungsmenge',
    zeilen: [neueZeile('', '', { mark: menge(l.L) })],
    erklaerung:
      l.fall === 'keine'
        ? 'Die Gleichung hat keine Lösung, die Lösungsmenge ist leer.'
        : 'Die Lösungsmenge fasst alle Lösungen zusammen.',
    markierung: 'x',
    abfrage: { typ: 'abschluss' },
  });

  return [s1, s2, s3, s4, s5, s6];
}

export function naechster(liste, nr) {
  for (let n = nr + 1; n <= liste.length; n++) if (!liste[n - 1].entfaellt) return n;
  return null;
}

export function vorheriger(liste, nr) {
  for (let n = nr - 1; n >= 1; n--) if (!liste[n - 1].entfaellt) return n;
  return null;
}
