import { NextResponse } from 'next/server';
import { getDb } from '../../../../db';
import { rowToAddress } from '../../../../db/mappers';
import { requireAuth } from '../../../../lib/auth';

export async function GET(req: Request) {
  try {
    const db = getDb();
    const auth = requireAuth(req, db);
    if (auth.errorResponse) return auth.errorResponse;

    const addresses = (
      db
        .prepare('SELECT * FROM saved_addresses WHERE patient_uid = ?')
        .all(auth.user.uid) as Record<string, unknown>[]
    ).map(rowToAddress);

    return NextResponse.json({ user: auth.user, addresses });
  } catch (err) {
    console.error('GET /api/auth/me failed:', err);
    return NextResponse.json({ error: 'Failed to load profile.' }, { status: 500 });
  }
}
