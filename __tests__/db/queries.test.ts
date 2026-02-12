import Database from 'better-sqlite3';
import { initializeDatabase } from '@/lib/db/schema';

// Mock getDb to return our in-memory database
let testDb: Database.Database;

jest.mock('@/lib/db/index', () => ({
  getDb: () => testDb,
}));

import {
  findOrCreateSite,
  createAudit,
  updateAuditRunning,
  updateAuditCompleted,
  updateAuditFailed,
  insertIssues,
  getAuditById,
  getIssuesByAuditId,
  getSiteById,
  getRecentAudits,
  getAuditCount,
} from '@/lib/db/queries';

import type { AnalyzerIssue } from '@/types';

beforeEach(() => {
  testDb = new Database(':memory:');
  testDb.pragma('foreign_keys = ON');
  initializeDatabase(testDb);
});

afterEach(() => {
  testDb.close();
});

describe('findOrCreateSite', () => {
  it('should create a new site and return it', () => {
    const site = findOrCreateSite('https://example.com', 'example.com');
    expect(site).toBeDefined();
    expect(site.id).toBe(1);
    expect(site.url).toBe('https://example.com');
    expect(site.domain).toBe('example.com');
    expect(site.created_at).toBeDefined();
  });

  it('should return the existing site on duplicate URL', () => {
    const first = findOrCreateSite('https://example.com', 'example.com');
    const second = findOrCreateSite('https://example.com', 'example.com');
    expect(second.id).toBe(first.id);
    expect(second.url).toBe(first.url);
  });

  it('should create separate sites for different URLs', () => {
    const site1 = findOrCreateSite('https://example.com', 'example.com');
    const site2 = findOrCreateSite('https://other.com', 'other.com');
    expect(site1.id).not.toBe(site2.id);
  });
});

describe('createAudit', () => {
  it('should create an audit with pending status and correct site_id', () => {
    const site = findOrCreateSite('https://example.com', 'example.com');
    const audit = createAudit(site.id, 'https://example.com/page');
    expect(audit).toBeDefined();
    expect(audit.id).toBe(1);
    expect(audit.site_id).toBe(site.id);
    expect(audit.url).toBe('https://example.com/page');
    expect(audit.status).toBe('pending');
    expect(audit.overall_score).toBeNull();
    expect(audit.created_at).toBeDefined();
  });
});

describe('updateAuditRunning', () => {
  it('should change status to running', () => {
    const site = findOrCreateSite('https://example.com', 'example.com');
    const audit = createAudit(site.id, 'https://example.com');
    updateAuditRunning(audit.id);

    const updated = getAuditById(audit.id);
    expect(updated).toBeDefined();
    expect(updated!.status).toBe('running');
  });
});

describe('updateAuditCompleted', () => {
  it('should persist all 7 scores, page title, word count, response time, and set completed_at', () => {
    const site = findOrCreateSite('https://example.com', 'example.com');
    const audit = createAudit(site.id, 'https://example.com');

    const scores = {
      overall: 85,
      meta: 90,
      heading: 80,
      content: 75,
      image: 95,
      link: 88,
      technical: 92,
    };

    updateAuditCompleted(audit.id, scores, 'Test Page', 1500, 320);

    const updated = getAuditById(audit.id);
    expect(updated).toBeDefined();
    expect(updated!.status).toBe('completed');
    expect(updated!.overall_score).toBe(85);
    expect(updated!.meta_score).toBe(90);
    expect(updated!.heading_score).toBe(80);
    expect(updated!.content_score).toBe(75);
    expect(updated!.image_score).toBe(95);
    expect(updated!.link_score).toBe(88);
    expect(updated!.technical_score).toBe(92);
    expect(updated!.page_title).toBe('Test Page');
    expect(updated!.word_count).toBe(1500);
    expect(updated!.response_time_ms).toBe(320);
    expect(updated!.completed_at).toBeDefined();
    expect(updated!.completed_at).not.toBeNull();
  });
});

describe('updateAuditFailed', () => {
  it('should set status to failed with error message and completed_at', () => {
    const site = findOrCreateSite('https://example.com', 'example.com');
    const audit = createAudit(site.id, 'https://example.com');

    updateAuditFailed(audit.id, 'Connection timeout');

    const updated = getAuditById(audit.id);
    expect(updated).toBeDefined();
    expect(updated!.status).toBe('failed');
    expect(updated!.error_message).toBe('Connection timeout');
    expect(updated!.completed_at).not.toBeNull();
  });
});

describe('insertIssues', () => {
  it('should bulk insert issues in a transaction', () => {
    const site = findOrCreateSite('https://example.com', 'example.com');
    const audit = createAudit(site.id, 'https://example.com');

    const issues: AnalyzerIssue[] = [
      { category: 'meta', severity: 'critical', code: 'MISSING_TITLE', message: 'Page has no title tag' },
      { category: 'image', severity: 'warning', code: 'MISSING_ALT', message: 'Image missing alt text' },
    ];

    insertIssues(audit.id, issues);

    const rows = getIssuesByAuditId(audit.id);
    expect(rows).toHaveLength(2);
  });

  it('should handle JSON details serialization', () => {
    const site = findOrCreateSite('https://example.com', 'example.com');
    const audit = createAudit(site.id, 'https://example.com');

    const issues: AnalyzerIssue[] = [
      {
        category: 'meta',
        severity: 'warning',
        code: 'LONG_TITLE',
        message: 'Title too long',
        details: { length: 75, maxLength: 60 },
      },
    ];

    insertIssues(audit.id, issues);

    const rows = getIssuesByAuditId(audit.id);
    expect(rows).toHaveLength(1);
    expect(rows[0].details).toEqual({ length: 75, maxLength: 60 });
  });

  it('should handle empty array without errors', () => {
    const site = findOrCreateSite('https://example.com', 'example.com');
    const audit = createAudit(site.id, 'https://example.com');

    insertIssues(audit.id, []);

    const rows = getIssuesByAuditId(audit.id);
    expect(rows).toHaveLength(0);
  });
});

describe('getAuditById', () => {
  it('should return the audit when it exists', () => {
    const site = findOrCreateSite('https://example.com', 'example.com');
    const audit = createAudit(site.id, 'https://example.com');

    const found = getAuditById(audit.id);
    expect(found).toBeDefined();
    expect(found!.id).toBe(audit.id);
  });

  it('should return undefined for non-existent ID', () => {
    const found = getAuditById(99999);
    expect(found).toBeUndefined();
  });
});

describe('getIssuesByAuditId', () => {
  it('should return issues sorted by severity then category', () => {
    const site = findOrCreateSite('https://example.com', 'example.com');
    const audit = createAudit(site.id, 'https://example.com');

    const issues: AnalyzerIssue[] = [
      { category: 'meta', severity: 'warning', code: 'SHORT_TITLE', message: 'Title too short' },
      { category: 'image', severity: 'critical', code: 'NO_ALT', message: 'Missing alt' },
      { category: 'content', severity: 'info', code: 'LOW_WORDS', message: 'Low word count' },
    ];

    insertIssues(audit.id, issues);

    const rows = getIssuesByAuditId(audit.id);
    expect(rows).toHaveLength(3);
    // ORDER BY severity, category — alphabetical on severity column:
    // "critical" < "info" < "warning"
    expect(rows[0].severity).toBe('critical');
    expect(rows[1].severity).toBe('info');
    expect(rows[2].severity).toBe('warning');
  });

  it('should parse JSON details back to objects', () => {
    const site = findOrCreateSite('https://example.com', 'example.com');
    const audit = createAudit(site.id, 'https://example.com');

    const issues: AnalyzerIssue[] = [
      {
        category: 'link',
        severity: 'warning',
        code: 'BROKEN_LINK',
        message: 'Broken link found',
        details: { href: 'https://example.com/404', statusCode: 404 },
      },
    ];

    insertIssues(audit.id, issues);

    const rows = getIssuesByAuditId(audit.id);
    expect(rows[0].details).toEqual({ href: 'https://example.com/404', statusCode: 404 });
    expect(typeof rows[0].details).toBe('object');
  });
});

describe('getSiteById', () => {
  it('should return the site when it exists', () => {
    const site = findOrCreateSite('https://example.com', 'example.com');
    const found = getSiteById(site.id);
    expect(found).toBeDefined();
    expect(found!.url).toBe('https://example.com');
  });

  it('should return undefined for non-existent ID', () => {
    const found = getSiteById(99999);
    expect(found).toBeUndefined();
  });
});

describe('getRecentAudits', () => {
  it('should return audits ordered by created_at DESC', () => {
    const site = findOrCreateSite('https://example.com', 'example.com');
    const audit1 = createAudit(site.id, 'https://example.com/page1');
    const audit2 = createAudit(site.id, 'https://example.com/page2');
    const audit3 = createAudit(site.id, 'https://example.com/page3');

    const audits = getRecentAudits();
    expect(audits).toHaveLength(3);
    // Most recently created (highest id) should be first
    expect(audits[0].id).toBe(audit3.id);
    expect(audits[1].id).toBe(audit2.id);
    expect(audits[2].id).toBe(audit1.id);
  });

  it('should respect limit parameter', () => {
    const site = findOrCreateSite('https://example.com', 'example.com');
    createAudit(site.id, 'https://example.com/page1');
    createAudit(site.id, 'https://example.com/page2');
    createAudit(site.id, 'https://example.com/page3');

    const audits = getRecentAudits(2);
    expect(audits).toHaveLength(2);
  });

  it('should respect offset parameter', () => {
    const site = findOrCreateSite('https://example.com', 'example.com');
    createAudit(site.id, 'https://example.com/page1');
    createAudit(site.id, 'https://example.com/page2');
    createAudit(site.id, 'https://example.com/page3');

    const audits = getRecentAudits(20, 1);
    expect(audits).toHaveLength(2);
  });
});

describe('getAuditCount', () => {
  it('should return 0 when no audits exist', () => {
    expect(getAuditCount()).toBe(0);
  });

  it('should return the correct count', () => {
    const site = findOrCreateSite('https://example.com', 'example.com');
    createAudit(site.id, 'https://example.com/page1');
    createAudit(site.id, 'https://example.com/page2');
    expect(getAuditCount()).toBe(2);
  });
});
