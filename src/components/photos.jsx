import { useEffect, useRef, useState } from 'react';
import { Camera, X, ChevronLeft, ChevronRight, ImageOff, Images, Loader2 } from 'lucide-react';
import { photoURL, compressImage, savePhoto, deletePhotos, MAX_PHOTOS } from '../lib/photos.js';
import { t } from '../lib/i18n.js';

function usePhotoURL(id) {
  const [state, setState] = useState({ url: undefined });
  useEffect(() => {
    let alive = true;
    if (!id) { setState({ url: null }); return undefined; }
    photoURL(id).then((url) => alive && setState({ url }));
    return () => { alive = false; };
  }, [id]);
  return state.url; // undefined = loading, null = missing
}

/** Small cover image on proposal cards. */
export function PhotoThumb({ id, count }) {
  const url = usePhotoURL(id);
  if (url === null) return null;
  return (
    <div className="pc-photo">
      {url ? <img src={url} alt="" loading="lazy" /> : <div className="pc-photo-loading" />}
      {count > 1 && <span className="pc-photo-count"><Images size={12} aria-hidden="true" /> {count}</span>}
    </div>
  );
}

function GalleryImage({ id, onOpen, index }) {
  const url = usePhotoURL(id);
  if (url === null) return <div className="gallery-missing"><ImageOff size={18} aria-hidden="true" /><span>{t('photos.missing')}</span></div>;
  return (
    <button type="button" className="gallery-item" onClick={() => url && onOpen(index)} aria-label={t('photos.open', { n: index + 1 })}>
      {url ? <img src={url} alt={t('photos.alt', { n: index + 1 })} loading="lazy" /> : <span className="pc-photo-loading" />}
    </button>
  );
}

/** Photos on the proposal page, with a simple keyboard-accessible lightbox. */
export function PhotoGallery({ ids }) {
  const [open, setOpen] = useState(null);
  if (!ids?.length) return null;
  return (
    <>
      <div className={`gallery n${Math.min(ids.length, 3)}`}>
        {ids.map((id, i) => <GalleryImage key={id} id={id} index={i} onOpen={setOpen} />)}
      </div>
      {open !== null && <Lightbox ids={ids} index={open} onChange={setOpen} onClose={() => setOpen(null)} />}
    </>
  );
}

function Lightbox({ ids, index, onChange, onClose }) {
  const url = usePhotoURL(ids[index]);
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onChange((index + 1) % ids.length);
      if (e.key === 'ArrowLeft') onChange((index - 1 + ids.length) % ids.length);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [index, ids.length, onChange, onClose]);
  return (
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={t('photos.viewer')} onClick={onClose}>
      <button ref={ref} className="lb-close" onClick={onClose} aria-label={t('common.close')}><X size={22} /></button>
      {ids.length > 1 && <button className="lb-nav prev" onClick={(e) => { e.stopPropagation(); onChange((index - 1 + ids.length) % ids.length); }} aria-label={t('photos.prev')}><ChevronLeft size={28} /></button>}
      {url && <img src={url} alt={t('photos.alt', { n: index + 1 })} onClick={(e) => e.stopPropagation()} />}
      {ids.length > 1 && <button className="lb-nav next" onClick={(e) => { e.stopPropagation(); onChange((index + 1) % ids.length); }} aria-label={t('photos.next')}><ChevronRight size={28} /></button>}
      <span className="lb-count">{index + 1} / {ids.length}</span>
    </div>
  );
}

function PickerThumb({ id, onRemove }) {
  const url = usePhotoURL(id);
  return (
    <div className="picker-thumb">
      {url ? <img src={url} alt="" /> : <span className="pc-photo-loading" />}
      <button type="button" onClick={() => onRemove(id)} aria-label={t('photos.remove')}><X size={14} /></button>
    </div>
  );
}

/**
 * Photo selector for the submit form. Photos are compressed and stored immediately;
 * the parent keeps the list of ids and must call discardPhotos() if the form is abandoned.
 */
export function PhotoPicker({ value, onChange, onError }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);

  async function addFiles(files) {
    const room = MAX_PHOTOS - value.length;
    const list = [...files].slice(0, Math.max(0, room));
    if (files.length > room) onError(t('photos.tooMany', { n: MAX_PHOTOS }));
    if (!list.length) return;
    setBusy(true);
    const added = [];
    for (const f of list) {
      try {
        const { blob, width, height } = await compressImage(f);
        added.push(await savePhoto(blob, { width, height }));
      } catch (err) {
        onError(err.message === 'NOT_IMAGE' ? t('photos.notImage') : err.message === 'TOO_LARGE' ? t('photos.tooLarge') : t('photos.failed'));
      }
    }
    setBusy(false);
    if (added.length) onChange([...value, ...added]);
  }

  const remove = (id) => {
    deletePhotos([id]);
    onChange(value.filter((x) => x !== id));
  };

  return (
    <div className="photo-picker">
      <div
        className={`dropzone ${drag ? 'drag' : ''} ${value.length >= MAX_PHOTOS ? 'full' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
      >
        <Camera size={22} aria-hidden="true" />
        <div>
          <strong>{t('photos.add')}</strong>
          <span className="muted small">{t('photos.hint', { n: MAX_PHOTOS })}</span>
        </div>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => inputRef.current?.click()} disabled={busy || value.length >= MAX_PHOTOS}>
          {busy ? <Loader2 size={14} className="spin" aria-hidden="true" /> : <Camera size={14} aria-hidden="true" />} {busy ? t('photos.processing') : t('photos.choose')}
        </button>
        <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }} />
      </div>
      {value.length > 0 && (
        <div className="picker-thumbs">{value.map((id) => <PickerThumb key={id} id={id} onRemove={remove} />)}</div>
      )}
    </div>
  );
}
