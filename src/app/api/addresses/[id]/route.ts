import { NextResponse } from 'next/server';
import { getDb } from '../../../../db';
import { requireAuth } from '../../../../lib/auth';

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const db = getDb();
    const auth = requireAuth(req, db);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    db.prepare('DELETE FROM saved_addresses WHERE id = ? AND patient_uid = ?').run(
      id,
      auth.user.uid
    );
    return NextResponse.json({ deleted: id });
  } catch (err) {
    console.error('DELETE /api/addresses/[id] failed:', err);
    return NextResponse.json({ error: 'Failed to delete address.' }, { status: 500 });
  }
}
