import { useMemo, useState } from 'react';
import { Landmark, LogIn, LogOut, Inbox, Timer, CheckCircle2, MessageSquareReply, Sparkles, Send, ThumbsUp, Clock, Copy, AlertTriangle, RotateCcw, ExternalLink } from 'lucide-react';
import { useApp, navigate } from '../lib/store.jsx';
import { api } from '../lib/api.js';
import { STATUSES } from '../data/demoData.js';
import { INSTITUTIONS, institutionById, inScope } from '../data/institutions.js';
import { responsiveness, firstActionDays } from '../lib/stats.js';
import { buildIndex, duplicatePairs } from '../lib/similarity.js';
import { PageHeader, StatCard, StatusBadge, CategoryBadge, Notice, EmptyState, AILoader } from '../components/ui.jsx';
import { districtLabel, formatDate, nf } from '../lib/format.js';
import { t, tInst, tStatus, tCat, errorText } from '../lib/i18n.js';
import { PasswordField, checkDemoPassword } from '../components/lock.jsx';

const DAY = 86400000;
const ageDays = (p) => Math.floor((Date.now() - new Date(p.createdAt).getTime()) / DAY);
// Priority: community support, plus waiting time for proposals nobody has acted on yet.
const priority = (p) => p.support - p.oppose * 0.5 + (firstActionDays(p) === null ? ageDays(p) * 4 : 0);

function SignIn() {
  const { setInstitutionId, institutionId, unlock } = useApp();
  const [choice, setChoice] = useState(institutionId || '');
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');
  const submit = (e) => {
    e.preventDefault();
    if (!checkDemoPassword(pw)) { setError(t('lock.wrong')); return; }
    unlock('institution');
    setInstitutionId(choice);
  };
  const groups = [['municipality', t('inst.municipalities')], ['department', t('inst.departments')]];
  return (
    <form className="card inst-signin" onSubmit={submit}>
      <div className="inst-signin-icon" aria-hidden="true"><Landmark size={28} /></div>
      <h2>{t('inst.signinTitle')}</h2>
      <p className="muted">{t('inst.signinText')}</p>
      <div className="field">
        <label htmlFor="inst">{t('inst.choose')}</label>
        <select id="inst" value={choice} onChange={(e) => setChoice(e.target.value)}>
          <option value="">{t('inst.choosePh')}</option>
          {groups.map(([type, label]) => (
            <optgroup key={type} label={label}>
              {INSTITUTIONS.filter((i) => i.type === type).map((i) => <option key={i.id} value={i.id}>{tInst(i.id)}</option>)}
            </optgroup>
          ))}
        </select>
      </div>
      <PasswordField id="inst-pw" value={pw} onChange={(v) => { setPw(v); setError(''); }} error={error} />
      <button type="submit" className="btn btn-primary btn-lg" disabled={!choice || !pw}><LogIn size={18} aria-hidden="true" /> {t('inst.enter')}</button>
      <Notice type="warning">{t('inst.demoWarning')}</Notice>
    </form>
  );
}

function RespondPanel({ p, inst, onDone }) {
  const { addResponse, runAI, aiBusy, ai, lang, toast } = useApp();
  const [text, setText] = useState('');
  const [status, setStatus] = useState(p.status === 'Submitted' ? 'Under Review' : p.status);
  const [notes, setNotes] = useState('');
  const [drafting, setDrafting] = useState(false);
  const [aiNote, setAiNote] = useState('');
  const [error, setError] = useState(null);

  const draft = async () => {
    setDrafting(true);
    setError(null);
    try {
      const res = await runAI(() => api.draftResponse({ institution: tInst(inst.id), status: tStatus(status), notes, title: p.title, problem: p.problem, solution: p.solution }, lang));
      setText(res.reply);
      setAiNote(res.note);
      toast(t('inst.draftReady'), 'info');
    } catch (err) {
      setError(errorText(err));
    } finally {
      setDrafting(false);
    }
  };

  const publish = () => {
    if (text.trim().length < 20) return toast(t('inst.tooShort'), 'warning');
    addResponse(p.id, inst.id, text, status, notes);
    toast(t('inst.published'));
    onDone();
  };

  return (
    <div className="respond-panel">
      <div className="form-row">
        <div className="field">
          <label htmlFor={`st-${p.id}`}>{t('inst.newStatus')}</label>
          <select id={`st-${p.id}`} value={status} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((s) => <option key={s} value={s}>{tStatus(s)}</option>)}</select>
        </div>
        <div className="field">
          <label htmlFor={`nt-${p.id}`}>{t('inst.notes')} <span className="muted">({t('common.optional')})</span></label>
          <input id={`nt-${p.id}`} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={300} placeholder={t('inst.notesPh')} />
        </div>
      </div>
      <div className="field">
        <div className="label-row">
          <label htmlFor={`tx-${p.id}`}>{t('inst.response')}</label>
          <button type="button" className="btn btn-ghost btn-sm" onClick={draft} disabled={aiBusy || ai.state === 'offline'}><Sparkles size={14} aria-hidden="true" /> {drafting ? t('inst.drafting') : t('inst.draftAI')}</button>
        </div>
        <textarea id={`tx-${p.id}`} rows={5} value={text} onChange={(e) => { setText(e.target.value); setAiNote(''); }} maxLength={2000} placeholder={t('inst.responsePh')} />
        {aiNote && <p className="ai-note"><Sparkles size={14} aria-hidden="true" /> {t('inst.checkBefore')}: {aiNote}</p>}
      </div>
      {drafting && <AILoader title={t('inst.drafting')} text={t('inst.draftingText')} />}
      {error && <div className="notice notice-error" role="alert"><AlertTriangle size={18} aria-hidden="true" /><div>{error} <button className="link-btn" onClick={draft}><RotateCcw size={12} aria-hidden="true" /> {t('common.retry')}</button></div></div>}
      <div className="form-foot">
        <small className="muted">{t('inst.publicNote')}</small>
        <div className="nowrap">
          <button className="btn btn-ghost" onClick={onDone}>{t('common.cancel')}</button>{' '}
          <button className="btn btn-primary" onClick={publish} disabled={aiBusy}><Send size={16} aria-hidden="true" /> {t('inst.publish')}</button>
        </div>
      </div>
    </div>
  );
}

function Portal({ inst }) {
  const { proposals, setInstitutionId, lock } = useApp();
  const [tab, setTab] = useState('waiting');
  const [open, setOpen] = useState(null);
  const scope = useMemo(() => proposals.filter((p) => inScope(inst, p)), [proposals, inst]);
  const r = responsiveness(scope);
  const waiting = scope.filter((p) => !p.responses.length && p.status !== 'Resolved' && p.status !== 'Rejected');
  const list = (tab === 'waiting' ? waiting : scope).slice().sort((a, b) => priority(b) - priority(a));
  const dups = useMemo(() => duplicatePairs(buildIndex(scope), 0.3).slice(0, 4), [scope]);
  const scopeText = inst.type === 'municipality' ? t('inst.scopeDistrict', { district: districtLabel(inst.district) }) : t('inst.scopeCategories', { categories: inst.categories.map(tCat).join(', ') });

  return (
    <>
      <div className="card inst-head">
        <div className="inst-id">
          <div className="inst-signin-icon" aria-hidden="true"><Landmark size={22} /></div>
          <div>
            <strong>{tInst(inst.id)}</strong>
            <span className="muted small">{scopeText}</span>
          </div>
        </div>
        <button className="btn btn-ghost" onClick={() => { lock('institution'); setInstitutionId(null); }}><LogOut size={16} aria-hidden="true" /> {t('inst.switch')}</button>
      </div>

      <section className="stats-grid five">
        <StatCard icon={Inbox} label={t('inst.statScope')} value={scope.length} />
        <StatCard icon={MessageSquareReply} label={t('inst.statWaiting')} value={waiting.length} tone="amber" />
        <StatCard icon={Timer} label={t('dash.respMedian')} value={r.medianDays === null ? '—' : t('dash.days', { n: nf.format(r.medianDays) })} tone="sky" />
        <StatCard icon={CheckCircle2} label={t('inst.statRate')} value={`${r.responseRate}%`} tone="green" />
        <StatCard icon={ThumbsUp} label={t('rating.statLabel')} value={r.helpfulPct === null ? '—' : `${r.helpfulPct}%`} hint={t('rating.statHint', { n: r.ratings })} tone="teal" />
      </section>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'waiting'} className={tab === 'waiting' ? 'active' : ''} onClick={() => setTab('waiting')}><Clock size={16} aria-hidden="true" /> {t('inst.tabWaiting', { n: waiting.length })}</button>
        <button role="tab" aria-selected={tab === 'all'} className={tab === 'all' ? 'active' : ''} onClick={() => setTab('all')}><Inbox size={16} aria-hidden="true" /> {t('inst.tabAll', { n: scope.length })}</button>
      </div>

      {list.length === 0 ? (
        <EmptyState icon={CheckCircle2} title={t('inst.emptyTitle')} text={t('inst.emptyText')} />
      ) : (
        <ul className="inst-list">
          {list.map((p) => {
            const days = firstActionDays(p);
            return (
              <li key={p.id} className="card inst-item">
                <div className="inst-item-main">
                  <div className="pc-top">
                    <CategoryBadge category={p.category} />
                    <StatusBadge status={p.status} />
                  </div>
                  <h3><button className="link-btn strong" onClick={() => navigate('proposal', p.id)}>{p.title} <ExternalLink size={13} aria-hidden="true" /></button></h3>
                  <p className="pc-desc">{p.summary || p.problem}</p>
                  <div className="pc-meta">
                    <span>{districtLabel(p.district)}</span>
                    <span><ThumbsUp size={13} aria-hidden="true" /> {nf.format(p.support)}</span>
                    <span>{formatDate(p.createdAt)}</span>
                    {days === null
                      ? <span className="waiting-tag"><Clock size={13} aria-hidden="true" /> {t('inst.waitingDays', { n: ageDays(p) })}</span>
                      : <span>{t('inst.actedAfter', { n: Math.round(days) })}</span>}
                    {p.responses.length > 0 && <span className="official-tag"><Landmark size={13} aria-hidden="true" /> {t('inst.responses', { n: p.responses.length })}</span>}
                  </div>
                </div>
                {open === p.id
                  ? <RespondPanel p={p} inst={inst} onDone={() => setOpen(null)} />
                  : <button className="btn btn-primary btn-sm" onClick={() => setOpen(p.id)}><MessageSquareReply size={15} aria-hidden="true" /> {t('inst.respond')}</button>}
              </li>
            );
          })}
        </ul>
      )}

      {dups.length > 0 && (
        <div className="card">
          <h3 className="card-title"><Copy size={18} aria-hidden="true" /> {t('inst.dupTitle')}</h3>
          <p className="muted small">{t('inst.dupText')}</p>
          <ul className="dup-list">
            {dups.map(({ a, b, score }) => (
              <li key={a.id + b.id}>
                <button className="link-btn" onClick={() => navigate('proposal', a.id)}>{a.title}</button>
                <span className="match">{Math.round(score * 100)}%</span>
                <button className="link-btn" onClick={() => navigate('proposal', b.id)}>{b.title}</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

export default function Institution() {
  const { institutionId, unlocked } = useApp();
  const inst = unlocked.institution ? institutionById(institutionId) : null;
  return (
    <div>
      <PageHeader icon={Landmark} title={t('nav.institution')} subtitle={t('inst.subtitle')} />
      {inst ? <Portal inst={inst} /> : <SignIn />}
    </div>
  );
}
