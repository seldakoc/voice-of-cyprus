import { useMemo, useState } from 'react';
import { Map as MapIcon, MapPin, ArrowRight, ThumbsUp, FileText, CheckCircle2, CircleDot, X } from 'lucide-react';
import { useApp, navigate } from '../lib/store.jsx';
import { CATEGORIES } from '../data/demoData.js';
import { districtStats } from '../lib/stats.js';
import { PageHeader, StatusBadge, CategoryBadge, Notice, CATEGORY_ICONS } from '../components/ui.jsx';
import { districtLabel, nf } from '../lib/format.js';
import { t, tCat } from '../lib/i18n.js';
import { CHART_COLORS } from './chartTheme.js';

// A simplified outline of Cyprus drawn from approximate coordinates (longitude, latitude).
// It works fully offline: no map tiles or external services are needed.
const OUTLINE = [
  [32.27, 35.07], [32.40, 35.04], [32.55, 35.17], [32.70, 35.18], [32.85, 35.18], [32.92, 35.27], [32.93, 35.40],
  [33.05, 35.36], [33.20, 35.35], [33.32, 35.34], [33.55, 35.36], [33.75, 35.40], [33.95, 35.45], [34.10, 35.49],
  [34.30, 35.57], [34.45, 35.63], [34.59, 35.70], [34.50, 35.62], [34.30, 35.48], [34.10, 35.38], [33.95, 35.28],
  [33.93, 35.15], [33.98, 35.05], [34.08, 34.98], [33.95, 34.95], [33.70, 34.95], [33.62, 34.85], [33.40, 34.73],
  [33.20, 34.70], [33.05, 34.65], [32.95, 34.57], [32.85, 34.66], [32.60, 34.70], [32.42, 34.75], [32.32, 34.90],
];
// Marker positions are nudged slightly apart so the bubbles do not overlap (schematic map).
const COORDS = {
  Nicosia: [33.38, 35.14],
  Kyrenia: [33.30, 35.36],
  Famagusta: [33.94, 35.11],
  Morphou: [33.02, 35.22],
  Iskele: [33.92, 35.33],
  Lefke: [32.80, 35.08],
};
const LABEL_POS = { Kyrenia: 'top', Iskele: 'top', Morphou: 'left', Nicosia: 'bottom', Famagusta: 'bottom', Lefke: 'bottom' };
const LON0 = 32.15;
const LAT0 = 35.78;
const K = 330;
const project = ([lon, lat]) => [(lon - LON0) * K * Math.cos((35.2 * Math.PI) / 180), (LAT0 - lat) * K];
const OUTLINE_PATH = 'M' + OUTLINE.map((pt) => project(pt).map((v) => v.toFixed(1)).join(',')).join('L') + 'Z';

const METRICS = ['count', 'support', 'open', 'resolved'];

export default function MapPage() {
  const { proposals } = useApp();
  const [category, setCategory] = useState('');
  const [metric, setMetric] = useState('count');
  const [selected, setSelected] = useState(null);

  const filtered = useMemo(() => (category ? proposals.filter((p) => p.category === category) : proposals), [proposals, category]);
  const stats = useMemo(() => districtStats(filtered), [filtered]);
  const max = Math.max(1, ...stats.map((d) => d[metric]));
  const sel = stats.find((d) => d.id === selected);
  const catColor = (c) => CHART_COLORS[CATEGORIES.indexOf(c) % CHART_COLORS.length];
  const metricLabel = (m) => t(`map.metric.${m}`);

  const exploreParam = (id) => new URLSearchParams({ district: id, ...(category ? { category } : {}) }).toString();

  return (
    <div>
      <PageHeader icon={MapIcon} title={t('nav.map')} subtitle={t('map.subtitle')} />

      <div className="card map-controls">
        <div className="field">
          <label htmlFor="map-cat">{t('field.category')}</label>
          <select id="map-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">{t('filter.allCategories')}</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{tCat(c)}</option>)}
          </select>
        </div>
        <div className="field">
          <span className="label" id="map-metric">{t('map.sizeBy')}</span>
          <div className="seg" role="radiogroup" aria-labelledby="map-metric">
            {METRICS.map((m) => <button key={m} role="radio" aria-checked={metric === m} className={metric === m ? 'active' : ''} onClick={() => setMetric(m)}>{metricLabel(m)}</button>)}
          </div>
        </div>
      </div>

      <div className="map-layout">
        <div className="card map-card">
          <svg viewBox="0 0 700 420" className="island-map" role="img" aria-label={t('map.aria')}>
            <defs>
              <radialGradient id="bubble" cx="35%" cy="35%" r="70%">
                <stop offset="0%" stopColor="var(--teal)" stopOpacity="0.95" />
                <stop offset="100%" stopColor="var(--teal-strong)" stopOpacity="0.85" />
              </radialGradient>
            </defs>
            <path d={OUTLINE_PATH} className="island" />
            {stats.map((d) => {
              const [x, y] = project(COORDS[d.id]);
              const r = 9 + Math.sqrt(d[metric] / max) * 24;
              const pos = LABEL_POS[d.id];
              const label = pos === 'top' ? { x, y: y - r - 9, anchor: 'middle' } : pos === 'left' ? { x: x - r - 8, y: y + 4, anchor: 'end' } : { x, y: y + r + 18, anchor: 'middle' };
              const isSel = selected === d.id;
              return (
                <g
                  key={d.id}
                  className={`district-marker ${isSel ? 'selected' : ''} ${d[metric] === 0 ? 'empty' : ''}`}
                  tabIndex={0}
                  role="button"
                  aria-pressed={isSel}
                  aria-label={`${districtLabel(d.id)}: ${metricLabel(metric)} ${nf.format(d[metric])}`}
                  onClick={() => setSelected(isSel ? null : d.id)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(isSel ? null : d.id); } }}
                >
                  <circle cx={x} cy={y} r={r + 6} className="halo" />
                  <circle cx={x} cy={y} r={r} fill="url(#bubble)" className="bubble" />
                  {d.topCategory && <circle cx={x + r * 0.72} cy={y - r * 0.72} r={6} fill={catColor(d.topCategory)} stroke="var(--surface)" strokeWidth="2" />}
                  <text x={x} y={y + 5} textAnchor="middle" className="bubble-num">{nf.format(d[metric])}</text>
                  <text x={label.x} y={label.y} textAnchor={label.anchor} className="bubble-label">{districtLabel(d.id).split(' (')[0]}</text>
                </g>
              );
            })}
          </svg>
          <div className="map-legend">
            <span><CircleDot size={14} aria-hidden="true" /> {t('map.legendSize', { metric: metricLabel(metric).toLowerCase() })}</span>
            <span><span className="legend-dot" /> {t('map.legendDot')}</span>
          </div>
        </div>

        <aside className="card map-side" aria-live="polite">
          {!sel ? (
            <>
              <h3 className="card-title"><MapPin size={18} aria-hidden="true" /> {t('map.districts')}</h3>
              <p className="muted small">{t('map.pick')}</p>
              <ul className="district-table">
                {[...stats].sort((a, b) => b[metric] - a[metric]).map((d) => (
                  <li key={d.id}>
                    <button onClick={() => setSelected(d.id)}>
                      <span className="dt-name">{districtLabel(d.id)}</span>
                      <span className="dt-bar"><span style={{ width: `${(d[metric] / max) * 100}%` }} /></span>
                      <strong>{nf.format(d[metric])}</strong>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              <div className="card-head">
                <h3><MapPin size={18} aria-hidden="true" /> {districtLabel(sel.id)}</h3>
                <button className="icon-btn sm" onClick={() => setSelected(null)} aria-label={t('common.close')}><X size={16} /></button>
              </div>
              <div className="mini-stats">
                <div><FileText size={15} aria-hidden="true" /><strong>{sel.count}</strong><span>{t('map.metric.count')}</span></div>
                <div><ThumbsUp size={15} aria-hidden="true" /><strong>{nf.format(sel.support)}</strong><span>{t('map.metric.support')}</span></div>
                <div><CircleDot size={15} aria-hidden="true" /><strong>{sel.open}</strong><span>{t('map.metric.open')}</span></div>
                <div><CheckCircle2 size={15} aria-hidden="true" /><strong>{sel.resolved}</strong><span>{t('map.metric.resolved')}</span></div>
              </div>
              {sel.categories.length > 0 && (
                <>
                  <h4 className="side-h">{t('map.topics')}</h4>
                  <ul className="cat-bars">
                    {sel.categories.slice(0, 5).map((c) => {
                      const Icon = CATEGORY_ICONS[c.name];
                      return (
                        <li key={c.name}>
                          <span><Icon size={13} aria-hidden="true" /> {tCat(c.name)}</span>
                          <span className="dt-bar"><span style={{ width: `${(c.count / sel.categories[0].count) * 100}%`, background: catColor(c.name) }} /></span>
                          <strong>{c.count}</strong>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
              <h4 className="side-h">{t('map.mostSupported')}</h4>
              {sel.proposals.length ? (
                <ul className="side-list">
                  {sel.proposals.slice(0, 5).map((p) => (
                    <li key={p.id}>
                      <button onClick={() => navigate('proposal', p.id)}>
                        <strong>{p.title}</strong>
                        <span className="side-meta"><CategoryBadge category={p.category} /><StatusBadge status={p.status} /><span className="muted small"><ThumbsUp size={12} aria-hidden="true" /> {nf.format(p.support)}</span></span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : <p className="muted">{t('map.none')}</p>}
              <button className="btn btn-primary btn-block" onClick={() => navigate('explore', exploreParam(sel.id))}>{t('map.seeAll')} <ArrowRight size={16} aria-hidden="true" /></button>
            </>
          )}
        </aside>
      </div>
      <Notice type="info">{t('map.notice')}</Notice>
    </div>
  );
}
