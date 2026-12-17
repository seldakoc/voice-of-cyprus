import { FileText, ThumbsUp, Vote, CheckCircle2, PenSquare, Search, Sparkles, TrendingUp, Clock, MessageSquare, BarChart3, ShieldCheck, Lock, Cpu, ArrowRight, Users, Map as MapIcon, Landmark, Copy as CopyIcon, Languages } from 'lucide-react';
import { useApp, navigate } from '../lib/store.jsx';
import { computeStats } from '../lib/stats.js';
import { ProposalCard, StatCard, CATEGORY_ICONS, AIStatusBadge } from '../components/ui.jsx';
import { nf } from '../lib/format.js';
import { t, tCat } from '../lib/i18n.js';

export default function Home() {
  const { proposals, polls } = useApp();
  const s = computeStats(proposals, polls);
  const recent = [...proposals].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 3);
  const maxSupport = Math.max(1, ...s.priorities.map((c) => c.support));

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-text">
          <span className="eyebrow"><ShieldCheck size={14} aria-hidden="true" /> {t('home.eyebrow')}</span>
          <h1>Voice of Cyprus</h1>
          <p className="hero-sub">{t('brand.subtitle')}</p>
          <p className="hero-slogan">{t('home.slogan')}</p>
          <p className="hero-intro">{t('home.intro')}</p>
          <div className="hero-actions">
            <button className="btn btn-primary btn-lg" onClick={() => navigate('submit')}><PenSquare size={18} aria-hidden="true" /> {t('home.ctaSubmit')}</button>
            <button className="btn btn-light btn-lg" onClick={() => navigate('explore')}><Search size={18} aria-hidden="true" /> {t('nav.explore')}</button>
            <button className="btn btn-outline-light btn-lg" onClick={() => navigate('submit', 'ai')}><Sparkles size={18} aria-hidden="true" /> {t('home.ctaAI')}</button>
          </div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="hero-card hc-1">
            <ThumbsUp size={18} /><div><strong>{nf.format(s.totalSupport)}</strong><span>{t('home.heroVotes')}</span></div>
          </div>
          <div className="hero-card hc-2">
            <Sparkles size={18} /><div><strong>Qwen3 4B</strong><span>{t('home.heroAI')}</span></div>
          </div>
          <div className="hero-card hc-3">
            <Users size={18} /><div><strong>{t('home.heroDistricts')}</strong><span>{t('home.heroShared')}</span></div>
          </div>
          <svg viewBox="0 0 320 220" className="hero-map">
            <path d="M18 150c22-18 46-20 70-30 30-12 40-40 72-48 26-6 46 6 70-2 22-8 40-30 66-40 10-4 18 2 12 10-14 18-34 26-46 42-10 14-4 30-18 40-20 14-46 6-68 16-26 12-34 36-62 42-30 6-56-10-84-6-12 2-20-14-12-24z" />
            {[[70, 132], [128, 100], [196, 92], [244, 70], [150, 150], [100, 160]].map(([x, y], i) => (
              <g key={i}><circle cx={x} cy={y} r="9" className="pulse" /><circle cx={x} cy={y} r="4.5" className="pin" /></g>
            ))}
          </svg>
        </div>
      </section>

      <section className="stats-grid">
        <StatCard icon={FileText} label={t('stats.totalProposals')} value={s.totalProposals} />
        <StatCard icon={ThumbsUp} label={t('stats.communityVotes')} value={s.totalVotes} tone="teal" />
        <StatCard icon={Vote} label={t('stats.activePolls')} value={s.activePolls} tone="sky" />
        <StatCard icon={CheckCircle2} label={t('stats.resolved')} value={s.resolved} tone="green" />
      </section>

      <section className="grid-2-1">
        <div className="card">
          <div className="card-head">
            <h2><TrendingUp size={20} aria-hidden="true" /> {t('home.trending')}</h2>
            <button className="link-btn" onClick={() => navigate('explore')}>{t('common.viewAll')} <ArrowRight size={14} aria-hidden="true" /></button>
          </div>
          <div className="cards-grid two">
            {s.trending.map((p) => <ProposalCard key={p.id} proposal={p} />)}
          </div>
        </div>
        <div className="card">
          <div className="card-head">
            <h2><BarChart3 size={20} aria-hidden="true" /> {t('home.priorities')}</h2>
          </div>
          <p className="muted small">{t('home.prioritiesNote')}</p>
          <ul className="priority-list">
            {s.priorities.map((c, i) => {
              const Icon = CATEGORY_ICONS[c.name];
              return (
                <li key={c.name}>
                  <span className="rank">{i + 1}</span>
                  <div className="pl-body">
                    <div className="pl-row"><span><Icon size={15} aria-hidden="true" /> {tCat(c.name)}</span><strong>{nf.format(c.support)}</strong></div>
                    <div className="pl-bar"><div style={{ width: `${(c.support / maxSupport) * 100}%` }} /></div>
                    <small className="muted">{t('common.proposalsCount', { n: c.count })}</small>
                  </div>
                </li>
              );
            })}
          </ul>
          <button className="btn btn-ghost btn-block" onClick={() => navigate('map')}><MapIcon size={16} aria-hidden="true" /> {t('home.openMap')}</button>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h2><Clock size={20} aria-hidden="true" /> {t('home.recent')}</h2>
          <button className="link-btn" onClick={() => navigate('explore')}>{t('nav.explore')} <ArrowRight size={14} aria-hidden="true" /></button>
        </div>
        <div className="cards-grid">
          {recent.map((p) => <ProposalCard key={p.id} proposal={p} />)}
        </div>
      </section>

      <section className="card">
        <h2 className="section-title">{t('home.howTitle')}</h2>
        <div className="steps">
          {[
            [PenSquare, 'home.step1'],
            [Sparkles, 'home.step2'],
            [ThumbsUp, 'home.step3'],
            [Landmark, 'home.step4'],
            [CheckCircle2, 'home.step5'],
          ].map(([Icon, k], i) => (
            <div className="step" key={k}>
              <div className="step-num">{i + 1}</div>
              <Icon size={22} aria-hidden="true" />
              <h3>{t(`${k}.title`)}</h3>
              <p>{t(`${k}.text`)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="ai-intro card">
        <div className="ai-intro-head">
          <div>
            <h2 className="section-title"><Cpu size={20} aria-hidden="true" /> {t('home.aiTitle')}</h2>
            <p className="muted">{t('home.aiSub')}</p>
          </div>
          <AIStatusBadge showModel />
        </div>
        <div className="features">
          {[
            [PenSquare, 'home.f1', () => navigate('submit', 'ai')],
            [CopyIcon, 'home.f2', () => navigate('submit')],
            [ShieldCheck, 'home.f3', () => navigate('admin', 'moderation')],
            [Landmark, 'home.f4', () => navigate('institution')],
            [Languages, 'home.f5', () => navigate('explore')],
            [MessageSquare, 'home.f6', () => navigate('insights')],
            [FileText, 'home.f7', () => navigate('submit')],
            [Lock, 'home.f8', null],
          ].map(([Icon, k, go]) => (
            go ? (
              <button className="feature" key={k} onClick={go}>
                <Icon size={22} aria-hidden="true" />
                <h3>{t(`${k}.title`)}</h3>
                <p>{t(`${k}.text`)}</p>
              </button>
            ) : (
              <div className="feature static" key={k}>
                <Icon size={22} aria-hidden="true" />
                <h3>{t(`${k}.title`)}</h3>
                <p>{t(`${k}.text`)}</p>
              </div>
            )
          ))}
        </div>
      </section>
    </div>
  );
}
