import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export function resolveSqliteFilePath(): string {
  const raw = process.env.DATABASE_URL?.trim() || './data/shifa-care.db';
  const cleaned = raw.startsWith('file:') ? raw.slice('file:'.length) : raw;
  return path.isAbsolute(cleaned)
    ? cleaned
    : path.resolve(/*turbopackIgnore: true*/ process.cwd(), cleaned);
}

export function applyMigrations(db: DatabaseSync): string[] {
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const migrationsDir = path.join(process.cwd(), 'src', 'db', 'migrations');
  if (!fs.existsSync(migrationsDir)) {
    return [];
  }

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const applied: string[] = [];
  const checkStmt = db.prepare('SELECT id FROM schema_migrations WHERE id = ?');
  const markStmt = db.prepare('INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)');

  for (const file of files) {
    const existing = checkStmt.get(file) as { id: string } | undefined;
    if (existing) continue;
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    db.exec('BEGIN');
    try {
      db.exec(sql);
      markStmt.run(file, new Date().toISOString());
      db.exec('COMMIT');
      applied.push(file);
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }
  return applied;
}

const isDirectRun =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1]?.endsWith('migrate.ts');

if (isDirectRun) {
  const dotenv = await import('dotenv');
  dotenv.config();
  const dbPath = resolveSqliteFilePath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  const ran = applyMigrations(db);
  console.log(
    ran.length > 0
      ? `Applied SQLite migrations to ${dbPath}: ${ran.join(', ')}`
      : `Database schema up to date at ${dbPath}`
  );
  db.close();
}
