import { useState } from 'react';
import { Vote, CheckCircle2, Lock, BarChart3 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { useApp } from '../lib/store.jsx';
import { PageHeader, EmptyState, Notice, CategoryBadge } from '../components/ui.jsx';
import { formatDate, nf } from '../lib/format.js';
import { t } from '../lib/i18n.js';
import { CHART_COLORS, tooltipStyle } from './chartTheme.js';

function PollCard({ poll }) {
  const { pollVotes, votePoll, toast } = useApp();
  const [choice, setChoice] = useState('');
  const voted = pollVotes[poll.id];
  const total = poll.options.reduce((s, o) => s + o.votes, 0);
  const showResults = !!voted || poll.closed;
  const data = poll.options.map((o) => ({ name: o.label, votes: o.votes, pct: total ? Math.round((o.votes / total) * 1000) / 10 : 0 }));

  const submit = () => {
    if (!choice) return toast(t('polls.selectFirst'), 'warning');
    if (votePoll(poll.id, choice)) toast(t('polls.thanks'));
    else toast(t('polls.already'), 'warning');
  };

  return (
    <div className={`card poll ${poll.closed ? 'closed' : ''}`}>
      <div className="pc-top">
        <CategoryBadge category={poll.category} />
        {poll.closed ? <span className="badge badge-closed"><Lock size={12} aria-hidden="true" /> {t('polls.closed')}</span> : <span className="badge badge-open">{t('polls.open')}</span>}
        {poll.demo && <span className="badge badge-demo">{t('common.demo')}</span>}
      </div>
      <h3 className="poll-q">{poll.question}</h3>
      {poll.description && <p className="muted">{poll.description}</p>}

      {!showResults ? (
        <>
          <div className="poll-options" role="radiogroup" aria-label={poll.question}>
            {poll.options.map((o) => (
              <label key={o.id} className={`poll-option ${choice === o.id ? 'selected' : ''}`}>
                <input type="radio" name={poll.id} value={o.id} checked={choice === o.id} onChange={() => setChoice(o.id)} />
                <span className="radio" />
                {o.label}
              </label>
            ))}
          </div>
          <button className="btn btn-primary" onClick={submit} disabled={!choice}><Vote size={16} aria-hidden="true" /> {t('polls.vote')}</button>
        </>
      ) : (
        <>
          <ul className="poll-results">
            {data.map((d, i) => {
              const mine = poll.options[i].id === voted;
              return (
                <li key={d.name} className={mine ? 'mine' : ''}>
                  <div className="pr-row">
                    <span>{d.name}{mine && <em><CheckCircle2 size={13} aria-hidden="true" /> {t('polls.yourVote')}</em>}</span>
                    <strong>{d.pct}%</strong>
                  </div>
                  <div className="pr-bar"><div style={{ width: `${d.pct}%`, background: CHART_COLORS[i % CHART_COLORS.length] }} /></div>
                </li>
              );
            })}
          </ul>
          <div className="poll-chart">
            <ResponsiveContainer width="100%" height={170}>
              <BarChart data={data} layout="vertical" margin={{ left: 0, right: 16, top: 4, bottom: 4 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 11, fill: 'var(--text-2)' }} axisLine={false} tickLine={false} />
                <Tooltip {...tooltipStyle} formatter={(v) => [nf.format(v), t('polls.votes')]} cursor={{ fill: 'var(--hover)' }} />
                <Bar dataKey="votes" radius={[0, 6, 6, 0]} barSize={16}>
                  {data.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
      <div className="poll-foot muted small">
        <span><BarChart3 size={13} aria-hidden="true" /> {t('polls.responses', { n: nf.format(total) })}</span>
        <span>{t('polls.started', { date: formatDate(poll.createdAt) })}</span>
      </div>
    </div>
  );
}

export default function Polls() {
  const { polls } = useApp();
  const open = polls.filter((p) => !p.closed);
  const closed = polls.filter((p) => p.closed);
  return (
    <div>
      <PageHeader icon={Vote} title={t('nav.polls')} subtitle={t('polls.subtitle')} />
      <Notice type="warning">{t('polls.notice')}</Notice>
      {polls.length === 0 && <EmptyState icon={Vote} title={t('polls.none')} text={t('polls.noneText')} />}
      {open.length > 0 && <h2 className="section-title">{t('polls.openPolls')}</h2>}
      <div className="cards-grid two">{open.map((p) => <PollCard key={p.id} poll={p} />)}</div>
      {closed.length > 0 && <h2 className="section-title">{t('polls.closedPolls')}</h2>}
      <div className="cards-grid two">{closed.map((p) => <PollCard key={p.id} poll={p} />)}</div>
    </div>
  );
}
