import Database from 'better-sqlite3';
import { initializeDatabase } from '@/lib/db/schema';
import type { FetchResult, AnalysisResults } from '@/types';

// Create in-memory DB for tests
let testDb: Database.Database;

function createTestDb(): Database.Database {
  const db = new Database(':memory:');
  db.pragma('foreign_keys = ON');
  initializeDatabase(db);
  return db;
}

// Mock @/lib/db/index to return in-memory DB
jest.mock('@/lib/db/index', () => ({
  getDb: () => testDb,
}));

// Mock crawler/fetcher to avoid real HTTP
jest.mock('@/lib/crawler/fetcher');

// Mock security/url-validator to control validation
jest.mock('@/lib/security/url-validator');

// Mock security/rate-limiter
jest.mock('@/lib/security/rate-limiter');

// Mock analyzers
jest.mock('@/lib/analyzers');

import { POST } from '@/app/api/analyze/route';
import { fetchPage } from '@/lib/crawler/fetcher';
import { validateUrl } from '@/lib/security/url-validator';
import { checkRateLimit, acquireConcurrency, releaseConcurrency } from '@/lib/security/rate-limiter';
import { runAnalysis } from '@/lib/analyzers';
import { NextRequest } from 'next/server';

const mockFetchPage = fetchPage as jest.MockedFunction<typeof fetchPage>;
const mockValidateUrl = validateUrl as jest.MockedFunction<typeof validateUrl>;
const mockCheckRateLimit = checkRateLimit as jest.MockedFunction<typeof checkRateLimit>;
const mockAcquireConcurrency = acquireConcurrency as jest.MockedFunction<typeof acquireConcurrency>;
const mockReleaseConcurrency = releaseConcurrency as jest.MockedFunction<typeof releaseConcurrency>;
const mockRunAnalysis = runAnalysis as jest.MockedFunction<typeof runAnalysis>;

function makeRequest(body?: unknown, headers?: Record<string, string>): NextRequest {
  const init: RequestInit = {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
  };
  if (body !== undefined) {
    init.body = JSON.stringify(body);
  }
  return new NextRequest('http://localhost:3000/api/analyze', init);
}

function makeRequestWithRawBody(rawBody: string): NextRequest {
  return new NextRequest('http://localhost:3000/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: rawBody,
  });
}

const sampleFetchResult: FetchResult = {
  html: '<html><head><title>Test Page</title></head><body><p>Hello world</p></body></html>',
  url: 'https://example.com/',
  statusCode: 200,
  contentType: 'text/html',
  responseTimeMs: 350,
  headers: { 'content-type': 'text/html' },
};

const sampleAnalysisResults: AnalysisResults = {
  meta: {
    score: 90,
    issues: [{ category: 'meta', severity: 'info', code: 'MISSING_OG_IMAGE', message: 'Missing og:image tag' }],
    data: { title: 'Test Page', wordCount: 2 },
  },
  heading: { score: 100, issues: [], data: {} },
  content: { score: 85, issues: [], data: { wordCount: 500 } },
  image: { score: 100, issues: [], data: {} },
  link: { score: 95, issues: [], data: {} },
  technical: { score: 80, issues: [], data: {} },
};

function setupHappyPathMocks() {
  mockCheckRateLimit.mockReturnValue({ allowed: true });
  mockAcquireConcurrency.mockReturnValue(true);
  mockReleaseConcurrency.mockReturnValue(undefined);
  mockValidateUrl.mockResolvedValue({ valid: true, normalizedUrl: 'https://example.com/' });
  mockFetchPage.mockResolvedValue(sampleFetchResult);
  mockRunAnalysis.mockReturnValue(sampleAnalysisResults);
}

describe('POST /api/analyze', () => {
  beforeEach(() => {
    testDb = createTestDb();
    jest.clearAllMocks();
  });

  afterEach(() => {
    testDb.close();
  });

  it('should return 200 with auditId, scores, and redirect URL for a valid URL', async () => {
    setupHappyPathMocks();

    const response = await POST(makeRequest({ url: 'https://example.com' }));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.auditId).toBeDefined();
    expect(typeof data.auditId).toBe('number');
    expect(data.url).toBe('https://example.com/');
    expect(data.redirect).toBe(`/audit/${data.auditId}`);
    expect(data.scores).toBeDefined();
    expect(data.scores.overall).toBeDefined();
    expect(data.scores.categories).toBeDefined();
  });

  it('should return 400 when URL is missing from body', async () => {
    setupHappyPathMocks();

    const response = await POST(makeRequest({}));
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toBe('URL is required');
  });

  it('should return 400 when URL is an empty string', async () => {
    setupHappyPathMocks();

    const response = await POST(makeRequest({ url: '' }));
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toBe('URL is required');
  });

  it('should return 400 for invalid request body (not JSON)', async () => {
    setupHappyPathMocks();

    const response = await POST(makeRequestWithRawBody('this is not json'));
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toBe('Invalid request body');
  });

  it('should return 400 when URL validation fails (SSRF)', async () => {
    mockCheckRateLimit.mockReturnValue({ allowed: true });
    mockAcquireConcurrency.mockReturnValue(true);
    mockReleaseConcurrency.mockReturnValue(undefined);
    mockValidateUrl.mockResolvedValue({ valid: false, error: 'Access to private IP addresses is not allowed' });

    const response = await POST(makeRequest({ url: 'http://192.168.1.1' }));
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toBe('Access to private IP addresses is not allowed');
  });

  it('should return 429 with Retry-After header when rate limit is exceeded', async () => {
    mockCheckRateLimit.mockReturnValue({
      allowed: false,
      error: 'Rate limit exceeded. Please wait before making more requests.',
      retryAfterMs: 30000,
    });

    const response = await POST(makeRequest({ url: 'https://example.com' }));
    const data = await response.json();

    expect(response.status).toBe(429);
    expect(data.error).toContain('Rate limit exceeded');
    expect(response.headers.get('Retry-After')).toBe('30');
  });

  it('should return 429 when concurrency limit is exceeded', async () => {
    mockCheckRateLimit.mockReturnValue({ allowed: true });
    mockAcquireConcurrency.mockReturnValue(false);
    mockValidateUrl.mockResolvedValue({ valid: true, normalizedUrl: 'https://example.com/' });

    const response = await POST(makeRequest({ url: 'https://example.com' }));
    const data = await response.json();

    expect(response.status).toBe(429);
    expect(data.error).toContain('Too many concurrent analyses');
  });

  it('should return 500 and mark audit as failed when fetch fails', async () => {
    mockCheckRateLimit.mockReturnValue({ allowed: true });
    mockAcquireConcurrency.mockReturnValue(true);
    mockReleaseConcurrency.mockReturnValue(undefined);
    mockValidateUrl.mockResolvedValue({ valid: true, normalizedUrl: 'https://example.com/' });
    mockFetchPage.mockRejectedValue(new Error('Connection timeout'));

    const response = await POST(makeRequest({ url: 'https://example.com' }));
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.error).toBe('Analysis failed. Please check the URL and try again.');

    // Verify the audit was marked as failed in the DB
    const audit = testDb.prepare('SELECT * FROM audits ORDER BY id DESC LIMIT 1').get() as { status: string; error_message: string };
    expect(audit.status).toBe('failed');
    expect(audit.error_message).toBe('Connection timeout');
  });

  it('should always release concurrency even on failure', async () => {
    mockCheckRateLimit.mockReturnValue({ allowed: true });
    mockAcquireConcurrency.mockReturnValue(true);
    mockReleaseConcurrency.mockReturnValue(undefined);
    mockValidateUrl.mockResolvedValue({ valid: true, normalizedUrl: 'https://example.com/' });
    mockFetchPage.mockRejectedValue(new Error('Network error'));

    await POST(makeRequest({ url: 'https://example.com' }));

    expect(mockReleaseConcurrency).toHaveBeenCalledTimes(1);
  });

  it('should return correct score structure in successful response', async () => {
    setupHappyPathMocks();

    const response = await POST(makeRequest({ url: 'https://example.com' }));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.scores).toEqual(
      expect.objectContaining({
        overall: expect.any(Number),
        categories: expect.objectContaining({
          meta: expect.any(Number),
          heading: expect.any(Number),
          content: expect.any(Number),
          image: expect.any(Number),
          link: expect.any(Number),
          technical: expect.any(Number),
        }),
        recommendations: expect.any(Array),
      })
    );
  });

  it('should store completed audit with scores in the database', async () => {
    setupHappyPathMocks();

    const response = await POST(makeRequest({ url: 'https://example.com' }));
    const data = await response.json();

    expect(response.status).toBe(200);

    const audit = testDb.prepare('SELECT * FROM audits WHERE id = ?').get(data.auditId) as {
      status: string;
      overall_score: number;
      meta_score: number;
      page_title: string;
    };

    expect(audit.status).toBe('completed');
    expect(audit.overall_score).toBeDefined();
    expect(audit.meta_score).toBeDefined();
    expect(audit.page_title).toBe('Test Page');
  });
});
