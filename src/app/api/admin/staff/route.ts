import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb } from '../../../../db';
import { hashPassword, requireAuth, rowToStaffAccount, type DbUserRow } from '../../../../lib/auth';

export async function GET(req: Request) {
  try {
    const db = getDb();
    const auth = requireAuth(req, db, ['admin']);
    if (auth.errorResponse) return auth.errorResponse;

    const rows = db
      .prepare(
        "SELECT id, email, phone, display_name, role, active, permissions_json FROM users WHERE role IN ('admin', 'staff') ORDER BY role ASC, display_name ASC"
      )
      .all() as unknown as DbUserRow[];

    return NextResponse.json({ staff: rows.map(rowToStaffAccount) });
  } catch (err) {
    console.error('GET /api/admin/staff failed:', err);
    return NextResponse.json({ error: 'Failed to load staff accounts.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const db = getDb();
    const auth = requireAuth(req, db, ['admin']);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await req.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const role = body.role === 'admin' ? 'admin' : 'staff';
    const permissions = body.permissions || {
      inventory: true,
      orders: true,
      appointments: true,
      pos: true,
      reports: role === 'admin',
      settings: role === 'admin',
    };

    if (!name || !email || !email.includes('@')) {
      return NextResponse.json({ error: 'Valid staff name and email are required.' }, { status: 400 });
    }

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as
      | { id: string }
      | undefined;

    if (!existing && password.length < 6) {
      return NextResponse.json(
        { error: 'A password of at least 6 characters is required for new staff.' },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const id = existing?.id || `staff-${crypto.randomUUID().slice(0, 8)}`;
    const permissionsJson = JSON.stringify(permissions);

    if (existing) {
      db.prepare(
        'UPDATE users SET display_name = ?, role = ?, permissions_json = ?, active = ?, updated_at = ? WHERE id = ?'
      ).run(name, role, permissionsJson, body.active === false ? 0 : 1, now, id);
    } else {
      db.prepare(
        `INSERT INTO users (id, email, phone, display_name, role, password_hash, active, permissions_json, created_at, updated_at)
         VALUES (?, ?, '', ?, ?, ?, 1, ?, ?, ?)`
      ).run(id, email, name, role, hashPassword(password), permissionsJson, now, now);
    }

    const saved = db
      .prepare(
        'SELECT id, email, phone, display_name, role, active, permissions_json FROM users WHERE id = ?'
      )
      .get(id) as unknown as DbUserRow;

    return NextResponse.json({ member: rowToStaffAccount(saved) }, { status: existing ? 200 : 201 });
  } catch (err) {
    console.error('POST /api/admin/staff failed:', err);
    return NextResponse.json({ error: 'Failed to save staff account.' }, { status: 500 });
  }
}
