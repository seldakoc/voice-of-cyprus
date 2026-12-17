import { useMemo, useState } from 'react';
import {
  ShieldCheck, Search, Trash2, Save, Plus, Lock, Unlock, X, RotateCcw, FileText, ThumbsUp, MessageSquare, Vote, CheckCircle2, Settings2, ListChecks,
  BarChart3, Download, ShieldAlert, Check, EyeOff, Sparkles, Flag, Copy,
} from 'lucide-react';
import { useApp, navigate } from '../lib/store.jsx';
import { api } from '../lib/api.js';
import { CATEGORIES, DISTRICTS, STATUSES } from '../data/demoData.js';
import { PageHeader, StatusBadge, Notice, StatCard, EmptyState, ModerationBadge, commentAuthor } from '../components/ui.jsx';
import { filterProposals, exportProposalsCSV } from './Explore.jsx';
import { computeStats } from '../lib/stats.js';
import { buildIndex, duplicatePairs } from '../lib/similarity.js';
import { formatDate, districtLabel, timeAgo } from '../lib/format.js';
import { t, tCat, tStatus, errorText } from '../lib/i18n.js';
import { moderationQueueCount } from '../lib/storage.js';
import { LockCard } from '../components/lock.jsx';

function ProposalRow({ p }) {
  const { updateStatus, deleteProposal, confirm, toast } = useApp();
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(p.status);
  const [note, setNote] = useState('');

  const save = () => {
    if (status === p.status && !note.trim()) return toast(t('admin.chooseStatus'), 'warning');
    updateStatus(p.id, status, note);
    setNote('');
    setOpen(false);
    toast(t('admin.statusUpdated', { status: tStatus(status) }));
  };

  const remove = async () => {
    const ok = await confirm({ title: t('admin.deleteTitle'), message: t('admin.deleteText', { title: p.title }), confirmLabel: t('admin.deleteConfirm'), danger: true });
    if (ok) {
      deleteProposal(p.id);
      toast(t('admin.deleted'), 'info');
    }
  };

  return (
    <>
      <tr className={open ? 'open' : ''}>
        <td>
          <button className="link-btn strong" onClick={() => navigate('proposal', p.id)}>{p.title}</button>
          <small className="muted block">{tCat(p.category)} · {districtLabel(p.district)}{p.demo ? ` · ${t('common.demo')}` : ''}</small>
        </td>
        <td className="hide-sm nowrap">{formatDate(p.createdAt)}</td>
        <td className="hide-sm num">{p.support} / {p.oppose}</td>
        <td>{p.moderation.state !== 'approved' ? <ModerationBadge item={p} /> : <StatusBadge status={p.status} />}</td>
        <td className="nowrap right">
          <button className="btn btn-sm btn-ghost" onClick={() => setOpen(!open)} aria-expanded={open}><Settings2 size={14} aria-hidden="true" /> {t('admin.manage')}</button>
          <button className="btn btn-sm btn-icon-danger" onClick={remove} aria-label={t('admin.deleteTitle')} title={t('common.delete')}><Trash2 size={14} /></button>
        </td>
      </tr>
      {open && (
        <tr className="manage-row">
          <td colSpan={5}>
            <div className="manage">
              <div className="field">
                <label htmlFor={`ns-${p.id}`}>{t('inst.newStatus')}</label>
                <select id={`ns-${p.id}`} value={status} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((s) => <option key={s} value={s}>{tStatus(s)}</option>)}</select>
              </div>
              <div className="field grow">
                <label htmlFor={`nn-${p.id}`}>{t('admin.explanation')}</label>
                <input id={`nn-${p.id}`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder={t('admin.explanationPh')} />
              </div>
              <div className="manage-actions">
                <button className="btn btn-primary btn-sm" onClick={save}><Save size={14} aria-hidden="true" /> {t('common.save')}</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>{t('common.cancel')}</button>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

/** One item waiting for a moderator: a pending submission, or a reported proposal/comment. */
function QueueItem({ item }) {
  const { moderate, setAiModeration, runAI, aiBusy, ai, lang, toast } = useApp();
  const [checking, setChecking] = useState(false);
  const { p, c } = item;
  const target = c || p;
  const m = target.moderation;

  const aiCheck = async () => {
    setChecking(true);
    try {
      const res = await runAI(() => (c ? api.moderate('', c.text, lang) : api.moderate(p.title, `${p.problem}\n${p.solution}`, lang)));
      setAiModeration(p.id, c?.id, res);
    } catch (err) {
      toast(errorText(err), 'error');
    } finally {
      setChecking(false);
    }
  };
  const decide = (action) => {
    moderate(p.id, c?.id, action);
    toast(action === 'approve' ? t('mod.approvedToast') : t('mod.removedToast'), action === 'approve' ? 'success' : 'info');
  };

  return (
    <li className="card queue-item">
      <div className="queue-head">
        <span className="badge badge-category">{c ? <><MessageSquare size={12} aria-hidden="true" /> {t('mod.comment')}</> : <><FileText size={12} aria-hidden="true" /> {t('mod.proposal')}</>}</span>
        {m.state === 'pending' ? <ModerationBadge item={target} /> : <span className="badge badge-pending"><Flag size={12} aria-hidden="true" /> {t('mod.reportedN', { n: m.reports })}</span>}
        <small className="muted">{timeAgo(m.date || target.createdAt)} · {t(`mod.source.${(m.source || 'report').replace('+', '_')}`)}</small>
      </div>
      {c ? (
        <>
          <p className="queue-text">“{c.text}”</p>
          <small className="muted">{commentAuthor(c)} · {t('activity.on', { title: p.title })}</small>
        </>
      ) : (
        <>
          <h3 className="queue-title">{p.title}</h3>
          <p className="queue-text">{p.problem}</p>
          <p className="queue-text muted">{p.solution}</p>
        </>
      )}
      {m.issues.length > 0 && (
        <div className="issue-chips">{m.issues.map((code) => <span key={code} className="issue-chip"><ShieldAlert size={12} aria-hidden="true" /> {t(`issue.${code}`)}</span>)}</div>
      )}
      {m.reason && <p className="ai-note"><Sparkles size={14} aria-hidden="true" /> {m.reason}</p>}
      {m.ai && (
        <p className={`ai-verdict v-${m.ai.decision}`}><Sparkles size={14} aria-hidden="true" /> {t('mod.aiRecommends', { decision: t(`mod.decision.${m.ai.decision}`) })}{m.ai.issues.length ? ` (${m.ai.issues.map((x) => t(`issue.${x}`)).join(', ')})` : ''}. {m.ai.reason}</p>
      )}
      <div className="queue-actions">
        <button className="btn btn-sm btn-teal" onClick={() => decide('approve')}><Check size={14} aria-hidden="true" /> {m.state === 'pending' ? t('mod.approve') : t('mod.keep')}</button>
        <button className="btn btn-sm btn-danger" onClick={() => decide('remove')}><EyeOff size={14} aria-hidden="true" /> {t('mod.remove')}</button>
        <button className="btn btn-sm btn-ghost" onClick={aiCheck} disabled={aiBusy || ai.state === 'offline'}><Sparkles size={14} aria-hidden="true" /> {checking ? t('mod.checkingShort') : t('mod.aiCheck')}</button>
        {!c && <button className="btn btn-sm btn-ghost" onClick={() => navigate('proposal', p.id)}>{t('mod.open')}</button>}
      </div>
    </li>
  );
}

function ModerationTab() {
  const { allProposals, proposals } = useApp();
  const queue = useMemo(() => {
    const items = [];
    for (const p of allProposals) {
      const pm = p.moderation;
      if (pm.state === 'pending' || (pm.state === 'approved' && pm.reports > 0)) items.push({ key: p.id, p, date: pm.date || p.createdAt });
      if (pm.state === 'removed') continue;
      for (const c of p.comments) {
        const cm = c.moderation;
        if (cm && (cm.state === 'pending' || (cm.state === 'approved' && cm.reports > 0))) items.push({ key: `${p.id}/${c.id}`, p, c, date: cm.date || c.createdAt });
      }
    }
    return items.sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [allProposals]);
  const dups = useMemo(() => duplicatePairs(buildIndex(proposals), 0.42).slice(0, 8), [proposals]);
  const removed = allProposals.filter((p) => p.moderation.state === 'removed').length;

  return (
    <>
      <Notice type="info" icon={ShieldCheck}>{t('mod.explainer')}</Notice>
      <section className="stats-grid">
        <StatCard icon={ShieldAlert} label={t('mod.statQueue')} value={queue.length} tone="amber" />
        <StatCard icon={Flag} label={t('mod.statReported')} value={queue.filter((x) => (x.c || x.p).moderation.reports > 0).length} tone="sky" />
        <StatCard icon={Copy} label={t('mod.statDuplicates')} value={dups.length} tone="teal" />
        <StatCard icon={EyeOff} label={t('mod.statRemoved')} value={removed} />
      </section>
      <h2 className="section-title">{t('mod.queue')}</h2>
      {queue.length ? <ul className="queue">{queue.map((item) => <QueueItem key={item.key} item={item} />)}</ul>
        : <EmptyState icon={CheckCircle2} title={t('mod.emptyTitle')} text={t('mod.emptyText')} />}
      <div className="card">
        <h3 className="card-title"><Copy size={18} aria-hidden="true" /> {t('mod.dupTitle')}</h3>
        <p className="muted small">{t('mod.dupText')}</p>
        {dups.length ? (
          <ul className="dup-list">
            {dups.map(({ a, b, score }) => (
              <li key={a.id + b.id}>
                <button className="link-btn" onClick={() => navigate('proposal', a.id)}>{a.title}</button>
                <span className="match strong">{Math.round(score * 100)}%</span>
                <button className="link-btn" onClick={() => navigate('proposal', b.id)}>{b.title}</button>
              </li>
            ))}
          </ul>
        ) : <p className="muted">{t('mod.dupNone')}</p>}
      </div>
    </>
  );
}

function PollAdmin() {
  const { polls, createPoll, setPollClosed, deletePoll, confirm, toast } = useApp();
  const [q, setQ] = useState('');
  const [desc, setDesc] = useState('');
  const [cat, setCat] = useState('Other');
  const [options, setOptions] = useState(['', '']);

  const submit = (e) => {
    e.preventDefault();
    const opts = options.map((o) => o.trim()).filter(Boolean);
    if (q.trim().length < 8) return toast(t('admin.pollQShort'), 'warning');
    if (opts.length < 2) return toast(t('admin.pollTwo'), 'warning');
    if (new Set(opts.map((o) => o.toLowerCase())).size !== opts.length) return toast(t('admin.pollDistinct'), 'warning');
    createPoll({ question: q, description: desc, category: cat, options: opts });
    setQ(''); setDesc(''); setCat('Other'); setOptions(['', '']);
    toast(t('admin.pollCreated'));
  };

  const close = async (poll) => {
    const ok = await confirm({ title: poll.closed ? t('admin.reopenTitle') : t('admin.closeTitle'), message: poll.closed ? t('admin.reopenText') : t('admin.closeText'), confirmLabel: poll.closed ? t('admin.reopen') : t('admin.close') });
    if (ok) { setPollClosed(poll.id, !poll.closed); toast(poll.closed ? t('admin.reopened') : t('admin.closed')); }
  };
  const del = async (poll) => {
    const ok = await confirm({ title: t('admin.deletePollTitle'), message: t('admin.deletePollText', { question: poll.question }), confirmLabel: t('admin.deletePoll'), danger: true });
    if (ok) { deletePoll(poll.id); toast(t('admin.pollDeleted'), 'info'); }
  };

  return (
    <div className="grid-2">
      <form className="card" onSubmit={submit}>
        <h3 className="card-title"><Plus size={18} aria-hidden="true" /> {t('admin.createPoll')}</h3>
        <div className="field"><label htmlFor="pq">{t('admin.question')} *</label><input id="pq" value={q} onChange={(e) => setQ(e.target.value)} maxLength={160} placeholder={t('admin.questionPh')} /></div>
        <div className="field"><label htmlFor="pd">{t('admin.description')}</label><input id="pd" value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={200} placeholder={t('admin.descriptionPh')} /></div>
        <div className="field"><label htmlFor="pc">{t('field.category')}</label><select id="pc" value={cat} onChange={(e) => setCat(e.target.value)}>{CATEGORIES.map((c) => <option key={c} value={c}>{tCat(c)}</option>)}</select></div>
        <span className="label">{t('admin.options')} *</span>
        {options.map((o, i) => (
          <div className="option-row" key={i}>
            <input value={o} onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))} maxLength={80} placeholder={t('admin.option', { n: i + 1 })} aria-label={t('admin.option', { n: i + 1 })} />
            {options.length > 2 && <button type="button" className="icon-btn sm" onClick={() => setOptions(options.filter((_, j) => j !== i))} aria-label={t('admin.removeOption')}><X size={15} /></button>}
          </div>
        ))}
        <div className="form-foot">
          {options.length < 6 ? <button type="button" className="link-btn" onClick={() => setOptions([...options, ''])}><Plus size={14} aria-hidden="true" /> {t('admin.addOption')}</button> : <span />}
          <button className="btn btn-primary" type="submit"><Vote size={16} aria-hidden="true" /> {t('admin.publishPoll')}</button>
        </div>
      </form>
      <div className="card">
        <h3 className="card-title"><ListChecks size={18} aria-hidden="true" /> {t('admin.managePolls')}</h3>
        {polls.length === 0 ? <p className="muted">{t('polls.none')}</p> : (
          <ul className="admin-polls">
            {polls.map((p) => (
              <li key={p.id}>
                <div>
                  <strong>{p.question}</strong>
                  <small className="muted block">{t('polls.responses', { n: p.options.reduce((a, o) => a + o.votes, 0) })} · {p.closed ? t('polls.closed') : t('polls.open')}</small>
                </div>
                <div className="nowrap">
                  <button className="btn btn-sm btn-ghost" onClick={() => close(p)}>{p.closed ? <><Unlock size={14} aria-hidden="true" /> {t('admin.reopen')}</> : <><Lock size={14} aria-hidden="true" /> {t('admin.close')}</>}</button>
                  <button className="btn btn-sm btn-icon-danger" onClick={() => del(p)} aria-label={t('admin.deletePoll')}><Trash2 size={14} /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function Admin({ param }) {
  const { unlocked } = useApp();
  if (!unlocked.admin) {
    return (
      <div>
        <PageHeader icon={ShieldCheck} title={t('nav.admin')} subtitle={t('admin.subtitle')} />
        <LockCard area="admin" title={t('lock.adminTitle')} text={t('lock.adminText')} />
      </div>
    );
  }
  return <AdminPanel param={param} />;
}

function AdminPanel({ param }) {
  const { allProposals, proposals, polls, resetDemo, confirm, toast, lock } = useApp();
  const [tab, setTab] = useState(['proposals', 'moderation', 'polls', 'stats'].includes(param) ? param : 'proposals');
  const [f, setF] = useState({ q: '', category: '', district: '', status: '', sort: 'recent' });
  const visible = allProposals.filter((p) => p.moderation.state !== 'removed');
  const list = useMemo(() => filterProposals(visible, f), [visible, f]);
  const s = computeStats(proposals, polls);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const queueCount = moderationQueueCount(allProposals);

  const reset = async () => {
    const ok = await confirm({ title: t('admin.resetTitle'), message: t('admin.resetText'), confirmLabel: t('admin.reset'), danger: true });
    if (ok) { resetDemo(); toast(t('admin.resetDone'), 'info'); }
  };

  const tabs = [
    ['proposals', FileText, t('admin.tabProposals')],
    ['moderation', ShieldAlert, t('admin.tabModeration') + (queueCount ? ` (${queueCount})` : '')],
    ['polls', Vote, t('admin.tabPolls')],
    ['stats', BarChart3, t('admin.tabStats')],
  ];

  return (
    <div>
      <PageHeader icon={ShieldCheck} title={t('nav.admin')} subtitle={t('admin.subtitle')} actions={<button className="btn btn-ghost" onClick={() => lock('admin')}><Lock size={16} aria-hidden="true" /> {t('lock.lock')}</button>} />
      <Notice type="warning">{t('admin.warning')}</Notice>

      <div className="tabs" role="tablist">
        {tabs.map(([id, Icon, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}><Icon size={16} aria-hidden="true" /> {label}</button>
        ))}
      </div>

      {tab === 'proposals' && (
        <div className="card">
          <div className="filter-row admin-filters">
            <div className="search-box sm">
              <Search size={16} aria-hidden="true" />
              <input value={f.q} onChange={set('q')} placeholder={t('admin.searchPh')} aria-label={t('admin.searchPh')} />
            </div>
            <select value={f.category} onChange={set('category')} aria-label={t('field.category')}><option value="">{t('filter.allCategories')}</option>{CATEGORIES.map((c) => <option key={c} value={c}>{tCat(c)}</option>)}</select>
            <select value={f.district} onChange={set('district')} aria-label={t('field.district')}><option value="">{t('filter.allDistricts')}</option>{DISTRICTS.map((d) => <option key={d.id} value={d.id}>{districtLabel(d.id)}</option>)}</select>
            <select value={f.status} onChange={set('status')} aria-label={t('field.status')}><option value="">{t('filter.allStatuses')}</option>{STATUSES.map((x) => <option key={x} value={x}>{tStatus(x)}</option>)}</select>
          </div>
          {list.length ? (
            <div className="table-wrap">
              <table className="admin-table">
                <thead><tr><th>{t('mod.proposal')}</th><th className="hide-sm">{t('admin.submitted')}</th><th className="hide-sm">{t('admin.supportOppose')}</th><th>{t('field.status')}</th><th className="right">{t('admin.actions')}</th></tr></thead>
                <tbody>{list.map((p) => <ProposalRow key={p.id} p={p} />)}</tbody>
              </table>
            </div>
          ) : <EmptyState icon={Search} title={t('explore.noneTitle')} text={t('admin.adjust')} />}
        </div>
      )}

      {tab === 'moderation' && <ModerationTab />}

      {tab === 'polls' && <PollAdmin />}

      {tab === 'stats' && (
        <>
          <section className="stats-grid five">
            <StatCard icon={FileText} label={t('dash.proposals')} value={s.totalProposals} />
            <StatCard icon={ThumbsUp} label={t('stats.proposalVotes')} value={s.totalVotes} tone="teal" />
            <StatCard icon={MessageSquare} label={t('dash.comments')} value={s.totalComments} tone="sky" />
            <StatCard icon={Vote} label={t('stats.pollResponses')} value={s.pollVotes} tone="amber" />
            <StatCard icon={CheckCircle2} label={t('stats.resolved')} value={s.resolved} tone="green" />
          </section>
          <div className="card">
            <h3 className="card-title">{t('dash.byStatus')}</h3>
            <div className="status-overview">{s.byStatus.map((x) => <div key={x.name}><StatusBadge status={x.name} /><strong>{x.count}</strong></div>)}</div>
          </div>
          <div className="card danger-zone">
            <div>
              <h3 className="card-title">{t('admin.dataTitle')}</h3>
              <p className="muted">{t('admin.dataText')}</p>
            </div>
            <div className="nowrap">
              <button className="btn btn-ghost" onClick={() => { exportProposalsCSV(proposals); toast(t('common.csvExported')); }}><Download size={16} aria-hidden="true" /> {t('common.exportCSV')}</button>
              <button className="btn btn-danger" onClick={reset}><RotateCcw size={16} aria-hidden="true" /> {t('admin.reset')}</button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
