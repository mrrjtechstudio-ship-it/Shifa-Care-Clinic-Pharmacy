import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb } from '../../../../db';
import { rowToNote } from '../../../../db/mappers';
import { requireAuth } from '../../../../lib/auth';

export async function GET(req: Request) {
  try {
    const db = getDb();
    const auth = requireAuth(req, db, ['admin']);
    if (auth.errorResponse) return auth.errorResponse;

    const rows = db
      .prepare('SELECT * FROM patient_notes ORDER BY created_at DESC')
      .all() as Record<string, unknown>[];

    return NextResponse.json({ notes: rows.map(rowToNote) });
  } catch (err) {
    console.error('GET /api/patients/notes failed:', err);
    return NextResponse.json({ error: 'Failed to load clinical notes.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const db = getDb();
    const auth = requireAuth(req, db, ['admin']);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await req.json();
    const patientUid =
      typeof body.patientUid === 'string' && body.patientUid.trim()
        ? body.patientUid.trim()
        : 'demo-patient-01';
    const patientName = typeof body.patientName === 'string' ? body.patientName.trim() : '';
    const appointmentId =
      typeof body.appointmentId === 'string' && body.appointmentId.trim()
        ? body.appointmentId.trim()
        : null;
    const diagnosis = typeof body.diagnosis === 'string' ? body.diagnosis.trim() : '';
    const clinicalNote = typeof body.clinicalNote === 'string' ? body.clinicalNote.trim() : '';

    if (!patientName || !diagnosis || !clinicalNote) {
      return NextResponse.json(
        { error: 'Patient name, diagnosis, and clinical note are required.' },
        { status: 400 }
      );
    }

    const id = `note-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO patient_notes (
        id, patient_uid, patient_name, appointment_id, diagnosis, clinical_note, created_by_uid, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      patientUid,
      patientName,
      appointmentId,
      diagnosis,
      clinicalNote,
      auth.user.uid,
      now,
      now
    );

    const created = db
      .prepare('SELECT * FROM patient_notes WHERE id = ?')
      .get(id) as Record<string, unknown>;
    return NextResponse.json({ note: rowToNote(created) }, { status: 201 });
  } catch (err) {
    console.error('POST /api/patients/notes failed:', err);
    return NextResponse.json({ error: 'Failed to save clinical note.' }, { status: 500 });
  }
}
