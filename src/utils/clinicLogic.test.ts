import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOrderTotals,
  calculatePosTotals,
  exportMedicinesToCsv,
  filterMedicines,
  formatCurrency,
  generateTimeSlots,
  getExpiringMedicines,
  getLowStockMedicines,
  parseMedicinesCsv,
  validateAppointmentForm,
  validateCheckoutForm,
} from './clinicLogic';
import type { Appointment, CartItem, Medicine } from '../types/clinic';

const sampleMedicines: Medicine[] = [
  {
    id: 'm1',
    name: 'Napa Extra 500mg',
    genericName: 'Paracetamol + Caffeine',
    brand: 'Beximco',
    category: 'Tablets',
    dosageInfo: '1 tablet every 6-8 hours after food.',
    price: 25,
    costPrice: 18,
    stockQty: 10,
    batchNumber: 'BX-101',
    expiryDate: '2027-01-15',
    imageUrl: '',
    rxRequired: false,
    barcode: '8901',
    lowStockThreshold: 15,
    active: true,
  },
  {
    id: 'm2',
    name: 'Augmentin 625 Duo',
    genericName: 'Amoxicillin + Clavulanate',
    brand: 'GSK',
    category: 'Tablets',
    dosageInfo: '1 tablet twice daily for 7 days.',
    price: 420,
    costPrice: 340,
    stockQty: 40,
    batchNumber: 'GS-202',
    expiryDate: '2028-06-01',
    imageUrl: '',
    rxRequired: true,
    barcode: '8902',
    lowStockThreshold: 12,
    active: true,
  },
];

test('formatCurrency formats BDT with clean tabular symbol', () => {
  assert.equal(formatCurrency(1250), '৳1,250');
  assert.equal(formatCurrency(99.5), '৳99.50');
});

test('filterMedicines filters by query, category, and Rx flag', () => {
  const rxOnly = filterMedicines(sampleMedicines, { rxFilter: 'rx_only' });
  assert.equal(rxOnly.length, 1);
  assert.equal(rxOnly[0].id, 'm2');

  const byQuery = filterMedicines(sampleMedicines, { query: 'paracetamol' });
  assert.equal(byQuery.length, 1);
  assert.equal(byQuery[0].id, 'm1');
});

test('low-stock and expiring medicine alerts trigger at thresholds', () => {
  const low = getLowStockMedicines(sampleMedicines);
  assert.equal(low.length, 1);
  assert.equal(low[0].id, 'm1');

  const expiring = getExpiringMedicines(sampleMedicines, '2026-12-05', 90);
  assert.equal(expiring.length, 1);
  assert.equal(expiring[0].id, 'm1');
});

test('calculateOrderTotals computes free delivery threshold and Rx requirement', () => {
  const cart: CartItem[] = [
    {
      medicineId: 'm2',
      name: 'Augmentin 625 Duo',
      genericName: 'Amoxicillin',
      brand: 'GSK',
      price: 420,
      qty: 2,
      rxRequired: true,
      imageUrl: '',
      stockQty: 40,
    },
  ];
  const delivery = calculateOrderTotals(cart, 'delivery', {
    deliveryCharge: 60,
    freeDeliveryThreshold: 1000,
  });
  assert.equal(delivery.subtotal, 840);
  assert.equal(delivery.deliveryFee, 60);
  assert.equal(delivery.total, 900);
  assert.equal(delivery.requiresRx, true);

  const pickup = calculateOrderTotals(cart, 'pickup', {
    deliveryCharge: 60,
    freeDeliveryThreshold: 1000,
  });
  assert.equal(pickup.deliveryFee, 0);
  assert.equal(pickup.total, 840);
});

test('calculatePosTotals clamps discount and calculates profit', () => {
  const pos = calculatePosTotals(
    [{ medicineId: 'm1', name: 'Napa', qty: 4, unitPrice: 25, costPrice: 18 }],
    20
  );
  assert.equal(pos.subtotal, 100);
  assert.equal(pos.discount, 20);
  assert.equal(pos.total, 80);
  assert.equal(pos.estimatedProfit, 8);
});

test('generateTimeSlots blocks off-days and already booked slots', () => {
  const settings = {
    openHour: 9,
    closeHour: 11,
    slotDurationMinutes: 30,
    offDays: [5], // Friday off
  };
  const existing: Appointment[] = [
    {
      id: 'a1',
      bookingCode: 'APT-101',
      patientUid: 'u1',
      patientName: 'Amina',
      patientPhone: '01711111111',
      serviceId: 's1',
      serviceTitle: 'Checkup',
      date: '2026-12-07', // Monday
      timeSlot: '09:30 AM',
      durationMinutes: 30,
      fee: 800,
      status: 'confirmed',
      createdAt: '',
      updatedAt: '',
    },
  ];
  const mondaySlots = generateTimeSlots('2026-12-07', settings, existing);
  assert.equal(mondaySlots.length, 4);
  assert.equal(mondaySlots[1].slot, '09:30 AM');
  assert.equal(mondaySlots[1].available, false);

  const fridaySlots = generateTimeSlots('2026-12-11', settings, existing);
  assert.equal(fridaySlots.length, 0);
});

test('validateCheckoutForm and validateAppointmentForm catch invalid inputs', () => {
  const checkoutErrs = validateCheckoutForm({
    patientName: '',
    patientPhone: '123',
    fulfillmentType: 'delivery',
    deliveryAddress: 'Dhaka',
    paymentMethod: 'bkash',
    paymentRef: '',
    requiresRx: true,
    hasPrescription: false,
  });
  assert.ok(checkoutErrs.patientName);
  assert.ok(checkoutErrs.patientPhone);
  assert.ok(checkoutErrs.deliveryAddress);
  assert.ok(checkoutErrs.paymentRef);
  assert.ok(checkoutErrs.prescription);

  const apptErrs = validateAppointmentForm({
    serviceId: '',
    date: '',
    timeSlot: '',
    patientName: 'R',
    patientPhone: '999',
  });
  assert.ok(apptErrs.serviceId);
  assert.ok(apptErrs.date);
  assert.ok(apptErrs.patientPhone);
});

test('CSV export and import round-trips medicine inventory safely', () => {
  const csv = exportMedicinesToCsv(sampleMedicines);
  const parsed = parseMedicinesCsv(csv);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].name, 'Napa Extra 500mg');
  assert.equal(parsed[1].rxRequired, true);
});
