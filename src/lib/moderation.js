// Instant, rule-based content checks that run in the browser before anything is published.
// They catch the obvious cases (profanity, spam, private data) even when the local AI is offline.
// The optional AI check (server/prompts.js -> moderateSystem) adds context-aware judgement.
// Neither check deletes anything: flagged content goes to the human moderation queue.

const fold = (s) => String(s || '')
  .toLocaleLowerCase('tr')
  .replace(/ı/g, 'i')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  // common character substitutions used to dodge filters
  .replace(/[@4]/g, 'a').replace(/3/g, 'e').replace(/[1!|]/g, 'i').replace(/0/g, 'o').replace(/\$/g, 's');

// Short stem lists (EN / TR). Matched at the start of a word to avoid false positives
// such as "class" or "Scunthorpe".
const PROFANITY = [
  'fuck', 'shit', 'bitch', 'bastard', 'asshole', 'dickhead', 'cunt', 'motherf', 'wanker', 'idiot', 'moron', 'stupid',
  'amk', 'amina', 'aminak', 'orospu', 'pic', 'pezeven', 'siktir', 'sikeyim', 'sikerim', 'yarrak', 'yavsak', 'gerizekal', 'salak', 'aptal', 'serefsiz', 'kahpe', 'got veren', 'ibne',
];
// Words that only count when they stand alone ("pic" is part of "picture").
const STANDALONE = new Set(['amk', 'pic', 'salak', 'aptal']);

const CAMPAIGN = [
  /\bvote (for|against)\b/, /\boy (verin|vermeyin|ver)\b/, /\bpartisine oy\b/, /\b(secimde|seçimde) .* (destekleyin|oy)\b/,
];

const URL_RE = /\b(?:https?:\/\/|www\.)\S+/gi;
const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.-]{2,}/g;
// Phone numbers: 7+ digits possibly separated by spaces, dots or dashes (e.g. 0533 123 45 67, +90 392 ...)
const PHONE_RE = /(?:\+?\d[\s.-]?){7,}\d/g;
// Turkish/TRNC style ID numbers or other long digit runs
const ID_RE = /\b\d{9,11}\b/g;

/**
 * Check a piece of user text.
 * Returns { ok, issues: [{ code, detail }] }. Codes match the AI moderation codes
 * (insult, spam, personal_data, political_campaigning) so the UI can treat both the same way.
 */
export function checkContent(...parts) {
  const raw = parts.filter(Boolean).join('\n');
  const text = fold(raw);
  const words = text.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const issues = [];

  const bad = PROFANITY.filter((w) => {
    if (w.includes(' ')) return text.includes(w);
    return STANDALONE.has(w) ? words.includes(w) : words.some((x) => x.startsWith(w));
  });
  if (bad.length) issues.push({ code: 'insult', detail: bad.length });

  const urls = raw.match(URL_RE) || [];
  const letters = raw.replace(/[^\p{L}]/gu, '');
  const upper = raw.replace(/[^\p{Lu}]/gu, '');
  const repeatedChar = /(.)\1{6,}/u.test(raw);
  const wordCounts = {};
  for (const w of words) if (w.length > 2) wordCounts[w] = (wordCounts[w] || 0) + 1;
  const maxRepeat = Math.max(0, ...Object.values(wordCounts));
  if (urls.length >= 2 || repeatedChar || (words.length >= 8 && maxRepeat / words.length > 0.4) || (letters.length > 30 && upper.length / letters.length > 0.7)) {
    issues.push({ code: 'spam', detail: urls.length });
  }

  const pii = (raw.match(EMAIL_RE) || []).length + (raw.match(PHONE_RE) || []).length + (raw.match(ID_RE) || []).length;
  if (pii) issues.push({ code: 'personal_data', detail: pii });

  if (CAMPAIGN.some((re) => re.test(text))) issues.push({ code: 'political_campaigning', detail: 1 });

  return { ok: issues.length === 0, issues };
}

export const ISSUE_CODES = ['insult', 'hate', 'spam', 'personal_data', 'political_campaigning', 'off_topic', 'reported'];
