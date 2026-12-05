export type UserRole = 'patient' | 'staff' | 'admin';

export type Language = 'en' | 'bn';

export type MedicineCategory =
  | 'Tablets'
  | 'Syrups'
  | 'Baby Care'
  | 'Diabetes Care'
  | 'Devices'
  | 'First Aid';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'packed'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled';

export type RxReviewStatus = 'not_required' | 'pending_review' | 'approved' | 'rejected';

export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'rejected';

export interface Medicine {
  id: string;
  name: string;
  genericName: string;
  brand: string;
  category: MedicineCategory;
  dosageInfo: string;
  price: number;
  costPrice: number;
  stockQty: number;
  batchNumber: string;
  expiryDate: string; // YYYY-MM-DD
  imageUrl: string;
  rxRequired: boolean;
  barcode: string;
  lowStockThreshold: number;
  active: boolean;
}

export interface ClinicService {
  id: string;
  title: string;
  titleBn: string;
  description: string;
  descriptionBn: string;
  price: number;
  durationMinutes: number;
  active: boolean;
}

export interface CartItem {
  medicineId: string;
  name: string;
  genericName: string;
  brand: string;
  price: number;
  qty: number;
  rxRequired: boolean;
  imageUrl: string;
  stockQty: number;
}

export interface OrderItem {
  medicineId: string;
  name: string;
  qty: number;
  unitPrice: number;
  rxRequired: boolean;
}

export interface Order {
  id: string;
  orderNumber: string;
  patientUid: string;
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
  fulfillmentType: 'delivery' | 'pickup';
  deliveryAddress?: string;
  paymentMethod: 'cod' | 'bkash' | 'card';
  paymentRef?: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  items: OrderItem[];
  itemNames: string[];
  requiresRx: boolean;
  prescriptionId?: string;
  rxStatus: RxReviewStatus;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Prescription {
  id: string;
  patientUid: string;
  patientName: string;
  fileName: string;
  fileUrl: string;
  notes?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Appointment {
  id: string;
  bookingCode: string;
  patientUid: string;
  patientName: string;
  patientPhone: string;
  patientEmail?: string;
  serviceId: string;
  serviceTitle: string;
  date: string; // YYYY-MM-DD
  timeSlot: string;
  durationMinutes: number;
  fee: number;
  symptomsNote?: string;
  status: AppointmentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PatientClinicalNote {
  id: string;
  patientUid: string;
  patientName: string;
  appointmentId?: string;
  diagnosis: string;
  clinicalNote: string;
  createdByUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface PosSaleItem {
  medicineId: string;
  name: string;
  qty: number;
  unitPrice: number;
  costPrice: number;
}

export interface PosSale {
  id: string;
  receiptNumber: string;
  cashierUid: string;
  cashierName: string;
  customerName: string;
  customerPhone?: string;
  items: PosSaleItem[];
  itemNames: string[];
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: 'cash' | 'bkash' | 'card';
  createdAt: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  postalCode?: string;
  isDefault: boolean;
}

export interface StaffAccount {
  uid: string;
  name: string;
  email: string;
  role: 'staff' | 'admin';
  active: boolean;
  permissions: {
    inventory: boolean;
    orders: boolean;
    appointments: boolean;
    pos: boolean;
    reports: boolean;
    settings: boolean;
  };
}

export interface ClinicSettings {
  clinicName: string;
  clinicNameBn: string;
  doctorName: string;
  doctorNameBn: string;
  doctorDegrees: string;
  specialization: string;
  experienceYears: number;
  registrationNumber: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  address: string;
  addressBn: string;
  workingHoursText: string;
  workingHoursBn: string;
  openHour: number;
  closeHour: number;
  offDays: number[]; // 0 = Sunday ... 5 = Friday
  slotDurationMinutes: number;
  deliveryCharge: number;
  freeDeliveryThreshold: number;
  bkashMerchantNumber: string;
  currencyCode: 'BDT';
}

export interface BlogPost {
  id: string;
  title: string;
  titleBn: string;
  category: string;
  readMinutes: number;
  summary: string;
  summaryBn: string;
  content: string;
  contentBn: string;
  publishedAt: string;
  active: boolean;
}

export interface NotificationHookEvent {
  id: string;
  channel: 'email' | 'sms' | 'whatsapp';
  recipient: string;
  eventType: 'order_confirmed' | 'appointment_confirmed' | 'appointment_reminder' | 'rx_reviewed';
  subject: string;
  body: string;
  createdAt: string;
}

export interface AppUser {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  role: UserRole;
  isDemoSession?: boolean;
  emailVerified?: boolean;
}
