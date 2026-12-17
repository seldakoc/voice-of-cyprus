// Thin client for the Express backend. All AI calls go through here.
export class ApiError extends Error {
  constructor(message, code) {
    super(message);
    this.code = code;
  }
}

async function request(path, { method = 'GET', body, timeoutMs = 200000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw new ApiError('The request timed out. The local model may be busy - please retry.', 'TIMEOUT');
    throw new ApiError('Cannot reach the Voice of Cyprus backend. Make sure the app was started with "npm run dev" or start.bat.', 'BACKEND_OFFLINE');
  } finally {
    clearTimeout(timer);
  }
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON */ }
  if (!res.ok || !data || data.ok === false) {
    throw new ApiError(data?.error || `Request failed (HTTP ${res.status}).`, data?.code || 'HTTP_' + res.status);
  }
  return data;
}

export const api = {
  health: () => request('/api/health', { timeoutMs: 4000 }),
  aiStatus: () => request('/api/ai/status', { timeoutMs: 8000 }),
  generateProposal: (text, lang) => request('/api/ai/generate-proposal', { method: 'POST', body: { text, lang } }),
  categorize: (title, description, lang) => request('/api/ai/categorize', { method: 'POST', body: { title, description, lang } }),
  communityInsights: (proposals, lang) => request('/api/ai/community-insights', { method: 'POST', body: { proposals, lang } }),
  moderate: (title, text, lang) => request('/api/ai/moderate', { method: 'POST', body: { title, text, lang }, timeoutMs: 90000 }),
  draftResponse: (payload, lang) => request('/api/ai/draft-response', { method: 'POST', body: { ...payload, lang } }),
  translate: (fields, lang) => request('/api/ai/translate', { method: 'POST', body: { ...fields, lang } }),
};
