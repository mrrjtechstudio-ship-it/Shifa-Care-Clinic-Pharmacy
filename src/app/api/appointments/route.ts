import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { INITIAL_CLINIC_SETTINGS } from '../../../data/seedData';
import { getDb } from '../../../db';
import { getClinicSettingsFromDb, rowToAppointment } from '../../../db/mappers';
import { getAuthUserFromRequest, requireAuth } from '../../../lib/auth';
import {
  buildAppointmentNotificationPayloads,
  generateTimeSlots,
} from '../../../utils/clinicLogic';

export async function GET(req: Request) {
  try {
    const db = getDb();
    const auth = requireAuth(req, db);
    if (auth.errorResponse) return auth.errorResponse;

    const isStaffOrAdmin = auth.user.role === 'admin' || auth.user.role === 'staff';
    const rows = isStaffOrAdmin
      ? (db
          .prepare('SELECT * FROM appointments ORDER BY date DESC, time_slot ASC')
          .all() as Record<string, unknown>[])
      : (db
          .prepare(
            "SELECT * FROM appointments WHERE patient_uid = ? OR (COALESCE(patient_email, '') != '' AND lower(patient_email) = lower(?)) ORDER BY date DESC, time_slot ASC"
          )
          .all(auth.user.uid, auth.user.email) as Record<string, unknown>[]);

    return NextResponse.json({ appointments: rows.map(rowToAppointment) });
  } catch (err) {
    console.error('GET /api/appointments failed:', err);
    return NextResponse.json({ error: 'Failed to load appointments.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const db = getDb();
    const authUser = getAuthUserFromRequest(req, db);
    const body = await req.json();

    const serviceId = typeof body.serviceId === 'string' ? body.serviceId.trim() : '';
    const date = typeof body.date === 'string' ? body.date.trim() : '';
    const timeSlot = typeof body.timeSlot === 'string' ? body.timeSlot.trim() : '';
    const patientName = typeof body.patientName === 'string' ? body.patientName.trim() : '';
    const patientPhone = typeof body.patientPhone === 'string' ? body.patientPhone.trim() : '';
    const patientEmail =
      typeof body.patientEmail === 'string' && body.patientEmail.trim()
        ? body.patientEmail.trim().toLowerCase()
        : authUser?.email || '';
    const symptomsNote = typeof body.symptomsNote === 'string' ? body.symptomsNote.trim() : '';

    if (!serviceId || !date || !timeSlot || !patientName || !patientPhone) {
      return NextResponse.json(
        { error: 'Service, date, time slot, patient name, and phone are required.' },
        { status: 400 }
      );
    }

    const serviceRow = db
      .prepare('SELECT * FROM services WHERE id = ? AND active = 1')
      .get(serviceId) as Record<string, unknown> | undefined;
    if (!serviceRow) {
      return NextResponse.json({ error: 'Selected consultation service not found.' }, { status: 404 });
    }

    const settingsRow = db
      .prepare('SELECT settings_json FROM clinic_settings WHERE id = 1')
      .get() as Record<string, unknown> | undefined;
    const settings = getClinicSettingsFromDb(settingsRow, INITIAL_CLINIC_SETTINGS);

    const existingSlots = db
      .prepare(
        "SELECT date, time_slot as timeSlot, status FROM appointments WHERE date = ? AND status IN ('pending', 'confirmed')"
      )
      .all(date) as { date: string; timeSlot: string; status: 'pending' | 'confirmed' }[];

    const availableSlots = generateTimeSlots(
      date,
      settings,
      existingSlots.map((s) => ({ date: s.date, timeSlot: s.timeSlot, status: s.status }))
    );
    const matchingSlot = availableSlots.find((s) => s.slot === timeSlot && s.available);
    if (!matchingSlot) {
      return NextResponse.json(
        { error: 'Selected time slot is unavailable or falls on a clinic off-day.' },
        { status: 409 }
      );
    }

    const id = `apt-${crypto.randomUUID().slice(0, 8)}`;
    const bookingCode = `BK-${Math.floor(10000 + Math.random() * 90000)}`;
    const now = new Date().toISOString();
    const patientUid = authUser?.uid || `guest-${patientPhone.replace(/\D/g, '').slice(-8) || 'walkin'}`;

    db.prepare(
      `INSERT INTO appointments (
        id, booking_code, patient_uid, patient_name, patient_phone, patient_email,
        service_id, service_title, date, time_slot, duration_minutes, fee,
        symptoms_note, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`
    ).run(
      id,
      bookingCode,
      patientUid,
      patientName,
      patientPhone,
      patientEmail,
      serviceId,
      String(serviceRow.title),
      date,
      timeSlot,
      Number(serviceRow.duration_minutes),
      Number(serviceRow.price),
      symptomsNote,
      now,
      now
    );

    const created = db
      .prepare('SELECT * FROM appointments WHERE id = ?')
      .get(id) as Record<string, unknown>;
    const createdAppt = rowToAppointment(created);
    const notifs = buildAppointmentNotificationPayloads(
      createdAppt,
      settings.clinicName,
      'appointment_confirmed'
    );
    for (const notif of notifs) {
      db.prepare(
        'INSERT INTO notification_events (id, channel, recipient, event_type, subject, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(notif.id, notif.channel, notif.recipient, notif.eventType, notif.subject, notif.body, now);
    }

    return NextResponse.json(
      { appointment: createdAppt, notification: notifs[0] },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/appointments failed:', err);
    return NextResponse.json({ error: 'Failed to book appointment.' }, { status: 500 });
  }
}
