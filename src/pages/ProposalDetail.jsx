import { useState } from 'react';
import { ArrowLeft, MapPin, Calendar, User, Sparkles, MessageSquare, Copy, History, Send, FileQuestion, Lightbulb, AlertCircle, Landmark, Languages, RotateCcw, Hourglass, EyeOff, ThumbsUp, ThumbsDown } from 'lucide-react';
import { useApp, navigate } from '../lib/store.jsx';
import { api } from '../lib/api.js';
import {
  CategoryBadge, StatusBadge, VoteButtons, EmptyState, Notice, SupportBar, FollowButton, ReportButton, ModerationBadge, AILoader, commentAuthor, historyNote,
} from '../components/ui.jsx';
import { PhotoGallery } from '../components/photos.jsx';
import { SimilarToProposal } from '../components/similar.jsx';
import { formatDate, districtLabel, authorName, timeAgo, copyText } from '../lib/format.js';
import { supportPercent } from '../lib/stats.js';
import { isPublic } from '../lib/storage.js';
import { t, tCat, tStatus, tInst, errorText, LANGS } from '../lib/i18n.js';

/** "Was this response helpful?" — one rating per browser, can be changed or withdrawn. */
function ResponseRating({ p, r }) {
  const { ratings, rateResponse, toast } = useApp();
  const mine = ratings[r.id];
  const rate = (value) => {
    const next = rateResponse(p.id, r.id, value);
    if (next) toast(t('rating.thanks'), 'success');
  };
  return (
    <div className="resp-rating" role="group" aria-label={t('rating.question')}>
      <span className="muted small">{t('rating.question')}</span>
      <button type="button" className={`vote-btn support ${mine === 'yes' ? 'active' : ''}`} aria-pressed={mine === 'yes'} onClick={() => rate('yes')}>
        <ThumbsUp size={14} aria-hidden="true" /> {t('rating.yes')} <em>{r.helpful?.yes || 0}</em>
      </button>
      <button type="button" className={`vote-btn oppose ${mine === 'no' ? 'active' : ''}`} aria-pressed={mine === 'no'} onClick={() => rate('no')}>
        <ThumbsDown size={14} aria-hidden="true" /> {t('rating.no')} <em>{r.helpful?.no || 0}</em>
      </button>
    </div>
  );
}

function Translation({ p }) {
  const { runAI, aiBusy, ai, lang, toast } = useApp();
  const [state, setState] = useState({ status: 'idle' });
  const langLabel = LANGS.find((l) => l.id === lang)?.label;
  if (p.lang === lang) return null;

  const run = async () => {
    setState({ status: 'loading' });
    try {
      const res = await runAI(() => api.translate({ title: p.title, summary: p.summary, problem: p.problem, solution: p.solution }, lang));
      setState({ status: 'done', tr: res.translation, ms: res.ms, model: res.model });
    } catch (err) {
      setState({ status: 'error', error: errorText(err) });
      toast(t('translate.failed'), 'error');
    }
  };

  if (state.status === 'done') {
    const x = state.tr;
    return (
      <div className="translation">
        <div className="translation-head">
          <span className="ai-tag"><Languages size={14} aria-hidden="true" /> {t('translate.label', { lang: langLabel })}</span>
          <button className="link-btn" onClick={() => setState({ status: 'idle' })}>{t('translate.showOriginal')}</button>
        </div>
        <h2 className="translation-title">{x.title}</h2>
        {x.summary && <p className="detail-summary">{x.summary}</p>}
        <h3 className="detail-h"><AlertCircle size={18} aria-hidden="true" /> {t('field.problem')}</h3>
        <p className="detail-text">{x.problem}</p>
        <h3 className="detail-h"><Lightbulb size={18} aria-hidden="true" /> {t('field.solution')}</h3>
        <p className="detail-text">{x.solution}</p>
        <p className="muted small">{t('translate.disclaimer', { model: state.model })}</p>
      </div>
    );
  }
  return (
    <div className="translate-bar">
      {state.status === 'loading' ? <AILoader title={t('translate.loading', { lang: langLabel })} text={t('translate.loadingText')} /> : (
        <>
          <button className="btn btn-ghost btn-sm" onClick={run} disabled={aiBusy || ai.state === 'offline'} title={ai.state === 'offline' ? t('ai.offline') : undefined}>
            <Languages size={15} aria-hidden="true" /> {t('translate.button', { lang: langLabel })}
          </button>
          {state.status === 'error' && <span className="error">{state.error} <button className="link-btn" onClick={run}><RotateCcw size={12} aria-hidden="true" /> {t('common.retry')}</button></span>}
        </>
      )}
    </div>
  );
}

export default function ProposalDetail({ param }) {
  const { allProposals, addComment, toast, browserId } = useApp();
  const p = allProposals.find((x) => x.id === param);
  const [text, setText] = useState('');
  const [name, setName] = useState('');

  if (!p || p.moderation.state === 'removed') {
    return (
      <EmptyState
        icon={p ? EyeOff : FileQuestion}
        title={p ? t('detail.removedTitle') : t('detail.notFound')}
        text={p ? t('detail.removedText') : t('detail.notFoundText')}
        action={<button className="btn btn-primary" onClick={() => navigate('explore')}>{t('detail.back')}</button>}
      />
    );
  }

  const pending = p.moderation.state === 'pending';
  const mine = p.browserId === browserId;
  const comments = p.comments.filter((c) => isPublic(c) || c.browserId === browserId);

  const submitComment = (e) => {
    e.preventDefault();
    if (text.trim().length < 3) return toast(t('detail.commentShort'), 'warning');
    const res = addComment(p.id, text, name);
    setText('');
    toast(res.pending ? t('detail.commentPending') : t('detail.commentAdded'), res.pending ? 'info' : 'success');
  };

  const copy = async () => {
    const ok = await copyText(`${p.title}\n\n${t('field.category')}: ${tCat(p.category)}\n${t('field.district')}: ${districtLabel(p.district)}\n${t('field.status')}: ${tStatus(p.status)}\n\n${t('field.problem')}:\n${p.problem}\n\n${t('field.solution')}:\n${p.solution}\n\n${t('vote.support')}: ${p.support} · ${t('vote.oppose')}: ${p.oppose}\n— Voice of Cyprus`);
    toast(ok ? t('detail.copied') : t('detail.copyFailed'), ok ? 'success' : 'error');
  };

  return (
    <div className="detail">
      <button className="link-btn back" onClick={() => (window.history.length > 1 ? window.history.back() : navigate('explore'))}><ArrowLeft size={16} aria-hidden="true" /> {t('common.back')}</button>

      {pending && (
        <Notice type="warning" icon={Hourglass}>
          <strong>{t('mod.awaiting')}.</strong> {mine ? t('detail.pendingMine') : t('detail.pendingOther')}
        </Notice>
      )}

      <div className="detail-grid">
        <div className="detail-main">
          <article className="card">
            <div className="pc-top">
              <CategoryBadge category={p.category} />
              {pending ? <ModerationBadge item={p} /> : <StatusBadge status={p.status} />}
              {p.aiAssisted && <span className="ai-tag"><Sparkles size={13} aria-hidden="true" />{t('detail.aiReviewed')}</span>}
              {p.demo && <span className="badge badge-demo">{t('common.demoData')}</span>}
            </div>
            <h1 className="detail-title" lang={p.lang || undefined}>{p.title}</h1>
            <div className="pc-meta">
              <span><MapPin size={14} aria-hidden="true" />{districtLabel(p.district)}</span>
              <span><Calendar size={14} aria-hidden="true" />{formatDate(p.createdAt)}</span>
              <span><User size={14} aria-hidden="true" />{authorName(p)}{mine && ` (${t('common.you')})`}</span>
            </div>
            <div lang={p.lang || undefined}>
              {p.summary && <p className="detail-summary">{p.summary}</p>}
              <h3 className="detail-h"><AlertCircle size={18} aria-hidden="true" /> {t('field.problem')}</h3>
              <p className="detail-text">{p.problem}</p>
              <h3 className="detail-h"><Lightbulb size={18} aria-hidden="true" /> {t('field.solution')}</h3>
              <p className="detail-text">{p.solution}</p>
            </div>
            <PhotoGallery ids={p.photos} />
            <Translation p={p} />
            <div className="detail-actions">
              <button className="btn btn-ghost" onClick={copy}><Copy size={16} aria-hidden="true" /> {t('detail.copy')}</button>
              {!pending && <FollowButton proposal={p} />}
              {!pending && !mine && <ReportButton proposalId={p.id} />}
            </div>
          </article>

          {p.responses.length > 0 && (
            <section className="card official">
              <h2 className="card-title"><Landmark size={20} aria-hidden="true" /> {t('detail.official', { n: p.responses.length })}</h2>
              <ul className="responses">
                {[...p.responses].reverse().map((r) => (
                  <li key={r.id}>
                    <div className="resp-head">
                      <span className="resp-inst"><Landmark size={14} aria-hidden="true" /> {tInst(r.institutionId)}</span>
                      <span className="badge badge-official">{t('detail.officialBadge')}</span>
                      <small className="muted">{formatDate(r.createdAt, true)}</small>
                    </div>
                    <p>{r.text}</p>
                    {!pending && <ResponseRating p={p} r={r} />}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {!pending && (
            <section className="card">
              <h2 className="card-title"><MessageSquare size={20} aria-hidden="true" /> {t('detail.discussion', { n: comments.length })}</h2>
              {comments.length === 0 ? (
                <p className="muted">{t('detail.noComments')}</p>
              ) : (
                <ul className="comments">
                  {comments.map((c) => (
                    <li key={c.id} className={!isPublic(c) ? 'pending' : ''}>
                      <div className="avatar" aria-hidden="true">{commentAuthor(c).charAt(0).toUpperCase()}</div>
                      <div>
                        <div className="comment-head">
                          <strong>{commentAuthor(c)}</strong>
                          {c.browserId === browserId && <span className="you">{t('common.you')}</span>}
                          <ModerationBadge item={c} />
                          <small>{timeAgo(c.createdAt)}</small>
                          {isPublic(c) && c.browserId !== browserId && <ReportButton proposalId={p.id} commentId={c.id} small />}
                        </div>
                        <p>{c.text}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <form className="comment-form" onSubmit={submitComment}>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('detail.namePh')} maxLength={40} aria-label={t('field.name')} />
                <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={t('detail.commentPh')} rows={3} maxLength={1000} aria-label={t('detail.comment')} />
                <div className="form-foot">
                  <small className="muted">{t('detail.commentRules')}</small>
                  <button className="btn btn-primary" type="submit"><Send size={16} aria-hidden="true" /> {t('detail.post')}</button>
                </div>
              </form>
            </section>
          )}
        </div>

        <aside className="detail-side">
          {!pending && (
            <div className="card">
              <h3 className="card-title">{t('detail.support')}</h3>
              <div className="support-big">
                <strong>{supportPercent(p)}%</strong>
                <span>{t('detail.supportAmong', { n: p.support + p.oppose })}</span>
              </div>
              <SupportBar proposal={p} />
              <VoteButtons proposal={p} />
              <p className="muted small">{t('detail.voteHelp')}</p>
            </div>
          )}

          <div className="card">
            <h3 className="card-title"><History size={18} aria-hidden="true" /> {t('detail.history')}</h3>
            <ol className="timeline">
              {[...p.statusHistory].reverse().map((h, i) => (
                <li key={i}>
                  <span className="tl-dot" aria-hidden="true" />
                  <div>
                    <StatusBadge status={h.status} />
                    <small className="muted">{formatDate(h.date, true)}{h.by ? ` · ${tInst(h.by)}` : ''}</small>
                    <p>{historyNote(h)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          {!pending && <SimilarToProposal proposal={p} />}
          {p.demo && <Notice type="info">{t('detail.demoNotice')}</Notice>}
        </aside>
      </div>
    </div>
  );
}
