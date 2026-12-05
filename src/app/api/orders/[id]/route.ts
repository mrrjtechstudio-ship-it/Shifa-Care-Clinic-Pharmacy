import { NextResponse } from 'next/server';
import { getDb } from '../../../../db';
import { rowToOrder } from '../../../../db/mappers';
import { requireAuth } from '../../../../lib/auth';
import type { OrderStatus, RxReviewStatus } from '../../../../types/clinic';

const VALID_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'packed',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

const VALID_RX_STATUSES: RxReviewStatus[] = [
  'not_required',
  'pending_review',
  'approved',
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
    const body = await req.json();
    const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as
      | Record<string, unknown>
      | undefined;
    if (!existing) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    const isStaffOrAdmin = auth.user.role === 'admin' || auth.user.role === 'staff';
    const isOwner =
      String(existing.patient_uid) === auth.user.uid ||
      (String(existing.patient_email).toLowerCase() !== '' &&
        String(existing.patient_email).toLowerCase() === auth.user.email.toLowerCase());

    if (!isStaffOrAdmin) {
      if (!isOwner || body.status !== 'cancelled' || existing.status !== 'pending') {
        return NextResponse.json(
          { error: 'Patients may only cancel their own pending orders.' },
          { status: 403 }
        );
      }
    }

    const nextStatus =
      typeof body.status === 'string' && VALID_STATUSES.includes(body.status as OrderStatus)
        ? (body.status as OrderStatus)
        : (existing.status as OrderStatus);
    const nextRxStatus =
      isStaffOrAdmin &&
      typeof body.rxStatus === 'string' &&
      VALID_RX_STATUSES.includes(body.rxStatus as RxReviewStatus)
        ? (body.rxStatus as RxReviewStatus)
        : (existing.rx_status as RxReviewStatus);

    const now = new Date().toISOString();
    db.exec('BEGIN IMMEDIATE');
    try {
      if (nextStatus === 'cancelled' && existing.status !== 'cancelled') {
        const items = JSON.parse(String(existing.items_json || '[]')) as {
          medicineId: string;
          qty: number;
        }[];
        for (const item of items) {
          db.prepare('UPDATE medicines SET stock_qty = stock_qty + ?, updated_at = ? WHERE id = ?').run(
            item.qty,
            now,
            item.medicineId
          );
        }
      }

      db.prepare('UPDATE orders SET status = ?, rx_status = ?, updated_at = ? WHERE id = ?').run(
        nextStatus,
        nextRxStatus,
        now,
        id
      );

      if (
        isStaffOrAdmin &&
        existing.prescription_id &&
        (nextRxStatus === 'approved' || nextRxStatus === 'rejected')
      ) {
        db.prepare('UPDATE prescriptions SET status = ?, updated_at = ? WHERE id = ?').run(
          nextRxStatus === 'approved' ? 'approved' : 'rejected',
          now,
          String(existing.prescription_id)
        );
      }

      db.exec('COMMIT');
    } catch (innerErr) {
      db.exec('ROLLBACK');
      throw innerErr;
    }

    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id) as Record<string, unknown>;
    return NextResponse.json({ order: rowToOrder(updated) });
  } catch (err) {
    console.error('PATCH /api/orders/[id] failed:', err);
    return NextResponse.json({ error: 'Failed to update order.' }, { status: 500 });
  }
}
