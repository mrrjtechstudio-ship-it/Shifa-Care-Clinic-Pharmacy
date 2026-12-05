'use client';

import { Award, CalendarCheck, Clock, GraduationCap, ShieldCheck } from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { CLINIC_IMAGES } from '../data/seedData';
import { t } from '../i18n/translations';
import { formatCurrency } from '../utils/clinicLogic';

export function DoctorProfileView() {
  const { language, settings, setRoute } = useClinic();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pb-24 md:pb-12">
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid md:grid-cols-12 items-stretch">
        <div className="md:col-span-5 bg-slate-100 min-h-[320px]">
          <img
            src={CLINIC_IMAGES.doctorPortrait}
            alt={settings.doctorName}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top"
          />
        </div>
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-teal-700">{settings.registrationNumber}</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              {language === 'bn' ? settings.doctorNameBn : settings.doctorName}
            </h1>
            <p className="mt-1 text-sm font-medium text-slate-700">{settings.doctorDegrees}</p>
            <p className="mt-4 text-sm text-slate-600 leading-relaxed">
              Dr. Tariq Rahman leads {settings.clinicName}, uniting evidence-based internal medicine
              and chronic disease management with an on-site, pharmacist-verified medical store.
              Every patient receives clear written guidance, rational prescribing, and seamless
              follow-up.
            </p>

            <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-sm">
              <div className="flex items-start gap-3">
                <GraduationCap className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold text-slate-900">Qualifications &amp; Training</p>
                  <p className="text-slate-600 text-xs mt-0.5">
                    MBBS (Dhaka Medical College), FCPS (Medicine), Certificate Course on Diabetology
                    (BIRDEM Academy).
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Award className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold text-slate-900">Clinical Focus</p>
                  <p className="text-slate-600 text-xs mt-0.5">{settings.specialization}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold text-slate-900">Experience &amp; Registration</p>
                  <p className="text-slate-600 text-xs mt-0.5">
                    {settings.experienceYears} years clinical practice · {settings.registrationNumber}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setRoute('booking')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
            >
              <CalendarCheck className="w-4 h-4" />
              {t(language, 'bookCheckup')}
            </button>
            <button
              type="button"
              onClick={() => setRoute('services')}
              className="px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              View Consultation Services
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ServicesCatalogView() {
  const { language, services, settings, setPreselectedServiceId, setRoute } = useClinic();

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 pb-24 md:pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{t(language, 'featuredServices')}</h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            In-clinic consultations with {settings.doctorName}. Select any check-up to pick an open
            time slot.
          </p>
        </div>
        <div className="text-xs text-slate-500 flex items-center gap-2">
          <Clock className="w-4 h-4 text-teal-600" />
          <span>{language === 'bn' ? settings.workingHoursBn : settings.workingHoursText}</span>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {services.map((srv) => (
          <div
            key={srv.id}
            className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-4 text-xs text-slate-500 tabular-nums">
                <span>Duration: {srv.durationMinutes} minutes</span>
                <span className="text-base font-bold text-teal-700">{formatCurrency(srv.price)}</span>
              </div>
              <h2 className="mt-2 text-lg font-bold text-slate-900">
                {language === 'bn' ? srv.titleBn : srv.title}
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {language === 'bn' ? srv.descriptionBn : srv.description}
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">Pay at clinic desk or online</span>
              <button
                type="button"
                onClick={() => {
                  setPreselectedServiceId(srv.id);
                  setRoute('booking');
                }}
                className="px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 cursor-pointer"
              >
                Book Slot
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
