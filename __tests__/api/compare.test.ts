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

import { POST } from '@/app/api/compare/route';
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

function makeRequest(body?: unknown): NextRequest {
  const init: RequestInit = {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  };
  if (body !== undefined) {
    init.body = JSON.stringify(body);
  }
  return new NextRequest('http://localhost:3000/api/compare', init);
}

const sampleFetchResult: FetchResult = {
  html: '<html><head><title>Test Page</title></head><body><p>Hello world</p></body></html>',
  url: 'https://example.com/',
  statusCode: 200,
  contentType: 'text/html',
  responseTimeMs: 350,
  headers: { 'content-type': 'text/html' },
};

const competitorFetchResult: FetchResult = {
  html: '<html><head><title>Competitor Page</title></head><body><p>Hello competitor</p></body></html>',
  url: 'https://competitor.com/',
  statusCode: 200,
  contentType: 'text/html',
  responseTimeMs: 400,
  headers: { 'content-type': 'text/html' },
};

const sampleAnalysis: AnalysisResults = {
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

const competitorAnalysis: AnalysisResults = {
  meta: {
    score: 70,
    issues: [
      { category: 'meta', severity: 'info', code: 'MISSING_OG_IMAGE', message: 'Missing og:image tag' },
      { category: 'meta', severity: 'warning', code: 'MISSING_DESCRIPTION', message: 'Missing meta description' },
    ],
    data: { title: 'Competitor Page', wordCount: 2 },
  },
  heading: { score: 100, issues: [], data: {} },
  content: { score: 90, issues: [], data: { wordCount: 800 } },
  image: { score: 100, issues: [], data: {} },
  link: { score: 95, issues: [], data: {} },
  technical: { score: 85, issues: [], data: {} },
};

function setupHappyPathMocks() {
  mockCheckRateLimit.mockReturnValue({ allowed: true });
  mockAcquireConcurrency.mockReturnValue(true);
  mockReleaseConcurrency.mockReturnValue(undefined);
  mockValidateUrl.mockImplementation(async (url: string) => {
    if (url.includes('competitor')) {
      return { valid: true, normalizedUrl: 'https://competitor.com/' };
    }
    return { valid: true, normalizedUrl: 'https://example.com/' };
  });
  mockFetchPage.mockImplementation(async (url: string) => {
    if (url.includes('competitor')) return competitorFetchResult;
    return sampleFetchResult;
  });
  mockRunAnalysis.mockImplementation((fetchResult: FetchResult) => {
    if (fetchResult.url.includes('competitor')) return competitorAnalysis;
    return sampleAnalysis;
  });
}

describe('POST /api/compare', () => {
  beforeEach(() => {
    testDb = createTestDb();
    jest.clearAllMocks();
  });

  afterEach(() => {
    testDb.close();
  });

  it('should return 200 with comparison data for valid URLs', async () => {
    setupHappyPathMocks();

    const response = await POST(makeRequest({
      url: 'https://example.com',
      competitorUrl: 'https://competitor.com',
    }));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.comparisonId).toBeDefined();
    expect(data.your).toBeDefined();
    expect(data.your.auditId).toBeDefined();
    expect(data.your.url).toBe('https://example.com/');
    expect(data.competitor).toBeDefined();
    expect(data.competitor.auditId).toBeDefined();
    expect(data.competitor.url).toBe('https://competitor.com/');
    expect(data.comparison).toBeDefined();
    expect(data.comparison.overallDiff).toBeDefined();
    expect(data.comparison.wins).toBeDefined();
    expect(data.comparison.losses).toBeDefined();
    expect(data.redirect).toBe(`/compare/${data.comparisonId}`);
  });

  it('should return 400 when URL is missing', async () => {
    setupHappyPathMocks();

    const response = await POST(makeRequest({ competitorUrl: 'https://competitor.com' }));
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toBe('URL is required');
  });

  it('should return 400 when competitor URL is missing', async () => {
    setupHappyPathMocks();

    const response = await POST(makeRequest({ url: 'https://example.com' }));
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toBe('Competitor URL is required');
  });

  it('should return 400 when your URL fails SSRF validation', async () => {
    mockCheckRateLimit.mockReturnValue({ allowed: true });
    mockAcquireConcurrency.mockReturnValue(true);
    mockReleaseConcurrency.mockReturnValue(undefined);
    mockValidateUrl.mockImplementation(async (url: string) => {
      if (url.includes('192.168')) {
        return { valid: false, error: 'Access to private IP addresses is not allowed' };
      }
      return { valid: true, normalizedUrl: url };
    });

    const response = await POST(makeRequest({
      url: 'http://192.168.1.1',
      competitorUrl: 'https://competitor.com',
    }));
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toContain('Your URL');
    expect(data.error).toContain('private IP');
  });

  it('should return 429 when rate limit is exceeded', async () => {
    mockCheckRateLimit.mockReturnValue({
      allowed: false,
      error: 'Rate limit exceeded. Please wait before making more requests.',
      retryAfterMs: 30000,
    });

    const response = await POST(makeRequest({
      url: 'https://example.com',
      competitorUrl: 'https://competitor.com',
    }));
    const data = await response.json();

    expect(response.status).toBe(429);
    expect(data.error).toContain('Rate limit exceeded');
  });

  it('should return 500 when fetch fails with a clear error message', async () => {
    mockCheckRateLimit.mockReturnValue({ allowed: true });
    mockAcquireConcurrency.mockReturnValue(true);
    mockReleaseConcurrency.mockReturnValue(undefined);
    mockValidateUrl.mockResolvedValue({ valid: true, normalizedUrl: 'https://example.com/' });
    mockFetchPage.mockRejectedValue(new Error('Connection timeout'));

    const response = await POST(makeRequest({
      url: 'https://example.com',
      competitorUrl: 'https://example.com',
    }));
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.error).toContain('Failed to fetch');
    expect(data.error).toContain('Connection timeout');
  });

  it('should produce mathematically correct comparison diff values', async () => {
    setupHappyPathMocks();

    const response = await POST(makeRequest({
      url: 'https://example.com',
      competitorUrl: 'https://competitor.com',
    }));
    const data = await response.json();

    expect(response.status).toBe(200);

    const yourOverall = data.your.scores.overall;
    const competitorOverall = data.competitor.scores.overall;
    expect(data.comparison.overallDiff).toBe(yourOverall - competitorOverall);

    // Category diffs should also be correct
    for (const catDiff of data.comparison.categoryDiffs) {
      const yourCatScore = data.your.scores.categories[catDiff.category];
      const competitorCatScore = data.competitor.scores.categories[catDiff.category];
      expect(catDiff.diff).toBe(yourCatScore - competitorCatScore);
    }
  });

  it('should store both audits and comparison in DB', async () => {
    setupHappyPathMocks();

    const response = await POST(makeRequest({
      url: 'https://example.com',
      competitorUrl: 'https://competitor.com',
    }));
    const data = await response.json();

    expect(response.status).toBe(200);

    // Both audits should be stored
    const yourAudit = testDb.prepare('SELECT * FROM audits WHERE id = ?').get(data.your.auditId) as { status: string };
    expect(yourAudit.status).toBe('completed');

    const competitorAudit = testDb.prepare('SELECT * FROM audits WHERE id = ?').get(data.competitor.auditId) as { status: string };
    expect(competitorAudit.status).toBe('completed');

    // Comparison record should exist
    const comparison = testDb.prepare('SELECT * FROM comparisons WHERE id = ?').get(data.comparisonId) as {
      your_audit_id: number;
      competitor_audit_id: number;
      overall_diff: number;
    };
    expect(comparison.your_audit_id).toBe(data.your.auditId);
    expect(comparison.competitor_audit_id).toBe(data.competitor.auditId);
    expect(comparison.overall_diff).toBe(data.comparison.overallDiff);
  });

  it('should always release concurrency even on failure', async () => {
    mockCheckRateLimit.mockReturnValue({ allowed: true });
    mockAcquireConcurrency.mockReturnValue(true);
    mockReleaseConcurrency.mockReturnValue(undefined);
    mockValidateUrl.mockResolvedValue({ valid: true, normalizedUrl: 'https://example.com/' });
    mockFetchPage.mockRejectedValue(new Error('Network error'));

    await POST(makeRequest({
      url: 'https://example.com',
      competitorUrl: 'https://example.com',
    }));

    expect(mockReleaseConcurrency).toHaveBeenCalledTimes(1);
  });
});
