import { NextResponse } from 'next/server';
import { INITIAL_CLINIC_SETTINGS } from '../../../../data/seedData';
import { getDb } from '../../../../db';
import { getClinicSettingsFromDb, rowToAppointment } from '../../../../db/mappers';
import { requireAuth } from '../../../../lib/auth';
import {
  buildAppointmentNotificationPayloads,
  generateTimeSlots,
} from '../../../../utils/clinicLogic';
import type { AppointmentStatus } from '../../../../types/clinic';

const VALID_STATUSES: AppointmentStatus[] = [
  'pending',
  'confirmed',
  'completed',
  'cancelled',
  'rejected',
];

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const db = getDb();
    const auth = requireAuth(req, db);
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await context.params;
    const existing = db.prepare('SELECT * FROM appointments WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      return NextResponse.json({ error: 'Appointment not found.' }, { status: 404 });
    }

    const isStaffOrAdmin = auth.user.role === 'admin' || auth.user.role === 'staff';
    const isOwner =
      String(existing.patient_uid) === auth.user.uid ||
      (String(existing.patient_email).toLowerCase() !== '' &&
        String(existing.patient_email).toLowerCase() === auth.user.email.toLowerCase());

    if (!isStaffOrAdmin && !isOwner) {
      return NextResponse.json({ error: 'Forbidden.' }, { status: 403 });
    }

    const body = await req.json();
    const nextDate = typeof body.date === 'string' && body.date.trim() ? body.date.trim() : String(existing.date);
    const nextSlot =
      typeof body.timeSlot === 'string' && body.timeSlot.trim()
        ? body.timeSlot.trim()
        : String(existing.time_slot);

    let nextStatus = existing.status as AppointmentStatus;
    if (typeof body.status === 'string' && VALID_STATUSES.includes(body.status as AppointmentStatus)) {
      if (!isStaffOrAdmin && body.status !== 'cancelled') {
        return NextResponse.json(
          { error: 'Patients may only cancel or reschedule their own appointments.' },
          { status: 403 }
        );
      }
      nextStatus = body.status as AppointmentStatus;
    }

    if (nextDate !== String(existing.date) || nextSlot !== String(existing.time_slot)) {
      const settingsRow = db
        .prepare('SELECT settings_json FROM clinic_settings WHERE id = 1')
        .get() as Record<string, unknown> | undefined;
      const settings = getClinicSettingsFromDb(settingsRow, INITIAL_CLINIC_SETTINGS);
      const others = db
        .prepare(
          "SELECT date, time_slot as timeSlot, status FROM appointments WHERE date = ? AND id != ? AND status IN ('pending', 'confirmed')"
        )
        .all(nextDate, id) as { date: string; timeSlot: string; status: 'pending' | 'confirmed' }[];
      const slots = generateTimeSlots(nextDate, settings, others);
      if (!slots.find((s) => s.slot === nextSlot && s.available)) {
        return NextResponse.json(
          { error: 'Requested reschedule slot is unavailable.' },
          { status: 409 }
        );
      }
    }

    const now = new Date().toISOString();
    db.prepare(
      'UPDATE appointments SET date = ?, time_slot = ?, status = ?, updated_at = ? WHERE id = ?'
    ).run(nextDate, nextSlot, nextStatus, now, id);

    const updated = db
      .prepare('SELECT * FROM appointments WHERE id = ?')
      .get(id) as Record<string, unknown>;
    const updatedAppt = rowToAppointment(updated);

    let notif = null;
    if (nextStatus === 'confirmed' && existing.status !== 'confirmed') {
      const notifs = buildAppointmentNotificationPayloads(
        updatedAppt,
        INITIAL_CLINIC_SETTINGS.clinicName,
        'appointment_reminder'
      );
      notif = notifs[0] || null;
      for (const n of notifs) {
        db.prepare(
          'INSERT INTO notification_events (id, channel, recipient, event_type, subject, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).run(n.id, n.channel, n.recipient, n.eventType, n.subject, n.body, now);
      }
    }

    return NextResponse.json({ appointment: updatedAppt, notification: notif });
  } catch (err) {
    console.error('PATCH /api/appointments/[id] failed:', err);
    return NextResponse.json({ error: 'Failed to update appointment.' }, { status: 500 });
  }
}
