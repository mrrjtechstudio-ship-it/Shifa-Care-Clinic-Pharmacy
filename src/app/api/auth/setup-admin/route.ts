import { NextResponse } from 'next/server';
import { getDb } from '../../../../db';
import {
  hashPassword,
  isAdminConfigured,
  rowToAppUser,
  signSessionToken,
  type DbUserRow,
} from '../../../../lib/auth';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const displayName =
      typeof body.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim()
        : 'Dr. Tariq Rahman';

    if (!email || !email.includes('@') || password.length < 8) {
      return NextResponse.json(
        { error: 'Valid email and password (minimum 8 characters) are required.' },
        { status: 400 }
      );
    }

    const db = getDb();
    db.exec('BEGIN IMMEDIATE');
    try {
      if (isAdminConfigured(db)) {
        db.exec('ROLLBACK');
        return NextResponse.json(
          { error: 'Doctor Admin account is already configured.' },
          { status: 403 }
        );
      }

      const existingEmail = db
        .prepare('SELECT id FROM users WHERE email = ?')
        .get(email) as { id: string } | undefined;
      if (existingEmail) {
        db.exec('ROLLBACK');
        return NextResponse.json(
          { error: 'An account with this email already exists.' },
          { status: 409 }
        );
      }

      const id = 'admin-doctor-01';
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
         VALUES (?, ?, ?, ?, 'admin', ?, 1, ?, ?, ?)`
      ).run(id, email, '+8801711004829', displayName, hashPassword(password), permissionsJson, now, now);

      const created = db
        .prepare(
          'SELECT id, email, phone, display_name, role, active, permissions_json FROM users WHERE id = ?'
        )
        .get(id) as unknown as DbUserRow;

      db.exec('COMMIT');

      const token = signSessionToken({ id: created.id, role: created.role, email: created.email });
      return NextResponse.json({ user: rowToAppUser(created), token }, { status: 201 });
    } catch (innerErr) {
      db.exec('ROLLBACK');
      throw innerErr;
    }
  } catch (err) {
    console.error('POST /api/auth/setup-admin failed:', err);
    return NextResponse.json({ error: 'Failed to configure admin account.' }, { status: 500 });
  }
}
