import Database from 'better-sqlite3';
import path from 'path';
import { initializeDatabase } from './schema';

const DB_PATH = path.join(process.cwd(), 'data', 'charlie.db');

function createDatabase(): Database.Database {
  const db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  initializeDatabase(db);
  return db;
}

// Use globalThis to preserve DB across HMR in development
const globalForDb = globalThis as unknown as { __charlie_db?: Database.Database };

export function getDb(): Database.Database {
  if (!globalForDb.__charlie_db) {
    globalForDb.__charlie_db = createDatabase();
  }
  return globalForDb.__charlie_db;
}
