import { NextResponse } from 'next/server';
import { getDb } from '../../../db';
import { rowToNotification } from '../../../db/mappers';
import { requireAuth } from '../../../lib/auth';

export async function GET(req: Request) {
  try {
    const db = getDb();
    const auth = requireAuth(req, db, ['admin', 'staff']);
    if (auth.errorResponse) return auth.errorResponse;

    const rows = db
      .prepare('SELECT * FROM notification_events ORDER BY created_at DESC LIMIT 50')
      .all() as Record<string, unknown>[];
    return NextResponse.json({ notifications: rows.map(rowToNotification) });
  } catch (err) {
    console.error('GET /api/notifications failed:', err);
    return NextResponse.json({ error: 'Failed to load notifications.' }, { status: 500 });
  }
}
