// Idioma del contenido que ve la audiencia (guion, títulos, descripciones,
// subtítulos). Se cambia con la variable CONTENT_LANGUAGE (por defecto "es").
// Content language for audience-facing text. Set CONTENT_LANGUAGE (default "es").

const LANGUAGES = {
  es: { code: 'es', name: 'Spanish', nativeName: 'Español', captionsName: 'Español', edgeVoice: 'es-MX-JorgeNeural' },
  en: { code: 'en', name: 'English', nativeName: 'English', captionsName: 'English Captions', edgeVoice: 'en-US-AndrewNeural' },
  pt: { code: 'pt', name: 'Portuguese', nativeName: 'Português', captionsName: 'Português', edgeVoice: 'pt-BR-AntonioNeural' }
};

function getContentLanguage() {
  const raw = String(process.env.CONTENT_LANGUAGE || 'es').trim().toLowerCase();
  const base = raw.split(/[-_]/)[0];
  return LANGUAGES[base] || LANGUAGES.es;
}

function languageInstruction() {
  const lang = getContentLanguage();
  if (lang.code === 'en') return '';
  return [
    `LANGUAGE RULE: Write every audience-facing text (narration, hooks, titles, descriptions, tags, chapter names, thumbnail text, comments) in ${lang.name} (${lang.nativeName}), using neutral Latin American ${lang.name} when the language is Spanish.`,
    'Keep JSON keys, field names, enum values, URLs, image-generation prompts and stock-footage search keywords in English so the pipeline and media search keep working.',
    ''
  ].join('\n');
}

module.exports = { getContentLanguage, languageInstruction, LANGUAGES };
