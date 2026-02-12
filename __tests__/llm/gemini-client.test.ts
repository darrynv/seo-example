import { generateGeminiJson } from '@/lib/llm/gemini-client';
import type { LlmConfig } from '@/lib/llm/config';

function createMockResponse(options: {
  ok?: boolean;
  status?: number;
  body?: unknown;
}): Response {
  const { ok = true, status = 200, body = {} } = options;
  return {
    ok,
    status,
    json: jest.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe('generateGeminiJson', () => {
  const config: LlmConfig = {
    enabled: true,
    apiKey: 'test-key',
    model: 'gemini-2.5-flash-lite',
    timeoutMs: 1000,
    maxIssues: 10,
    maxActions: 3,
    disabledReason: null,
  };

  let fetchSpy: jest.SpyInstance;

  beforeEach(() => {
    fetchSpy = jest.spyOn(global, 'fetch');
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it('parses JSON candidate response', async () => {
    fetchSpy.mockResolvedValue(
      createMockResponse({
        body: {
          candidates: [{ content: { parts: [{ text: '{"summary":"ok"}' }] } }],
        },
      })
    );

    const result = await generateGeminiJson(config, 'prompt', 'system');
    expect(result).toEqual({ summary: 'ok' });
  });

  it('handles code-fenced JSON candidate response', async () => {
    fetchSpy.mockResolvedValue(
      createMockResponse({
        body: {
          candidates: [{ content: { parts: [{ text: '```json\n{"summary":"ok"}\n```' }] } }],
        },
      })
    );

    const result = await generateGeminiJson(config, 'prompt', 'system');
    expect(result).toEqual({ summary: 'ok' });
  });

  it('retries once on retryable status', async () => {
    fetchSpy
      .mockResolvedValueOnce(createMockResponse({ ok: false, status: 500 }))
      .mockResolvedValueOnce(
        createMockResponse({
          body: {
            candidates: [{ content: { parts: [{ text: '{"summary":"retry-ok"}' }] } }],
          },
        })
      );

    const result = await generateGeminiJson(config, 'prompt', 'system');
    expect(result).toEqual({ summary: 'retry-ok' });
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
