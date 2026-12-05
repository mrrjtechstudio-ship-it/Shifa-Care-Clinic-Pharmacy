import { NextResponse } from 'next/server';
import { getDb } from '../../../../db';
import {
  hashPassword,
  rowToAppUser,
  signSessionToken,
  verifyPassword,
  type DbUserRow,
} from '../../../../lib/auth';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const db = getDb();
    const envAdminPass = process.env.SEED_ADMIN_PASSWORD?.trim();
    const envAdminEmail = (
      process.env.SEED_ADMIN_EMAIL?.trim() || 'admin@shifacareclinic.com'
    ).toLowerCase();

    // Environment-configured admin password always takes precedence if set
    if (envAdminPass && email === envAdminEmail && password === envAdminPass) {
      const now = new Date().toISOString();
      const permissionsJson = JSON.stringify({
        inventory: true,
        orders: true,
        appointments: true,
        pos: true,
        reports: true,
        settings: true,
      });
      db.prepare(
        `INSERT INTO users (id, email, phone, display_name, role, password_hash, active, permissions_json, created_at, updated_at)
         VALUES ('admin-doctor-01', ?, '+8801711004829', 'Dr. Tariq Rahman', 'admin', ?, 1, ?, ?, ?)
         ON CONFLICT(email) DO UPDATE SET
           role = 'admin',
           active = 1,
           password_hash = excluded.password_hash,
           updated_at = excluded.updated_at`
      ).run(envAdminEmail, hashPassword(envAdminPass), permissionsJson, now, now);
    }

    const row = db
      .prepare(
        'SELECT id, email, phone, display_name, role, active, permissions_json, password_hash FROM users WHERE email = ?'
      )
      .get(email) as unknown as (DbUserRow & { password_hash: string }) | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    if (row.active !== 1) {
      return NextResponse.json({ error: 'Account is deactivated.' }, { status: 403 });
    }

    const token = signSessionToken({ id: row.id, role: row.role, email: row.email });
    return NextResponse.json({ user: rowToAppUser(row), token });
  } catch (err) {
    console.error('POST /api/auth/login failed:', err);
    return NextResponse.json({ error: 'Sign-in failed.' }, { status: 500 });
  }
}
