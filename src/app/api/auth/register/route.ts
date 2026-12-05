import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb } from '../../../../db';
import {
  hashPassword,
  rowToAppUser,
  signSessionToken,
  type DbUserRow,
} from '../../../../lib/auth';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';

    if (!displayName || !email || !email.includes('@') || password.length < 6) {
      return NextResponse.json(
        { error: 'Full name, valid email, and password (6+ characters) are required.' },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists.' },
        { status: 409 }
      );
    }

    const id = `pat-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);

    db.prepare(
      `INSERT INTO users (id, email, phone, display_name, role, password_hash, active, permissions_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'patient', ?, 1, '{}', ?, ?)`
    ).run(id, email, phone, displayName, passwordHash, now, now);

    const created = db
      .prepare(
        'SELECT id, email, phone, display_name, role, active, permissions_json FROM users WHERE id = ?'
      )
      .get(id) as unknown as DbUserRow;

    const token = signSessionToken({ id: created.id, role: created.role, email: created.email });
    return NextResponse.json({ user: rowToAppUser(created), token }, { status: 201 });
  } catch (err) {
    console.error('POST /api/auth/register failed:', err);
    return NextResponse.json({ error: 'Registration failed.' }, { status: 500 });
  }
}
