import { NextResponse } from 'next/server';
import { getDb } from '../../../../db';
import { requireAuth } from '../../../../lib/auth';

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const db = getDb();
    const auth = requireAuth(req, db, ['admin', 'staff']);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    db.prepare('DELETE FROM medicines WHERE id = ?').run(id);
    return NextResponse.json({ deleted: id });
  } catch (err) {
    console.error('DELETE /api/medicines/[id] failed:', err);
    return NextResponse.json({ error: 'Failed to delete medicine.' }, { status: 500 });
  }
}
