'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { parseScriptText, normalizeProvidedScript, summarizeScript } = require('../utils/script-file');

const sample = `Notes before the title are ignored.

# El misterio de prueba

## Gancho

[Pantalla negra.]
Primera línea del gancho
que sigue en otra línea.

## Introducción

Una introducción corta.

## La primera parte

Párrafo uno con un [corchete] en medio.

[Imagen: montañas.]

Párrafo dos.

## La segunda parte

Solo un párrafo.

## Llamado

Suscríbete.
`;

test('parses title, hook, sections and call to action, dropping visual cues', () => {
  const script = parseScriptText(sample);
  assert.strictEqual(script.title, 'El misterio de prueba');
  assert.strictEqual(script.hook, 'Primera línea del gancho que sigue en otra línea.');
  assert.strictEqual(script.introduction, 'Una introducción corta.');
  assert.deepStrictEqual(script.sections, [
    { title: 'La primera parte', content: ['Párrafo uno con un [corchete] en medio.', 'Párrafo dos.'] },
    { title: 'La segunda parte', content: ['Solo un párrafo.'] }
  ]);
  assert.strictEqual(script.conclusion, '');
  assert.strictEqual(script.cta, 'Suscríbete.');
});

test('accepts English headings and Windows line endings', () => {
  const script = parseScriptText('# Title\r\n## Hook\r\nOpen.\r\n## Part\r\nBody.\r\n## Conclusion\r\nEnd.\r\n## CTA\r\nSubscribe.\r\n');
  assert.strictEqual(script.hook, 'Open.');
  assert.strictEqual(script.conclusion, 'End.');
  assert.strictEqual(script.cta, 'Subscribe.');
});

test('explains what is missing or too long', () => {
  assert.throws(() => parseScriptText('## Gancho\nHola'), /title line/);
  assert.throws(() => parseScriptText('# T\n## Parte\nTexto'), /Gancho/);
  assert.throws(() => parseScriptText('# T\n## Gancho\nHola'), /at least one section/);
  assert.throws(() => parseScriptText('# T\n## Gancho\nHola\n## Gancho\nOtra'), /appears twice/);
  assert.throws(() => parseScriptText('# T\n## Gancho\n' + 'a'.repeat(1001) + '\n## P\nx'), /limit is 1000/);
  assert.throws(() => parseScriptText('# T\n## Gancho\nHola\n## Vacía\n[solo una indicación]'), /is empty/);
  assert.throws(() => normalizeProvidedScript({ title: 'T', hook: 'H', sections: [] }), /at least one section/);
});

test('the example in guiones/ loads within the Review script limits', () => {
  const file = path.join(__dirname, '..', 'guiones', 'ejemplo.txt');
  const script = parseScriptText(fs.readFileSync(file, 'utf8'));
  assert.strictEqual(script.sections.length, 2);
  assert.ok(script.conclusion && script.cta);
  assert.ok(summarizeScript(script).words > 50);
  for (const section of script.sections) {
    for (const paragraph of section.content) assert.ok(!/^\[.*\]$/.test(paragraph), 'a visual cue was narrated');
  }
});
