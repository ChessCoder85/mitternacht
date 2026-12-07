// Baut src/ zu einer einzigen HTML-Datei, die auch per Doppelklick (file://) läuft.
// Ohne Fremdpakete. Konvention der Module: Importe einzeilig als
// `import { x } from './datei.js';`, Exporte nur als `export function|const|class`,
// Namen auf oberster Ebene über alle Module eindeutig.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const IMPORT_ZEILE = /^import\s*\{[^}]*\}\s*from\s*'\.\/([\w-]+\.js)';\s*$/;
const DEKLARATION = /^(?:export\s+)?(?:async\s+)?(?:function\*?|const|let|var|class)\s+([A-Za-z_$][\w$]*)/;
const CSS_PLATZHALTER = '<link rel="stylesheet" href="app.css">';
const SKRIPT_PLATZHALTER = '<script type="module" src="main.js"></script>';

async function sammleModule(srcDir, datei, besucht, reihenfolge) {
  if (besucht.has(datei)) return;
  besucht.add(datei);
  const quelle = await readFile(join(srcDir, datei), 'utf8');
  for (const zeile of quelle.split('\n')) {
    if (!/^import\b/.test(zeile)) continue;
    const treffer = zeile.match(IMPORT_ZEILE);
    if (!treffer) throw new Error(`${datei}: Import nicht im erlaubten Format: ${zeile}`);
    await sammleModule(srcDir, treffer[1], besucht, reihenfolge);
  }
  reihenfolge.push({ datei, quelle });
}

function bereinige({ datei, quelle }, namen) {
  const zeilen = [];
  for (const zeile of quelle.split('\n')) {
    if (/^import\b/.test(zeile)) continue;
    if (/^export\s+(default|\{|\*)/.test(zeile)) throw new Error(`${datei}: Export nicht im erlaubten Format: ${zeile}`);
    const deklaration = zeile.match(DEKLARATION);
    if (deklaration) {
      const name = deklaration[1];
      if (namen.has(name)) throw new Error(`Doppelter Name „${name}“ in ${namen.get(name)} und ${datei}`);
      namen.set(name, datei);
    }
    zeilen.push(zeile.replace(/^export\s+/, ''));
  }
  return `// --- ${datei} ---\n${zeilen.join('\n')}`;
}

export async function baueSkript(srcDir, einstieg = 'main.js') {
  const reihenfolge = [];
  await sammleModule(srcDir, einstieg, new Set(), reihenfolge);
  const namen = new Map();
  const teile = reihenfolge.map((modul) => bereinige(modul, namen));
  return `(() => {\n'use strict';\n${teile.join('\n')}\n})();\n`;
}

async function betteSchriftenEin(css, srcDir) {
  const pfade = [...css.matchAll(/url\((['"]?)(fonts\/[\w.-]+\.woff2)\1\)/g)];
  for (const [ganz, , pfad] of pfade) {
    const daten = (await readFile(join(srcDir, pfad))).toString('base64');
    css = css.replace(ganz, () => `url(data:font/woff2;base64,${daten})`);
  }
  return css;
}

export async function baue({ srcDir = 'src', outFile = 'dist/mitternacht.html' } = {}) {
  let html = await readFile(join(srcDir, 'index.html'), 'utf8');
  if (!html.includes(CSS_PLATZHALTER) || !html.includes(SKRIPT_PLATZHALTER)) {
    throw new Error('index.html: Platzhalter für CSS oder Skript fehlt');
  }
  const css = await betteSchriftenEin(await readFile(join(srcDir, 'app.css'), 'utf8'), srcDir);
  const skript = (await baueSkript(srcDir)).replace(/<\/script/gi, '<\\/script');
  html = html
    .replace(CSS_PLATZHALTER, () => `<style>\n${css}</style>`)
    .replace(SKRIPT_PLATZHALTER, () => `<script>\n${skript}</script>`);
  await mkdir(dirname(outFile), { recursive: true });
  await writeFile(outFile, html);
  return html;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const html = await baue();
  console.log(`dist/mitternacht.html geschrieben (${Math.round(Buffer.byteLength(html) / 1024)} KB)`);
}
