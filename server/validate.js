import { CATEGORIES } from './config.js';
import { AIError } from './ollama.js';
import { MODERATION_ISSUES } from './prompts.js';

export const DISTRICTS = ['Nicosia', 'Kyrenia', 'Famagusta', 'Morphou', 'Iskele', 'Lefke'];

const DISTRICT_ALIASES = {
  nicosia: 'Nicosia', lefkosa: 'Nicosia', 'lefkoşa': 'Nicosia',
  kyrenia: 'Kyrenia', girne: 'Kyrenia',
  famagusta: 'Famagusta', gazimagusa: 'Famagusta', 'gazimağusa': 'Famagusta', magusa: 'Famagusta', 'mağusa': 'Famagusta',
  morphou: 'Morphou', guzelyurt: 'Morphou', 'güzelyurt': 'Morphou',
  iskele: 'Iskele', 'i̇skele': 'Iskele', trikomo: 'Iskele',
  lefke: 'Lefke', lefka: 'Lefke',
};

// Qwen3 4B sometimes splits place names with a stray colon ("Nicos:ia", "Famag: ...").
// These are repaired deterministically against a list of known names.
const PLACE_NAMES = ['Nicosia', 'Kyrenia', 'Famagusta', 'Morphou', 'Iskele', 'Lefke', 'Lefkoşa', 'Girne', 'Gazimağusa', 'Güzelyurt', 'Cyprus', 'North Cyprus'];
export function repairText(s) {
  s = s.replace(/\b([A-ZÇĞİÖŞÜ][a-zçğıöşü]{2,}):\s?([a-zçğıöşü]*)/g, (m, pre, post) => {
    const exact = PLACE_NAMES.find((n) => n.toLowerCase() === (pre + post).toLowerCase());
    if (exact) return exact;
    const byPrefix = PLACE_NAMES.find((n) => n.toLowerCase().startsWith(pre.toLowerCase()) && n.length > pre.length);
    if (byPrefix) {
      // "Famag:ust" -> "Famagusta"; "Famag: children" -> "Famagusta children"
      const rest = n2rest(byPrefix, pre, post);
      return rest;
    }
    return m;
  });
  // Runs after the colon repair: "Nicosia:Kyrenia" / "NicosiaKyrenia" -> "Nicosia and Kyrenia"
  return s.replace(/\b(Nicosia|Kyrenia|Famagusta|Morphou|Iskele|Lefke|Lefkoşa|Girne|Gazimağusa|Güzelyurt)(?=(Nicosia|Kyrenia|Famagusta|Morphou|Iskele|Lefke|Lefkoşa|Girne|Gazimağusa|Güzelyurt)\b)/g, '$1 and ');
}
function n2rest(name, pre, post) {
  const tail = name.slice(pre.length).toLowerCase();
  if (!post || tail.startsWith(post.toLowerCase())) return name;
  return `${name} ${post}`;
}

/** Clean a string: trim, collapse whitespace, strip control chars, cap length. */
export function cleanText(value, max = 1500) {
  if (typeof value !== 'string') return '';
  return repairText(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<\/?(citizen_input|proposals|think)>/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/** Map any model output onto one of the fixed categories. */
export function normalizeCategory(value) {
  const v = cleanText(String(value || ''), 60).toLowerCase();
  const exact = CATEGORIES.find((c) => c.toLowerCase() === v);
  if (exact) return exact;
  const partial = CATEGORIES.find((c) => v.includes(c.toLowerCase()) || (v && c.toLowerCase().includes(v)));
  if (partial) return partial;
  const keywords = [
    ['Transportation', ['transport', 'bus', 'traffic', 'parking']],
    ['Healthcare', ['health', 'hospital', 'medical']],
    ['Education', ['educat', 'school', 'universit', 'student']],
    ['Environment', ['environment', 'recycl', 'pollution', 'energy', 'water']],
    ['Public Infrastructure', ['infrastructure', 'road', 'lighting', 'building']],
    ['Animal Welfare', ['animal', 'pet', 'stray']],
    ['Public Safety', ['safety', 'crime', 'police']],
    ['Digital Government', ['digital', 'online', 'e-gov']],
    ['Economy', ['econom', 'job', 'business', 'price']],
  ];
  for (const [cat, keys] of keywords) if (keys.some((k) => v.includes(k))) return cat;
  return 'Other';
}

export function normalizeDistrict(value) {
  const v = cleanText(String(value || ''), 40).toLowerCase();
  if (!v) return '';
  for (const [alias, name] of Object.entries(DISTRICT_ALIASES)) if (v.includes(alias)) return name;
  return '';
}

/** Validate the request body for user text input. */
export function requireText(value, field, { min = 10, max = 2000 } = {}) {
  if (typeof value !== 'string') throw new AIError('BAD_REQUEST', `"${field}" must be text.`, 400);
  const t = value.trim();
  if (t.length < min) throw new AIError('BAD_REQUEST', `Please write at least ${min} characters in "${field}".`, 400);
  if (t.length > max) throw new AIError('BAD_REQUEST', `"${field}" is too long (max ${max} characters).`, 400);
  return t;
}

/** Find districts that are literally mentioned in the citizen's own text (English or Turkish names). */
export function detectDistricts(text) {
  // Plain toLowerCase turns "İ" into "i" + combining dot; strip the dot so "İskele" matches "iskele".
  const t = String(text || '').toLowerCase().replace(/̇/g, '');
  const found = [];
  for (const [alias, name] of Object.entries(DISTRICT_ALIASES)) {
    const a = alias.replace(/̇/g, '');
    if (new RegExp(`(^|[^a-zçğıöşü])${a}`, 'i').test(t) && !found.includes(name)) found.push(name);
  }
  return found;
}

export function validateProposal(raw, inputText = '') {
  if (!raw || typeof raw !== 'object') throw new AIError('BAD_JSON', 'The model returned an unexpected format. Please retry.', 502);
  // The district must be grounded in what the citizen actually wrote. A small model
  // can confuse similar names (e.g. Lefkoşa vs Lefke), so code has the final word.
  const mentioned = detectDistricts(inputText);
  let district = normalizeDistrict(raw.district);
  if (!mentioned.includes(district)) district = mentioned[0] || '';
  let note = cleanText(raw.note, 300);
  if (district && /locat|district|place|area|where/i.test(note)) note = '';
  if (/^(none|n\/a|no uncertainty\.?)$/i.test(note)) note = '';
  const out = {
    title: cleanText(raw.title, 140).replace(/^["']|["']$/g, ''),
    category: normalizeCategory(raw.category),
    problem: cleanText(raw.problem, 1500),
    solution: cleanText(raw.solution, 1500),
    summary: cleanText(raw.summary, 400),
    district,
    note,
  };
  const missing = ['title', 'problem', 'solution', 'summary'].filter((k) => out[k].length < 3);
  if (missing.length) {
    throw new AIError('INCOMPLETE', `The model response was missing: ${missing.join(', ')}. Please retry.`, 502);
  }
  return out;
}

export function validateCategorization(raw) {
  if (!raw || typeof raw !== 'object') throw new AIError('BAD_JSON', 'The model returned an unexpected format. Please retry.', 502);
  const confidence = ['high', 'medium', 'low'].includes(String(raw.confidence).toLowerCase())
    ? String(raw.confidence).toLowerCase()
    : 'low';
  return {
    category: normalizeCategory(raw.category),
    confidence,
    reason: cleanText(raw.reason, 300) || 'No explanation provided by the model.',
  };
}

/**
 * Remove sentences that contain numeric statistics. Statistics must come from
 * JavaScript, never from the model, so any number-like claim is dropped.
 */
export function stripStatistics(text) {
  const t = cleanText(text, 1500);
  if (!t) return '';
  const sentences = t.match(/[^.!?]+[.!?]*/g) || [t];
  const kept = sentences.filter((s) => !/(\d+\s*%|%\s*\d+|\bpercent\b|yüzde|\b\d{2,}\b|\b\d+\s+(of|out of)\b)/i.test(s.replace(/\bP\d+\b/g, '')));
  return kept.join(' ').replace(/\s+/g, ' ').trim();
}

/** Validate insights and translate short codes (P1, P2...) back to real proposal ids. */
/** Replace internal reference codes ("P3", "Proposals P3 and P13") in prose with readable titles. */
function replaceCodes(text, titleByCode) {
  if (!text) return text;
  return text
    .replace(/\(\s*P\d+(?:\s*(?:,|and|&)\s*P\d+)*\s*\)/g, '') // drop parenthetical code lists
    .replace(/\b[Pp]roposals?\s+(P\d+(?:\s*(?:,|and|&)\s*P\d+)*)/g, (m, list) => {
      const titles = list.match(/P\d+/g).map((c) => titleByCode[c]).filter(Boolean).map((t) => `"${t}"`);
      return titles.length ? `${titles.length > 1 ? 'proposals' : 'the proposal'} ${titles.join(' and ')}` : 'some proposals';
    })
    .replace(/\bP\d+\b/g, (c) => (titleByCode[c] ? `"${titleByCode[c]}"` : 'a proposal'))
    .replace(/\s+([,.])/g, '$1')
    .replace(/^\w/, (c) => c.toUpperCase());
}

export function validateInsights(raw, codeMap, titleByCode = {}) {
  if (!raw || typeof raw !== 'object') throw new AIError('BAD_JSON', 'The model returned an unexpected format. Please retry.', 502);
  const fix = (s) => replaceCodes(s, titleByCode);
  const mapIds = (ids) => {
    if (!Array.isArray(ids)) return [];
    const seen = new Set();
    for (const id of ids) {
      const code = String(id).trim().toUpperCase().replace(/^#/, '');
      if (codeMap[code]) seen.add(codeMap[code]);
    }
    return [...seen];
  };
  const list = (arr, titleKey, descKey, max) =>
    (Array.isArray(arr) ? arr : [])
      .map((item) => ({
        title: cleanText(item?.[titleKey], 120),
        description: stripStatistics(fix(cleanText(item?.[descKey], 1500))),
        ids: mapIds(item?.ids),
      }))
      .filter((x) => x.title && x.description)
      .slice(0, max);

  const out = {
    overview: stripStatistics(fix(cleanText(raw.overview))),
    concerns: list(raw.concerns, 'title', 'description', 6),
    themes: list(raw.themes, 'theme', 'description', 6),
    groups: list(raw.groups, 'label', 'reason', 5).filter((g) => g.ids.length >= 2),
    summary: stripStatistics(fix(cleanText(raw.summary))),
    limitations: stripStatistics(fix(cleanText(raw.limitations))),
  };
  if (!out.overview && !out.summary) throw new AIError('INCOMPLETE', 'The model returned an empty analysis. Please retry.', 502);
  if (!out.concerns.length && !out.themes.length) throw new AIError('INCOMPLETE', 'The model did not identify any concerns or themes. Please retry.', 502);
  return out;
}

export function validateModeration(raw) {
  if (!raw || typeof raw !== 'object') throw new AIError('BAD_JSON', 'The model returned an unexpected format. Please retry.', 502);
  const issues = [...new Set((Array.isArray(raw.issues) ? raw.issues : []).map((x) => String(x).trim().toLowerCase()).filter((x) => MODERATION_ISSUES.includes(x)))];
  let decision = ['approve', 'review', 'reject'].includes(raw.decision) ? raw.decision : 'review';
  // Keep decision and issues consistent: a small model sometimes says "approve" while listing issues.
  if (decision === 'approve' && issues.length) decision = 'review';
  if (decision !== 'approve' && !issues.length) decision = 'approve';
  return { decision, issues, reason: cleanText(raw.reason, 300) };
}

export function validateResponseDraft(raw) {
  if (!raw || typeof raw !== 'object') throw new AIError('BAD_JSON', 'The model returned an unexpected format. Please retry.', 502);
  const reply = cleanText(raw.reply, 1500);
  if (reply.length < 20) throw new AIError('INCOMPLETE', 'The model returned an empty draft. Please retry.', 502);
  return { reply, note: cleanText(raw.note, 300) };
}

export function validateTranslation(raw, original) {
  if (!raw || typeof raw !== 'object') throw new AIError('BAD_JSON', 'The model returned an unexpected format. Please retry.', 502);
  const out = {
    title: cleanText(raw.title, 200),
    summary: original.summary ? cleanText(raw.summary, 500) : '',
    problem: cleanText(raw.problem, 2000),
    solution: cleanText(raw.solution, 2000),
  };
  if (/^\(?empty\)?$/i.test(out.summary)) out.summary = '';
  const missing = ['title', 'problem', 'solution'].filter((k) => out[k].length < 2);
  if (missing.length) throw new AIError('INCOMPLETE', `The translation was missing: ${missing.join(', ')}. Please retry.`, 502);
  const same = (a, b) => a.trim().toLowerCase() === String(b || '').trim().toLowerCase();
  if (same(out.title, original.title) && same(out.problem, original.problem) && same(out.solution, original.solution)) {
    throw new AIError('UNCHANGED', 'The model returned the original text instead of a translation. Please retry.', 502);
  }
  return out;
}
