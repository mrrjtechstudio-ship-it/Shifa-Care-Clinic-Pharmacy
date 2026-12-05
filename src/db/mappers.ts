import type {
  Appointment,
  ClinicService,
  ClinicSettings,
  Medicine,
  NotificationHookEvent,
  Order,
  PatientClinicalNote,
  PosSale,
  Prescription,
  SavedAddress,
} from '../types/clinic';

export function rowToMedicine(row: Record<string, unknown>, includeCost: boolean): Medicine {
  return {
    id: String(row.id),
    name: String(row.name),
    genericName: String(row.generic_name),
    brand: String(row.brand),
    category: row.category as Medicine['category'],
    dosageInfo: String(row.dosage_info),
    price: Number(row.price),
    costPrice: includeCost ? Number(row.cost_price) : 0,
    stockQty: Number(row.stock_qty),
    batchNumber: String(row.batch_number),
    expiryDate: String(row.expiry_date),
    imageUrl: String(row.image_url),
    rxRequired: Number(row.rx_required) === 1,
    barcode: String(row.barcode),
    lowStockThreshold: Number(row.low_stock_threshold),
    active: Number(row.active) === 1,
  };
}

export function rowToService(row: Record<string, unknown>): ClinicService {
  return {
    id: String(row.id),
    title: String(row.title),
    titleBn: String(row.title_bn),
    description: String(row.description),
    descriptionBn: String(row.description_bn),
    price: Number(row.price),
    durationMinutes: Number(row.duration_minutes),
    active: Number(row.active) === 1,
  };
}

export function rowToOrder(row: Record<string, unknown>): Order {
  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    patientUid: String(row.patient_uid),
    patientName: String(row.patient_name),
    patientPhone: String(row.patient_phone),
    patientEmail: row.patient_email ? String(row.patient_email) : undefined,
    fulfillmentType: row.fulfillment_type as Order['fulfillmentType'],
    deliveryAddress: row.delivery_address ? String(row.delivery_address) : undefined,
    paymentMethod: row.payment_method as Order['paymentMethod'],
    paymentRef: row.payment_ref ? String(row.payment_ref) : undefined,
    subtotal: Number(row.subtotal),
    deliveryFee: Number(row.delivery_fee),
    total: Number(row.total),
    items: JSON.parse(String(row.items_json || '[]')),
    itemNames: JSON.parse(String(row.item_names_json || '[]')),
    requiresRx: Number(row.requires_rx) === 1,
    prescriptionId: row.prescription_id ? String(row.prescription_id) : undefined,
    rxStatus: row.rx_status as Order['rxStatus'],
    status: row.status as Order['status'],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function rowToPrescription(row: Record<string, unknown>): Prescription {
  return {
    id: String(row.id),
    patientUid: String(row.patient_uid),
    patientName: String(row.patient_name),
    fileName: String(row.file_name),
    fileUrl: String(row.file_url),
    notes: row.notes ? String(row.notes) : undefined,
    status: row.status as Prescription['status'],
    reviewNote: row.review_note ? String(row.review_note) : undefined,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function rowToAppointment(row: Record<string, unknown>): Appointment {
  return {
    id: String(row.id),
    bookingCode: String(row.booking_code),
    patientUid: String(row.patient_uid),
    patientName: String(row.patient_name),
    patientPhone: String(row.patient_phone),
    patientEmail: row.patient_email ? String(row.patient_email) : undefined,
    serviceId: String(row.service_id),
    serviceTitle: String(row.service_title),
    date: String(row.date),
    timeSlot: String(row.time_slot),
    durationMinutes: Number(row.duration_minutes),
    fee: Number(row.fee),
    symptomsNote: row.symptoms_note ? String(row.symptoms_note) : undefined,
    status: row.status as Appointment['status'],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function rowToNote(row: Record<string, unknown>): PatientClinicalNote {
  return {
    id: String(row.id),
    patientUid: String(row.patient_uid),
    patientName: String(row.patient_name),
    appointmentId: row.appointment_id ? String(row.appointment_id) : undefined,
    diagnosis: String(row.diagnosis),
    clinicalNote: String(row.clinical_note),
    createdByUid: String(row.created_by_uid),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function rowToPosSale(row: Record<string, unknown>): PosSale {
  return {
    id: String(row.id),
    receiptNumber: String(row.receipt_number),
    cashierUid: String(row.cashier_uid),
    cashierName: String(row.cashier_name),
    customerName: String(row.customer_name),
    customerPhone: row.customer_phone ? String(row.customer_phone) : undefined,
    items: JSON.parse(String(row.items_json || '[]')),
    itemNames: JSON.parse(String(row.item_names_json || '[]')),
    subtotal: Number(row.subtotal),
    discount: Number(row.discount),
    total: Number(row.total),
    paymentMethod: row.payment_method as PosSale['paymentMethod'],
    createdAt: String(row.created_at),
  };
}

export function rowToAddress(row: Record<string, unknown>): SavedAddress {
  return {
    id: String(row.id),
    label: String(row.label),
    recipientName: String(row.recipient_name),
    phone: String(row.phone),
    street: String(row.street),
    city: String(row.city),
    postalCode: row.postal_code ? String(row.postal_code) : undefined,
    isDefault: Number(row.is_default) === 1,
  };
}

export function rowToNotification(row: Record<string, unknown>): NotificationHookEvent {
  return {
    id: String(row.id),
    channel: row.channel as NotificationHookEvent['channel'],
    recipient: String(row.recipient),
    eventType: row.event_type as NotificationHookEvent['eventType'],
    subject: String(row.subject),
    body: String(row.body),
    createdAt: String(row.created_at),
  };
}

export function getClinicSettingsFromDb(
  row: Record<string, unknown> | undefined,
  fallback: ClinicSettings
): ClinicSettings {
  if (!row || !row.settings_json) return fallback;
  try {
    return { ...fallback, ...JSON.parse(String(row.settings_json)) };
  } catch {
    return fallback;
  }
}
