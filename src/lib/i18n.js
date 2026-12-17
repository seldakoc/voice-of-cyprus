// Minimal translation layer: no library needed.
// The interface language is kept in the app store; components call t('key', { vars }).
// Missing keys fall back to English, then to the key itself, so nothing ever crashes.
import en from '../i18n/en.js';
import tr from '../i18n/tr.js';

export const LANGS = [
  { id: 'en', label: 'English', short: 'EN', locale: 'en-GB' },
  { id: 'tr', label: 'Türkçe', short: 'TR', locale: 'tr-TR' },
];
const DICTS = { en, tr };

let current = 'en';
export const getLang = () => current;
export const getLocale = () => LANGS.find((l) => l.id === current)?.locale || 'en-GB';
export function setLang(lang) {
  current = DICTS[lang] ? lang : 'en';
  if (typeof document !== 'undefined') document.documentElement.lang = current;
}

/** Pick a sensible starting language from the browser settings. */
export function detectLang() {
  const nav = (typeof navigator !== 'undefined' && (navigator.languages || [navigator.language])) || [];
  for (const l of nav) {
    const code = String(l || '').slice(0, 2).toLowerCase();
    if (DICTS[code]) return code;
  }
  return 'en';
}

function lookup(dict, key, n) {
  if (typeof n === 'number') {
    const plural = dict[`${key}_${n === 1 ? 'one' : 'other'}`];
    if (plural !== undefined) return plural;
  }
  return dict[key];
}

export function t(key, vars) {
  const n = vars?.n;
  let s = lookup(DICTS[current], key, n);
  if (s === undefined) s = lookup(en, key, n);
  if (s === undefined) return key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m));
  return s;
}

/** True if a translation exists (used for optional labels). */
export const has = (key) => DICTS[current][key] !== undefined || en[key] !== undefined;

export const tCat = (c) => (has(`cat.${c}`) ? t(`cat.${c}`) : c);
export const tStatus = (s) => (has(`status.${s}`) ? t(`status.${s}`) : s);
export const tInst = (id) => (has(`inst.${id}`) ? t(`inst.${id}`) : id);

/** Turn an API error into a message in the interface language. */
export function errorText(err) {
  const code = err?.code;
  if (code && has(`err.${code}`)) return t(`err.${code}`);
  return err?.message || t('err.generic');
}

/**
 * Translate a stored message (notification or activity entry). Messages are stored as
 * { key, vars } so they follow the interface language even after they were created.
 * Status and institution values are translated too.
 */
export function tm(key, vars = {}) {
  const v = { ...vars };
  if (v.status) v.status = tStatus(v.status);
  if (v.inst) v.inst = tInst(v.inst);
  if ('name' in v && !v.name) v.name = t('common.anonymous');
  return t(key, v);
}
