'use strict';

// Reads a finished script from a plain text file so it can be produced as written,
// without asking an AI model to write it. Format:
//
//   # Video title
//   ## Gancho            (or: Hook)          required
//   ## Introducción      (or: Introduction)  optional
//   ## Any other heading                      one narrated section each, 1 to 12
//   ## Cierre            (or: Conclusión, Conclusion) optional
//   ## Llamado           (or: CTA, Call to action)    optional
//
// Text before the title is ignored, so notes can go there. A line that is
// entirely inside [square brackets] is a visual cue and is never narrated.
// Limits match the Review script form, so a loaded script can still be edited there.

const LIMITS = {
  title: 100,
  hook: 1000,
  introduction: 3000,
  sectionTitle: 200,
  section: 8000,
  conclusion: 3000,
  cta: 1000,
  sections: 12
};

const SPECIAL_HEADINGS = new Map([
  ['gancho', 'hook'],
  ['hook', 'hook'],
  ['introduccion', 'introduction'],
  ['introduction', 'introduction'],
  ['intro', 'introduction'],
  ['cierre', 'conclusion'],
  ['conclusion', 'conclusion'],
  ['llamado', 'cta'],
  ['llamado a la accion', 'cta'],
  ['cta', 'cta'],
  ['call to action', 'cta']
]);

const LABELS = {
  hook: 'Gancho (hook)',
  introduction: 'Introducción',
  conclusion: 'Cierre',
  cta: 'Llamado (CTA)'
};

function invalid(message) {
  return Object.assign(new Error(message), { status: 400 });
}

function headingKey(heading) {
  const plain = heading.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[:.]+$/, '').replace(/\s+/g, ' ').trim();
  return SPECIAL_HEADINGS.get(plain) || null;
}

function paragraphsFrom(lines) {
  const paragraphs = [];
  let current = [];
  for (const line of lines) {
    if (!line.trim()) {
      if (current.length) paragraphs.push(current.join(' '));
      current = [];
    } else {
      current.push(line.trim());
    }
  }
  if (current.length) paragraphs.push(current.join(' '));
  return paragraphs.map(text => text.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

function countWords(text) {
  return String(text || '').split(/\s+/).filter(Boolean).length;
}

function checkText(value, limit, label, optional = false) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') throw invalid(label + ' must be text.');
  const text = value.trim();
  if (!optional && !text) throw invalid(label + ' is empty.');
  if (text.length > limit) {
    throw invalid(label + ' has ' + text.length + ' characters; the limit is ' + limit + '.');
  }
  return text;
}

// Checks a script object (from a file or from the API) and returns a clean copy.
function normalizeProvidedScript(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw invalid('The script must be an object with title, hook and sections.');
  }
  if (!Array.isArray(input.sections) || !input.sections.length) {
    throw invalid('The script needs at least one section (a heading that starts with "## ").');
  }
  if (input.sections.length > LIMITS.sections) {
    throw invalid('The script has ' + input.sections.length + ' sections; the limit is ' + LIMITS.sections + '.');
  }
  const script = {
    title: checkText(input.title, LIMITS.title, 'Title'),
    hook: checkText(input.hook, LIMITS.hook, LABELS.hook),
    introduction: checkText(input.introduction, LIMITS.introduction, LABELS.introduction, true),
    sections: input.sections.map((section, i) => {
      if (!section || typeof section !== 'object') throw invalid('Section ' + (i + 1) + ' is not valid.');
      const title = checkText(section.title, LIMITS.sectionTitle, 'Heading of section ' + (i + 1));
      const content = (Array.isArray(section.content) ? section.content : [section.content])
        .filter(item => typeof item === 'string' && item.trim())
        .map(item => item.trim());
      if (!content.length) throw invalid('Section "' + title + '" is empty.');
      checkText(content.join('\n\n'), LIMITS.section, 'Section "' + title + '"');
      return { title, content };
    }),
    conclusion: checkText(input.conclusion, LIMITS.conclusion, LABELS.conclusion, true),
    cta: checkText(input.cta, LIMITS.cta, LABELS.cta, true)
  };
  return script;
}

function parseScriptText(raw) {
  const lines = String(raw || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
  let title = null;
  const blocks = [];
  let current = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (/^#\s+\S/.test(trimmed)) {
      if (title !== null) throw invalid('Only one title line (starting with "# ") is allowed.');
      title = trimmed.replace(/^#\s*/, '').replace(/^(t[ií]tulo|title)\s*:\s*/i, '').trim();
      current = null;
      continue;
    }
    if (/^##\s+\S/.test(trimmed)) {
      if (title === null) throw invalid('Put the title line (starting with "# ") before the first "## " heading.');
      const heading = trimmed.replace(/^##\s*/, '').trim();
      current = { key: headingKey(heading), heading, lines: [] };
      blocks.push(current);
      continue;
    }
    if (!current) continue;
    if (/^\[[^\]]*\]$/.test(trimmed)) continue;
    current.lines.push(line);
  }

  if (title === null) throw invalid('Add a title line that starts with "# ".');

  const script = { title, hook: '', introduction: '', sections: [], conclusion: '', cta: '' };
  const seen = new Set();
  for (const block of blocks) {
    const paragraphs = paragraphsFrom(block.lines);
    if (block.key) {
      if (seen.has(block.key)) throw invalid('The heading "' + block.heading + '" appears twice.');
      seen.add(block.key);
      script[block.key] = paragraphs.join('\n\n');
    } else {
      script.sections.push({ title: block.heading, content: paragraphs });
    }
  }
  if (!seen.has('hook')) throw invalid('Add a "## Gancho" heading with the opening lines.');
  return normalizeProvidedScript(script);
}

function summarizeScript(script, wordsPerMinute = 150) {
  const parts = [script.hook, script.introduction, ...script.sections.map(s => s.content.join(' ')),
    script.conclusion, script.cta];
  const words = parts.reduce((total, text) => total + countWords(text), 0);
  return {
    title: script.title,
    sections: script.sections.map(section => ({ title: section.title, words: countWords(section.content.join(' ')) })),
    words,
    minutes: Math.round(words / wordsPerMinute * 10) / 10
  };
}

async function readScriptFile(file) {
  const fs = require('node:fs/promises');
  if (!/\.(txt|md)$/i.test(file)) throw invalid('Choose a .txt or .md file for the script.');
  const stats = await fs.stat(file).catch(error => {
    throw error.code === 'ENOENT' ? invalid('Script file not found: ' + file) : error;
  });
  if (stats.size > 200 * 1024) throw invalid('The script file is larger than 200 KB.');
  return parseScriptText(await fs.readFile(file, 'utf8'));
}

module.exports = { LIMITS, countWords, normalizeProvidedScript, parseScriptText, readScriptFile, summarizeScript };
