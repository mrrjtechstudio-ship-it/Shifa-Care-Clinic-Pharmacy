import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { applyMigrations, resolveSqliteFilePath } from './migrate.ts';
import { ensureCatalogSeeded } from './seed.ts';

declare global {
  var _shifaSqliteDb: DatabaseSync | undefined;
}

export function getDb(): DatabaseSync {
  if (!global._shifaSqliteDb) {
    const dbPath = resolveSqliteFilePath();
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    const db = new DatabaseSync(dbPath);
    applyMigrations(db);
    ensureCatalogSeeded(db);
    global._shifaSqliteDb = db;
  }
  return global._shifaSqliteDb;
}
