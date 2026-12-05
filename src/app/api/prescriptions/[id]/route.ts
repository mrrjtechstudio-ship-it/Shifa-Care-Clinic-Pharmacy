import { NextResponse } from 'next/server';
import { getDb } from '../../../../db';
import { rowToPrescription } from '../../../../db/mappers';
import { requireAuth } from '../../../../lib/auth';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const db = getDb();
    const auth = requireAuth(req, db, ['admin', 'staff']);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    const body = await req.json();
    const status = body.status === 'approved' ? 'approved' : body.status === 'rejected' ? 'rejected' : null;
    if (!status) {
      return NextResponse.json({ error: 'Invalid review status.' }, { status: 400 });
    }
    const reviewNote = typeof body.reviewNote === 'string' ? body.reviewNote.trim() : '';
    const now = new Date().toISOString();

    const existing = db.prepare('SELECT id FROM prescriptions WHERE id = ?').get(id);
    if (!existing) {
      return NextResponse.json({ error: 'Prescription not found.' }, { status: 404 });
    }

    db.prepare('UPDATE prescriptions SET status = ?, review_note = ?, updated_at = ? WHERE id = ?').run(
      status,
      reviewNote,
      now,
      id
    );
    db.prepare('UPDATE orders SET rx_status = ?, updated_at = ? WHERE prescription_id = ?').run(
      status === 'approved' ? 'approved' : 'rejected',
      now,
      id
    );

    const updated = db
      .prepare('SELECT * FROM prescriptions WHERE id = ?')
      .get(id) as Record<string, unknown>;
    return NextResponse.json({ prescription: rowToPrescription(updated) });
  } catch (err) {
    console.error('PATCH /api/prescriptions/[id] failed:', err);
    return NextResponse.json({ error: 'Failed to update prescription.' }, { status: 500 });
  }
}
