import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  INITIAL_CLINIC_SETTINGS,
  SEED_ADDRESSES,
  SEED_APPOINTMENTS,
  SEED_MEDICINES,
  SEED_ORDERS,
  SEED_PATIENT_NOTES,
  SEED_POS_SALES,
  SEED_PRESCRIPTIONS,
  SEED_SERVICES,
} from '../data/seedData.ts';
import { hashPassword } from '../lib/auth.ts';
import { applyMigrations, resolveSqliteFilePath } from './migrate.ts';

export function seedCatalogAndSampleData(db: DatabaseSync): void {
  const now = new Date().toISOString();

  db.exec('BEGIN');
  try {
    const settingsCount = (
      db.prepare('SELECT COUNT(*) as cnt FROM clinic_settings').get() as { cnt: number }
    ).cnt;
    if (settingsCount === 0) {
      db.prepare(
        'INSERT INTO clinic_settings (id, settings_json, updated_at) VALUES (1, ?, ?)'
      ).run(JSON.stringify(INITIAL_CLINIC_SETTINGS), now);
    }

    const upsertMed = db.prepare(`
      INSERT INTO medicines (
        id, name, generic_name, brand, category, dosage_info, price, cost_price,
        stock_qty, batch_number, expiry_date, image_url, rx_required, barcode,
        low_stock_threshold, active, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO NOTHING
    `);
    for (const m of SEED_MEDICINES) {
      upsertMed.run(
        m.id,
        m.name,
        m.genericName,
        m.brand,
        m.category,
        m.dosageInfo,
        m.price,
        m.costPrice,
        m.stockQty,
        m.batchNumber,
        m.expiryDate,
        m.imageUrl,
        m.rxRequired ? 1 : 0,
        m.barcode,
        m.lowStockThreshold,
        m.active ? 1 : 0,
        now
      );
    }

    const upsertService = db.prepare(`
      INSERT INTO services (
        id, title, title_bn, description, description_bn, price, duration_minutes, active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO NOTHING
    `);
    for (const s of SEED_SERVICES) {
      upsertService.run(
        s.id,
        s.title,
        s.titleBn,
        s.description,
        s.descriptionBn,
        s.price,
        s.durationMinutes,
        s.active ? 1 : 0
      );
    }

    const upsertRx = db.prepare(`
      INSERT INTO prescriptions (
        id, patient_uid, patient_name, file_name, file_url, notes, status, review_note, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO NOTHING
    `);
    for (const rx of SEED_PRESCRIPTIONS) {
      upsertRx.run(
        rx.id,
        rx.patientUid,
        rx.patientName,
        rx.fileName,
        rx.fileUrl,
        rx.notes || '',
        rx.status,
        rx.reviewNote || '',
        rx.createdAt,
        rx.updatedAt
      );
    }

    const upsertOrder = db.prepare(`
      INSERT INTO orders (
        id, order_number, patient_uid, patient_name, patient_phone, patient_email,
        fulfillment_type, delivery_address, payment_method, payment_ref,
        subtotal, delivery_fee, total, items_json, item_names_json,
        requires_rx, prescription_id, rx_status, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO NOTHING
    `);
    for (const o of SEED_ORDERS) {
      upsertOrder.run(
        o.id,
        o.orderNumber,
        o.patientUid,
        o.patientName,
        o.patientPhone,
        o.patientEmail || '',
        o.fulfillmentType,
        o.deliveryAddress || '',
        o.paymentMethod,
        o.paymentRef || '',
        o.subtotal,
        o.deliveryFee,
        o.total,
        JSON.stringify(o.items),
        JSON.stringify(o.itemNames),
        o.requiresRx ? 1 : 0,
        o.prescriptionId || null,
        o.rxStatus,
        o.status,
        o.createdAt,
        o.updatedAt
      );
    }

    const upsertAppt = db.prepare(`
      INSERT INTO appointments (
        id, booking_code, patient_uid, patient_name, patient_phone, patient_email,
        service_id, service_title, date, time_slot, duration_minutes, fee,
        symptoms_note, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO NOTHING
    `);
    for (const a of SEED_APPOINTMENTS) {
      upsertAppt.run(
        a.id,
        a.bookingCode,
        a.patientUid,
        a.patientName,
        a.patientPhone,
        a.patientEmail || '',
        a.serviceId,
        a.serviceTitle,
        a.date,
        a.timeSlot,
        a.durationMinutes,
        a.fee,
        a.symptomsNote || '',
        a.status,
        a.createdAt,
        a.updatedAt
      );
    }

    const upsertNote = db.prepare(`
      INSERT INTO patient_notes (
        id, patient_uid, patient_name, appointment_id, diagnosis, clinical_note,
        created_by_uid, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO NOTHING
    `);
    for (const n of SEED_PATIENT_NOTES) {
      upsertNote.run(
        n.id,
        n.patientUid,
        n.patientName,
        n.appointmentId || null,
        n.diagnosis,
        n.clinicalNote,
        n.createdByUid,
        n.createdAt,
        n.updatedAt
      );
    }

    const upsertPos = db.prepare(`
      INSERT INTO pos_sales (
        id, receipt_number, cashier_uid, cashier_name, customer_name, customer_phone,
        items_json, item_names_json, subtotal, discount, total, payment_method, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO NOTHING
    `);
    for (const p of SEED_POS_SALES) {
      upsertPos.run(
        p.id,
        p.receiptNumber,
        p.cashierUid,
        p.cashierName,
        p.customerName,
        p.customerPhone || '',
        JSON.stringify(p.items),
        JSON.stringify(p.itemNames),
        p.subtotal,
        p.discount,
        p.total,
        p.paymentMethod,
        p.createdAt
      );
    }

    const upsertAddress = db.prepare(`
      INSERT INTO saved_addresses (
        id, patient_uid, label, recipient_name, phone, street, city, postal_code, is_default
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO NOTHING
    `);
    for (const addr of SEED_ADDRESSES) {
      upsertAddress.run(
        addr.id,
        'demo-patient-01',
        addr.label,
        addr.recipientName,
        addr.phone,
        addr.street,
        addr.city,
        addr.postalCode || '',
        addr.isDefault ? 1 : 0
      );
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function seedEnvUsers(db: DatabaseSync): string[] {
  const seeded: string[] = [];
  const now = new Date().toISOString();

  const upsertUser = db.prepare(`
    INSERT INTO users (
      id, email, phone, display_name, role, password_hash, active, permissions_json, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?, ?)
    ON CONFLICT(email) DO UPDATE SET
      password_hash = excluded.password_hash,
      role = excluded.role,
      display_name = excluded.display_name,
      permissions_json = excluded.permissions_json,
      updated_at = excluded.updated_at
  `);

  const adminPass = process.env.SEED_ADMIN_PASSWORD?.trim();
  if (adminPass && adminPass.length >= 6) {
    const adminEmail = (process.env.SEED_ADMIN_EMAIL?.trim() || 'admin@shifacareclinic.com').toLowerCase();
    upsertUser.run(
      'admin-doctor-01',
      adminEmail,
      '+8801711004829',
      'Dr. Tariq Rahman',
      'admin',
      hashPassword(adminPass),
      JSON.stringify({
        inventory: true,
        orders: true,
        appointments: true,
        pos: true,
        reports: true,
        settings: true,
      }),
      now,
      now
    );
    seeded.push(`admin (${adminEmail})`);
  }

  const staffPass = process.env.SEED_STAFF_PASSWORD?.trim();
  if (staffPass && staffPass.length >= 6) {
    const staffEmail = (process.env.SEED_STAFF_EMAIL?.trim() || 'pharmacist@shifacareclinic.com').toLowerCase();
    upsertUser.run(
      'staff-pharm-01',
      staffEmail,
      '+8801711220011',
      'Nusrat Jahan (Pharmacist)',
      'staff',
      hashPassword(staffPass),
      JSON.stringify({
        inventory: true,
        orders: true,
        appointments: true,
        pos: true,
        reports: false,
        settings: false,
      }),
      now,
      now
    );
    seeded.push(`staff (${staffEmail})`);
  }

  const patientPass = process.env.SEED_PATIENT_PASSWORD?.trim();
  if (patientPass && patientPass.length >= 6) {
    const patientEmail = (process.env.SEED_PATIENT_EMAIL?.trim() || 'farhana@example.com').toLowerCase();
    upsertUser.run(
      'demo-patient-01',
      patientEmail,
      '+8801712345678',
      'Farhana Yasmin',
      'patient',
      hashPassword(patientPass),
      '{}',
      now,
      now
    );
    seeded.push(`patient (${patientEmail})`);
  }

  return seeded;
}

export function ensureCatalogSeeded(db: DatabaseSync): void {
  const row = db.prepare('SELECT COUNT(*) as cnt FROM medicines').get() as { cnt: number };
  if (row.cnt === 0) {
    seedCatalogAndSampleData(db);
  }
  if (
    process.env.SEED_ADMIN_PASSWORD ||
    process.env.SEED_STAFF_PASSWORD ||
    process.env.SEED_PATIENT_PASSWORD
  ) {
    // Only upsert env-provided accounts if not already present or password changed?
    // Keep idempotent: insert only if email missing during lazy boot so runtime password edits aren't overwritten,
    // while CLI `npm run db:seed` runs full `seedEnvUsers(db)`.
    const adminEmail = (process.env.SEED_ADMIN_EMAIL?.trim() || 'admin@shifacareclinic.com').toLowerCase();
    const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
    if (!existingAdmin && process.env.SEED_ADMIN_PASSWORD) {
      seedEnvUsers(db);
    }
  }
}

const isDirectRun =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1]?.endsWith('seed.ts');

if (isDirectRun) {
  const dotenv = await import('dotenv');
  dotenv.config();
  const dbPath = resolveSqliteFilePath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  applyMigrations(db);
  seedCatalogAndSampleData(db);
  const accounts = seedEnvUsers(db);
  console.log(`Seeded catalog & sample clinic data at ${dbPath}.`);
  if (accounts.length > 0) {
    console.log(`Seeded credentialed accounts from env: ${accounts.join(', ')}`);
  } else {
    console.log(
      'No SEED_*_PASSWORD env vars provided; use First-Run Admin Setup in the UI or set SEED_ADMIN_PASSWORD in .env and re-run npm run db:seed.'
    );
  }
  db.close();
}
