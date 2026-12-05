import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { applyMigrations } from '../db/migrate';
import { seedCatalogAndSampleData } from '../db/seed';
import {
  hashPassword,
  isAdminConfigured,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from './auth';

test('scrypt password hashing and verification', () => {
  const hash = hashPassword('ClinicPass#2026');
  assert.ok(hash.includes(':'));
  assert.equal(verifyPassword('ClinicPass#2026', hash), true);
  assert.equal(verifyPassword('WrongPass', hash), false);
});

test('HMAC session token signs and verifies role payload', () => {
  const token = signSessionToken({
    id: 'usr-123',
    role: 'staff',
    email: 'pharmacist@shifacareclinic.com',
  });
  const payload = verifySessionToken(token);
  assert.ok(payload);
  assert.equal(payload.sub, 'usr-123');
  assert.equal(payload.role, 'staff');
  assert.equal(verifySessionToken(`${token}tampered`), null);
});

test('SQLite migration and idempotent seed script populate tables', () => {
  const db = new DatabaseSync(':memory:');
  const firstRun = applyMigrations(db);
  assert.ok(firstRun.includes('0001_initial.sql'));

  const secondRun = applyMigrations(db);
  assert.equal(secondRun.length, 0);

  seedCatalogAndSampleData(db);
  seedCatalogAndSampleData(db); // idempotent second call

  const medCount = (db.prepare('SELECT COUNT(*) as cnt FROM medicines').get() as { cnt: number }).cnt;
  const srvCount = (db.prepare('SELECT COUNT(*) as cnt FROM services').get() as { cnt: number }).cnt;
  assert.equal(medCount, 20);
  assert.equal(srvCount, 5);
  assert.equal(isAdminConfigured(db), Boolean(process.env.SEED_ADMIN_PASSWORD));
  db.close();
});
