import { useMemo, useState } from 'react';
import { Search, Download, SlidersHorizontal, X, PenSquare, Map as MapIcon } from 'lucide-react';
import { useApp, navigate } from '../lib/store.jsx';
import { CATEGORIES, DISTRICTS, STATUSES } from '../data/demoData.js';
import { ProposalCard, PageHeader, EmptyState, Notice } from '../components/ui.jsx';
import { toCSV, downloadFile, districtLabel, authorName } from '../lib/format.js';
import { t, tCat, tStatus } from '../lib/i18n.js';

export function filterProposals(proposals, { q, category, district, status, sort }) {
  const query = q.trim().toLocaleLowerCase();
  let list = proposals.filter((p) =>
    (!category || p.category === category) &&
    (!district || p.district === district) &&
    (!status || p.status === status) &&
    (!query || `${p.title} ${p.problem} ${p.solution} ${p.summary} ${p.author}`.toLocaleLowerCase().includes(query)));
  const sorters = {
    recent: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    supported: (a, b) => b.support - a.support,
    discussed: (a, b) => b.comments.length - a.comments.length,
  };
  return [...list].sort(sorters[sort] || sorters.recent);
}

export function exportProposalsCSV(list) {
  const rows = [
    ['ID', 'Title', 'Category', 'District', 'Status', 'Author', 'Submitted', 'Support', 'Oppose', 'Comments', 'Official responses', 'Photos', 'AI-assisted', 'Demo data', 'Problem', 'Proposed solution'],
    ...list.map((p) => [p.id, p.title, p.category, p.district, p.status, p.anonymous || !p.author ? 'Anonymous' : p.author, p.createdAt, p.support, p.oppose, p.comments.length, p.responses?.length || 0, p.photos?.length || 0, p.aiAssisted ? 'yes' : 'no', p.demo ? 'yes' : 'no', p.problem, p.solution]),
  ];
  downloadFile(`voice-of-cyprus-proposals-${new Date().toISOString().slice(0, 10)}.csv`, toCSV(rows), 'text/csv');
}

const EMPTY = { q: '', category: '', district: '', status: '', sort: 'recent' };

/** Filters can come from the URL, e.g. #/explore/district=Kyrenia&category=Environment (used by the map). */
function filtersFromParam(param) {
  if (!param) return EMPTY;
  const sp = new URLSearchParams(param);
  return {
    ...EMPTY,
    q: sp.get('q') || '',
    category: CATEGORIES.includes(sp.get('category')) ? sp.get('category') : '',
    district: DISTRICTS.some((d) => d.id === sp.get('district')) ? sp.get('district') : '',
    status: STATUSES.includes(sp.get('status')) ? sp.get('status') : '',
  };
}

export default function Explore({ param }) {
  const { proposals, toast } = useApp();
  const [f, setF] = useState(() => filtersFromParam(param));
  const list = useMemo(() => filterProposals(proposals, f), [proposals, f]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const hasFilters = f.q || f.category || f.district || f.status;

  return (
    <div>
      <PageHeader
        icon={Search}
        title={t('nav.explore')}
        subtitle={t('explore.subtitle')}
        actions={<>
          <button className="btn btn-ghost" onClick={() => navigate('map')}><MapIcon size={16} aria-hidden="true" /> {t('explore.mapView')}</button>
          <button className="btn btn-ghost" onClick={() => { exportProposalsCSV(list); toast(t('common.csvExported')); }}><Download size={16} aria-hidden="true" /> {t('common.exportCSV')}</button>
          <button className="btn btn-primary" onClick={() => navigate('submit')}><PenSquare size={16} aria-hidden="true" /> {t('explore.new')}</button>
        </>}
      />

      <div className="filters card" role="search">
        <div className="search-box">
          <Search size={18} aria-hidden="true" />
          <input value={f.q} onChange={set('q')} placeholder={t('explore.searchPh')} aria-label={t('explore.searchPh')} />
          {f.q && <button className="icon-btn sm" onClick={() => setF({ ...f, q: '' })} aria-label={t('explore.clearSearch')}><X size={15} /></button>}
        </div>
        <div className="filter-row">
          <SlidersHorizontal size={16} className="muted" aria-hidden="true" />
          <select value={f.category} onChange={set('category')} aria-label={t('field.category')}>
            <option value="">{t('filter.allCategories')}</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{tCat(c)}</option>)}
          </select>
          <select value={f.district} onChange={set('district')} aria-label={t('field.district')}>
            <option value="">{t('filter.allDistricts')}</option>
            {DISTRICTS.map((d) => <option key={d.id} value={d.id}>{districtLabel(d.id)}</option>)}
          </select>
          <select value={f.status} onChange={set('status')} aria-label={t('field.status')}>
            <option value="">{t('filter.allStatuses')}</option>
            {STATUSES.map((s) => <option key={s} value={s}>{tStatus(s)}</option>)}
          </select>
          <select value={f.sort} onChange={set('sort')} aria-label={t('filter.sortBy')}>
            <option value="recent">{t('filter.recent')}</option>
            <option value="supported">{t('filter.supported')}</option>
            <option value="discussed">{t('filter.discussed')}</option>
          </select>
          {hasFilters && <button className="link-btn" onClick={() => setF({ ...EMPTY, sort: f.sort })}>{t('filter.reset')}</button>}
        </div>
      </div>

      <p className="result-count" aria-live="polite">{t('explore.found', { n: list.length })}</p>

      {list.length ? (
        <div className="cards-grid">{list.map((p) => <ProposalCard key={p.id} proposal={p} />)}</div>
      ) : (
        <EmptyState
          icon={Search}
          title={t('explore.noneTitle')}
          text={t('explore.noneText')}
          action={<button className="btn btn-primary" onClick={() => navigate('submit')}><PenSquare size={16} aria-hidden="true" /> {t('nav.submit')}</button>}
        />
      )}
      <Notice type="info">{t('explore.notice')}</Notice>
    </div>
  );
}
