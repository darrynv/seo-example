jest.mock('@/lib/security/url-validator', () => ({
  validateUrl: jest.fn(),
}));

import { fetchPage } from '@/lib/crawler/fetcher';
import { validateUrl } from '@/lib/security/url-validator';

// Helper to create a mock Response object
function createMockResponse(options: {
  ok?: boolean;
  status?: number;
  statusText?: string;
  contentType?: string;
  body?: string;
  headers?: Record<string, string>;
  url?: string;
  contentLength?: string | null;
}): Response {
  const {
    ok = true,
    status = 200,
    statusText = 'OK',
    contentType = 'text/html',
    body = '<html><body>Hello</body></html>',
    headers: extraHeaders = {},
    url = 'https://example.com',
    contentLength = null,
  } = options;

  const headersMap = new Map<string, string>();
  headersMap.set('content-type', contentType);
  if (contentLength !== null) {
    headersMap.set('content-length', contentLength);
  }
  for (const [key, value] of Object.entries(extraHeaders)) {
    headersMap.set(key, value);
  }

  const headersObj = {
    get: (name: string) => headersMap.get(name.toLowerCase()) ?? null,
    forEach: (cb: (value: string, key: string) => void) => {
      headersMap.forEach((value, key) => cb(value, key));
    },
  };

  return {
    ok,
    status,
    statusText,
    url,
    headers: headersObj,
    text: jest.fn().mockResolvedValue(body),
  } as unknown as Response;
}

describe('fetchPage', () => {
  let fetchSpy: jest.SpyInstance;
  const mockValidateUrl = validateUrl as jest.MockedFunction<typeof validateUrl>;

  beforeEach(() => {
    fetchSpy = jest.spyOn(global, 'fetch');
    mockValidateUrl.mockReset();
    mockValidateUrl.mockImplementation(async (url: string) => ({ valid: true, normalizedUrl: url }));
  });

  afterEach(() => {
    fetchSpy.mockRestore();
  });

  it('should return a FetchResult on successful HTML fetch', async () => {
    const htmlBody = '<html><head><title>Test</title></head><body>Content</body></html>';
    fetchSpy.mockResolvedValue(createMockResponse({ body: htmlBody }));

    const result = await fetchPage('https://example.com');

    expect(result.html).toBe(htmlBody);
    expect(result.url).toBe('https://example.com');
    expect(result.statusCode).toBe(200);
    expect(result.contentType).toBe('text/html');
    expect(typeof result.responseTimeMs).toBe('number');
    expect(result.responseTimeMs).toBeGreaterThanOrEqual(0);
    expect(result.headers).toBeDefined();
    expect(result.headers['content-type']).toBe('text/html');
  });

  it('should throw an error on non-OK response (404)', async () => {
    fetchSpy.mockResolvedValue(
      createMockResponse({ ok: false, status: 404, statusText: 'Not Found' })
    );

    await expect(fetchPage('https://example.com/missing')).rejects.toThrow('HTTP 404');
  });

  it('should throw an error on non-HTML content type', async () => {
    fetchSpy.mockResolvedValue(
      createMockResponse({ contentType: 'application/json' })
    );

    await expect(fetchPage('https://example.com/api')).rejects.toThrow(
      'Expected HTML content, got: application/json'
    );
  });

  it('should throw when Content-Length exceeds 5MB', async () => {
    const largeSize = (5 * 1024 * 1024 + 1).toString();
    fetchSpy.mockResolvedValue(
      createMockResponse({ contentLength: largeSize })
    );

    await expect(fetchPage('https://example.com/large')).rejects.toThrow('Response too large');
  });

  it('should throw when response body exceeds 5MB', async () => {
    const largeBody = 'x'.repeat(5 * 1024 * 1024 + 1);
    fetchSpy.mockResolvedValue(
      createMockResponse({ body: largeBody })
    );

    await expect(fetchPage('https://example.com/huge')).rejects.toThrow('Response body too large');
  });

  it('should use AbortController for timeout', async () => {
    // Mock fetch to never resolve, simulating a hanging request
    fetchSpy.mockImplementation((_url: string, init?: RequestInit) => {
      return new Promise((_resolve, reject) => {
        if (init?.signal) {
          init.signal.addEventListener('abort', () => {
            reject(new DOMException('The operation was aborted.', 'AbortError'));
          });
        }
      });
    });

    // fetchPage uses 10s timeout; we just verify AbortController is passed
    const promise = fetchPage('https://example.com/slow');

    // Verify that fetch was called with an abort signal
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const callArgs = fetchSpy.mock.calls[0];
    expect(callArgs[1]).toHaveProperty('signal');
    expect(callArgs[1].signal).toBeInstanceOf(AbortSignal);

    // Clean up: abort manually to resolve the dangling promise
    callArgs[1].signal.dispatchEvent(new Event('abort'));
    await expect(promise).rejects.toThrow();
  });

  it('should extract response headers correctly', async () => {
    fetchSpy.mockResolvedValue(
      createMockResponse({
        headers: {
          'x-custom-header': 'custom-value',
          'x-powered-by': 'Charlie',
        },
      })
    );

    const result = await fetchPage('https://example.com');
    expect(result.headers['x-custom-header']).toBe('custom-value');
    expect(result.headers['x-powered-by']).toBe('Charlie');
    expect(result.headers['content-type']).toBe('text/html');
  });

  it('should accept application/xhtml+xml content type', async () => {
    fetchSpy.mockResolvedValue(
      createMockResponse({ contentType: 'application/xhtml+xml' })
    );

    const result = await fetchPage('https://example.com');
    expect(result.contentType).toBe('application/xhtml+xml');
  });

  it('should follow redirects only after validating target URL', async () => {
    fetchSpy
      .mockResolvedValueOnce(createMockResponse({
        status: 302,
        statusText: 'Found',
        headers: { location: 'https://example.com/final' },
      }))
      .mockResolvedValueOnce(createMockResponse({
        body: '<html><body>Final</body></html>',
        url: 'https://example.com/final',
      }));

    const result = await fetchPage('https://example.com');

    expect(result.url).toBe('https://example.com/final');
    expect(mockValidateUrl).toHaveBeenCalledWith('https://example.com/final');
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('should reject unsafe redirect targets', async () => {
    fetchSpy.mockResolvedValueOnce(createMockResponse({
      status: 302,
      statusText: 'Found',
      headers: { location: 'http://127.0.0.1/internal' },
    }));
    mockValidateUrl.mockResolvedValueOnce({ valid: false, error: 'URL resolves to a private IP address' });

    await expect(fetchPage('https://example.com')).rejects.toThrow(
      'Unsafe redirect target: URL resolves to a private IP address'
    );
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
