import { useEffect, useMemo, useState } from 'react';
import { Copy, ExternalLink, ThumbsUp } from 'lucide-react';
import { useApp, navigate } from '../lib/store.jsx';
import { buildIndex, findSimilar, similarTo } from '../lib/similarity.js';
import { CategoryBadge, StatusBadge, VoteButtons } from './ui.jsx';
import { districtLabel, nf } from '../lib/format.js';
import { t } from '../lib/i18n.js';

export const STRONG_MATCH = 0.45;

function useDebounced(value, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}

export function useSimilarityIndex() {
  const { proposals } = useApp();
  return useMemo(() => buildIndex(proposals), [proposals]);
}

function MatchLabel({ score }) {
  const strong = score >= STRONG_MATCH;
  return <span className={`match ${strong ? 'strong' : ''}`}>{strong ? t('similar.veryLikely') : t('similar.possible')} · {Math.round(score * 100)}%</span>;
}

/**
 * Live "similar proposals" box for the submit form. Encourages citizens to support an
 * existing proposal instead of creating a duplicate.
 */
export function SimilarWhileTyping({ text, category, district }) {
  const index = useSimilarityIndex();
  const q = useDebounced(text);
  const matches = useMemo(() => (q.trim().length >= 15 ? findSimilar(index, { text: q, category, district }, { limit: 3, min: 0.2 }) : []), [index, q, category, district]);
  if (!matches.length) return null;
  const strong = matches[0].score >= STRONG_MATCH;
  return (
    <div className={`similar-box ${strong ? 'strong' : ''}`} role="status" aria-live="polite">
      <div className="similar-head">
        <Copy size={18} aria-hidden="true" />
        <div>
          <strong>{strong ? t('similar.titleStrong') : t('similar.title')}</strong>
          <p>{t('similar.text')}</p>
        </div>
      </div>
      <ul className="similar-list">
        {matches.map(({ proposal: p, score }) => (
          <li key={p.id}>
            <div className="sl-main">
              <a href={`#/proposal/${encodeURIComponent(p.id)}`} target="_blank" rel="noopener" className="sl-title">{p.title} <ExternalLink size={12} aria-hidden="true" /></a>
              <div className="sl-meta">
                <MatchLabel score={score} />
                <CategoryBadge category={p.category} />
                <span className="muted small">{districtLabel(p.district)}</span>
                <StatusBadge status={p.status} />
              </div>
            </div>
            <VoteButtons proposal={p} compact />
          </li>
        ))}
      </ul>
      <p className="muted small">{t('similar.how')}</p>
    </div>
  );
}

/** Similar proposals shown next to a proposal. */
export function SimilarToProposal({ proposal }) {
  const index = useSimilarityIndex();
  const matches = useMemo(() => similarTo(index, proposal, { limit: 4, min: 0.16 }), [index, proposal]);
  if (!matches.length) return null;
  return (
    <div className="card">
      <h3 className="card-title"><Copy size={18} aria-hidden="true" /> {t('similar.related')}</h3>
      <ul className="side-list">
        {matches.map(({ proposal: p, score }) => (
          <li key={p.id}>
            <button onClick={() => navigate('proposal', p.id)}>
              <strong>{p.title}</strong>
              <span className="side-meta"><MatchLabel score={score} /><span className="muted small"><ThumbsUp size={12} aria-hidden="true" /> {nf.format(p.support)}</span></span>
            </button>
          </li>
        ))}
      </ul>
      <p className="muted small">{t('similar.calc')}</p>
    </div>
  );
}
