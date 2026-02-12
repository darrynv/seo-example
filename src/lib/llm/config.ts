const DEFAULT_MODEL = 'gemini-2.5-flash-lite';
const DEFAULT_TIMEOUT_MS = 8_000;
const DEFAULT_MAX_ISSUES = 25;
const DEFAULT_MAX_ACTIONS = 5;

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    return fallback;
  }
  return parsed;
}

export interface LlmConfig {
  enabled: boolean;
  apiKey: string | null;
  model: string;
  timeoutMs: number;
  maxIssues: number;
  maxActions: number;
  disabledReason: string | null;
}

export function getLlmConfig(): LlmConfig {
  const enabledByFlag = process.env.LLM_INSIGHTS_ENABLED === 'true';
  const apiKey = process.env.GEMINI_API_KEY ?? null;

  if (!enabledByFlag) {
    return {
      enabled: false,
      apiKey: null,
      model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
      timeoutMs: parsePositiveInt(process.env.LLM_INSIGHTS_TIMEOUT_MS, DEFAULT_TIMEOUT_MS),
      maxIssues: parsePositiveInt(process.env.LLM_INSIGHTS_MAX_ISSUES, DEFAULT_MAX_ISSUES),
      maxActions: parsePositiveInt(process.env.LLM_INSIGHTS_MAX_ACTIONS, DEFAULT_MAX_ACTIONS),
      disabledReason: 'LLM insights are disabled by configuration',
    };
  }

  if (!apiKey) {
    return {
      enabled: false,
      apiKey: null,
      model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
      timeoutMs: parsePositiveInt(process.env.LLM_INSIGHTS_TIMEOUT_MS, DEFAULT_TIMEOUT_MS),
      maxIssues: parsePositiveInt(process.env.LLM_INSIGHTS_MAX_ISSUES, DEFAULT_MAX_ISSUES),
      maxActions: parsePositiveInt(process.env.LLM_INSIGHTS_MAX_ACTIONS, DEFAULT_MAX_ACTIONS),
      disabledReason: 'Missing GEMINI_API_KEY',
    };
  }

  return {
    enabled: true,
    apiKey,
    model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
    timeoutMs: parsePositiveInt(process.env.LLM_INSIGHTS_TIMEOUT_MS, DEFAULT_TIMEOUT_MS),
    maxIssues: parsePositiveInt(process.env.LLM_INSIGHTS_MAX_ISSUES, DEFAULT_MAX_ISSUES),
    maxActions: parsePositiveInt(process.env.LLM_INSIGHTS_MAX_ACTIONS, DEFAULT_MAX_ACTIONS),
    disabledReason: null,
  };
}
