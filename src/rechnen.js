// Rechenkern der Mitternachtsformel – rein, ohne DOM.

export function ggT(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

export function kuerze(z, n) {
  const t = ggT(z, n) || 1;
  const vorzeichen = n < 0 ? -1 : 1;
  const zaehler = (vorzeichen * z) / t;
  return { z: zaehler === 0 ? 0 : zaehler, n: Math.abs(n) / t };
}

export function istAbbrechend(n) {
  while (n % 2 === 0) n /= 2;
  while (n % 5 === 0) n /= 5;
  return n === 1;
}

export function runde2(x) {
  const r = (Math.sign(x) * Math.round(Math.abs(x) * 100 + 1e-9)) / 100;
  return r === 0 ? 0 : r;
}

function rationaleZahl(z, n) {
  const bruch = kuerze(z, n);
  return { wert: bruch.z / bruch.n, bruch };
}

export function loese(a, b, c) {
  if (a === 0) throw new Error('a darf nicht 0 sein');
  const b2 = b * b;
  const vierAC = 4 * a * c;
  const D = b2 - vierAC;
  const basis = { a, b, c, b2, vierAC, D };
  if (D < 0) return { ...basis, fall: 'keine', wurzel: null, x1: null, x2: null, L: [] };

  const s = Math.round(Math.sqrt(D));
  const quadratzahl = s * s === D;
  const wurzel = quadratzahl ? rationaleZahl(s, 1) : { wert: Math.sqrt(D), bruch: null };
  const x = (vz) =>
    quadratzahl
      ? rationaleZahl(-b + vz * s, 2 * a)
      : { wert: (-b + vz * Math.sqrt(D)) / (2 * a), bruch: null };

  if (D === 0) {
    const x1 = x(1);
    return { ...basis, fall: 'eine', wurzel, x1, x2: null, L: [x1] };
  }
  const x1 = x(1);
  const x2 = x(-1);
  const L = [x1, x2].sort((p, q) => p.wert - q.wert);
  return { ...basis, fall: 'zwei', wurzel, x1, x2, L };
}
