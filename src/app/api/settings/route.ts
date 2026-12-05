import { NextResponse } from 'next/server';
import { INITIAL_CLINIC_SETTINGS } from '../../../data/seedData';
import { getDb } from '../../../db';
import { getClinicSettingsFromDb } from '../../../db/mappers';
import { requireAuth } from '../../../lib/auth';

export async function PATCH(req: Request) {
  try {
    const db = getDb();
    const auth = requireAuth(req, db, ['admin']);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await req.json();
    const currentRow = db
      .prepare('SELECT settings_json FROM clinic_settings WHERE id = 1')
      .get() as Record<string, unknown> | undefined;
    const current = getClinicSettingsFromDb(currentRow, INITIAL_CLINIC_SETTINGS);
    const merged = { ...current, ...body };
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO clinic_settings (id, settings_json, updated_at) VALUES (1, ?, ?)
       ON CONFLICT(id) DO UPDATE SET settings_json = excluded.settings_json, updated_at = excluded.updated_at`
    ).run(JSON.stringify(merged), now);

    return NextResponse.json({ settings: merged });
  } catch (err) {
    console.error('PATCH /api/settings failed:', err);
    return NextResponse.json({ error: 'Failed to update clinic settings.' }, { status: 500 });
  }
}
