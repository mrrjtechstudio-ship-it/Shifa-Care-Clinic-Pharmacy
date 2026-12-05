'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  FileCheck2,
  Printer,
  X,
} from 'lucide-react';
import { useClinic } from '../../context/ClinicContext';
import type { Order, OrderStatus } from '../../types/clinic';
import { formatCurrency } from '../../utils/clinicLogic';

const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'packed',
  'out_for_delivery',
  'delivered',
  'cancelled',
];

export function AdminOrdersPanel() {
  const { orders, prescriptions, updateOrderStatus, reviewPrescription, settings } = useClinic();
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  return (
    <div className="space-y-6">
      {/* Pending Prescriptions Verification Queue */}
      {prescriptions.filter((p) => p.status === 'pending').length > 0 && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold text-amber-950 flex items-center gap-2">
            <FileCheck2 className="w-4 h-4" />
            Prescriptions Awaiting Pharmacist Verification
          </h2>
          <div className="grid md:grid-cols-2 gap-3">
            {prescriptions
              .filter((p) => p.status === 'pending')
              .map((rx) => (
                <div
                  key={rx.id}
                  className="bg-white border border-amber-200 rounded-xl p-4 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{rx.patientName}</p>
                    <p className="text-xs text-slate-600">{rx.fileName}</p>
                    {rx.notes && <p className="text-xs text-slate-500 mt-1">{rx.notes}</p>}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        reviewPrescription(rx.id, 'approved', 'Verified by clinic pharmacist')
                      }
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                    >
                      Approve Rx
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        reviewPrescription(rx.id, 'rejected', 'Unclear dosage — please re-upload')
                      }
                      className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Orders Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="py-3 px-4 font-semibold">Order</th>
              <th className="py-3 px-4 font-semibold">Patient</th>
              <th className="py-3 px-4 font-semibold">Items</th>
              <th className="py-3 px-4 font-semibold">Rx</th>
              <th className="py-3 px-4 font-semibold text-right">Total</th>
              <th className="py-3 px-4 font-semibold">Status</th>
              <th className="py-3 px-4 font-semibold text-right">Invoice</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((ord) => (
              <tr key={ord.id} className="hover:bg-slate-50/70">
                <td className="py-3 px-4 tabular-nums">
                  <p className="font-semibold text-slate-900">{ord.orderNumber}</p>
                  <p className="text-slate-500 capitalize">
                    {ord.fulfillmentType} · {ord.paymentMethod.toUpperCase()}
                  </p>
                </td>
                <td className="py-3 px-4">
                  <p className="font-medium text-slate-900">{ord.patientName}</p>
                  <p className="text-slate-500 tabular-nums">{ord.patientPhone}</p>
                </td>
                <td className="py-3 px-4 text-slate-600 max-w-xs truncate">
                  {ord.itemNames.join(', ')}
                </td>
                <td className="py-3 px-4 capitalize text-slate-600">
                  {ord.rxStatus.replace(/_/g, ' ')}
                </td>
                <td className="py-3 px-4 text-right font-bold tabular-nums">
                  {formatCurrency(ord.total)}
                </td>
                <td className="py-3 px-4">
                  <select
                    aria-label={`Status for ${ord.orderNumber}`}
                    value={ord.status}
                    onChange={(e) =>
                      updateOrderStatus(ord.id, e.target.value as OrderStatus)
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs capitalize"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => setInvoiceOrder(ord)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Invoice
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Printable Invoice Modal */}
      {invoiceOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Order Invoice"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 border border-slate-200 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{settings.clinicName}</h3>
                <p className="text-xs text-slate-500">{settings.address}</p>
                <p className="text-xs text-slate-500">{settings.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => setInvoiceOrder(null)}
                aria-label="Close invoice"
                className="no-print p-1.5 rounded-lg border border-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="border-y border-slate-200 py-3 text-xs space-y-1">
              <p>
                <strong>Invoice:</strong> {invoiceOrder.orderNumber}
              </p>
              <p>
                <strong>Patient:</strong> {invoiceOrder.patientName} ({invoiceOrder.patientPhone})
              </p>
              {invoiceOrder.deliveryAddress && (
                <p>
                  <strong>Address:</strong> {invoiceOrder.deliveryAddress}
                </p>
              )}
            </div>
            <div className="space-y-2 text-xs">
              {invoiceOrder.items.map((i) => (
                <div key={i.medicineId} className="flex justify-between tabular-nums">
                  <span>
                    {i.name} × {i.qty}
                  </span>
                  <span>{formatCurrency(i.unitPrice * i.qty)}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-sm tabular-nums">
                <span>Total Paid ({invoiceOrder.paymentMethod.toUpperCase()})</span>
                <span>{formatCurrency(invoiceOrder.total)}</span>
              </div>
            </div>
            <div className="no-print flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Invoice
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminAppointmentsPanel() {
  const {
    appointments,
    updateAppointmentStatus,
    settings,
    updateSettings,
    user,
    addPatientNote,
  } = useClinic();

  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [dateFilter, setDateFilter] = useState('');
  const [noteApptId, setNoteApptId] = useState<string | null>(null);
  const [diagnosis, setDiagnosis] = useState('');
  const [clinicalNote, setClinicalNote] = useState('');

  const filtered = appointments.filter((a) => (!dateFilter ? true : a.date === dateFilter));

  const groupedByDate = useMemo(() => {
    const map: Record<string, typeof appointments> = {};
    for (const apt of filtered) {
      map[apt.date] = map[apt.date] || [];
      map[apt.date].push(apt);
    }
    return Object.entries(map).sort(([a], [b]) => b.localeCompare(a));
  }, [filtered]);

  return (
    <div className="space-y-5">
      {/* Toolbar & Availability Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'list' ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              List View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                viewMode === 'calendar' ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              Calendar View
            </button>
          </div>
          <input
            type="date"
            aria-label="Filter appointments by date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="text-xs text-teal-700 hover:underline cursor-pointer"
            >
              Clear date
            </button>
          )}
        </div>

        {user?.role === 'admin' && (
          <div className="flex items-center gap-3 text-xs">
            <label className="flex items-center gap-1.5 text-slate-600">
              Slot duration:
              <select
                value={settings.slotDurationMinutes}
                onChange={(e) =>
                  updateSettings({ slotDurationMinutes: Number(e.target.value) })
                }
                className="px-2 py-1 rounded-lg border border-slate-300 bg-white"
              >
                <option value={15}>15 min</option>
                <option value={20}>20 min</option>
                <option value={30}>30 min</option>
              </select>
            </label>
          </div>
        )}
      </div>

      {/* Appointments List or Calendar Cards */}
      <div className="space-y-4">
        {groupedByDate.map(([dateKey, list]) => (
          <div key={dateKey} className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-700 tabular-nums">
              <span>{dateKey}</span>
              <span>{list.length} bookings</span>
            </div>
            <div
              className={
                viewMode === 'calendar'
                  ? 'p-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3'
                  : 'divide-y divide-slate-100'
              }
            >
              {list.map((apt) => (
                <div
                  key={apt.id}
                  className={
                    viewMode === 'calendar'
                      ? 'border border-slate-200 rounded-xl p-4 space-y-2'
                      : 'p-4 flex flex-wrap items-center justify-between gap-4'
                  }
                >
                  <div>
                    <p className="text-xs font-semibold text-teal-700 tabular-nums">
                      {apt.timeSlot} · {apt.bookingCode} ·{' '}
                      <span className="capitalize">{apt.status}</span>
                    </p>
                    <p className="text-sm font-bold text-slate-900 mt-0.5">{apt.patientName}</p>
                    <p className="text-xs text-slate-600">
                      {apt.serviceTitle} · {apt.patientPhone}
                    </p>
                    {apt.symptomsNote && (
                      <p className="text-xs text-slate-500 mt-1">Note: {apt.symptomsNote}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {apt.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => updateAppointmentStatus(apt.id, 'confirmed')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => updateAppointmentStatus(apt.id, 'rejected')}
                          className="px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50 cursor-pointer"
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {apt.status === 'confirmed' && (
                      <button
                        type="button"
                        onClick={() => updateAppointmentStatus(apt.id, 'completed')}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                      >
                        Mark Completed
                      </button>
                    )}
                    {user?.role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => setNoteApptId(apt.id)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Add Visit Note
                      </button>
                    )}
                  </div>

                  {noteApptId === apt.id && user?.role === 'admin' && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!diagnosis.trim() || !clinicalNote.trim()) return;
                        await addPatientNote({
                          patientUid: apt.patientUid,
                          patientName: apt.patientName,
                          appointmentId: apt.id,
                          diagnosis: diagnosis.trim(),
                          clinicalNote: clinicalNote.trim(),
                          createdByUid: user.uid,
                        });
                        setDiagnosis('');
                        setClinicalNote('');
                        setNoteApptId(null);
                      }}
                      className="w-full mt-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5"
                    >
                      <p className="text-xs font-semibold text-slate-900">
                        Private Doctor Visit Note (Admin Only)
                      </p>
                      <input
                        type="text"
                        required
                        value={diagnosis}
                        onChange={(e) => setDiagnosis(e.target.value)}
                        placeholder="Diagnosis / Impression"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                      <textarea
                        rows={2}
                        required
                        value={clinicalNote}
                        onChange={(e) => setClinicalNote(e.target.value)}
                        placeholder="Clinical observations, vitals, and follow-up plan"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          Save Note
                        </button>
                        <button
                          type="button"
                          onClick={() => setNoteApptId(null)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-600"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminPatientsPanel() {
  const { appointments, orders, patientNotes, addPatientNote, user } = useClinic();
  const [selectedPatientUid, setSelectedPatientUid] = useState<string>('demo-patient-01');
  const [diagnosis, setDiagnosis] = useState('');
  const [clinicalNote, setClinicalNote] = useState('');

  const patientsMap = useMemo(() => {
    const map = new Map<string, { uid: string; name: string; phone: string }>();
    for (const a of appointments) {
      map.set(a.patientUid, { uid: a.patientUid, name: a.patientName, phone: a.patientPhone });
    }
    for (const o of orders) {
      if (!map.has(o.patientUid)) {
        map.set(o.patientUid, { uid: o.patientUid, name: o.patientName, phone: o.patientPhone });
      }
    }
    return Array.from(map.values());
  }, [appointments, orders]);

  const activePatient =
    patientsMap.find((p) => p.uid === selectedPatientUid) || patientsMap[0];

  const pAppts = appointments.filter((a) => a.patientUid === activePatient?.uid);
  const pOrders = orders.filter((o) => o.patientUid === activePatient?.uid);
  const pNotes = patientNotes.filter((n) => n.patientUid === activePatient?.uid);

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <div className="lg:col-span-4 space-y-2">
        <p className="text-xs font-semibold text-slate-500 px-1">
          Patient Directory (Private · Doctor Only)
        </p>
        {patientsMap.map((p) => (
          <button
            key={p.uid}
            type="button"
            onClick={() => setSelectedPatientUid(p.uid)}
            className={`w-full text-left p-4 rounded-2xl border cursor-pointer ${
              activePatient?.uid === p.uid
                ? 'bg-teal-50/70 border-teal-500'
                : 'bg-white border-slate-200 hover:border-slate-300'
            }`}
          >
            <p className="text-sm font-bold text-slate-900">{p.name}</p>
            <p className="text-xs text-slate-500 tabular-nums mt-0.5">{p.phone}</p>
          </button>
        ))}
      </div>

      {activePatient && (
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-6">
            <h2 className="text-lg font-bold text-slate-900">{activePatient.name}</h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {activePatient.phone} · {pAppts.length} visits · {pOrders.length} orders
            </p>

            {/* Add Private Note */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!diagnosis.trim() || !clinicalNote.trim() || !user) return;
                await addPatientNote({
                  patientUid: activePatient.uid,
                  patientName: activePatient.name,
                  diagnosis: diagnosis.trim(),
                  clinicalNote: clinicalNote.trim(),
                  createdByUid: user.uid,
                });
                setDiagnosis('');
                setClinicalNote('');
              }}
              className="mt-5 pt-5 border-t border-slate-100 space-y-3"
            >
              <p className="text-xs font-bold text-slate-800">Add Private Clinical Note</p>
              <input
                type="text"
                required
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder="Primary Diagnosis"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <textarea
                rows={2}
                required
                value={clinicalNote}
                onChange={(e) => setClinicalNote(e.target.value)}
                placeholder="Confidential physician notes, vitals, medication plan..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 cursor-pointer"
              >
                Save Clinical Note
              </button>
            </form>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Clinical Visit Notes</h3>
            {pNotes.length === 0 ? (
              <p className="text-xs text-slate-500">No clinical notes recorded yet.</p>
            ) : (
              pNotes.map((n) => (
                <div key={n.id} className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <p className="font-bold text-slate-900">{n.diagnosis}</p>
                  <p className="mt-1 text-slate-700 leading-relaxed">{n.clinicalNote}</p>
                  <p className="mt-2 text-slate-400 tabular-nums">
                    Recorded {new Date(n.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
