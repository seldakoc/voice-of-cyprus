import 'dotenv/config';

// Central configuration. Everything can be overridden with environment variables,
// but the defaults work out of the box on a standard Windows + Ollama install.
export const config = {
  // Most deployment platforms inject PORT automatically. API_PORT remains the
  // convenient local-development override.
  port: Number(process.env.PORT || process.env.API_PORT || 3001),
  // Containers must listen on every interface; local development stays private.
  host: process.env.API_HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1'),
  ollamaUrl: (process.env.OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/$/, ''),
  model: process.env.OLLAMA_MODEL || 'qwen3:4b',
  // Generation timeout. The first request also loads the model into memory,
  // which can take 20-60 s on a 4 GB GPU, so this is generous.
  timeoutMs: Number(process.env.AI_TIMEOUT_MS || 180000),
  statusTimeoutMs: 4000,
  temperature: 0.2,
  // A small context window keeps a 4B model fast and inside 4 GB VRAM.
  numCtx: Number(process.env.AI_NUM_CTX || 4096),
  // 4096 keeps Qwen3 4B fully on a 4 GB GPU; 8192 forced ~45% of it onto the CPU (2x slower).
  insightsNumCtx: Number(process.env.AI_INSIGHTS_NUM_CTX || 4096),
  maxInputChars: 2000,
  maxInsightProposals: 30,
};

export const CATEGORIES = [
  'Education',
  'Healthcare',
  'Economy',
  'Transportation',
  'Environment',
  'Public Infrastructure',
  'Animal Welfare',
  'Public Safety',
  'Digital Government',
  'Other',
];
