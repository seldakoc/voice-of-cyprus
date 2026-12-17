import { config } from './config.js';

export class AIError extends Error {
  constructor(code, message, status = 503) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** Check whether Ollama is reachable and whether the configured model is installed. */
export async function getStatus() {
  try {
    const res = await fetchWithTimeout(`${config.ollamaUrl}/api/tags`, {}, config.statusTimeoutMs);
    if (!res.ok) return { online: false, ollama: false, modelInstalled: false, model: config.model, message: `Ollama responded with HTTP ${res.status}.` };
    const data = await res.json();
    const names = (data.models || []).map((m) => m.name);
    const wanted = config.model.includes(':') ? config.model : `${config.model}:latest`;
    const modelInstalled = names.includes(wanted);
    let loaded = false;
    try {
      const ps = await fetchWithTimeout(`${config.ollamaUrl}/api/ps`, {}, config.statusTimeoutMs);
      if (ps.ok) loaded = ((await ps.json()).models || []).some((m) => m.name === wanted);
    } catch { /* optional */ }
    return {
      online: modelInstalled,
      ollama: true,
      modelInstalled,
      loaded,
      model: config.model,
      message: modelInstalled
        ? `Local model ${config.model} is ready.`
        : `Ollama is running, but the model ${config.model} is not installed. Run: ollama pull ${config.model}`,
    };
  } catch {
    return {
      online: false,
      ollama: false,
      modelInstalled: false,
      loaded: false,
      model: config.model,
      message: 'Local AI is offline: Ollama is not running at ' + config.ollamaUrl + '. Start the Ollama app and try again.',
    };
  }
}

/** Remove any <think>...</think> block and markdown fences, then extract the first JSON object. */
export function extractJson(text) {
  if (typeof text !== 'string') throw new AIError('BAD_JSON', 'The model returned an empty response.', 502);
  let t = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  t = t.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  try {
    return JSON.parse(t);
  } catch {
    const start = t.indexOf('{');
    const end = t.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(t.slice(start, end + 1));
      } catch { /* fall through */ }
    }
    throw new AIError('BAD_JSON', 'The model returned malformed JSON. Please retry.', 502);
  }
}

/**
 * Send a non-streaming chat request to Ollama and return parsed JSON.
 * `schema` is passed as Ollama's `format` (structured outputs) so the model
 * is constrained to produce JSON with the expected shape.
 */
export async function chatJSON({ system, user, schema, numCtx = config.numCtx, numPredict = 900, extraOptions = {} }) {
  const body = {
    model: config.model,
    stream: false,
    think: false, // disable Qwen3 "thinking" mode (supported by Ollama >= 0.9)
    format: schema || 'json',
    keep_alive: '30m',
    options: {
      temperature: config.temperature,
      top_p: 0.8,
      num_ctx: numCtx,
      num_predict: numPredict,
      ...extraOptions,
    },
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
  };

  let res;
  const started = Date.now();
  try {
    res = await fetchWithTimeout(
      `${config.ollamaUrl}/api/chat`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
      config.timeoutMs,
    );
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new AIError('TIMEOUT', `The local model did not respond within ${Math.round(config.timeoutMs / 1000)} seconds. It may still be loading - please retry.`, 504);
    }
    throw new AIError('OFFLINE', 'Local AI is offline: could not connect to Ollama. Make sure the Ollama app is running.', 503);
  }

  if (!res.ok) {
    let detail = '';
    try { detail = (await res.json()).error || ''; } catch { /* ignore */ }
    if (res.status === 404 || /not found/i.test(detail)) {
      throw new AIError('MODEL_MISSING', `The model ${config.model} is not installed. Run: ollama pull ${config.model}`, 503);
    }
    if (/memory/i.test(detail)) {
      throw new AIError('OUT_OF_MEMORY', 'Ollama ran out of memory while loading the model. Close other GPU-heavy apps and retry.', 503);
    }
    throw new AIError('OLLAMA_ERROR', `Ollama returned an error (HTTP ${res.status})${detail ? ': ' + detail : ''}.`, 502);
  }

  const data = await res.json();
  const content = data?.message?.content;
  let parsed;
  try {
    parsed = extractJson(content);
  } catch (err) {
    console.warn(`[ai] unparseable output (done_reason=${data?.done_reason}, ${String(content || '').length} chars): ${String(content || '').slice(0, 300)}…`);
    if (data?.done_reason === 'length') {
      throw new AIError('BAD_JSON', 'The model response was cut off before it finished. Please retry.', 502);
    }
    throw err;
  }
  return { data: parsed, ms: Date.now() - started, model: data.model || config.model };
}
