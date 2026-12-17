import { BarChart3, FileText, ThumbsUp, MessageSquare, Vote, CheckCircle2, Sparkles, Download, Printer, Activity as ActivityIcon, Trophy, MapPin, PieChart as PieIcon, TrendingUp, Landmark, Timer, Hourglass, Map as MapIcon } from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, AreaChart, Area, Legend,
} from 'recharts';
import { useApp, navigate } from '../lib/store.jsx';
import { computeStats, recentActivity, supportPercent, responsiveness } from '../lib/stats.js';
import { PageHeader, StatCard, StatusBadge, Notice } from '../components/ui.jsx';
import { CHART_COLORS, STATUS_COLORS, tooltipStyle, axisTick } from './chartTheme.js';
import { toCSV, downloadFile, timeAgo, nf, districtLabel } from '../lib/format.js';
import { t, tm, tCat, tStatus } from '../lib/i18n.js';

function ChartCard({ icon: Icon, title, children, note }) {
  return (
    <div className="card chart-card">
      <h3 className="card-title"><Icon size={18} aria-hidden="true" /> {title}</h3>
      {note && <p className="muted small">{note}</p>}
      {children}
    </div>
  );
}

export default function Dashboard() {
  const { proposals, polls, toast } = useApp();
  const s = computeStats(proposals, polls);
  const r = responsiveness(proposals);
  const activity = recentActivity(proposals, 8);
  const catData = s.byCategory.filter((c) => c.count > 0).sort((a, b) => b.count - a.count).map((c) => ({ ...c, label: tCat(c.name) }));
  const statusData = s.byStatus.filter((x) => x.count > 0).map((x) => ({ ...x, label: tStatus(x.name) }));
  const districtData = s.byDistrict.map((d) => ({ ...d, label: districtLabel(d.name) }));
  const pollData = polls.slice(0, 4).map((p) => {
    const total = p.options.reduce((a, o) => a + o.votes, 0);
    const top = [...p.options].sort((a, b) => b.votes - a.votes)[0];
    return { id: p.id, question: p.question, total, top: top?.label, pct: total && top ? Math.round((top.votes / total) * 100) : 0, closed: p.closed };
  });

  const exportCSV = () => {
    const rows = [
      ['Metric', 'Value'],
      ['Total proposals', s.totalProposals], ['Total proposal votes', s.totalVotes], ['Total comments', s.totalComments],
      ['Active polls', s.activePolls], ['Poll responses', s.pollVotes], ['Resolved proposals', s.resolved],
      ['Proposals with an official response', r.withResponse], ['Official response rate (%)', r.responseRate],
      ['Response ratings', r.ratings], ['Responses rated helpful (%)', r.helpfulPct ?? ''],
      ['Median days to first institutional action', r.medianDays ?? ''], ['Proposals still waiting', r.waiting],
      [], ['Category', 'Proposals', 'Supporting votes'], ...s.byCategory.map((c) => [c.name, c.count, c.support]),
      [], ['District', 'Proposals'], ...s.byDistrict.map((d) => [d.name, d.count]),
      [], ['Status', 'Proposals'], ...s.byStatus.map((x) => [x.name, x.count]),
      [], ['Generated', new Date().toISOString()], ['Note', 'Calculated from Voice of Cyprus platform data (includes fictional demonstration data).'],
    ];
    downloadFile(`voice-of-cyprus-dashboard-${new Date().toISOString().slice(0, 10)}.csv`, toCSV(rows), 'text/csv');
    toast(t('dash.exported'));
  };

  return (
    <div className="dashboard">
      <PageHeader
        icon={BarChart3}
        title={t('nav.dashboard')}
        subtitle={t('dash.subtitle')}
        actions={<>
          <button className="btn btn-ghost no-print" onClick={() => navigate('map')}><MapIcon size={16} aria-hidden="true" /> {t('nav.map')}</button>
          <button className="btn btn-ghost no-print" onClick={exportCSV}><Download size={16} aria-hidden="true" /> {t('common.exportCSV')}</button>
          <button className="btn btn-ghost no-print" onClick={() => window.print()}><Printer size={16} aria-hidden="true" /> {t('common.print')}</button>
        </>}
      />

      <div className="insights-cta no-print">
        <div>
          <h2><Sparkles size={20} aria-hidden="true" /> {t('dash.ctaTitle')}</h2>
          <p>{t('dash.ctaText')}</p>
        </div>
        <button className="btn btn-teal btn-lg" onClick={() => navigate('insights')}><Sparkles size={18} aria-hidden="true" /> {t('dash.ctaTitle')}</button>
      </div>

      <section className="stats-grid five">
        <StatCard icon={FileText} label={t('stats.totalProposals')} value={s.totalProposals} />
        <StatCard icon={ThumbsUp} label={t('stats.totalVotes')} value={s.totalVotes} tone="teal" hint={t('stats.pollResponsesHint', { n: nf.format(s.pollVotes) })} />
        <StatCard icon={MessageSquare} label={t('stats.totalComments')} value={s.totalComments} tone="sky" />
        <StatCard icon={Vote} label={t('stats.activePolls')} value={s.activePolls} tone="amber" />
        <StatCard icon={CheckCircle2} label={t('stats.resolved')} value={s.resolved} tone="green" />
      </section>

      <div className="card responsiveness">
        <div className="card-head">
          <h3><Landmark size={18} aria-hidden="true" /> {t('dash.respTitle')}</h3>
          <button className="link-btn no-print" onClick={() => navigate('institution')}>{t('nav.institution')}</button>
        </div>
        <p className="muted small">{t('dash.respNote')}</p>
        <div className="resp-grid">
          <div className="resp-metric">
            <Landmark size={18} aria-hidden="true" />
            <strong>{r.responseRate}%</strong>
            <span>{t('dash.respRate', { n: r.withResponse, total: r.total })}</span>
            <div className="pr-bar"><div style={{ width: `${r.responseRate}%` }} /></div>
          </div>
          <div className="resp-metric">
            <Timer size={18} aria-hidden="true" />
            <strong>{r.medianDays === null ? '—' : t('dash.days', { n: nf.format(r.medianDays) })}</strong>
            <span>{t('dash.respMedian')}</span>
          </div>
          <div className="resp-metric">
            <Hourglass size={18} aria-hidden="true" />
            <strong>{r.waiting}</strong>
            <span>{r.oldestWaitingDays !== null ? t('dash.respWaitingOldest', { n: r.oldestWaitingDays }) : t('dash.respWaiting')}</span>
          </div>
          <div className="resp-metric">
            <ThumbsUp size={18} aria-hidden="true" />
            <strong>{r.helpfulPct === null ? '—' : `${r.helpfulPct}%`}</strong>
            <span>{t('rating.dashText', { n: r.ratings })}</span>
            {r.helpfulPct !== null && <div className="pr-bar"><div style={{ width: `${r.helpfulPct}%` }} /></div>}
          </div>
        </div>
      </div>

      <div className="chart-grid">
        <ChartCard icon={BarChart3} title={t('dash.byCategory')}>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={catData} margin={{ top: 8, right: 8, left: 24, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="label" tick={{ ...axisTick, fontSize: 11 }} angle={-35} textAnchor="end" interval={0} height={90} />
              <YAxis allowDecimals={false} tick={axisTick} width={28} />
              <Tooltip {...tooltipStyle} cursor={{ fill: 'var(--hover)' }} formatter={(v) => [v, t('dash.proposals')]} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={42}>
                {catData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard icon={PieIcon} title={t('dash.byStatus')}>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={statusData} dataKey="count" nameKey="label" innerRadius={62} outerRadius={98} paddingAngle={3} stroke="var(--surface)" strokeWidth={2}>
                {statusData.map((d) => <Cell key={d.name} fill={STATUS_COLORS[d.name]} />)}
              </Pie>
              <Tooltip {...tooltipStyle} formatter={(v, n) => [v, n]} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: 'var(--text-2)' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard icon={MapPin} title={t('dash.byDistrict')}>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={districtData} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={axisTick} />
              <YAxis type="category" dataKey="label" width={150} tick={{ ...axisTick, fontSize: 11 }} />
              <Tooltip {...tooltipStyle} cursor={{ fill: 'var(--hover)' }} formatter={(v) => [v, t('dash.proposals')]} />
              <Bar dataKey="count" fill="#1f8f87" radius={[0, 6, 6, 0]} barSize={18} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard icon={TrendingUp} title={t('dash.trend')} note={t('dash.trendNote')}>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={s.trend} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="gP" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1f8f87" stopOpacity={0.35} /><stop offset="100%" stopColor="#1f8f87" stopOpacity={0} /></linearGradient>
                <linearGradient id="gC" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2a4f8f" stopOpacity={0.3} /><stop offset="100%" stopColor="#2a4f8f" stopOpacity={0} /></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="week" tick={{ ...axisTick, fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={axisTick} />
              <Tooltip {...tooltipStyle} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="proposals" name={t('dash.proposals')} stroke="#1f8f87" strokeWidth={2} fill="url(#gP)" />
              <Area type="monotone" dataKey="comments" name={t('dash.comments')} stroke="#2a4f8f" strokeWidth={2} fill="url(#gC)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 className="card-title"><Trophy size={18} aria-hidden="true" /> {t('dash.mostSupported')}</h3>
          <ol className="top-list">
            {s.topSupported.map((p, i) => (
              <li key={p.id}>
                <button className="row-btn" onClick={() => navigate('proposal', p.id)}>
                  <span className="rank">{i + 1}</span>
                  <div>
                    <strong>{p.title}</strong>
                    <small className="muted">{tCat(p.category)} · {districtLabel(p.district)}</small>
                  </div>
                  <div className="top-num"><strong>{nf.format(p.support)}</strong><small>{t('vote.pctSupport', { pct: supportPercent(p) })}</small></div>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div className="card">
          <h3 className="card-title"><Vote size={18} aria-hidden="true" /> {t('dash.pollResults')}</h3>
          <ul className="poll-summary">
            {pollData.map((p) => (
              <li key={p.id}>
                <button className="row-btn col" onClick={() => navigate('polls')}>
                  <strong>{p.question}</strong>
                  <div className="pr-row"><span className="muted small">{t('dash.leading', { option: p.top })}</span><span className="small">{t('dash.pctOf', { pct: p.pct, n: nf.format(p.total) })}</span></div>
                  <div className="pr-bar"><div style={{ width: `${p.pct}%` }} /></div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title"><ActivityIcon size={18} aria-hidden="true" /> {t('dash.recentActivity')}</h3>
        <ul className="activity-feed">
          {activity.map((a, i) => (
            <li key={i}>
              <button className="row-btn" onClick={() => a.refId && navigate('proposal', a.refId)}>
                <span className={`af-icon af-${a.type}`} aria-hidden="true">{a.type === 'proposal' ? <FileText size={14} /> : a.type === 'comment' ? <MessageSquare size={14} /> : a.type === 'response' ? <Landmark size={14} /> : <CheckCircle2 size={14} />}</span>
                <span className="af-text">{tm(a.key, a.vars)}</span>
                <small className="muted">{timeAgo(a.date)}</small>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="card">
        <h3 className="card-title">{t('dash.statusOverview')}</h3>
        <div className="status-overview">
          {s.byStatus.map((x) => <div key={x.name}><StatusBadge status={x.name} /><strong>{x.count}</strong></div>)}
        </div>
      </div>

      <Notice type="info">{t('dash.notice')}</Notice>
    </div>
  );
}
