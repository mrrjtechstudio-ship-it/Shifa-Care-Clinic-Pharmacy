import { NextResponse } from 'next/server';
import { INITIAL_CLINIC_SETTINGS } from '../../../data/seedData';
import { getDb } from '../../../db';
import { getClinicSettingsFromDb, rowToMedicine, rowToService } from '../../../db/mappers';
import { getAuthUserFromRequest, isAdminConfigured } from '../../../lib/auth';

export async function GET(req: Request) {
  try {
    const db = getDb();
    const user = getAuthUserFromRequest(req, db);
    const includeCost = user?.role === 'admin' || user?.role === 'staff';

    const medRows = db
      .prepare('SELECT * FROM medicines ORDER BY rowid ASC')
      .all() as Record<string, unknown>[];
    const srvRows = db
      .prepare('SELECT * FROM services ORDER BY id ASC')
      .all() as Record<string, unknown>[];
    const settingsRow = db
      .prepare('SELECT settings_json FROM clinic_settings WHERE id = 1')
      .get() as Record<string, unknown> | undefined;
    const bookedSlotRows = db
      .prepare(
        "SELECT date, time_slot as timeSlot FROM appointments WHERE status IN ('pending', 'confirmed')"
      )
      .all() as { date: string; timeSlot: string }[];

    const settings = getClinicSettingsFromDb(settingsRow, INITIAL_CLINIC_SETTINGS);
    return NextResponse.json({
      medicines: medRows.map((r) => rowToMedicine(r, Boolean(includeCost))),
      services: srvRows.map(rowToService),
      settings,
      bookedSlots: bookedSlotRows,
      adminConfigured: isAdminConfigured(db),
    });
  } catch (err) {
    console.error('GET /api/catalog failed:', err);
    return NextResponse.json({ error: 'Failed to load clinic catalog.' }, { status: 500 });
  }
}
