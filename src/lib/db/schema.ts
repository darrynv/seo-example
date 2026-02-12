import Database from 'better-sqlite3';

export function initializeDatabase(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS sites (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      url TEXT NOT NULL UNIQUE,
      domain TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      site_id INTEGER NOT NULL,
      url TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      overall_score INTEGER,
      meta_score INTEGER,
      heading_score INTEGER,
      content_score INTEGER,
      image_score INTEGER,
      link_score INTEGER,
      technical_score INTEGER,
      page_title TEXT,
      word_count INTEGER,
      response_time_ms INTEGER,
      error_message TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT,
      FOREIGN KEY (site_id) REFERENCES sites(id)
    );

    CREATE TABLE IF NOT EXISTS issues (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      audit_id INTEGER NOT NULL,
      category TEXT NOT NULL,
      severity TEXT NOT NULL,
      code TEXT NOT NULL,
      message TEXT NOT NULL,
      details TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (audit_id) REFERENCES audits(id)
    );

    CREATE TABLE IF NOT EXISTS comparisons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      your_audit_id INTEGER NOT NULL,
      competitor_audit_id INTEGER NOT NULL,
      overall_diff REAL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (your_audit_id) REFERENCES audits(id),
      FOREIGN KEY (competitor_audit_id) REFERENCES audits(id)
    );

    CREATE INDEX IF NOT EXISTS idx_audits_site_id ON audits(site_id);
    CREATE INDEX IF NOT EXISTS idx_audits_created_at ON audits(created_at);
    CREATE INDEX IF NOT EXISTS idx_issues_audit_id ON issues(audit_id);
    CREATE INDEX IF NOT EXISTS idx_comparisons_created_at ON comparisons(created_at);
  `);
}
