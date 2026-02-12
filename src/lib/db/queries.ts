import { getDb } from './index';
import type { Site, Audit, Issue, AnalyzerIssue, Comparison, ComparisonDetail, LlmInsights } from '@/types';

type AuditRow = Omit<Audit, 'llm_insights'> & { llm_insights: string | null };
type ComparisonRow = Omit<Comparison, 'llm_insights'> & { llm_insights: string | null };
type IssueRow = Omit<Issue, 'details'> & { details: string | null };

function parseJsonOrNull<T>(value: string | null): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function mapAuditRow(row: AuditRow): Audit {
  return {
    ...row,
    llm_insights: parseJsonOrNull<LlmInsights>(row.llm_insights),
  };
}

function mapComparisonRow(row: ComparisonRow): Comparison {
  return {
    ...row,
    llm_insights: parseJsonOrNull<LlmInsights>(row.llm_insights),
  };
}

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
  const row = db.prepare('SELECT * FROM audits WHERE id = ?').get(result.lastInsertRowid) as AuditRow;
  return mapAuditRow(row);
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

export function updateAuditLlmInsights(auditId: number, insights: LlmInsights | null): void {
  const db = getDb();
  db.prepare('UPDATE audits SET llm_insights = ? WHERE id = ?').run(
    insights ? JSON.stringify(insights) : null,
    auditId
  );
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
  const row = db.prepare('SELECT * FROM audits WHERE id = ?').get(auditId) as AuditRow | undefined;
  return row ? mapAuditRow(row) : undefined;
}

export function getIssuesByAuditId(auditId: number): Issue[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM issues WHERE audit_id = ? ORDER BY severity, category').all(auditId) as IssueRow[];
  return rows.map(row => ({
    ...row,
    details: parseJsonOrNull<Record<string, unknown>>(row.details),
  }));
}

export function getSiteById(siteId: number): Site | undefined {
  const db = getDb();
  return db.prepare('SELECT * FROM sites WHERE id = ?').get(siteId) as Site | undefined;
}

export function getRecentAudits(limit: number = 20, offset: number = 0): Audit[] {
  const db = getDb();
  const rows = db.prepare(
    'SELECT * FROM audits ORDER BY created_at DESC LIMIT ? OFFSET ?'
  ).all(limit, offset) as AuditRow[];
  return rows.map(mapAuditRow);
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
  const row = db.prepare('SELECT * FROM comparisons WHERE id = ?').get(result.lastInsertRowid) as ComparisonRow;
  return mapComparisonRow(row);
}

export function updateComparisonLlmInsights(comparisonId: number, insights: LlmInsights | null): void {
  const db = getDb();
  db.prepare('UPDATE comparisons SET llm_insights = ? WHERE id = ?').run(
    insights ? JSON.stringify(insights) : null,
    comparisonId
  );
}

export function getComparisonById(comparisonId: number): ComparisonDetail | undefined {
  const db = getDb();
  const comparisonRow = db.prepare('SELECT * FROM comparisons WHERE id = ?').get(comparisonId) as ComparisonRow | undefined;
  const comparison = comparisonRow ? mapComparisonRow(comparisonRow) : undefined;
  if (!comparison) return undefined;

  const yourAuditRow = db.prepare('SELECT * FROM audits WHERE id = ?').get(comparison.your_audit_id) as AuditRow;
  const competitorAuditRow = db.prepare('SELECT * FROM audits WHERE id = ?').get(comparison.competitor_audit_id) as AuditRow;
  const yourAudit = mapAuditRow(yourAuditRow);
  const competitorAudit = mapAuditRow(competitorAuditRow);

  return { ...comparison, yourAudit, competitorAudit };
}

export function getRecentComparisons(limit: number = 10): (Comparison & { your_url: string; competitor_url: string })[] {
  const db = getDb();
  const rows = db.prepare(`
    SELECT c.*, a1.url as your_url, a2.url as competitor_url
    FROM comparisons c
    JOIN audits a1 ON c.your_audit_id = a1.id
    JOIN audits a2 ON c.competitor_audit_id = a2.id
    ORDER BY c.created_at DESC
    LIMIT ?
  `).all(limit) as Array<ComparisonRow & { your_url: string; competitor_url: string }>;

  return rows.map(row => ({
    ...mapComparisonRow(row),
    your_url: row.your_url,
    competitor_url: row.competitor_url,
  }));
}
