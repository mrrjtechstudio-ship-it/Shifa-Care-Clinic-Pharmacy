'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Clock,
  Globe,
  LayoutDashboard,
  MapPin,
  Phone,
  Pill,
  ShieldAlert,
  ShoppingBag,
  Stethoscope,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { CLINIC_IMAGES, SEED_FAQS, SEED_TESTIMONIALS } from '../data/seedData';
import { t } from '../i18n/translations';
import { formatCurrency } from '../utils/clinicLogic';

export function PublicHome() {
  const {
    language,
    toggleLanguage,
    setRoute,
    services,
    medicines,
    settings,
    setPreselectedServiceId,
    addToCart,
    setSelectedMedicine,
    cart,
    setCartOpen,
    user,
    setAuthModalOpen,
    showToast,
  } = useClinic();

  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactMsg, setContactMsg] = useState('');
  const [contactSent, setContactSent] = useState(false);

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const featuredMeds = medicines.filter((m) => m.active).slice(0, 6);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactPhone.trim() || contactMsg.trim().length < 5) {
      showToast('Please enter your name, phone, and a brief message.');
      return;
    }
    setContactSent(true);
    setContactName('');
    setContactPhone('');
    setContactMsg('');
    showToast('Inquiry received. Our clinic desk will reply shortly.');
  };

  return (
    <div className="pb-24 md:pb-12">
      {/* Compact Workspace / Storefront Utility Strip */}
      <div className="bg-slate-100/80 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-3 flex-wrap">
            <span>{language === 'bn' ? settings.workingHoursBn : settings.workingHoursText}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{settings.phone}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-medium hover:border-teal-500 cursor-pointer whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5 text-teal-600" />
              {t(language, 'languageLabel')}
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-medium hover:border-teal-500 cursor-pointer whitespace-nowrap tabular-nums"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-teal-600" />
              Cart ({cartCount})
            </button>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-medium hover:border-teal-500 cursor-pointer whitespace-nowrap"
            >
              <LayoutDashboard className="w-3.5 h-3.5 text-teal-600" />
              {user ? `${user.displayName.split(' ')[0]} (${user.role})` : t(language, 'signIn')}
            </button>
            {(user?.role === 'admin' || user?.role === 'staff') && (
              <button
                type="button"
                onClick={() => setRoute('admin')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-700 text-white font-medium hover:bg-teal-800 cursor-pointer whitespace-nowrap"
              >
                {t(language, 'navAdmin')}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Hero Section: Balanced 2-Column Split */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 lg:py-16 grid lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold text-teal-700 tracking-wide">
              {t(language, 'heroKicker')}
            </p>
            <h1 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] text-balance">
              {t(language, 'heroTitle')}
            </h1>
            <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
              {t(language, 'heroSubtitle')}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setRoute('booking')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Stethoscope className="w-4 h-4" />
                {t(language, 'bookCheckup')}
              </button>
              <button
                type="button"
                onClick={() => setRoute('store')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border border-slate-300 text-slate-800 text-sm font-semibold hover:border-teal-600 hover:text-teal-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Pill className="w-4 h-4" />
                {t(language, 'orderMedicine')}
              </button>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-xl font-bold text-slate-900 tabular-nums">14+ yrs</p>
                <p className="text-xs text-slate-500 mt-0.5">Clinical practice</p>
              </div>
              <div>
                <p className="text-xl font-bold text-slate-900 tabular-nums">2–4 hrs</p>
                <p className="text-xs text-slate-500 mt-0.5">Dhaka medicine delivery</p>
              </div>
              <div>
                <p className="text-xl font-bold text-slate-900 tabular-nums">100%</p>
                <p className="text-xs text-slate-500 mt-0.5">Batch &amp; Rx verified</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              <img
                src={CLINIC_IMAGES.heroClinic}
                alt="Shifa Care Clinic reception and licensed pharmacy counter"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Doctor Intro & Working Hours */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid md:grid-cols-12 items-stretch">
          <div className="md:col-span-4 bg-slate-100 min-h-[280px]">
            <img
              src={CLINIC_IMAGES.doctorPortrait}
              alt={settings.doctorName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div className="md:col-span-8 p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-teal-700">
                Lead Physician · {settings.registrationNumber}
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900">
                {language === 'bn' ? settings.doctorNameBn : settings.doctorName}
              </h2>
              <p className="mt-1 text-sm font-medium text-slate-700">{settings.doctorDegrees}</p>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed max-w-2xl">
                With over {settings.experienceYears} years treating acute infections, diabetes,
                hypertension, and family health in Dhaka, Dr. Tariq Rahman oversees both direct
                patient consultations and pharmacist-led medication safety at Shifa Care.
              </p>

              <div className="mt-6 grid sm:grid-cols-2 gap-4 pt-5 border-t border-slate-100 text-sm">
                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-slate-900">
                      {t(language, 'workingHoursLabel')}
                    </p>
                    <p className="text-slate-600 text-xs mt-0.5">
                      {language === 'bn' ? settings.workingHoursBn : settings.workingHoursText}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-teal-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-slate-900">Clinic Location</p>
                    <p className="text-slate-600 text-xs mt-0.5">
                      {language === 'bn' ? settings.addressBn : settings.address}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setRoute('doctor')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800 cursor-pointer"
              >
                View full credentials &amp; biography
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {t(language, 'featuredServices')}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Transparent consultation fees and dedicated time slots with zero crowded waiting.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRoute('services')}
            className="text-sm font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap cursor-pointer"
          >
            All Services
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {services.map((srv) => (
            <div
              key={srv.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between hover:border-teal-300 transition-colors"
            >
              <div>
                <div className="text-xs text-slate-500 flex items-center gap-2 tabular-nums">
                  <span>{srv.durationMinutes} mins</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-teal-700">{formatCurrency(srv.price)}</span>
                </div>
                <h3 className="mt-2 text-base font-bold text-slate-900">
                  {language === 'bn' ? srv.titleBn : srv.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {language === 'bn' ? srv.descriptionBn : srv.description}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPreselectedServiceId(srv.id);
                  setRoute('booking');
                }}
                className="mt-5 w-full py-2.5 px-4 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 hover:bg-teal-600 hover:text-white hover:border-teal-600 transition-colors cursor-pointer"
              >
                {t(language, 'bookCheckup')}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Pharmacy Storefront */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {t(language, 'featuredMedicines')}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Authentic, batch-tracked medicines &amp; home health devices. Free delivery over{' '}
              {formatCurrency(settings.freeDeliveryThreshold)}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRoute('store')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap cursor-pointer"
          >
            Browse all {medicines.length} items
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredMeds.map((med) => (
            <div
              key={med.id}
              className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between hover:shadow-sm transition-shadow"
            >
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMedicine(med);
                    setRoute('store');
                  }}
                  className="w-full block aspect-[4/3] bg-slate-100 overflow-hidden cursor-pointer"
                >
                  <img
                    src={med.imageUrl}
                    alt={med.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
                <div className="p-5">
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <span>{med.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{med.brand}</span>
                    {med.rxRequired && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-amber-700">Rx Required</span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-1.5 text-base font-semibold text-slate-900">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedMedicine(med);
                        setRoute('store');
                      }}
                      className="text-left hover:text-teal-700 cursor-pointer"
                    >
                      {med.name}
                    </button>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{med.genericName}</p>
                </div>
              </div>
              <div className="px-5 pb-5 flex items-center justify-between gap-3">
                <span className="text-base font-bold text-slate-900 tabular-nums">
                  {formatCurrency(med.price)}
                </span>
                <button
                  type="button"
                  onClick={() => addToCart(med, 1)}
                  disabled={med.stockQty <= 0}
                  className="px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-500 transition-colors cursor-pointer"
                >
                  {med.stockQty > 0 ? t(language, 'addToCart') : t(language, 'outOfStock')}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-white border-y border-slate-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-2xl font-bold text-slate-900">{t(language, 'testimonialsTitle')}</h2>
          <div className="mt-6 grid md:grid-cols-3 gap-6">
            {SEED_TESTIMONIALS.map((item) => (
              <blockquote
                key={item.name}
                className="bg-slate-50 border border-slate-200 rounded-2xl p-6 flex flex-col justify-between"
              >
                <p className="text-sm text-slate-700 leading-relaxed">“{item.quote}”</p>
                <footer className="mt-4 pt-4 border-t border-slate-200/80">
                  <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                  <p className="text-xs text-slate-500">{item.role}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ + Contact & Clinic Map */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6">
          <h2 className="text-2xl font-bold text-slate-900">{t(language, 'faqTitle')}</h2>
          <div className="mt-5 divide-y divide-slate-200 border border-slate-200 rounded-2xl bg-white">
            {SEED_FAQS.map((faq) => (
              <details key={faq.q} className="group p-5">
                <summary className="list-none cursor-pointer font-semibold text-sm text-slate-900 flex items-center justify-between gap-4">
                  <span>{language === 'bn' ? faq.qBn : faq.q}</span>
                  <span className="text-teal-700 text-lg leading-none group-open:rotate-45 transition-transform">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                  {language === 'bn' ? faq.aBn : faq.a}
                </p>
              </details>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6">
          <h2 className="text-2xl font-bold text-slate-900">{t(language, 'contactUs')}</h2>
          <div className="mt-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="rounded-xl bg-teal-50/70 border border-teal-200/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {language === 'bn' ? settings.clinicNameBn : settings.clinicName}
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  {language === 'bn' ? settings.addressBn : settings.address}
                </p>
                <p className="text-xs text-slate-600 mt-1 tabular-nums flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-teal-700" />
                  {settings.phone} · {settings.email}
                </p>
              </div>
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(settings.address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-teal-700 hover:border-teal-500 whitespace-nowrap"
              >
                <MapPin className="w-3.5 h-3.5" />
                Open Clinic Map
              </a>
            </div>

            <form onSubmit={handleContactSubmit} className="space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="home-contact-name" className="block text-xs font-medium text-slate-700 mb-1">
                    Your Name
                  </label>
                  <input
                    id="home-contact-name"
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="home-contact-phone" className="block text-xs font-medium text-slate-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    id="home-contact-phone"
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+88017..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="home-contact-msg" className="block text-xs font-medium text-slate-700 mb-1">
                  Message or Medicine Inquiry
                </label>
                <textarea
                  id="home-contact-msg"
                  rows={3}
                  value={contactMsg}
                  onChange={(e) => setContactMsg(e.target.value)}
                  placeholder="Ask about availability, check-up slots, or dosage clarification..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 transition-colors cursor-pointer"
              >
                Send Message
              </button>
              {contactSent && (
                <p className="text-xs font-medium text-emerald-700">
                  Thank you — your message was logged for our reception team.
                </p>
              )}
            </form>
          </div>
        </div>
      </section>

      {/* Medical & Compliance Disclaimers + Footer */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-8 border-t border-slate-200 space-y-4">
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-950">
          <ShieldAlert className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
          <div className="space-y-1 leading-relaxed">
            <p>{t(language, 'emergencyDisclaimer')}</p>
            <p>{t(language, 'rxDisclaimer')}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} {settings.clinicName} · {settings.registrationNumber}
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" onClick={() => setRoute('blog')} className="hover:text-slate-900 cursor-pointer">
              {t(language, 'navBlog')}
            </button>
            <button type="button" onClick={() => setRoute('privacy')} className="hover:text-slate-900 cursor-pointer">
              {t(language, 'privacyPolicy')}
            </button>
            <button type="button" onClick={() => setRoute('terms')} className="hover:text-slate-900 cursor-pointer">
              {t(language, 'termsOfUse')}
            </button>
            <button type="button" onClick={() => setRoute('refund')} className="hover:text-slate-900 cursor-pointer">
              {t(language, 'refundPolicy')}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
