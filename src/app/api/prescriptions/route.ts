import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb } from '../../../db';
import { rowToPrescription } from '../../../db/mappers';
import { getAuthUserFromRequest, requireAuth } from '../../../lib/auth';

function isSafeFileUrl(url: string): boolean {
  if (url.startsWith('/')) return true;
  if (url.startsWith('data:image/png;base64,') || url.startsWith('data:image/jpeg;base64,')) {
    return true;
  }
  if (url.startsWith('data:image/webp;base64,') || url.startsWith('data:application/pdf;base64,')) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function GET(req: Request) {
  try {
    const db = getDb();
    const auth = requireAuth(req, db);
    if (auth.errorResponse) return auth.errorResponse;

    const isStaffOrAdmin = auth.user.role === 'admin' || auth.user.role === 'staff';
    const rows = isStaffOrAdmin
      ? (db
          .prepare('SELECT * FROM prescriptions ORDER BY created_at DESC')
          .all() as Record<string, unknown>[])
      : (db
          .prepare('SELECT * FROM prescriptions WHERE patient_uid = ? ORDER BY created_at DESC')
          .all(auth.user.uid) as Record<string, unknown>[]);

    return NextResponse.json({ prescriptions: rows.map(rowToPrescription) });
  } catch (err) {
    console.error('GET /api/prescriptions failed:', err);
    return NextResponse.json({ error: 'Failed to fetch prescriptions.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const db = getDb();
    const authUser = getAuthUserFromRequest(req, db);
    const body = await req.json();

    const patientName =
      typeof body.patientName === 'string' && body.patientName.trim()
        ? body.patientName.trim()
        : authUser?.displayName || 'Patient';
    const fileName = typeof body.fileName === 'string' ? body.fileName.trim() : '';
    const fileUrl = typeof body.fileUrl === 'string' ? body.fileUrl.trim() : '';
    const notes = typeof body.notes === 'string' ? body.notes.trim() : '';

    if (!fileName || !fileUrl) {
      return NextResponse.json(
        { error: 'Prescription file name and file payload are required.' },
        { status: 400 }
      );
    }

    if (!isSafeFileUrl(fileUrl) && !fileUrl.startsWith('local:')) {
      return NextResponse.json({ error: 'Unsupported prescription URL format.' }, { status: 400 });
    }

    const id = `rx-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const patientUid = authUser?.uid || 'guest-checkout';

    db.prepare(
      `INSERT INTO prescriptions (
        id, patient_uid, patient_name, file_name, file_url, notes, status, review_note, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'pending', '', ?, ?)`
    ).run(id, patientUid, patientName, fileName, fileUrl, notes, now, now);

    const created = db
      .prepare('SELECT * FROM prescriptions WHERE id = ?')
      .get(id) as Record<string, unknown>;
    return NextResponse.json({ prescription: rowToPrescription(created) }, { status: 201 });
  } catch (err) {
    console.error('POST /api/prescriptions failed:', err);
    return NextResponse.json({ error: 'Failed to upload prescription.' }, { status: 500 });
  }
}
