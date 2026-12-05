import { NextResponse } from 'next/server';
import { getDb } from '../../../db';
import { rowToMedicine } from '../../../db/mappers';
import { requireAuth } from '../../../lib/auth';

export async function POST(req: Request) {
  try {
    const db = getDb();
    const auth = requireAuth(req, db, ['admin', 'staff']);
    if (auth.errorResponse) return auth.errorResponse;

    const body = await req.json();
    const id = typeof body.id === 'string' && body.id.trim() ? body.id.trim() : `med-${Date.now()}`;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const genericName = typeof body.genericName === 'string' ? body.genericName.trim() : '';
    const brand = typeof body.brand === 'string' ? body.brand.trim() : '';
    const category = typeof body.category === 'string' ? body.category.trim() : 'Tablets';
    const dosageInfo = typeof body.dosageInfo === 'string' ? body.dosageInfo.trim() : '';
    const price = Number(body.price);
    const costPrice = Number(body.costPrice ?? 0);
    const stockQty = Math.max(0, Math.floor(Number(body.stockQty ?? 0)));
    const batchNumber = typeof body.batchNumber === 'string' ? body.batchNumber.trim() : '';
    const expiryDate = typeof body.expiryDate === 'string' ? body.expiryDate.trim() : '';
    const imageUrl =
      typeof body.imageUrl === 'string' && body.imageUrl.trim()
        ? body.imageUrl.trim()
        : '/images/medicine_tablets_pack_1796478889646.jpg';
    const rxRequired = Boolean(body.rxRequired) ? 1 : 0;
    const barcode =
      typeof body.barcode === 'string' && body.barcode.trim()
        ? body.barcode.trim()
        : String(Date.now()).slice(-13);
    const lowStockThreshold = Math.max(1, Math.floor(Number(body.lowStockThreshold ?? 10)));
    const active = body.active === false ? 0 : 1;

    if (!name || !genericName || !brand || !Number.isFinite(price) || price <= 0) {
      return NextResponse.json(
        { error: 'Medicine name, generic name, brand, and positive price are required.' },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO medicines (
        id, name, generic_name, brand, category, dosage_info, price, cost_price,
        stock_qty, batch_number, expiry_date, image_url, rx_required, barcode,
        low_stock_threshold, active, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        generic_name = excluded.generic_name,
        brand = excluded.brand,
        category = excluded.category,
        dosage_info = excluded.dosage_info,
        price = excluded.price,
        cost_price = excluded.cost_price,
        stock_qty = excluded.stock_qty,
        batch_number = excluded.batch_number,
        expiry_date = excluded.expiry_date,
        image_url = excluded.image_url,
        rx_required = excluded.rx_required,
        barcode = excluded.barcode,
        low_stock_threshold = excluded.low_stock_threshold,
        active = excluded.active,
        updated_at = excluded.updated_at`
    ).run(
      id,
      name,
      genericName,
      brand,
      category,
      dosageInfo,
      price,
      Number.isFinite(costPrice) && costPrice >= 0 ? costPrice : 0,
      stockQty,
      batchNumber,
      expiryDate,
      imageUrl,
      rxRequired,
      barcode,
      lowStockThreshold,
      active,
      now
    );

    const saved = db.prepare('SELECT * FROM medicines WHERE id = ?').get(id) as Record<string, unknown>;
    return NextResponse.json({ medicine: rowToMedicine(saved, true) }, { status: 201 });
  } catch (err) {
    console.error('POST /api/medicines failed:', err);
    return NextResponse.json({ error: 'Failed to save medicine.' }, { status: 500 });
  }
}
