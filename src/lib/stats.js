// All numerical statistics are calculated here with plain JavaScript.
// The LLM never produces numbers shown on the platform.
import { CATEGORIES, DISTRICTS, STATUSES } from '../data/demoData.js';
import { getLocale } from './i18n.js';

export function computeStats(proposals, polls) {
  const totalVotes = proposals.reduce((s, p) => s + p.support + p.oppose, 0);
  const totalSupport = proposals.reduce((s, p) => s + p.support, 0);
  const totalComments = proposals.reduce((s, p) => s + p.comments.length, 0);
  const pollVotes = polls.reduce((s, poll) => s + poll.options.reduce((a, o) => a + o.votes, 0), 0);

  const byCategory = CATEGORIES.map((name) => ({
    name,
    count: proposals.filter((p) => p.category === name).length,
    support: proposals.filter((p) => p.category === name).reduce((s, p) => s + p.support, 0),
  }));
  const byDistrict = DISTRICTS.map((d) => ({
    name: d.id,
    label: d.label,
    count: proposals.filter((p) => p.district === d.id).length,
  }));
  const byStatus = STATUSES.map((name) => ({ name, count: proposals.filter((p) => p.status === name).length }));

  return {
    totalProposals: proposals.length,
    totalVotes,
    totalSupport,
    totalComments,
    pollVotes,
    activePolls: polls.filter((p) => !p.closed).length,
    resolved: proposals.filter((p) => p.status === 'Resolved').length,
    inProgress: proposals.filter((p) => p.status === 'In Progress').length,
    byCategory,
    byDistrict,
    byStatus,
    trend: weeklyTrend(proposals),
    topSupported: [...proposals].sort((a, b) => b.support - a.support).slice(0, 5),
    trending: trending(proposals, 4),
    priorities: [...byCategory].filter((c) => c.count > 0).sort((a, b) => b.support - a.support).slice(0, 5),
  };
}

/** Proposals and comments per week for the last 8 weeks. */
export function weeklyTrend(proposals, weeks = 8) {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (weeks * 7 - 1));
  const buckets = Array.from({ length: weeks }, (_, i) => {
    const d = new Date(start.getTime() + i * 7 * 86400000);
    return { week: d.toLocaleDateString(getLocale(), { day: 'numeric', month: 'short' }), proposals: 0, comments: 0, startMs: d.getTime() };
  });
  const idx = (iso) => Math.floor((new Date(iso).getTime() - start.getTime()) / (7 * 86400000));
  for (const p of proposals) {
    const i = idx(p.createdAt);
    if (i >= 0 && i < weeks) buckets[i].proposals += 1;
    for (const c of p.comments) {
      const j = idx(c.createdAt);
      if (j >= 0 && j < weeks) buckets[j].comments += 1;
    }
  }
  return buckets;
}

/** Engagement score that favours recent activity. */
export function trending(proposals, n = 4) {
  const now = Date.now();
  return [...proposals]
    .filter((p) => p.status !== 'Rejected')
    .map((p) => {
      const ageDays = Math.max(1, (now - new Date(p.createdAt).getTime()) / 86400000);
      return { p, score: (p.support + p.comments.length * 5) / Math.pow(ageDays + 2, 0.8) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, n)
    .map((x) => x.p);
}

export function supportPercent(p) {
  const total = p.support + p.oppose;
  return total ? Math.round((p.support / total) * 100) : 0;
}

/** Recent activity derived from stored data (proposals, comments, status changes, official responses). */
export function recentActivity(proposals, limit = 10) {
  const events = [];
  for (const p of proposals) {
    events.push({ type: 'proposal', date: p.createdAt, key: 'activity.newProposal', vars: { title: p.title }, refId: p.id });
    for (const c of p.comments) {
      if (c.moderation?.state && c.moderation.state !== 'approved') continue;
      events.push({ type: 'comment', date: c.createdAt, key: 'activity.commented', vars: { name: c.author || null, title: p.title }, refId: p.id });
    }
    for (const h of p.statusHistory.slice(1)) events.push({ type: 'status', date: h.date, key: 'activity.statusMoved', vars: { title: p.title, status: h.status }, refId: p.id });
    for (const r of p.responses || []) events.push({ type: 'response', date: r.createdAt, key: 'activity.officialResponse', vars: { inst: r.institutionId, title: p.title }, refId: p.id });
  }
  return events.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, limit);
}

const DAY = 86400000;
const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Days from submission to the first institutional action (official response or status change). */
export function firstActionDays(p) {
  const times = [
    ...(p.responses || []).map((r) => new Date(r.createdAt).getTime()),
    ...p.statusHistory.slice(1).map((h) => new Date(h.date).getTime()),
  ].filter(Number.isFinite);
  if (!times.length) return null;
  return Math.max(0, (Math.min(...times) - new Date(p.createdAt).getTime()) / DAY);
}

/** Transparency metrics: how quickly and how often institutions respond. Plain JavaScript. */
export function responsiveness(proposals) {
  const days = proposals.map(firstActionDays).filter((d) => d !== null);
  const withResponse = proposals.filter((p) => (p.responses || []).length > 0).length;
  const waiting = proposals.filter((p) => firstActionDays(p) === null && p.status === 'Submitted');
  return {
    total: proposals.length,
    withResponse,
    responseRate: proposals.length ? Math.round((withResponse / proposals.length) * 100) : 0,
    actedOn: days.length,
    medianDays: days.length ? Math.round(median(days) * 10) / 10 : null,
    waiting: waiting.length,
    oldestWaitingDays: waiting.length ? Math.floor(Math.max(...waiting.map((p) => (Date.now() - new Date(p.createdAt).getTime()) / DAY))) : null,
    ...satisfaction(proposals),
  };
}

/** Citizen satisfaction with official responses ("Was this response helpful?"). */
export function satisfaction(proposals) {
  let yes = 0;
  let no = 0;
  for (const p of proposals) for (const r of p.responses || []) { yes += r.helpful?.yes || 0; no += r.helpful?.no || 0; }
  const ratings = yes + no;
  return { ratings, helpfulPct: ratings ? Math.round((yes / ratings) * 100) : null };
}

/** Per-district figures for the map. */
export function districtStats(proposals) {
  return DISTRICTS.map((d) => {
    const list = proposals.filter((p) => p.district === d.id);
    const cats = CATEGORIES.map((c) => ({ name: c, count: list.filter((p) => p.category === c).length })).filter((c) => c.count).sort((a, b) => b.count - a.count);
    return {
      id: d.id,
      count: list.length,
      support: list.reduce((s, p) => s + p.support, 0),
      open: list.filter((p) => p.status !== 'Resolved' && p.status !== 'Rejected').length,
      resolved: list.filter((p) => p.status === 'Resolved').length,
      topCategory: cats[0]?.name || null,
      categories: cats,
      proposals: [...list].sort((a, b) => b.support - a.support),
    };
  });
}
