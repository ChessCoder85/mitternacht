import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const workflow = await readFile(new URL('../.github/workflows/pages.yml', import.meta.url), 'utf8').catch(() => '');

test('Workflow läuft bei Push auf master und von Hand', () => {
  assert.match(workflow, /push:\s*\n\s*branches:\s*\[\s*master\s*\]/);
  assert.match(workflow, /workflow_dispatch:/);
});

test('Erst testen, dann bauen, dann als index.html veröffentlichen', () => {
  const t = workflow.indexOf('npm test');
  const b = workflow.indexOf('npm run build');
  const k = workflow.indexOf('cp dist/mitternacht.html _site/index.html');
  assert.ok(t >= 0 && b > t && k > b, 'Reihenfolge npm test → npm run build → cp');
  assert.match(workflow, /actions\/upload-pages-artifact@v\d+/);
  assert.match(workflow, /actions\/deploy-pages@v\d+/);
});

test('Workflow hat die nötigen Rechte', () => {
  assert.match(workflow, /pages:\s*write/);
  assert.match(workflow, /id-token:\s*write/);
});

test('README erklärt, wie man die Datei ohne Repository-Build bekommt', async () => {
  const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');
  assert.match(readme, /Strg\+S/);
  assert.match(readme, /Webseite, nur HTML/);
});
