import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb } from '../../../db';
import { rowToPosSale } from '../../../db/mappers';
import { requireAuth } from '../../../lib/auth';
import { calculatePosTotals } from '../../../utils/clinicLogic';
import type { PosSaleItem } from '../../../types/clinic';

export async function GET(req: Request) {
  try {
    const db = getDb();
    const auth = requireAuth(req, db, ['admin', 'staff']);
    if (auth.errorResponse) return auth.errorResponse;

    const rows = db
      .prepare('SELECT * FROM pos_sales ORDER BY created_at DESC')
      .all() as Record<string, unknown>[];
    return NextResponse.json({ posSales: rows.map(rowToPosSale) });
  } catch (err) {
    console.error('GET /api/pos failed:', err);
    return NextResponse.json({ error: 'Failed to load POS sales.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const db = getDb();
    const auth = requireAuth(req, db, ['admin', 'staff']);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await req.json();
    const customerName =
      typeof body.customerName === 'string' && body.customerName.trim()
        ? body.customerName.trim()
        : 'Walk-in Customer';
    const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '';
    const paymentMethod =
      body.paymentMethod === 'bkash' || body.paymentMethod === 'card' ? body.paymentMethod : 'cash';
    const discount = Math.max(0, Number(body.discount ?? 0));
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (rawItems.length === 0) {
      return NextResponse.json({ error: 'POS basket cannot be empty.' }, { status: 400 });
    }

    const id = `pos-${crypto.randomUUID().slice(0, 8)}`;
    const receiptNumber = `POS-${Math.floor(10000 + Math.random() * 90000)}`;
    const now = new Date().toISOString();

    db.exec('BEGIN IMMEDIATE');
    try {
      const verifiedItems: PosSaleItem[] = [];
      for (const reqItem of rawItems) {
        const medicineId = String(reqItem?.medicineId || '');
        const qty = Math.floor(Number(reqItem?.qty || 0));
        if (!medicineId || qty <= 0) {
          db.exec('ROLLBACK');
          return NextResponse.json({ error: 'Invalid POS item quantity.' }, { status: 400 });
        }
        const medRow = db
          .prepare('SELECT * FROM medicines WHERE id = ?')
          .get(medicineId) as Record<string, unknown> | undefined;
        if (!medRow) {
          db.exec('ROLLBACK');
          return NextResponse.json({ error: `Medicine ${medicineId} not found.` }, { status: 404 });
        }
        const available = Number(medRow.stock_qty);
        if (available < qty) {
          db.exec('ROLLBACK');
          return NextResponse.json(
            { error: `Insufficient stock for ${String(medRow.name)}.` },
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
          qty,
          unitPrice: Number(medRow.price),
          costPrice: Number(medRow.cost_price),
        });
      }

      const totals = calculatePosTotals(verifiedItems, discount);
      const itemNames = verifiedItems.map((i) => i.name);

      db.prepare(
        `INSERT INTO pos_sales (
          id, receipt_number, cashier_uid, cashier_name, customer_name, customer_phone,
          items_json, item_names_json, subtotal, discount, total, payment_method, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        receiptNumber,
        auth.user.uid,
        auth.user.displayName,
        customerName,
        customerPhone,
        JSON.stringify(verifiedItems),
        JSON.stringify(itemNames),
        totals.subtotal,
        totals.discount,
        totals.total,
        paymentMethod,
        now
      );

      const created = db
        .prepare('SELECT * FROM pos_sales WHERE id = ?')
        .get(id) as Record<string, unknown>;
      db.exec('COMMIT');
      return NextResponse.json({ sale: rowToPosSale(created) }, { status: 201 });
    } catch (innerErr) {
      db.exec('ROLLBACK');
      throw innerErr;
    }
  } catch (err) {
    console.error('POST /api/pos failed:', err);
    return NextResponse.json({ error: 'Failed to record POS sale.' }, { status: 500 });
  }
}
