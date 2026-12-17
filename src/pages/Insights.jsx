import { useState } from 'react';
import { Sparkles, RotateCcw, Download, Database, AlertTriangle, Layers, Repeat, Group, FileText, Calculator, ChevronDown, ChevronUp, Clock, Info } from 'lucide-react';
import { useApp, navigate } from '../lib/store.jsx';
import { api } from '../lib/api.js';
import { computeStats } from '../lib/stats.js';
import { PageHeader, AIStatusBadge, AILoader, Notice, EmptyState } from '../components/ui.jsx';
import { formatDate, downloadFile, nf } from '../lib/format.js';
import { t, tCat, errorText, LANGS } from '../lib/i18n.js';

const MAX = 30; // must match maxInsightProposals in server/config.js

function selectProposals(proposals) {
  // Most-supported first so the most relevant proposals are always inside the 40-item limit.
  return [...proposals].sort((a, b) => b.support - a.support).slice(0, MAX);
}

function RefChips({ ids, titles }) {
  if (!ids?.length) return null;
  return (
    <div className="ref-chips">
      {ids.map((id) => (
        <button key={id} className="ref-chip" onClick={() => navigate('proposal', id)} title={titles[id] || t('ins.removed')}>
          <FileText size={12} /> {(titles[id] || t('ins.removed')).slice(0, 48)}{(titles[id] || '').length > 48 ? '…' : ''}
        </button>
      ))}
    </div>
  );
}

export default function Insights() {
  const { proposals, polls, insights, saveInsights, runAI, aiBusy, ai, toast, lang } = useApp();
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showData, setShowData] = useState(false);
  const s = computeStats(proposals, polls);
  const selected = selectProposals(proposals);

  async function generate() {
    setError(null);
    setLoading(true);
    try {
      const payload = selected.map((p) => ({ id: p.id, title: p.title, category: p.category, district: p.district, description: p.problem }));
      const res = await runAI(() => api.communityInsights(payload, lang));
      const titles = Object.fromEntries(selected.map((p) => [p.id, p.title]));
      saveInsights({ insights: res.insights, analyzedIds: res.analyzedIds, titles, generatedAt: res.generatedAt, model: res.model, ms: res.ms, analyzedCount: res.analyzedCount, lang: res.lang || lang });
      toast(t('ins.generated'));
    } catch (err) {
      setError(errorText(err));
      toast(t('ins.failed'), 'error');
    } finally {
      setLoading(false);
    }
  }

  function exportTxt() {
    const r = insights;
    const i = r.insights;
    const lines = [
      'VOICE OF CYPRUS - AI COMMUNITY INSIGHTS',
      'AI-generated qualitative analysis based on platform data. Not verified public opinion or an official government position.',
      `Generated: ${formatDate(r.generatedAt, true)} | Model: ${r.model} (local, Ollama) | Proposals analysed: ${r.analyzedCount}`,
      '',
      'OVERVIEW', i.overview, '',
      'RECURRING CONCERNS', ...i.concerns.map((c) => `- ${c.title}: ${c.description}`), '',
      'COMMON THEMES', ...i.themes.map((c) => `- ${c.title}: ${c.description}`), '',
      'SIMILAR PROPOSAL GROUPS', ...i.groups.map((g) => `- ${g.title}: ${g.description}\n    ${g.ids.map((id) => r.titles[id]).filter(Boolean).join(' | ')}`), '',
      'SUMMARY', i.summary, '',
      'LIMITATIONS', i.limitations || '-', '',
      'PROPOSALS USED', ...r.analyzedIds.map((id) => `- ${r.titles[id] || id}`),
    ];
    downloadFile(`voice-of-cyprus-ai-insights-${r.generatedAt.slice(0, 10)}.txt`, lines.join('\n'));
    toast(t('ins.exported'));
  }

  const titles = insights?.titles || {};
  const changed = insights && (proposals.length !== insights.analyzedCount || proposals.some((p) => !insights.titles?.[p.id]));
  const offline = ai.state === 'offline';

  return (
    <div>
      <PageHeader icon={Sparkles} title={t('nav.insights')} subtitle={t('ins.subtitle')} actions={<AIStatusBadge showModel />} />

      <div className="insight-top">
        <div className="card insight-control">
          <div className="ic-row">
            <div className="ic-stat"><Database size={18} /><div><strong>{selected.length}</strong><span>{t('ins.available')}{proposals.length > MAX ? ` ${t('ins.topOf', { max: MAX, n: proposals.length })}` : ''}</span></div></div>
            <div className="ic-actions">
              {insights && <button className="btn btn-ghost" onClick={exportTxt} disabled={loading}><Download size={16} aria-hidden="true" /> {t('ins.exportTxt')}</button>}
              <button className="btn btn-teal btn-lg" onClick={generate} disabled={aiBusy || selected.length < 2}>
                {insights ? <RotateCcw size={18} /> : <Sparkles size={18} />} {loading ? t('ins.analysing') : insights ? t('ins.regenerate') : t('ins.generate')}
              </button>
            </div>
          </div>
          {offline && !loading && <Notice type="warning" icon={AlertTriangle}><strong>{t('ai.offlineTitle')}</strong> {ai.code ? t(`err.${ai.code}`) : ''} {t('ins.offlineStats')}</Notice>}
          {loading && <AILoader title={t('ins.loadingTitle')} text={t('ins.loadingText', { n: selected.length })} />}
          {error && (
            <div className="notice notice-error">
              <AlertTriangle size={18} />
              <div>
                <strong>{t('ins.errorTitle')}</strong> {error}
                <div className="notice-actions"><button className="btn btn-sm btn-primary" onClick={generate} disabled={aiBusy}><RotateCcw size={14} aria-hidden="true" /> {t('common.retry')}</button></div>
              </div>
            </div>
          )}
        </div>

        <div className="card calc-card">
          <h3 className="card-title"><Calculator size={18} aria-hidden="true" /> {t('ins.calcTitle')}</h3>
          <p className="muted small">{t('ins.calcNote')}</p>
          <ul className="calc-list">
            <li><span>{t('dash.proposals')}</span><strong>{nf.format(s.totalProposals)}</strong></li>
            <li><span>{t('stats.proposalVotes')}</span><strong>{nf.format(s.totalVotes)}</strong></li>
            <li><span>{t('dash.comments')}</span><strong>{nf.format(s.totalComments)}</strong></li>
            <li><span>{t('ins.topCategory')}</span><strong>{s.priorities[0] ? tCat(s.priorities[0].name) : '—'}</strong></li>
            <li><span>{t('stats.resolved')}</span><strong>{s.resolved}</strong></li>
          </ul>
        </div>
      </div>

      {!insights && !loading && (
        <EmptyState
          icon={Sparkles}
          title={t('ins.noneTitle')}
          text={t('ins.noneText')}
        />
      )}

      {insights && (
        <div className={`insights-result ${loading ? 'dim' : ''}`}>
          <div className="ai-label">
            <Sparkles size={16} />
            <div>
              <strong>{t('ins.label')}</strong>
              <span>{t('ins.meta', { date: formatDate(insights.generatedAt, true), model: insights.model, s: (insights.ms / 1000).toFixed(1), n: insights.analyzedCount })}</span>
            </div>
          </div>
          {changed && <Notice type="info" icon={Clock}>{t('ins.changed')}</Notice>}
          {insights.lang && insights.lang !== lang && <Notice type="info" icon={Info}>{t('ins.otherLang', { lang: LANGS.find((l) => l.id === insights.lang)?.label })}</Notice>}

          <div className="card insight-overview">
            <h3 className="card-title">{t('ins.overview')}</h3>
            <p>{insights.insights.overview}</p>
          </div>

          <div className="grid-2">
            <div className="card">
              <h3 className="card-title"><Repeat size={18} aria-hidden="true" /> {t('ins.concerns')}</h3>
              <ul className="insight-list">
                {insights.insights.concerns.map((c, i) => (
                  <li key={i}><strong>{c.title}</strong><p>{c.description}</p><RefChips ids={c.ids} titles={titles} /></li>
                ))}
              </ul>
            </div>
            <div className="card">
              <h3 className="card-title"><Layers size={18} aria-hidden="true" /> {t('ins.themes')}</h3>
              <ul className="insight-list">
                {insights.insights.themes.map((c, i) => (
                  <li key={i}><strong>{c.title}</strong><p>{c.description}</p><RefChips ids={c.ids} titles={titles} /></li>
                ))}
              </ul>
            </div>
          </div>

          {insights.insights.groups.length > 0 && (
            <div className="card">
              <h3 className="card-title"><Group size={18} aria-hidden="true" /> {t('ins.groups')}</h3>
              <div className="group-grid">
                {insights.insights.groups.map((g, i) => (
                  <div className="group" key={i}><strong>{g.title}</strong><p>{g.description}</p><RefChips ids={g.ids} titles={titles} /></div>
                ))}
              </div>
            </div>
          )}

          <div className="card insight-overview">
            <h3 className="card-title">{t('ins.summary')}</h3>
            <p>{insights.insights.summary}</p>
            {insights.insights.limitations && <p className="muted small"><Info size={13} /> {insights.insights.limitations}</p>}
          </div>

          <div className="card">
            <button className="collapse-btn" onClick={() => setShowData(!showData)}>
              <Database size={16} aria-hidden="true" /> {t('ins.dataUsed', { n: insights.analyzedIds.length })} {showData ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            {showData && (
              <ul className="data-used">
                {insights.analyzedIds.map((id) => <li key={id}><button className="link-btn" onClick={() => navigate('proposal', id)}>{titles[id] || id}</button></li>)}
              </ul>
            )}
          </div>
        </div>
      )}

      <Notice type="ai">{t('ins.disclaimer')}</Notice>
    </div>
  );
}
