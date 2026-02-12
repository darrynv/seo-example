import { getLlmConfig } from '@/lib/llm/config';

describe('getLlmConfig', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.GEMINI_API_KEY;
    delete process.env.LLM_INSIGHTS_ENABLED;
    delete process.env.GEMINI_MODEL;
    delete process.env.LLM_INSIGHTS_TIMEOUT_MS;
    delete process.env.LLM_INSIGHTS_MAX_ISSUES;
    delete process.env.LLM_INSIGHTS_MAX_ACTIONS;
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  it('returns disabled config when feature flag is off', () => {
    const config = getLlmConfig();
    expect(config.enabled).toBe(false);
    expect(config.disabledReason).toContain('disabled');
  });

  it('returns disabled config when key is missing', () => {
    process.env.LLM_INSIGHTS_ENABLED = 'true';
    const config = getLlmConfig();
    expect(config.enabled).toBe(false);
    expect(config.disabledReason).toContain('Missing GEMINI_API_KEY');
  });

  it('returns enabled config with overrides', () => {
    process.env.LLM_INSIGHTS_ENABLED = 'true';
    process.env.GEMINI_API_KEY = 'test-key';
    process.env.GEMINI_MODEL = 'gemini-2.5-flash-lite';
    process.env.LLM_INSIGHTS_TIMEOUT_MS = '5000';
    process.env.LLM_INSIGHTS_MAX_ISSUES = '18';
    process.env.LLM_INSIGHTS_MAX_ACTIONS = '3';

    const config = getLlmConfig();
    expect(config.enabled).toBe(true);
    expect(config.apiKey).toBe('test-key');
    expect(config.model).toBe('gemini-2.5-flash-lite');
    expect(config.timeoutMs).toBe(5000);
    expect(config.maxIssues).toBe(18);
    expect(config.maxActions).toBe(3);
    expect(config.disabledReason).toBeNull();
  });
});
