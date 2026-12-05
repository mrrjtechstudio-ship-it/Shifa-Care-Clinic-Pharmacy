'use client';

import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Stethoscope } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { t } from '../i18n/translations';
import type { Appointment } from '../types/clinic';
import {
  formatCurrency,
  generateTimeSlots,
  validateAppointmentForm,
} from '../utils/clinicLogic';

export function BookingView() {
  const {
    language,
    services,
    settings,
    appointments,
    bookedSlots,
    preselectedServiceId,
    user,
    bookAppointment,
    setRoute,
  } = useClinic();

  const [serviceId, setServiceId] = useState(
    preselectedServiceId || services[0]?.id || ''
  );
  const [date, setDate] = useState('2026-12-07');
  const [timeSlot, setTimeSlot] = useState('');
  const [patientName, setPatientName] = useState(user?.displayName || '');
  const [patientPhone, setPatientPhone] = useState(user?.phone || '+8801712345678');
  const [patientEmail, setPatientEmail] = useState(user?.email || '');
  const [symptomsNote, setSymptomsNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmed, setConfirmed] = useState<Appointment | null>(null);

  const selectedService = services.find((s) => s.id === serviceId) || services[0];

  const slots = useMemo(
    () =>
      generateTimeSlots(date, settings, [
        ...appointments,
        ...bookedSlots.map((b) => ({
          date: b.date,
          timeSlot: b.timeSlot,
          status: 'confirmed' as const,
        })),
      ]),
    [date, settings, appointments, bookedSlots]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateAppointmentForm({
      serviceId,
      date,
      timeSlot,
      patientName,
      patientPhone,
    });
    setErrors(validation);
    if (Object.keys(validation).length > 0 || !selectedService) return;

    try {
      const booked = await bookAppointment({
        patientUid: user?.uid || 'demo-patient-01',
        patientName: patientName.trim(),
        patientPhone: patientPhone.trim(),
        patientEmail: patientEmail.trim() || undefined,
        serviceId: selectedService.id,
        serviceTitle: selectedService.title,
        date,
        timeSlot,
        durationMinutes: selectedService.durationMinutes,
        fee: selectedService.price,
        symptomsNote: symptomsNote.trim() || undefined,
      });
      setConfirmed(booked);
    } catch (err) {
      setErrors({
        timeSlot: err instanceof Error ? err.message : 'Unable to complete booking.',
      });
    }
  };

  if (confirmed) {
    return (
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-12 pb-24 md:pb-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <p className="text-xs font-semibold text-teal-700">
              Booking Code: {confirmed.bookingCode}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Appointment Request Received
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              An email and SMS confirmation hook has been queued for {confirmed.patientPhone}. You
              can reschedule or cancel anytime from My Account.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-600">Consultation</span>
              <span className="font-semibold text-slate-900">{confirmed.serviceTitle}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Date &amp; Time</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {confirmed.date} · {confirmed.timeSlot}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Physician</span>
              <span className="font-medium text-slate-800">{settings.doctorName}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-200">
              <span className="text-slate-600">Consultation Fee</span>
              <span className="font-bold text-teal-700 tabular-nums">
                {formatCurrency(confirmed.fee)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setRoute('account')}
              className="flex-1 py-2.5 px-4 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
            >
              Manage in My Account
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmed(null);
                setTimeSlot('');
                setSymptomsNote('');
              }}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Book Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 pb-24 md:pb-12">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          {t(language, 'bookCheckup')}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Reserve an in-clinic slot with {settings.doctorName} ({settings.workingHoursText}).
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6"
      >
        {/* Step 1: Select Service */}
        <div>
          <label htmlFor="book-service" className="block text-sm font-semibold text-slate-900 mb-2">
            1. Select Check-up or Consultation
          </label>
          <select
            id="book-service"
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
          >
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {language === 'bn' ? s.titleBn : s.title} — {formatCurrency(s.price)} ({s.durationMinutes} min)
              </option>
            ))}
          </select>
          {errors.serviceId && <p className="text-xs text-rose-600 mt-1">{errors.serviceId}</p>}
        </div>

        {/* Step 2: Date & Open Time Slots */}
        <div className="grid md:grid-cols-12 gap-6">
          <div className="md:col-span-4">
            <label htmlFor="book-date" className="block text-sm font-semibold text-slate-900 mb-2">
              2. Preferred Date
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="book-date"
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setTimeSlot('');
                }}
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            {errors.date && <p className="text-xs text-rose-600 mt-1">{errors.date}</p>}
          </div>

          <div className="md:col-span-8">
            <p className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-teal-600" />
              3. Available Time Slots
            </p>
            {slots.length === 0 ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                Clinic is closed on this day (Friday off-day). Please pick another date between
                Saturday and Thursday.
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-52 overflow-y-auto pr-1">
                {slots.map((item) => (
                  <button
                    key={item.slot}
                    type="button"
                    disabled={!item.available}
                    onClick={() => setTimeSlot(item.slot)}
                    className={`py-2 px-2 rounded-xl border text-xs font-medium tabular-nums cursor-pointer ${
                      !item.available
                        ? 'bg-slate-100 border-slate-200 text-slate-400 line-through cursor-not-allowed'
                        : timeSlot === item.slot
                        ? 'bg-teal-600 border-teal-600 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-teal-500'
                    }`}
                  >
                    {item.slot}
                  </button>
                ))}
              </div>
            )}
            {errors.timeSlot && <p className="text-xs text-rose-600 mt-1">{errors.timeSlot}</p>}
          </div>
        </div>

        {/* Step 3: Patient Details */}
        <div className="pt-4 border-t border-slate-100 space-y-4">
          <p className="text-sm font-semibold text-slate-900">4. Patient Details</p>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="book-name" className="block text-xs font-medium text-slate-700 mb-1">
                Patient Full Name
              </label>
              <input
                id="book-name"
                type="text"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Full name"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              {errors.patientName && (
                <p className="text-xs text-rose-600 mt-1">{errors.patientName}</p>
              )}
            </div>
            <div>
              <label htmlFor="book-phone" className="block text-xs font-medium text-slate-700 mb-1">
                Phone Number
              </label>
              <input
                id="book-phone"
                type="tel"
                value={patientPhone}
                onChange={(e) => setPatientPhone(e.target.value)}
                placeholder="+88017..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              {errors.patientPhone && (
                <p className="text-xs text-rose-600 mt-1">{errors.patientPhone}</p>
              )}
            </div>
            <div>
              <label htmlFor="book-email" className="block text-xs font-medium text-slate-700 mb-1">
                Email (optional)
              </label>
              <input
                id="book-email"
                type="email"
                value={patientEmail}
                onChange={(e) => setPatientEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="book-symptoms" className="block text-xs font-medium text-slate-700 mb-1">
              Symptoms or Visit Note (optional)
            </label>
            <textarea
              id="book-symptoms"
              rows={2}
              value={symptomsNote}
              onChange={(e) => setSymptomsNote(e.target.value)}
              placeholder="Briefly describe fever, blood pressure readings, or current medications..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm text-slate-600">
            Consultation Fee:{' '}
            <strong className="text-slate-900 tabular-nums">
              {selectedService ? formatCurrency(selectedService.price) : '৳0'}
            </strong>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
          >
            <Stethoscope className="w-4 h-4" />
            {t(language, 'confirmBooking')}
          </button>
        </div>
      </form>
    </div>
  );
}
