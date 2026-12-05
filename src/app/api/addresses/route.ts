import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb } from '../../../db';
import { rowToAddress } from '../../../db/mappers';
import { requireAuth } from '../../../lib/auth';

export async function GET(req: Request) {
  try {
    const db = getDb();
    const auth = requireAuth(req, db);
    if (auth.errorResponse) return auth.errorResponse;

    const rows = db
      .prepare('SELECT * FROM saved_addresses WHERE patient_uid = ?')
      .all(auth.user.uid) as Record<string, unknown>[];
    return NextResponse.json({ addresses: rows.map(rowToAddress) });
  } catch (err) {
    console.error('GET /api/addresses failed:', err);
    return NextResponse.json({ error: 'Failed to load addresses.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const db = getDb();
    const auth = requireAuth(req, db);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await req.json();
    const label = typeof body.label === 'string' && body.label.trim() ? body.label.trim() : 'Home';
    const recipientName =
      typeof body.recipientName === 'string' && body.recipientName.trim()
        ? body.recipientName.trim()
        : auth.user.displayName;
    const phone =
      typeof body.phone === 'string' && body.phone.trim() ? body.phone.trim() : auth.user.phone;
    const street = typeof body.street === 'string' ? body.street.trim() : '';
    const city = typeof body.city === 'string' ? body.city.trim() : 'Dhaka';
    const postalCode = typeof body.postalCode === 'string' ? body.postalCode.trim() : '';
    const isDefault = Boolean(body.isDefault);

    if (!street || !phone) {
      return NextResponse.json({ error: 'Street address and phone are required.' }, { status: 400 });
    }

    const id = `addr-${crypto.randomUUID().slice(0, 8)}`;
    if (isDefault) {
      db.prepare('UPDATE saved_addresses SET is_default = 0 WHERE patient_uid = ?').run(
        auth.user.uid
      );
    }

    db.prepare(
      `INSERT INTO saved_addresses (id, patient_uid, label, recipient_name, phone, street, city, postal_code, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, auth.user.uid, label, recipientName, phone, street, city, postalCode, isDefault ? 1 : 0);

    const created = db
      .prepare('SELECT * FROM saved_addresses WHERE id = ?')
      .get(id) as Record<string, unknown>;
    return NextResponse.json({ address: rowToAddress(created) }, { status: 201 });
  } catch (err) {
    console.error('POST /api/addresses failed:', err);
    return NextResponse.json({ error: 'Failed to save address.' }, { status: 500 });
  }
}
