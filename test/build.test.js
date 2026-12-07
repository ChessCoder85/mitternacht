import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { baue, baueSkript } from '../build.mjs';

const ausgabe = join(tmpdir(), 'mitternacht-test.html');

test('eine Datei ohne externe Quellen', async () => {
  const h = await baue({ srcDir: 'src', outFile: ausgabe });
  assert.ok(h.includes('<title>Mitternachtsformel</title>'));
  assert.ok(h.includes('data:font/woff2;base64,'));
  assert.doesNotMatch(h, /(src|href)=["']?https?:/i);
  assert.doesNotMatch(h, /url\(["']?https?:/i);
  assert.doesNotMatch(h, /type="module"/);
  assert.doesNotMatch(h, /href="app\.css"/);
});

test('Skript kompiliert und enthält keine import/export-Zeilen', async () => {
  const s = await baueSkript('src');
  assert.doesNotMatch(s, /^\s*(import|export)\s/m);
  assert.doesNotThrow(() => new vm.Script(s));
});

test('Abhängigkeiten stehen vor ihren Nutzern', async () => {
  const d = await mkdtemp(join(tmpdir(), 'mn-'));
  await writeFile(join(d, 'main.js'), "import { b } from './b.js';\nconst ergebnis = b();\n");
  await writeFile(join(d, 'b.js'), "import { a } from './a.js';\nexport function b() { return a() + 1; }\n");
  await writeFile(join(d, 'a.js'), 'export const a = () => 1;\n');
  const s = await baueSkript(d);
  assert.ok(s.indexOf('const a =') < s.indexOf('function b()'));
  assert.ok(s.indexOf('function b()') < s.indexOf('const ergebnis'));
  assert.doesNotThrow(() => new vm.Script(s));
});

test('doppelte Namen brechen den Build ab', async () => {
  const d = await mkdtemp(join(tmpdir(), 'mn-'));
  await writeFile(join(d, 'main.js'), "import { doppelt } from './x.js';\nfunction doppelt() {}\n");
  await writeFile(join(d, 'x.js'), 'export function doppelt() {}\n');
  await assert.rejects(baueSkript(d), /doppelt/);
});

test('keine Sprachmittel jünger als Safari 15', async () => {
  const s = await baueSkript('src');
  assert.doesNotMatch(s, /\.at\(|\.findLast\(|Object\.hasOwn\(|structuredClone\(|\.requestSubmit\(|\.toSorted\(/);
});

test('Meta-Tags für den iPad-Homebildschirm', async () => {
  const h = await baue({ srcDir: 'src', outFile: ausgabe });
  assert.match(h, /<meta name="apple-mobile-web-app-capable" content="yes">/);
  assert.match(h, /<meta name="apple-mobile-web-app-title" content="Mitternacht">/);
});

test('Kein Doppeltipp-Zoom, auch nicht in den Lücken des Ziffernfelds', async () => {
  const h = await baue({ srcDir: 'src', outFile: ausgabe });
  assert.match(h, /html, body, \.ziffernfeld-karte, \.eingabe-ziffernfeld \{ touch-action: manipulation; \}/);
});
