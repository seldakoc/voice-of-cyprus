import { UserCircle, FileText, ThumbsUp, ThumbsDown, MessageSquare, Vote, Fingerprint, PenSquare, History, Bell } from 'lucide-react';
import { useApp, navigate } from '../lib/store.jsx';
import { PageHeader, ProposalCard, EmptyState, StatCard, ModerationBadge } from '../components/ui.jsx';
import { timeAgo, formatDate } from '../lib/format.js';
import { t, tm } from '../lib/i18n.js';

export default function Activity() {
  const { allProposals, polls, userVotes, pollVotes, activity, browserId, isFollowing } = useApp();
  const visible = allProposals.filter((p) => p.moderation.state !== 'removed');
  const mine = allProposals.filter((p) => p.browserId === browserId);
  const voted = Object.entries(userVotes).map(([id, type]) => ({ p: visible.find((x) => x.id === id), type })).filter((x) => x.p);
  const comments = allProposals.flatMap((p) => p.comments.filter((c) => c.browserId === browserId).map((c) => ({ ...c, proposal: p })))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const pollsDone = Object.entries(pollVotes).map(([id, opt]) => {
    const poll = polls.find((p) => p.id === id);
    return poll ? { poll, option: poll.options.find((o) => o.id === opt)?.label } : null;
  }).filter(Boolean);
  const following = visible.filter((p) => p.moderation.state === 'approved' && isFollowing(p));

  return (
    <div>
      <PageHeader icon={UserCircle} title={t('nav.activity')} subtitle={t('activity.subtitle')} />
      <div className="browser-id"><Fingerprint size={16} aria-hidden="true" /> {t('activity.browserId')} <code>{browserId}</code> <span className="muted small">— {t('activity.browserIdNote')}</span></div>

      <section className="stats-grid">
        <StatCard icon={FileText} label={t('activity.statProposals')} value={mine.length} />
        <StatCard icon={ThumbsUp} label={t('activity.statVotes')} value={voted.length} tone="teal" />
        <StatCard icon={MessageSquare} label={t('activity.statComments')} value={comments.length} tone="sky" />
        <StatCard icon={Vote} label={t('activity.statPolls')} value={pollsDone.length} tone="amber" />
      </section>

      <div className="card">
        <h2 className="card-title"><FileText size={18} aria-hidden="true" /> {t('activity.myProposals')}</h2>
        {mine.length ? <div className="cards-grid">{mine.map((p) => <ProposalCard key={p.id} proposal={p} />)}</div> : (
          <EmptyState icon={PenSquare} title={t('activity.noneTitle')} text={t('activity.noneText')}
            action={<button className="btn btn-primary" onClick={() => navigate('submit')}>{t('nav.submit')}</button>} />
        )}
      </div>

      <div className="card">
        <h2 className="card-title"><Bell size={18} aria-hidden="true" /> {t('activity.following', { n: following.length })}</h2>
        <p className="muted small">{t('activity.followingNote')}</p>
        {following.length ? (
          <ul className="simple-list">
            {following.map((p) => (
              <li key={p.id}>
                <button className="row-btn" onClick={() => navigate('proposal', p.id)}>
                  <span className="vote-pill poll"><Bell size={13} aria-hidden="true" />{t(`status.${p.status}`)}</span>
                  <span>{p.title}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="muted">{t('activity.followingNone')}</p>}
      </div>

      <div className="grid-2">
        <div className="card">
          <h2 className="card-title"><ThumbsUp size={18} aria-hidden="true" /> {t('activity.votingHistory')}</h2>
          {voted.length ? (
            <ul className="simple-list">
              {voted.map(({ p, type }) => (
                <li key={p.id}>
                  <button className="row-btn" onClick={() => navigate('proposal', p.id)}>
                    <span className={`vote-pill ${type}`}>{type === 'support' ? <ThumbsUp size={13} aria-hidden="true" /> : <ThumbsDown size={13} aria-hidden="true" />}{type === 'support' ? t('activity.supported') : t('activity.opposed')}</span>
                    <span>{p.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="muted">{t('activity.noVotes')}</p>}
        </div>
        <div className="card">
          <h2 className="card-title"><Vote size={18} aria-hidden="true" /> {t('activity.pollParticipation')}</h2>
          {pollsDone.length ? (
            <ul className="simple-list">
              {pollsDone.map(({ poll, option }) => (
                <li key={poll.id}>
                  <button className="row-btn" onClick={() => navigate('polls')}>
                    <span className="vote-pill poll"><Vote size={13} aria-hidden="true" />{t('activity.voted')}</span>
                    <span>{poll.question}<small className="muted block">{t('activity.yourAnswer', { answer: option })}</small></span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="muted">{t('activity.noPolls')}</p>}
        </div>
      </div>

      <div className="card">
        <h2 className="card-title"><MessageSquare size={18} aria-hidden="true" /> {t('activity.myComments')}</h2>
        {comments.length ? (
          <ul className="simple-list">
            {comments.map((c) => (
              <li key={c.id}>
                <button className="row-btn" onClick={() => navigate('proposal', c.proposal.id)}>
                  <span className="muted small nowrap">{formatDate(c.createdAt)}</span>
                  <span>“{c.text}” <ModerationBadge item={c} /><small className="muted block">{t('activity.on', { title: c.proposal.title })}</small></span>
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="muted">{t('activity.noComments')}</p>}
      </div>

      <div className="card">
        <h2 className="card-title"><History size={18} aria-hidden="true" /> {t('activity.timeline')}</h2>
        {activity.length ? (
          <ol className="timeline">
            {activity.slice(0, 30).map((a) => (
              <li key={a.id}><span className="tl-dot" aria-hidden="true" /><div><p>{a.key ? tm(a.key, a.vars) : a.text}</p><small className="muted">{timeAgo(a.date)}</small></div></li>
            ))}
          </ol>
        ) : <p className="muted">{t('activity.timelineEmpty')}</p>}
      </div>
    </div>
  );
}
