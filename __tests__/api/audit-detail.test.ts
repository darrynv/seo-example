import Database from 'better-sqlite3';
import { initializeDatabase } from '@/lib/db/schema';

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

import { GET } from '@/app/api/audits/[id]/route';
import { NextRequest } from 'next/server';

function makeRequest(): NextRequest {
  return new NextRequest('http://localhost:3000/api/audits/1');
}

function makeParams(id: string): { params: Promise<{ id: string }> } {
  return { params: Promise.resolve({ id }) };
}

function seedAuditWithIssues(): number {
  // Create a site
  testDb.prepare('INSERT INTO sites (url, domain) VALUES (?, ?)').run('https://example.com', 'example.com');

  // Create a completed audit
  testDb.prepare(
    `INSERT INTO audits (site_id, url, status, overall_score, meta_score, heading_score, content_score, image_score, link_score, technical_score, page_title, word_count, response_time_ms)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(1, 'https://example.com', 'completed', 82, 85, 100, 75, 90, 95, 70, 'Example Page', 1200, 450);

  const auditId = 1;

  // Insert issues with varying severity and categories
  const issueStmt = testDb.prepare(
    'INSERT INTO issues (audit_id, category, severity, code, message, details) VALUES (?, ?, ?, ?, ?, ?)'
  );

  issueStmt.run(auditId, 'meta', 'critical', 'MISSING_DESCRIPTION', 'Missing meta description tag', null);
  issueStmt.run(auditId, 'meta', 'info', 'MISSING_OG_IMAGE', 'Missing og:image tag', null);
  issueStmt.run(auditId, 'technical', 'warning', 'SLOW_RESPONSE', 'Page response time is slow', JSON.stringify({ responseTimeMs: 3500 }));
  issueStmt.run(auditId, 'image', 'warning', 'MISSING_ALT', 'Images missing alt text', JSON.stringify({ count: 3, images: ['img1.jpg', 'img2.jpg', 'img3.jpg'] }));
  issueStmt.run(auditId, 'content', 'critical', 'LOW_WORD_COUNT', 'Page has very low word count', JSON.stringify({ wordCount: 50 }));

  return auditId;
}

describe('GET /api/audits/[id]', () => {
  beforeEach(() => {
    testDb = createTestDb();
  });

  afterEach(() => {
    testDb.close();
  });

  it('should return audit detail with site, issues, and recommendations', async () => {
    const auditId = seedAuditWithIssues();

    const response = await GET(makeRequest(), makeParams(String(auditId)));
    const data = await response.json();

    expect(response.status).toBe(200);

    // Verify audit data
    expect(data.audit).toBeDefined();
    expect(data.audit.id).toBe(auditId);
    expect(data.audit.status).toBe('completed');
    expect(data.audit.overall_score).toBe(82);

    // Verify site data
    expect(data.site).toBeDefined();
    expect(data.site.url).toBe('https://example.com');
    expect(data.site.domain).toBe('example.com');

    // Verify issues
    expect(data.issues).toBeDefined();
    expect(data.issues.length).toBe(5);

    // Verify recommendations
    expect(data.recommendations).toBeDefined();
    expect(data.recommendations.length).toBeGreaterThan(0);
  });

  it('should return 404 for non-existent audit ID', async () => {
    const response = await GET(makeRequest(), makeParams('9999'));
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.error).toBe('Audit not found');
  });

  it('should return 400 for non-numeric ID', async () => {
    const response = await GET(makeRequest(), makeParams('abc'));
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.error).toBe('Invalid audit ID');
  });

  it('should return recommendations sorted by severity then category weight', async () => {
    seedAuditWithIssues();

    const response = await GET(makeRequest(), makeParams('1'));
    const data = await response.json();

    const recommendations = data.recommendations;

    // Critical issues should come first
    const criticalRecs = recommendations.filter((r: { severity: string }) => r.severity === 'critical');
    const warningRecs = recommendations.filter((r: { severity: string }) => r.severity === 'warning');
    const infoRecs = recommendations.filter((r: { severity: string }) => r.severity === 'info');

    // Verify severity ordering: all critical before warnings, all warnings before info
    if (criticalRecs.length > 0 && warningRecs.length > 0) {
      const lastCriticalPriority = Math.max(...criticalRecs.map((r: { priority: number }) => r.priority));
      const firstWarningPriority = Math.min(...warningRecs.map((r: { priority: number }) => r.priority));
      expect(lastCriticalPriority).toBeLessThan(firstWarningPriority);
    }

    if (warningRecs.length > 0 && infoRecs.length > 0) {
      const lastWarningPriority = Math.max(...warningRecs.map((r: { priority: number }) => r.priority));
      const firstInfoPriority = Math.min(...infoRecs.map((r: { priority: number }) => r.priority));
      expect(lastWarningPriority).toBeLessThan(firstInfoPriority);
    }

    // Verify within same severity, higher-weight categories come first
    // We have two critical issues: meta (weight 0.25) and content (weight 0.20)
    expect(criticalRecs[0].category).toBe('meta');
    expect(criticalRecs[1].category).toBe('content');
  });

  it('should include parsed JSON details in issues', async () => {
    seedAuditWithIssues();

    const response = await GET(makeRequest(), makeParams('1'));
    const data = await response.json();

    // Find the SLOW_RESPONSE issue which has JSON details
    const slowIssue = data.issues.find((i: { code: string }) => i.code === 'SLOW_RESPONSE');
    expect(slowIssue).toBeDefined();
    expect(slowIssue.details).toEqual({ responseTimeMs: 3500 });

    // Find the MISSING_ALT issue
    const altIssue = data.issues.find((i: { code: string }) => i.code === 'MISSING_ALT');
    expect(altIssue).toBeDefined();
    expect(altIssue.details).toEqual({ count: 3, images: ['img1.jpg', 'img2.jpg', 'img3.jpg'] });

    // Find issue with null details
    const descIssue = data.issues.find((i: { code: string }) => i.code === 'MISSING_DESCRIPTION');
    expect(descIssue).toBeDefined();
    expect(descIssue.details).toBeNull();
  });
});
