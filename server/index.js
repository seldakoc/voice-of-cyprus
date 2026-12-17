import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { AIError, chatJSON, getStatus } from './ollama.js';
import {
  LANGUAGES,
  proposalSystem, proposalUserPrompt, PROPOSAL_SCHEMA,
  categorizeSystem, categorizeUserPrompt, CATEGORIZE_SCHEMA,
  insightsSystem, insightsUserPrompt, INSIGHTS_SCHEMA,
  moderateSystem, moderateUserPrompt, MODERATE_SCHEMA,
  responseSystem, responseUserPrompt, RESPONSE_SCHEMA,
  translateSystem, translateUserPrompt, TRANSLATE_SCHEMA,
} from './prompts.js';
import {
  cleanText, requireText, validateProposal, validateCategorization, validateInsights,
  validateModeration, validateResponseDraft, validateTranslation,
} from './validate.js';

/** Output language requested by the interface (en or tr). Anything else falls back to English. */
const pickLang = (body) => (Object.hasOwn(LANGUAGES, body?.lang) ? body.lang : 'en');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '200kb' }));

// Only one AI generation at a time: a 4B model on a 4 GB GPU cannot run
// several requests in parallel efficiently, and this blocks duplicate clicks.
let aiBusy = false;
function withAILock(handler) {
  return async (req, res) => {
    if (aiBusy) {
      return res.status(429).json({ ok: false, code: 'BUSY', error: 'The local AI is already processing another request. Please wait a moment.' });
    }
    aiBusy = true;
    try {
      await handler(req, res);
    } catch (err) {
      const status = err instanceof AIError ? err.status : 500;
      const code = err instanceof AIError ? err.code : 'SERVER_ERROR';
      if (!(err instanceof AIError)) console.error('[ai] unexpected error:', err);
      else console.warn(`[ai] ${code}: ${err.message}`);
      res.status(status).json({ ok: false, code, error: err.message || 'Unexpected server error.' });
    } finally {
      aiBusy = false;
    }
  };
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'voice-of-cyprus-api', time: new Date().toISOString() });
});

app.get('/api/ai/status', async (req, res) => {
  const status = await getStatus();
  res.json({ ok: true, busy: aiBusy, ...status });
});

// A. AI Proposal Assistant
app.post('/api/ai/generate-proposal', withAILock(async (req, res) => {
  const text = requireText(req.body?.text, 'description', { min: 15, max: config.maxInputChars });
  const { data, ms, model } = await chatJSON({
    system: proposalSystem(pickLang(req.body)),
    user: proposalUserPrompt(cleanText(text, config.maxInputChars)),
    schema: PROPOSAL_SCHEMA,
    numPredict: 700,
  });
  const proposal = validateProposal(data, text);
  console.log(`[ai] proposal generated in ${ms} ms -> "${proposal.title}" (${proposal.category})`);
  res.json({ ok: true, proposal, model, ms, generatedAt: new Date().toISOString() });
}));

// B. Automatic Categorization
app.post('/api/ai/categorize', withAILock(async (req, res) => {
  const title = requireText(req.body?.title ?? '', 'title', { min: 3, max: 200 });
  const description = requireText(req.body?.description ?? '', 'description', { min: 10, max: config.maxInputChars });
  const { data, ms, model } = await chatJSON({
    system: categorizeSystem(pickLang(req.body)),
    user: categorizeUserPrompt(cleanText(title, 200), cleanText(description, config.maxInputChars)),
    schema: CATEGORIZE_SCHEMA,
    numPredict: 200,
  });
  const result = validateCategorization(data);
  console.log(`[ai] categorized in ${ms} ms -> ${result.category} (${result.confidence})`);
  res.json({ ok: true, ...result, model, ms });
}));

// C. AI Community Insights
app.post('/api/ai/community-insights', withAILock(async (req, res) => {
  const input = Array.isArray(req.body?.proposals) ? req.body.proposals : null;
  if (!input) throw new AIError('BAD_REQUEST', '"proposals" must be an array.', 400);
  const proposals = input
    .filter((p) => p && typeof p.id === 'string' && typeof p.title === 'string')
    .slice(0, config.maxInsightProposals);
  if (proposals.length < 2) throw new AIError('BAD_REQUEST', 'At least 2 proposals are needed for a community analysis.', 400);

  // Short codes (P1, P2, ...) are much easier for a small model to reference reliably.
  const codeMap = {};
  const lines = proposals.map((p, i) => {
    const code = `P${i + 1}`;
    codeMap[code] = p.id;
    const desc = cleanText(p.description || '', 150);
    return `${code} | ${cleanText(p.category || 'Other', 40)} | ${cleanText(p.district || '', 30)} | ${cleanText(p.title, 120)} | ${desc}`;
  });

  const { data, ms, model } = await chatJSON({
    system: insightsSystem(pickLang(req.body)),
    user: insightsUserPrompt(lines),
    schema: INSIGHTS_SCHEMA,
    numCtx: config.insightsNumCtx,
    numPredict: 1400,
  });
  const titleByCode = Object.fromEntries(proposals.map((p, i) => [`P${i + 1}`, cleanText(p.title, 120)]));
  const insights = validateInsights(data, codeMap, titleByCode);
  console.log(`[ai] insights generated in ${ms} ms from ${proposals.length} proposals`);
  res.json({
    ok: true,
    insights,
    analyzedIds: proposals.map((p) => p.id),
    analyzedCount: proposals.length,
    truncated: input.length > proposals.length,
    model,
    ms,
    generatedAt: new Date().toISOString(),
    lang: pickLang(req.body),
  });
}));

// D. Moderation assistant (recommendation only; a human moderator decides)
app.post('/api/ai/moderate', withAILock(async (req, res) => {
  const title = typeof req.body?.title === 'string' ? cleanText(req.body.title, 200) : '';
  const text = requireText(req.body?.text, 'text', { min: 3, max: 4000 });
  const lang = pickLang(req.body);
  const { data, ms, model } = await chatJSON({
    system: moderateSystem(lang),
    user: moderateUserPrompt(title, cleanText(text, 4000), lang),
    schema: MODERATE_SCHEMA,
    numPredict: 200,
  });
  const result = validateModeration(data);
  console.log(`[ai] moderation in ${ms} ms -> ${result.decision} [${result.issues.join(', ')}]`);
  res.json({ ok: true, ...result, model, ms });
}));

// E. Official response draft for institutions
app.post('/api/ai/draft-response', withAILock(async (req, res) => {
  const b = req.body || {};
  const title = requireText(b.title, 'title', { min: 3, max: 200 });
  const problem = requireText(b.problem, 'problem', { min: 5, max: 2000 });
  const { data, ms, model } = await chatJSON({
    system: responseSystem(pickLang(b)),
    user: responseUserPrompt({
      institution: cleanText(String(b.institution || 'The responsible institution'), 120),
      status: cleanText(String(b.status || 'Submitted'), 40),
      notes: cleanText(String(b.notes || ''), 600),
      title: cleanText(title, 200),
      problem: cleanText(problem, 1500),
      solution: cleanText(String(b.solution || ''), 1500),
    }, pickLang(b)),
    schema: RESPONSE_SCHEMA,
    numPredict: 500,
  });
  const result = validateResponseDraft(data);
  console.log(`[ai] response draft in ${ms} ms`);
  res.json({ ok: true, ...result, model, ms });
}));

// F. Translate a proposal into the reader's language
app.post('/api/ai/translate', withAILock(async (req, res) => {
  const b = req.body || {};
  const original = {
    title: cleanText(requireText(b.title, 'title', { min: 2, max: 200 }), 200),
    summary: cleanText(String(b.summary || ''), 500),
    problem: cleanText(requireText(b.problem, 'problem', { min: 2, max: 2000 }), 2000),
    solution: cleanText(requireText(b.solution, 'solution', { min: 2, max: 2000 }), 2000),
  };
  const { data, ms, model } = await chatJSON({
    system: translateSystem(pickLang(b)),
    user: translateUserPrompt(original, pickLang(b)),
    schema: TRANSLATE_SCHEMA,
    numPredict: 1400,
    extraOptions: { repeat_penalty: 1.1 }, // stops small models from repeating phrases
  });
  const translation = validateTranslation(data, original);
  console.log(`[ai] translated to ${pickLang(b)} in ${ms} ms`);
  res.json({ ok: true, translation, lang: pickLang(b), model, ms });
}));

app.use('/api', (req, res) => res.status(404).json({ ok: false, error: 'Unknown API endpoint.' }));

// Malformed JSON bodies etc.
app.use((err, req, res, next) => {
  if (err?.type === 'entity.too.large') return res.status(413).json({ ok: false, code: 'TOO_LARGE', error: 'Request is too large.' });
  if (err instanceof SyntaxError) return res.status(400).json({ ok: false, code: 'BAD_REQUEST', error: 'Invalid JSON body.' });
  console.error(err);
  res.status(500).json({ ok: false, code: 'SERVER_ERROR', error: 'Unexpected server error.' });
});

// Optional: serve the production build (used by `npm start`).
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(__dirname, '..', 'dist');
if (process.argv.includes('--serve-dist') && fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const server = app.listen(config.port, config.host, async () => {
  console.log(`[server] Voice of Cyprus API on http://${config.host}:${config.port}`);
  const s = await getStatus();
  console.log(`[server] AI status: ${s.message}`);
});
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[server] Port ${config.port} is already in use. Close the other program or set API_PORT to another port.`);
    process.exit(1);
  }
  throw err;
});
server.requestTimeout = config.timeoutMs + 20000;
server.headersTimeout = config.timeoutMs + 25000;
