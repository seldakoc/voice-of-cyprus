import { useEffect, useRef, useState } from 'react';
import { MessageSquareHeart, PenSquare, Map as MapIcon, Bell, Languages, ArrowRight, ArrowLeft, X } from 'lucide-react';
import { navigate } from '../lib/store.jsx';
import { t } from '../lib/i18n.js';

// Short first-visit tour: what the platform is and where the main actions live.
const STEPS = [
  { id: 'welcome', icon: MessageSquareHeart },
  { id: 'submit', icon: PenSquare, go: 'submit' },
  { id: 'explore', icon: MapIcon, go: 'map' },
  { id: 'follow', icon: Bell, go: 'activity' },
  { id: 'settings', icon: Languages },
];

export function Tour({ onClose }) {
  const [i, setI] = useState(0);
  const nextRef = useRef(null);
  const step = STEPS[i];
  const last = i === STEPS.length - 1;
  const Icon = step.icon;

  useEffect(() => { nextRef.current?.focus(); }, [i]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && !last) setI((n) => n + 1);
      if (e.key === 'ArrowLeft' && i > 0) setI((n) => n - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [i, last, onClose]);

  const go = () => { navigate(step.go); onClose(); };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal tour" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn sm tour-close" onClick={onClose} aria-label={t('tour.skip')}><X size={16} /></button>
        <div className="tour-icon" aria-hidden="true"><Icon size={30} /></div>
        <p className="tour-count">{t('tour.step', { n: i + 1, total: STEPS.length })}</p>
        <h3 id="tour-title">{t(`tour.${step.id}.title`)}</h3>
        <p id="tour-text">{t(`tour.${step.id}.text`)}</p>
        {step.go && <button className="link-btn tour-go" onClick={go}>{t(`tour.${step.id}.go`)} <ArrowRight size={14} aria-hidden="true" /></button>}
        <div className="tour-dots" aria-hidden="true">
          {STEPS.map((s, n) => <span key={s.id} className={n === i ? 'on' : ''} />)}
        </div>
        <div className="modal-actions tour-actions">
          {i > 0
            ? <button className="btn btn-ghost" onClick={() => setI(i - 1)}><ArrowLeft size={16} aria-hidden="true" /> {t('tour.back')}</button>
            : <button className="btn btn-ghost" onClick={onClose}>{t('tour.skip')}</button>}
          <button ref={nextRef} className="btn btn-primary" onClick={() => (last ? onClose() : setI(i + 1))}>
            {last ? t('tour.done') : <>{t('tour.next')} <ArrowRight size={16} aria-hidden="true" /></>}
          </button>
        </div>
      </div>
    </div>
  );
}
