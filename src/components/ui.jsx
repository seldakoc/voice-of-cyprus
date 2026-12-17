import {
  GraduationCap, HeartPulse, Briefcase, Bus, Leaf, Building2, PawPrint, ShieldCheck, MonitorSmartphone, Layers,
  ThumbsUp, ThumbsDown, MessageSquare, MapPin, Calendar, User, Sparkles, Inbox, CheckCircle2, AlertTriangle, Info, X, XCircle,
  Cpu, Loader2, WifiOff, Landmark, Hourglass, Flag, Bell, BellOff, EyeOff,
} from 'lucide-react';
import { useApp, navigate } from '../lib/store.jsx';
import { formatDate, districtLabel, authorName, nf } from '../lib/format.js';
import { supportPercent } from '../lib/stats.js';
import { t, tCat, tStatus } from '../lib/i18n.js';
import { PhotoThumb } from './photos.jsx';

export const CATEGORY_ICONS = {
  Education: GraduationCap,
  Healthcare: HeartPulse,
  Economy: Briefcase,
  Transportation: Bus,
  Environment: Leaf,
  'Public Infrastructure': Building2,
  'Animal Welfare': PawPrint,
  'Public Safety': ShieldCheck,
  'Digital Government': MonitorSmartphone,
  Other: Layers,
};

export function Logo({ size = 40 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="logo-mark">
      <rect width="64" height="64" rx="16" fill="var(--navy)" />
      <path d="M32 12c-8.8 0-16 6.6-16 14.8 0 4.7 2.4 8.9 6.1 11.6L20 50l9.6-6.2c.8.1 1.6.2 2.4.2 8.8 0 16-6.6 16-14.8S40.8 12 32 12z" fill="var(--teal)" />
      <path d="M25 28.5l4.6 4.6L39.5 23" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CategoryBadge({ category }) {
  const Icon = CATEGORY_ICONS[category] || Layers;
  return (
    <span className="badge badge-category">
      <Icon size={13} aria-hidden="true" /> {tCat(category)}
    </span>
  );
}

const STATUS_CLASS = {
  Submitted: 'st-submitted',
  'Under Review': 'st-review',
  'In Progress': 'st-progress',
  Resolved: 'st-resolved',
  Rejected: 'st-rejected',
};
export function StatusBadge({ status }) {
  return <span className={`badge badge-status ${STATUS_CLASS[status] || ''}`}><span className="dot" aria-hidden="true" />{tStatus(status)}</span>;
}

export function ModerationBadge({ item }) {
  const state = item?.moderation?.state;
  if (state === 'pending') return <span className="badge badge-pending"><Hourglass size={12} aria-hidden="true" /> {t('mod.awaiting')}</span>;
  if (state === 'removed') return <span className="badge badge-removed"><EyeOff size={12} aria-hidden="true" /> {t('mod.removedBadge')}</span>;
  return null;
}

export function StatCard({ icon: Icon, label, value, hint, tone = 'navy' }) {
  return (
    <div className={`stat-card tone-${tone}`}>
      <div className="stat-icon" aria-hidden="true"><Icon size={20} /></div>
      <div>
        <div className="stat-value">{typeof value === 'number' ? nf.format(value) : value}</div>
        <div className="stat-label">{label}</div>
        {hint && <div className="stat-hint">{hint}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return (
    <div className="empty">
      <div className="empty-icon" aria-hidden="true"><Icon size={28} /></div>
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function PageHeader({ icon: Icon, title, subtitle, actions }) {
  return (
    <div className="page-header">
      <div className="page-title">
        {Icon && <div className="page-icon" aria-hidden="true"><Icon size={22} /></div>}
        <div>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export function Notice({ type = 'info', children, icon }) {
  const Icon = icon || (type === 'warning' ? AlertTriangle : type === 'ai' ? Sparkles : Info);
  return <div className={`notice notice-${type}`} role={type === 'warning' || type === 'error' ? 'alert' : undefined}><Icon size={18} aria-hidden="true" /><div>{children}</div></div>;
}

export function VoteButtons({ proposal, compact = false }) {
  const { userVotes, vote, toast } = useApp();
  const mine = userVotes[proposal.id];
  const onVote = (e, type) => {
    e.stopPropagation();
    const next = vote(proposal.id, type);
    toast(next ? (next === 'support' ? t('vote.supported') : t('vote.opposed')) : t('vote.removed'), next ? 'success' : 'info');
  };
  return (
    <div className={`vote-buttons ${compact ? 'compact' : ''}`}>
      <button className={`vote-btn support ${mine === 'support' ? 'active' : ''}`} onClick={(e) => onVote(e, 'support')} aria-pressed={mine === 'support'} aria-label={`${t('vote.support')} (${proposal.support})`} title={mine === 'support' ? t('vote.removeSupport') : t('vote.support')}>
        <ThumbsUp size={16} aria-hidden="true" /> <span>{nf.format(proposal.support)}</span>{!compact && <em>{t('vote.support')}</em>}
      </button>
      <button className={`vote-btn oppose ${mine === 'oppose' ? 'active' : ''}`} onClick={(e) => onVote(e, 'oppose')} aria-pressed={mine === 'oppose'} aria-label={`${t('vote.oppose')} (${proposal.oppose})`} title={mine === 'oppose' ? t('vote.removeOppose') : t('vote.oppose')}>
        <ThumbsDown size={16} aria-hidden="true" /> <span>{nf.format(proposal.oppose)}</span>{!compact && <em>{t('vote.oppose')}</em>}
      </button>
    </div>
  );
}

export function SupportBar({ proposal }) {
  const pct = supportPercent(proposal);
  return (
    <div className="support-bar" title={t('vote.pctSupport', { pct })} role="img" aria-label={t('vote.pctSupport', { pct })}>
      <div className="support-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function ProposalCard({ proposal }) {
  const p = proposal;
  const pending = p.moderation && p.moderation.state !== 'approved';
  return (
    <article className="proposal-card" onClick={() => navigate('proposal', p.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate('proposal', p.id)} aria-label={p.title}>
      {p.photos?.length > 0 && <PhotoThumb id={p.photos[0]} count={p.photos.length} />}
      <div className="pc-top">
        <CategoryBadge category={p.category} />
        {pending ? <ModerationBadge item={p} /> : <StatusBadge status={p.status} />}
      </div>
      <h3 className="pc-title">{p.title}</h3>
      <p className="pc-desc">{p.problem}</p>
      <div className="pc-meta">
        <span><MapPin size={14} aria-hidden="true" />{districtLabel(p.district)}</span>
        <span><Calendar size={14} aria-hidden="true" />{formatDate(p.createdAt)}</span>
        <span><User size={14} aria-hidden="true" />{authorName(p)}</span>
        {p.aiAssisted && <span className="ai-tag"><Sparkles size={13} aria-hidden="true" />{t('card.aiAssisted')}</span>}
        {p.responses?.length > 0 && <span className="official-tag"><Landmark size={13} aria-hidden="true" />{t('card.officialResponse')}</span>}
      </div>
      <SupportBar proposal={p} />
      <div className="pc-bottom">
        {pending ? <span className="muted small">{t('mod.notPublicYet')}</span> : <VoteButtons proposal={p} compact />}
        <span className="pc-comments" aria-label={t('card.comments', { n: p.comments.length })}><MessageSquare size={15} aria-hidden="true" />{p.comments.length}</span>
      </div>
    </article>
  );
}

export function AIStatusBadge({ showModel = false }) {
  const { ai } = useApp();
  const map = {
    online: { label: t('ai.online'), Icon: Cpu, cls: 'online' },
    processing: { label: t('ai.processing'), Icon: Loader2, cls: 'processing' },
    offline: { label: t('ai.offline'), Icon: WifiOff, cls: 'offline' },
    checking: { label: t('ai.checking'), Icon: Loader2, cls: 'processing' },
  };
  const s = map[ai.state] || map.checking;
  const title = ai.state === 'offline' && ai.code ? t(`err.${ai.code}`) : ai.state === 'online' ? t('ai.ready', { model: ai.model }) : s.label;
  return (
    <span className={`ai-status ${s.cls}`} title={title} role="status">
      <s.Icon size={14} className={s.cls === 'processing' ? 'spin' : ''} aria-hidden="true" />
      {s.label}{showModel && ai.model ? <small> · {ai.model}</small> : null}
    </span>
  );
}

export function AILoader({ title, text }) {
  return (
    <div className="ai-loader" role="status" aria-live="polite">
      <div className="ai-orb" aria-hidden="true"><Sparkles size={22} /></div>
      <div>
        <strong>{title || t('ai.thinking')}</strong>
        <p>{text || t('ai.loaderText')}</p>
        <div className="ai-dots" aria-hidden="true"><span /><span /><span /></div>
      </div>
    </div>
  );
}

/** Follow / unfollow a proposal to receive notifications about it. */
export function FollowButton({ proposal }) {
  const { isFollowing, toggleFollow, toast } = useApp();
  const on = isFollowing(proposal);
  return (
    <button
      className={`btn btn-ghost ${on ? 'following' : ''}`}
      aria-pressed={on}
      onClick={() => toast(toggleFollow(proposal) ? t('follow.on') : t('follow.off'), 'info')}
    >
      {on ? <BellOff size={16} aria-hidden="true" /> : <Bell size={16} aria-hidden="true" />} {on ? t('follow.unfollow') : t('follow.follow')}
    </button>
  );
}

/** Report a proposal or comment to the moderators. */
export function ReportButton({ proposalId, commentId, small = false }) {
  const { report, reports, confirm, toast } = useApp();
  const key = commentId ? `${proposalId}/${commentId}` : proposalId;
  const done = !!reports[key];
  const onClick = async (e) => {
    e.stopPropagation();
    if (done) return;
    const ok = await confirm({ title: t('report.confirmTitle'), message: t('report.confirmText'), confirmLabel: t('report.confirm') });
    if (ok && report(proposalId, commentId)) toast(t('report.thanks'), 'info');
  };
  return (
    <button className={small ? 'link-btn muted-link' : 'btn btn-ghost'} onClick={onClick} disabled={done} title={done ? t('report.done') : t('report.title')}>
      <Flag size={small ? 13 : 16} aria-hidden="true" /> {done ? t('report.done') : t('report.report')}
    </button>
  );
}

export function Toasts() {
  const { toasts, dismissToast } = useApp();
  const icons = { success: CheckCircle2, error: XCircle, info: Info, warning: AlertTriangle };
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((x) => {
        const Icon = icons[x.type] || Info;
        return (
          <div key={x.id} className={`toast toast-${x.type}`} role={x.type === 'error' ? 'alert' : 'status'}>
            <Icon size={18} aria-hidden="true" />
            <span>{x.message}</span>
            <button onClick={() => dismissToast(x.id)} aria-label={t('common.dismiss')}><X size={15} /></button>
          </div>
        );
      })}
    </div>
  );
}

export function ConfirmDialog() {
  const { confirmState } = useApp();
  if (!confirmState) return null;
  const { title, message, confirmLabel, danger, resolve } = confirmState;
  return (
    <div className="modal-backdrop" onClick={() => resolve(false)} onKeyDown={(e) => e.key === 'Escape' && resolve(false)}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title" onClick={(e) => e.stopPropagation()}>
        <div className={`modal-icon ${danger ? 'danger' : ''}`} aria-hidden="true"><AlertTriangle size={22} /></div>
        <h3 id="confirm-title">{title}</h3>
        <p>{message}</p>
        <div className="modal-actions">
          <button className="btn btn-ghost" onClick={() => resolve(false)} autoFocus>{t('common.cancel')}</button>
          <button className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={() => resolve(true)}>{confirmLabel || t('common.confirm')}</button>
        </div>
      </div>
    </div>
  );
}

/** Display name for a comment author; older demo data stored the English word. */
export const commentAuthor = (c) => (!c.author || c.author === 'Anonymous citizen' ? t('common.anonymous') : c.author);

/** Status-history note, with defaults for entries that have no explanation. */
export function historyNote(h) {
  if (h.note && h.note !== 'Proposal submitted by a citizen.' && h.note !== 'Status updated by the administration.') return h.note;
  return h.status === 'Submitted' ? t('history.submitted') : t('history.updated');
}
