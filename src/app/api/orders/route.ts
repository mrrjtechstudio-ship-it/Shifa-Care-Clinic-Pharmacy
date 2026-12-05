import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { INITIAL_CLINIC_SETTINGS } from '../../../data/seedData';
import { getDb } from '../../../db';
import { getClinicSettingsFromDb, rowToOrder } from '../../../db/mappers';
import { getAuthUserFromRequest, requireAuth } from '../../../lib/auth';
import { buildOrderNotificationPayloads, calculateOrderTotals } from '../../../utils/clinicLogic';
import type { CartItem } from '../../../types/clinic';

export async function GET(req: Request) {
  try {
    const db = getDb();
    const auth = requireAuth(req, db);
    if (auth.errorResponse) return auth.errorResponse;

    const isStaffOrAdmin = auth.user.role === 'admin' || auth.user.role === 'staff';
    const rows = isStaffOrAdmin
      ? (db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all() as Record<string, unknown>[])
      : (db
          .prepare(
            "SELECT * FROM orders WHERE patient_uid = ? OR (COALESCE(patient_email, '') != '' AND lower(patient_email) = lower(?)) ORDER BY created_at DESC"
          )
          .all(auth.user.uid, auth.user.email) as Record<string, unknown>[]);

    return NextResponse.json({ orders: rows.map(rowToOrder) });
  } catch (err) {
    console.error('GET /api/orders failed:', err);
    return NextResponse.json({ error: 'Failed to load orders.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const db = getDb();
    const authUser = getAuthUserFromRequest(req, db);
    const body = await req.json();

    const patientName = typeof body.patientName === 'string' ? body.patientName.trim() : '';
    const patientPhone = typeof body.patientPhone === 'string' ? body.patientPhone.trim() : '';
    const patientEmail =
      typeof body.patientEmail === 'string' && body.patientEmail.trim()
        ? body.patientEmail.trim().toLowerCase()
        : authUser?.email || '';
    const fulfillmentType = body.fulfillmentType === 'pickup' ? 'pickup' : 'delivery';
    const deliveryAddress =
      fulfillmentType === 'delivery' && typeof body.deliveryAddress === 'string'
        ? body.deliveryAddress.trim()
        : '';
    const paymentMethod =
      body.paymentMethod === 'bkash' || body.paymentMethod === 'card' ? body.paymentMethod : 'cod';
    const paymentRef = typeof body.paymentRef === 'string' ? body.paymentRef.trim() : '';
    const prescriptionId =
      typeof body.prescriptionId === 'string' && body.prescriptionId.trim()
        ? body.prescriptionId.trim()
        : null;
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!patientName || !patientPhone || rawItems.length === 0) {
      return NextResponse.json(
        { error: 'Patient name, phone, and at least one medicine item are required.' },
        { status: 400 }
      );
    }
    if (fulfillmentType === 'delivery' && deliveryAddress.length < 5) {
      return NextResponse.json({ error: 'Delivery address is required.' }, { status: 400 });
    }
    if (paymentMethod === 'bkash' && paymentRef.length < 4) {
      return NextResponse.json({ error: 'bKash transaction ID is required.' }, { status: 400 });
    }

    const settingsRow = db
      .prepare('SELECT settings_json FROM clinic_settings WHERE id = 1')
      .get() as Record<string, unknown> | undefined;
    const settings = getClinicSettingsFromDb(settingsRow, INITIAL_CLINIC_SETTINGS);

    const id = `ord-${crypto.randomUUID().slice(0, 8)}`;
    const orderNumber = `SC-${Math.floor(100000 + Math.random() * 900000)}`;
    const now = new Date().toISOString();
    const patientUid = authUser?.uid || `guest-${patientPhone.replace(/\D/g, '').slice(-8) || 'walkin'}`;

    db.exec('BEGIN IMMEDIATE');
    try {
      const verifiedItems: CartItem[] = [];
      for (const reqItem of rawItems) {
        const medicineId = String(reqItem?.medicineId || '');
        const qty = Math.floor(Number(reqItem?.qty || 0));
        if (!medicineId || qty <= 0) {
          db.exec('ROLLBACK');
          return NextResponse.json({ error: 'Invalid cart item quantity.' }, { status: 400 });
        }
        const medRow = db
          .prepare('SELECT * FROM medicines WHERE id = ? AND active = 1')
          .get(medicineId) as Record<string, unknown> | undefined;
        if (!medRow) {
          db.exec('ROLLBACK');
          return NextResponse.json(
            { error: `Medicine ${medicineId} is no longer available.` },
            { status: 400 }
          );
        }
        const available = Number(medRow.stock_qty);
        if (available < qty) {
          db.exec('ROLLBACK');
          return NextResponse.json(
            { error: `Insufficient stock for ${String(medRow.name)} (${available} left).` },
            { status: 409 }
          );
        }

        db.prepare('UPDATE medicines SET stock_qty = stock_qty - ?, updated_at = ? WHERE id = ?').run(
          qty,
          now,
          medicineId
        );

        verifiedItems.push({
          medicineId,
          name: String(medRow.name),
          genericName: String(medRow.generic_name),
          brand: String(medRow.brand),
          price: Number(medRow.price),
          qty,
          rxRequired: Number(medRow.rx_required) === 1,
          imageUrl: String(medRow.image_url),
          stockQty: available - qty,
        });
      }

      const totals = calculateOrderTotals(verifiedItems, fulfillmentType, settings);
      if (totals.requiresRx && !prescriptionId) {
        db.exec('ROLLBACK');
        return NextResponse.json(
          { error: 'A prescription upload is required for Rx-only medicines.' },
          { status: 400 }
        );
      }

      const orderItems = verifiedItems.map((i) => ({
        medicineId: i.medicineId,
        name: i.name,
        qty: i.qty,
        unitPrice: i.price,
        rxRequired: i.rxRequired,
      }));
      const itemNames = orderItems.map((i) => i.name);
      const rxStatus = totals.requiresRx ? 'pending_review' : 'not_required';

      db.prepare(
        `INSERT INTO orders (
          id, order_number, patient_uid, patient_name, patient_phone, patient_email,
          fulfillment_type, delivery_address, payment_method, payment_ref,
          subtotal, delivery_fee, total, items_json, item_names_json,
          requires_rx, prescription_id, rx_status, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`
      ).run(
        id,
        orderNumber,
        patientUid,
        patientName,
        patientPhone,
        patientEmail,
        fulfillmentType,
        deliveryAddress,
        paymentMethod,
        paymentRef,
        totals.subtotal,
        totals.deliveryFee,
        totals.total,
        JSON.stringify(orderItems),
        JSON.stringify(itemNames),
        totals.requiresRx ? 1 : 0,
        prescriptionId,
        rxStatus,
        now,
        now
      );

      const createdRow = db
        .prepare('SELECT * FROM orders WHERE id = ?')
        .get(id) as Record<string, unknown>;
      const createdOrder = rowToOrder(createdRow);
      const notifs = buildOrderNotificationPayloads(createdOrder, settings.clinicName);
      for (const notif of notifs) {
        db.prepare(
          'INSERT INTO notification_events (id, channel, recipient, event_type, subject, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).run(
          notif.id,
          notif.channel,
          notif.recipient,
          notif.eventType,
          notif.subject,
          notif.body,
          now
        );
      }

      db.exec('COMMIT');
      return NextResponse.json(
        { order: createdOrder, notification: notifs[0] },
        { status: 201 }
      );
    } catch (innerErr) {
      db.exec('ROLLBACK');
      throw innerErr;
    }
  } catch (err) {
    console.error('POST /api/orders failed:', err);
    return NextResponse.json({ error: 'Failed to place medicine order.' }, { status: 500 });
  }
}
