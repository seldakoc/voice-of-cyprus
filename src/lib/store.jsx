import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { DEMO_POLLS, DEMO_PROPOSALS } from '../data/demoData.js';
import {
  KEYS, SETTINGS_KEYS, load, save, remove, uid, getBrowserId, isArray, isObject, sanitizeProposal, sanitizePoll, isPublic,
} from './storage.js';
import { api } from './api.js';
import { setLang as setI18nLang, detectLang, tm } from './i18n.js';
import { checkContent } from './moderation.js';
import { deletePhotos, clearPhotos } from './photos.js';
import { institutionById } from '../data/institutions.js';

const AppContext = createContext(null);
export const useApp = () => useContext(AppContext);

const clone = (x) => JSON.parse(JSON.stringify(x));

function initialData() {
  const initialized = load(KEYS.initialized, false);
  let proposals = load(KEYS.proposals, null, isArray);
  let polls = load(KEYS.polls, null, isArray);
  // Demo data is only written on the very first launch (or if storage was wiped/corrupted).
  if (!initialized || proposals === null) proposals = clone(DEMO_PROPOSALS);
  if (!initialized || polls === null) polls = clone(DEMO_POLLS).map((p) => ({ ...p, demo: true }));
  save(KEYS.initialized, true);
  return {
    proposals: proposals.map(sanitizeProposal).filter(Boolean),
    polls: polls.map(sanitizePoll).filter(Boolean),
  };
}

function preferredTheme() {
  const saved = load(KEYS.theme, null, (v) => v === 'light' || v === 'dark');
  if (saved) return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function initialLang() {
  const lang = load(KEYS.lang, null, (v) => ['en', 'tr'].includes(v)) || detectLang();
  setI18nLang(lang);
  return lang;
}

const DEFAULT_A11Y = { text: 'normal', contrast: false, motion: false };
function initialA11y() {
  const a = load(KEYS.a11y, DEFAULT_A11Y, isObject);
  return { ...DEFAULT_A11Y, ...a };
}

// ---------------- Hash router ----------------
function parseHash() {
  const h = window.location.hash.replace(/^#\/?/, '');
  const [path, ...rest] = h.split('/');
  return { page: path || 'home', param: rest.join('/') ? decodeURIComponent(rest.join('/')) : null };
}

export function navigate(page, param) {
  window.location.hash = `/${page}${param ? '/' + encodeURIComponent(param) : ''}`;
}

export function AppProvider({ children }) {
  const browserId = useMemo(getBrowserId, []);
  const [lang, setLangState] = useState(initialLang);
  const [data, setData] = useState(initialData);
  const [userVotes, setUserVotes] = useState(() => load(KEYS.userVotes, {}, isObject));
  const [pollVotes, setPollVotes] = useState(() => load(KEYS.pollVotes, {}, isObject));
  const [activity, setActivity] = useState(() => load(KEYS.activity, [], isArray));
  const [notifications, setNotifications] = useState(() => load(KEYS.notifications, [], isArray));
  const [insights, setInsights] = useState(() => load(KEYS.insights, null, (v) => isObject(v) && isObject(v.insights)));
  const [follows, setFollows] = useState(() => load(KEYS.follows, {}, isObject));
  const [reports, setReports] = useState(() => load(KEYS.reports, {}, isObject));
  const [ratings, setRatings] = useState(() => load(KEYS.ratings, {}, isObject));
  const [unlocked, setUnlocked] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('voc:unlocked') || '{}') || {}; } catch { return {}; }
  });
  const [institutionId, setInstitutionId] = useState(() => load(KEYS.institution, null, (v) => typeof v === 'string' && !!institutionById(v)));
  const [desktopNotify, setDesktopNotify] = useState(() => load(KEYS.desktopNotify, false, (v) => typeof v === 'boolean'));
  const [a11y, setA11y] = useState(initialA11y);
  const [theme, setTheme] = useState(preferredTheme);
  const [route, setRoute] = useState(parseHash);
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const [ai, setAi] = useState({ state: 'checking', message: '', model: 'qwen3:4b' });
  const [aiBusy, setAiBusy] = useState(false);
  const aiBusyRef = useRef(false);

  // Persist
  useEffect(() => { save(KEYS.proposals, data.proposals); }, [data.proposals]);
  useEffect(() => { save(KEYS.polls, data.polls); }, [data.polls]);
  useEffect(() => { save(KEYS.userVotes, userVotes); }, [userVotes]);
  useEffect(() => { save(KEYS.pollVotes, pollVotes); }, [pollVotes]);
  useEffect(() => { save(KEYS.activity, activity.slice(0, 300)); }, [activity]);
  useEffect(() => { save(KEYS.notifications, notifications.slice(0, 100)); }, [notifications]);
  useEffect(() => { save(KEYS.follows, follows); }, [follows]);
  useEffect(() => { save(KEYS.reports, reports); }, [reports]);
  useEffect(() => { save(KEYS.ratings, ratings); }, [ratings]);
  useEffect(() => { try { sessionStorage.setItem('voc:unlocked', JSON.stringify(unlocked)); } catch { /* private mode */ } }, [unlocked]);
  useEffect(() => { save(KEYS.institution, institutionId); }, [institutionId]);
  useEffect(() => { save(KEYS.desktopNotify, desktopNotify); }, [desktopNotify]);
  useEffect(() => {
    save(KEYS.theme, theme);
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    save(KEYS.a11y, a11y);
    const root = document.documentElement.dataset;
    root.text = a11y.text;
    root.contrast = a11y.contrast ? 'high' : 'normal';
    root.motion = a11y.motion ? 'reduce' : 'normal';
  }, [a11y]);

  const changeLang = useCallback((l) => {
    setI18nLang(l);
    save(KEYS.lang, l);
    setLangState(l);
  }, []);

  // Router
  useEffect(() => {
    const onHash = () => {
      setRoute(parseHash());
      window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // ---------------- Toasts ----------------
  const toast = useCallback((message, type = 'success') => {
    const id = uid('t');
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);
  const dismissToast = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  /** Promise-based confirmation dialog. */
  const confirm = useCallback((opts) => new Promise((resolve) => {
    setConfirmState({ ...opts, resolve: (v) => { setConfirmState(null); resolve(v); } });
  }), []);

  // ---------------- AI status ----------------
  const refreshAiStatus = useCallback(async () => {
    if (aiBusyRef.current) return;
    try {
      const s = await api.aiStatus();
      setAi({ state: s.busy ? 'processing' : s.online ? 'online' : 'offline', message: s.message, model: s.model, loaded: s.loaded, code: s.online ? null : s.ollama ? 'MODEL_MISSING' : 'OFFLINE' });
    } catch (err) {
      setAi({ state: 'offline', message: err.message, model: 'qwen3:4b', code: err.code || 'BACKEND_OFFLINE' });
    }
  }, []);

  useEffect(() => {
    refreshAiStatus();
    const t = setInterval(refreshAiStatus, 15000);
    return () => clearInterval(t);
  }, [refreshAiStatus]);

  /** Run an AI request with a global lock so only one runs at a time. */
  const runAI = useCallback(async (fn) => {
    if (aiBusyRef.current) {
      const e = new Error('The local AI is already processing a request. Please wait.');
      e.code = 'BUSY';
      throw e;
    }
    aiBusyRef.current = true;
    setAiBusy(true);
    setAi((a) => ({ ...a, state: 'processing' }));
    try {
      const result = await fn();
      setAi((a) => ({ ...a, state: 'online', message: `Local model ${a.model} is ready.`, loaded: true, code: null }));
      return result;
    } catch (err) {
      if (['OFFLINE', 'MODEL_MISSING', 'BACKEND_OFFLINE'].includes(err.code)) setAi((a) => ({ ...a, state: 'offline', message: err.message, code: err.code }));
      else setAi((a) => ({ ...a, state: 'online' }));
      throw err;
    } finally {
      aiBusyRef.current = false;
      setAiBusy(false);
      setTimeout(refreshAiStatus, 500);
    }
  }, [refreshAiStatus]);

  // ---------------- Activity & notifications ----------------
  // Entries are stored as { key, vars } and translated when displayed.
  const logActivity = useCallback((type, key, vars, refId) => {
    setActivity((a) => [{ id: uid('a'), type, key, vars, refId, date: new Date().toISOString() }, ...a]);
  }, []);
  const desktopRef = useRef(desktopNotify);
  desktopRef.current = desktopNotify;
  const notify = useCallback((key, vars, refId) => {
    setNotifications((n) => [{ id: uid('n'), key, vars, refId, date: new Date().toISOString(), read: false }, ...n]);
    if (desktopRef.current && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        const n = new Notification('Voice of Cyprus', { body: tm(key, vars), icon: '/icon-192.png', tag: refId || undefined });
        n.onclick = () => { window.focus(); if (refId) navigate('proposal', refId); n.close(); };
      } catch { /* some browsers only allow notifications from a service worker */ }
    }
  }, []);
  const markNotificationsRead = useCallback(() => setNotifications((n) => n.map((x) => ({ ...x, read: true }))), []);
  const clearNotifications = useCallback(() => setNotifications([]), []);

  const enableDesktopNotify = useCallback(async (on) => {
    if (!on) { setDesktopNotify(false); return 'off'; }
    if (typeof Notification === 'undefined') return 'unsupported';
    let perm = Notification.permission;
    if (perm === 'default') perm = await Notification.requestPermission();
    setDesktopNotify(perm === 'granted');
    return perm;
  }, []);

  const updateProposal = (id, fn) => setData((d) => ({ ...d, proposals: d.proposals.map((p) => (p.id === id ? fn(p) : p)) }));
  const findProposal = (id) => data.proposals.find((p) => p.id === id);

  // Following: your own proposals and the ones you voted on are followed automatically,
  // unless you explicitly unfollow them.
  const isFollowing = useCallback((p) => {
    if (!p) return false;
    if (typeof follows[p.id] === 'boolean') return follows[p.id];
    return p.browserId === browserId || !!userVotes[p.id];
  }, [follows, browserId, userVotes]);
  const toggleFollow = useCallback((p) => {
    const next = !isFollowing(p);
    setFollows((f) => ({ ...f, [p.id]: next }));
    return next;
  }, [isFollowing]);

  // ---------------- Proposals ----------------
  /** moderation: { state: 'approved' | 'pending', issues, source, reason } decided by the submit flow. */
  const addProposal = useCallback((input, moderation) => {
    const now = new Date().toISOString();
    const proposal = sanitizeProposal({
      ...input,
      id: uid('prop'),
      createdAt: now,
      status: 'Submitted',
      statusHistory: [{ status: 'Submitted', note: '', date: now }],
      support: 0,
      oppose: 0,
      comments: [],
      responses: [],
      browserId,
      demo: false,
      moderation: { state: 'approved', issues: [], reports: 0, ...moderation, date: now },
    });
    setData((d) => ({ ...d, proposals: [proposal, ...d.proposals] }));
    logActivity('proposal', 'activity.youSubmitted', { title: proposal.title }, proposal.id);
    if (proposal.moderation.state === 'pending') notify('notif.pendingProposal', { title: proposal.title }, proposal.id);
    else notify('notif.published', { title: proposal.title }, proposal.id);
    return proposal.id;
  }, [browserId, logActivity, notify]);

  const vote = useCallback((id, type) => {
    const prev = userVotes[id];
    const next = prev === type ? null : type; // clicking the same button removes the vote
    updateProposal(id, (p) => {
      const q = { ...p };
      if (prev) q[prev] = Math.max(0, q[prev] - 1);
      if (next) q[next] = q[next] + 1;
      return q;
    });
    setUserVotes((v) => {
      const copy = { ...v };
      if (next) copy[id] = next; else delete copy[id];
      return copy;
    });
    const title = findProposal(id)?.title || '';
    logActivity('vote', next ? (next === 'support' ? 'activity.youSupported' : 'activity.youOpposed') : 'activity.youRemovedVote', { title }, id);
    return next;
  }, [userVotes, data.proposals, logActivity]);

  /** Adds a comment. Comments that fail the instant rule check wait for a moderator. */
  const addComment = useCallback((id, text, author) => {
    const check = checkContent(text, author);
    const now = new Date().toISOString();
    const comment = {
      id: uid('c'),
      author: author?.trim() || '',
      text: text.trim().slice(0, 1000),
      createdAt: now,
      browserId,
      moderation: check.ok
        ? { state: 'approved', issues: [], reports: 0 }
        : { state: 'pending', issues: check.issues.map((i) => i.code), reports: 0, source: 'rules', date: now },
    };
    updateProposal(id, (p) => ({ ...p, comments: [...p.comments, comment] }));
    const title = findProposal(id)?.title || '';
    logActivity('comment', 'activity.youCommented', { title }, id);
    return { pending: !check.ok, issues: check.issues };
  }, [browserId, data.proposals, logActivity]);

  const updateStatus = useCallback((id, status, note, by) => {
    const date = new Date().toISOString();
    const p = findProposal(id);
    updateProposal(id, (q) => ({ ...q, status, statusHistory: [...q.statusHistory, { status, note: note?.trim() || '', date, by: by || undefined }] }));
    logActivity('admin', by ? 'activity.instChangedStatus' : 'activity.adminChangedStatus', { title: p?.title, status, inst: by }, id);
    if (p && isFollowing(p)) notify('notif.statusChanged', { title: p.title, status }, id);
  }, [data.proposals, isFollowing, logActivity, notify]);

  /** Publish an official response from an institution, optionally with a status change. */
  const addResponse = useCallback((id, institutionId, text, status, note) => {
    const now = new Date().toISOString();
    const p = findProposal(id);
    const response = { id: uid('r'), institutionId, text: text.trim().slice(0, 2000), createdAt: now, helpful: { yes: 0, no: 0 } };
    updateProposal(id, (q) => {
      const next = { ...q, responses: [...(q.responses || []), response] };
      if (status && status !== q.status) {
        next.status = status;
        next.statusHistory = [...q.statusHistory, { status, note: note?.trim() || '', date: now, by: institutionId }];
      }
      return next;
    });
    logActivity('admin', 'activity.instResponded', { inst: institutionId, title: p?.title }, id);
    if (p && isFollowing(p)) notify('notif.officialResponse', { inst: institutionId, title: p.title }, id);
  }, [data.proposals, isFollowing, logActivity, notify]);

  /** Citizens rate an official response once per browser: 'yes' (helpful) or 'no'. Clicking the same answer again removes it. */
  const rateResponse = useCallback((proposalId, responseId, value) => {
    const prev = ratings[responseId];
    const next = prev === value ? null : value;
    updateProposal(proposalId, (q) => ({
      ...q,
      responses: q.responses.map((r) => {
        if (r.id !== responseId) return r;
        const h = { ...r.helpful };
        if (prev) h[prev] = Math.max(0, h[prev] - 1);
        if (next) h[next] += 1;
        return { ...r, helpful: h };
      }),
    }));
    setRatings((m) => { const c = { ...m }; if (next) c[responseId] = next; else delete c[responseId]; return c; });
    return next;
  }, [ratings]);

  const deleteProposal = useCallback((id) => {
    const p = findProposal(id);
    setData((d) => ({ ...d, proposals: d.proposals.filter((x) => x.id !== id) }));
    setUserVotes((v) => { const c = { ...v }; delete c[id]; return c; });
    if (p?.photos?.length) deletePhotos(p.photos);
    logActivity('admin', 'activity.adminDeleted', { title: p?.title }, null);
  }, [data.proposals, logActivity]);

  // ---------------- Moderation ----------------
  /** Citizens can report a proposal or a comment once per browser. Reported items stay visible until a moderator decides. */
  const report = useCallback((proposalId, commentId) => {
    const key = commentId ? `${proposalId}/${commentId}` : proposalId;
    if (reports[key]) return false;
    setReports((r) => ({ ...r, [key]: new Date().toISOString() }));
    const bump = (m) => ({ ...m, reports: (m?.reports || 0) + 1, issues: [...new Set([...(m?.issues || []), 'reported'])] });
    updateProposal(proposalId, (p) => (commentId
      ? { ...p, comments: p.comments.map((c) => (c.id === commentId ? { ...c, moderation: bump(c.moderation) } : c)) }
      : { ...p, moderation: bump(p.moderation) }));
    return true;
  }, [reports]);

  /** Moderator decision: 'approve' publishes the item, 'remove' hides it. */
  const moderate = useCallback((proposalId, commentId, action) => {
    const now = new Date().toISOString();
    const decide = (m) => (action === 'approve'
      ? { ...m, state: 'approved', issues: [], reports: 0, date: now }
      : { ...m, state: 'removed', date: now });
    const p = findProposal(proposalId);
    updateProposal(proposalId, (q) => (commentId
      ? { ...q, comments: q.comments.map((c) => (c.id === commentId ? { ...c, moderation: decide(c.moderation) } : c)) }
      : { ...q, moderation: decide(q.moderation) }));
    logActivity('admin', action === 'approve' ? 'activity.modApproved' : 'activity.modRemoved', { title: p?.title }, proposalId);
    if (!commentId && p && p.browserId === browserId && p.moderation.state === 'pending') {
      notify(action === 'approve' ? 'notif.modApproved' : 'notif.modRemoved', { title: p.title }, proposalId);
    }
  }, [data.proposals, browserId, logActivity, notify]);

  /** Store the result of an AI moderation check on an item in the queue. */
  const setAiModeration = useCallback((proposalId, commentId, result) => {
    const apply = (m) => ({ ...m, ai: { decision: result.decision, issues: result.issues, reason: result.reason } });
    updateProposal(proposalId, (q) => (commentId
      ? { ...q, comments: q.comments.map((c) => (c.id === commentId ? { ...c, moderation: apply(c.moderation) } : c)) }
      : { ...q, moderation: apply(q.moderation) }));
  }, []);

  // ---------------- Polls ----------------
  const votePoll = useCallback((pollId, optionId) => {
    if (pollVotes[pollId]) return false;
    setData((d) => ({
      ...d,
      polls: d.polls.map((p) => (p.id === pollId ? { ...p, options: p.options.map((o) => (o.id === optionId ? { ...o, votes: o.votes + 1 } : o)) } : p)),
    }));
    setPollVotes((v) => ({ ...v, [pollId]: optionId }));
    const poll = data.polls.find((p) => p.id === pollId);
    logActivity('poll', 'activity.youVotedPoll', { question: poll?.question }, pollId);
    return true;
  }, [pollVotes, data.polls, logActivity]);

  const createPoll = useCallback(({ question, description, category, options }) => {
    const poll = {
      id: uid('poll'),
      question: question.trim(),
      description: description.trim(),
      category,
      createdAt: new Date().toISOString(),
      closed: false,
      demo: false,
      options: options.map((label, i) => ({ id: String.fromCharCode(97 + i), label: label.trim(), votes: 0 })),
    };
    setData((d) => ({ ...d, polls: [poll, ...d.polls] }));
    logActivity('admin', 'activity.adminCreatedPoll', { question: poll.question }, poll.id);
    notify('notif.newPoll', { question: poll.question }, null);
  }, [logActivity, notify]);

  const setPollClosed = useCallback((pollId, closed) => {
    setData((d) => ({ ...d, polls: d.polls.map((p) => (p.id === pollId ? { ...p, closed } : p)) }));
    const poll = data.polls.find((p) => p.id === pollId);
    logActivity('admin', closed ? 'activity.adminClosedPoll' : 'activity.adminReopenedPoll', { question: poll?.question }, pollId);
  }, [data.polls, logActivity]);

  const deletePoll = useCallback((pollId) => {
    setData((d) => ({ ...d, polls: d.polls.filter((p) => p.id !== pollId) }));
  }, []);

  // ---------------- Insights & reset ----------------
  const saveInsights = useCallback((result) => {
    setInsights(result);
    save(KEYS.insights, result);
  }, []);

  const resetDemo = useCallback(() => {
    Object.values(KEYS).filter((k) => !SETTINGS_KEYS.includes(k)).forEach(remove);
    clearPhotos();
    setData({ proposals: clone(DEMO_PROPOSALS).map(sanitizeProposal).filter(Boolean), polls: clone(DEMO_POLLS).map((p) => ({ ...p, demo: true })) });
    setUserVotes({});
    setPollVotes({});
    setActivity([]);
    setNotifications([]);
    setInsights(null);
    setFollows({});
    setReports({});
    setRatings({});
    setInstitutionId(null);
    save(KEYS.initialized, true);
  }, []);

  // Public view: only approved proposals and comments. Moderators use allProposals.
  const publicProposals = useMemo(
    () => data.proposals.filter(isPublic).map((p) => (p.comments.every(isPublic) ? p : { ...p, comments: p.comments.filter(isPublic) })),
    [data.proposals],
  );

  const value = {
    browserId,
    lang,
    setLang: changeLang,
    proposals: publicProposals,
    allProposals: data.proposals,
    polls: data.polls,
    userVotes,
    pollVotes,
    activity,
    notifications,
    insights,
    theme,
    route,
    toasts,
    confirmState,
    ai,
    aiBusy,
    a11y,
    setA11y: (patch) => setA11y((a) => ({ ...a, ...patch })),
    follows,
    reports,
    ratings,
    unlocked,
    unlock: (area) => setUnlocked((u) => ({ ...u, [area]: true })),
    lock: (area) => setUnlocked((u) => ({ ...u, [area]: false })),
    institutionId,
    setInstitutionId,
    desktopNotify,
    enableDesktopNotify,
    toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
    toast,
    dismissToast,
    confirm,
    refreshAiStatus,
    runAI,
    addProposal,
    vote,
    addComment,
    updateStatus,
    addResponse,
    rateResponse,
    deleteProposal,
    isFollowing,
    toggleFollow,
    report,
    moderate,
    setAiModeration,
    votePoll,
    createPoll,
    setPollClosed,
    deletePoll,
    saveInsights,
    resetDemo,
    markNotificationsRead,
    clearNotifications,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
