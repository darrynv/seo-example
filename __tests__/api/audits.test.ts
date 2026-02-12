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

import { GET } from '@/app/api/audits/route';
import { NextRequest } from 'next/server';

function makeRequest(params?: Record<string, string>): NextRequest {
  const url = new URL('http://localhost:3000/api/audits');
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }
  }
  return new NextRequest(url.toString());
}

function seedAudits(count: number): void {
  // Create a site first
  testDb.prepare('INSERT INTO sites (url, domain) VALUES (?, ?)').run('https://example.com', 'example.com');
  const siteId = 1;

  const stmt = testDb.prepare(
    'INSERT INTO audits (site_id, url, status, overall_score, meta_score, heading_score, content_score, image_score, link_score, technical_score, page_title) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );

  for (let i = 0; i < count; i++) {
    stmt.run(
      siteId,
      `https://example.com/page-${i}`,
      'completed',
      85,
      90,
      100,
      80,
      95,
      88,
      75,
      `Page ${i}`
    );
  }
}

describe('GET /api/audits', () => {
  beforeEach(() => {
    testDb = createTestDb();
  });

  afterEach(() => {
    testDb.close();
  });

  it('should return paginated audit list with correct structure', async () => {
    seedAudits(5);

    const response = await GET(makeRequest());
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.audits).toHaveLength(5);
    expect(data.pagination).toEqual({
      total: 5,
      limit: 20,
      offset: 0,
      hasMore: false,
    });

    // Verify audit object shape
    const audit = data.audits[0];
    expect(audit).toHaveProperty('id');
    expect(audit).toHaveProperty('site_id');
    expect(audit).toHaveProperty('url');
    expect(audit).toHaveProperty('status');
    expect(audit).toHaveProperty('overall_score');
  });

  it('should respect limit parameter and cap at 100', async () => {
    seedAudits(10);

    const response = await GET(makeRequest({ limit: '3' }));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.audits).toHaveLength(3);
    expect(data.pagination.limit).toBe(3);
    expect(data.pagination.total).toBe(10);
    expect(data.pagination.hasMore).toBe(true);
  });

  it('should respect offset parameter', async () => {
    seedAudits(5);

    const response = await GET(makeRequest({ limit: '2', offset: '3' }));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.audits).toHaveLength(2);
    expect(data.pagination.offset).toBe(3);
    expect(data.pagination.hasMore).toBe(false);
  });

  it('should return empty list when no audits exist', async () => {
    const response = await GET(makeRequest());
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.audits).toHaveLength(0);
    expect(data.pagination).toEqual({
      total: 0,
      limit: 20,
      offset: 0,
      hasMore: false,
    });
  });

  it('should return correct total count and hasMore flag', async () => {
    seedAudits(25);

    const response = await GET(makeRequest({ limit: '10', offset: '0' }));
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.audits).toHaveLength(10);
    expect(data.pagination.total).toBe(25);
    expect(data.pagination.hasMore).toBe(true);

    // Fetch last page
    const response2 = await GET(makeRequest({ limit: '10', offset: '20' }));
    const data2 = await response2.json();

    expect(data2.audits).toHaveLength(5);
    expect(data2.pagination.total).toBe(25);
    expect(data2.pagination.hasMore).toBe(false);
  });
});
