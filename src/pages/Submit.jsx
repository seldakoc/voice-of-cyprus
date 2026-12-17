import { useEffect, useRef, useState } from 'react';
import { PenSquare, Sparkles, Wand2, RotateCcw, Check, Trash2, Tags, AlertTriangle, Send, Info, FileText, ShieldCheck, Pencil, Camera } from 'lucide-react';
import { useApp, navigate } from '../lib/store.jsx';
import { api } from '../lib/api.js';
import { CATEGORIES, DISTRICTS } from '../data/demoData.js';
import { PageHeader, AILoader, Notice, AIStatusBadge } from '../components/ui.jsx';
import { PhotoPicker } from '../components/photos.jsx';
import { SimilarWhileTyping } from '../components/similar.jsx';
import { checkContent } from '../lib/moderation.js';
import { deletePhotos } from '../lib/photos.js';
import { districtLabel } from '../lib/format.js';
import { t, tCat, errorText } from '../lib/i18n.js';

const EMPTY = { title: '', category: '', district: '', problem: '', solution: '', summary: '', author: '', anonymous: false };

const EXAMPLES = [
  'There are not enough buses between Nicosia and Kyrenia, and university students have difficulty getting to their classes.',
  'Gazimağusa\'da sahillerde çok fazla plastik çöp var ve yeterli çöp kutusu yok.',
  'Many stray dogs in Kyrenia are hungry and the shelters are full. Volunteers cannot cope alone.',
];

function validate(form) {
  const e = {};
  if (form.title.trim().length < 5) e.title = t('submit.errTitle');
  if (!form.category) e.category = t('submit.errCategory');
  if (!form.district) e.district = t('submit.errDistrict');
  if (form.problem.trim().length < 20) e.problem = t('submit.errProblem');
  if (form.solution.trim().length < 10) e.solution = t('submit.errSolution');
  if (!form.anonymous && form.author.trim().length > 40) e.author = t('submit.errName');
  return e;
}

export default function Submit({ param }) {
  const { addProposal, toast, runAI, aiBusy, ai, lang } = useApp();
  const [mode, setMode] = useState(param === 'ai' ? 'ai' : 'manual');
  const [form, setForm] = useState(EMPTY);
  const [photos, setPhotos] = useState([]);
  const [errors, setErrors] = useState({});
  const [aiFields, setAiFields] = useState(new Set());
  const [aiUsed, setAiUsed] = useState(false);
  const [description, setDescription] = useState('');
  const [aiError, setAiError] = useState(null);
  const [aiNote, setAiNote] = useState('');
  const [aiMeta, setAiMeta] = useState(null);
  const [catSuggestion, setCatSuggestion] = useState(null);
  const [lastAction, setLastAction] = useState(null);
  const [task, setTask] = useState(null); // 'generate' | 'categorize' | 'moderate'
  const [review, setReview] = useState(null); // moderation findings waiting for the citizen's choice

  // Photos are stored as soon as they are chosen; remove them again if the form is abandoned.
  const photosRef = useRef(photos);
  photosRef.current = photos;
  const submittedRef = useRef(false);
  useEffect(() => () => { if (!submittedRef.current && photosRef.current.length) deletePhotos(photosRef.current); }, []);

  const set = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
    if (aiFields.has(k)) setAiFields((s) => { const n = new Set(s); n.delete(k); return n; });
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }));
    if (review) setReview(null);
  };

  const fieldClass = (k) => `field ${errors[k] ? 'has-error' : ''} ${aiFields.has(k) ? 'ai-filled' : ''}`;

  async function generate() {
    const text = description.trim();
    if (text.length < 15) return toast(t('submit.describeMore'), 'warning');
    setAiError(null);
    setLastAction('generate');
    setTask('generate');
    try {
      const res = await runAI(() => api.generateProposal(text, lang));
      const g = res.proposal;
      setForm((f) => ({
        ...f,
        title: g.title,
        category: g.category,
        problem: g.problem,
        solution: g.solution,
        summary: g.summary,
        district: g.district || f.district,
      }));
      const filled = ['title', 'category', 'problem', 'solution', 'summary'];
      if (g.district) filled.push('district');
      setAiFields(new Set(filled));
      setAiUsed(true);
      setAiNote(g.note || '');
      setAiMeta({ ms: res.ms, model: res.model });
      setErrors({});
      toast(t('submit.draftReady'), 'info');
    } catch (err) {
      setAiError(errorText(err));
      toast(t('submit.aiFailed'), 'error');
    } finally {
      setTask(null);
    }
  }

  async function suggestCategory() {
    if (form.title.trim().length < 3 || form.problem.trim().length < 10) {
      return toast(t('submit.needTitleProblem'), 'warning');
    }
    setAiError(null);
    setLastAction('categorize');
    setTask('categorize');
    try {
      const res = await runAI(() => api.categorize(form.title, `${form.problem} ${form.solution}`.trim(), lang));
      setCatSuggestion(res);
    } catch (err) {
      setAiError(errorText(err));
      toast(t('submit.catFailed'), 'error');
    } finally {
      setTask(null);
    }
  }

  const applyCategory = () => {
    setForm((f) => ({ ...f, category: catSuggestion.category }));
    setAiFields((s) => new Set(s).add('category'));
    setAiUsed(true);
    setCatSuggestion(null);
    toast(t('submit.catSet', { category: tCat(catSuggestion.category) }));
  };

  const discardAI = () => {
    setForm((f) => ({ ...EMPTY, author: f.author, anonymous: f.anonymous, district: aiFields.has('district') ? '' : f.district }));
    setAiFields(new Set());
    setAiUsed(false);
    setAiNote('');
    setAiMeta(null);
    toast(t('submit.discarded'), 'info');
  };

  const acceptAI = () => {
    setAiFields(new Set());
    toast(t('submit.accepted'), 'success');
  };

  function publish(moderation) {
    const summary = form.summary.trim() || form.problem.trim().split(/(?<=[.!?])\s/)[0].slice(0, 200);
    submittedRef.current = true;
    const id = addProposal({
      ...form,
      title: form.title.trim(),
      problem: form.problem.trim(),
      solution: form.solution.trim(),
      summary,
      author: form.anonymous ? '' : form.author.trim(),
      anonymous: form.anonymous || !form.author.trim(),
      aiAssisted: aiUsed,
      photos,
      lang,
    }, moderation);
    toast(moderation.state === 'pending' ? t('submit.sentForReview') : t('submit.published'), moderation.state === 'pending' ? 'info' : 'success');
    setForm(EMPTY);
    setPhotos([]);
    setAiFields(new Set());
    setReview(null);
    navigate('proposal', id);
  }

  /** Moderation runs before publishing: instant rules first, then the local AI if it is available. */
  async function submit(e) {
    e.preventDefault();
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast(t('submit.completeFields'), 'warning');
      document.querySelector('.has-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const rules = checkContent(form.title, form.problem, form.solution, form.summary, form.anonymous ? '' : form.author);
    const issues = new Set(rules.issues.map((i) => i.code));
    let aiResult = null;
    if (ai.state === 'online' && !aiBusy) {
      setTask('moderate');
      try {
        aiResult = await runAI(() => api.moderate(form.title, `${form.problem}\n${form.solution}`, lang));
        aiResult.issues.forEach((i) => issues.add(i));
      } catch {
        aiResult = null; // AI check is optional: the rule check and the human queue still protect the platform
      } finally {
        setTask(null);
      }
    }
    if (!issues.size) {
      publish({ state: 'approved', issues: [], source: aiResult ? 'rules+ai' : 'rules' });
      return;
    }
    setReview({ issues: [...issues], reason: aiResult?.reason || '', source: aiResult ? (rules.ok ? 'ai' : 'rules+ai') : 'rules' });
    setTimeout(() => document.querySelector('.mod-review')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
  }

  const aiOffline = ai.state === 'offline';
  const similarText = mode === 'ai' && !form.title ? description : `${form.title} ${form.problem}`;

  return (
    <div>
      <PageHeader icon={PenSquare} title={t('nav.submit')} subtitle={t('submit.subtitle')} actions={<AIStatusBadge showModel />} />

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={mode === 'ai'} className={mode === 'ai' ? 'active' : ''} onClick={() => setMode('ai')}><Sparkles size={16} aria-hidden="true" /> {t('submit.tabAI')}</button>
        <button role="tab" aria-selected={mode === 'manual'} className={mode === 'manual' ? 'active' : ''} onClick={() => setMode('manual')}><FileText size={16} aria-hidden="true" /> {t('submit.tabManual')}</button>
      </div>

      {mode === 'ai' && (
        <div className="card ai-box">
          <div className="ai-box-head">
            <div className="ai-badge-lg" aria-hidden="true"><Wand2 size={20} /></div>
            <div>
              <h2>{t('submit.aiTitle')}</h2>
              <p className="muted">{t('submit.aiIntro')}</p>
            </div>
          </div>
          <textarea
            className="ai-input"
            rows={5}
            maxLength={2000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('submit.aiPh')}
            disabled={aiBusy}
            aria-label={t('submit.aiLabel')}
          />
          <div className="examples">
            <span className="muted small">{t('submit.tryExample')}</span>
            {EXAMPLES.map((ex) => (
              <button key={ex} className="chip" onClick={() => setDescription(ex)} disabled={aiBusy}>{ex.length > 58 ? ex.slice(0, 58) + '…' : ex}</button>
            ))}
          </div>
          <div className="ai-actions">
            <small className="muted">{description.length}/2000</small>
            <button className="btn btn-teal" onClick={generate} disabled={aiBusy || description.trim().length < 15}>
              <Sparkles size={16} aria-hidden="true" /> {task === 'generate' ? t('submit.generating') : t('submit.generate')}
            </button>
          </div>
          {aiOffline && !aiBusy && (
            <Notice type="warning" icon={AlertTriangle}>
              <strong>{t('ai.offlineTitle')}</strong> {ai.code ? t(`err.${ai.code}`) : ''} {t('submit.offlineManual')}
            </Notice>
          )}
          {task === 'generate' && <AILoader title={t('submit.drafting')} />}
        </div>
      )}

      <SimilarWhileTyping text={similarText} category={form.category} district={form.district} />

      {aiError && (
        <div className="notice notice-error" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>{t('submit.aiErrorTitle')}</strong> {aiError}
            <div className="notice-actions">
              <button className="btn btn-sm btn-primary" disabled={aiBusy} onClick={() => (lastAction === 'categorize' ? suggestCategory() : generate())}><RotateCcw size={14} aria-hidden="true" /> {t('common.retry')}</button>
              <button className="btn btn-sm btn-ghost" onClick={() => { setAiError(null); setMode('manual'); }}>{t('submit.continueManual')}</button>
            </div>
          </div>
        </div>
      )}

      {aiFields.size > 0 && (
        <div className="ai-review">
          <div>
            <strong><Sparkles size={16} aria-hidden="true" /> {t('submit.aiDraft')}</strong>
            <p>{t('submit.aiDraftText')}{aiMeta ? ` (${aiMeta.model}, ${(aiMeta.ms / 1000).toFixed(1)} s)` : ''}</p>
            {aiNote && <p className="ai-note"><Info size={14} aria-hidden="true" /> {t('submit.aiNote')}: {aiNote}</p>}
          </div>
          <div className="ai-review-actions">
            <button className="btn btn-sm btn-teal" onClick={acceptAI}><Check size={14} aria-hidden="true" /> {t('submit.accept')}</button>
            <button className="btn btn-sm btn-ghost" onClick={discardAI}><Trash2 size={14} aria-hidden="true" /> {t('submit.discard')}</button>
          </div>
        </div>
      )}

      <form className="card proposal-form" onSubmit={submit} noValidate>
        <h2 className="card-title">{t('submit.details')}</h2>
        <div className={fieldClass('title')}>
          <label htmlFor="title">{t('field.title')} <span className="req">*</span>{aiFields.has('title') && <AiTag />}</label>
          <input id="title" value={form.title} onChange={set('title')} maxLength={140} placeholder={t('submit.titlePh')} aria-invalid={!!errors.title} />
          {errors.title && <span className="error">{errors.title}</span>}
        </div>

        <div className="form-row">
          <div className={fieldClass('category')}>
            <label htmlFor="category">{t('field.category')} <span className="req">*</span>{aiFields.has('category') && <AiTag />}</label>
            <div className="input-with-btn">
              <select id="category" value={form.category} onChange={set('category')} aria-invalid={!!errors.category}>
                <option value="">{t('submit.selectCategory')}</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{tCat(c)}</option>)}
              </select>
              <button type="button" className="btn btn-ghost btn-sm" onClick={suggestCategory} disabled={aiBusy} title={t('submit.suggestTitle')}>
                <Tags size={14} aria-hidden="true" /> {task === 'categorize' ? t('submit.analysing') : t('submit.suggest')}
              </button>
            </div>
            {errors.category && <span className="error">{errors.category}</span>}
            {task === 'categorize' && <span className="hint"><span className="mini-spinner" /> {t('submit.choosingCat')}</span>}
            {catSuggestion && (
              <div className="cat-suggestion">
                <span><Sparkles size={14} aria-hidden="true" /> {t('submit.aiSuggests', { category: tCat(catSuggestion.category), confidence: t(`conf.${catSuggestion.confidence}`) })} {catSuggestion.reason}</span>
                <div>
                  <button type="button" className="btn btn-sm btn-teal" onClick={applyCategory}>{t('submit.useIt')}</button>
                  <button type="button" className="btn btn-sm btn-ghost" onClick={() => setCatSuggestion(null)}>{t('submit.ignore')}</button>
                </div>
              </div>
            )}
          </div>
          <div className={fieldClass('district')}>
            <label htmlFor="district">{t('field.district')} <span className="req">*</span>{aiFields.has('district') && <AiTag />}</label>
            <select id="district" value={form.district} onChange={set('district')} aria-invalid={!!errors.district}>
              <option value="">{t('submit.selectDistrict')}</option>
              {DISTRICTS.map((d) => <option key={d.id} value={d.id}>{districtLabel(d.id)}</option>)}
            </select>
            {errors.district && <span className="error">{errors.district}</span>}
          </div>
        </div>

        <div className={fieldClass('problem')}>
          <label htmlFor="problem">{t('field.problem')} <span className="req">*</span>{aiFields.has('problem') && <AiTag />}</label>
          <textarea id="problem" rows={4} value={form.problem} onChange={set('problem')} maxLength={1500} placeholder={t('submit.problemPh')} aria-invalid={!!errors.problem} />
          {errors.problem && <span className="error">{errors.problem}</span>}
        </div>

        <div className={fieldClass('solution')}>
          <label htmlFor="solution">{t('field.solution')} <span className="req">*</span>{aiFields.has('solution') && <AiTag />}</label>
          <textarea id="solution" rows={4} value={form.solution} onChange={set('solution')} maxLength={1500} placeholder={t('submit.solutionPh')} aria-invalid={!!errors.solution} />
          {errors.solution && <span className="error">{errors.solution}</span>}
        </div>

        <div className={fieldClass('summary')}>
          <label htmlFor="summary">{t('field.summary')} <span className="muted">({t('common.optional')})</span>{aiFields.has('summary') && <AiTag />}</label>
          <input id="summary" value={form.summary} onChange={set('summary')} maxLength={300} placeholder={t('submit.summaryPh')} />
        </div>

        <div className="field">
          <span className="label"><Camera size={15} aria-hidden="true" /> {t('photos.label')} <span className="muted">({t('common.optional')})</span></span>
          <PhotoPicker value={photos} onChange={setPhotos} onError={(m) => toast(m, 'warning')} />
          <small className="muted">{t('photos.privacy')}</small>
        </div>

        <div className="form-row">
          <div className={fieldClass('author')}>
            <label htmlFor="author">{t('field.name')} <span className="muted">({t('common.optional')})</span></label>
            <input id="author" value={form.author} onChange={set('author')} maxLength={40} disabled={form.anonymous} placeholder={t('submit.namePh')} />
            {errors.author && <span className="error">{errors.author}</span>}
          </div>
          <label className="checkbox">
            <input type="checkbox" checked={form.anonymous} onChange={set('anonymous')} />
            <span>{t('submit.anonymous')}</span>
          </label>
        </div>

        {task === 'moderate' && <AILoader title={t('mod.checking')} text={t('mod.checkingText')} />}

        {review && (
          <div className="mod-review" role="alert">
            <div className="mod-review-head">
              <ShieldCheck size={22} aria-hidden="true" />
              <div>
                <strong>{t('mod.reviewTitle')}</strong>
                <p>{t('mod.reviewText')}</p>
              </div>
            </div>
            <ul className="issue-list">
              {review.issues.map((code) => <li key={code}><AlertTriangle size={14} aria-hidden="true" /><span><strong>{t(`issue.${code}`)}</strong> — {t(`issue.${code}.help`)}</span></li>)}
            </ul>
            {review.reason && <p className="ai-note"><Sparkles size={14} aria-hidden="true" /> {t('mod.aiSays')}: {review.reason}</p>}
            <div className="notice-actions">
              <button type="button" className="btn btn-primary" onClick={() => { setReview(null); document.getElementById('problem')?.focus(); }}><Pencil size={15} aria-hidden="true" /> {t('mod.edit')}</button>
              <button type="button" className="btn btn-ghost" onClick={() => publish({ state: 'pending', issues: review.issues, source: review.source, reason: review.reason })}><Send size={15} aria-hidden="true" /> {t('mod.sendAnyway')}</button>
            </div>
          </div>
        )}

        <div className="form-foot">
          <small className="muted">{t('submit.footNote')}</small>
          <button type="submit" className="btn btn-primary btn-lg" disabled={aiBusy}><Send size={18} aria-hidden="true" /> {task === 'moderate' ? t('mod.checkingShort') : t('submit.submit')}</button>
        </div>
      </form>
    </div>
  );
}

function AiTag() {
  return <span className="ai-field-tag"><Sparkles size={11} aria-hidden="true" /> AI</span>;
}
