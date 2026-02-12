import { getDb } from './index';
import type { Site, Audit, Issue, AnalyzerIssue, Comparison, ComparisonDetail } from '@/types';

export function findOrCreateSite(url: string, domain: string): Site {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM sites WHERE url = ?').get(url) as Site | undefined;
  if (existing) return existing;

  const result = db.prepare('INSERT INTO sites (url, domain) VALUES (?, ?)').run(url, domain);
  return db.prepare('SELECT * FROM sites WHERE id = ?').get(result.lastInsertRowid) as Site;
}

export function createAudit(siteId: number, url: string): Audit {
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO audits (site_id, url, status) VALUES (?, ?, ?)'
  ).run(siteId, url, 'pending');
  return db.prepare('SELECT * FROM audits WHERE id = ?').get(result.lastInsertRowid) as Audit;
}

export function updateAuditRunning(auditId: number): void {
  const db = getDb();
  db.prepare("UPDATE audits SET status = 'running' WHERE id = ?").run(auditId);
}

export function updateAuditCompleted(
  auditId: number,
  scores: {
    overall: number;
    meta: number;
    heading: number;
    content: number;
    image: number;
    link: number;
    technical: number;
  },
  pageTitle: string | null,
  wordCount: number | null,
  responseTimeMs: number | null
): void {
  const db = getDb();
  db.prepare(`
    UPDATE audits SET
      status = 'completed',
      overall_score = ?,
      meta_score = ?,
      heading_score = ?,
      content_score = ?,
      image_score = ?,
      link_score = ?,
      technical_score = ?,
      page_title = ?,
      word_count = ?,
      response_time_ms = ?,
      completed_at = datetime('now')
    WHERE id = ?
  `).run(
    scores.overall,
    scores.meta,
    scores.heading,
    scores.content,
    scores.image,
    scores.link,
    scores.technical,
    pageTitle,
    wordCount,
    responseTimeMs,
    auditId
  );
}

export function updateAuditFailed(auditId: number, errorMessage: string): void {
  const db = getDb();
  db.prepare(`
    UPDATE audits SET
      status = 'failed',
      error_message = ?,
      completed_at = datetime('now')
    WHERE id = ?
  `).run(errorMessage, auditId);
}

export function insertIssues(auditId: number, issues: AnalyzerIssue[]): void {
  const db = getDb();
  const stmt = db.prepare(
    'INSERT INTO issues (audit_id, category, severity, code, message, details) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const insertMany = db.transaction((items: AnalyzerIssue[]) => {
    for (const issue of items) {
      stmt.run(
        auditId,
        issue.category,
        issue.severity,
        issue.code,
        issue.message,
        issue.details ? JSON.stringify(issue.details) : null
      );
    }
  });
  insertMany(issues);
}

export function getAuditById(auditId: number): Audit | undefined {
  const db = getDb();
  return db.prepare('SELECT * FROM audits WHERE id = ?').get(auditId) as Audit | undefined;
}

export function getIssuesByAuditId(auditId: number): Issue[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM issues WHERE audit_id = ? ORDER BY severity, category').all(auditId) as (Issue & { details: string | null })[];
  return rows.map(row => ({
    ...row,
    details: row.details ? JSON.parse(row.details as string) : null,
  }));
}

export function getSiteById(siteId: number): Site | undefined {
  const db = getDb();
  return db.prepare('SELECT * FROM sites WHERE id = ?').get(siteId) as Site | undefined;
}

export function getRecentAudits(limit: number = 20, offset: number = 0): Audit[] {
  const db = getDb();
  return db.prepare(
    'SELECT * FROM audits ORDER BY created_at DESC LIMIT ? OFFSET ?'
  ).all(limit, offset) as Audit[];
}

export function getAuditCount(): number {
  const db = getDb();
  const row = db.prepare('SELECT COUNT(*) as count FROM audits').get() as { count: number };
  return row.count;
}

export function createComparison(yourAuditId: number, competitorAuditId: number, overallDiff: number): Comparison {
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO comparisons (your_audit_id, competitor_audit_id, overall_diff) VALUES (?, ?, ?)'
  ).run(yourAuditId, competitorAuditId, overallDiff);
  return db.prepare('SELECT * FROM comparisons WHERE id = ?').get(result.lastInsertRowid) as Comparison;
}

export function getComparisonById(comparisonId: number): ComparisonDetail | undefined {
  const db = getDb();
  const comparison = db.prepare('SELECT * FROM comparisons WHERE id = ?').get(comparisonId) as Comparison | undefined;
  if (!comparison) return undefined;

  const yourAudit = db.prepare('SELECT * FROM audits WHERE id = ?').get(comparison.your_audit_id) as Audit;
  const competitorAudit = db.prepare('SELECT * FROM audits WHERE id = ?').get(comparison.competitor_audit_id) as Audit;

  return { ...comparison, yourAudit, competitorAudit };
}

export function getRecentComparisons(limit: number = 10): (Comparison & { your_url: string; competitor_url: string })[] {
  const db = getDb();
  return db.prepare(`
    SELECT c.*, a1.url as your_url, a2.url as competitor_url
    FROM comparisons c
    JOIN audits a1 ON c.your_audit_id = a1.id
    JOIN audits a2 ON c.competitor_audit_id = a2.id
    ORDER BY c.created_at DESC
    LIMIT ?
  `).all(limit) as (Comparison & { your_url: string; competitor_url: string })[];
}
