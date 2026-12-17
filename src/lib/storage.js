// Safe LocalStorage helpers. Corrupted or missing data never crashes the app.
const PREFIX = 'voc:';

export const KEYS = {
  initialized: 'initialized',
  proposals: 'proposals',
  polls: 'polls',
  userVotes: 'userVotes',
  pollVotes: 'pollVotes',
  activity: 'activity',
  notifications: 'notifications',
  insights: 'insights',
  theme: 'theme',
  browserId: 'browserId',
  lang: 'lang',
  a11y: 'a11y',
  follows: 'follows',
  reports: 'reports',
  institution: 'institution',
  desktopNotify: 'desktopNotify',
  ratings: 'ratings',
  tourDone: 'tourDone',
};

/** Keys that describe the person's own settings; they survive "Reset Demo Data". */
export const SETTINGS_KEYS = ['browserId', 'theme', 'lang', 'a11y', 'desktopNotify', 'tourDone'];

export function load(key, fallback, isValid = () => true) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw === null) return fallback;
    const value = JSON.parse(raw);
    return isValid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function remove(key) {
  try { localStorage.removeItem(PREFIX + key); } catch { /* ignore */ }
}

export function uid(prefix = 'id') {
  const rand = (typeof crypto !== 'undefined' && crypto.randomUUID)
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

/** A random identifier for this browser. Not authentication - just local attribution. */
export function getBrowserId() {
  let id = load(KEYS.browserId, null, (v) => typeof v === 'string');
  if (!id) {
    id = uid('citizen');
    save(KEYS.browserId, id);
  }
  return id;
}

export const isArray = (v) => Array.isArray(v);
export const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** Repair a proposal object loaded from storage so older/corrupted records still render. */
export function sanitizeProposal(p) {
  if (!isObject(p) || typeof p.id !== 'string') return null;
  return {
    id: p.id,
    title: String(p.title || 'Untitled proposal'),
    category: String(p.category || 'Other'),
    district: String(p.district || 'Nicosia'),
    problem: String(p.problem || ''),
    solution: String(p.solution || ''),
    summary: String(p.summary || ''),
    author: String(p.author || ''),
    anonymous: !!p.anonymous,
    createdAt: p.createdAt || new Date().toISOString(),
    status: String(p.status || 'Submitted'),
    statusHistory: isArray(p.statusHistory) ? p.statusHistory.filter(isObject) : [],
    support: Number.isFinite(p.support) ? Math.max(0, p.support) : 0,
    oppose: Number.isFinite(p.oppose) ? Math.max(0, p.oppose) : 0,
    comments: isArray(p.comments) ? p.comments.filter((c) => isObject(c) && c.text).map((c) => ({ ...c, moderation: sanitizeModeration(c.moderation) })) : [],
    aiAssisted: !!p.aiAssisted,
    browserId: String(p.browserId || ''),
    demo: !!p.demo,
    photos: isArray(p.photos) ? p.photos.filter((x) => typeof x === 'string').slice(0, 3) : [],
    responses: isArray(p.responses) ? p.responses.filter((r) => isObject(r) && r.text && r.institutionId).map((r) => ({
      ...r,
      helpful: {
        yes: Math.max(0, Number(r.helpful?.yes) || 0),
        no: Math.max(0, Number(r.helpful?.no) || 0),
      },
    })) : [],
    moderation: sanitizeModeration(p.moderation),
    lang: ['en', 'tr'].includes(p.lang) ? p.lang : (p.demo ? 'en' : ''),
  };
}

const MOD_STATES = ['approved', 'pending', 'removed'];
/** Moderation record: approved items are public; pending ones wait for a moderator; removed ones are hidden. */
export function sanitizeModeration(m) {
  if (!isObject(m)) return { state: 'approved', issues: [], reports: 0 };
  return {
    state: MOD_STATES.includes(m.state) ? m.state : 'approved',
    issues: isArray(m.issues) ? m.issues.map(String) : [],
    reports: Number.isFinite(m.reports) ? m.reports : 0,
    source: m.source ? String(m.source) : undefined,
    reason: m.reason ? String(m.reason) : undefined,
    date: m.date || undefined,
    ai: isObject(m.ai) ? m.ai : undefined,
  };
}

export const isPublic = (x) => !x.moderation || x.moderation.state === 'approved';

export function sanitizePoll(p) {
  if (!isObject(p) || typeof p.id !== 'string' || !isArray(p.options)) return null;
  return {
    id: p.id,
    question: String(p.question || 'Untitled poll'),
    description: String(p.description || ''),
    category: String(p.category || 'Other'),
    createdAt: p.createdAt || new Date().toISOString(),
    closed: !!p.closed,
    demo: !!p.demo,
    options: p.options.filter(isObject).map((o) => ({ id: String(o.id), label: String(o.label || ''), votes: Number.isFinite(o.votes) ? o.votes : 0 })),
  };
}

const needsModeration = (m) => !!m && (m.state === 'pending' || (m.state === 'approved' && m.reports > 0));
/** Number of proposals and comments waiting for a moderator (pending or reported). */
export function moderationQueueCount(proposals) {
  return proposals.reduce((n, p) => {
    if (p.moderation?.state === 'removed') return n;
    return n + (needsModeration(p.moderation) ? 1 : 0) + p.comments.filter((c) => needsModeration(c.moderation)).length;
  }, 0);
}
