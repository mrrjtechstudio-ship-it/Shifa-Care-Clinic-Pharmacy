'use client';

import React, { useState } from 'react';
import {
  CalendarClock,
  FileUp,
  MapPin,
  Package,
  Plus,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { uploadPrescriptionFile } from '../lib/uploads';
import { formatCurrency, generateTimeSlots } from '../utils/clinicLogic';

export function PatientAccountView() {
  const {
    user,
    setAuthModalOpen,
    signOutAll,
    orders,
    appointments,
    bookedSlots,
    prescriptions,
    addresses,
    settings,
    updateOrderStatus,
    updateAppointmentStatus,
    rescheduleAppointment,
    submitPrescription,
    saveAddress,
    deleteAddress,
    setRoute,
  } = useClinic();

  const [tab, setTab] = useState<'orders' | 'appointments' | 'prescriptions' | 'addresses'>('orders');
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('2026-12-08');
  const [rescheduleSlot, setRescheduleSlot] = useState('');
  const [rxNote, setRxNote] = useState('');
  const [uploading, setUploading] = useState(false);

  const [addrLabel, setAddrLabel] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('Dhaka');
  const [addrPhone, setAddrPhone] = useState(user?.phone || '+8801712345678');

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-8">
          <UserCheck className="w-10 h-10 text-teal-600 mx-auto" />
          <h1 className="mt-3 text-xl font-bold text-slate-900">Sign in to Your Patient Portal</h1>
          <p className="mt-2 text-sm text-slate-600">
            View order tracking, reschedule check-up bookings, upload prescriptions, and manage
            saved delivery addresses.
          </p>
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="mt-5 px-6 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
          >
            Sign In / Switch Role
          </button>
        </div>
      </div>
    );
  }

  const myOrders =
    user.role === 'admin' || user.role === 'staff'
      ? orders
      : orders.filter((o) => o.patientUid === user.uid);
  const myAppointments =
    user.role === 'admin' || user.role === 'staff'
      ? appointments
      : appointments.filter((a) => a.patientUid === user.uid);
  const myPrescriptions =
    user.role === 'admin' || user.role === 'staff'
      ? prescriptions
      : prescriptions.filter((p) => p.patientUid === user.uid);

  const handleRxUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const { fileName, fileUrl } = await uploadPrescriptionFile(file);
    await submitPrescription({
      patientUid: user.uid,
      patientName: user.displayName,
      fileName,
      fileUrl,
      notes: rxNote.trim() || 'Uploaded from Patient Account',
      status: 'pending',
    });
    setRxNote('');
    setUploading(false);
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrLabel.trim() || !addrStreet.trim()) return;
    await saveAddress({
      label: addrLabel.trim(),
      recipientName: user.displayName,
      phone: addrPhone.trim(),
      street: addrStreet.trim(),
      city: addrCity.trim(),
      isDefault: addresses.length === 0,
    });
    setAddrLabel('');
    setAddrStreet('');
  };

  const openRescheduleSlots = generateTimeSlots(rescheduleDate, settings, [
    ...appointments,
    ...bookedSlots.map((b) => ({
      date: b.date,
      timeSlot: b.timeSlot,
      status: 'confirmed' as const,
    })),
  ]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 pb-24 md:pb-12">
      {/* Account Summary Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-teal-700 capitalize">
            {user.role} Account
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{user.displayName}</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {user.email} · {user.phone || 'No phone set'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Switch Role / Sign In
          </button>
          {(user.role === 'admin' || user.role === 'staff') && (
            <button
              type="button"
              onClick={() => setRoute('admin')}
              className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
            >
              Open Clinic Portal
            </button>
          )}
          <button
            type="button"
            onClick={signOutAll}
            className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:text-rose-700 cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-xl w-fit mb-6">
        {(
          [
            { id: 'orders', label: `Orders (${myOrders.length})` },
            { id: 'appointments', label: `Appointments (${myAppointments.length})` },
            { id: 'prescriptions', label: `Prescriptions (${myPrescriptions.length})` },
            { id: 'addresses', label: `Addresses (${addresses.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
              tab === item.id ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {myOrders.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
              <Package className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="mt-2 text-sm font-semibold text-slate-900">No orders placed yet</p>
              <button
                type="button"
                onClick={() => setRoute('store')}
                className="mt-3 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold cursor-pointer"
              >
                Shop Medicines
              </button>
            </div>
          ) : (
            myOrders.map((ord) => {
              const flow = ['pending', 'confirmed', 'packed', 'out_for_delivery', 'delivered'];
              const currentStepIdx = flow.indexOf(ord.status);
              return (
                <div
                  key={ord.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-900 tabular-nums">
                        {ord.orderNumber}
                      </p>
                      <p className="text-xs text-slate-500">
                        {new Date(ord.createdAt).toLocaleDateString()} · {ord.fulfillmentType} ·{' '}
                        <span className="uppercase">{ord.paymentMethod}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-base font-bold text-teal-700 tabular-nums">
                        {formatCurrency(ord.total)}
                      </p>
                      <p className="text-xs font-medium capitalize text-slate-600">
                        Status: {ord.status.replace(/_/g, ' ')}
                        {ord.requiresRx ? ` · Rx: ${ord.rxStatus.replace(/_/g, ' ')}` : ''}
                      </p>
                    </div>
                  </div>

                  {/* Visual Progress Bar */}
                  {ord.status !== 'cancelled' && (
                    <div className="grid grid-cols-5 gap-1.5 text-[11px]">
                      {flow.map((s, idx) => (
                        <div key={s} className="space-y-1">
                          <div
                            className={`h-1.5 rounded-full ${
                              idx <= currentStepIdx ? 'bg-teal-600' : 'bg-slate-200'
                            }`}
                          />
                          <p
                            className={`capitalize truncate ${
                              idx <= currentStepIdx ? 'text-teal-800 font-medium' : 'text-slate-400'
                            }`}
                          >
                            {s.replace(/_/g, ' ')}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="text-xs text-slate-600 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
                    <span>Items: {ord.itemNames.join(', ')}</span>
                    {ord.status === 'pending' && (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(ord.id, 'cancelled')}
                        className="text-rose-600 font-semibold hover:underline cursor-pointer"
                      >
                        Cancel Order
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'appointments' && (
        <div className="space-y-4">
          {myAppointments.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
              <CalendarClock className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="mt-2 text-sm font-semibold text-slate-900">No appointments yet</p>
              <button
                type="button"
                onClick={() => setRoute('booking')}
                className="mt-3 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold cursor-pointer"
              >
                Book Check-up
              </button>
            </div>
          ) : (
            myAppointments.map((apt) => (
              <div
                key={apt.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-teal-700 tabular-nums">
                      {apt.bookingCode} · <span className="capitalize">{apt.status}</span>
                    </p>
                    <h2 className="text-base font-bold text-slate-900 mt-0.5">
                      {apt.serviceTitle}
                    </h2>
                    <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                      {apt.date} at {apt.timeSlot} · {formatCurrency(apt.fee)}
                    </p>
                  </div>

                  {(apt.status === 'pending' || apt.status === 'confirmed') && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleId(apt.id);
                          setRescheduleDate(apt.date);
                          setRescheduleSlot(apt.timeSlot);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => updateAppointmentStatus(apt.id, 'cancelled')}
                        className="px-3 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>

                {rescheduleId === apt.id && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor={`resched-date-${apt.id}`} className="block text-xs font-medium text-slate-700 mb-1">
                          New Date
                        </label>
                        <input
                          id={`resched-date-${apt.id}`}
                          type="date"
                          value={rescheduleDate}
                          onChange={(e) => {
                            setRescheduleDate(e.target.value);
                            setRescheduleSlot('');
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label htmlFor={`resched-slot-${apt.id}`} className="block text-xs font-medium text-slate-700 mb-1">
                          New Time Slot
                        </label>
                        <select
                          id={`resched-slot-${apt.id}`}
                          value={rescheduleSlot}
                          onChange={(e) => setRescheduleSlot(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                        >
                          <option value="">Select open slot</option>
                          {openRescheduleSlots
                            .filter((s) => s.available)
                            .map((s) => (
                              <option key={s.slot} value={s.slot}>
                                {s.slot}
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={!rescheduleSlot}
                        onClick={async () => {
                          await rescheduleAppointment(apt.id, rescheduleDate, rescheduleSlot);
                          setRescheduleId(null);
                        }}
                        className="px-4 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                      >
                        Save New Slot
                      </button>
                      <button
                        type="button"
                        onClick={() => setRescheduleId(null)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-600"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'prescriptions' && (
        <div className="grid md:grid-cols-12 gap-6">
          <div className="md:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-3 h-fit">
            <h2 className="text-base font-bold text-slate-900">Upload Prescription</h2>
            <input
              type="text"
              value={rxNote}
              onChange={(e) => setRxNote(e.target.value)}
              placeholder="Optional note for pharmacist (e.g. Monthly refill)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <label className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-dashed border-teal-500 bg-teal-50/50 text-xs font-semibold text-teal-800 cursor-pointer">
              <FileUp className="w-4 h-4" />
              <span>{uploading ? 'Uploading...' : 'Select Prescription Image / PDF'}</span>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={handleRxUpload}
                className="sr-only"
              />
            </label>
          </div>

          <div className="md:col-span-7 space-y-3">
            {myPrescriptions.map((rx) => (
              <div
                key={rx.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{rx.fileName}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Status: <span className="capitalize font-medium">{rx.status}</span>
                    {rx.reviewNote ? ` · ${rx.reviewNote}` : ''}
                  </p>
                  {rx.notes && <p className="text-xs text-slate-500 mt-1">{rx.notes}</p>}
                </div>
                <span className="text-xs text-slate-400 tabular-nums">
                  {new Date(rx.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'addresses' && (
        <div className="grid md:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddAddress}
            className="md:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-3 h-fit"
          >
            <h2 className="text-base font-bold text-slate-900">Add Delivery Address</h2>
            <input
              type="text"
              value={addrLabel}
              onChange={(e) => setAddrLabel(e.target.value)}
              placeholder="Label (e.g. Home, Parents)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              required
            />
            <input
              type="text"
              value={addrStreet}
              onChange={(e) => setAddrStreet(e.target.value)}
              placeholder="House, Road, Block"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              required
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={addrCity}
                onChange={(e) => setAddrCity(e.target.value)}
                placeholder="City"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <input
                type="tel"
                value={addrPhone}
                onChange={(e) => setAddrPhone(e.target.value)}
                placeholder="Phone"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Save Address
            </button>
          </form>

          <div className="md:col-span-7 space-y-3">
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-teal-600 mt-1 shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {addr.label} {addr.isDefault ? '· Default' : ''}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {addr.street}, {addr.city}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">{addr.phone}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteAddress(addr.id)}
                  aria-label={`Delete ${addr.label} address`}
                  className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
