// Photo attachments for proposals.
// Photos are resized and compressed in the browser, then stored in IndexedDB
// (LocalStorage is limited to ~5 MB, which is too small for images).
// A proposal only stores the photo ids.
import { uid } from './storage.js';

const DB_NAME = 'voc-photos';
const STORE = 'photos';
export const MAX_PHOTOS = 3;
export const MAX_INPUT_BYTES = 15 * 1024 * 1024;
const MAX_EDGE = 1280;
const QUALITY = 0.8;

let dbPromise = null;
function db() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB is not available in this browser.'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

function tx(mode, fn) {
  return db().then((d) => new Promise((resolve, reject) => {
    const t = d.transaction(STORE, mode);
    const store = t.objectStore(STORE);
    const out = fn(store);
    t.oncomplete = () => resolve(out && typeof out === 'object' && 'result' in out ? out.result : undefined);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error || new Error('Storage transaction aborted.'));
  }));
}

/** Resize and re-encode an image file as JPEG. Also strips EXIF metadata such as GPS location. */
export async function compressImage(file) {
  if (!file.type.startsWith('image/')) throw new Error('NOT_IMAGE');
  if (file.size > MAX_INPUT_BYTES) throw new Error('TOO_LARGE');
  const bitmap = await loadBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', QUALITY));
  if (!blob) throw new Error('ENCODE_FAILED');
  return { blob, width: w, height: h };
}

async function loadBitmap(file) {
  if (typeof createImageBitmap === 'function') {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* fall back */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function savePhoto(blob, meta = {}) {
  const id = uid('photo');
  await tx('readwrite', (s) => s.put({ blob, ...meta, createdAt: new Date().toISOString() }, id));
  return id;
}

const urlCache = new Map();
/** Object URL for a stored photo (cached for the session). Resolves to null if the photo is missing. */
export async function photoURL(id) {
  if (urlCache.has(id)) return urlCache.get(id);
  try {
    const rec = await tx('readonly', (s) => s.get(id));
    const url = rec?.blob ? URL.createObjectURL(rec.blob) : null;
    urlCache.set(id, url);
    return url;
  } catch {
    return null;
  }
}

export async function deletePhotos(ids = []) {
  if (!ids.length) return;
  for (const id of ids) {
    const url = urlCache.get(id);
    if (url) URL.revokeObjectURL(url);
    urlCache.delete(id);
  }
  try { await tx('readwrite', (s) => { ids.forEach((id) => s.delete(id)); }); } catch { /* ignore */ }
}

export async function clearPhotos() {
  for (const url of urlCache.values()) if (url) URL.revokeObjectURL(url);
  urlCache.clear();
  try { await tx('readwrite', (s) => s.clear()); } catch { /* ignore */ }
}
