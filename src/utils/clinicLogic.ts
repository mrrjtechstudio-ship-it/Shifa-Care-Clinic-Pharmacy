import type {
  Appointment,
  CartItem,
  ClinicSettings,
  Medicine,
  MedicineCategory,
  NotificationHookEvent,
  Order,
  PosSaleItem,
} from '../types/clinic';

export const BDT_SYMBOL = '৳';

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${BDT_SYMBOL}${safe.toLocaleString('en-US', {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export interface MedicineFilterParams {
  query?: string;
  category?: MedicineCategory | 'All';
  brand?: string | 'All';
  rxFilter?: 'all' | 'rx_only' | 'otc_only';
  maxPrice?: number;
}

export function filterMedicines(
  medicines: Medicine[],
  params: MedicineFilterParams
): Medicine[] {
  const q = (params.query || '').trim().toLowerCase();
  return medicines.filter((m) => {
    if (!m.active) return false;
    if (params.category && params.category !== 'All' && m.category !== params.category) {
      return false;
    }
    if (params.brand && params.brand !== 'All' && m.brand !== params.brand) {
      return false;
    }
    if (params.rxFilter === 'rx_only' && !m.rxRequired) return false;
    if (params.rxFilter === 'otc_only' && m.rxRequired) return false;
    if (typeof params.maxPrice === 'number' && params.maxPrice > 0 && m.price > params.maxPrice) {
      return false;
    }
    if (q) {
      const hay = `${m.name} ${m.genericName} ${m.brand} ${m.category} ${m.barcode}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function getLowStockMedicines(medicines: Medicine[]): Medicine[] {
  return medicines.filter((m) => m.active && m.stockQty <= m.lowStockThreshold);
}

export function getExpiringMedicines(
  medicines: Medicine[],
  referenceDateIso: string,
  withinDays = 90
): Medicine[] {
  const refTime = new Date(referenceDateIso).getTime();
  if (Number.isNaN(refTime)) return [];
  const cutoff = refTime + withinDays * 24 * 60 * 60 * 1000;
  return medicines.filter((m) => {
    if (!m.active) return false;
    const expTime = new Date(m.expiryDate).getTime();
    return !Number.isNaN(expTime) && expTime <= cutoff;
  });
}

export function calculateOrderTotals(
  items: CartItem[],
  fulfillmentType: 'delivery' | 'pickup',
  settings: Pick<ClinicSettings, 'deliveryCharge' | 'freeDeliveryThreshold'>
) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const requiresRx = items.some((item) => item.rxRequired);
  const deliveryFee =
    fulfillmentType === 'pickup' || subtotal === 0 || subtotal >= settings.freeDeliveryThreshold
      ? 0
      : settings.deliveryCharge;
  const total = subtotal + deliveryFee;
  return { subtotal, deliveryFee, total, requiresRx };
}

export function calculatePosTotals(items: PosSaleItem[], discountAmount: number) {
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const costTotal = items.reduce((sum, item) => sum + item.costPrice * item.qty, 0);
  const safeDiscount = Math.max(0, Math.min(discountAmount || 0, subtotal));
  const total = subtotal - safeDiscount;
  const estimatedProfit = total - costTotal;
  return { subtotal, discount: safeDiscount, total, estimatedProfit };
}

export function generateTimeSlots(
  dateStr: string,
  settings: Pick<ClinicSettings, 'openHour' | 'closeHour' | 'slotDurationMinutes' | 'offDays'>,
  existingAppointments: Pick<Appointment, 'date' | 'timeSlot' | 'status'>[]
): { slot: string; available: boolean }[] {
  if (!dateStr) return [];
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return [];
  if (settings.offDays.includes(parsed.getDay())) {
    return [];
  }

  const booked = new Set(
    existingAppointments
      .filter(
        (a) =>
          a.date === dateStr &&
          a.status !== 'cancelled' &&
          a.status !== 'rejected'
      )
      .map((a) => a.timeSlot)
  );

  const slots: { slot: string; available: boolean }[] = [];
  const step = Math.max(10, settings.slotDurationMinutes || 20);
  let minutes = settings.openHour * 60;
  const endMinutes = settings.closeHour * 60;

  while (minutes + step <= endMinutes) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    const label = `${String(hour12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`;
    slots.push({ slot: label, available: !booked.has(label) });
    minutes += step;
  }

  return slots;
}

export function validateCheckoutForm(input: {
  patientName: string;
  patientPhone: string;
  fulfillmentType: 'delivery' | 'pickup';
  deliveryAddress: string;
  paymentMethod: 'cod' | 'bkash' | 'card';
  paymentRef: string;
  requiresRx: boolean;
  hasPrescription: boolean;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.patientName.trim() || input.patientName.trim().length < 2) {
    errors.patientName = 'Please enter the recipient full name.';
  }
  const cleanPhone = input.patientPhone.replace(/[\s\-()]/g, '');
  if (!/^\+?\d{8,15}$/.test(cleanPhone)) {
    errors.patientPhone = 'Enter a valid phone number (8–15 digits).';
  }
  if (input.fulfillmentType === 'delivery' && input.deliveryAddress.trim().length < 6) {
    errors.deliveryAddress = 'Please provide a complete street & area delivery address.';
  }
  if (input.paymentMethod === 'bkash' && input.paymentRef.trim().length < 5) {
    errors.paymentRef = 'Enter your bKash Transaction ID (TrxID).';
  }
  if (input.requiresRx && !input.hasPrescription) {
    errors.prescription = 'A valid prescription upload is required for Rx medicines in your cart.';
  }
  return errors;
}

export function validateAppointmentForm(input: {
  serviceId: string;
  date: string;
  timeSlot: string;
  patientName: string;
  patientPhone: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.serviceId) errors.serviceId = 'Please select a consultation service.';
  if (!input.date) errors.date = 'Please choose an appointment date.';
  if (!input.timeSlot) errors.timeSlot = 'Please pick an available time slot.';
  if (!input.patientName.trim() || input.patientName.trim().length < 2) {
    errors.patientName = 'Patient full name is required.';
  }
  const cleanPhone = input.patientPhone.replace(/[\s\-()]/g, '');
  if (!/^\+?\d{8,15}$/.test(cleanPhone)) {
    errors.patientPhone = 'Enter a valid phone number (8–15 digits).';
  }
  return errors;
}

export function exportMedicinesToCsv(medicines: Medicine[]): string {
  const headers = [
    'id',
    'name',
    'genericName',
    'brand',
    'category',
    'price',
    'costPrice',
    'stockQty',
    'batchNumber',
    'expiryDate',
    'rxRequired',
    'barcode',
  ];
  const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = medicines.map((m) =>
    [
      m.id,
      m.name,
      m.genericName,
      m.brand,
      m.category,
      m.price,
      m.costPrice,
      m.stockQty,
      m.batchNumber,
      m.expiryDate,
      m.rxRequired,
      m.barcode,
    ]
      .map(escape)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}

export function parseMedicinesCsv(csvText: string): Partial<Medicine>[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitRow = (line: string): string[] => {
    const out: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    out.push(current.trim());
    return out;
  };

  const headers = splitRow(lines[0]).map((h) => h.toLowerCase());
  const results: Partial<Medicine>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = splitRow(lines[i]);
    if (cols.length < 4) continue;
    const get = (key: string) => {
      const idx = headers.indexOf(key.toLowerCase());
      return idx >= 0 ? cols[idx] : '';
    };
    const name = get('name');
    if (!name) continue;
    const allowedCategories: MedicineCategory[] = [
      'Tablets',
      'Syrups',
      'Baby Care',
      'Diabetes Care',
      'Devices',
      'First Aid',
    ];
    const rawCat = get('category') as MedicineCategory;
    const category = allowedCategories.includes(rawCat) ? rawCat : 'Tablets';
    results.push({
      id: get('id') || `med-csv-${Date.now()}-${i}`,
      name,
      genericName: get('genericName') || name,
      brand: get('brand') || 'Generic',
      category,
      price: Math.max(0, Number(get('price')) || 0),
      costPrice: Math.max(0, Number(get('costPrice')) || 0),
      stockQty: Math.max(0, Math.floor(Number(get('stockQty')) || 0)),
      batchNumber: get('batchNumber') || `B-${100 + i}`,
      expiryDate: get('expiryDate') || '2027-12-31',
      rxRequired: get('rxRequired').toLowerCase() === 'true',
      barcode: get('barcode') || `8901000${100 + i}`,
      dosageInfo: 'Use as directed by a registered physician.',
      lowStockThreshold: 15,
      active: true,
    });
  }
  return results;
}

export function buildOrderNotificationPayloads(
  order: Order,
  clinicName: string
): NotificationHookEvent[] {
  const now = new Date().toISOString();
  const baseBody = `Hello ${order.patientName}, your ${clinicName} order ${order.orderNumber} (${formatCurrency(order.total)}) is ${order.status}.`;
  const hooks: NotificationHookEvent[] = [
    {
      id: `notif-email-${order.id}-${Date.now()}`,
      channel: 'email',
      recipient: order.patientEmail || order.patientPhone,
      eventType: 'order_confirmed',
      subject: `${clinicName} — Order ${order.orderNumber} Update`,
      body: baseBody,
      createdAt: now,
    },
    {
      id: `notif-wa-${order.id}-${Date.now()}`,
      channel: 'whatsapp',
      recipient: order.patientPhone,
      eventType: 'order_confirmed',
      subject: `WhatsApp Dispatch Hook`,
      body: baseBody,
      createdAt: now,
    },
  ];
  return hooks;
}

export function buildAppointmentNotificationPayloads(
  appt: Appointment,
  clinicName: string,
  eventType: 'appointment_confirmed' | 'appointment_reminder' = 'appointment_confirmed'
): NotificationHookEvent[] {
  const now = new Date().toISOString();
  const body =
    eventType === 'appointment_reminder'
      ? `Reminder: ${appt.patientName}, your ${appt.serviceTitle} at ${clinicName} is scheduled for ${appt.date} at ${appt.timeSlot}. Ref: ${appt.bookingCode}.`
      : `Confirmed: ${appt.patientName}, your booking ${appt.bookingCode} for ${appt.serviceTitle} on ${appt.date} at ${appt.timeSlot} is ${appt.status}.`;
  return [
    {
      id: `notif-appt-email-${appt.id}-${Date.now()}`,
      channel: 'email',
      recipient: appt.patientEmail || appt.patientPhone,
      eventType,
      subject: `${clinicName} — Appointment ${appt.bookingCode}`,
      body,
      createdAt: now,
    },
    {
      id: `notif-appt-sms-${appt.id}-${Date.now()}`,
      channel: 'sms',
      recipient: appt.patientPhone,
      eventType,
      subject: `SMS Gateway Hook`,
      body,
      createdAt: now,
    },
  ];
}
